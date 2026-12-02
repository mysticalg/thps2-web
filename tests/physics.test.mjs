import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {World,SkaterPhysics,SCALE} from '../dist/physics.js';
import {Vector3} from '../dist/vendor/three.module.js';
const face=(a,b,c,surface=0)=>({a:a.map(v=>v/SCALE),b:b.map(v=>v/SCALE),c:c.map(v=>v/SCALE),flags:0,surface});
const flat=[face([-50,0,-50],[50,0,-50],[50,0,50]),face([-50,0,-50],[50,0,50],[-50,0,50])];
test('an airborne skater lands against a rising bowl even while moving upward',()=>{
 const ramp=[face([-10,0,0],[10,0,0],[10,10,10]),face([-10,0,0],[10,10,10],[-10,10,10])];
 const s=new SkaterPhysics(new World(ramp));s.position.set(0,2.06,0);s.heading=0;s.velocity.set(0,3,20);
 for(let i=0;i<30&&!s.grounded;i++)s.step(1/120,{});
 assert(s.grounded,'contact depends on motion relative to the slope, not vertical velocity');
 assert(s.velocity.y>0);assert(Math.abs(s.position.y-s.position.z-.06)<1e-6);assert(s.events.includes('land'));
});
test('swept landing catches a narrow platform crossed between fixed steps',()=>{
 const w=new World([face([-1,0,-.05],[1,0,-.05],[1,0,.05]),face([-1,0,-.05],[1,0,.05],[-1,0,.05])]);
 const hit=w.landing(new Vector3(0,1.06,-1),new Vector3(0,-.94,1));
 assert(hit);assert(hit.point.distanceTo(new Vector3(0,0,0))<1e-8);
 assert.equal(w.landing(new Vector3(0,-.94,1),new Vector3(0,1.06,-1)),null,'rising through the underside must not land');
});
test('swept landing intersects original Marseille bowl triangles',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 let checked=0;
 for(const f of world.faces){
  const n=f.normal.clone();if(n.y<0)n.negate();
  if(n.y<.3||n.y>.85||(f.surface&256))continue;
  const center=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3),up=new Vector3(0,.06,0);
  const from=center.clone().addScaledVector(n,.02).add(up),to=center.clone().addScaledVector(n,-.02).add(up);
  assert(world.landing(from,to),'original sloped face must intercept an airborne wheel path');checked++;
 }
 assert(checked>50,'exercise the original bowl geometry rather than a single synthetic ramp');
});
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

test('landing a 180 preserves backward travel instead of reversing momentum',()=>{
 const s=new SkaterPhysics(new World(flat));s.respawn(new Vector3(0,.5,0),0);s.position.y=.5;s.grounded=false;s.velocity.set(0,-3,-10);s.jumpLock=0;
 for(let i=0;i<120&&!s.grounded;i++)s.step(1/120,{});
 assert(s.grounded);assert(s.speed<0,'a fakie landing must retain signed speed');const z=s.position.z;
 s.step(1/120,{});assert(s.position.z<z,'the board must continue along its incoming travel direction');assert(!s.events.includes('bail'));
});

test('pushing and braking work progressively while rolling fakie',()=>{
 const s=new SkaterPhysics(new World(flat));s.respawn(new Vector3(0,0,0),0);s.speed=-10;s.step(1/120,{push:true});assert(s.speed<-10);
 s.speed=-10;s.step(1/120,{brake:true});assert(s.speed>-10&&s.speed<-9,'braking must decelerate without stopping instantly');
 for(let i=0;i<120;i++)s.step(1/120,{brake:true});assert(Math.abs(s.speed)<.01);
});

test('body collision does not push away from a triangle lying below the capsule',()=>{
 const w=new World([face([0,0,0],[10,0,0],[10,1,0])]),p=new Vector3(.1,0,.1),before=p.clone();
 assert.equal(w.walls(p),false);assert(p.distanceTo(before)<1e-10);
});

test('a flat-topped curb blocks riding but remains reachable with an ollie',()=>{
 const top=[face([-50,.6,-4],[50,.6,-4],[50,.6,-50]),face([-50,.6,-4],[50,.6,-50],[-50,.6,-50])];
 const wall=[face([-50,0,-4],[50,0,-4],[50,.6,-4]),face([-50,0,-4],[50,.6,-4],[-50,.6,-4])];
 for(const jump of [false,true]){
  const s=new SkaterPhysics(new World([...flat,...top,...wall]));s.respawn(new Vector3(0,0,0));s.speed=8;
  for(let i=0;i<240;i++)s.step(1/120,{push:true,jump:jump&&i>=20&&i<28});
  if(jump){assert(s.grounded);assert(s.position.z<-4);assert(Math.abs(s.position.y-.66)<.01);}
  else{assert(s.position.z>-4);assert(s.position.y<.2,'riding must not snap upward onto a curb');}
 }
});
