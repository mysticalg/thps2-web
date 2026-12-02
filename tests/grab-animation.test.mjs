import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {GrabAnimation,airTrickReady} from '../dist/skater-animation.js';
import {TrickInput} from '../dist/trick-input.js';import {samplePose} from '../dist/skater-pose.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {OllieInput} from '../dist/ollie-input.js';import {Vector3} from '../dist/vendor/three.module.js';
const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips.filter(c=>c.grab),dt=1/120;
test('all four grab clips retain the held pose beyond the original clip duration',()=>{
 assert.equal(clips.length,4);
 for(const clip of clips){
  const g=new GrabAnimation();g.start(clip);let heldSeconds=0;
  for(let i=0;i<600;i++){
   heldSeconds+=g.update(dt,true);assert(g.active);assert(!g.canLand);
   if(g.phase==='hold')assert(g.frame>=clip.grab.holdTo-1e-8&&g.frame<=clip.frameCount-1+1e-8);
  }
  assert.equal(g.phase,'hold');assert(Math.abs(heldSeconds-(5-(clip.frameCount-1)/clip.fps))<1e-7);
  for(const matrix of samplePose(clip,g.time,false))assert(matrix.every(Number.isFinite));
 }
});
test('a short tap reaches its script entry gate then reverses to frame zero',()=>{
 for(const clip of clips){
  const g=new GrabAnimation();g.start(clip);let high=0,elapsed=0,bonus=0,returned=false;
  while(g.active&&elapsed<3){bonus+=g.update(dt,false);elapsed+=dt;high=Math.max(high,g.frame);returned||=g.phase==='return';}
  assert(returned);assert(!g.active);assert(g.canLand);assert.equal(bonus,0);assert(Math.abs(high-clip.grab.gate)<1e-7);
  const expected=clip.grab.gate/clip.fps*(1+1/clip.grab.releaseRate);assert(Math.abs(elapsed-expected)<2*dt);
  assert.equal(g.frame,0);g.update(1,true);assert(!g.active,'a later hold cannot resurrect a completed grab');
 }
});
test('release stays latched across the entry gate and cannot be cancelled by reholding',()=>{
 const g=new GrabAnimation();g.start(clips.find(c=>c.name==='indy'));
 g.update(.1,false);g.update(.4,true);assert.equal(g.phase,'return','ActionButtonHeld remembers the earlier release');
 assert(g.canLand);const frame=g.frame;
 g.update(.05,true);assert.equal(g.phase,'return');assert(g.frame<frame);
});
test('release during entry returns from the current pose without jumping to the clip end',()=>{
 const clip=clips.find(c=>c.name==='indy'),g=new GrabAnimation();g.start(clip);g.update(.5,true);const frame=g.frame;
 g.update(.05,false);assert.equal(g.phase,'return');assert(g.canLand);assert(Math.abs(g.frame-(frame-clip.fps*clip.grab.releaseRate*.05))<1e-8);
});
test('grab playback and earned hold time agree at 30, 60 and 120 physics updates per second',()=>{
 for(const clip of clips){
  const results=[];
  for(const fps of [30,60,120]){
   const g=new GrabAnimation();g.start(clip);let bonus=0;
   for(let i=0;i<2*fps;i++)bonus+=g.update(1/fps,true);for(let i=0;i<.6*fps;i++)bonus+=g.update(1/fps,false);
   results.push({frame:g.frame,phase:g.phase,bonus});
  }
  for(const result of results){assert.equal(result.phase,results[0].phase);assert(Math.abs(result.frame-results[0].frame)<1e-7);assert(Math.abs(result.bonus-results[0].bonus)<1e-7);}
 }
});
test('a buffered flip waits while holding and can interrupt the return once doing-trick clears',()=>{
 const g=new GrabAnimation(),input=new TrickInput();g.start(clips.find(c=>c.name==='indy'));g.update(.8,true);
 assert.equal(input.update({flip:true},dt,true,airTrickReady(0,0,g)),null);let triggers=0;
 for(let i=0;i<18;i++){
  g.update(dt,false);const action=input.update({},dt,true,airTrickReady(0,0,g));
  if(action){assert(g.active);assert.equal(g.phase,'return');assert.equal(action.action,'flip');g.reset();triggers++;}
 }
 assert.equal(triggers,1);assert(!airTrickReady(0,.4,g),'an unfinished flip must not be hidden by starting a grab');
});
test('a grab released and repressed in the takeoff buffer retains its original release event',()=>{
 const g=new GrabAnimation(),input=new TrickInput(),clip=clips.find(c=>c.name==='indy');
 input.update({grab:true},dt,false);input.update({},dt,false);
 const action=input.update({grab:true},dt,true);assert(action.released);g.start(clip,action.released);g.update(.5,true);
 assert.equal(g.phase,'return');assert(g.canLand);assert(!g.holdTime);
});
test('landing reset clears grab playback without making a held button trigger another air trick',()=>{
 const g=new GrabAnimation(),input=new TrickInput(),clip=clips[0];assert.equal(input.update({grab:true},dt,true).action,'grab');g.start(clip);g.update(1,true);g.reset();
 assert(g.canLand);assert(!g.active);assert.equal(g.frame,0);assert.equal(g.holdTime,0);assert.equal(g.update(1,true),0);
 input.update({grab:true},dt,false);assert.equal(input.update({grab:true},dt,true),null);
 input.update({},dt,true);assert.equal(input.update({grab:true},dt,true).action,'grab');
});
test('a released grab can land the original Marseille air while a grab held through contact is unsafe',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const release of [false,true])for(const fakie of [false,true]){
  const p=new SkaterPhysics(world),jump=new OllieInput(),g=new GrabAnimation();p.respawn(new Vector3(-49.12083333333334,3.3975,77.05),Math.PI);let started=false,safe=null,heldPose=false;
  for(let i=0;i<720;i++){
   if(fakie&&p.position.z<=67.05&&p.speed>0){p.heading=0;p.speed=-p.speed;}
   p.step(dt,jump.update({push:p.position.z>67.05,crouch:p.position.z>63.05},dt,p.grounded));
   if(!started&&p.vertGuide&&p.airtime>.1){g.start(clips.find(c=>c.name==='indy'));started=true;}
   if(started&&p.grounded){safe=g.canLand;g.reset();break;}
   if(started){g.update(dt,!release||p.airtime<.9);heldPose||=g.phase==='hold';}
  }
  assert(started);assert(heldPose);assert(p.grounded);assert.equal(safe,release);assert(!g.active);
 }
});
