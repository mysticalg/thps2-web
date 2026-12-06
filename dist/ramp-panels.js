import {World} from './physics.js?v=0.2.142';
import {Vector3} from './vendor/three.module.js';
import {movementCollisionFace,airGuideFace} from './collision-face.js?v=0.2.142';

const pointKey=p=>p.map(n=>Math.round(n*1e5)).join(','),faceKey=p=>p.map(pointKey).sort().join('|'),edgeKey=(a,b)=>[pointKey(a),pointKey(b)].sort().join('|');
const children=[[0,3,5],[3,1,4],[5,4,2],[3,4,5]],pairs=[[0,1],[1,2],[2,0]];
// One load-time Hermite midpoint refinement, shared by the visible ramp and
// its movement/camera/shadow triangles. This is optional browser geometry,
// not a claim that the original disc contains higher-resolution surfaces.
export function refineRampPanels(data,{maxOffset=.12,profileOnly=false}={}){
 const coarse=new World(data.collision.map((f,index)=>({...f,rampIndex:index}))),eligible=coarse.faces.filter(f=>movementCollisionFace(f)&&(f.surface&32)&&!airGuideFace(f)&&!(f.flags&64)&&!(f.surface&256)&&f.cornerNormals?.length===3),edges=new Map(),midpoints=new Map(),refined=new Map(),renderSplits=new Map();
 const original=f=>{const source=data.collision[f.rampIndex];return [source.a,source.b,source.c];};
 for(const face of eligible){const p=original(face);for(const [a,b] of pairs){const key=edgeKey(p[a],p[b]);if(!edges.has(key))edges.set(key,[]);edges.get(key).push({face,a,b,points:p});}}
 let movedEdges=0,largestOffset=0;
 for(const [key,entries] of edges){
  const first=entries[0],a=new Vector3(...first.points[first.a]).multiplyScalar(1/80),b=new Vector3(...first.points[first.b]).multiplyScalar(1/80),middle=a.clone().add(b).multiplyScalar(.5),d=b.clone().sub(a);
  // The authored perimeter (coping/deck, stairs, walls and guide curtains)
  // stays exact. Hard ramp creases also retain their source edge.
  if(entries.length===2&&entries[0].face.normal.dot(entries[1].face.normal)>.85){
   const na=first.face.cornerNormals[first.a],nb=first.face.cornerNormals[first.b],offset=nb.clone().multiplyScalar(d.dot(nb)).addScaledVector(na,-d.dot(na)).multiplyScalar(.125),limit=Math.min(Math.max(0,maxOffset),d.length()*.08,...entries.map(e=>e.face.triangle.getArea()*.16/d.length()));
   if(profileOnly){
    const axis=first.face.normal.clone().setY(0).normalize(),qa=new Vector3(na.dot(axis),na.y,0).normalize(),qb=new Vector3(nb.dot(axis),nb.y,0).normalize(),delta=new Vector3(d.dot(axis),d.y,0),bend=qb.clone().multiplyScalar(delta.dot(qb)).addScaledVector(qa,-delta.dot(qa)).multiplyScalar(.125);offset.copy(axis.multiplyScalar(bend.x)).setY(bend.y);
   }
   // With the old rim pinned, bulging a vertical panel makes its upper half
   // overhang and reverses the support frame. Keep near-vert source planes
   // exact until the circumference can be curved together with that rim.
   const vertical=entries.filter(e=>Math.abs(e.face.normal.y)<.13).map(e=>e.face.normal);
   if(vertical.length===2&&Math.abs(vertical[0].dot(vertical[1]))<.99999){const axis=new Vector3().crossVectors(vertical[0],vertical[1]).normalize();offset.copy(axis.multiplyScalar(offset.dot(axis)));}else if(vertical.length)offset.projectOnPlane(vertical[0]);
   if(offset.length()>limit)offset.setLength(limit);
   if(offset.lengthSq()>1e-12){middle.add(offset);movedEdges++;largestOffset=Math.max(largestOffset,offset.length());}
  }
  midpoints.set(key,middle.multiplyScalar(80).toArray());
 }
 for(const face of eligible){
  const p=original(face),m=pairs.map(([a,b])=>midpoints.get(edgeKey(p[a],p[b])));
  if(!m.some((point,i)=>point.some((n,j)=>Math.abs(n-(p[pairs[i][0]][j]+p[pairs[i][1]][j])/2)>1e-5)))continue;
  const points=[...p,...m],split=children.map(indices=>indices.map(i=>points[i]));refined.set(face.rampIndex,split);renderSplits.set(faceKey(p),split);
 }
 const nativeNormals=new Map(eligible.map(f=>[f.rampIndex,f.normal.toArray()]));
 const collision=data.collision.flatMap((face,index)=>{const split=refined.get(index);return split?split.map(([a,b,c],child)=>({...face,a,b,c,rampParent:index,rampChild:child,rampNativeNormal:nativeNormals.get(index)})):[face];});
 let visibleRefined=0;
 const meshes=data.meshes.map(mesh=>{
  let changed=false;const positions=[],uvs=[],colors=[],faceFlags=[],surfaceFlags=[],objectIds=[];
  for(let index=0;index<mesh.positions.length/9;index++){
   const source=mesh.positions.slice(index*9,index*9+9),points=[source.slice(0,3),source.slice(3,6),source.slice(6,9)],flags=mesh.faceFlags?.[index]??0,split=!(flags&192)&&renderSplits.get(faceKey(points));
   if(!split){positions.push(...source);uvs.push(...mesh.uvs.slice(index*6,index*6+6));colors.push(...mesh.colors.slice(index*9,index*9+9));faceFlags.push(flags);surfaceFlags.push(mesh.surfaceFlags?.[index]??0);objectIds.push(mesh.objectIds?.[index]??mesh.object);continue;}
   changed=true;visibleRefined++;
   // Collision winding may differ from render winding. Attribute coordinates
   // follow each original render vertex and its undirected edge midpoint.
   const values=[...points,...pairs.map(([a,b])=>midpoints.get(edgeKey(points[a],points[b])))],uvPoints=[...Array(3)].map((_,i)=>mesh.uvs.slice(index*6+i*2,index*6+i*2+2)),colourPoints=[...Array(3)].map((_,i)=>mesh.colors.slice(index*9+i*3,index*9+i*3+3));
   for(const [a,b] of pairs){uvPoints.push(uvPoints[a].map((n,i)=>(n+uvPoints[b][i])/2));colourPoints.push(colourPoints[a].map((n,i)=>(n+colourPoints[b][i])/2));}
   for(const indices of children){positions.push(...indices.flatMap(i=>values[i]));uvs.push(...indices.flatMap(i=>uvPoints[i]));colors.push(...indices.flatMap(i=>colourPoints[i]));faceFlags.push(flags);surfaceFlags.push(mesh.surfaceFlags?.[index]??0);objectIds.push(mesh.objectIds?.[index]??mesh.object);}
  }
  return changed?{...mesh,positions,uvs,colors,faceFlags,...(mesh.surfaceFlags?{surfaceFlags}:{}),...(mesh.objectIds?{objectIds}:{})}:mesh;
 });
 return {meshes,collision,stats:{sourceRampTriangles:eligible.length,refinedRampTriangles:refined.size,visibleRefinedTriangles:visibleRefined,movedEdges,maxOffset:largestOffset,sourceCollisionTriangles:data.collision.length,collisionTriangles:collision.length,sourceRenderTriangles:data.meshes.reduce((n,m)=>n+m.positions.length/9,0),renderTriangles:meshes.reduce((n,m)=>n+m.positions.length/9,0)}};
}
