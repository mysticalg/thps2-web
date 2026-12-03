import {Vector3,Quaternion,Matrix4} from './vendor/three.module.js';
const UP=new Vector3(0,1,0),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Standard browser gamepads expose the right stick on axes2/3. Rescale a
// radial dead zone so drift cannot keep the camera's idle timer alive.
export function readCameraStick(axes=[]){
 const axis=i=>Number.isFinite(axes[i])?clamp(axes[i],-1,1):0,x=axis(2),y=axis(3),length=Math.hypot(x,y);
 if(length<=.18)return {x:0,y:0};
 const scale=(Math.min(1,length)-.18)/(.82*length);return {x:clamp(x*scale,-1,1),y:clamp(y*scale,-1,1)};
}
// User-controlled browser orbit, layered after the recovered chase rig and
// before obstruction handling. It never writes the automatic camera history.
export class CameraOrbit {
 constructor(){this.reset();}
 reset(){this.yaw=0;this.pitch=0;this.weight=0;this.idle=0;}
 update(dt,{x=0,y=0}={},retain=false){
  const elapsed=Math.max(0,dt),moving=Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)>1e-5;
  if(moving){
   this.yaw=Math.atan2(Math.sin(this.yaw+clamp(x,-1,1)*2.4*elapsed),Math.cos(this.yaw+clamp(x,-1,1)*2.4*elapsed));
   // Non-inverted: stick up lowers the viewpoint to look upward.
   this.pitch=clamp(this.pitch+clamp(y,-1,1)*1.4*elapsed,-1.2,1.2);this.idle=0;
   this.weight+=(1-this.weight)*(1-Math.exp(-12*elapsed));
  }else if(retain){
   this.idle+=elapsed;if(this.weight>0)this.weight+=(1-this.weight)*(1-Math.exp(-12*elapsed));
  }else{
   const oldIdle=this.idle;this.idle+=elapsed;
   const returning=Math.max(0,this.idle-.75)-Math.max(0,oldIdle-.75),decay=Math.exp(-3.5*returning);
   this.yaw*=decay;this.pitch*=decay;this.weight*=decay;
   if(this.weight<1e-5){this.yaw=0;this.pitch=0;this.weight=0;}
  }
 }
 apply(view,origin){
  if(this.weight===0)return view;
  const focus=origin.clone().addScaledVector(UP,.65),offset=view.camera.clone().sub(focus),radius=offset.length();
  if(radius<1e-8)return view;
  const baseElevation=Math.asin(clamp(offset.y/radius,-1,1)),yaw=this.yaw*this.weight;
  const azimuth=Math.atan2(offset.x,offset.z)+yaw,elevation=baseElevation+(clamp(baseElevation+this.pitch,.1,1.36)-baseElevation)*this.weight,horizontal=Math.cos(elevation)*radius;
  const position=new Vector3(Math.sin(azimuth)*horizontal,Math.sin(elevation)*radius,Math.cos(azimuth)*horizontal).add(focus);
  const orientation=new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position,focus,UP));
  // Rotate around the body, never interpolate a chord through the skater when
  // returning from a180-degree look. Carry the optical axis around with it.
  view.quaternion.premultiply(new Quaternion().setFromAxisAngle(UP,yaw));
  view.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(Math.cos(azimuth),0,-Math.sin(azimuth)),-(elevation-baseElevation)));
  view.camera.copy(position);view.quaternion.slerp(orientation,this.weight).normalize();return view;
 }
}
