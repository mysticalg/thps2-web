import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {blendPose,samplePose} from '../dist/skater-pose.js';
const identity=[1,0,0,0,1,0,0,0,1,0,0,0];
function rigid(m){
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  let dot=0;for(let k=0;k<3;k++)dot+=m[i*3+k]*m[j*3+k];
  assert(Math.abs(dot-(i===j?1:0))<1e-6,'rotation must preserve lengths and perpendicular axes');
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
