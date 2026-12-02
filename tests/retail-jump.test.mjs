import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AIR_GRAVITY,GROUND_GRAVITY,JUMP_CHARGE_FRAMES,JUMP_CHARGE_SECONDS,retailJumpVelocity} from '../dist/skating-constants.js';
import {SkaterPhysics,World} from '../dist/physics.js';
const e=JSON.parse(fs.readFileSync(new URL('./retail-jump-evidence.json',import.meta.url)));
test('Tony baseline charge and launch magnitudes match executed retail arithmetic',()=>{
 assert.equal(JUMP_CHARGE_FRAMES,Math.max(...e.charge));assert.equal(JUMP_CHARGE_SECONDS,11/30);
 for(const row of e.jumps)assert.equal(retailJumpVelocity(row.chargeFrames,row.upY/4096),-row.verticalVelocity/4096*30/80);
 assert.equal(GROUND_GRAVITY,e.groundGravity/4096*900/80);
 assert.equal(AIR_GRAVITY,e.airGravity.find(r=>r.multiplier===100).vector[1]/4096*900/80);
});
test('a coping release adds its source impulse to falling as well as rising momentum in normal and fakie',()=>{
 for(const speed of [-20,20])for(const vy of [-3,3]){
  const p=new SkaterPhysics(new World([]));p.speed=speed;p.velocity.set(0,vy,speed);p.normal.set(0,1,0);p.takeoffGrace=.1;p.jumpLock=0;
  p.jump(1);assert.equal(p.velocity.y,vy+retailJumpVelocity(11));assert.equal(p.velocity.z,speed);assert(!p.grounded);
 }
});
