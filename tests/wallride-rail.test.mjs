import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';
import {Vector3 as V} from '../dist/vendor/three.module.js';
import {retailRailAdmission,retailRailTimer} from '../dist/rail-contact.js';
import {skatingSnapshot,restoreSkatingSnapshot} from '../dist/skating-replay.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:256});
const wall=[face([0,0,-20],[0,8,-20],[0,8,20]),face([0,0,-20],[0,8,20],[0,0,20])];
function rider({side=1,sign=1,mirrored=false,railX=0}={}){
 const rail={a:new V(railX,4,-15),b:new V(railX,4,15),chain:17,type:2},p=new SkaterPhysics(new World(wall),[rail]);
 p.velocity.set(0,2,sign*12);p.stanceMirrored=mirrored;p.beginWallRide({point:new V(0,3.8,0),normal:new V(side,0,0),face:p.world.faces[0]});p.events.length=0;return p;
}

test('retail global dispatch includes wallride and state-5 rail gates match executed instructions',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-wallride-rail-evidence.json',import.meta.url)));
 assert.equal(evidence.dispatch.find(r=>r.state===5).called,true);assert.equal(evidence.dispatch.find(r=>r.state===8).called,false);
 for(const row of evidence.admission)assert.deepEqual(retailRailAdmission(row.input),row.after);
 for(const row of evidence.timers)assert.deepEqual(retailRailTimer(row.input),row.after);
});

test('held Grind transfers from wall support to a nearby rail without retaining wallride pose or gravity',()=>{
 for(const absolute of [false,true])for(const side of [-1,1])for(const sign of [-1,1])for(const mirrored of [false,true])for(const hz of [30,60,120]){
  const p=rider({side,sign,mirrored});p.step(1/hz,{absolute,grind:true});assert(p.grind);assert(!p.wallride);assert.equal(p.grind.sign,sign);assert.equal(p.grind.rail.chain,17);assert.deepEqual(p.events,['wallride-end','grind']);assert(Math.abs(p.position.x)<1e-9);assert.equal(p.position.y,4.12);assert(Math.abs(p.velocity.y)<1e-9);
  const z=p.position.z;p.events.length=0;p.step(1/hz,{absolute,grind:true});assert(p.grind&&!p.wallride);assert((p.position.z-z)*sign>0);assert.equal(p.events.length,0);
 }
});

test('wallride catches require held input, native reach and both departure cooldowns',()=>{
 for(const kind of ['released','far','general-timer','same-chain']){const p=rider({railX:kind==='far'?2:0});if(kind==='general-timer')p.railCatch.delay();if(kind==='same-chain'){p.railCatch.chain=17;p.railCatch.sameRail=p.railCatch.querySame=15;}p.step(1/120,{grind:kind!=='released'});assert(!p.grind,kind);assert(p.wallride,kind);assert(!p.events.includes('wallride-end'),kind);}
});

test('a wallride rail catch replays at the same body sweep and keeps its departure clock',()=>{
 const p=rider(),state=skatingSnapshot(p),copy=new SkaterPhysics(p.world,p.rails);restoreSkatingSnapshot(copy,state);
 p.step(1/120,{grind:true,absolute:true});copy.step(1/120,{grind:true,absolute:true});assert(p.grind);assert.deepEqual(skatingSnapshot(copy),skatingSnapshot(p));assert.deepEqual(copy.events,p.events);
 p.jumpLock=0;p.step(1/120,{grind:true,jump:true});assert(!p.grind&&!p.wallride);assert.equal(p.railCatch.dontStick,5);assert.equal(p.railCatch.sameRail,5);
});
