import {Vector3} from './vendor/three.module.js';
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
