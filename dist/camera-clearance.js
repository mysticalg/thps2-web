import {Vector3,Quaternion,Matrix4} from './vendor/three.module.js';
const UP=new Vector3(0,1,0),Z=new Vector3(0,0,1);
export const SKATER_CAMERA_CLEARANCE=2.2;
// Only the exceptional close-obstacle case searches a small arc. A clear
// ordinary boom is untouched, including its focal offset and optical roll.
export function keepCameraOutsideSkater(view,origin,cast,preferredDistance=6){
 const offset=view.camera.clone().sub(origin);if(!cast||offset.length()>=SKATER_CAMERA_CLEARANCE-1e-8)return false;
 const forward=new Vector3(0,0,-1).applyQuaternion(view.quaternion),focus=view.camera.clone().addScaledVector(forward,Math.max(0,origin.clone().sub(view.camera).dot(forward)));
 if(offset.lengthSq()<1e-10)offset.copy(forward).negate();offset.normalize();
 const oldRight=new Vector3(1,0,0).applyQuaternion(view.quaternion),oldUp=UP.clone().applyQuaternion(view.quaternion),roll=Math.hypot(oldRight.y,oldUp.y)>1e-6?Math.atan2(oldRight.y,oldUp.y):0;
 const place=candidate=>{view.camera.copy(candidate);const target=focus.clone().sub(candidate);if(target.lengthSq()>1e-10)view.quaternion.setFromRotationMatrix(new Matrix4().lookAt(candidate,focus,UP)).multiply(new Quaternion().setFromAxisAngle(Z,roll)).normalize();return true;};
 let best=null,bestDistance=-1;
 const yaw=Math.atan2(offset.x,offset.z),pitch=Math.atan2(offset.y,Math.hypot(offset.x,offset.z));
 for(const radius of [Math.max(SKATER_CAMERA_CLEARANCE,Math.min(6,preferredDistance)),SKATER_CAMERA_CLEARANCE])for(const elevation of [Math.max(.15,pitch),Math.min(1.4,pitch+.3),.95,1.4])for(const turn of [0,.26,-.26,.52,-.52,1.05,-1.05,Math.PI/2,-Math.PI/2,2.1,-2.1,Math.PI]){
  const direction=new Vector3(Math.sin(yaw+turn)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw+turn)*Math.cos(elevation)),candidate=origin.clone().addScaledVector(direction,radius),probe=candidate.clone().addScaledVector(direction,.35),hit=cast(origin,probe);
  const distance=typeof hit==='number'?hit:hit?.point?origin.distanceTo(hit.point):hit?.distance;
  if(Number.isFinite(distance)&&radius===SKATER_CAMERA_CLEARANCE&&distance>bestDistance+1e-5){best=candidate;bestDistance=distance;}
  if(hit&&(Number.isFinite(distance)?distance<radius+.35:typeof hit!=='number'))continue;
  return place(candidate);
 }
 // A focal point embedded in a prop can block every ray. Prefer an
 // occluded external view to placing the lens inside the rider's mesh.
 return best?place(best):false;
}
