import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailAirGravity,AIR_GRAVITY} from '../dist/skating-constants.js';import {CharacterStats} from '../dist/character-stats.js';import {CHARACTER_STAT_DATA as data} from '../dist/character-stat-data.js';
import {AirTrickScript} from '../dist/trick-script.js';import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {OllieInput} from '../dist/ollie-input.js';
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url))),e=read('retail-hangtime-lip-evidence.json'),bank=read('../dist/assets/trick-table.json'),clips=read('../dist/assets/animations.json').clips;
test('all1248 native gravity constructions preserve the state2-only Hangtime gate, multiplier and integer rounding',()=>{
 assert.equal(e.retailExeSha256,data.retailExeSha256);let count=0;for(const row of e.cases){
  const stats=new CharacterStats(row.character).get(row.special,data.skaters[row.character].naturalMirrored!==row.switched);assert.equal(stats.hangTime,row.hangtime);assert.equal(stats.lipBalance,row.lipBalance);
  for(const g of row.gravity){assert.deepEqual([0,retailAirGravity(g.multiplier,g.state,stats.hangTime),0],g.vector);if(g.state===2&&g.multiplier===100)assert(Math.abs(stats.vertGravity-g.vector[1]/4096*30*30/80)<1e-12);count++;}
 }
 assert.equal(count,1248);
});
test('lip holding uses actual character GetStat through520 native counter/bail boundaries',()=>{
 let count=0;for(const row of e.cases)for(const h of row.holds){
  const vm=new AirTrickScript(bank,clips);vm.context={lipBalance:row.lipBalance};vm.lipLimit=h.limit;vm.tweakTicks=h.ticks;vm.lipBail=19;vm.hold(123);
  assert.equal(vm.tweakTicks,h.afterTicks);assert.deepEqual(vm.drain(),h.events.map(event=>event.type==='hold'?{type:'hold',points:event.value}:{type:'bail',number:event.value}));assert.equal(h.velocityY,h.events[0].type==='bail'?0:1234);count++;
 }
 assert.equal(count,520);
});
test('actual guided physics applies cached native gravity and ordinary flight retains its original gravity across every character context',()=>{
 for(const row of e.cases)for(const guided of [false,true]){
  const world=new World([]),p=new SkaterPhysics(world);p.setCharacter(row.character);p.stanceMirrored=data.skaters[row.character].naturalMirrored!==row.switched;if(row.special)p.special.land(3000);
  p.position.set(0,100,0);p.velocity.set(0,20,0);p.grounded=false;
  if(guided){p.vertGuide={normal:new Vector3(0,0,1),point:new Vector3(0,100,0),heading:0,face:{}};world.airGuideSupport=()=>({normal:p.vertGuide.normal,point:p.vertGuide.point,face:p.vertGuide.face});}
  p.step(1/120,{});const gravity=guided?row.gravity.find(g=>g.state===2&&g.multiplier===100).vector[1]/4096*30*30/80:AIR_GRAVITY;
  assert(Math.abs(p.velocity.y-(20-gravity/120))<1e-12);assert.equal(!!p.vertGuide,guided);
 }
});
test('all52 character/Special/stance approaches retain the real Marseille guide and land back inside the north bowl',()=>{
 const world=new World(read('../dist/assets/marseille.json').collision);
 for(const row of e.cases){
  const p=new SkaterPhysics(world),input=new OllieInput(),dt=1/120;p.setCharacter(row.character);p.respawn(new Vector3(-49.12083333333334,1,50),0);p.stanceMirrored=data.skaters[row.character].naturalMirrored!==row.switched;if(row.special)p.special.land(3000);
  let entered=false,landed=false,lost=false,apex=-Infinity;
  for(let i=0;i<1000;i++){
   p.step(dt,input.update({push:p.position.z<58,crouch:p.position.z<60.8},dt,p.grounded,p.jumpChargeSeconds));
   if(p.vertGuide)entered=true;if(entered&&!p.grounded){apex=Math.max(apex,p.position.y);lost||=!p.vertGuide;}
   if(entered&&p.grounded){landed=true;break;}
  }
  assert(entered&&landed&&!lost,JSON.stringify({character:row.character,special:row.special,switched:row.switched,entered,landed,lost,apex,p:p.position.toArray()}));assert(p.position.z<62.1);assert(Number.isFinite(apex));
 }
});
