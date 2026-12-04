import {World} from '../dist/physics.js';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {refineRampPanels as roundRampGeometry} from '../dist/ramp-panels.js';
import {Vector3,Triangle} from '../dist/vendor/three.module.js';
const read=()=>JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),key=p=>p.map(n=>Math.round(n*1e5)).join(','),triKey=p=>p.map(key).sort().join('|');
function tube(slope=0){
 const collision=[],positions=[],uvs=[],colors=[],faceFlags=[];
 for(let i=0;i<16;i++){
  const point=(j,y)=>[Math.cos(j*Math.PI/8)*(640+y*slope),y,Math.sin(j*Math.PI/8)*(640+y*slope)],a=point(i,0),b=point(i+1,0),c=point(i+1,320),d=point(i,320);
  for(const p of [[a,c,b],[a,d,c]]){collision.push({a:p[0],b:p[1],c:p[2],surface:32,flags:0,object:7});positions.push(...p.flat());uvs.push(0,0,1,1,1,0);colors.push(1,0,0,0,1,0,0,0,1);faceFlags.push(0);}
 }
 return {collision,meshes:[{texture:'test',object:7,positions,uvs,colors,faceFlags}]};
}
test('one curved subdivision rounds sloping circular sections while preserving the authored rim and source data',()=>{
 const source=tube(.4),before=JSON.stringify(source),rounded=roundRampGeometry(source),midpoints=new Map();assert.equal(JSON.stringify(source),before);assert.equal(rounded.stats.refinedRampTriangles,32);assert.equal(rounded.stats.renderTriangles,128);assert(rounded.stats.maxOffset<=.120000001);
 for(const f of rounded.collision)for(const p of [f.a,f.b,f.c])if(p[1]>20&&p[1]<300)midpoints.set(key(p),p);
 assert.equal(midpoints.size,32,'a horizontal section gains intermediate curved circumference vertices');const radius=704,coarseError=radius*(1-Math.cos(Math.PI/16)),newError=Math.max(...[...midpoints.values()].map(p=>Math.abs(Math.hypot(p[0],p[2])-(640+p[1]*.4))));assert(newError<coarseError*.4,'new circumference points approach the circular section');
 for(const f of rounded.collision)for(const p of [f.a,f.b,f.c])if(p[1]===0||p[1]===320){const edge=source.collision.some(s=>[s.a,s.b,s.c].some(q=>key(q)===key(p)));if(!edge)assert(Math.abs(Math.hypot(p[0],p[2])-(640+p[1]*.4)*Math.cos(Math.PI/16))<1e-5,'rim midpoints stay on the original coping chord');}
});
test('Marseille refines matched ramps only, with watertight shared edges and identical render/collision positions',()=>{
 const data=read(),before=JSON.stringify(data),r=roundRampGeometry(data),render=new Set();assert.equal(JSON.stringify(data),before);assert.equal(r.stats.sourceRampTriangles,489);assert.equal(r.stats.refinedRampTriangles,487);assert.equal(r.stats.visibleRefinedTriangles,487);assert.equal(r.stats.sourceRenderTriangles,5836);assert.equal(r.stats.renderTriangles,7297);assert.equal(r.stats.collisionTriangles,8694);assert(r.stats.maxOffset<=.120000001);
 for(const m of r.meshes){assert.equal(m.positions.length,m.colors.length);assert.equal(m.positions.length/3,m.uvs.length/2);assert.equal(m.positions.length/9,m.faceFlags.length);for(let i=0;i<m.positions.length;i+=9)render.add(triKey([m.positions.slice(i,i+3),m.positions.slice(i+3,i+6),m.positions.slice(i+6,i+9)]));}
 const changed=new Set();for(const f of r.collision){if(f.rampParent===undefined){assert(data.collision.includes(f),'unrefined stairs, ledges and guide faces retain original data');continue;}changed.add(f.rampParent);const parent=data.collision[f.rampParent];for(const name of ['surface','flags','object'])assert.equal(f[name],parent[name]);assert(render.has(triKey([f.a,f.b,f.c])));const normal=p=>new Triangle(...p.map(v=>new Vector3(...v))).getNormal(new Vector3());assert(normal([f.a,f.b,f.c]).dot(normal([parent.a,parent.b,parent.c]))>.8,'no folded or reversed child faces');}
 assert.equal(changed.size,487);for(const f of r.collision)if(f.rampParent!==undefined){const p=data.collision[f.rampParent],n=new Triangle(...[p.a,p.b,p.c].map(v=>new Vector3(...v))).getNormal(new Vector3());assert(new Vector3(...f.rampNativeNormal).distanceTo(n)<1e-7,'source admission classifications retain their original plane');}for(let i=0;i<data.collision.length;i++)if(!changed.has(i))assert(r.collision.includes(data.collision[i]));
 const vertices=new Map();for(const m of r.meshes)for(let i=0;i<m.positions.length;i+=3){const p=m.positions.slice(i,i+3),k=key(p);if(vertices.has(k))assert(p.every((n,j)=>Math.abs(n-vertices.get(k)[j])<1e-5));else vertices.set(k,p);}
});
test('hard right-angle creases, invisible guides and flat stairs receive no curvature',()=>{
 const a=[0,0,0],b=[0,0,320],c=[320,0,0],d=[0,320,0],collision=[{a,b,c,surface:32},{a,b,c:d,surface:32},{a,b,c:[320,0,320],surface:16,flags:128},{a:[400,0,0],b:[400,0,320],c:[720,0,0],surface:0}],r=roundRampGeometry({collision,meshes:[]});assert.equal(r.stats.refinedRampTriangles,0);assert.deepEqual(r.collision,collision);assert.equal(r.stats.maxOffset,0);
});


test('a pinned vertical rim cannot gain an overhanging bulge or reversed contact normals',()=>{
 const source=tube(),r=roundRampGeometry(source);assert.equal(r.stats.refinedRampTriangles,0);assert.deepEqual(r.collision,source.collision);
 const data=read(),curved=roundRampGeometry(data),world=new World(curved.collision);let checked=0;
 for(const f of world.faces)if(f.rampNativeNormal&&Math.abs(f.rampNativeNormal[1])<.13){const expected=new Vector3(...f.rampNativeNormal);if(expected.y<0)expected.negate();assert(f.supportNormal.dot(expected)>.8);assert(f.supportNormal.y> -1e-10,'near-vertical support must not bend past vertical');checked++;}assert(checked>20);
});
