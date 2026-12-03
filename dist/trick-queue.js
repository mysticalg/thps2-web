import {TrickHistory} from './trick-history.js?v=0.2.103';
import {queuedTrickScore,chainScore} from './combo-score.js?v=0.2.103';
import {landingScoreQuality} from './landing-quality.js?v=0.2.103';

// Retail PANEL TQ_SpinMultiplier: every entry through the next lock=1 shares
// a spin run, including that locked endpoint. Lock=2 hides its spin label.
export function spinRuns(entries){
 const groups=new Array(entries.length);let first=0;
 while(first<entries.length){let last=first,spins=0;do{spins+=entries[last].spins;last++;}while(last<entries.length&&entries[last-1].lock!==1);for(let i=first;i<last;i++)groups[i]=spins;first=last;}
 return groups;
}
export function spinDisplay(entries,groups=spinRuns(entries)){return entries.map((entry,i)=>entry.lock!==2&&(i===0||entries[i-1].lock===1)?groups[i]:0);}

export class RetailTrickQueue {
 constructor(){this.history=new TrickHistory();this.clear();}
 clear(){this.entries=[];this.spinCounter=0;this.tally=0;this.manual=false;this.noSpin=false;this.state=0;this.oldState=0;this.perfect=false;this.sloppy=false;this.scoreBoost=false;}
 currentSpinRun(){if(!this.entries.length)return this.spinCounter;let start=this.entries.length-1;while(start>0&&this.entries[start-1].lock!==1)start--;let sum=0;for(let i=start;i<this.entries.length;i++)sum+=this.entries[i].spins;return sum;}
 takeoff(){this.spinCounter=0;this.tally=0;this.perfect=this.sloppy=false;}
 land(quality){this.spinCounter=this.get180s();this.refresh();Object.assign(this,landingScoreQuality(this.entries,this.oldState,quality));}
 rotate(radians){
  if(!this.manual)this.tally+=radians*2048/Math.PI;
  while(this.tally>=2048-1e-8){this.tally-=2048;if(!this.noSpin)this.spinCounter++;}
  while(this.tally<=-2048+1e-8){this.tally+=2048;if(!this.noSpin)this.spinCounter++;}
 }
 get180s(){let result=this.spinCounter;if(!this.manual&&!this.noSpin&&Math.abs(this.tally)>=1501){result++;this.tally=0;}return result;}
 refresh(){
  const last=this.entries.at(-1);if(!last||last.lock!==0||last.spins===this.spinCounter)return;
  if((this.state===2||this.oldState===2)&&this.spinCounter<2&&!this.entries.some(entry=>entry.spins>0))return;
  last.spins=this.spinCounter;
 }
 add(name,points,{lock=0,switched=0}={}){
  if(this.entries.length>=50)this.entries.shift();
  const previous=this.entries.at(-1),entry={name,points:Math.abs(points),spins:0,lock,depreciate:points>=0,count:0,switched:+!!switched};
  if(this.scoreBoost)entry.points=Math.trunc(entry.points*120/100);
  if(previous?.lock===0){previous.spins=this.get180s();this.spinCounter=0;}
  else if(lock===1){this.spinCounter=this.get180s();entry.spins=this.spinCounter;}
  entry.count=this.history.add(name,entry.spins*2+entry.switched);this.entries.push(entry);this.refresh();return entry;
 }
 hold(points){if(this.entries.length)this.entries.at(-1).points+=points;}
 baseScore(){const groups=spinRuns(this.entries);return queuedTrickScore(this.entries.map((entry,i)=>({...entry,spins:groups[i]})),this);}
 totalScore(){return chainScore(this.baseScore(),this.entries.length);}
 labels(){const display=spinDisplay(this.entries);return this.entries.map((entry,i)=>(i===0?(this.perfect?'PERFECT ':this.sloppy?'SLOPPY ':''):'')+(display[i]?display[i]*180+'° ':'')+entry.name);}
 bail(){for(const entry of this.entries)this.history.remove(entry.name,entry.spins*2+entry.switched);this.clear();}
}
