import {Vector3} from './vendor/three.module.js';
const angle=value=>Math.atan2(Math.sin(value),Math.cos(value));
export function viewHeading(quaternion,fallback=0){const forward=new Vector3(0,0,-1).applyQuaternion(quaternion);return Math.hypot(forward.x,forward.z)>1e-5?Math.atan2(forward.x,forward.z):fallback;}
// Camera style is independent of the skating controls. Blend around the body
// rather than cutting a straight chord through it when the views face apart.
export class CameraViews {
 constructor(){this.mode='chase';this.reset();}
 reset(){this.last=null;this.source=null;this.elapsed=0;}
 toggle(){this.mode=this.mode==='chase'?'free':'chase';this.source=this.last?{offset:this.last.camera.clone().sub(this.last.origin),quaternion:this.last.quaternion.clone()}:null;this.elapsed=0;return this.mode;}
 record(view,origin){this.last??={camera:new Vector3(),quaternion:view.quaternion.clone(),origin:new Vector3()};this.last.camera.copy(view.camera);this.last.quaternion.copy(view.quaternion);this.last.origin.copy(origin);}
 get blending(){return this.source!==null;}
 apply(view,origin,dt){
  if(this.source){
   this.elapsed+=Math.max(0,Math.min(.1,dt));const time=Math.min(1,this.elapsed/.45),t=time*time*(3-2*time),a=this.source.offset,b=view.camera.clone().sub(origin),ra=a.length(),rb=b.length();
   if(time<1&&ra>1e-5&&rb>1e-5){const azimuth=Math.atan2(a.x,a.z)+angle(Math.atan2(b.x,b.z)-Math.atan2(a.x,a.z))*t,elevation=Math.atan2(a.y,Math.hypot(a.x,a.z))*(1-t)+Math.atan2(b.y,Math.hypot(b.x,b.z))*t,radius=ra+(rb-ra)*t,horizontal=Math.cos(elevation)*radius;view.camera.copy(origin).add(new Vector3(Math.sin(azimuth)*horizontal,Math.sin(elevation)*radius,Math.cos(azimuth)*horizontal));view.quaternion.copy(this.source.quaternion.clone().slerp(view.quaternion,t));}
   else this.source=null;
  }
  this.record(view,origin);return view;
 }
}
