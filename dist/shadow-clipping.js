import {Vector3} from './vendor/three.module.js';
// Project onto one receiver plane, then clip in that plane. Carry source
// weights so point-light projections can be tested against nearer receivers.
export function shadowClipWorkspace(){return {a:[],b:[],records:Array.from({length:12},()=>({point:new Vector3(),source:new Vector3(),weight:1,u:0,v:0})),dir:new Vector3()};}
export function clipShadowTriangle(face,vertices,uvs,direction,light=null,work=shadowClipWorkspace()){
 const n=face.normal;let polygon=work.a,count=0;polygon.length=0;work.b.length=0;const record=()=>work.records[count++];
 for(let i=0;i<3;i++){
  const source=vertices[i],dir=light?work.dir.copy(source).sub(light).normalize():direction,denominator=n.dot(dir);if(Math.abs(denominator)<1e-9)return [];
  const distance=((face.a.x-source.x)*n.x+(face.a.y-source.y)*n.y+(face.a.z-source.z)*n.z)/denominator;if(distance< -1e-6)return [];
  const entry=record(),point=entry.point.copy(source).addScaledVector(dir,Math.max(0,distance)),weight=light?1+Math.max(0,distance)/Math.max(1e-8,source.distanceTo(light)):1;
  entry.weight=weight;entry.source.copy(source).multiplyScalar(weight);entry.u=uvs[i].x*weight;entry.v=uvs[i].y*weight;polygon.push(entry);
 }
 const normal=face.normal,corners=[face.a,face.b,face.c];
 for(let i=0;i<3&&polygon.length;i++){
  const origin=corners[i],end=corners[(i+1)%3],ex=end.x-origin.x,ey=end.y-origin.y,ez=end.z-origin.z,sx=normal.y*ez-normal.z*ey,sy=normal.z*ex-normal.x*ez,sz=normal.x*ey-normal.y*ex,side=p=>(p.point.x-origin.x)*sx+(p.point.y-origin.y)*sy+(p.point.z-origin.z)*sz,out=polygon===work.a?work.b:work.a;out.length=0;
  let a=polygon.at(-1),da=side(a);
  for(const b of polygon){const db=side(b);if((da>=-1e-8)!==(db>=-1e-8)){const t=da/(da-db);const entry=record();entry.point.lerpVectors(a.point,b.point,t);entry.weight=a.weight+(b.weight-a.weight)*t;entry.source.lerpVectors(a.source,b.source,t);entry.u=a.u+(b.u-a.u)*t;entry.v=a.v+(b.v-a.v)*t;out.push(entry);}if(db>=-1e-8)out.push(b);a=b;da=db;}
  polygon=out;
 }
 return polygon;
}
