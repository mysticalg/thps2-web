import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {airSteeringTick,retailTurnAngle,AirSteering} from '../dist/air-steering.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
import {ControlProfile} from '../dist/control-profiles.js';import {RetailTrickQueue} from '../dist/trick-queue.js';
import {skatingSnapshot,verifySkatingFrame,SkatingReplay} from '../dist/skating-replay.js';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-air-steering-evidence.json',import.meta.url)));
test('1536 retail air analogue/digital, release-delay and control-option cases match',()=>{
 for(const c of evidence.cases)assert.deepEqual(airSteeringTick(c.before,c.input),c.after,JSON.stringify(c));
});
test('3744 shared helper cases match its state-dependent Spin stat and combo arithmetic',()=>{
 for(const c of evidence.rotations){const vert=c.state===2||!!c.guide;assert.equal(retailTurnAngle(c.lean,{scaled:vert,stat:c.stat,spins:c.spins}),c.angle,JSON.stringify(c));assert.equal(c.rotateVelocity,+!vert);}
});
test('540 consecutive native air ticks retain release delay, reversal and analogue deadzones',()=>{
 let n=0;for(const trace of evidence.traces){let state={lean:0,neutralFrame:0};for(const row of trace.rows){state=airSteeringTick(state,row.input);assert.deepEqual(state,row.after);n++;}}assert.equal(n,540);
});
test('air rotation has the same ramp, neutral stop and reversal at30,60,120Hz',()=>{
 const rows=[];for(const hz of [30,60,120]){const s=new AirSteering();let angle=0;for(let i=0;i<hz*3;i++){const second=Math.floor(i/hz);angle+=s.step(1/hz,{axis:second===0?127:second===2?-128:0},{vert:true,stat:70,spins:1});}rows.push([angle,s.lean]);}
 for(const [angle,lean] of rows){assert(Math.abs(angle-rows[0][0])<1e-10);assert.equal(lean,rows[0][1]);}
});
test('Traditional controller drives original air rates, neutral stops and replay preserves partial ticks',()=>{
 const p=new SkaterPhysics(new World([])),other=new SkaterPhysics(new World([])),pad={axes:[1,0,0,0],buttons:[]},c=new ControlProfile('traditional'),s=new AirSteering();p.respawn(new Vector3(0,100,0),0);p.grounded=false;let expected=0;
 for(let i=0;i<120;i++){const input=c.read({pad});expected-=s.step(1/120,{axis:127},{stat:p.stats.values[4]});p.step(1/120,input);assert(Math.abs(p.heading-expected)<1e-10);}
 pad.axes[0]=0;p.step(1/120,c.read({pad}));const stopped=p.heading;for(let i=0;i<3;i++)p.step(1/120,c.read({pad}));assert.equal(p.heading,stopped);
 pad.axes[0]=-1;const input={...c.read({pad}),spinRun:2},before=skatingSnapshot(p);p.events.length=0;before.events=[];p.step(1/120,input);const replay=new SkatingReplay();replay.record(input,before,p,1/120);assert(verifySkatingFrame(other,replay.export('marseille','qa').frames[0]).matches);
 p.beginBail();assert(!p.airSteering.active&&p.airSteering.lean===0);
});
test('720 pointing bypasses native air and resets its accumulator',()=>{
 const p=new SkaterPhysics(new World([]));p.respawn(new Vector3(0,100,0),0);p.grounded=false;p.step(1/120,{nativeAir:true,turn:1});assert(p.airSteering.active);p.step(1/120,{absolute:true,aimHeading:1,spinRate:0});assert(!p.airSteering.active);assert(p.heading>0);
});
test('spin-rate context sums the current trick run through its locked endpoint',()=>{
 const q=new RetailTrickQueue();q.spinCounter=3;assert.equal(q.currentSpinRun(),3);q.entries=[{spins:2,lock:0},{spins:1,lock:1}];assert.equal(q.currentSpinRun(),3);q.entries.push({spins:1,lock:0},{spins:2,lock:0});assert.equal(q.currentSpinRun(),3);q.entries.push({spins:4,lock:1});assert.equal(q.currentSpinRun(),7);
});
test('64 actual native TQ_SpinMultiplier executions match current air-spin context',()=>{
 const q=new RetailTrickQueue();for(const c of evidence.queues){q.entries=c.entries;assert.equal(q.currentSpinRun(),c.spins,JSON.stringify(c));}
});
