import * as THREE from './vendor/three.module.js';
const DOWN=new THREE.Vector3(.45,-1,.3).normalize(),ray=new THREE.Ray(),point=new THREE.Vector3();
// Project the actual CPU-skinned triangles onto park receivers. A stencil
// union gives one consistent opacity where the body/board triangles overlap.
// No oval or radial texture is used. Native filtered light shadows remain in
// Marseille; this supplies readable silhouettes under diffuse/baked lighting.
export class PosedSkaterShadow extends THREE.Mesh {
 constructor({interval=.05}={}){
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(90000),3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(60000),2).setUsage(THREE.DynamicDrawUsage));geometry.setDrawRange(0,0);
  super(geometry,new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.34,alphaTest:.15,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp,stencilZPass:THREE.ReplaceStencilOp}));
  this.baseMaterial=this.material;this.maskMaterials=new Map();
  this.name='skater-posed-shadow';this.interval=interval;this.elapsed=interval;this.visible=false;this.frustumCulled=false;this.renderOrder=100;
 }
 update(world,meshes,light=null,dt=1/60){
  this.elapsed+=dt;if(this.models===meshes&&this.elapsed<this.interval)return;this.elapsed=0;
  if(this.models!==meshes){for(const m of this.maskMaterials.values())m.dispose();this.maskMaterials.clear();}this.models=meshes;
  if(!meshes.length){this.visible=false;return;}
  meshes[0].updateWorldMatrix(true,false);const center=new THREE.Vector3().setFromMatrixPosition(meshes[0].matrixWorld),floor=world.ground(center.x,center.z,center.y+1,center.y-90);
  if(!floor){this.visible=false;return;}
  const direction=light?.position?center.clone().sub(light.position).normalize():light?.direction?.clone().normalize()||DOWN.clone();
  if(direction.y>-.08){this.visible=false;return;}
  const distance=Math.min(110,(Math.max(0,center.y-floor.y)+6)/-direction.y),end=center.clone().addScaledVector(direction,distance),radius=Math.hypot(end.x-center.x,end.z-center.z)/2+4;
  const faces=[...world.nearby((center.x+end.x)/2,(center.z+end.z)/2,radius)].filter(f=>world.enabled(f)&&!(f.flags&(128|64))&&!(f.surface&256)&&Math.abs(f.normal.y)>=.13);
  const cache=new Map(),positions=[],uvs=[],vertices=[],materials=[];this.geometry.clearGroups();
  const project=v=>{
   const key=v.toArray().map(n=>Math.round(n*10000)).join(',');if(cache.has(key))return cache.get(key);
   const dir=light?.position?v.clone().sub(light.position).normalize():direction;let best=null,nearest=distance;
   if(dir.y<-.08){ray.set(v,dir);for(const f of faces){const hit=ray.intersectTriangle(f.a,f.b,f.c,false,point);if(!hit)continue;const d=hit.distanceTo(v);if(d>nearest)continue;nearest=d;const normal=f.normal.y<0?f.normal.clone().negate():f.normal;best=hit.clone().addScaledVector(normal,.028);}}
   cache.set(key,best);return best;
  };
  const triangle=(a,b,c,ua,ub,uc,depth=0)=>{
   const p=project(a),q=project(b),r=project(c);if(!p&&!q&&!r)return;
   if(depth<2&&(!p||!q||!r||Math.max(p.distanceTo(q),q.distanceTo(r),r.distanceTo(p))>.65)){
    const ab=a.clone().add(b).multiplyScalar(.5),bc=b.clone().add(c).multiplyScalar(.5),ca=c.clone().add(a).multiplyScalar(.5),uab=ua.clone().add(ub).multiplyScalar(.5),ubc=ub.clone().add(uc).multiplyScalar(.5),uca=uc.clone().add(ua).multiplyScalar(.5);triangle(a,ab,ca,ua,uab,uca,depth+1);triangle(ab,b,bc,uab,ub,ubc,depth+1);triangle(ca,bc,c,uca,ubc,uc,depth+1);triangle(ab,bc,ca,uab,ubc,uca,depth+1);return;
   }
   if(p&&q&&r&&Math.max(p.distanceTo(q),q.distanceTo(r),r.distanceTo(p))<8){positions.push(...p.toArray(),...q.toArray(),...r.toArray());uvs.push(...ua.toArray(),...ub.toArray(),...uc.toArray());}
  };
  for(const mesh of meshes){
   const start=positions.length/3,map=mesh.material?.userData.sourceMap||(!mesh.material?.map?.userData.assetPath?.startsWith('assets/hd/')?mesh.material?.map:null),key=map?.uuid||'opaque';
   if(!this.maskMaterials.has(key)){const m=this.baseMaterial.clone();m.map=map||null;this.maskMaterials.set(key,m);}const material=this.maskMaterials.get(key);let index=materials.indexOf(material);if(index<0){index=materials.length;materials.push(material);}
   mesh.updateWorldMatrix(true,false);const p=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;vertices.length=0;for(let i=0;i<p.count;i++)vertices.push(new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));for(let i=0;i<vertices.length;i+=3)triangle(vertices[i],vertices[i+1],vertices[i+2],uv?new THREE.Vector2().fromBufferAttribute(uv,i):new THREE.Vector2(),uv?new THREE.Vector2().fromBufferAttribute(uv,i+1):new THREE.Vector2(),uv?new THREE.Vector2().fromBufferAttribute(uv,i+2):new THREE.Vector2());
   const count=Math.min(positions.length/3,30000)-start;if(count>0)this.geometry.addGroup(start,count,index);
  }
  const size=Math.min(positions.length,this.geometry.attributes.position.array.length);this.geometry.attributes.position.array.set(positions.slice(0,size));this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.uv.array.set(uvs.slice(0,size/3*2));this.geometry.attributes.uv.needsUpdate=true;this.geometry.setDrawRange(0,size/3);this.material=materials;this.visible=size>0;for(const m of materials)m.opacity=.34*Math.exp(-Math.max(0,center.y-floor.y)/45);
 }
 dispose(){this.geometry.dispose();for(const m of this.maskMaterials.values())m.dispose();this.baseMaterial.dispose();}
}
