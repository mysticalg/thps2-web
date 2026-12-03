import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailAirTurn} from '../dist/air-steering.js';import {rotationY,multiplyMatrix,rotateHeadingAndVelocity} from '../tools/retail-rotation-kernel.mjs';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const read=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url))),owner=read('retail-air-owner-evidence.json'),rotation=read('retail-rotation-evidence.json');
test('3120 actual ordinary-air owner cases apply Spin stat and queued or loose counts without rotating velocity',()=>{
 assert.equal(owner.cases.length,3120);for(const c of owner.cases){const i=c.input,spins=i.queued?i.spins:i.counter,angle=retailAirTurn(i.lean,{stat:c.stat,spins,timeScale:i.timeScale});assert.equal(angle,c.after.angle,JSON.stringify(c));assert.deepEqual(c.after.velocity,[100000,-30000,-70000]);
  const expectedMatrix=angle?rotationY(angle):rotationY(0);assert.deepEqual(c.after.matrix,expectedMatrix);let tally=i.tally+angle,counter=i.counter,refreshes=0;if(tally>=2048){tally-=2048;if(!i.noScore){counter++;refreshes++;}}if(tally<=-2048){tally+=2048;if(!i.noScore){counter++;refreshes++;}}assert.equal(c.after.tally,tally);assert.equal(c.after.counter,counter);assert.equal(c.after.refreshes,refreshes);
 }
});
test('606 native rotation-helper captures including velocity correction, old bases, slip and bail match the research kernel',()=>{
 assert.equal(rotation.cases.length,606);for(const c of rotation.cases)assert.deepEqual(rotateHeadingAndVelocity(c.input),c.after,JSON.stringify(c.input));
});
test('modeled GTE matrix products preserve exact identity and cardinal rotations',()=>{
 const identity=rotationY(0),quarter=rotationY(1024);assert.deepEqual(quarter,[0,0,4096,0,4096,0,-4096,0,0]);assert.deepEqual(multiplyMatrix(identity,quarter),quarter);assert.deepEqual(multiplyMatrix(quarter,quarter),rotationY(2048));
});
test('ordinary airs use each skater Special and switch context while momentum stays unchanged',()=>{
 const contexts=new Map(owner.cases.map(c=>[[c.character,c.special,c.switched].join(':'),c]));assert.equal(contexts.size,52);
 for(const c of contexts.values()){
  const p=new SkaterPhysics(new World([]));p.setCharacter(c.character);p.respawn(new Vector3(0,300,0),0);p.grounded=false;p.stanceMirrored=p.characterStats.profile.naturalMirrored!==c.switched;p.special.time=c.special?750:0;p.velocity.set(7,12,10);let heading=0;
  for(let i=0;i<60;i++){p.step(1/120,{nativeAir:true,steerRight:true,steerAxis:0,spinRun:2});if(i%4===0)heading-=retailAirTurn(p.airSteering.lean,{stat:c.stat,spins:2})*Math.PI/2048;assert.equal(p.velocity.x,7);assert.equal(p.velocity.z,10);}
  assert(Math.abs(p.heading-heading)<1e-9,c.character+' source heading');assert(Math.abs(p.position.x-3.5)<1e-10);assert(Math.abs(p.position.z-5)<1e-10);
 }
});
test('native Traditional spins can land a 180 fakie while retaining forward travel for every skater',()=>{
 const flat=[{a:[-8000,0,-8000],b:[8000,0,8000],c:[8000,0,-8000]},{a:[-8000,0,-8000],b:[-8000,0,8000],c:[8000,0,8000]}];
 for(const character of new Set(owner.cases.map(c=>c.character))){
  const p=new SkaterPhysics(new World(flat));p.setCharacter(character);p.respawn(new Vector3(0,6,0),0);p.grounded=false;p.velocity.set(0,12,10);p.speed=10;let turned=false;
  for(let i=0;i<240&&!p.grounded;i++){turned||=Math.abs(p.heading)>=Math.PI-.12;p.step(1/120,{nativeAir:true,steerAxis:turned?0:127});assert.equal(p.velocity.x,0);assert(p.velocity.z>0);}
  assert(turned&&p.grounded,character+' must spin then land');assert(p.speed<0,character+' must land fakie');assert(!p.events.includes('bail'),character+' aligned180 must not bail');assert(Math.abs(Math.abs(p.heading)-Math.PI)<.4);
 }
});
