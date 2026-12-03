import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {interpolateLeanFrame,truckSqueak,leanPoseTick} from '../dist/lean-pose.js';
import {GroundLeanPose} from '../dist/lean-pose.js';import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
const e=JSON.parse(fs.readFileSync(new URL('retail-lean-evidence.json',import.meta.url)));
test('90 executed lean-frame interpolation cases match signed direction and1/3/5-frame steps',()=>{assert.equal(e.helper.length,90);for(const r of e.helper)assert.equal(interpolateLeanFrame(r.frame,r.target),r.result);});
test('162 native truck-squeak cases retain asymmetric signed speed boundaries and repeat latch',()=>{assert.equal(e.sounds.length,162);for(const r of e.sounds)assert.deepEqual(truckSqueak(r.vx,r.vz,r.squeaked),{squeaked:r.after,calls:r.calls});});
test('all captured mirrored/crouched, clip priority, sharp range and frame-boundary lean cases match actual retail code',()=>{assert(e.cases.length>3000);for(const r of e.cases)assert.deepEqual(leanPoseTick(r.input),r.after,JSON.stringify(r.input));});
test('2160 successive source steering/lean updates match original pose requests and squeak timing',()=>{let n=0;for(const t of e.traces)for(const r of t.rows){assert.deepEqual(leanPoseTick(r.input),r.after,JSON.stringify([t.pattern,n]));n++;}assert.equal(n,2160);});

test('the held-pose controller retains all2160 native states and sounds at30,60 and120Hz',()=>{
 for(const hz of [30,60,120])for(const t of e.traces){const p=new GroundLeanPose();for(const r of t.rows){const calls=[];for(let i=0;i<hz/30;i++)calls.push(...p.step(1/hz,r.input));assert.equal(p.clip,r.after.clip);assert.equal(p.frame,r.after.frame);assert.equal(p.squeaked,r.after.squeaked);assert.deepEqual(calls,r.after.calls.filter(c=>c.type==='sound'));if(p.playback)assert.equal(p.playback.rate,0);}}
});

test('lean clips are unchanged source poses and every park binds the original232 PCM',()=>{
 const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url))),bank=read('../dist/assets/lean-animations.json'),all=read('../dist/assets/animations-all.json').clips,main=read('../dist/assets/animations.json').clips,audio=read('../dist/assets/audio.json');assert.deepEqual(bank.indices,[6,7,9,10]);assert.equal(bank.clips.length,4);for(const c of bank.clips){assert(!main.some(m=>m.index===c.index));assert.deepEqual(c,all.find(m=>m.index===c.index));}for(const data of Object.values(audio.maps)){const cue=data.bindings['trick-232'];assert.equal(cue.alias,232);assert.equal(cue.bank,'skate2');assert(fs.existsSync(new URL('../dist/'+cue.path,import.meta.url)));}
});

test('replay restores lean ownership, partial tick and the truck-squeak latch',()=>{
 const faces=[{a:[-8000,0,-8000],b:[8000,0,8000],c:[8000,0,-8000]},{a:[-8000,0,-8000],b:[-8000,0,8000],c:[8000,0,8000]}],p=new SkaterPhysics(new World(faces));p.respawn(new Vector3(),0);p.speed=8;p.velocity.set(0,0,8);for(let n=0;n<70;n++)p.step(1/120,{turn:1,crouch:true});assert(p.leanPose.active);assert(p.leanPose.squeaked);p.events.length=0;const before=skatingSnapshot(p),input={turn:1,crouch:true};p.step(1/120,input);assert(verifySkatingFrame(new SkaterPhysics(new World(faces)),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);p.beginBail();assert(!p.leanPose.active&&!p.leanPose.squeaked);
});
