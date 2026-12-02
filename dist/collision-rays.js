import {Ray,Vector3} from './vendor/three.module.js';
// Static source triangles, dynamic enable/flag filters at query time. A3D
// hierarchy keeps high-air shadows and long camera rays out of unrelated cells.
function nearBox(b,o,d,limit){
 let near=0,far=limit;
 for(let axis=0;axis<3;axis++){
  const p=axis===0?o.x:axis===1?o.y:o.z,v=axis===0?d.x:axis===1?d.y:d.z;
  if(Math.abs(v)<1e-12){if(p<b[axis]||p>b[axis+3])return Infinity;continue;}
  let a=(b[axis]-p)/v,c=(b[axis+3]-p)/v;if(a>c){const t=a;a=c;c=t;}
  near=Math.max(near,a);far=Math.min(far,c);if(near>far)return Infinity;
 }
 return near;
}
function build(items){
 const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const item of items)for(let i=0;i<3;i++){bounds[i]=Math.min(bounds[i],item.bounds[i]);bounds[i+3]=Math.max(bounds[i+3],item.bounds[i+3]);}
 if(items.length<=8)return {bounds,items};
 const spans=[0,1,2].map(i=>bounds[i+3]-bounds[i]),axis=spans.indexOf(Math.max(...spans));items.sort((a,b)=>(a.bounds[axis]+a.bounds[axis+3])-(b.bounds[axis]+b.bounds[axis+3]));const mid=items.length>>1;
 return {bounds,left:build(items.slice(0,mid)),right:build(items.slice(mid))};
}
export class CollisionRayIndex {
 constructor(faces){
  this.root=build(faces.map(face=>({face,bounds:[Math.min(face.a.x,face.b.x,face.c.x),face.minY,Math.min(face.a.z,face.b.z,face.c.z),Math.max(face.a.x,face.b.x,face.c.x),face.maxY,Math.max(face.a.z,face.b.z,face.c.z)]})));
  this.ray=new Ray();this.point=new Vector3();this.stats={rays:0,boxes:0,triangles:0};
 }
 cast(origin,direction,maxDistance,filter){
  if(!(maxDistance>0))return null;const ray=this.ray.set(origin,direction),stack=[this.root],stats=this.stats;stats.rays++;let nearest=maxDistance,best=null;
  while(stack.length){
   const node=stack.pop();stats.boxes++;if(nearBox(node.bounds,origin,direction,nearest)===Infinity)continue;
   if(node.items){for(const {face,bounds} of node.items){
    if(nearBox(bounds,origin,direction,nearest)===Infinity||!filter(face))continue;stats.triangles++;
    const point=ray.intersectTriangle(face.a,face.b,face.c,false,this.point);if(!point)continue;const distance=point.distanceTo(origin);
    if(distance<=nearest){nearest=distance;best={face,point:point.clone(),distance};}
   }}else{
    const left=nearBox(node.left.bounds,origin,direction,nearest),right=nearBox(node.right.bounds,origin,direction,nearest);
    if(left<right){if(right!==Infinity)stack.push(node.right);if(left!==Infinity)stack.push(node.left);}else{if(left!==Infinity)stack.push(node.left);if(right!==Infinity)stack.push(node.right);}
   }
  }
  return best;
 }
}
