import test from 'node:test';import assert from 'node:assert/strict';
import {KickController,kickSpeedLimit} from '../dist/retail-kick.js';
import {SkaterPhysics,World} from '../dist/physics.js';
import {Vector3} from '../dist/vendor/three.module.js';
import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
import {selectSkaterAnimation} from '../dist/skater-animation.js';
const input={state:0,push:true,speed:0,front:[0,0,-4096]};
test('push pose, impulse and footstep share the recovered frame gate and1.25 playback rate',()=>{
 const kick=new KickController();kick.step(0,input);assert.deepEqual(kick.playback,{name:'push',time:0,rate:1.25});
 let sounds=0,pulses=0,recovery=false;
 for(let i=0;i<120;i++){
  const result=kick.step(1/120,input),pose=kick.playback;sounds+=result.footsteps;recovery||=pose?.name==='push-recover';
  if(result.acceleration>20){pulses++;assert(pose?.name==='push-recover');assert(kick.frame>=11&&kick.frame<17);}
 }
 assert(recovery);assert.equal(sounds,1);assert(pulses>=12&&pulses<=20);
});
test('a released push completes its weaker impulse and playback instead of resetting the foot immediately',()=>{
 const held=new KickController(),released=new KickController();let heldImpulse=0,releasedImpulse=0,sounds=0;
 for(let i=0;i<120;i++){
  const a=held.step(1/120,input),b=released.step(1/120,{...input,push:i<40});
  if(i>=40){heldImpulse+=a.acceleration/120;releasedImpulse+=b.acceleration/120;sounds+=b.footsteps;}
 }
 assert(releasedImpulse>0&&releasedImpulse<heldImpulse);assert.equal(sounds,0);
 released.step(.2,{...input,push:false});assert.equal(released.playback,null);
});
test('the source kick clock and total impulse are independent of render frequency',()=>{
 const outcomes=[];
 for(const hz of [30,60,120]){
  const k=new KickController();let impulse=0,sounds=0;
  for(let i=0;i<hz*3;i++){const out=k.step(1/hz,input);impulse+=out.acceleration/hz;sounds+=out.footsteps;}
  outcomes.push({impulse,sounds,clip:k.clip,frame:k.frame});
 }
 for(const out of outcomes){assert(Math.abs(out.impulse-outcomes[0].impulse)<1e-8);assert.equal(out.sounds,outcomes[0].sounds);assert.equal(out.clip,outcomes[0].clip);assert.equal(out.frame,outcomes[0].frame);}
});
test('kick interruption cannot carry a force or stale sound into an air, manual or bail',()=>{
 for(const interruption of [{state:1},{manual:true},{bailing:true},{braking:true},{backwards:true}]){
  const k=new KickController();for(let i=0;i<70;i++)k.step(1/120,input);
  assert.deepEqual(k.step(1/120,{...input,...interruption}),{acceleration:0,footsteps:0});assert.equal(k.playback,null);
  k.step(0,input);assert.equal(k.playback.time,0);
 }
});
test('holding push while native frame reversal is inhibited cannot animate, accelerate or play footsteps',()=>{
 for(const speed of [-.001,-.2,-2,-15]){
  const a=new SkaterPhysics(new World(flat)),b=new SkaterPhysics(new World(flat));a.respawn(new Vector3(),0);b.respawn(new Vector3(),0);a.speed=b.speed=speed;
  // Interrupt an already active impulse, as on a ramp changing travel direction.
  a.kick.step(.58,input);
  for(let i=0;i<240;i++){a.events.length=0;a.step(1/120,{push:true,flipAfter:true});b.step(1/120,{flipAfter:true});assert(a.position.distanceTo(b.position)<1e-9);assert.equal(a.kick.playback,null);assert(!a.events.includes('push'));}
 }
});
const face=(a,b,c)=>({a:a.map(x=>x*80),b:b.map(x=>x*80),c:c.map(x=>x*80)});
const flat=[face([-100,0,-100],[100,0,-100],[100,0,100]),face([-100,0,-100],[100,0,100],[-100,0,100])];
test('source pushes change actual rolling speed, Special raises the kick cap, and snapshots retain the whole clock',()=>{
 const distances=[];
 for(const special of [false,true]){
  const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);if(special)p.special.land(3000);let sounds=0;
  for(let i=0;i<600;i++){
   const before=skatingSnapshot(p),controls={push:true};p.events.length=0;p.step(1/120,controls);sounds+=p.events.filter(x=>x==='push').length;
   if(i===70||i===120)assert(verifySkatingFrame(new SkaterPhysics(new World(flat)),{before,input:controls,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);
   const pose=selectSkaterAnimation({grounded:p.grounded,kick:p.kick.playback});assert.equal(pose.name,p.kick.playback?.name??'ride');
  }
  assert(sounds>=3);assert(p.speed>14&&p.speed<20);distances.push(p.position.z);
 }
 assert(distances[1]>distances[0],'Special must increase distance travelled across complete push cycles');assert(kickSpeedLimit(true)>kickSpeedLimit(false));
});
