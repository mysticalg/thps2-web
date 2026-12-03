import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {groundSteeringTick,GroundSteering} from '../dist/ground-steering.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skatingSnapshot,verifySkatingFrame,SkatingReplay} from '../dist/skating-replay.js';
const e=JSON.parse(fs.readFileSync(new URL('retail-ground-steering-evidence.json',import.meta.url)));
test('1632 native ground analogue/digital, deadzone, board-setting and time-scale cases match',()=>{assert.equal(e.cases.length,1632);assert.equal(e.initialSetting,0);for(const c of e.cases)assert.deepEqual(groundSteeringTick(c.before,c.input),c.after,JSON.stringify(c));});
test('1080 consecutive native ground input ticks retain ramp-up, reversal, decay and sharp turns',()=>{let n=0;for(const t of e.traces){let lean=0;for(const row of t.rows){const state=groundSteeringTick(lean,row.input);assert.deepEqual(state,row.after,JSON.stringify([t.pattern,n,row]));lean=state.lean;n++;}}assert.equal(n,1080);});
test('the30Hz steering adapter integrates the same heading and lean at30,60 and120Hz',()=>{
 const output=[];for(const hz of [30,60,120]){const s=new GroundSteering();let angle=0;for(let frame=0;frame<hz*3;frame++){const section=Math.floor(frame/hz);angle+=s.step(1/hz,{left:section===0,right:section===2});}output.push({angle,lean:s.lean});}for(const row of output){assert(Math.abs(row.angle-output[0].angle)<1e-10);assert.equal(row.lean,output[0].lean);}
});

test('replay preserves a partial steering tick, raw axis and digital priority',()=>{
 const faces=[{a:[-8000,0,-8000],b:[8000,0,8000],c:[8000,0,-8000]},{a:[-8000,0,-8000],b:[-8000,0,8000],c:[8000,0,8000]}],p=new SkaterPhysics(new World(faces)),other=new SkaterPhysics(new World(faces));p.respawn(new Vector3(),0);p.step(1/120,{turn:-1});const before=skatingSnapshot(p),input={turn:1,steerAxis:127,steerLeft:true,steerRight:false},r=new SkatingReplay();assert(before.steering.clock>0&&before.steering.clock<1/30);p.step(1/120,input);r.record(input,before,p,1/120);const frame=r.export('marseille','qa').frames[0];assert.deepEqual(frame.input,input);assert(verifySkatingFrame(other,frame).matches);p.beginBail();assert.equal(p.steering.lean,0);assert.equal(p.steering.clock,0);
});
