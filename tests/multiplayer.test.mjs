import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {validateSkateState,cleanName,interpolateAngle,remoteAnimationTime} from '../dist/network-state.js';
import {GrabAnimation} from '../dist/skater-animation.js';
import {World,SkaterPhysics,SCALE} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {samplePose} from '../dist/skater-pose.js';
const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips,names=new Set(clips.map(c=>c.name));
const good={v:1,seq:3,p:[1,2,3],r:[0,Math.PI,0],clip:'kickflip',phase:.2,loop:false,paused:false};
test('remote state accepts known original clips and copies numeric vectors',()=>{const state=validateSkateState(good,names);assert.deepEqual(state,good);assert.notEqual(state.p,good.p);assert.notEqual(state.r,good.r);});

test('board visibility is optional for older peers and rejects nonboolean masks',()=>{assert.equal(validateSkateState({...good,boardHidden:true},names).boardHidden,true);assert.equal(validateSkateState(good,names).boardHidden,undefined);for(const boardHidden of [null,0,1,'true',[]])assert.equal(validateSkateState({...good,boardHidden},names),null);});
test('malformed or unbounded remote state is rejected',()=>{for(const bad of [null,{}, {...good,v:2},{...good,seq:-1},{...good,p:[NaN,2,3]},{...good,p:[1,Infinity,3]},{...good,p:[1,2,1001]},{...good,r:[1,2]},{...good,clip:'untrusted-script'},{...good,phase:Infinity}])assert.equal(validateSkateState(bad,names),null);});
test('names remain bounded text and angles interpolate across the rotation boundary',()=>{assert.equal(cleanName(' \u0000Tony\n '),'Tony');assert.equal(cleanName('x'.repeat(100)).length,24);assert.equal(cleanName(null),'Skater');assert(Math.abs(interpolateAngle(Math.PI-.1,-Math.PI+.1,.5)-Math.PI)<1e-8);});
test('networked original animation sampling clamps finished tricks and loops riding',()=>{const kick=clips.find(c=>c.name==='kickflip'),ride=clips.find(c=>c.name==='ride');const same=(a,b)=>a.flat().every((n,i)=>Math.abs(n-b.flat()[i])<1e-12);assert(same(samplePose(kick,100,false),kick.frames.at(-1)));assert(same(samplePose(ride,ride.frames.length/ride.fps,true),ride.frames[0]));for(const m of samplePose(kick,.19,false))assert(m.every(Number.isFinite));});
test('remote grab state carries bounded reverse playback and hold time while accepting older peers',()=>{
 const state=validateSkateState({...good,clip:'indy',rate:-2/3,holdTime:2},names);assert.equal(state.rate,-2/3);assert.equal(state.holdTime,2);
 for(const fields of [{rate:NaN},{rate:Infinity},{rate:5},{rate:null},{holdTime:-1},{holdTime:Infinity},{holdTime:null}])assert.equal(validateSkateState({...good,...fields},names),null);
 assert.equal(validateSkateState(good,names).rate,undefined);
});
test('remote grab holds and releases follow the local pose, including pause and stale-packet bounds',()=>{
 for(const clip of clips.filter(c=>c.grab)){
  const local=new GrabAnimation();local.start(clip);local.update(2,true);
  const held={...good,clip:clip.name,phase:local.time,rate:local.rate,holdTime:local.holdTime};local.update(.05,true);
  assert(Math.abs(remoteAnimationTime(held,clip,.05)-local.time)<1e-8);
  assert(Math.abs(remoteAnimationTime({...held,paused:true},clip,.1)-held.phase)<1e-8);
  local.update(.05,false);const released={...good,clip:clip.name,phase:local.time,rate:local.rate};local.update(.05,false);
  assert(Math.abs(remoteAnimationTime(released,clip,.05)-local.time)<1e-8);
  assert.equal(remoteAnimationTime(released,clip,-1),released.phase);assert.equal(remoteAnimationTime(released,clip,10),remoteAnimationTime(released,clip,.2));
 }
});

test('remote pushing preserves the original1.25 animation rate and stops advancing when paused',()=>{
 const clip=clips.find(c=>c.name==='push-recover'),state=validateSkateState({...good,clip:clip.name,phase:11/30,rate:1.25},names);
 assert.equal(state.rate,1.25);assert(Math.abs(remoteAnimationTime(state,clip,.1)-(11/30+.125))<1e-10);
 assert.equal(remoteAnimationTime({...state,paused:true},clip,.1),11/30);
});
test('held source script ranges reflect remote extrapolation at both ends without wrapping through the rest of the clip',()=>{
 const state={...good,clip:'indy',phase:.7,rate:-1,range:[.7,.8]};assert.deepEqual(validateSkateState(state,names).range,[.7,.8]);
 assert(Math.abs(remoteAnimationTime(state,clips.find(c=>c.name==='indy'),.05)-.75)<1e-9);assert.equal(remoteAnimationTime({...state,paused:true},clips[0],.2),.7);
 for(const range of [null,[2,1],[NaN,1],[-1,2],[0,1001],[1]])assert.equal(validateSkateState({...good,range},names),null);
});
test('Marseille assets contain original collision, textures and usable spawn',()=>{
 const read=n=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+n+'.json',import.meta.url))),d=read('marseille'),tr=read('marseille-triggers');assert(d.collision.length>7000);assert.equal(d.missingTextures.length,0);assert(tr.rails.length>250);
 for(const m of d.meshes){assert.equal(m.positions.length,m.colors.length);assert.equal(m.positions.length/3,m.uvs.length/2);if(m.texture)assert(fs.existsSync(new URL('../dist/'+m.texture,import.meta.url)));}
 const r=tr.restarts[0],p=new SkaterPhysics(new World(d.collision));p.respawn(new Vector3(...r.position).multiplyScalar(SCALE),Math.PI-r.angles[1]*Math.PI/2048);assert(p.grounded);const start=p.position.clone();for(let i=0;i<600;i++)p.step(1/120,{push:true,turn:i>360?.3:0,jump:i>240&&i<247});assert(p.position.distanceTo(start)>20);assert(p.position.toArray().every(Number.isFinite));assert(p.grounded);
});
