// Disc face flags: M3dInit_ParsePSX rewrites opaque bit7; ProcessPolys
// uses bit6 for semi-transparency and bits7..8 for its blend rate.
export function surfaceState(flags=0){
 const semi=!!(flags&64);
 return {visible:semi||!(flags&128),semi,blend:semi?(flags>>7)&3:0,doubleSided:!!(flags&512)};
}
function overlap(a,b){
 // Strict 2D separating-axis test: touching tile edges are not overlays.
 for(const tri of [a,b])for(let i=0;i<3;i++){
  const p=tri[i],q=tri[(i+1)%3],x=q[1]-p[1],y=p[0]-q[0];
  const aa=a.map(v=>v[0]*x+v[1]*y),bb=b.map(v=>v[0]*x+v[1]*y);
  if(Math.min(Math.max(...aa),Math.max(...bb))-Math.max(Math.min(...aa),Math.min(...bb))<=1e-4*Math.hypot(x,y))return false;
 }
 return true;
}
export function levelSurfaces(meshes,selection={}){
 const planes=new Map(),faces=[];
 for(const mesh of meshes)for(let i=0;i<mesh.positions.length/9;i++){
  const object=mesh.objectIds?.[i]??mesh.object,flags=mesh.faceFlags?.[i]??0,state=surfaceState(flags);
  if(!state.visible||selection.only!==undefined&&object!==selection.only||selection.exclude?.has(object)||selection.skipFace?.(mesh,i,state))continue;
  const positions=mesh.positions.slice(i*9,i*9+9),a=positions.slice(0,3),u=positions.slice(3,6).map((v,j)=>v-a[j]),v=positions.slice(6,9).map((v,j)=>v-a[j]);
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...n);if(length<1e-8)continue;
  n=n.map(v=>v/length);const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));if(n[axis]<0)n=n.map(v=>-v);
  const key=[...n.map(v=>Math.round(v*1e5)),Math.round(n.reduce((s,v,j)=>s+v*a[j],0)*100)].join(',');
  const projected=[0,3,6].map(k=>positions.slice(k,k+3).filter((_,j)=>j!==axis));
  const face={mesh,i,object,state,flags,positions,projected,layer:state.semi?1:0};faces.push(face);
  if(!planes.has(key))planes.set(key,[]);planes.get(key).push(face);
 }
 // Fixed source/object order, independent of camera distance and transparent
 // object sorting. PS1 resolved these coplanar faces by draw order alone.
 for(const plane of planes.values()){
  plane.sort((a,b)=>Number(a.state.semi)-Number(b.state.semi)||(a.object??0)-(b.object??0)||a.i-b.i);
  for(let i=0;i<plane.length;i++)for(let j=0;j<i;j++)if(overlap(plane[i].projected,plane[j].projected))plane[i].layer=Math.max(plane[i].layer,plane[j].layer+1);
 }
 const groups=new Map();
 for(const f of faces){
  const partition=selection.partitions?.get(f.object),key=[f.mesh.texture,f.state.semi,f.state.blend,f.state.doubleSided,f.layer,partition??''].join('|');
  if(!groups.has(key))groups.set(key,{name:f.mesh.name,texture:f.mesh.texture,state:f.state,layer:f.layer,positions:[],uvs:[],colors:[]});
  const g=groups.get(key);if(partition!==undefined)g.partition=partition;g.positions.push(...f.positions);g.uvs.push(...f.mesh.uvs.slice(f.i*6,f.i*6+6));g.colors.push(...f.mesh.colors.slice(f.i*9,f.i*9+9));
 }
 return [...groups.values()];
}
// Smooth adjoining bowl faces across material/UV seams while keeping hard
// corners. The source's baked vertex colours are retained independently.
export function smoothSurfaceNormals(geometries){
 const vertices=new Map(),original=new Map();
 for(const geometry of geometries){
  geometry.computeVertexNormals();const p=geometry.attributes.position.array,n=geometry.attributes.normal.array;original.set(geometry,n.slice());
  for(let i=0;i<p.length;i+=3){const key=[p[i],p[i+1],p[i+2]].map(v=>Math.round(v*1e5)).join(',');if(!vertices.has(key))vertices.set(key,[]);vertices.get(key).push({geometry,i});}
 }
 for(const group of vertices.values())for(const {geometry,i} of group){
  const a=original.get(geometry);let x=0,y=0,z=0;
  for(const other of group){const b=original.get(other.geometry),j=other.i;if(a[i]*b[j]+a[i+1]*b[j+1]+a[i+2]*b[j+2]>.5){x+=b[j];y+=b[j+1];z+=b[j+2];}}
  const length=Math.hypot(x,y,z)||1,out=geometry.attributes.normal.array;out[i]=x/length;out[i+1]=y/length;out[i+2]=z/length;
 }
 for(const geometry of geometries)geometry.attributes.normal.needsUpdate=true;
}
