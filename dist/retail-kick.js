// Retail HandleKick8001caac. Inputs/outputs use original fixed-point units.
export const KICK_RATE=0x14000/65536;
export const kickSpeedLimit=(special=false,base=170,speedStat=special?75:60)=>Math.trunc((speedStat+base)*4096*45/280);
export function retailSquareRoot(value){
 const n=value>>>0;if(!n)return 0;
 const shift=n&0x80000000?0:Math.clz32(n)&~1,mantissa=(n<<shift)>>>20;
 // All3072 reachable positive table cells match floor(sqrt(i+.5)*1024).
 return Math.floor(Math.sqrt(mantissa+.5)*1024)>>>(shift/2);
}
export const retailSpeed=speed=>retailSquareRoot(Math.floor(speed*speed/4096))*64;
export function retailKick(input){
 const {push=true,auto=false,state=0,manual=false,brakeMode=0,crouched=false,special=false,speedStat=special?75:60,speed=0,fallDot=0,sharpTurn=false,turning=false,front=[0,0,-4096]}=input;
 let {clip=0,frame=0,finished=false,lockout=0,maxSpeed=200000,rate=0,footSound=1}=input;
 const acceleration=[0,0,0],calls=[],sounds=[],allowed=()=>clip===0||clip>=5&&clip<8;
 const run=(index,start=0)=>{clip=index;frame=start;finished=false;rate=65536;calls.push({clip:index,frame:start});};
 const result=()=>({acceleration,maxSpeed,lockout,clip,frame,rate,calls,sounds,footSound});
 const force=k=>{for(let i=0;i<3;i++)acceleration[i]=-front[i]*k||0;};
 if(manual||brakeMode)return result();
 if(finished){if(clip===1){run(3);rate=81920;}else if(clip===3||clip===94)run(0);}
 if(state!==0)return result();
 lockout=Math.max(0,lockout-1);const magnitude=retailSpeed(speed);
 const animated=()=>clip===2||clip===3;
 const pulse=()=>{if(frame>=11&&frame<16&&magnitude<maxSpeed)force(push?8:4);};
 if(push||auto){
  if(!sharpTurn||!turning){
   if(lockout===0){
    if(fallDot>=-0x4cc&&magnitude>Math.trunc(maxSpeed/2)||crouched||clip===94)lockout=20;
    else if(allowed()){maxSpeed=kickSpeedLimit(special,170,speedStat);lockout=20;footSound=1;run(1);rate=81920;}
   }
   if(animated()){
    if(frame>10&&footSound){sounds.push({alias:0x22,volume:0x2000});footSound=0;}
    pulse();
   }else if(clip===94){if(frame>=16&&frame<20&&magnitude<maxSpeed)force(8);}
   else if((magnitude>=20001||front[1]<500)&&magnitude<maxSpeed)force(1);
  }
  if(auto)return result();
 }
 if(push&&fallDot>=-0x4cc&&!crouched&&allowed()){
  maxSpeed=kickSpeedLimit(special,220,speedStat);lockout=20;run(1);rate=81920;footSound=1;
 }
 if(animated())pulse();
 return result();
}
const TICK=1/30,FRAMES={1:10,3:31},NAMES={1:'push',3:'push-recover'};
export class KickController {
 constructor(){this.reset();}
 reset(speedStat=60){this.clip=0;this.frame=0;this.finished=false;this.rate=65536;this.lockout=0;this.maxSpeed=kickSpeedLimit(false,170,speedStat);this.footSound=0;this.force=0;this.accumulator=0;this.initialized=false;}
 interrupt(){this.clip=0;this.frame=0;this.finished=false;this.force=0;this.initialized=false;this.accumulator=0;}
 get playback(){return NAMES[this.clip]?{name:NAMES[this.clip],time:Math.min(FRAMES[this.clip]-1,this.frame+this.accumulator*30*this.rate/65536)/30,rate:this.rate/65536}:null;}
 tick(input,advance=true){
  if(advance&&FRAMES[this.clip]){
   const last=FRAMES[this.clip]-1;if(Math.floor(this.frame)>=last)this.finished=true;
   this.frame=Math.min(last,this.frame+this.rate/65536);
  }
  // A grounded crouch owns animation8; other supported actions interrupt
  // kick playback through the caller's explicit eligibility flag.
  if(input.crouched&&this.clip===0)this.clip=8;
  else if(!input.crouched&&this.clip===8)this.clip=0;
  const result=retailKick({...input,clip:this.clip,frame:Math.floor(this.frame),finished:this.finished,lockout:this.lockout,maxSpeed:this.maxSpeed,rate:this.rate,footSound:this.footSound});
  if(result.calls.length){this.frame=result.frame;this.finished=false;}
  for(const key of ['clip','lockout','maxSpeed','rate','footSound'])this[key]=result[key];
  this.force=Math.hypot(...result.acceleration)/4096;
  // The caller's later DoPhysics cap update is separate from HandleKick.
  if(input.crouched)this.maxSpeed=kickSpeedLimit(input.special,220,input.speedStat);
  else if(this.maxSpeed>kickSpeedLimit(input.special,170,input.speedStat))this.maxSpeed--;
  return result.sounds.length;
 }
 step(dt,input){
  if(input.eligible===false||input.state!==0||input.manual||input.bailing||input.braking||input.backwards){this.interrupt();return {acceleration:0,footsteps:0};}
  let remaining=Math.max(0,dt),impulse=0,footsteps=0;
  if(!this.initialized){footsteps+=this.tick(input,false);this.initialized=true;}
  while(remaining>1e-10){
   const span=Math.min(remaining,TICK-this.accumulator);impulse+=this.force*span;this.accumulator+=span;remaining-=span;
   if(this.accumulator+1e-10>=TICK){this.accumulator=0;footsteps+=this.tick(input);}
  }
  return {acceleration:dt>0?impulse/dt*900/80:0,footsteps};
 }
}
