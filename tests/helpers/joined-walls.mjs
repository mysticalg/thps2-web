import {Vector3 as V} from '../../dist/vendor/three.module.js';
const face=(a,b,c)=>({a:a.toArray().map(x=>x*80),b:b.toArray().map(x=>x*80),c:c.toArray().map(x=>x*80),surface:256});
export function joinedWalls(degrees,sign=1){
 const normal=new V(Math.cos(degrees*Math.PI/180),0,Math.sin(degrees*Math.PI/180)*sign),u=new V(-normal.z*sign,0,normal.x*sign),a=new V(0,-40,0),b=new V(0,40,0),c=u.clone().multiplyScalar(40).setY(40),d=u.clone().multiplyScalar(40).setY(-40);
 return {normal,faces:[face(new V(0,-40,-40*sign),new V(0,40,-40*sign),b),face(new V(0,-40,-40*sign),b,a),face(a,b,c),face(a,c,d)]};
}
