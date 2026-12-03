// Retail HandleSpin15014..15464; shared17770 and ordinary-air19e60 rate math.
export function airSteeringTick({lean=0,neutralFrame=0},{axis=0,left=false,right=false,shoulderLeft=false,shoulderRight=false,fast=false,option=true,noSpin=false,frame=100,timeScale=256}={}){
 axis=(Math.max(-128,Math.min(127,axis))<<24)>>24;
 if(!option){left=left||shoulderLeft;right=right||shoulderRight;}
 if(left||right){if(neutralFrame>0&&frame-neutralFrame<8)left=right=false;}
 else neutralFrame=frame;
 if(!option){left=left||shoulderLeft;right=right||shoulderRight;}
 if(!option&&noSpin)left=right=false;
 if(!left&&!right&&Math.abs(axis)<20)lean=0;
 const step=Math.imul(timeScale,fast?25*16384:5*8192)>>8,max=0xa0000;let turning=false;
 if(Math.abs(axis)>=26&&!left&&!right){
  const target=Math.max(-max,Math.min(max,Math.trunc(Math.imul(axis,max)/128)));
  if(lean<target){turning=true;lean=Math.min(target,(lean+step+Math.trunc(Math.imul(step,(target-lean)>>12)/(max>>>13)))|0);}
  if(lean>target){turning=true;lean=Math.max(target,(lean-step-Math.trunc(Math.imul(step,(lean-target)>>12)/(max>>>13)))|0);}
 }else if(left){turning=true;lean=Math.max(-max,(lean-step)|0);}
 else if(right){turning=true;lean=Math.min(max,(lean+step)|0);}
 else{lean=(lean-(lean>>2))|0;if(((lean+0x800)>>12)===0)lean=0;}
 return {lean,neutralFrame,turning};
}
export function retailTurnAngle(lean,{scaled=false,stat=0,spins=0,timeScale=256}={}){
 let angle=lean>>12;
 if(scaled)angle=Math.trunc(Math.imul(Math.trunc(Math.imul(angle,25*stat+7500)/10000),100-9*spins)/100);
 return Math.imul(angle,timeScale)>>8;
}
// Ordinary-air owner19e60 scales too;17770's unscaled branch is a ground path.
export const retailAirTurn=(lean,context)=>retailTurnAngle(lean,{...context,scaled:true});
export class AirSteering {
 constructor(){this.reset();}
 reset(){this.lean=0;this.neutralFrame=0;this.frame=0;this.clock=0;this.rate=0;this.active=false;}
 step(dt,input,context,initialLean=0){
  if(!this.active){this.active=true;this.lean=initialLean;}
  let remaining=Math.max(0,dt),angle=0;
  while(remaining>1e-10){
   // MAIN XFrames is60Hz; this owner updates at30Hz.
   if(this.clock===0){this.frame+=2;Object.assign(this,airSteeringTick(this,{...input,frame:this.frame}));this.rate=retailAirTurn(this.lean,context);}
   const span=Math.min(remaining,1/30-this.clock);angle+=this.rate*span*30;this.clock+=span;remaining-=span;
   if(this.clock+1e-10>=1/30)this.clock=0;
  }
  return angle*Math.PI*2/4096;
 }
}
