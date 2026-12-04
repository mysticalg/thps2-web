import {Vector3,Quaternion} from './vendor/three.module.js';
const clamp=x=>Math.max(0,Math.min(1,x)),up=new Vector3(0,1,0),ease=t=>t*t*(3-2*t);
export const slopeOlliePose=normalY=>normalY>.35&&normalY<.9999;
// Requested neutral ollie presentation: pop, level at apex, nose-first return.
// The original joint poses and physical air frame remain separate.
export function olliePitch(phase){
 const p=clamp(phase),keys=[[0,0],[.15,20],[.5,0],[.85,-8],[1,-8]];
 for(let i=1;i<keys.length;i++)if(p<=keys[i][0]){const [a,x]=keys[i-1],[b,y]=keys[i];return (x+(y-x)*ease((p-a)/(b-a)))*Math.PI/180;}
 return -8*Math.PI/180;
}
export function frameOlliePose(position,quaternion,pose,phase,mirrored=false){
 if(!pose?.[1]||!pose?.[4])return;
 // Source foot joints1/4; mirror before measuring in world space.
 const foot=i=>new Vector3(pose[i][9]*(mirrored?-1:1),pose[i][10],pose[i][11]).multiplyScalar(1/80),front=foot(1),back=foot(4),center=front.clone().add(back).multiplyScalar(.5),before=center.clone().applyQuaternion(quaternion),direction=front.sub(back).applyQuaternion(quaternion),horizontal=Math.hypot(direction.x,direction.z);
 if(horizontal<1e-6)return;
 const axis=new Vector3(direction.x,0,direction.z).normalize().cross(up),delta=olliePitch(phase)-Math.atan2(direction.y,horizontal);
 quaternion.premultiply(new Quaternion().setFromAxisAngle(axis,delta)).normalize();
 // Rotate around the feet, so leveling cannot move the contact/root anchor.
 position.add(before).sub(center.applyQuaternion(quaternion));
}
