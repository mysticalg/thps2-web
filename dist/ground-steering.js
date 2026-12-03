// Retail HandleSpin ground input kernel80014eb0..80015464.
export function groundSteeringTick(lean,{axis=0,vertical=0,left=false,right=false,brake=false,setting=0,timeScale=256}={}){
 brake=!!brake||((Math.max(-128,Math.min(127,vertical))<<24)>>24)>=31;
 axis=(Math.max(-128,Math.min(127,axis))<<24)>>24;lean|=0;
 let step=Math.imul(timeScale,(setting===0?15:setting===1?30:45)*1024)>>8,max=0x2d000,turning=false;
 if(brake){step*=2;max*=2;}
 if(Math.abs(axis)>=26&&!left&&!right){
  const target=Math.max(-max,Math.min(max,Math.trunc(Math.imul(axis,max)/128)));
  if(lean<target){turning=true;lean=Math.min(target,(lean+step+Math.trunc(Math.imul(step,(target-lean)>>12)/(max>>>13)))|0);}
  if(lean>target){turning=true;lean=Math.max(target,(lean-step-Math.trunc(Math.imul(step,(lean-target)>>12)/(max>>>13)))|0);}
 }else if(left){turning=true;lean=Math.max(-max,(lean-step)|0);}
 else if(right){turning=true;lean=Math.min(max,(lean+step)|0);}
 else{lean=(lean-(lean>>(brake?1:2)))|0;if(((lean+0x800)>>12)===0)lean=0;}
 return {lean,animationLean:lean,turning,sharp:!!brake};
}
export function groundSteeringInput(input={}){
 const turn=Math.max(-1,Math.min(1,input.turn||0));
 return {vertical:input.steerVertical??0,axis:input.steerAxis??Math.max(-128,Math.min(127,Math.round(turn*128))),left:input.steerLeft??turn<=-1,right:input.steerRight??turn>=1,brake:!!input.brake};
}
export class GroundSteering {
 constructor(){this.reset();}
 reset(){this.lean=0;this.animationLean=0;this.clock=0;this.turning=false;this.sharp=false;this.setting=0;}
 step(dt,input){
  let remaining=Math.max(0,dt),angle=0;
  while(remaining>1e-10){
   if(this.clock===0)Object.assign(this,groundSteeringTick(this.lean,{...input,setting:this.setting}));
   const span=Math.min(remaining,1/30-this.clock);angle+=(this.lean>>12)*span*30;this.clock+=span;remaining-=span;
   if(this.clock+1e-10>=1/30)this.clock=0;
  }
  return angle*Math.PI*2/4096;
 }
}
