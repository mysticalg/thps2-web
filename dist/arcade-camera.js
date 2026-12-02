import {Vector3,Quaternion,Matrix4} from './vendor/three.module.js';
const UP=new Vector3(0,1,0);
// Point-to-steer needs a stable compass. Follow the body position without
// rotating the view whenever the skater turns; right-stick orbit still works.
export class ArcadeCamera {
 constructor(){this.reference=Math.PI;}
 reset(heading){this.reference=heading;}
 frame(position,high=false){
  const focus=position.clone().addScaledVector(UP,.8),distance=high?16:11,height=high?12:7;
  const camera=focus.clone().add(new Vector3(-Math.sin(this.reference)*distance,height,-Math.cos(this.reference)*distance));
  return {camera,quaternion:new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(camera,focus,UP))};
 }
}
