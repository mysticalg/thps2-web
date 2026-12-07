import {keepCameraOutsideSkater} from './camera-clearance.js?v=0.2.150';
import {Vector3,Quaternion,Matrix4} from './vendor/three.module.js';
const UP=new Vector3(0,1,0);
// Point-to-steer needs a stable compass. Follow the body position without
// rotating the view whenever the skater turns; right-stick orbit still works.
export class ArcadeCamera {
 constructor(){this.reset(Math.PI);}
 reset(heading){this.reference=heading;this.anchor=null;this.range=null;this.highBlend=0;this.lastPosition=null;this.probeClock=0;this.velocity=new Vector3();this.zoom=null;this.heldZoom=1;this.zoomHold=0;this.avoidance=0;this.avoidTarget=0;this.avoidHold=0;this.cinematicTime=0;}
 frame(position,high=false){
  return this.pose(position,high?16:11,high?12:7);
 }
 pose(position,distance,height){
  const focus=position.clone().addScaledVector(UP,.8);
  const camera=focus.clone().add(new Vector3(-Math.sin(this.reference)*distance,height,-Math.cos(this.reference)*distance));
  return {camera,quaternion:new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(camera,focus,UP))};
 }
 follow(position,dt,high=false,orbit=null,cast=null,framing={}){
  const elapsed=Math.max(0,Math.min(.1,dt)),first=this.anchor===null,move=this.lastPosition?position.clone().sub(this.lastPosition):new Vector3();
  if(first){this.anchor=position.clone();this.highBlend=high?1:0;}
  this.anchor.x=position.x;this.anchor.z=position.z;
  this.anchor.y+=(position.y-this.anchor.y)*(1-Math.exp(-10*elapsed));
  this.highBlend+=((high?1:0)-this.highBlend)*(1-Math.exp(-6*elapsed));
  const scale=Number.isFinite(framing.zoom)?Math.max(.35,Math.min(2,framing.zoom)):1;
  let view=this.pose(this.anchor,(11+5*this.highBlend)*scale,(7+5*this.highBlend)*scale);if(orbit)view=orbit.apply(view,this.anchor);
  if(framing.cinematic){this.cinematicTime+=elapsed;const center=this.anchor.clone().addScaledVector(UP,.8),offset=view.camera.clone().sub(center);offset.applyAxisAngle(UP,Math.PI/12+Math.sin(this.cinematicTime*.2)*Math.PI/30);view.camera.copy(center).add(offset);view.quaternion.setFromRotationMatrix(new Matrix4().lookAt(view.camera,center,UP));}
  const focus=position.clone().addScaledVector(UP,.8),delta=view.camera.clone().sub(focus),desired=delta.length(),horizontal=delta.clone().setY(0),baseAngle=Math.atan2(delta.y,horizontal.length()),maxExtra=Math.max(0,(Number.isFinite(framing.maxElevation)?Math.max(baseAngle,Math.min(1.43,framing.maxElevation)):1.43)-baseAngle);
  if(horizontal.lengthSq()<1e-10)horizontal.set(-Math.sin(this.reference),0,-Math.cos(this.reference));horizontal.normalize();
  const offsetAt=extra=>horizontal.clone().multiplyScalar(desired*Math.cos(baseAngle+extra)).addScaledVector(UP,desired*Math.sin(baseAngle+extra));
  const safeRange=(from,offset)=>{const hit=cast?.(from,from.clone().add(offset)),d=typeof hit==='number'?hit:hit?.point?from.distanceTo(hit.point):hit?.distance;return Number.isFinite(d)&&d<desired?Math.max(.02,Math.max(d*.5,d-.35)):desired;};
  if(elapsed>1e-8)this.velocity.lerp(move.multiplyScalar(1/elapsed),1-Math.exp(-10*elapsed));
  this.probeClock+=elapsed;this.avoidHold=Math.max(0,this.avoidHold-elapsed);
  if(first||this.probeClock+1e-10>=1/30){
   this.probeClock%=1/30;
   // Forecast only horizontal movement. Animated body height must not create
   // alternating imaginary blockers and pump the zoom in/out.
   const prediction=this.velocity.clone().setY(0).multiplyScalar(.3).clampLength(0,8),ahead=focus.clone().add(prediction),forecast=prediction.lengthSq()>.0001;
   const origins=[focus];
   if(forecast)origins.push(focus.clone().addScaledVector(prediction,.5),ahead);
   // A newly selected camera has no velocity history. Check a small footprint
   // at initialization so the first centimetres of movement cannot reveal a
   // wall edge and force an immediate clearance cut.
   if(first)for(const [x,z] of [[.7,0],[-.7,0],[0,.7],[0,-.7]])origins.push(focus.clone().add(new Vector3(x,0,z)));
   const clear=extra=>{const offset=offsetAt(extra);return origins.every(from=>safeRange(from,offset)>=desired-.001);};
   let required=null;
   if(clear(0))required=0;
   else{let low=0;for(let extra=Math.min(.25,maxExtra);extra>0;extra=Math.min(maxExtra,extra+.25)){
    if(clear(extra)){let high=extra;for(let i=0;i<2;i++){const mid=(low+high)/2;if(clear(mid))high=mid;else low=mid;}required=Math.min(maxExtra,high+.16);break;}
    low=extra;if(extra>=maxExtra)break;
   }}
   if(required===null)this.avoidHold=.8;
   else if(required>0){this.avoidTarget=clear(Math.min(maxExtra,this.avoidTarget))?Math.max(this.avoidTarget,required):required;this.avoidHold=.8;}
   else if(this.avoidHold<=0||!clear(Math.min(maxExtra,this.avoidTarget)))this.avoidTarget=0;
  }
  if(this.avoidHold<=0)this.avoidTarget=0;
  if(first)this.avoidance=Math.min(maxExtra,this.avoidTarget);
  else this.avoidance+=((Math.min(maxExtra,this.avoidTarget))-this.avoidance)*(1-Math.exp(-(this.avoidTarget>this.avoidance?12:1.8)*elapsed));
  this.avoidance=Math.max(0,Math.min(maxExtra,this.avoidance));
  let offset=offsetAt(this.avoidance),limit=Math.min(1,safeRange(focus,offset)/Math.max(1e-8,desired));
  // Interpolation can lag a close silhouette; a held high view can also
  // meet a crossbar with clear space below it. Pick the nearest safe elevation
  // in either direction before considering a shorter boom.
  if(limit<.9999&&cast){
   const start=this.avoidance;let resolved=false;
   for(let step=.05;step<=maxExtra+.05&&!resolved;step+=.05)for(const sign of [-1,1]){
    const extra=Math.max(0,Math.min(maxExtra,start+sign*step));if(Math.abs(extra-start)<1e-8)continue;
    if(safeRange(focus,offsetAt(extra))>=desired-.001){
     let blocked=start,safe=extra;for(let i=0;i<4;i++){const mid=(blocked+safe)/2;if(safeRange(focus,offsetAt(mid))>=desired-.001)safe=mid;else blocked=mid;}
     this.avoidance=Math.max(0,Math.min(maxExtra,safe+sign*.02));this.avoidTarget=this.avoidance;this.avoidHold=.8;
     offset=offsetAt(this.avoidance);limit=Math.min(1,safeRange(focus,offset)/Math.max(1e-8,desired));resolved=true;break;
    }
   }
  }
  // Lift around the skater at the same radius before resorting to a shorter
  // boom. Only a CURRENT obstruction may retract it. Hold any necessary
  // retraction through brief clear gaps, then recover smoothly.
  if(limit<.9999){this.heldZoom=Math.min(this.heldZoom,limit);this.zoomHold=.8;}
  else{this.zoomHold=Math.max(0,this.zoomHold-elapsed);if(this.zoomHold<=0)this.heldZoom=1;}
  if(this.zoom===null)this.zoom=limit;
  else this.zoom+=(this.heldZoom-this.zoom)*(1-Math.exp(-(this.heldZoom<this.zoom?12:1.8)*elapsed));
  this.zoom=Math.min(this.zoom,limit);this.range=desired*this.zoom;
  view.camera.copy(focus).addScaledVector(offset,this.zoom);view.quaternion.setFromRotationMatrix(new Matrix4().lookAt(view.camera,focus,UP));
  if(keepCameraOutsideSkater(view,focus,cast,desired)){this.range=view.camera.distanceTo(focus);this.zoom=this.range/desired;this.heldZoom=Math.max(this.heldZoom,this.zoom);}
  this.lastPosition??=position.clone();this.lastPosition.copy(position);return view;
 }
}
