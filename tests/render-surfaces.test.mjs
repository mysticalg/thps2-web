import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {surfaceState,levelSurfaces,smoothSurfaceNormals} from '../dist/render-surfaces.js';import {projectSkaterShadow} from '../dist/skater-shadow.js';
import {World} from '../dist/physics.js';import {Vector3,BufferGeometry,Float32BufferAttribute} from '../dist/vendor/three.module.js';
const mesh=(p,flags=0,object=0,texture='base')=>({texture,object,positions:p,uvs:Array(p.length/3*2).fill(0),colors:Array(p.length).fill(1),faceFlags:Array(p.length/9).fill(flags)});
test('lighting smooths shallow ramp seams across materials while preserving right-angle corners',()=>{
 const geometry=p=>new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3));
 const floor=geometry([0,0,0,0,0,1,1,0,0]),ramp=geometry([0,0,0,0,0,1,1,1,0]);
 smoothSurfaceNormals([floor,ramp]);
 const a=new Vector3().fromBufferAttribute(floor.attributes.normal,0),b=new Vector3().fromBufferAttribute(ramp.attributes.normal,0);
 assert(a.distanceTo(b)<1e-7);assert(a.y>.9&&a.x<-.3);
 const flat=geometry([0,0,0,0,0,1,1,0,0]),wall=geometry([0,0,0,0,1,0,0,0,1]);smoothSurfaceNormals([flat,wall]);
 assert.deepEqual(Array.from(flat.attributes.normal.array.slice(0,3)),[0,1,0]);assert.deepEqual(Array.from(wall.attributes.normal.array.slice(0,3)),[1,0,0]);
});
test('opaque hidden markers stay hidden while all four semi-transparent blend rates render',()=>{
 assert(!surfaceState(128).visible);assert(surfaceState(0).visible);
 for(let rate=0;rate<4;rate++){const s=surfaceState(64|(rate<<7));assert(s.visible&&s.semi);assert.equal(s.blend,rate);}
});
test('overlapping source layers receive distinct stable depth bias while touching tiles share a layer',()=>{
 const a=[0,0,0,0,0,10,10,0,0],b=[10,0,10,10,0,0,0,0,10];
 const groups=levelSurfaces([mesh(a,0,0),mesh(b,0,0),mesh(a,0,1,'decal'),mesh(a,64,2,'shadow')]);
 assert.equal(groups.find(g=>g.texture==='base').layer,0);assert.equal(groups.find(g=>g.texture==='decal').layer,1);assert.equal(groups.find(g=>g.texture==='shadow').layer,2);
 assert.deepEqual(groups,levelSurfaces([mesh(a,0,0),mesh(b,0,0),mesh(a,0,1,'decal'),mesh(a,64,2,'shadow')]));
 assert.equal(levelSurfaces([mesh(a,0,0),mesh(a,0,1)],{only:1}).reduce((n,g)=>n+g.positions.length/9,0),1);
});
test('both shipped parks preserve visible faces and separate their baked shadow materials',()=>{
 for(const name of ['hangar','marseille']){
  const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/'+name+'.json',import.meta.url))),groups=levelSurfaces(data.meshes);
  let drawable=0;for(const m of data.meshes)for(let i=0;i<m.positions.length;i+=9){const p=m.positions.slice(i,i+9),a=new Vector3(...p.slice(0,3)),b=new Vector3(...p.slice(3,6)),c=new Vector3(...p.slice(6,9));if(b.sub(a).cross(c.sub(a)).length()>1e-8)drawable++;}
  assert.equal(groups.reduce((n,g)=>n+g.positions.length/9,0),drawable);
  assert(groups.some(g=>g.state.semi));assert(groups.filter(g=>g.state.semi).every(g=>g.layer>0));assert(groups.some(g=>!g.state.semi&&g.layer>0));
 }
});
test('the projected skater shadow stays above a slope and clips missing receivers',()=>{
 const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)}),world=new World([face([-10,-5,-10],[10,5,-10],[10,5,10]),face([-10,-5,-10],[10,5,10],[-10,-5,10])]);
 const shadow=projectSkaterShadow(world,new Vector3(0,1,0),.4);assert(shadow.positions.length>0);assert.equal(shadow.positions.length/3,shadow.uvs.length/2);
 for(let i=0;i<shadow.positions.length;i+=3){const [x,y,z]=shadow.positions.slice(i,i+3);const floor=world.ground(x,z);assert(floor);assert(y-floor.y>.02,'the footprint must not intersect the ramp');}
 assert.equal(projectSkaterShadow(new World([]),new Vector3(),0).positions.length,0);
});
