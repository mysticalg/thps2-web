import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailWallrideEntry,WallrideEntryClock} from '../dist/wallride-entry.js';
import {advanceWallride} from '../dist/wallride-motion.js';import {Vector3} from '../dist/vendor/three.module.js';
import {World,SkaterPhysics} from '../dist/physics.js';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-wallride-evidence.json',import.meta.url)));
test('112 wallride entry cases match the actual retail normalization, angle, flags, orientation and clock gates',()=>{
 assert.equal(evidence.retailExeSha256,JSON.parse(fs.readFileSync(new URL('../dist/assets/character-stats.json',import.meta.url))).retailExeSha256);assert.equal(evidence.entry.length,112);for(const c of evidence.entry)assert.equal(retailWallrideEntry(c.input),c.after.allowed,JSON.stringify(c));
});
test('actual contact entry respects the source orientation, release and re-entry boundaries',()=>{
 const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:256}),wall=[face([0,0,-20],[0,8,-20],[0,8,20]),face([0,0,-20],[0,8,20],[0,0,20])];
 for(const c of [{held:true,up:1,allowed:true},{held:true,up:.3,allowed:false},{held:false,released:19,allowed:true},{held:false,released:20,allowed:false},{held:true,sinceRide:40,allowed:false},{held:true,sinceRide:41,allowed:true}]){
  const p=new SkaterPhysics(new World(wall));p.position.set(-.5,1.5,0);p.velocity.set(4,6,10);p.grounded=false;p.jumpLock=0;p.airtime=.3;p.normal.set(Math.sqrt(1-(c.up??1)**2),c.up??1,0);p.wallrideEntry.lastHeld=1-(c.released??0);p.wallrideEntry.lastRide=1-(c.sinceRide??100);p.step(1/60,{grind:c.held});assert.equal(!!p.wallride,c.allowed,JSON.stringify(c));
 }
});
test('straight wallride integration matches135 actual retail position/velocity frames at30,60 and120Hz',()=>{
 const point=v=>new Vector3(v[0]/4096/80,-v[1]/4096/80,v[2]/4096/80),speed=v=>point(v).multiplyScalar(30);
 for(const hz of [30,60,120])for(const c of evidence.trajectories){
  const p=point(c.initial),v=speed(c.velocity),normal=new Vector3(1,0,0);
  for(const row of c.frames){for(let i=0;i<hz/30;i++)advanceWallride(p,v,normal,1/hz);assert(p.distanceTo(point(row.position))<1e-9);assert(v.distanceTo(speed(row.velocity))<1e-9);}
 }
});
test('wallride clocks use60Hz frames at30,60 and120Hz with strict cooldown and input expiry',()=>{
 for(const hz of [30,60,120]){
  const c=new WallrideEntryClock();assert(!c.allows());c.step(1/hz,true);assert(c.allows());c.markRide();
  for(let i=0;i<hz*2/3;i++)c.step(1/hz,true);assert.equal(c.sinceRide,40);assert(!c.allows());
  c.step(1/30,true);assert(c.allows());for(let i=0;i<hz*19/60;i++)c.step(1/hz,false);
  //30Hz advances in two-frame source increments; the last held frame is the
  // correct anchor, rather than rounding an arbitrary duration to ticks.
  assert.equal(c.allows(),c.released<20);while(c.released<20)c.step(1/hz,false);assert(!c.allows());
 }
});
