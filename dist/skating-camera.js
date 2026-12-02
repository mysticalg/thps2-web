import {Vector3} from './vendor/three.module.js';
export class SkatingCameraRig {
 constructor(){this.reset();}
 reset(){this.guide=null;this.away=null;this.weight=0;this.wasAirborne=false;}
 frame(position,heading,{guide=null,high=false,dt=1/60,airborne=false,subject=null,cameraPosition=null}={}){
  if(airborne&&!this.wasAirborne){
   this.guide=guide;
   // Keep the actual approach viewpoint. A guide describes the ramp, not the
   // direction from which the player was watching an oblique or fakie entry.
   this.away=cameraPosition?.clone().sub(position)||guide?.normal.clone()||new Vector3(-Math.sin(heading),0,-Math.cos(heading));
   this.away.y=0;
   if(this.away.lengthSq()<1e-6)this.away.set(-Math.sin(heading),0,-Math.cos(heading));
   this.away.normalize();
  }
  if(guide&&!this.guide)this.guide=guide;
  this.wasAirborne=airborne;
  const guided=airborne||!!guide;
  this.weight+=(Number(guided)-this.weight)*(1-Math.exp(-7*Math.max(0,dt)));
  const normal=skatingCameraFrame(position,heading,{high});
  if(this.weight>1e-5){
   const air=skatingCameraFrame(position,heading,{guide:this.guide,high,airborne:true,subject,away:this.away});
   normal.camera.lerp(air.camera,this.weight);normal.target.lerp(air.target,this.weight);
  }else if(!guide)this.guide=null;
  return normal;
 }
}
export function skatingCameraFrame(position,heading,{guide=null,high=false,airborne=false,subject=null,away=null}={}){
 const distance=high?14:9.5,target=position.clone(),camera=position.clone();
 if(guide||airborne){
  away=away?.clone()|| (guide?guide.normal.clone():new Vector3(-Math.sin(heading),0,-Math.cos(heading)));
  away.y=0;away.normalize();
  target.copy(subject||position.clone().addScaledVector(guide?.normal||new Vector3(0,1,0),1.2));
  camera.copy(target).addScaledVector(away,distance);
  camera.y+=distance*Math.tan((high?28:22)*Math.PI/180);
 }else{
  const forward=new Vector3(Math.sin(heading),0,Math.cos(heading));
  camera.addScaledVector(forward,-distance);camera.y+=high?8:5.1;
  target.y+=1.7;target.addScaledVector(forward,3.3);
 }
 return {camera,target};
}
// Clamp the final smoothed position, so interpolation cannot carry the camera
// through a wall even when both its previous and desired positions are clear.
export function constrainSkatingCamera(cameraPosition,origin,hitDistance,padding=.35){
 const delta=cameraPosition.clone().sub(origin),length=delta.length();
 if(length>1e-8&&Number.isFinite(hitDistance)&&hitDistance<length)
  cameraPosition.copy(origin).addScaledVector(delta,Math.max(hitDistance*.5,hitDistance-padding)/length);
 return cameraPosition;
}
export function followAirTranslation(cameraPosition,previousPosition,position,airborne){
 if(airborne)cameraPosition.add(position.clone().sub(previousPosition));
 previousPosition.copy(position);
}
