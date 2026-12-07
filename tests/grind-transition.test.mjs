import test from 'node:test';import assert from 'node:assert/strict';
import {SkaterPhysics,World} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skaterSupportUp,skaterOrientation} from '../dist/skater-orientation.js';
import {AIR_GRAVITY,MAX_RAMP_AIR_RISE,rampAirLaunchVelocity,retailJumpVelocity} from '../dist/skating-constants.js';import {skatingSnapshot,restoreSkatingSnapshot} from '../dist/skating-replay.js';
const up=new Vector3(0,1,0);
function catchRail(slope=false,fakie=false){
 const rail={a:new Vector3(0,2,0),b:new Vector3(0,slope?5:2,4),chain:1},p=new SkaterPhysics(new World([]),[rail]),travel=rail.b.clone().sub(rail.a).normalize();
 p.position.lerpVectors(rail.a,rail.b,.5).addScaledVector(up,.1);p.velocity.copy(travel).multiplyScalar(20);p.heading=fakie?Math.PI:0;
 p.vertGuide={normal:new Vector3(1,0,0),heading:p.heading};p.tryGrind();return {p,rail,travel};
}
test('catching a flat or sloped rail clears the air guide and aligns both board and camera support',()=>{
 for(const slope of [false,true])for(const fakie of [false,true]){
  const {p,travel}=catchRail(slope,fakie);assert(p.grind);assert.equal(p.vertGuide,null);assert.equal(p.grind.facing,fakie?-1:1);assert.equal(Math.sign(p.speed),fakie?-1:1);
  const normal=skaterSupportUp(p,up);assert(Math.abs(normal.dot(travel))<1e-8);assert(normal.y>0);assert(Math.abs(normal.length()-1)<1e-8);
  if(slope)assert(normal.distanceTo(new Vector3(0,.8,-.6))<1e-8);else assert(normal.equals(up));
  const q=skaterOrientation(normal,p.heading),board=new Vector3(0,0,1).applyQuaternion(q);assert(Math.abs(board.dot(travel))>.999999);
  const state=skatingSnapshot(p),restored=new SkaterPhysics(new World([]),p.rails);restoreSkatingSnapshot(restored,state);assert.equal(restored.grind.facing,p.grind.facing);restored.step(1/120,{grind:true});assert.equal(Math.sign(restored.speed),fakie?-1:1);
 }
});
test('a shoulder toggles fakie once during a grind without reversing rail travel',()=>{
 const {p,travel}=catchRail(),entrySpeed=p.grind.speed;p.step(1/120,{grind:true,fakie:true});assert.equal(p.grind.facing,-1);assert(p.speed<0);assert(Math.abs(p.velocity.dot(travel)-(entrySpeed-3/120))<1e-8);const heading=p.heading;
 p.step(1/120,{grind:true,fakie:true});assert.equal(p.heading,heading);assert.equal(p.grind.facing,-1);
 p.step(1/120,{grind:true,fakie:false});p.step(1/120,{grind:true,fakie:true});assert.equal(p.grind.facing,1);assert(p.speed>0);assert(Math.abs(p.velocity.dot(travel)-(entrySpeed-4*3/120))<1e-8);
});
test('linked rail seams preserve fakie stance and the new segment support plane',()=>{
 const a={a:new Vector3(0,2,0),b:new Vector3(0,2,1),chain:1},b={a:a.b.clone(),b:new Vector3(0,3,3),chain:1},p=new SkaterPhysics(new World([]),[a,b]);
 p.position.set(0,2.1,.95);p.velocity.set(0,0,20);p.heading=Math.PI;p.tryGrind();p.step(1/120,{grind:true});
 assert.equal(p.grind.rail,b);assert.equal(p.grind.facing,-1);assert(p.speed<0);assert(p.normal.dot(up)>.8);assert(Math.abs(p.normal.dot(p.velocity))<1e-7);
});
test('a late coping release uses the active ramp Up vector, while a rail jump uses its rebuilt support',()=>{
 const p=new SkaterPhysics(new World([]));p.velocity.set(0,4,-20);p.normal.copy(up);p.vertGuide={normal:new Vector3(0,0,1)};p.takeoffGrace=.1;p.jumpLock=0;
 p.jump(1);assert.equal(p.velocity.y,rampAirLaunchVelocity(4+retailJumpVelocity(11,0),p.stats.vertGravity));assert(p.vertGuide,'a late boost must retain its ramp attachment');
 const {p:rail}=catchRail(true);const previous=rail.velocity.y;rail.jump(1);assert.equal(rail.grind,null);assert.equal(rail.vertGuide,null);assert.equal(rail.velocity.y,previous+retailJumpVelocity(11,.8));
});

import {ControlProfile} from '../dist/control-profiles.js';
import {headOnCoping} from '../dist/lip-tricks.js';
test('a pending lip trick cannot block an angled grind, while a head-on entry waits for a valid stall',()=>{
 const rail={a:new Vector3(-10,2,0),b:new Vector3(10,2,0),chain:1};
 for(const absolute of [false,true])for(const along of [0,12,-12]){
  const p=new SkaterPhysics(new World([]),[rail]);p.position.set(0,2.2,0);p.velocity.set(along,2,2);p.normal.set(0,1,0);p.tryGrind({absolute,lipOnly:true});
  if(along){assert(p.grind,'diagonal approach remains a grind');assert.equal(p.grind.entry.lipHeadOn,false);}else assert.equal(p.grind,null,'flat head-on entry is not yet an eligible stall');
 }
 assert(headOnCoping(new Vector3(0,12,1),rail),'vertical speed counts as across-coping travel');assert(!headOnCoping(new Vector3(12,2,1),rail));
});
test('the ollie jump lock does not suppress an airborne grind catch',()=>{
 const rail={a:new Vector3(0,2,0),b:new Vector3(0,2,4),chain:1},p=new SkaterPhysics(new World([]),[rail]);p.position.set(0,2.7,1);p.grounded=false;p.airtime=.2;p.jumpLock=.3;p.velocity.set(0,0,12);p.step(1/120,{grind:true});assert(p.grind);assert(p.events.includes('grind'));assert(p.jumpLock>0);
});
test('720 held aim does not unwind old complete turns after rolling or jumping off a rail',()=>{
 for(const hz of [30,60,120])for(const winding of [-4*Math.PI,4*Math.PI])for(const exit of ['roll','jump']){
  const rail={a:new Vector3(0,2,0),b:new Vector3(0,2,4),chain:1},p=new SkaterPhysics(new World([]),[rail]),controls=new ControlProfile('720'),pad={axes:[0,-1,0,0],buttons:[]};p.respawn(new Vector3(0,2.1,.5),winding);p.velocity.set(0,0,20);p.speed=20;p.jumpLock=0;controls.read({pad,heading:p.heading});p.tryGrind({absolute:true});assert(p.grind);const heading=p.heading;
  const input=()=>controls.read({pad,heading:p.heading,grounded:p.grounded,attached:!!(p.grounded||p.grind||p.lip||p.wallride)});
  for(let tick=0;p.grind&&tick<hz;tick++)p.step(1/hz,{...input(),grind:true,jump:exit==='jump'&&tick===0});assert(!p.grind,'leave rail via '+exit);
  for(let tick=0;tick<hz/2;tick++){p.step(1/hz,input());assert(Math.abs(p.heading-heading)<.01,'held aim must not queue an old full turn: '+[hz,winding,exit]);assert(p.velocity.z>0,'air rotation must not reverse travel');}
 }
});
