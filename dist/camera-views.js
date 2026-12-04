import {Vector3,Quaternion} from './vendor/three.module.js';
export const CAMERA_VIEWS=[{id:'normal',label:'Normal',distance:1,zoom:.8},{id:'close',label:'Close',distance:.72,zoom:.6},{id:'wide',label:'Wide',distance:1.3,zoom:1.05},{id:'thps',label:'THPS follow',distance:1,zoom:.8},{id:'cinematic',label:'Cinematic',distance:1,zoom:.75}];
export const CAMERA_ZOOMS=['normal','close','wide'];
export const CAMERA_720_CYCLE=[...CAMERA_ZOOMS,'thps'];
export function nextCameraView(mode,controls='traditional'){const cycle=controls==='720'?CAMERA_720_CYCLE:CAMERA_ZOOMS;return cycle[(cycle.indexOf(mode)+1)%cycle.length];}
export function cameraView(value){return CAMERA_VIEWS.some(v=>v.id===value)?value:'normal';}
function preset(view,origin,mode){
 const style=CAMERA_VIEWS.find(v=>v.id===mode);if(style.distance===1)return;
 const forward=new Vector3(0,0,-1).applyQuaternion(view.quaternion),focus=origin.clone().add(new Vector3(0,.8,0));view.camera.sub(focus).multiplyScalar(style.distance).add(focus);view.quaternion.premultiply(new Quaternion().setFromUnitVectors(forward,focus.sub(view.camera).normalize())).normalize();
}
const angle=value=>Math.atan2(Math.sin(value),Math.cos(value));
export function viewHeading(quaternion,fallback=0){const forward=new Vector3(0,0,-1).applyQuaternion(quaternion);return Math.hypot(forward.x,forward.z)>1e-5?Math.atan2(forward.x,forward.z):fallback;}
// Camera style is independent of the skating controls. Blend around the body
// rather than cutting a straight chord through it when the views face apart.
export class CameraViews {
 constructor(){this.mode='normal';this.reset();}
 reset(){this.last=null;this.source=null;this.elapsed=0;}
 select(mode,origin=null){mode=cameraView(mode);if(mode===this.mode)return this.mode;this.mode=mode;this.source=this.last?{offset:this.last.camera.clone().sub(origin??this.last.origin),quaternion:this.last.quaternion.clone()}:null;this.elapsed=0;return this.mode;}
 toggle(controls='traditional'){return this.select(nextCameraView(this.mode,controls));}
 record(view,origin){this.last??={camera:new Vector3(),quaternion:view.quaternion.clone(),origin:new Vector3()};this.last.camera.copy(view.camera);this.last.quaternion.copy(view.quaternion);this.last.origin.copy(origin);}
 get blending(){return this.source!==null;}
 apply(view,origin,dt,alreadyFramed=false){
  if(!alreadyFramed)preset(view,origin,this.mode);
  if(this.source){
   this.elapsed+=Math.max(0,Math.min(.1,dt));const time=Math.min(1,this.elapsed/.45),t=time*time*(3-2*time),a=this.source.offset,b=view.camera.clone().sub(origin),ra=a.length(),rb=b.length();
   if(time<1&&ra>1e-5&&rb>1e-5){const azimuth=Math.atan2(a.x,a.z)+angle(Math.atan2(b.x,b.z)-Math.atan2(a.x,a.z))*t,elevation=Math.atan2(a.y,Math.hypot(a.x,a.z))*(1-t)+Math.atan2(b.y,Math.hypot(b.x,b.z))*t,radius=ra+(rb-ra)*t,horizontal=Math.cos(elevation)*radius;view.camera.copy(origin).add(new Vector3(Math.sin(azimuth)*horizontal,Math.sin(elevation)*radius,Math.cos(azimuth)*horizontal));view.quaternion.copy(this.source.quaternion.clone().slerp(view.quaternion,t));}
   else this.source=null;
  }
  this.record(view,origin);return view;
 }
}
