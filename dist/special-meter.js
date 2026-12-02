// Retail Trick_Land80010e4c..ec4 and DoPhysics8001fd28..fd60.
// Counters decay on the original30Hz clock, independent of rendering.
export class SpecialMeter {
 constructor(){this.reset();}
 reset(){this.points=0;this.time=0;this.accumulator=0;}
 get active(){return this.time>0;}
 get fraction(){return this.active?this.time/750:this.points/3000;}
 step(dt){
  this.accumulator+=Math.max(0,dt);
  while(this.accumulator+1e-10>=1/30){this.accumulator=Math.max(0,this.accumulator-1/30);this.points=Math.max(0,this.points-2);this.time=Math.max(0,this.time-2);}
 }
 land(score,awarded=true){
  if(!awarded)return;
  const amount=Math.max(0,Math.trunc(score));
  if(this.active)this.time=Math.min(750,this.time+Math.trunc(amount/5));
  else {this.points+=amount;if(this.points>=3000){this.points=0;this.time=750;}}
 }
}
