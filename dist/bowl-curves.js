import {Vector3,Triangle} from './vendor/three.module.js';
import {movementCollisionFace,airGuideFace} from './collision-face.js?v=0.2.126';
const pairs=[[0,1],[1,2],[2,0]],key=p=>p.map(v=>Math.round(v*1e5)).join(','),edgeKey=(a,b)=>[key(a),key(b)].sort().join('|'),clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const splits={1:[[0,3,2],[3,1,2]],2:[[1,4,0],[4,2,0]],4:[[2,5,1],[5,0,1]],3:[[1,4,3],[0,3,2],[3,4,2]],6:[[2,5,4],[1,4,0],[4,5,0]],5:[[0,3,5],[2,5,1],[5,3,1]],7:[[0,3,5],[3,1,4],[5,4,2],[3,4,5]]};
const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])/2);
// Keep original command/goal identities, but move their broad-phase boxes
// with the same polygons used by the physical and visible park.
export function curveParkTriggers(data,collision,curve){
 const ids=new Set(data.gaps.flatMap(g=>g.objects.filter(o=>o.source==='marseille').map(o=>o.object))),bounds=new Map();
 for(const f of collision)if(ids.has(f.object)){if(!bounds.has(f.object))bounds.set(f.object,[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]);const box=bounds.get(f.object);for(const p of [f.a,f.b,f.c])for(let axis=0;axis<3;axis++){box[0][axis]=Math.min(box[0][axis],p[axis]);box[1][axis]=Math.max(box[1][axis],p[axis]);}}
 return {...data,gaps:data.gaps.map(g=>({...g,objects:g.objects.map(o=>o.source==='marseille'&&bounds.has(o.object)?{...o,bounds:bounds.get(o.object),...(o.position?{position:curve.map(o.position)}:{})}:o)}))};
}
// One load-time deformation field is shared by art, movement, guide curtains,
// coping and rails. All distances/limits below are metres; asset points use80/m.
export class BowlCurveField {
 constructor(data,{maxOffset=.6,influence=1.4}={}){
  this.influence=influence;this.cache=new Map();this.grid=new Map();this.normals=new Map();
  const all=[];for(const [curveSource,f] of data.collision.entries())if(movementCollisionFace(f)&&(f.surface&32)&&!(f.flags&64)&&!(f.surface&256)){const p=[f.a,f.b,f.c].map(v=>new Vector3(...v).multiplyScalar(1/80)),triangle=new Triangle(...p),normal=triangle.getNormal(new Vector3());if(normal.lengthSq()<.1)continue;all.push({...f,a:p[0],b:p[1],c:p[2],triangle,normal,supportNormal:normal.y<0?normal.clone().negate():normal.clone(),curveSource,minY:Math.min(...p.map(v=>v.y)),maxY:Math.max(...p.map(v=>v.y))});}
  const faces=all.filter(f=>f.minY> -40&&f.maxY<40),corners=new Map(),edges=new Map();this.sourceRampTriangles=all.length;
  for(const f of faces){this.normals.set(f.curveSource,f.normal.toArray());const n=f.supportNormal.clone().setY(0);if(n.lengthSq()<1e-6)continue;n.normalize();const p=[f.a,f.b,f.c];
   for(let i=0;i<3;i++){const k=key(p[i].toArray()),u=p[(i+1)%3].clone().sub(p[i]).normalize(),v=p[(i+2)%3].clone().sub(p[i]).normalize(),angle=Math.acos(Math.max(-1,Math.min(1,u.dot(v))));if(!corners.has(k))corners.set(k,[]);corners.get(k).push({n,angle});}
   for(const [a,b] of pairs){const k=edgeKey(p[a].toArray(),p[b].toArray());if(!edges.has(k))edges.set(k,[]);edges.get(k).push({f,a,b,p,n});}
  }
  const radial=(point,seed)=>{const n=new Vector3();for(const row of corners.get(key(point.toArray()))||[])if(row.n.dot(seed)>.5)n.addScaledVector(row.n,row.angle);return n.lengthSq()?n.normalize():seed.clone();};
  this.drivers=[];this.rims=[];this.maxOffset=0;
  for(const entries of edges.values()){
   const e=entries[0],a=e.p[e.a],b=e.p[e.b],delta=b.clone().sub(a),horizontal=delta.clone().setY(0),length=horizontal.length();if(length<.15||Math.abs(delta.y)>.08)continue;
   const na=radial(a,e.n),nb=radial(b,e.n),ca=na.multiplyScalar(-horizontal.dot(na)),cb=nb.multiplyScalar(-horizontal.dot(nb));

   const peak=Math.max(...[.25,.5,.75].map(t=>ca.clone().multiplyScalar(t*t*t-2*t*t+t).addScaledVector(cb,t*t*t-t*t).length())),scale=Math.min(1,Math.min(maxOffset,length*.12)/Math.max(peak,1e-12));ca.multiplyScalar(scale);cb.multiplyScalar(scale);this.maxOffset=Math.max(this.maxOffset,peak*scale);
   const rim=entries.length===1&&Math.abs(delta.y)<.08&&Math.min(a.y,b.y)>e.f.maxY-.02;
   const driver={a,b,delta,horizontal,length,ca,cb,rim,curve:peak*scale>1e-6};this.drivers.push(driver);if(rim)this.rims.push(driver);
   this.index(this.grid,driver);
  }

  // A narrow ridge has two close parallel rims. Use one centreline bend so
  // their independently inferred tangents cannot squeeze the strip inside out.
  const parents=this.rims.map((_,i)=>i),root=i=>parents[i]===i?i:parents[i]=root(parents[i]);
  for(let i=0;i<this.rims.length;i++)for(let j=i+1;j<this.rims.length;j++){
   const a=this.rims[i],b=this.rims[j],u=a.horizontal.clone().normalize(),dot=u.dot(b.horizontal.clone().normalize());if(Math.abs(dot)<.995||Math.abs(a.a.y-b.a.y)>.03||Math.abs(a.length-b.length)>.15)continue;
   const point=dot>0?b.a:b.b,delta=point.clone().sub(a.a),along=delta.dot(u),distance=delta.addScaledVector(u,-along).setY(0).length();if(Math.abs(along)<.1&&distance>.0001&&distance<.65)parents[root(j)]=root(i);
  }
  const groups=new Map();for(let i=0;i<this.rims.length;i++){const r=root(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(this.rims[i]);}
  this.pairedRimGroups=0;for(const group of groups.values())if(group.length>1){this.pairedRimGroups++;const forward=group[0].horizontal,ca=new Vector3(),cb=new Vector3();for(const d of group){const same=forward.dot(d.horizontal)>0;ca.addScaledVector(same?d.ca:d.cb,same?1:-1);cb.addScaledVector(same?d.cb:d.ca,same?1:-1);}ca.divideScalar(group.length);cb.divideScalar(group.length);for(const d of group){const same=forward.dot(d.horizontal)>0;d.ca.copy(same?ca:cb).multiplyScalar(same?1:-1);d.cb.copy(same?cb:ca).multiplyScalar(same?1:-1);}}

 }
 index(grid,d){const r=this.influence;for(let x=Math.floor((Math.min(d.a.x,d.b.x)-r)/4);x<=Math.floor((Math.max(d.a.x,d.b.x)+r)/4);x++)for(let z=Math.floor((Math.min(d.a.z,d.b.z)-r)/4);z<=Math.floor((Math.max(d.a.z,d.b.z)+r)/4);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(d);}}
 offset(p,rows){
  const sum=new Vector3(),r2=this.influence**2;let total=0,nearest=Infinity,height=0;
  for(const d of rows){const axis=d.horizontal,size=axis.lengthSq(),relative=p.clone().sub(d.a);relative.y=0;const t=clamp(relative.dot(axis)/size),distance=relative.addScaledVector(axis,-t).lengthSq();if(distance>=r2)continue;
   if(distance<nearest){nearest=distance;height=d.a.y+(d.b.y-d.a.y)*t;}
   const u=t*t*t-2*t*t+t,v=t*t*t-t*t,w=(1-distance/r2)**2/(distance+.03**2),o=d.ca.clone().multiplyScalar(u).addScaledVector(d.cb,v);sum.addScaledVector(o,w);total+=w;
  }
  return {offset:total?sum.divideScalar(total).multiplyScalar(1-smooth((Math.sqrt(nearest)/this.influence-.4)/.6)):sum,height,distance:nearest};
 }
 map(point){
  const k=key(point);if(this.cache.has(k))return this.cache.get(k);const p=new Vector3(...point).multiplyScalar(1/80),cell=Math.floor(p.x/4)+','+Math.floor(p.z/4),curve=this.offset(p,this.grid.get(cell)||[]);const result=p.add(curve.offset).multiplyScalar(80).toArray();this.cache.set(k,result);return result;
 }
 split(a,b,tolerance=.015){
  const fa=this.map(a),fb=this.map(b);return [.25,.5,.75].some(t=>{const p=a.map((v,i)=>v+(b[i]-v)*t),q=this.map(p);return Math.hypot(...q.map((v,i)=>v-fa[i]-(fb[i]-fa[i])*t))>tolerance*80;});
 }
 releaseCache(){this.cache.clear();}
 rails(rails,{passes=2,tolerance=.015}={}){
  return rails.flatMap(rail=>{let segments=[[rail.a.toArray().map(v=>v*80),rail.b.toArray().map(v=>v*80)]];for(let i=0;i<passes;i++)segments=segments.flatMap(([a,b])=>Math.hypot(...a.map((v,j)=>(v-b[j])/80))>.5&&this.split(a,b,tolerance)?[[a,midpoint(a,b)],[midpoint(a,b),b]]:[[a,b]]);return segments.map(([a,b],index)=>({...rail,a:new Vector3(...this.map(a)).multiplyScalar(1/80),b:new Vector3(...this.map(b)).multiplyScalar(1/80),curveSegment:index}));});
 }
}

// Resolve existing coarse/fine T junctions before bending a straight seam.
// Otherwise its two sides can approximate the same curve at different chords.
function conformEdges(records){
 const unique=new Map();for(const f of records)for(const [a,b] of pairs){const k=edgeKey(f.p[a],f.p[b]);if(!unique.has(k))unique.set(k,{a:f.p[a],b:f.p[b]});}
 const bins=new Map(),groups=[];
 for(const edge of unique.values()){
  const a=new Vector3(...edge.a),b=new Vector3(...edge.b),dir=b.clone().sub(a);if(dir.lengthSq()<1e-12)continue;dir.normalize();if((Math.abs(dir.x)>1e-8?dir.x:Math.abs(dir.y)>1e-8?dir.y:dir.z)<0)dir.negate();const direction=dir.toArray().map(v=>Math.round(v*1e6)).join(','),moment=new Vector3().crossVectors(a,dir).multiplyScalar(10).floor();let group=null;
  for(let x=-1;x<=1&&!group;x++)for(let y=-1;y<=1&&!group;y++)for(let z=-1;z<=1&&!group;z++)for(const g of bins.get(direction+'|'+[moment.x+x,moment.y+y,moment.z+z].join(','))||[]){if(new Vector3().crossVectors(a.clone().sub(g.origin),g.dir).length()<1e-5&&new Vector3().crossVectors(b.clone().sub(g.origin),g.dir).length()<1e-5){group=g;break;}}
  if(!group){group={origin:a,dir,points:new Map()};groups.push(group);const k=direction+'|'+moment.toArray().join(',');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(group);}edge.group=group;group.points.set(key(edge.a),edge.a);group.points.set(key(edge.b),edge.b);
 }
 for(const g of groups)g.sorted=[...g.points.values()].map(p=>({p,t:new Vector3(...p).sub(g.origin).dot(g.dir)})).sort((a,b)=>a.t-b.t).filter((row,i,rows)=>!i||row.t-rows[i-1].t>1e-5);
 for(const edge of unique.values()){if(!edge.group){edge.points=[];continue;}const g=edge.group,a=new Vector3(...edge.a).sub(g.origin).dot(g.dir),b=new Vector3(...edge.b).sub(g.origin).dot(g.dir);edge.points=g.sorted.filter(row=>row.t>Math.min(a,b)+1e-5&&row.t<Math.max(a,b)-1e-5).map(row=>({p:row.p,t:(row.t-a)/(b-a)})).sort((a,b)=>a.t-b.t);}
 let changed=0;const interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),mean=rows=>rows&&rows[0].map((_,i)=>rows.reduce((n,row)=>n+row[i],0)/3);
 const faces=records.flatMap(f=>{const boundary=[];let split=false;for(const [a,b] of pairs){boundary.push({p:f.p[a],uv:f.uv?.[a],colour:f.colour?.[a]});const edge=unique.get(edgeKey(f.p[a],f.p[b])),forward=key(f.p[a])===key(edge.a);for(const row of forward?edge.points:edge.points.slice().reverse()){const t=forward?row.t:1-row.t;boundary.push({p:row.p,uv:f.uv&&interpolate(f.uv[a],f.uv[b],t),colour:f.colour&&interpolate(f.colour[a],f.colour[b],t)});split=true;}}
  if(!split)return [f];changed++;const polygon=boundary.slice(),triangles=[],normal=new Triangle(...f.p.map(p=>new Vector3(...p))).getNormal(new Vector3());
  while(polygon.length>3){let ear=-1,quality=-1;for(let i=0;i<polygon.length;i++){const a=polygon[(i+polygon.length-1)%polygon.length],b=polygon[i],c=polygon[(i+1)%polygon.length],triangle=new Triangle(...[a,b,c].map(v=>new Vector3(...v.p))),area=triangle.getArea();if(area<1e-7||triangle.getNormal(new Vector3()).dot(normal)<.99)continue;let blocked=false;
    for(let j=0;j<polygon.length;j++)if(j!==i&&j!==(i+1)%polygon.length&&j!==(i+polygon.length-1)%polygon.length){const bary=triangle.getBarycoord(new Vector3(...polygon[j].p),new Vector3());if(bary&&bary.x>=-1e-8&&bary.y>=-1e-8&&bary.z>=-1e-8){blocked=true;break;}}
    const score=area/(triangle.a.distanceToSquared(triangle.b)+triangle.b.distanceToSquared(triangle.c)+triangle.c.distanceToSquared(triangle.a));if(!blocked&&score>quality){quality=score;ear=i;}}
   if(ear<0)throw Error('Could not conform a source triangle boundary');triangles.push([polygon[(ear+polygon.length-1)%polygon.length],polygon[ear],polygon[(ear+1)%polygon.length]]);polygon.splice(ear,1);
  }triangles.push(polygon);return triangles.map(rows=>({...f,p:rows.map(v=>v.p),...(f.uv?{uv:rows.map(v=>v.uv),colour:rows.map(v=>v.colour)}:{}),split:true}));});return {faces,changed};
}

