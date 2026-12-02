import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailFlipToVelocity} from '../dist/fakie-motion.js';import {SkaterPhysics,World} from '../dist/physics.js';import {Vector3,Matrix4} from '../dist/vendor/three.module.js';
const fixture=JSON.parse(fs.readFileSync(new URL('./retail-fakie-motion-evidence.json',import.meta.url)));
test('frame reversal, stance reflection, untouched velocity and retail guards match30 native executions',()=>{assert.equal(fixture.cases.length,30);for(const row of fixture.cases)assert.deepEqual(retailFlipToVelocity(row.input),row.output);});
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)}),floor=[face([-100,0,-100],[100,0,-100],[100,0,100]),face([-100,0,-100],[100,0,100],[-100,0,100])];
test('a backwards roll adopts the native forward frame and mirrored stance without reversing its world travel',()=>{
 for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const mirrored of [false,true]){
  const p=new SkaterPhysics(new World(floor));p.respawn(new Vector3(),heading);p.stanceMirrored=mirrored;p.speed=-10;p.velocity.set(-Math.sin(heading)*10,0,-Math.cos(heading)*10);const before=p.velocity.clone();p.step(1/120,{});
  assert(p.speed>0);assert.equal(p.stanceMirrored,!mirrored);assert(p.velocity.clone().normalize().distanceTo(before.normalize())<1e-9);assert(Math.abs(p.heading-heading-Math.PI)<1e-9);
  // The paired frame/reflection retains the source model's side-facing axis.
  const axis=h=>new Vector3(mirrored?-1:1,0,0).applyMatrix4(new Matrix4().makeRotationY(h));const previous=axis(heading),next=new Vector3(!mirrored?-1:1,0,0).applyMatrix4(new Matrix4().makeRotationY(p.heading));assert(previous.distanceTo(next)<1e-9);
 }
});
test('native frame resolution waits for its threshold and pending transitions, while slow reverse allows a kick',()=>{
 for(const input of [{animationClip:34},{flipAfter:true},{rotateAfter:true}]){
  const p=new SkaterPhysics(new World(floor));p.respawn(new Vector3(),0);p.speed=-10;p.velocity.set(0,0,-10);p.step(1/120,{...input,push:true});assert(p.speed<0);assert.equal(p.kick.playback,null);assert.equal(p.stanceMirrored,false);
 }
 const p=new SkaterPhysics(new World(floor));p.respawn(new Vector3(),0);p.speed=-1;p.velocity.set(0,0,-1);p.step(1/120,{push:true});assert(p.speed<0);assert(p.kick.playback);assert.equal(p.stanceMirrored,false);
});
