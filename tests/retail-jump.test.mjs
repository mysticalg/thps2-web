import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AIR_GRAVITY,GROUND_GRAVITY,JUMP_CHARGE_FRAMES,JUMP_CHARGE_SECONDS,jumpChargeFrames,TONY_SPECIAL_STATS,retailJumpVelocity} from '../dist/skating-constants.js';
import {SkaterPhysics,World} from '../dist/physics.js';
const e=JSON.parse(fs.readFileSync(new URL('./retail-jump-evidence.json',import.meta.url)));
test('Tony baseline charge and launch magnitudes match executed retail arithmetic',()=>{
 assert.equal(JUMP_CHARGE_FRAMES,Math.max(...e.charge));assert.equal(JUMP_CHARGE_SECONDS,11/30);
 for(const row of e.jumps)assert.equal(retailJumpVelocity(row.chargeFrames,row.upY/4096),-row.verticalVelocity/4096*30/80);
 assert.equal(GROUND_GRAVITY,e.groundGravity/4096*900/80);
 assert.equal(AIR_GRAVITY,e.airGravity.find(r=>r.multiplier===100).vector[1]/4096*900/80);
});

test('Special charge, jump stats and speed/height ramp bonuses match executed retail branches',()=>{
 assert.equal(TONY_SPECIAL_STATS.air,e.specialStats[0]);assert.equal(TONY_SPECIAL_STATS.ollie,e.specialStats[2]);
 assert.equal(jumpChargeFrames(true),Math.max(...e.specialCharge));
 for(const row of e.specialJumps)assert.equal(retailJumpVelocity(row.chargeFrames,row.upY/4096,{special:true}),-row.verticalVelocity/4096*30/80);
 for(const row of e.rampModifiers){
  const velocity=retailJumpVelocity(jumpChargeFrames(row.special),row.upY/4096,{special:row.special,speed:row.jumpSpeed/4096*30/80,rampHeight:row.height/80});
  assert.equal(velocity,-row.verticalVelocity/4096*30/80,JSON.stringify(row));
 }
});

test('jump height references follow the executed upright and ground-state update sequence',()=>{
 const p=new SkaterPhysics(new World([]));
 for(const row of e.heightReferences){
  p.normal.set(0,-row.upY/4096,0);p.grounded=row.state===0;p.position.y=-row.y/4096/80;
  p.updateJumpHeightReferences();
  assert.equal(p.jumpUprightY,-row.uprightY/4096/80);assert.equal(p.jumpGroundY,-row.groundY/4096/80);
 }
});
test('a coping release adds its source impulse to falling as well as rising momentum in normal and fakie',()=>{
 for(const speed of [-20,20])for(const vy of [-3,3]){
  const p=new SkaterPhysics(new World([]));p.speed=speed;p.velocity.set(0,vy,speed);p.normal.set(0,1,0);p.takeoffGrace=.1;p.jumpLock=0;
  p.jump(1);assert.equal(p.velocity.y,vy+retailJumpVelocity(11));assert.equal(p.velocity.z,speed);assert(!p.grounded);
 }
});