function splitFaces(faces,marked){return faces.flatMap(f=>{const mask=pairs.reduce((n,[a,b],i)=>n|(marked.has(edgeKey(f.p[a],f.p[b]))?1<<i:0),0);if(!mask)return [f];const extend=p=>p&&[...p,...pairs.map(([a,b])=>midpoint(p[a],p[b]))],p=extend(f.p),uv=extend(f.uv),colour=extend(f.colour);return splits[mask].map(indices=>({...f,p:indices.map(i=>p[i]),...(uv?{uv:indices.map(i=>uv[i]),colour:indices.map(i=>colour[i])}:{}),split:true}));});}

export function curveBowlGeometry(data,options={}){
 const field=new BowlCurveField(options.fieldSource??data,options),passes=options.passes??2,tolerance=options.tolerance??.015,records=[];
 for(const [index,f] of data.collision.entries())records.push({p:[f.a,f.b,f.c],kind:'collision',parent:index,source:f});
 for(const [meshIndex,m] of data.meshes.entries())for(let index=0;index<m.positions.length/9;index++)records.push({p:[0,1,2].map(j=>m.positions.slice(index*9+j*3,index*9+j*3+3)),uv:[0,1,2].map(j=>m.uvs.slice(index*6+j*2,index*6+j*2+2)),colour:[0,1,2].map(j=>m.colors.slice(index*9+j*3,index*9+j*3+3)),kind:'render',meshIndex,parent:index,source:m});
 for(const f of records){const order=[0,1,2].sort((a,b)=>key(f.p[a])<key(f.p[b])?-1:key(f.p[a])>key(f.p[b])?1:0);f.reversed=order.reduce((n,v,i)=>n+order.slice(i+1).filter(w=>w<v).length,0)%2===1;f.p=order.map(i=>f.p[i]);if(f.uv){f.uv=order.map(i=>f.uv[i]);f.colour=order.map(i=>f.colour[i]);}}
 const conformed=conformEdges(records);let faces=conformed.faces,markedEdges=0;
 for(let pass=0;pass<passes;pass++){
  const edges=new Map();for(const f of faces)for(const [a,b] of pairs){const k=edgeKey(f.p[a],f.p[b]);if(!edges.has(k))edges.set(k,[f.p[a],f.p[b]]);}const marked=new Set([...edges].filter(([,p])=>field.split(...p,tolerance)).map(([k])=>k));markedEdges+=marked.size;if(!marked.size)break;
  faces=splitFaces(faces,marked);
 }
 let repairPasses=0,repairedTriangles=0;for(;repairPasses<3;repairPasses++){
  const bad=faces.filter(f=>{const a=new Triangle(...f.p.map(p=>new Vector3(...p))),b=new Triangle(...f.p.map(p=>new Vector3(...field.map(p))));return a.getArea()>1e-7&&a.getNormal(new Vector3()).dot(b.getNormal(new Vector3()))<.5;});if(!bad.length)break;repairedTriangles+=bad.length;const marked=new Set();for(const f of bad)for(const [a,b] of pairs)marked.add(edgeKey(f.p[a],f.p[b]));markedEdges+=marked.size;faces=splitFaces(faces,marked);
 }
 const collision=[],byMesh=new Map(),changedRamp=new Set();let maxMove=0,inverted=0;
 for(const f of faces){const p=f.p.map(v=>field.map(v));for(let i=0;i<3;i++)maxMove=Math.max(maxMove,Math.hypot(...p[i].map((v,j)=>(v-f.p[i][j])/80)));const normal=v=>new Triangle(...v.map(p=>new Vector3(...p))).getNormal(new Vector3()),n=normal(p),old=normal(f.p);if(n.dot(old)<.5)inverted++;
  if(f.kind==='collision'){
   const source=f.source,changed=f.split||p.some((point,i)=>point.some((v,j)=>Math.abs(v-f.p[i][j])>1e-6));if(!changed){collision.push(source);continue;}const out=f.reversed?[p[0],p[2],p[1]]:p,result={...source,a:out[0],b:out[1],c:out[2],curveParent:source.geometrySource??f.parent};
   if(field.normals.has(source.geometrySource??f.parent)){const parent=source.geometrySource??f.parent;result.rampParent=parent;result.rampNativeNormal=source.rampNativeNormal??field.normals.get(parent);changedRamp.add(parent);}
   if(airGuideFace(source)&&source.nativeGuideNormal){const incoming=new Vector3(source.nativeGuideNormal[0],-source.nativeGuideNormal[1],source.nativeGuideNormal[2]);if(n.dot(incoming)<0)n.negate();result.nativeGuideNormal=[Math.round(n.x*4096),Math.round(-n.y*4096),Math.round(n.z*4096)];}collision.push(result);
  }else{if(!byMesh.has(f.meshIndex))byMesh.set(f.meshIndex,[]);byMesh.get(f.meshIndex).push({...f,p:f.reversed?[p[0],p[2],p[1]]:p,uv:f.reversed?[f.uv[0],f.uv[2],f.uv[1]]:f.uv,colour:f.reversed?[f.colour[0],f.colour[2],f.colour[1]]:f.colour});}
 }
 const meshes=data.meshes.map((m,index)=>{const positions=[],uvs=[],colors=[],faceFlags=[],surfaceFlags=[],objectIds=[];for(const f of byMesh.get(index)||[]){positions.push(...f.p.flat());uvs.push(...f.uv.flat());colors.push(...f.colour.flat());faceFlags.push(m.faceFlags?.[f.parent]??0);surfaceFlags.push(m.surfaceFlags?.[f.parent]??0);objectIds.push(m.objectIds?.[f.parent]??m.object);}return {...m,positions,uvs,colors,faceFlags,...(m.surfaceFlags?{surfaceFlags}:{}),...(m.objectIds?{objectIds}:{})};});
 const bounds=new Map();for(const m of meshes)for(let i=0;i<m.positions.length/9;i++){const id=m.objectIds?.[i]??m.object;if(!bounds.has(id))bounds.set(id,[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]);const box=bounds.get(id);for(let j=0;j<9;j++){const axis=j%3,v=m.positions[i*9+j];box[0][axis]=Math.min(box[0][axis],v);box[1][axis]=Math.max(box[1][axis],v);}}
 const objects=data.objects?.map(o=>bounds.has(o.index)?{...o,bounds:bounds.get(o.index)}:o);
 return {meshes,collision,...(objects?{objects}:{}),curve:field,stats:{sourceRampTriangles:field.sourceRampTriangles,refinedRampTriangles:changedRamp.size,curveDrivers:field.drivers.length,rimDrivers:field.rims.length,curvedRimDrivers:field.rims.filter(d=>d.curve).length,maxOffset:field.maxOffset,maxMappedOffset:maxMove,markedEdges,conformedFaces:conformed.changed,repairPasses,repairedTriangles,invertedTriangles:inverted,sourceCollisionTriangles:data.collision.length,collisionTriangles:collision.length,sourceRenderTriangles:data.meshes.reduce((n,m)=>n+m.positions.length/9,0),renderTriangles:meshes.reduce((n,m)=>n+m.positions.length/9,0)}};
}
