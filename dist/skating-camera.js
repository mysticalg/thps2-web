import {Vector3} from './vendor/three.module.js';
export class SkatingCameraRig {
 constructor(){this.reset();}
 reset(){this.guide=null;this.weight=0;}
 frame(position,heading,{guide=null,high=false,dt=1/60}={}){
  if(guide)this.guide=guide;
  this.weight+=(Number(!!guide)-this.weight)*(1-Math.exp(-10*Math.max(0,dt)));
  const normal=skatingCameraFrame(position,heading,{high});
  if(this.guide&&this.weight>1e-5){
   const air=skatingCameraFrame(position,heading,{guide:this.guide,high});
   normal.camera.lerp(air.camera,this.weight);normal.target.lerp(air.target,this.weight);
  }else if(!guide)this.guide=null;
  return normal;
 }
}
export function skatingCameraFrame(position,heading,{guide=null,high=false}={}){
 const distance=high?14:9.5,target=position.clone(),camera=position.clone();
 if(guide){
  const inward=guide.normal.clone();inward.y=0;inward.normalize();
  const lip=guide.face.minY??Math.min(guide.face.a.y,guide.face.b.y,guide.face.c.y),height=Math.max(0,position.y-lip);
  camera.addScaledVector(inward,distance+Math.min(8,height*.35));
  camera.y=lip+(high?8:5.1)+height*.4;
  target.y+=1.2;
 }else{
  const forward=new Vector3(Math.sin(heading),0,Math.cos(heading));
  camera.addScaledVector(forward,-distance);camera.y+=high?8:5.1;
  target.y+=1.7;target.addScaledVector(forward,3.3);
 }
 return {camera,target};
}
