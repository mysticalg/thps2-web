import {AirTrickScript} from './trick-script.js?v=0.2.105';
import {RetailRandom} from './retail-balance.js?v=0.2.105';
import {retailSquareRoot} from './retail-kick.js?v=0.2.105';
export function retailBailIndex(requested,velocity){
 const index=Number.isInteger(requested)&&requested>=0&&requested<22?requested:0;
 if(index)return index;const dot=Math.floor(velocity.reduce((n,v)=>n+v*v,0)/4096);
 return retailSquareRoot(dot)*64>0x2cfff?0:1;
}
export function retailBailVelocity(velocity,{friction=0,limit=0,state=1,timeScale=256}={}){
 const v=velocity.slice();if((!limit||state===2)&&v[1]<0)v[1]=0;
 if(friction)for(let i=0;i<3;i++)v[i]=(v[i]-(Math.imul(Math.trunc(v[i]/friction),timeScale)>>8))|0;
 return v;
}
export class BailScript {
 constructor(bank,clips,{seed=0,randomInt}={}){this.bank=bank;this.random=new RetailRandom(seed);this.vm=new AirTrickScript(bank,clips,{randomInt:randomInt??(n=>this.random.next(n))});this.reset();}
 reset(){this.active=false;this.index=0;this.vm.reset();}
 start(requested,velocity,context={}){
  const raw=velocity.map(n=>Math.round(n*4096*80/30));this.index=retailBailIndex(requested,raw);const script=this.bank.roots[this.index];
  if(this.bank.records[script].op===7){this.active=false;return false;}
  this.active=true;this.vm.start({kind:'bail',script},{state:1,bailing:true,velocity:raw,...context});this.vm.doingTrick=false;return true;
 }
 advance(dt,context){if(this.active){Object.assign(this.vm.context,context);this.vm.advance(dt,false);}}
 get playback(){return this.vm.playback;}
 drain(){return this.vm.drain();}
}
