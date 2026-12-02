import {Vector3,Matrix4,Quaternion} from './vendor/three.module.js';
export function skaterSupportUp(physics,fallback){return physics.grounded||physics.grind||physics.lip?physics.normal:physics.vertGuide?.normal||fallback;}
export function skaterRootPosition(position,up){return position.clone().addScaledVector(up,34.32/80);}
// Recovered skater meshes face opposite the gameplay heading.
export function skaterOrientation(up,heading,guideHeading=null){
  const forward=new Vector3();
  if(guideHeading!==null){
    forward.set(0,-1,0).projectOnPlane(up).normalize();
    forward.applyAxisAngle(up,heading-guideHeading);
  }else forward.set(Math.sin(heading+Math.PI),0,Math.cos(heading+Math.PI)).projectOnPlane(up).normalize();
  if(forward.lengthSq()<1e-8){
    const facing=Math.sin(heading+Math.PI)*up.x+Math.cos(heading+Math.PI)*up.z;
    forward.set(0,Math.abs(up.y)<.9?(facing>=0?-1:1):0,Math.abs(up.y)<.9?0:1).projectOnPlane(up).normalize();
  }
  const right=new Vector3().crossVectors(up,forward).normalize();forward.crossVectors(right,up).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,up,forward));
}
