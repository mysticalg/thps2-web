// Retail balance arithmetic. Fixed ticks are30Hz; lean boundary is +/-4000.
const div=(a,b)=>Math.trunc(a/b)||0,muldiv=(a,b,c)=>div(Math.imul(a,b),c),scaled=(a,t)=>Math.imul(a,t)>>8;
export const balanceState=()=>({lean:0,direction:0,time:0,released:0,cheese:0});
const clear=s=>{s.lean=s.direction=s.time=s.released=s.cheese=0;};
export class RetailRandom {
 constructor(seed=0){this.words=[seed|0,0x12b9b0a1|0,0x0aa2fb3f|0];}
 next(limit){const [x,a,c]=this.words,n=(Math.imul(x,a)+c)|0,result=Math.imul(n&65535,limit)>>16;this.words[0]=n;this.words[1]=((a^n)+(n>>4))|0;this.words[2]=(c+0xefefeff0+(n>>3))|0;return result;}
}
export function startManualBalance(s,stat,mode=1){
 s.released=0;const minimum=muldiv(stat,3000,10000);
 if(mode===1)s.direction=Math.max(s.direction,minimum);else s.direction=Math.min(s.direction,-minimum);
 s.direction=muldiv(muldiv(s.direction,div(10000-50*stat,100),100),(s.time>>12)+60,div(2000+60*stat,100));
 s.lean=Math.abs(s.lean+(s.lean<0?-s.cheese:s.cheese))*(s.direction<0?-1:1)|0;return s;
}
export function startRailBalance(s,stat,same=false){
 s.released=0;if(same)s.time=(s.time+40*4096)|0;else{s.time=Math.max(0,s.time-40*4096);s.direction=0;}
 s.direction=muldiv(muldiv(s.direction,muldiv(5000-30*stat,60,10000),100),(s.time>>12)+60,div(stat+350,5));return s;
}
export function balanceTick(kind,s,stat,rng,{mode=1,negative=false,positive=false,axis=0,flip=1,timeScale=256,frameDelta=4096,holdRate=1,manualBail=0}={}){
 const events=[];if(kind==='manual'&&!mode)return events;
 s.time=(s.time+frameDelta)|0;
 if(kind==='manual'){
  s.cheese=Math.max(0,s.cheese-200);events.push({type:'hold',value:holdRate});
 }
 const manual=kind==='manual',time=(s.time>>12)+(manual?30:60),denominator=manual?div(2000+60*stat,100):div(stat+350,5),growth=manual?div(2800+33*stat,100):div(4000+21*stat,100);
 s.lean=(s.lean+scaled(muldiv(div(s.lean,growth),time,denominator),timeScale))|0;
 s.lean=(s.lean+scaled(muldiv(s.direction,time,denominator),timeScale))|0;
 if(!manual)s.direction=(s.direction+div(rng.next(Math.abs(s.direction))-div(Math.abs(s.direction),2),10))|0;
 const left=negative||axis<-40,right=positive||axis>=41;
 if(!left&&!right)s.released=1;
 if(left&&s.released)s.direction-=scaled(20*(manual?1:flip),timeScale);
 else if(right&&s.released)s.direction+=scaled(20*(manual?1:flip),timeScale);
 else if(Math.abs(s.direction)<div(2000-10*stat,100))s.direction=rng.next(div(8000-33*stat,100))-div(8000-33*stat,200);
 else if(manual)s.direction+=rng.next(4)-2;
 s.direction|=0;
 if(Math.abs(s.lean)>4000){
  if(!manual)events.push({type:'rail-overbalance'});
  else{const lean=s.lean;s.lean=0;if(mode===1&&lean>0||mode===2&&lean<0)events.push({type:'bail',value:manualBail||(mode===1?6:0)});else events.push({type:'end-manual'},{type:'animation',value:5});}
 }
 return events;
}
export class BalanceController {
 constructor(seed=0){this.random=new RetailRandom(seed);this.reset();}
 reset(){this.rail=balanceState();this.manual=balanceState();this.mode=null;this.manualMode=0;this.lastRail=null;this.accumulator=0;}
 step(dt,{kind=null,stat=0,mode=1,rail=null,grounded=false,...input}={}){
  if(kind!==this.mode||kind==='manual'&&mode!==this.manualMode){
   if(kind==='manual')startManualBalance(this.manual,stat,mode);
   if(kind==='rail'){startRailBalance(this.rail,stat,rail===this.lastRail);this.lastRail=rail;}
   this.mode=kind;this.manualMode=kind==='manual'?mode:0;
  }
  const events=[];this.accumulator+=Math.max(0,dt);
  while(this.accumulator+1e-10>=1/30){
   this.accumulator=Math.max(0,this.accumulator-1/30);
   if(kind)events.push(...balanceTick(kind,this[kind],stat,this.random,{...input,mode}));
   else if(grounded){clear(this.rail);clear(this.manual);}
   if(events.some(e=>e.type==='bail'||e.type==='end-manual'||e.type==='rail-overbalance'))break;
  }
  return events;
 }
 get value(){return this.mode?this[this.mode].lean/4000:0;}
}
