import test from 'node:test';import assert from 'node:assert/strict';
import {selectSkaterAnimation as select} from '../dist/skater-animation.js';
import {RIDE_PLAYBACK_RATE} from '../dist/skater-animation.js';import {animationFrame} from '../dist/skater-pose.js';
import {bailPlayback,landingPlayback} from '../dist/skater-animation.js';import fs from 'node:fs';
test('recovered side and forward bails use their complete non-looping clip duration',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const [reason,name] of [['SIDEWAYS LANDING','bail-side'],['TRICK NOT LANDED','bail-forward'],['LOST BALANCE','bail']]){
  const playback=bailPlayback(clips,reason),clip=clips.find(c=>c.name===name);assert.equal(playback.name,name);assert.equal(playback.duration,clip.frames.length/clip.fps);
  const start=select({bail:playback.duration,bailClip:name,bailDuration:playback.duration});assert.deepEqual(start,{name,time:0,loop:false});
  const nearEnd=select({bail:1/120,bailClip:name,bailDuration:playback.duration});assert(nearEnd.time>(clip.frames.length-2)/clip.fps);assert(!nearEnd.loop);
 }
});
const base={clock:10,bail:0,trick:null,trickTime:0,grounded:true,grind:false,grindName:'50-50',grindTime:0,manual:false,manualClip:'manual',manualTime:0,crouching:false,holdTime:0,landing:0,ollie:0,grab:0,holdCrouch:false,push:false,speed:10};

test('the normal riding hip sway takes six seconds per cycle, with native action timing unchanged',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))),ride=clips.clips.find(c=>c.name==='ride');
 for(const clock of [0,1.5,3,4.5,6,7.5,12]){const pose=select({...base,clock});assert.equal(pose.name,'ride');assert.equal(pose.time,clock*RIDE_PLAYBACK_RATE);assert(Math.abs(animationFrame(ride,pose.time)-clock%6/6*ride.frameCount)<1e-8);}
 assert.equal(select({...base,kick:{name:'push',time:.2}}).time,.2);assert.equal(select({...base,grounded:false,clock:3}).time,3);assert.equal(select({...base,trick:{name:'kickflip'},nativeTrick:true,trickTime:.4}).time,.4);
});
test('normal and crouched landings reach their recovered final poses instead of being cut at 0.35 seconds',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const crouching of [false,true]){
  const p=landingPlayback(clips,crouching),clip=clips.find(c=>c.name===p.name);
  assert.equal(clip.index,crouching?25:5);assert.equal(p.start,crouching?3/30:0);
  const state={...base,crouching,landingClip:p.name,landingStart:p.start,landingDuration:p.duration};
  const beginning=select({...state,landing:p.duration});assert.equal(beginning.name,p.name);assert(Math.abs(beginning.time-p.start)<1e-8);assert(!beginning.loop);
  const end=select({...state,landing:1/120});assert.equal(end.name,p.name);assert(end.time*clip.fps>clip.frameCount-1);assert(!end.loop);
  assert(p.duration>.5);
  assert.equal(select({...state,landing:0}).name,crouching?'crouch':'ride');
 }
});
test('pushing can interrupt a normal landing while crouched landing keeps its separate recovery',()=>{
 assert.equal(select({...base,landing:1,landingDuration:1.2,push:true,kick:{name:'push',time:0}}).name,'push');
 assert.equal(select({...base,landing:1,landingDuration:1.2,push:true,speed:30}).name,'landing');
 assert.equal(select({...base,landing:.4,landingClip:'landing-crouched',push:true,crouching:true}).name,'landing-crouched');
 assert.equal(select({...base,grounded:false,crouching:true,holdCrouch:true}).name,'air-crouched','grounded crouch must not override an airborne pose');
});
test('manuals play their original entry clip before looping from frame zero',()=>{
 for(const [manualClip,duration] of [['manual',9/30],['nose-manual',11/30]]){
  assert.deepEqual(select({...base,manual:true,manualClip,manualTime:.1}),{name:manualClip+'-enter',time:.1,loop:false});
  assert.deepEqual(select({...base,manual:true,manualClip,manualTime:duration}),{name:manualClip,time:0,loop:true});
 }
});
test('50-50 enters once while linked rail traversal keeps its animation phase',()=>{
 assert.deepEqual(select({...base,grind:true,grindTime:.1}),{name:'fifty-fifty-enter',time:.1,loop:false});
 const a=select({...base,grind:true,grindTime:1});assert.equal(a.name,'fifty-fifty');assert.equal(a.time,(1-4/30)*.2);assert(a.loop);
});
test('scored grinds select the corresponding retail script pose instead of falling back to 50-50',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 const evidence=JSON.parse(fs.readFileSync(new URL('../dist/assets/grind-animation-evidence.json',import.meta.url))).scripts;
 for(const [grindName,name] of [['5-0','five-oh'],['Nosegrind','nosegrind'],['Tailslide','backside-tailslide'],['Boardslide','backside-boardslide'],['50-50','fifty-fifty']]){
  const selected=select({...base,grind:true,grindName,grindTime:2}),clip=clips.find(c=>c.name===selected.name),source=evidence.find(e=>e.name===name);
  assert.equal(selected.name,name);assert.equal(clip.index,source.poseIndex);assert(selected.loop);
  if(source.entryIndex!==undefined){
   const entry=select({...base,grind:true,grindName,grindTime:.1});
   assert.equal(clips.find(c=>c.name===entry.name).index,source.entryIndex);assert(!entry.loop);
  }
 }
});
test('an early grounded landing takes priority over the unfinished ollie',()=>{
 assert.equal(select({...base,ollie:.5,landing:.3}).name,'landing');
 assert.equal(select({...base,grounded:false,ollie:.5}).name,'ollie');
 assert.equal(select({...base,ollie:.5}).name,'ride');
});
test('pushing in fakie uses the same complete original push cycle',()=>{
 for(const speed of [-10,10]){
  assert.equal(select({...base,push:true,speed,kick:{name:'push',time:.1}}).name,'push');
  const recovery=select({...base,push:false,speed,kick:{name:'push-recover',time:.2}});assert.equal(recovery.name,'push-recover');assert(!recovery.loop);
 }
});
