import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {CHARACTER_STAT_DATA as data} from '../dist/character-stat-data.js';
import {CharacterStats,retailStat} from '../dist/character-stats.js';
import {jumpChargeFrames,retailJumpVelocity,rampAirLaunchVelocity,AIR_GRAVITY,OLLIE_SPEED_GAIN} from '../dist/skating-constants.js';
import {SkaterPhysics,World} from '../dist/physics.js';
import {skatingSnapshot,restoreSkatingSnapshot} from '../dist/skating-replay.js';
import {kickSpeedLimit,retailKick,KickController} from '../dist/retail-kick.js';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-character-stats-evidence.json',import.meta.url)));
test('all retail roster stats, charge limits and1040 launches match actual native executions in natural/switch and Special contexts',()=>{
 assert.equal(Object.keys(data.skaters).length,13);assert.equal(evidence.cases.length,52);assert.equal(data.retailExeSha256,evidence.retailExeSha256);
 assert.deepEqual(data,JSON.parse(fs.readFileSync(new URL('../dist/assets/character-stats.json',import.meta.url))));
 let launches=0;for(const row of evidence.cases){
  const profile=data.skaters[row.character],model=new CharacterStats(row.character),stats=model.get(row.special,profile.naturalMirrored!==row.switched);
  assert.deepEqual(stats.values,row.stats,JSON.stringify([row.character,row.special,row.switched]));
  const limit=jumpChargeFrames(row.special,stats);for(let i=0;i<row.charge.length;i++)assert.equal(Math.min(i+1,limit),row.charge[i]);
  for(const jump of row.jumps){assert.equal(retailJumpVelocity(jump.frames,jump.upY/4096,{stats}),-jump.verticalVelocity/4096*30/80);launches++;}
  const ramp=row.rampJump;assert.equal(retailJumpVelocity(limit,0,{stats,speed:ramp.speed/4096*30/80,rampHeight:ramp.height/80}),-ramp.verticalVelocity/4096*30/80);
 }
 assert.equal(launches,1040);
 for(const row of evidence.custom)for(let index=0;index<10;index++)assert.equal(retailStat(index,row.abilities,row),row.stats[index],JSON.stringify([row,index]));
});
test('all104 native kick-cap branches use the selected speed stat, with original push animation and sound callbacks retained',()=>{
 let cases=0;for(const row of evidence.cases){
  const profile=data.skaters[row.character],stats=new CharacterStats(row.character).get(row.special,profile.naturalMirrored!==row.switched);
  for(const cap of row.kickCaps){
   assert.equal(kickSpeedLimit(row.special,cap.base,stats.speed),cap.value);
   const result=retailKick({special:row.special,speedStat:stats.speed,fallDot:cap.base===170?-1229:0,lockout:cap.base===170?0:10});
   assert.equal(result.maxSpeed,cap.value);assert.equal(result.clip,1);assert.equal(result.rate,81920);cases++;
  }
  const kick=new KickController();kick.reset(stats.speed);assert.equal(kick.maxSpeed,kickSpeedLimit(false,170,stats.speed));
  assert.equal(kick.tick({special:row.special,speedStat:stats.speed,crouched:true},false),0);assert.equal(kick.maxSpeed,row.kickCaps.find(c=>c.base===220).value);
  assert.equal(retailKick({special:row.special,speedStat:stats.speed,clip:3,frame:11,lockout:10}).sounds[0].alias,0x22);
 }
 assert.equal(cases,104);
});
test('actual physics uses selected character charge/launch and the requested late-ramp height cap, retaining replay identity',()=>{
 for(const row of evidence.cases)for(const up of [4096,2499]){
  const p=new SkaterPhysics(new World([]));p.setCharacter(row.character);p.stanceMirrored=data.skaters[row.character].naturalMirrored!==row.switched;if(row.special)p.special.land(3000);
  const limit=Math.max(...row.charge),native=row.jumps.find(j=>j.frames===limit&&j.upY===up);
  assert.equal(p.jumpChargeSeconds,limit/30);p.grounded=true;p.jumpLock=0;p.normal.set(0,up/4096,Math.sqrt(1-(up/4096)**2));p.velocity.set(1,-2,3);p.jump();
  const momentumScale=(Math.sqrt(10)+OLLIE_SPEED_GAIN)/Math.sqrt(10);assert.equal(p.velocity.y,-2-native.verticalVelocity/4096*30/80);assert.equal(p.velocity.x,momentumScale);assert.equal(p.velocity.z,3*momentumScale);assert(!p.grounded);
  const restored=new SkaterPhysics(new World([]));restoreSkatingSnapshot(restored,skatingSnapshot(p));assert.equal(restored.characterStats.character,row.character);assert.deepEqual(restored.stats,p.stats);assert.equal(restored.jumpChargeSeconds,p.jumpChargeSeconds);
  p.respawn(p.position);assert.equal(p.characterStats.character,row.character,'respawn preserves selected profile');
 }
 for(const row of evidence.cases){
  const p=new SkaterPhysics(new World([]));p.setCharacter(row.character);p.stanceMirrored=data.skaters[row.character].naturalMirrored!==row.switched;if(row.special)p.special.land(3000);
  p.normal.set(0,0,1);p.vertGuide={normal:p.normal.clone()};p.takeoffGrace=.1;p.jumpLock=0;p.jumpGroundY=7.5;p.jumpUprightY=0;p.velocity.set(15,0,0);p.jump();assert.equal(p.velocity.y,rampAirLaunchVelocity(-row.rampJump.verticalVelocity/4096*30/80,p.stats.vertGravity,row.special));assert(p.vertGuide,'late release preserves current ramp attachment');
 }
});
test('selected skater free-flight stays consistent at30,60 and120Hz through each native full-charge flat trajectory',()=>{
 for(const row of evidence.cases.filter(c=>!c.switched)){
  const native=row.jumps.find(j=>j.upY===4096&&j.frames===Math.max(...row.charge)),velocity=-native.verticalVelocity/4096*30/80;
  const positions=[];for(const hz of [30,60,120]){
   const p=new SkaterPhysics(new World([]));p.setCharacter(row.character);p.stanceMirrored=data.skaters[row.character].naturalMirrored;if(row.special)p.special.land(3000);p.grounded=true;p.jumpLock=0;p.position.y=100;p.jump();
   assert.equal(p.velocity.y,velocity);for(let i=0;i<hz;i++)p.step(1/hz,{});positions.push(p.position.y);
  }
  const expected=100+velocity-AIR_GRAVITY*(1-1/30)/2;for(const y of positions)assert(Math.abs(y-expected)<1e-9);assert(Math.max(...positions)-Math.min(...positions)<1e-9);
 }
});
