import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
import {rampAirLaunchVelocity,MAX_RAMP_AIR_RISE,AIR_GRAVITY,retailJumpVelocity,jumpChargeFrames} from '../dist/skating-constants.js';
import {OllieInput} from '../dist/ollie-input.js';import {skatingSnapshot,restoreSkatingSnapshot} from '../dist/skating-replay.js';
test('ramp launch reduces upward energy, preserves low wide airs and bounds rise across gravity contexts',()=>{
 for(const gravity of [20,28,35,40])for(const special of [false,true]){let last=-Infinity;for(let v=-5;v<=100;v+=.25){const out=rampAirLaunchVelocity(v,gravity,special);assert(out>=last);assert(out<=v+1e-10);if(v<=4)assert.equal(out,v);if(out>0)assert(out*out/(2*gravity)<=MAX_RAMP_AIR_RISE*(special?1.2:1)+1e-10);last=out;}}
});
test('real Marseille charged and uncharged airs stay low and return to the bowl in both control profiles',()=>{
 const world=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision);
 for(const absolute of [false,true])for(const charged of [false,true])for(const character of ['hawk','rowley']){
  const p=new SkaterPhysics(world),o=new OllieInput();p.setCharacter(character);p.respawn(new Vector3(-49.12083333333334,1,50),0);p.speed=30;let entered=false,landed=false,entry=0,peak=0;
  for(let i=0;i<1000;i++){const input=charged?o.update({crouch:p.position.z<60.8},1/120,p.grounded,p.jumpChargeSeconds):{};p.step(1/120,{...input,absolute,aimHeading:absolute?0:undefined});if(p.vertGuide&&!entered){entered=true;entry=p.position.y;}if(entered){peak=Math.max(peak,p.position.y);if(p.grounded){landed=true;break;}assert(p.vertGuide,'keep the return in the transition');}}
  assert(entered&&landed,JSON.stringify({absolute,charged,character}));assert(peak-entry>1&&peak-entry<=MAX_RAMP_AIR_RISE+.05);assert(!p.events.includes('bail'));assert(p.position.z<62.1);
 }
});
test('coping pops stay height bounded without damping horizontal speed or changing flat ollies; replay retains the once-per-air flag',()=>{
 const p=new SkaterPhysics(new World([]));p.jumpLock=0;p.grind={rail:{a:new Vector3(),b:new Vector3(10,0,0)}};p.velocity.set(20,8,0);const native=8+retailJumpVelocity(jumpChargeFrames(false,p.stats),1,{stats:p.stats});p.jump();assert(p.velocity.y<=native);assert.equal(p.velocity.y,native,'ordinary grind ollies retain their original launch');assert.equal(p.velocity.x,20);p.limitRampAir(AIR_GRAVITY);assert(p.rampAirTuned);const before=p.velocity.y;p.limitRampAir(AIR_GRAVITY);assert.equal(p.velocity.y,before,'guide recapture cannot multiply the launch reduction');const snapshot=skatingSnapshot(p);p.rampAirTuned=false;restoreSkatingSnapshot(p,snapshot);assert(p.rampAirTuned);
 const flat=new SkaterPhysics(new World([]));flat.grounded=true;flat.jumpLock=0;flat.jump();assert.equal(flat.velocity.y,retailJumpVelocity(jumpChargeFrames(false,flat.stats),1,{stats:flat.stats}));assert(!flat.rampAirTuned);
});
