import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {TrickInput} from '../dist/trick-input.js';
import {OllieInput} from '../dist/ollie-input.js';
import {SkaterPhysics,World} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
import {samplePose} from '../dist/skater-pose.js';
import {selectSkaterAnimation,GrabAnimation} from '../dist/skater-animation.js';
import {grabTrickName} from '../dist/skater-animation.js';
test('forward and back directions survive the trick buffer and choose recovered grab clips',()=>{
 for(const [direction,name] of [['push','Nosegrab'],['brake','Tailgrab']]){
  const t=new TrickInput();t.update({grab:true,[direction]:true},1/120,false);
  const buffered=t.update({},1/120,true);assert.equal(grabTrickName(buffered),name);
 }
});
test('forward grab from the first airborne frame preserves normal and fakie Marseille ollies and vert airs',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const fakie of [false,true])for(const ollie of [false,true]){
  const flights=[];
  for(const useTrick of [false,true]){
   const p=new SkaterPhysics(world),t=new TrickInput();// Start a natural vert approach inside the bowl: the source coping rule
   // correctly makes the outside deck drop airborne before reaching the ramp.
   p.respawn(new Vector3(-49.12083333333334,ollie?3.3975:1,ollie?64.05:50),fakie?0:Math.PI);p.speed=fakie?-30:30;p.jumpLock=0;
   const path=[];let launched=false,entered=false,grab=null,unguidedInput=false;
   for(let i=0;i<600;i++){
    const inAir=!p.grounded,input={jump:ollie&&i===0,push:useTrick&&inAir,grab:useTrick&&inAir&&!launched};
    if(input.push&&!p.vertGuide)unguidedInput=true;
    p.step(1/120,input);launched||=inAir;entered||=!!p.vertGuide;
    const action=t.update(input,1/120,!p.grounded);if(action)grab=grabTrickName(action);
    path.push(p.position.toArray());if(launched&&p.grounded)break;
   }
   if(!ollie)assert(entered);assert(p.grounded);assert(!p.events.includes('bail'));
   if(useTrick){if(ollie)assert(unguidedInput);assert.equal(grab,'Nosegrab');}
   flights.push(path);
  }
  assert.deepEqual(flights[0],flights[1],'forward trick input cannot change the flight or cancel its return');
 }
});
test('standing start can build speed, release a charged ollie, kickflip above Marseille ramp and return',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),p=new SkaterPhysics(new World(data.collision)),t=new TrickInput(),jump=new OllieInput();
 p.respawn(new Vector3(-49.12083333333334,1,50),0);assert.equal(p.speed,0);
 let guided=false,triggered=false,trickTime=0,landed=false,release=false;
 for(let i=0;i<720;i++){
  const input=jump.update({push:p.position.z<58,crouch:p.position.z<60.8,flip:!!p.vertGuide&&!triggered},1/120,p.grounded);
  if(!input.push)release=true;p.step(1/120,input);guided||=!!p.vertGuide;
  if(t.update(input,1/120,!p.grounded)){triggered=true;trickTime=0;}
  if(triggered)trickTime+=1/120;
  if(triggered&&p.grounded){landed=true;break;}
 }
 assert(release);assert(guided,'air guide must be reached with ordinary acceleration from rest');assert(triggered);assert(landed);
 assert(trickTime>.6,'the recovered kickflip must have time to finish');assert(!p.events.includes('bail'));
});
test('original Marseille guided vert air supports a recovered flip or grab through a clean return',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const [action,name] of [['flip','kickflip'],['grab','indy']]){
  const p=new SkaterPhysics(new World(data.collision)),t=new TrickInput(),clip=clips.find(c=>c.name===name);
  p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;
  const grab=new GrabAnimation();let guided=false,triggered=0,phase=0,started=false,finished=false,landed=false;
  for(let i=0;i<600;i++){
   const input={[action]:!!p.vertGuide&&!started};p.step(1/120,input);guided||=!!p.vertGuide;
   if(t.update(input,1/120,!p.grounded)){triggered++;started=true;phase=0;if(action==='grab')grab.start(clip);}
   if(started&&!finished){
    const selected=selectSkaterAnimation({clock:i/120,grounded:p.grounded,trick:clip,trickTime:phase});
    if(!p.grounded){assert.equal(selected.name,name);assert(!selected.loop);for(const matrix of samplePose(clip,phase,false))assert(matrix.every(Number.isFinite));}
    if(action==='grab'){grab.update(1/120,input.grab);phase=grab.time;finished=!grab.active;}
    else{phase+=1/120;finished=phase>=clip.frameCount/clip.fps;}
   }
   if(started&&p.grounded){landed=true;break;}
  }
  assert(guided);assert.equal(triggered,1);assert(finished,`${name} must finish before ramp re-entry`);assert(landed);assert(!p.events.includes('bail'));
 }
});
test('a tap before takeoff fires once in the air with the original directional choice',()=>{
 const t=new TrickInput();assert.equal(t.update({flip:true,turn:-1},1/120,false),null);
 for(let i=0;i<6;i++)assert.equal(t.update({},1/120,false),null);
 assert.equal(t.update({},1/120,true).turn,-1);assert.equal(t.update({flip:true},1/120,true).action,'flip');
 assert.equal(t.update({flip:true},1/120,true),null,'holding does not repeat tricks');
});
test('old grounded taps expire and reset cancels queued tricks',()=>{
 const t=new TrickInput();t.update({grab:true},1/120,false);assert.equal(t.update({},.2,true),null);
 t.update({flip:true},1/120,false);t.reset();assert.equal(t.update({},1/120,true),null);
});
test('Marseille ramp tap triggers one kickflip with enough air to finish and land',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),p=new SkaterPhysics(new World(data.collision)),t=new TrickInput();
 p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;
 let tricks=0,trickTime=-1,landTime=-1;
 for(let i=0;i<360;i++){
  const input={push:false,flip:i>=94&&i<98};p.step(1/120,input);
  if(t.update(input,1/120,!p.grounded)){tricks++;trickTime=i/120;}
  if(tricks&&p.grounded){landTime=i/120;break;}
 }
 assert.equal(tricks,1);assert(landTime-trickTime>.6);assert(!p.events.includes('bail'));
});
