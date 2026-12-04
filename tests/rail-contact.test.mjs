import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailSegmentClosest,retailRailAdmission,retailRailInitial,retailRailTimer,findRailContact,RailCatchClock} from '../dist/rail-contact.js';
import {Vector3 as V} from '../dist/vendor/three.module.js';import {World,SkaterPhysics} from '../dist/physics.js';import {skatingSnapshot,restoreSkatingSnapshot} from '../dist/skating-replay.js';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-grind-entry-evidence.json',import.meta.url)));
test('swept rail points, integer distance, parallel and endpoint cases match executed retail instructions',()=>{for(const row of evidence.closest)assert.deepEqual(retailSegmentClosest(...row.input),row.after,JSON.stringify(row.input));});
test('rail angle ranking, reach, height and terminal endpoint gates match executed retail instructions',()=>{for(const row of evidence.admission)assert.deepEqual(retailRailAdmission(row.input),row.after,JSON.stringify(row.input));});
test('native grind input/inhibition and post-query timer gates match executed retail instructions',()=>{for(const row of evidence.initial)assert.deepEqual(retailRailInitial(row.input),row.after);for(const row of evidence.timers)assert.deepEqual(retailRailTimer(row.input),row.after,JSON.stringify(row.input));});

test('short and parallel browser movement resolves the finite rail span without changing native reach rules',()=>{
 const rail={a:new V(0,1,0),b:new V(0,1,-15),chain:1},rails=[rail];for(const rise of [0,.0037,-.001]){const result=findRailContact(rails,{from:new V(.2,1.415,-4),to:new V(.2,1.415+rise,-4.1),velocity:new V(0,-.3,-12),front:new V(0,0,-1)});assert(result.contact);assert(result.contact.t>.26&&result.contact.t<.28);assert.equal(result.contact.nativeSign,1);}
 assert(!findRailContact(rails,{from:new V(1.6,1.415,-4),to:new V(1.6,1.414,-4.1),velocity:new V(0,0,-12),front:new V(0,0,-1)}).contact);
 assert(!findRailContact(rails,{from:new V(.1,1.4,-4),to:new V(.1,1.4,-4),velocity:new V(),front:new V(0,0,-1),state:0}).contact,'standing still does not gain a synthetic moving grind');
});
test('rolling and fresh ollie approaches catch a physical low curb immediately in both profiles',()=>{
 const floor=[{a:[-800,0,-800],b:[800,0,800],c:[800,0,-800],surface:0},{a:[-800,0,-800],b:[-800,0,800],c:[800,0,800],surface:0}],rail={a:new V(-10,.3,0),b:new V(10,.3,0),chain:1};
 const curb=[{a:[-800,0,0],b:[800,24,0],c:[800,0,0],surface:0},{a:[-800,0,0],b:[-800,24,0],c:[800,24,0],surface:0},{a:[-800,24,0],b:[800,24,160],c:[800,24,0],surface:0},{a:[-800,24,0],b:[-800,24,160],c:[800,24,160],surface:0}];for(const absolute of [false,true])for(const jump of [false,true]){const p=new SkaterPhysics(new World([...floor,...curb]),[rail]);p.respawn(new V(0,.06,-.3),Math.atan2(12,6));p.velocity.set(12,0,6);p.speed=p.velocity.length();p.jumpLock=0;p.step(1/120,{absolute,jump,grind:true});assert(p.grind);assert.equal(p.events.includes('ollie'),jump);assert(p.events.includes('grind'));assert(p.airtime<.08);}
});
test('a rail departure retains the native five-frame and same-chain cooldown, including replay at120Hz',()=>{
 const rail={a:new V(0,2,0),b:new V(0,2,8),chain:17},p=new SkaterPhysics(new World([]),[rail]);p.position.set(0,2.1,2);p.velocity.set(0,0,12);p.tryGrind();assert(p.grind);p.jumpLock=0;p.step(1/120,{jump:true,grind:true});assert(!p.grind);assert.equal(p.railCatch.chain,17);assert.equal(p.railCatch.dontStick,5);assert.equal(p.railCatch.sameRail,5);
 const state=skatingSnapshot(p),copy=new SkaterPhysics(p.world,p.rails);restoreSkatingSnapshot(copy,state);for(let tick=0;tick<24;tick++){p.step(1/120,{grind:true});copy.step(1/120,{grind:true});assert(!p.grind,'same original chain remains inhibited');assert.deepEqual(copy.railCatch,p.railCatch);assert(p.position.distanceTo(copy.position)<1e-8);}
 const clock=new RailCatchClock();clock.leave(rail);for(let tick=0;tick<5;tick++){clock.step(1/60);assert.equal(clock.queryDont,5-tick);}clock.step(1/60);assert.equal(clock.queryDont,0);
});
test('cached rail queries cull distant spans and rebuild after mutable geometry changes',()=>{
 const near={a:new V(-10,.3,0),b:new V(10,.3,0),chain:1},rails=[near,...Array.from({length:500},(_,i)=>({a:new V(100+i,1,0),b:new V(100+i,1,10),chain:i+2}))],input={from:new V(0,.5,-.2),to:new V(.1,.5,-.1),velocity:new V(12,0,6),front:new V(1,0,1).normalize()};const first=findRailContact(rails,input);assert(first.contact);assert.equal(first.queries,1);near.a.z=near.b.z=10;assert(!findRailContact(rails,input).contact);near.a.z=near.b.z=0;assert(findRailContact(rails,input).contact);
});
test('ordinary ground catches cannot pull a skater onto an overhead rail, and open ends cannot catch travel away from them',()=>{
 const rail={a:new V(0,1,0),b:new V(0,1,4),chain:1},input={from:new V(.1,.5,1),to:new V(.1,.51,1.1),velocity:new V(0,1,12),front:new V(0,0,1)};
 assert(!findRailContact([rail],{...input,state:0}).contact);assert(!findRailContact([rail],{...input,state:2}).contact);assert(findRailContact([rail],{...input,state:1}).contact);
 const leaving={from:new V(0,1.4,4.05),to:new V(0,1.4,4.1),velocity:new V(0,0,12),front:new V(0,0,1)};assert(!findRailContact([rail],leaving).contact);const next={a:rail.b.clone(),b:new V(0,1,8),chain:1};assert(findRailContact([rail,next],leaving).contact);
});
test('a descending native air-guide state cannot catch a rail while the matching rising approach can',()=>{
 const rail={a:new V(-4,3,0),b:new V(4,3,0),chain:1};for(const vertical of [-1,0,1]){const p=new SkaterPhysics(new World([]),[rail]);p.position.set(0,3.1,0);p.normal.set(0,0,1);p.velocity.set(12,vertical,0);p.heading=Math.PI/2;p.vertGuide={normal:p.normal.clone(),heading:0};p.tryGrind();assert.equal(!!p.grind,vertical>=0);}
});

test('rail jump and roll-off use distinct native cooldowns; an ordinary ollie does not receive either',()=>{for(const row of evidence.departures){const c=row.input,clock=new RailCatchClock(),rail={chain:17};clock.dontStick=c.dontStick;clock.sameRail=c.sameRail;if(!c.jump||c.onRail)clock.leave(rail,c.jump?5:15);assert.equal(clock.dontStick,row.after.dontStick);assert.equal(clock.sameRail,row.after.sameRail);}});
