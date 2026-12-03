import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {SchoolRules} from '../dist/school-rules.js';import {Vector3} from '../dist/vendor/three.module.js';
import {World,SkaterPhysics} from '../dist/physics.js';
const read=path=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+path,import.meta.url))),data=read('school-ii-interactions.json'),world=read('school-ii.json'),audio=read('audio.json');
function point(gap){const f=world.collision.find(f=>gap.objects.some(o=>o.object===f.object));assert(f);return ['a','b','c'].reduce((p,k)=>p.add(new Vector3(...f[k]).multiplyScalar(1/240)),new Vector3()).toArray();}
function sweep(gap){const f=world.collision.find(f=>gap.objects.some(o=>o.object===f.object)),v=['a','b','c'].map(k=>new Vector3(...f[k]).multiplyScalar(1/80)),at=new Vector3(...point(gap)),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();return {from:at.clone().addScaledVector(n,.3).toArray(),to:at.clone().addScaledVector(n,-.3).toArray()};}
function hit(r,gap,state=5){r.step(1/120,{...sweep(gap),state});r.step(1/120,{from:[10000,10000,10000],to:[10000,10000,10000],state});}
function pairs(){return data.gaps.filter(g=>g.gap===3450&&data.points.find(p=>p.node===g.node).links.length).map(end=>({end,start:data.gaps.find(g=>g.gap===3450&&g.target===end.checksum)}));}
test('School II preserves43 native gap definitions and all five original one-shot bell graphs',()=>{
 assert.equal(data.gaps.length,121);assert.equal(data.definitions.length,43);assert.equal(pairs().length,10,'each bell has two physical approach pairs');const actors=data.actors.filter(a=>a.prototype);assert.equal(actors.length,5);for(const a of actors)assert.equal(a.prototype.object,5);assert.equal(data.definitions.find(d=>d.id===3450).flags,0x33);
 for(const alias of [161,267]){const binding=audio.maps['school-ii'].bindings['trick-'+alias];assert.equal(binding.alias,alias);assert.equal(binding.invalidPredictors,0);assert(fs.existsSync(new URL('../dist/'+binding.path,import.meta.url)));}assert.equal(audio.maps['school-ii'].bindings['trick-267'].bank,'school2');
});
test('original bell polygons only complete during wallrides, signal original actors once and count all five',()=>{
 const r=new SchoolRules(data,world.collision),pair=pairs()[0];hit(r,pair.start,1);hit(r,pair.end,1);assert.equal(r.bells.size,0);r.clearAttempt();hit(r,pair.start,4);hit(r,pair.end,4);assert.equal(r.bells.size,0);r.clearAttempt();
 for(const {start,end} of pairs()){assert(start);hit(r,start);hit(r,end);}
 assert.equal(r.bells.size,5);assert.equal(r.counter,5);assert.equal(r.events.filter(e=>e.type==='bell').length,5);assert.equal(r.events.filter(e=>e.type==='goal'&&e.id==='objects').length,1);assert(r.events.some(e=>e.type==='gap'&&e.gap.id===3450&&e.gap.points===-500));assert(r.events.some(e=>e.type==='sound'&&e.alias===161));
 hit(r,pair.start);hit(r,pair.end);assert.equal(r.counter,5);r.bank();assert(r.landedGaps.has(3450));r.reset();assert.equal(r.bells.size,0);assert.equal(r.fired.size,0);
});
test('a failed wallride clears pending gap attempts and held trigger contact cannot flood the queue',()=>{
 const r=new SchoolRules(data,world.collision),{start,end}=pairs()[0],at=point(start);r.step(1/120,{...sweep(start),state:5});for(let i=0;i<40;i++)r.step(1/120,{from:at,to:at,state:5});assert.equal(r.queue.slots.filter(s=>s.target).length,1);r.clearAttempt();hit(r,end);assert.equal(r.bells.size,0);
});
test('short physical wallride approaches can cross the original trigger pairs at all five bells',()=>{
 const collision=new World(world.collision),rules=new SchoolRules(data,world.collision),points=new Map(data.points.map(p=>[p.node,p]));
 for(const actor of data.actors.filter(a=>a.prototype)){
  const pair=pairs().find(({end})=>points.get(end.node).links.some(n=>points.get(n)?.links.some(link=>points.get(link)?.commands.includes('SendSignal()')&&points.get(link).links.includes(actor.node))));assert(pair);
  const center=gap=>new Vector3(...gap.objects[0].bounds[0].map((n,i)=>(n+gap.objects[0].bounds[1][i])/160)),start=center(pair.start),end=center(pair.end),direction=end.clone().sub(start).setY(0).normalize(),angle=actor.angles[1]*Math.PI/2048,normal=new Vector3(Math.sin(angle),0,Math.cos(angle)),p=new SkaterPhysics(collision);
  p.position.copy(start).addScaledVector(direction,-.7).addScaledVector(normal,.35).add(new Vector3(0,-34.32/80,0));p.velocity.copy(direction).multiplyScalar(12).addScaledVector(normal,-3);p.heading=Math.atan2(p.velocity.x,p.velocity.z);p.grounded=false;p.airtime=.3;p.jumpLock=0;rules.clearAttempt();let wallride=false;
  for(let i=0;i<75&&!rules.bells.has(actor.node);i++){const from=p.position.toArray();p.step(1/120,{grind:true});wallride||=!!p.wallride;rules.step(1/120,{from,to:p.position.toArray(),state:p.wallride?5:p.grind?4:p.grounded?0:p.vertGuide?2:1});}
  assert(wallride,'actor'+actor.node+' wallride entry');assert(rules.bells.has(actor.node),'actor'+actor.node+' trigger crossing '+JSON.stringify(p.position.toArray()));
 }
 assert.equal(rules.counter,5);assert(rules.events.some(e=>e.type==='goal'&&e.id==='objects'));
});
function complete(r,id){const start=data.gaps.find(g=>g.gap===id&&data.gaps.some(end=>end.checksum===g.target)),end=data.gaps.find(g=>g.checksum===start.target);hit(r,start,id>=3400?4:1);hit(r,end,id>=3400?4:1);}
test('Roll Call and TC Roof objectives use native pending bookkeeping, banking and source trick matching',()=>{
 const r=new SchoolRules(data,world.collision);assert.equal(data.requiredTrick,'Kickflip');complete(r,3400);assert.equal(r.career.pendingGroup,3400);assert.equal(r.career.groupMask,0);r.clearAttempt();assert.equal(r.career.pendingGroup,null);assert(r.career.generic.has(3400));
 for(const id of [3400,3400,3409]){complete(r,id);r.bank();}assert.equal(r.career.count(r.career.groupMask),2);assert(!r.events.some(e=>e.type==='goal'&&e.id==='gaps'));complete(r,3412);r.bank();assert(r.events.some(e=>e.type==='goal'&&e.id==='gaps'));
 complete(r,3304);r.bank(['Heelflip']);assert(!r.career.goals.has(5));assert(r.career.generic.has(3304));complete(r,3304);r.bank(['Varial KICKFLIP']);assert(r.events.some(e=>e.type==='goal'&&e.id==='trick'));r.reset();assert.equal(r.career.groupMask,0);assert.equal(r.career.trickMask,0);assert(r.career.generic.has(3304));assert(r.career.goals.has(2)&&r.career.goals.has(5));
});
