import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Vector3,Quaternion,Euler} from '../dist/vendor/three.module.js';
import {frameOlliePose,olliePitch} from '../dist/ollie-pose.js';import {samplePose} from '../dist/skater-pose.js';import {selectSkaterAnimation} from '../dist/skater-animation.js';
const clip=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips.find(c=>c.name==='ollie');
import {slopeOlliePose} from '../dist/ollie-pose.js';
test('leveling is limited to sloped launches and excludes flat ground and vertical transitions',()=>{for(const y of [1,.99999,0,.2,-1])assert(!slopeOlliePose(y));for(const y of [.99,.9,.8,.5])assert(slopeOlliePose(y));});
test('neutral ollies pop nose-up, level both feet at the apex and approach nose-first without moving their foot center',()=>{
 for(const mirrored of [false,true])for(const yaw of [-2,0,1.5])for(const phase of [0,.05,.15,.3,.5,.7,.85,1]){
  const pose=samplePose(clip,phase*20/30,false),original=JSON.stringify(pose),position=new Vector3(5,10,2),q=new Quaternion().setFromEuler(new Euler(.2,yaw,.1,'YXZ'));
  const feet=()=>[1,4].map(i=>new Vector3(pose[i][9]*(mirrored?-1:1),pose[i][10],pose[i][11]).multiplyScalar(1/80).applyQuaternion(q).add(position)),before=feet().reduce((s,v)=>s.add(v),new Vector3()).multiplyScalar(.5);
  frameOlliePose(position,q,pose,phase,mirrored);const [front,back]=feet(),v=front.clone().sub(back),angle=Math.atan2(v.y,Math.hypot(v.x,v.z));assert(Math.abs(angle-olliePitch(phase))<1e-8);assert(front.clone().add(back).multiplyScalar(.5).distanceTo(before)<1e-8);assert.equal(JSON.stringify(pose),original);
  if(phase===.15)assert(front.y>back.y);if(phase===.5)assert(Math.abs(front.y-back.y)<1e-8);if(phase>=.85)assert(front.y<back.y);assert(Math.abs(q.length()-1)<1e-8);
 }
});
test('ollie pose phase stretches the original21-frame clip through flight and leaves tricks, landings and unsupported air alone',()=>{
 for(const phase of [0,.15,.5,.85,1])assert.deepEqual(selectSkaterAnimation({grounded:false,olliePhase:phase}),{name:'ollie',time:phase*20/30,loop:false});
 assert.equal(selectSkaterAnimation({grounded:false,olliePhase:.5,trick:{name:'kickflip'},trickTime:.3}).name,'kickflip');assert.equal(selectSkaterAnimation({grounded:true,olliePhase:.5,landing:.2}).name,'landing');assert.equal(selectSkaterAnimation({grounded:false,clock:1}).name,'air');
});
