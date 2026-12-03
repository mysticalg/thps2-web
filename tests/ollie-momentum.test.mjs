import test from 'node:test';import assert from 'node:assert/strict';
import {SkaterPhysics,World} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
import {MAX_SKATE_SPEED,OLLIE_SPEED_GAIN,retailJumpVelocity,jumpChargeFrames} from '../dist/skating-constants.js';
const face=(a,b,c)=>({a:a.map(n=>n*80),b:b.map(n=>n*80),c:c.map(n=>n*80),surface:0}),flat=[face([-2000,0,-2000],[2000,0,2000],[2000,0,-2000]),face([-2000,0,-2000],[-2000,0,2000],[2000,0,2000])];
test('a committed rolling ollie adds a small bounded gain in its actual travel direction, including fakie',()=>{
 for(const sign of [-1,1])for(const charge of [0,.5,1]){const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.jumpLock=0;p.speed=sign*8;p.velocity.set(0,0,sign*8);p.jump(charge);assert(Math.abs(p.velocity.z-sign*(8+OLLIE_SPEED_GAIN*(.5+.5*charge)))<1e-8);assert.equal(p.velocity.x,0);assert.equal(p.velocity.y,retailJumpVelocity(jumpChargeFrames(false,p.stats)*charge,1,{stats:p.stats}));}
});
test('repeated clean ollies gain speed without kicks; holding jump in one flight cannot stack boosts',()=>{
 for(const absolute of [false,true])for(const hz of [30,60,120]){const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.speed=8;p.velocity.set(0,0,8);p.jumpLock=0;let previous=8;
  for(let hop=0;hop<8;hop++){p.step(1/hz,{absolute,jump:true,jumpStrength:1});assert(!p.grounded);const airborne=Math.hypot(p.velocity.x,p.velocity.z);assert(airborne>previous+.5,'each committed ollie adds momentum');let landed=false;for(let tick=0;tick<hz*3;tick++){p.step(1/hz,{absolute,jump:true});if(p.grounded){landed=true;break;}assert(Math.hypot(p.velocity.x,p.velocity.z)<=airborne+1e-7,'held button adds no airborne boosts');}assert(landed);for(let tick=0;tick<Math.ceil(hz*.25);tick++)p.step(1/hz,{absolute});assert(p.speed>previous,'hopping retains a net gain');previous=p.speed;}
  assert(p.speed>12&&p.speed<=MAX_SKATE_SPEED);
 }
});
test('descending reaches the landing speed ceiling while brakes, uphill work and the cap remain effective',()=>{
 const slope=[face([-2000,-1000,-2000],[2000,1000,2000],[2000,-1000,-2000]),face([-2000,-1000,-2000],[-2000,1000,2000],[2000,1000,2000])];
 for(const absolute of [false,true])for(const hz of [30,60,120]){const p=new SkaterPhysics(new World(slope));p.respawn(new Vector3(),Math.PI);p.normal.copy(p.world.faces[0].normal);if(p.normal.y<0)p.normal.negate();p.velocity.set(0,-.5,-1).normalize().multiplyScalar(8);p.speed=8;for(let tick=0;tick<hz*4;tick++)p.step(1/hz,{absolute});assert(p.grounded);assert(p.speed>MAX_SKATE_SPEED-.01);assert(p.speed<=MAX_SKATE_SPEED);}
 const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.jumpLock=0;p.speed=MAX_SKATE_SPEED-.1;p.velocity.set(0,0,p.speed);p.jump();assert(Math.abs(p.velocity.z-MAX_SKATE_SPEED)<1e-8);
});
