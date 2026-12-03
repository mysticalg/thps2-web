import {prepareShadowReceiver,shadowReceiverHit} from './shadow-receivers.js?v=0.2.116';
import * as THREE from './vendor/three.module.js';
const DOWN=new THREE.Vector3(.45,-1,.3).normalize(),point=new THREE.Vector3(),ZERO_UV=new THREE.Vector2();
// Project the actual CPU-skinned triangles onto park receivers. A stencil
// union gives one consistent opacity where the body/board triangles overlap.
// No oval or radial texture is used. Native filtered light shadows remain in
// Marseille; this supplies readable silhouettes under diffuse/baked lighting.
export class PosedSkaterShadow extends THREE.Mesh {
 constructor({interval=0}={}){
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(90000),3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(60000),2).setUsage(THREE.DynamicDrawUsage));geometry.setDrawRange(0,0);
  super(geometry,new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.34,alphaTest:.15,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp,stencilZPass:THREE.ReplaceStencilOp}));
  this.baseMaterial=this.material;this.maskMaterials=new Map();this.vertexCache=new WeakMap();this.uvCache=new WeakMap();
  this.name='skater-posed-shadow';this.interval=interval;this.elapsed=interval;this.visible=false;this.frustumCulled=false;this.renderOrder=100;
 }
 update(world,meshes,light=null,dt=1/60){
  this.elapsed+=dt;if(this.models===meshes&&this.elapsed<this.interval)return;this.elapsed=0;
  if(this.models!==meshes){for(const m of this.maskMaterials.values())m.dispose();this.maskMaterials.clear();}this.models=meshes;
  if(!meshes.length){this.visible=false;return;}
  meshes[0].updateWorldMatrix(true,false);const center=new THREE.Vector3().setFromMatrixPosition(meshes[0].matrixWorld),floorHit=world.shadowHit(center.clone().add(new THREE.Vector3(0,1,0)),new THREE.Vector3(0,-1,0),91),floor=floorHit?{y:floorHit.point.y}:null;
  if(!floor){this.visible=false;return;}
  const direction=light?.position?center.clone().sub(light.position).normalize():light?.direction?.clone().normalize()||DOWN.clone();
  if(direction.y>-.08){this.visible=false;return;}
  const distance=Math.min(110,(Math.max(0,center.y-floor.y)+6)/-direction.y),end=center.clone().addScaledVector(direction,distance),radius=Math.hypot(end.x-center.x,end.z-center.z)/2+4;
  // All caster rays stay inside this narrow beam in light-space. Rejecting
  // receiver triangles outside its bounds is conservative, including point
  // lights (perspective coordinates), and avoids hundreds of long BVH casts.
  const right=new THREE.Vector3().crossVectors(direction,new THREE.Vector3(0,1,0));if(right.lengthSq()<1e-8)right.set(1,0,0);right.normalize();const top=new THREE.Vector3().crossVectors(right,direction).normalize(),lightOrigin=light?.position||center;
  const coordinate=p=>{const x=p.x-lightOrigin.x,y=p.y-lightOrigin.y,z=p.z-lightOrigin.z,depth=light?.position?x*direction.x+y*direction.y+z*direction.z:1;if(depth<=1e-7)return null;return [(x*right.x+y*right.y+z*right.z)/depth,(x*top.x+y*top.y+z*top.z)/depth];};
  const beam=[Infinity,Infinity,-Infinity,-Infinity],parts=meshes.filter(mesh=>mesh.visible).map(mesh=>{mesh.updateWorldMatrix(true,false);const p=mesh.geometry.attributes.position;let vertices=this.vertexCache.get(mesh.geometry);if(!vertices){vertices=Array.from({length:p.count},()=>new THREE.Vector3());this.vertexCache.set(mesh.geometry,vertices);}for(let i=0;i<p.count;i++){const v=vertices[i].fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld),c=coordinate(v);if(c){beam[0]=Math.min(beam[0],c[0]);beam[1]=Math.min(beam[1],c[1]);beam[2]=Math.max(beam[2],c[0]);beam[3]=Math.max(beam[3],c[1]);}}return {mesh,vertices};});
  const faces=[...world.nearby((center.x+end.x)/2,(center.z+end.z)/2,radius)].filter(f=>{
   if(!world.enabled(f)||f.flags&(128|64)||f.surface&256||Math.abs(f.normal.y)<.13)return false;
   const a=coordinate(f.a),b=coordinate(f.b),c=coordinate(f.c);if(!a||!b||!c)return true;
   return Math.min(a[0],b[0],c[0])<=beam[2]+1e-5&&Math.max(a[0],b[0],c[0])>=beam[0]-1e-5&&Math.min(a[1],b[1],c[1])<=beam[3]+1e-5&&Math.max(a[1],b[1],c[1])>=beam[1]-1e-5;
  });
  const receivers=faces.map(prepareShadowReceiver);
  const cache=new Map(),positions=[],uvs=[],materials=[];this.geometry.clearGroups();
  const project=v=>{
   const x=Math.round(v.x*10000),y=Math.round(v.y*10000),z=Math.round(v.z*10000),key=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791),previous=cache.get(key);for(let entry=previous;entry;entry=entry.next)if(entry.x===x&&entry.y===y&&entry.z===z)return entry.point;
   const dir=light?.position?v.clone().sub(light.position).normalize():direction;let best=null,nearest=distance;
   if(dir.y<-.08){
    for(const receiver of receivers){const f=receiver.face,hit=shadowReceiverHit(v,dir,receiver,point);if(!hit)continue;const d=hit.distanceTo(v);if(d>nearest)continue;nearest=d;const normal=f.normal.y<0?f.normal.clone().negate():f.normal;best=hit.clone().addScaledVector(normal,.028);}
   }
   cache.set(key,{x,y,z,point:best,next:previous});return best;
  };
  const triangle=(a,b,c,ua,ub,uc,depth=0)=>{
   const p=project(a),q=project(b),r=project(c);if(!p&&!q&&!r)return;
   if(depth<2&&(!p||!q||!r||Math.max(p.distanceTo(q),q.distanceTo(r),r.distanceTo(p))>.65)){
    const ab=a.clone().add(b).multiplyScalar(.5),bc=b.clone().add(c).multiplyScalar(.5),ca=c.clone().add(a).multiplyScalar(.5),uab=ua.clone().add(ub).multiplyScalar(.5),ubc=ub.clone().add(uc).multiplyScalar(.5),uca=uc.clone().add(ua).multiplyScalar(.5);triangle(a,ab,ca,ua,uab,uca,depth+1);triangle(ab,b,bc,uab,ub,ubc,depth+1);triangle(ca,bc,c,uca,ubc,uc,depth+1);triangle(ab,bc,ca,uab,ubc,uca,depth+1);return;
   }
   if(p&&q&&r&&Math.max(p.distanceTo(q),q.distanceTo(r),r.distanceTo(p))<8){positions.push(p.x,p.y,p.z,q.x,q.y,q.z,r.x,r.y,r.z);uvs.push(ua.x,ua.y,ub.x,ub.y,uc.x,uc.y);}
  };
  for(const {mesh,vertices} of parts){
   const start=positions.length/3,map=mesh.material?.userData.sourceMap||(!mesh.material?.map?.userData.assetPath?.startsWith('assets/hd/')?mesh.material?.map:null),key=map?.uuid||'opaque';
   if(!this.maskMaterials.has(key)){const m=this.baseMaterial.clone();m.map=map||null;this.maskMaterials.set(key,m);}const material=this.maskMaterials.get(key);let index=materials.indexOf(material);if(index<0){index=materials.length;materials.push(material);}
   let sourceUV=this.uvCache.get(mesh.geometry);if(!sourceUV){const uv=mesh.geometry.attributes.uv;sourceUV=Array.from({length:vertices.length},(_,i)=>uv?new THREE.Vector2().fromBufferAttribute(uv,i):ZERO_UV);this.uvCache.set(mesh.geometry,sourceUV);}for(let i=0;i<vertices.length;i+=3)triangle(vertices[i],vertices[i+1],vertices[i+2],sourceUV[i],sourceUV[i+1],sourceUV[i+2]);
   const count=Math.min(positions.length/3,30000)-start;if(count>0)this.geometry.addGroup(start,count,index);
  }
  const size=Math.min(positions.length,this.geometry.attributes.position.array.length);this.geometry.attributes.position.array.set(positions.slice(0,size));this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.uv.array.set(uvs.slice(0,size/3*2));this.geometry.attributes.uv.needsUpdate=true;this.geometry.setDrawRange(0,size/3);this.material=materials;this.visible=size>0;for(const m of materials)m.opacity=.34*Math.exp(-Math.max(0,center.y-floor.y)/45);this.lastStats={receiverFaces:faces.length,projectedVertices:cache.size,triangles:size/9};
 }
 dispose(){this.geometry.dispose();for(const m of this.maskMaterials.values())m.dispose();this.baseMaterial.dispose();}
}
