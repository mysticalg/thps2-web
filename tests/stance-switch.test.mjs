import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Vector3,Matrix4} from '../dist/vendor/three.module.js';
import {retailStanceSwitch,STANCE_SWITCH_SECONDS,StanceSwitchAnimation,stanceTransitionCommits} from '../dist/stance-switch.js';
import {SkaterPhysics,World} from '../dist/physics.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
import {samplePose} from '../dist/skater-pose.js';import {selectSkaterAnimation} from '../dist/skater-animation.js';import {skaterOrientation} from '../dist/skater-orientation.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+name+'.json',import.meta.url))),clips=read('animations').clips,clip=clips.find(c=>c.name==='stance-switch'),up=new Vector3(0,1,0);
const evidence=JSON.parse(fs.readFileSync(new URL('./retail-fakie-evidence.json',import.meta.url)));
test('the stance-switch trigger, animation slot and sound variants match executed retail cases',()=>{
 const audio=read('audio');
 for(const row of evidence.cases){
  const request=retailStanceSwitch(row.input);
  if(!row.calls.length){assert.equal(request,null);continue;}
  assert.equal(request.clip,row.calls[0].clip);assert.equal(request.sound,row.sounds[0].alias);assert.equal(row.sounds[0].volume,8192);
  const binding=audio.bindings[request.sound===174?'stance-switch-a':'stance-switch-b'];assert.equal(binding.alias,request.sound);assert(fs.existsSync(new URL('../dist/'+binding.path,import.meta.url)));
 }
 assert.equal(clip.index,130);assert.equal(clip.frameCount,31);assert.equal(clip.frameCount/clip.fps,STANCE_SWITCH_SECONDS);assert.equal(clip.stanceTurn,undefined);
 for(const row of evidence.transitions){const commit=stanceTransitionCommits(row.frame/30);assert.equal(row.after,commit?row.before^2:row.before);assert.equal(row.cess,commit?0:1);}
});
test('the recovered switch runs in full, takes priority over pushing, and resets cleanly',()=>{
 for(const hz of [30,60,120]){
  const s=new StanceSwitchAnimation();s.start();assert.equal(selectSkaterAnimation({grounded:true,kick:{name:'push',time:0},stanceSwitch:s}).name,'stance-switch');
  for(let i=0;i<hz/2;i++)s.update(1/hz);assert(s.active);assert(s.time>.49);
  assert.notDeepEqual(samplePose(clip,s.time,false),samplePose(clip,0,false));
  for(let i=0;i<hz;i++)s.update(1/hz);assert(!s.active);s.start();s.reset();assert.equal(s.time,0);assert(!s.active);
 }
});
test('the raw source switch preserves the visible mesh at entry without rotating the travel heading',()=>{
 const rig=read('skater-animation-rig'),ride=samplePose(clips.find(c=>c.name==='ride'),0,false),start=samplePose(clip,0,false),oldOrientation=skaterOrientation(up,0),newOrientation=skaterOrientation(up,0);
 let maxDistance=0;
 for(const mesh of rig.meshes)for(let i=0;i<mesh.joints.length;i++){
  const v=new Vector3(...mesh.localPositions.slice(i*3,i*3+3)),part=mesh.joints[i],transform=(pose,q)=>{
   const a=pose[part];return v.clone().applyMatrix4(new Matrix4().set(a[0],a[1],a[2],a[9],a[3],a[4],a[5],a[10],a[6],a[7],a[8],a[11],0,0,0,1)).multiplyScalar(1/80).applyQuaternion(q);
  };
  maxDistance=Math.max(maxDistance,transform(ride,oldOrientation).distanceTo(transform(start,newOrientation)));
 }
 assert(maxDistance<.03,'the actual mesh must not instantly flip when the switch begins');
 const a=samplePose(clip,30/30,false)[0],b=ride[0],yaw=Math.atan2(a[2],a[8])-Math.atan2(b[2],b[8]);
 assert(Math.abs(Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))-Math.PI)<.1,'the source clip already contains the board/body turn');
 assert.deepEqual(start,read('animations-all').clips[130].frames[0]);
});
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)}),flat=[face([-100,0,-100],[100,0,-100],[100,0,100]),face([-100,0,-100],[100,0,100],[-100,0,100])];
test('left and right steering follow the same travel path in regular and fakie stances',()=>{
 for(const heading of [0,Math.PI/2,Math.PI])for(const turn of [-1,1]){
  const a=new SkaterPhysics(new World(flat)),b=new SkaterPhysics(new World(flat));a.respawn(new Vector3(),heading);b.respawn(new Vector3(),heading+Math.PI);a.speed=12;b.speed=-12;
  for(let i=0;i<120;i++){a.step(1/120,{turn});b.step(1/120,{turn});assert(a.position.distanceTo(b.position)<1e-8);assert(a.velocity.distanceTo(b.velocity)<1e-8);}
 }
});
test('a grounded fakie action produces one event and keeps switch lockout in replay state',()=>{
 const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.speed=10;const before=skatingSnapshot(p),input={fakie:true};p.step(1/120,input);
 assert.deepEqual(p.events,['fakie']);assert(p.fakieCooldown>1);assert(p.velocity.z>0&&p.speed>0);assert(p.stancePending);assert(!p.stanceMirrored);
 assert(verifySkatingFrame(new SkaterPhysics(new World(flat)),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);
 p.events.length=0;for(let i=0;i<10;i++)p.step(1/120,{fakie:true});assert.equal(p.events.filter(e=>e==='fakie').length,0);
});
test('switch completion mirrors the stance and pushing keeps the original travel direction',()=>{
 const a=new SkaterPhysics(new World(flat)),b=new SkaterPhysics(new World(flat));a.respawn(new Vector3(),0);b.respawn(new Vector3(),0);a.speed=b.speed=10;
 for(let i=0;i<130;i++){a.step(1/120,{fakie:i===0});b.step(1/120,{});assert(a.position.distanceTo(b.position)<1e-9);}
 assert(a.stanceMirrored);assert(!a.stancePending);assert.equal(a.heading,0);assert(a.speed>0);
 a.kick.reset();b.kick.reset();
 for(let i=0;i<100;i++){a.step(1/120,{push:true});b.step(1/120,{push:true});assert.equal(a.heading,b.heading);assert(Math.abs(a.position.x)<1e-9);assert(a.velocity.z>0&&b.velocity.z>0);assert(a.position.z<=b.position.z+1e-9);}
 assert(a.kick.maxSpeed<b.kick.maxSpeed,'native switch stat reduces the kick cap while preserving forward travel');
 for(let i=0;i<130;i++)a.step(1/120,{fakie:i===0});assert(!a.stanceMirrored);
});
test('interrupting before and after the source frame16 gate commits exactly once',()=>{
 for(const frames of [10,20]){
  const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.jumpLock=0;p.toggleFakie();
  for(let i=0;i<frames*4;i++)p.step(1/120,{});p.jump();
  assert.equal(p.stanceMirrored,frames>=16);assert(!p.stancePending);p.finishStanceSwitch();assert.equal(p.stanceMirrored,frames>=16);
 }
});
