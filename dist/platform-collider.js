import {Vector3,Matrix4,Euler} from './vendor/three.module.js';
import {World,SCALE} from './physics.js?v=0.2.115';import {CollisionRayIndex} from './collision-rays.js?v=0.2.115';
// A tiny independent collision index follows the platform. Moving36 triangles
// never rebuilds the park's static hierarchy or its spatial grid.
export class PlatformCollider {
 constructor(spec,world){
  this.spec=spec;this.matrix=new Matrix4();this.euler=new Euler();this.position=new Vector3(...spec.position).multiplyScalar(SCALE);this.last=[NaN,NaN,NaN];
  this.world=new World(spec.collision.map(f=>({...f,source:'school-ii-platform',object:spec.node,...Object.fromEntries(['a','b','c'].map(k=>[k,f[k].map((v,i)=>v-spec.prototype.position[i])]))})));
  this.base=this.world.queryFaces.map(f=>{f.supportNormal??=f.normal.clone();return {targets:[f.a,f.b,f.c],points:[f.a.clone(),f.b.clone(),f.c.clone()],normal:f.normal.clone(),corners:f.cornerNormals?.map(n=>n.clone())};});world.dynamicWorlds.set(spec.node,this.world);this.update(spec.angles);
 }
 update(angles){
  if(angles[0]===this.last[0]&&angles[1]===this.last[1]&&angles[2]===this.last[2])return false;this.last=angles.slice();const unit=Math.PI/2048;this.matrix.makeRotationFromEuler(this.euler.set(-angles[0]*unit,angles[1]*unit,-angles[2]*unit));this.world.cells.clear();this.world.dynamicBounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(let i=0;i<this.world.queryFaces.length;i++){
   const f=this.world.queryFaces[i],base=this.base[i];for(let j=0;j<3;j++)base.targets[j].copy(base.points[j]).applyMatrix4(this.matrix).add(this.position);f.normal.copy(base.normal).transformDirection(this.matrix);f.supportNormal.copy(f.normal);if(f.normal.y<0)f.supportNormal.negate();if(base.corners)for(let j=0;j<3;j++){f.cornerNormals[j].copy(base.corners[j]).transformDirection(this.matrix);if(f.normal.y<0)f.cornerNormals[j].negate();}
   f.minY=Math.min(f.a.y,f.b.y,f.c.y);f.maxY=Math.max(f.a.y,f.b.y,f.c.y);
   const bounds=this.world.dynamicBounds;for(const v of base.targets){bounds[0]=Math.min(bounds[0],v.x);bounds[1]=Math.min(bounds[1],v.z);bounds[2]=Math.max(bounds[2],v.x);bounds[3]=Math.max(bounds[3],v.z);}
   for(let x=Math.floor(Math.min(f.a.x,f.b.x,f.c.x)/this.world.size);x<=Math.floor(Math.max(f.a.x,f.b.x,f.c.x)/this.world.size);x++)for(let z=Math.floor(Math.min(f.a.z,f.b.z,f.c.z)/this.world.size);z<=Math.floor(Math.max(f.a.z,f.b.z,f.c.z)/this.world.size);z++){const key=x+','+z;if(!this.world.cells.has(key))this.world.cells.set(key,[]);this.world.cells.get(key).push(f);}
  }
  this.world.rayIndex=new CollisionRayIndex(this.world.queryFaces);return true;
 }
}
