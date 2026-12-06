// One conservative Loop refinement of the original body. UVs stay on their
// source triangle; pose stencils blend source joint transforms at new vertices.
const cache=new WeakMap();
export function smoothSkater(model,rig){
 if(cache.has(model))return cache.get(model);
 const vertices=[],groups=new Map(),faces=[],meshFaces=model.meshes.map(()=>[]);
 for(let m=0;m<model.meshes.length;m++){
  const mesh=model.meshes[m],r=rig.meshes[m];if(mesh.object>=16)continue;
  let weld=groups.get(mesh.object);if(!weld)groups.set(mesh.object,weld=new Map());
  for(let t=0;t<mesh.positions.length/9;t++){
   const ids=[];for(let c=0;c<3;c++){const v=t*3+c,p=mesh.positions.slice(v*3,v*3+3),local=r.localPositions.slice(v*3,v*3+3),joint=r.joints[v],key=p.map(x=>x.toFixed(4)).join(',')+'|'+joint+'|'+local.map(x=>x.toFixed(4)).join(',');let id=weld.get(key);if(id===undefined){id=vertices.length;weld.set(key,id);vertices.push({p,local,joint,neighbors:new Set(),edges:[]});}ids.push(id);}
   const f={m,t,ids};faces.push(f);meshFaces[m].push(f);
  }
 }
 const edges=new Map(),edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;
 for(const f of faces)for(let c=0;c<3;c++){const a=f.ids[c],b=f.ids[(c+1)%3],op=f.ids[(c+2)%3];if(a===b)continue;vertices[a].neighbors.add(b);vertices[b].neighbors.add(a);const key=edgeKey(a,b);let e=edges.get(key);if(!e){e={a,b,op:[],id:vertices.length+edges.size};edges.set(key,e);vertices[a].edges.push(e);vertices[b].edges.push(e);}e.op.push(op);}
 const position=st=>{const p=[0,0,0];for(const [i,w] of st)for(let k=0;k<3;k++)p[k]+=vertices[i].p[k]*w;return p;};
 const bounded=(base,candidate,limit)=>{const a=position(base),b=position(candidate),d=Math.hypot(...a.map((v,k)=>v-b[k])),mix=d>limit?limit/d:1,out=new Map();for(const [i,w] of base)out.set(i,(out.get(i)||0)+w*(1-mix));for(const [i,w] of candidate)out.set(i,(out.get(i)||0)+w*mix);return [...out].filter(([,w])=>w>1e-10);};
 const stencils=vertices.map((v,i)=>{const n=v.neighbors.size;if(n<3||v.edges.some(e=>e.op.length!==2))return [[i,1]];const beta=(n===3?3/16:3/(8*n))*.5;return bounded([[i,1]],[[i,1-beta*n],...[...v.neighbors].map(j=>[j,beta])],1.5);});
 for(const e of edges.values()){const mid=[[e.a,.5],[e.b,.5]];stencils[e.id]=e.op.length===2?bounded(mid,[[e.a,.375],[e.b,.375],[e.op[0],.125],[e.op[1],.125]],2):mid;}
 const influences=st=>{const joints=new Map();for(const [id,w] of st){const v=vertices[id];let j=joints.get(v.joint);if(!j)joints.set(v.joint,j=[v.joint,0,0,0,0]);j[1]+=w;for(let k=0;k<3;k++)j[k+2]+=v.local[k]*w;}return [...joints.values()].map(j=>[j[0],j[1],...j.slice(2).map(x=>x/j[1])]);};
 const outRig={...rig,smoothNormalCount:stencils.length,meshes:[]},outModel={...model,smoothed:true,meshes:[]};let original=0,refined=0,moved=0;
 for(let m=0;m<model.meshes.length;m++){
  const mesh=model.meshes[m],r=rig.meshes[m];original+=mesh.positions.length/9;
  if(mesh.object>=16){outModel.meshes.push(mesh);outRig.meshes.push(r);refined+=mesh.positions.length/9;continue;}
  const out={...mesh,positions:[],uvs:[],colors:[],objectIds:[],faceFlags:[],surfaceFlags:[]},rr={...r,localPositions:[],joints:[],weights:[],smoothIds:[]};
  for(const f of meshFaces[m]){
   const [a,b,c]=f.ids,ab=edges.get(edgeKey(a,b))?.id,bc=edges.get(edgeKey(b,c))?.id,ca=edges.get(edgeKey(c,a))?.id;
   if([ab,bc,ca].some(x=>x===undefined))continue;
   const points=[[a,[1,0,0]],[b,[0,1,0]],[c,[0,0,1]],[ab,[.5,.5,0]],[bc,[0,.5,.5]],[ca,[.5,0,.5]]];
   for(const tri of [[0,3,5],[3,1,4],[5,4,2],[3,4,5]]){
    for(const v of tri){const [id,bary]=points[v],st=stencils[id],p=position(st),inf=influences(st);out.positions.push(...p);for(const [name,size] of [['uvs',2],['colors',3]])for(let k=0;k<size;k++)out[name].push(bary.reduce((sum,w,i)=>sum+w*mesh[name][(f.t*3+i)*size+k],0));rr.weights.push(inf);rr.smoothIds.push(id);rr.joints.push(inf[0][0]);rr.localPositions.push(...inf[0].slice(2));}
    for(const name of ['objectIds','faceFlags','surfaceFlags'])out[name].push(mesh[name]?.[f.t]??(name==='objectIds'?mesh.object:0));
   }
  }
  rr.skinOffsets=new Uint32Array(rr.weights.length+1);const packed=[];for(let v=0;v<rr.weights.length;v++){rr.skinOffsets[v]=packed.length;for(const [joint,w,x,y,z] of rr.weights[v])packed.push(joint,w,x*w,y*w,z*w);}rr.skinOffsets[rr.weights.length]=packed.length;rr.skinData=new Float64Array(packed);
  refined+=out.positions.length/9;outModel.meshes.push(out);outRig.meshes.push(rr);
 }
 for(let i=0;i<vertices.length;i++)if(Math.hypot(...position(stencils[i]).map((x,k)=>x-vertices[i].p[k]))>.001)moved++;
 const result={model:outModel,rig:outRig,stats:{originalTriangles:original,triangles:refined,movedVertices:moved,maxVertexOffset:1.5/80,maxEdgeOffset:2/80}};cache.set(model,result);return result;
}
