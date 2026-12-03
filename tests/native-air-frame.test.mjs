import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {NativeAirFrame} from '../dist/native-air-frame.js';import {retailAirPitch,retailAirUpright,retailMatrixMultiply,retailRotationY} from '../dist/air-frame-kernel.js';import {Quaternion,Vector3} from '../dist/vendor/three.module.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {skaterOrientation,skaterSupportUp,skaterPhysicsOrientation} from '../dist/skater-orientation.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-air-frame-evidence.json',import.meta.url))),raw=matrix=>{const frame=new NativeAirFrame();frame.matrix=matrix.slice();frame.front=[matrix[2],matrix[5],matrix[8]];frame.cachedUp=[matrix[1],matrix[4],matrix[7]];frame.mode='air';return frame;};
test('ordinary-air frame composes source pitch then local yaw then upright with pre-pitch cached FRU',()=>{
 let count=0;for(const row of evidence.pitches.filter(r=>[-20,0,20].includes(r.input.angle))){const f=raw(row.input.matrix),angle=row.input.angle,pitch=retailAirPitch({...row.input,position:[0,0,0]}),yaw=17,result=retailAirUpright({matrix:retailMatrixMultiply(pitch.matrix,retailRotationY(yaw)),front:f.front,up:f.cachedUp});
  f.advance(1/30,{nativeAir:true,steerVertical:angle*4},yaw*Math.PI*2/4096);assert.deepEqual(f.matrix,result.matrix);assert.deepEqual(f.front,result.front);assert.deepEqual(f.cachedUp,result.up);assert.equal(f.clock,0);count++;
 }assert.equal(count,48);
});
test('actual ordinary flight retains the sloped takeoff frame, exposes it to camera/render consumers and replays partial native ticks',()=>{
 for(const absolute of [false,true]){const p=new SkaterPhysics(new World([]));p.position.set(0,20,0);p.normal.set(.4,.6,.692820323).normalize();p.heading=.4;p.velocity.set(2,10,4);const before=skaterOrientation(p.normal,p.heading,null,absolute);
  p.step(1/120,{absolute});assert(p.airFrame.mode==='air');assert(skaterPhysicsOrientation(p).angleTo(before)<.03);assert(p.airFrame.up.y<.7);assert.equal(skaterSupportUp(p,new Vector3(0,1,0)),p.airFrame.up);
  for(let i=0;i<20;i++){const state=skatingSnapshot(p),input={absolute,nativeAir:!absolute,steerVertical:-128,direction:1},dt=1/120;p.step(dt,input);const after=skatingSnapshot(p);assert(verifySkatingFrame(p,{before:state,after,input,dt,events:p.events.slice()}).matches);}
  const q=p.airFrame.quaternion.clone(),up=p.airFrame.up.clone();p.toggleFakie();assert(Math.abs(q.angleTo(p.airFrame.quaternion)-Math.PI)<1e-6);assert(p.airFrame.up.distanceTo(up)<1e-9);p.beginBail();assert.equal(p.airFrame.mode,'attached');p.respawn(new Vector3(0,10,0));assert.equal(p.airFrame.mode,'attached');
 }
});
test('30,60,120Hz previews reach the same committed frames and pivot displacement without normalizing native state',()=>{
 const results=[];for(const hz of [30,60,120]){const frame=new NativeAirFrame();frame.seed(new Quaternion());const total=new Vector3();for(let i=0;i<hz*2;i++)total.add(frame.advance(1/hz,{nativeAir:true,steerVertical:-100},.5/hz));results.push({matrix:frame.matrix,total:total.toArray(),q:frame.quaternion.toArray(),clock:frame.clock});}
 for(const r of results.slice(1)){assert.deepEqual(r.matrix,results[0].matrix);assert(new Vector3(...r.total).distanceTo(new Vector3(...results[0].total))<1e-10);assert(new Quaternion(...r.q).angleTo(new Quaternion(...results[0].q))<1e-7);assert.equal(r.clock,0);}
});
test('720 pointing and held flip/grab suppress native pitch while a partial frame restores exactly',()=>{
 for(const input of [{absolute:true,nativeAir:false},{nativeAir:true,flip:true},{nativeAir:true,grab:true}]){const f=new NativeAirFrame();f.seed(new Quaternion());for(let i=0;i<60;i++)f.advance(1/120,{...input,steerVertical:-128,direction:1},0);assert(f.up.distanceTo(new Vector3(0,1,0))<1e-9);}
 const f=new NativeAirFrame();f.seed(new Quaternion());f.advance(1/120,{nativeAir:true,steerVertical:-128},.02);const s=f.snapshot(),copy=new NativeAirFrame();copy.restore(s);copy.matrix[0]++;assert.notEqual(copy.matrix[0],f.matrix[0]);copy.restore(s);
 for(let i=0;i<50;i++){const input={nativeAir:true,steerVertical:i%3?-128:127,grab:i%7===0};assert(f.advance(1/120,input,.02).distanceTo(copy.advance(1/120,input,.02))<1e-12);assert.deepEqual(f.snapshot(),copy.snapshot());}
});

test('720 short aim corrections stop at the pointer rather than extrapolating past it for a native tick',()=>{
 for(const hz of [30,60,120])for(const angle of [-.05,.05]){const f=new NativeAirFrame();f.seed(new Quaternion());f.advance(1/hz,{absolute:true},angle);const restored=new NativeAirFrame();restored.restore(f.snapshot());for(let i=0;i<hz;i++){f.advance(1/hz,{absolute:true},0);restored.advance(1/hz,{absolute:true},0);}assert.deepEqual(restored.snapshot(),f.snapshot());const front=new Vector3(0,0,1).applyQuaternion(f.quaternion),heading=Math.atan2(front.x,front.z);assert(Math.abs(heading-angle)<.002,'no aim overshoot at'+hz+'Hz');assert(f.up.distanceTo(new Vector3(0,1,0))<1e-8);
  const p=new SkaterPhysics(new World([]));p.position.set(0,20,0);p.heading=Math.PI;const target=p.heading+angle;for(let i=0;i<hz;i++)p.step(1/hz,{absolute:true,aimHeading:target});const body=new Vector3(0,0,-1).applyQuaternion(p.airFrame.quaternion),bodyHeading=Math.atan2(body.x,body.z);assert(Math.abs(Math.atan2(Math.sin(bodyHeading-target),Math.cos(bodyHeading-target)))<.002,'actual physics body agrees with720 aim');
 }
});
