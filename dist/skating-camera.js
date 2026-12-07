import {keepCameraOutsideSkater} from './camera-clearance.js?v=0.2.150';
import {Vector3,Quaternion,Matrix4} from './vendor/three.module.js';
import {CameraCollision} from './camera-collision.js?v=0.2.150';
// CAMERA.cpp Presets[2]/[1], corroborated in the supplied retail executable.
export const CAMERA_PRESETS={normal:{yOffset:-140,pitch:118,distance:386},high:{yOffset:-268,pitch:0,distance:946}};
const UNIT=1/80,ANGLE=2*Math.PI/4096,TICK=1/30,UP=new Vector3(0,1,0),DOWN=new Vector3(0,-1,0),X=new Vector3(1,0,0);
function basis(front,up){
 // Source uses Y down and +Z viewing. Three uses Y up and -Z viewing.
 const right=front.clone().cross(up),forward=up.clone().cross(right);
 if(right.lengthSq()<1e-10){right.copy(new Vector3(0,0,1).cross(up));if(right.lengthSq()<1e-10)right.copy(X);forward.copy(up).cross(right);}
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,up,forward.negate())).normalize();
}
function rotatePitch(q,angle){return q.multiply(new Quaternion().setFromAxisAngle(X,-angle*ANGLE));}
function output(tripod,q,distance,yOffset){return {camera:new Vector3(0,-yOffset*UNIT,distance*UNIT).applyQuaternion(q).add(tripod),quaternion:q.clone()};}
export function decompiledCameraFov(aspect){
 // Zoom=192 at 320x240. Preserve horizontal coverage on portrait displays.
 return 2*Math.atan((120/192)*Math.max(1,(4/3)/aspect))*180/Math.PI;
}
export class SkatingCameraRig {
 constructor(){this.reset();}
 reset(){this.initialized=false;this.accumulator=0;this.timer=12;this.turnDelay=0;this.inPool=1000;this.bigAirTimer=0;this.bigAirEndTimer=0;this.bigAirMph=0;this.bigAir=false;this.airRecoveryPending=false;this.recovering=false;this.speedBuffer=Array(6).fill(0);this.mph=0;this.collision=new CameraCollision();}
 step(position,heading,{dt=1/120,up=UP,velocity=new Vector3(),grounded=true,grinding=false,guide=null,doingTrick=false,bailing=false,high=false,canTilt=()=>true,cast=null}={}){
  const preset=CAMERA_PRESETS[high?'high':'normal'];
  // Observe every physics sample: a short jump/contact can fit entirely
  // between the recovered camera's30Hz logic ticks.
  if(!grounded&&!grinding)this.airRecoveryPending=true;
  if(!this.initialized){
   this.tripod=position.clone();this.front=new Vector3(Math.sin(heading),0,Math.cos(heading));this.chaseFront=this.front.clone();this.orientation=rotatePitch(basis(this.front,up),preset.pitch);this.speedLag=preset.distance;
   this.current=output(this.tripod,this.orientation,this.speedLag,preset.yOffset);this.boom=output(this.tripod,this.orientation,this.speedLag,0).camera;this.previous=this.current;this.initialized=true;
  }
  this.accumulator+=Math.max(0,dt);
  while(this.accumulator+1e-10>=TICK){this.accumulator=Math.max(0,this.accumulator-TICK);this.tick(position,{heading,up,velocity,grounded,grinding,guide,doingTrick,bailing,preset,canTilt,cast});}
 }
 tick(position,{heading=0,up,velocity,grounded,grinding,guide,doingTrick,bailing,preset,canTilt,cast}){
  this.previous=this.current;this.timer++;
  const old=this.tripod.clone();this.tripod.multiplyScalar(1/3).addScaledVector(position,2/3);
  const movement=this.tripod.clone().sub(old),moving=movement.lengthSq()>1e-12;
  // Every airborne mode can seed collision pitch/cached orientation, including
  // ordinary ollies with no vert guide. Reacquire the supported travel frame
  // like ResetOrientation, but retain the source orientation/offset easing.
  // This landing trigger is a browser adaptation, not a recovered retail call.
  if(this.airRecoveryPending&&(grounded||grinding)&&!guide){
   const direction=velocity.clone().addScaledVector(up,-velocity.dot(up));
   if(direction.lengthSq()<(5*UNIT/TICK)**2){direction.copy(this.chaseFront);direction.addScaledVector(up,-direction.dot(up));}
   if(direction.lengthSq()<1e-10){direction.set(Math.sin(heading),0,Math.cos(heading));direction.addScaledVector(up,-direction.dot(up));}
   if(direction.lengthSq()>1e-10){this.front.copy(direction.normalize());this.airRecoveryPending=false;this.recovering=true;this.collision.reset();}
  }
  let preferred=this.front.clone();this.inPool++;
  this.bigAir=!!guide&&Math.abs(up.y)<0xdf4/4096;
  if(!grounded&&!grinding)this.airRecoveryPending=true;
  if(this.bigAir){this.airRecoveryPending=true;this.recovering=false;}
  if(this.bigAir){this.turnDelay++;this.inPool=0;preferred=this.turnDelay>=4?DOWN.clone():moving?movement.clone().normalize():preferred;}
  else{
   this.turnDelay=0;
   if(movement.length()/UNIT>=5&&Math.abs(movement.clone().normalize().dot(up))<0x7d1/4096)preferred=movement.clone().normalize();
  }
  if(moving)this.front.add(preferred).multiplyScalar(.5);
  if((grounded||grinding)&&Math.hypot(velocity.x,velocity.z)>=5*UNIT/TICK)this.chaseFront.set(velocity.x,0,velocity.z).normalize();
  let desired=basis(this.front,up);
  if(grounded||grinding){this.speedBuffer.pop();this.speedBuffer.unshift(Math.round(Math.min(100,velocity.length()/UNIT/30)*4096));}
  let speed=Math.trunc(this.speedBuffer.reduce((a,b)=>a+b,0)/6);
  speed=Math.trunc(speed/34);speed=Math.trunc(speed*60/2);speed=Math.trunc(speed*3600/5278);this.mph=Math.floor(speed/4096);
  this.speedLag=Math.floor((preset.distance+this.mph*4+this.speedLag)/2);
  if(this.turnDelay>=4){
   const tilted=rotatePitch(desired.clone(),-450),end=new Vector3(0,0,preset.distance*UNIT).applyQuaternion(tilted).add(this.tripod);
   if(canTilt(this.tripod,end))desired=tilted;
  }
  let distance=this.speedLag,yOffset=preset.yOffset,blend;
  const react=q=>cast?this.collision.react(q,{boom:this.boom,tripod:this.tripod,oldTripod:old,orientation:this.orientation,distance:preset.distance,mph:this.mph,airborne:!grounded&&!grinding,tagged:!!(guide?.face?.surface&32),grinding,bailing,bigAirTimer:this.bigAirTimer,recovering:this.recovering,cast}):q;
  if((this.bigAir&&doingTrick)||this.bigAirTimer>0){
   desired=react(desired);
   if(this.bigAirTimer===0)this.bigAirMph=this.mph;
   this.bigAirMph=Math.min(this.bigAirMph,30);
   if(this.bigAir){
    this.bigAirEndTimer=0;const t=Math.min(this.bigAirTimer,7);
    yOffset+=t*t*this.bigAirMph*8000/30/4096;
    // Retail0x80077670 uses29400/MPH; demo's branch uses33600.
    distance-=this.bigAirMph*(this.bigAirTimer>=7?29400:8*75*t*t)/4096;
   }else{
    let t=this.bigAirTimer;
    if(t<=0)t=0;else if(this.bigAirEndTimer===0){t=Math.min(t,7);this.bigAirEndTimer=t+1;}else t=this.bigAirEndTimer-1;
    if(t===0){this.bigAirEndTimer=1;this.bigAirTimer=-1;}this.bigAirEndTimer--;
    yOffset+=t*t*this.bigAirMph*8000/30/4096;distance-=this.bigAirMph*8*75*t*t/4096;
   }
   blend=0xde/4096;this.bigAirTimer++;
  }else{
   rotatePitch(desired,preset.pitch);
   desired=react(desired);
   if(!grounded&&!grinding&&!guide)rotatePitch(desired,200);
   blend=this.inPool>=2&&this.inPool<20||bailing?0x137/4096:!moving||this.mph<4||(!grounded&&!grinding&&!guide&&this.timer>=18)?0x97/4096:0x137/4096;
  }
  // Don't let the stopped-orientation cache freeze the view halfway home.
  if(this.recovering)blend=Math.max(blend,0x137/4096);
  this.orientation.slerp(desired,blend).normalize();
  if(this.recovering&&this.bigAirTimer===0&&this.orientation.angleTo(desired)<.01)this.recovering=false;
  this.boom=output(this.tripod,this.orientation,distance,0).camera;this.current=output(this.tripod,this.orientation,distance,yOffset);
 }
 frame(interpolate=false){
  if(!this.initialized)return null;
  if(!interpolate)return {camera:this.current.camera.clone(),quaternion:this.current.quaternion.clone()};
  const t=this.accumulator/TICK;
  return {camera:this.previous.camera.clone().lerp(this.current.camera,t),quaternion:this.previous.quaternion.clone().slerp(this.current.quaternion,t)};
 }
 orbitYaw(angle){
  if(!this.initialized||!angle)return;
  const q=new Quaternion().setFromAxisAngle(UP,angle);
  this.front.applyQuaternion(q);this.chaseFront.applyQuaternion(q);this.orientation.premultiply(q);
  for(const view of new Set([this.current,this.previous])){view.camera.sub(this.tripod).applyQuaternion(q).add(this.tripod);view.quaternion.premultiply(q);}
  this.boom.sub(this.tripod).applyQuaternion(q).add(this.tripod);
 }
}
// Additional browser obstruction fallback; retain the recovered orientation.
export function constrainSkatingCamera(cameraPosition,origin,hitDistance,padding=.35){
 const delta=cameraPosition.clone().sub(origin),length=delta.length();
 if(length>1e-8&&Number.isFinite(hitDistance)&&hitDistance<length)cameraPosition.copy(origin).addScaledVector(delta,Math.max(hitDistance*.5,hitDistance-padding)/length);
 return cameraPosition;
}
// Browser visibility guard. Slide along an opaque wall rather than collapsing
// the source boom into the skater. Preserve its focal point and camera roll.
export function resolveCameraVisibility(view,origin,cast,padding=.35){
 const originalRange=view.camera.distanceTo(origin),forward=new Vector3(0,0,-1).applyQuaternion(view.quaternion),depth=origin.clone().sub(view.camera).dot(forward);
 const focus=view.camera.clone().addScaledVector(forward,Math.max(.1,depth));let moved=false;
 for(let i=0;i<4;i++){
  const hit=cast(origin,view.camera);if(!hit)break;
  const normal=hit.normal.clone().normalize();if(normal.dot(origin.clone().sub(hit.point))<0)normal.negate();
  const distance=view.camera.clone().sub(hit.point).dot(normal);view.camera.addScaledVector(normal,Math.max(0,padding-distance));moved=true;
 }
 if(moved){const direction=focus.sub(view.camera);if(direction.lengthSq()>1e-9)view.quaternion.premultiply(new Quaternion().setFromUnitVectors(forward,direction.normalize())).normalize();}
 keepCameraOutsideSkater(view,origin,cast,originalRange);
 return view;
}
