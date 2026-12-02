import {Vector3} from './vendor/three.module.js';
export class SkatingCameraRig {
 constructor(){this.reset();}
 reset(){this.guide=null;this.weight=0;this.wasAirborne=false;}
 frame(position,heading,{guide=null,high=false,dt=1/60,airborne=false,subject=null}={}){
  if(airborne&&!this.wasAirborne)this.guide=guide;
  if(guide&&!this.guide)this.guide=guide;
  this.wasAirborne=airborne;
  const guided=!!guide||(airborne&&!!this.guide);
  this.weight+=(Number(guided)-this.weight)*(1-Math.exp(-7*Math.max(0,dt)));
  const normal=skatingCameraFrame(position,heading,{high,airborne,subject});
  if(this.guide&&this.weight>1e-5){
   const air=skatingCameraFrame(position,heading,{guide:this.guide,high,airborne,subject});
   normal.camera.lerp(air.camera,this.weight);normal.target.lerp(air.target,this.weight);
  }else if(!guide)this.guide=null;
  return normal;
 }
}
export function skatingCameraFrame(position,heading,{guide=null,high=false,airborne=false,subject=null}={}){
 const distance=high?14:9.5,target=position.clone(),camera=position.clone();
 if(guide||airborne){
  const away=guide?guide.normal.clone():new Vector3(-Math.sin(heading),0,-Math.cos(heading));
  away.y=0;away.normalize();
  target.copy(subject||position.clone().addScaledVector(guide?.normal||new Vector3(0,1,0),1.2));
  camera.copy(target).addScaledVector(away,distance);
  camera.y+=distance*Math.tan((high?20:12)*Math.PI/180);
 }else{
  const forward=new Vector3(Math.sin(heading),0,Math.cos(heading));
  camera.addScaledVector(forward,-distance);camera.y+=high?8:5.1;
  target.y+=1.7;target.addScaledVector(forward,3.3);
 }
 return {camera,target};
}
export function followAirTranslation(cameraPosition,previousPosition,position,airborne){
 if(airborne)cameraPosition.add(position.clone().sub(previousPosition));
 previousPosition.copy(position);
}
