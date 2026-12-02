import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {blendPose,samplePose,animationFrame} from '../dist/skater-pose.js';
const identity=[1,0,0,0,1,0,0,0,1,0,0,0];
function rigid(m,tolerance=1e-6){
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  let dot=0;for(let k=0;k<3;k++)dot+=m[i*3+k]*m[j*3+k];
  assert(Math.abs(dot-(i===j?1:0))<tolerance,'rotation must preserve lengths and perpendicular axes');
 }
}
test('halfway through a 180 preserves the board instead of collapsing it',()=>{
 const target=[-1,0,0,0,1,0,0,0,-1,10,20,30],from=[identity],to=[target];
 const m=blendPose(from,to,.5)[0];rigid(m);assert.deepEqual(m.slice(9),[5,10,15]);
 assert.deepEqual(from,[identity]);assert.deepEqual(to,[target]);
});
test('all recovered clips keep rigid joints between frames and during clip transitions',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const clip of clips)for(let frame=0;frame<clip.frames.length-1;frame++){
  for(const m of samplePose(clip,(frame+.5)/clip.fps,false))rigid(m);
 }
 for(let i=1;i<clips.length;i++)for(const m of blendPose(clips[i-1].frames[0],clips[i].frames[0],.4))rigid(m);
});
test('held rail animations reverse within their script ranges without replaying entry or release frames',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const [name,from,to,entryEnd] of [['five-oh',5,12,5],['nosegrind',5,14,5],['backside-tailslide',24,20,24],['backside-boardslide',26,19,26]]){
  const c=clips.find(c=>c.name===name),start=c.playback.start,entryTime=(entryEnd-start)/c.fps,leg=Math.abs(to-from)/(c.fps*c.playback.holdRate);
  assert.equal(animationFrame(c,0),start);
  assert(Math.abs(animationFrame(c,entryTime)-from)<1e-8);
  assert(Math.abs(animationFrame(c,entryTime+leg)-to)<1e-8);
  assert(Math.abs(animationFrame(c,entryTime+2*leg)-from)<1e-8);
  for(let i=0;i<600;i++){
   const frame=animationFrame(c,entryTime+i/60);assert(frame>=Math.min(from,to)-1e-8&&frame<=Math.max(from,to)+1e-8);
   if(i)assert(Math.abs(frame-animationFrame(c,entryTime+(i-1)/60))<=c.fps*c.playback.holdRate/60+1e-8,'a hold must never wrap through the opposite end of the full clip');
  }
  // Exact source keyframes retain the export's six-decimal quantization.
  for(const matrix of samplePose(c,entryTime+leg/2))rigid(matrix,3e-6);
 }
});
