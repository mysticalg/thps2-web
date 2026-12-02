import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {World,SkaterPhysics,SCALE} from '../dist/physics.js';
import {Vector3} from '../dist/vendor/three.module.js';
const face=(a,b,c,surface=0)=>({a:a.map(v=>v/SCALE),b:b.map(v=>v/SCALE),c:c.map(v=>v/SCALE),flags:0,surface});
const flat=[face([-50,0,-50],[50,0,-50],[50,0,50]),face([-50,0,-50],[50,0,50],[-50,0,50])];
test('ollie rises and lands on original floor without sinking',()=>{
 const s=new SkaterPhysics(new World(flat));s.respawn(new Vector3(0,.1,0));let apex=0;
 for(let i=0;i<240;i++){s.step(1/120,{jump:i<40});apex=Math.max(apex,s.position.y);}
 assert(apex>2.5&&apex<4);assert(s.grounded);assert(Math.abs(s.position.y-.06)<.001);
 assert.equal(s.events.filter(e=>e==='ollie').length,1);assert.equal(s.events.filter(e=>e==='land').length,1);
});
test('fast movement cannot pass through a vertical wall',()=>{
 const wall=[face([-20,0,-4],[20,0,-4],[20,5,-4]),face([-20,0,-4],[20,5,-4],[-20,5,-4])];
 const s=new SkaterPhysics(new World([...flat,...wall]));s.respawn(new Vector3(0,0,0));s.speed=34;
 for(let i=0;i<120;i++)s.step(1/120,{push:true});
 assert(s.position.z>-4);assert(s.position.z<=-3.5);
});
test('connected rail is catchable, and jumping releases the grind',()=>{
 const rail={a:new Vector3(0,1,0),b:new Vector3(0,1,-15)};
 const s=new SkaterPhysics(new World(flat),[rail]);s.respawn(new Vector3(.2,1.1,-4));s.position.y=1.1;s.grounded=false;s.airtime=.3;s.velocity.set(0,0,-12);s.jumpLock=0;
 s.step(1/120,{grind:true});assert(s.grind);s.step(1/120,{grind:true,jump:true});assert.equal(s.grind,null);assert(s.velocity.y>10);
});
test('Hangar roll-in reaches the skateable park and stays finite',()=>{
 const d=JSON.parse(fs.readFileSync(new URL('../dist/assets/hangar.json',import.meta.url)));
 const s=new SkaterPhysics(new World(d.collision));s.respawn(new Vector3(-1001,2154,2801).multiplyScalar(SCALE));
 const initial=s.position.clone();for(let i=0;i<360;i++)s.step(1/120,{push:true});
 assert(s.position.z<initial.z-40);assert(s.position.y<initial.y-10);assert(s.position.y>-1);assert(s.grounded);
 for(let i=0;i<3600;i++)s.step(1/120,{push:true,turn:.65,jump:i%130<8,grind:true});
 assert(s.position.toArray().every(Number.isFinite));
});
test('all converted texture references exist and animation matrices are finite',()=>{
 for(const name of ['hangar','hangar-objects','skater']){
  const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/'+name+'.json',import.meta.url)));
  for(const m of data.meshes){assert.equal(m.positions.length/3,m.uvs.length/2);assert.equal(m.positions.length,m.colors.length);if(m.texture)assert(fs.existsSync(new URL('../dist/'+m.texture,import.meta.url)));}
 }
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const c of clips)for(const f of c.frames){assert.equal(f.length,19);for(const m of f){assert.equal(m.length,12);assert(m.every(Number.isFinite));}}
});
