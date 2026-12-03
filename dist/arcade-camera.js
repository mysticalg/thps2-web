import {Vector3,Quaternion,Matrix4} from './vendor/three.module.js';
const UP=new Vector3(0,1,0);
// Point-to-steer needs a stable compass. Follow the body position without
// rotating the view whenever the skater turns; right-stick orbit still works.
export class ArcadeCamera {
 constructor(){this.reset(Math.PI);}
 reset(heading){this.reference=heading;this.anchor=null;this.range=null;this.highBlend=0;this.lastPosition=null;this.probeClock=0;this.nearRange=Infinity;}
 frame(position,high=false){
  return this.pose(position,high?16:11,high?12:7);
 }
 pose(position,distance,height){
  const focus=position.clone().addScaledVector(UP,.8);
  const camera=focus.clone().add(new Vector3(-Math.sin(this.reference)*distance,height,-Math.cos(this.reference)*distance));
  return {camera,quaternion:new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(camera,focus,UP))};
 }
 follow(position,dt,high=false,orbit=null,cast=null){
  const elapsed=Math.max(0,Math.min(.1,dt)),move=this.lastPosition?position.clone().sub(this.lastPosition):new Vector3();
  if(!this.anchor){this.anchor=position.clone();this.highBlend=high?1:0;}
  this.anchor.x=position.x;this.anchor.z=position.z;
  this.anchor.y+=(position.y-this.anchor.y)*(1-Math.exp(-10*elapsed));
  this.highBlend+=((high?1:0)-this.highBlend)*(1-Math.exp(-6*elapsed));
  let view=this.pose(this.anchor,11+5*this.highBlend,7+5*this.highBlend);
  if(orbit)view=orbit.apply(view,this.anchor);
  const focus=position.clone().addScaledVector(UP,.8),delta=view.camera.clone().sub(focus),desired=delta.length();
  const hit=cast?.(focus,view.camera),distance=hit?.point?focus.distanceTo(hit.point):hit?.distance;
  const limit=Number.isFinite(distance)&&distance<desired?Math.max(.02,Math.max(distance*.5,distance-.35)):desired;
  this.probeClock+=elapsed;
  if(cast&&elapsed>1e-8&&move.lengthSq()>1e-8){
   if(this.probeClock+1e-10>=1/30){
    this.probeClock%=1/30;const prediction=move.multiplyScalar(.25/elapsed).clampLength(0,8),ahead=focus.clone().add(prediction),end=view.camera.clone().add(prediction),future=cast(ahead,end),d=future?.point?ahead.distanceTo(future.point):future?.distance;
    this.nearRange=Number.isFinite(d)&&d<desired?Math.max(.02,Math.max(d*.5,d-.35)):Infinity;
   }
  }else this.nearRange=Infinity;
  // Keep the compass boom; anticipate nearby wall edges at30Hz, ease in and
  // out, and still clamp against the current obstruction for collision safety.
  const target=Math.min(limit,this.nearRange);
  if(this.range===null)this.range=limit;
  else this.range+=(target-this.range)*(1-Math.exp(-(target<this.range?10:4.5)*elapsed));
  this.range=Math.min(this.range,limit);this.lastPosition??=position.clone();this.lastPosition.copy(position);
  view.camera.copy(focus).addScaledVector(delta,this.range/Math.max(1e-8,desired));
  view.quaternion.setFromRotationMatrix(new Matrix4().lookAt(view.camera,focus,UP));return view;
 }
}
