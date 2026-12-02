import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {SpecialMeter} from '../dist/special-meter.js';
import {SkaterPhysics,World} from '../dist/physics.js';
import {OllieInput} from '../dist/ollie-input.js';
import {retailJumpVelocity} from '../dist/skating-constants.js';
import {Vector3} from '../dist/vendor/three.module.js';
import {skatingSnapshot,verifySkatingFrame,restoreSkatingSnapshot} from '../dist/skating-replay.js';
const e=JSON.parse(fs.readFileSync(new URL('./retail-jump-evidence.json',import.meta.url)));

test('Special landing and decay counters match original instruction captures',()=>{
 for(const row of e.specialLand){const m=new SpecialMeter();m.points=row.points;m.time=row.time;m.land(row.landed,row.awarded);assert.equal(m.points,row.resultPoints);assert.equal(m.time,row.resultTime);}
 for(const row of e.specialDecay){const m=new SpecialMeter();m.points=row.points;m.time=row.time;m.step(1/30);assert.equal(m.points,row.resultPoints);assert.equal(m.time,row.resultTime);}
});

test('Special fills from landed tricks, lasts12.5 seconds, replenishes and drains identically at each rendering rate',()=>{
 for(const hz of [30,60,120]){
  const m=new SpecialMeter();m.land(1000);for(let i=0;i<hz;i++)m.step(1/hz);assert.equal(m.points,940);assert.equal(m.active,false);
  m.land(2060);assert(m.active);assert.equal(m.fraction,1);
  for(let i=0;i<hz*5;i++)m.step(1/hz);assert.equal(m.time,450);m.land(1500);assert.equal(m.time,750);
  for(let i=0;i<hz*12;i++)m.step(1/hz);assert.equal(m.time,30);
  for(let i=0;i<hz/2;i++)m.step(1/hz);assert.equal(m.time,0);assert.equal(m.active,false);assert.equal(m.fraction,0);
 }
});

test('Special changes the actual charged launch, then bail and respawn restore ordinary jump preparation',()=>{
 const launch=special=>{
  const p=new SkaterPhysics(new World([])),input=new OllieInput();p.grounded=true;if(special)p.special.land(3000);
  for(let i=0;i<36;i++)input.update({crouch:true},1/120,true,p.jumpChargeSeconds);
  const release=input.update({crouch:false},1/120,true,p.jumpChargeSeconds);p.step(1/120,release);return {p,release};
 };
 const normal=launch(false),boosted=launch(true);
 assert.equal(boosted.release.jumpStrength,1);assert(normal.release.jumpStrength<1);
 assert(boosted.p.velocity.y>normal.p.velocity.y+1,'Special must change flight, not just its meter');
 boosted.p.beginBail();assert.equal(boosted.p.special.active,false);assert.equal(boosted.p.special.points,0);assert.equal(boosted.p.jumpChargeSeconds,11/30);
 boosted.p.special.land(3000);boosted.p.respawn(new Vector3(0,3,0));assert.equal(boosted.p.special.active,false);assert.equal(boosted.p.jumpGroundY,3);assert.equal(boosted.p.jumpUprightY,3);
});

test('high-ramp boosts require supported height and retain their source impulse in fakie and replays',()=>{
 for(const special of [false,true])for(const speed of [-20,20]){
  const p=new SkaterPhysics(new World([]));p.grounded=true;p.normal.set(0,0,1);p.velocity.set(speed,0,0);p.speed=speed;p.heading=Math.PI/2;
  p.jumpUprightY=-2;p.jumpGroundY=6;if(special)p.special.land(3000);
  const before=skatingSnapshot(p),input={jump:true,jumpStrength:1};p.step(1/120,input);
  const expected=retailJumpVelocity(special?9:11,0,{special,speed:20,rampHeight:8});
  assert(expected>retailJumpVelocity(special?9:11,0,{special})*2);assert(p.velocity.y>expected-.4);
  assert(verifySkatingFrame(new SkaterPhysics(new World([])),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);
  const restored=new SkaterPhysics(new World([]));restoreSkatingSnapshot(restored,skatingSnapshot(p));assert.equal(restored.special.time,p.special.time);assert.equal(restored.jumpGroundY,6);
 }
});

test('Special boosts a charged original Marseille air and retains its bowl return in normal and fakie',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 const flight=(special,fakie)=>{
  const p=new SkaterPhysics(world),input=new OllieInput(),dt=1/120;p.respawn(new Vector3(-49.12083333333334,3.3975,77.05),Math.PI);if(special)p.special.land(3000);
  let apex=-Infinity,entered=false,landed=false,guideLost=false,started=false;
  for(let i=0;i<1000;i++){
   if(fakie&&p.position.z<=67.05&&p.speed>0&&!started){p.heading=0;p.speed=-p.speed;}
   p.step(dt,input.update({push:p.position.z>67.05,crouch:p.position.z>63.05},dt,p.grounded,p.jumpChargeSeconds));
   if(p.vertGuide)entered=true;
   if(entered&&!p.grounded){started=true;apex=Math.max(apex,p.position.y);guideLost||=!p.vertGuide;}
   if(entered&&p.grounded){landed=true;break;}
  }
  assert(entered&&landed&&!guideLost,'the full boosted air must stay attached and return to its ramp');
  return {apex,landing:p.position.clone()};
 };
 for(const fakie of [false,true]){const normal=flight(false,fakie),special=flight(true,fakie);assert(special.apex>normal.apex+.1,'Special must produce a higher Marseille air');assert(special.landing.distanceTo(normal.landing)<.2);}
});
