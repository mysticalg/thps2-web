import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';import {skaterOrientation,skaterRootPosition,skaterCollisionPosition} from '../dist/skater-orientation.js';
import fs from 'node:fs';import {World,SkaterPhysics} from '../dist/physics.js';
import {samplePose} from '../dist/skater-pose.js';
test('normal and fakie guide entry share the native travel frame and retain opposite side-facing stances',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),directions=[],sides=[];
 for(const fakie of [false,true]){
  const p=new SkaterPhysics(new World(data.collision));p.respawn(new Vector3(-49.12083333333334,1,59),0);p.speed=30;p.stanceMirrored=fakie;
  for(let i=0;i<240&&!p.vertGuide;i++)p.step(1/120,{});
  assert(p.vertGuide);const q=skaterOrientation(p.vertGuide.normal,p.heading,p.vertGuide.heading);
  directions.push(new Vector3(0,0,1).applyQuaternion(q));
  sides.push(new Vector3(p.stanceMirrored?-1:1,0,0).applyQuaternion(q));
 }
 assert(directions[0].dot(directions[1])>.999);assert(sides[0].dot(sides[1])<-.999,'the native mirror must retain the fakie side-facing pose');
});

test('exact vertical coping keeps forward vertical instead of normalizing floating-point noise into a sideways lip',()=>{
 for(const heading of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const up=new Vector3(-Math.sin(heading),0,-Math.cos(heading));
  for(const guide of [null,heading]){
   const q=skaterOrientation(up,heading,guide),forward=new Vector3(0,0,1).applyQuaternion(q),side=new Vector3(1,0,0).applyQuaternion(q);
   assert(forward.distanceTo(new Vector3(0,-1,0))<1e-7);assert(Math.abs(side.y)<1e-7);
  }
 }
});

test('lip entry keeps the executed retail model root and transitions back to wheel coordinates continuously',()=>{
 const e=JSON.parse(fs.readFileSync(new URL('./retail-lip-transform-evidence.json',import.meta.url)));
 const convert=(v,scale=1)=>new Vector3(v[0],-v[1],v[2]).multiplyScalar(scale);
 for(const {input,output} of e.cases){
  const p=new SkaterPhysics(new World([])),up=convert(input.up,1/4096),rail=convert(input.rail,1/4096/80),velocity=convert(input.velocity,30/4096/80);
  p.grind={entry:{normal:up.toArray(),heading:0,position:rail.toArray(),velocity:velocity.toArray()}};p.beginLip();
  const root=skaterRootPosition(p.position,p.normal,true);assert(root.distanceTo(convert(output.position,1/4096/80))<1e-9);assert(p.velocity.distanceTo(convert(output.velocity,30/4096/80))<1e-9);
  p.endLip({grounded:false,downSpeed:15});assert(skaterRootPosition(p.position,p.normal).distanceTo(root)<.15,'return clearance must stay small');assert(p.position.clone().sub(rail).dot(up)>.05,'the wheels return on the bowl side of coping');
 }
});

test('authored axle-stall trucks stay level along coping and handplant contacts stay at the lip through all park headings and stances',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const heading of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const mirrored of [false,true]){
  const up=new Vector3(-Math.sin(heading),0,-Math.cos(heading)),q=skaterOrientation(up,heading,heading),tangent=new Vector3().crossVectors(up,new Vector3(0,1,0)).normalize();
  const point=(pose,i)=>{const v=new Vector3(...pose[i].slice(9)).multiplyScalar(1/80);if(mirrored)v.x=-v.x;return v.applyQuaternion(q).addScaledVector(up,30/80);};
  const axle=samplePose(clips.find(c=>c.index===150),6/30,false),trucks=point(axle,18).sub(point(axle,17)).normalize();assert(Math.abs(trucks.dot(tangent))>.999,'axle trucks must run along the coping');assert(Math.abs(trucks.y)<.02);
  for(const [index,frame] of [[34,20],[181,35],[125,26],[152,37],[168,34],[217,0]]){
   const pose=samplePose(clips.find(c=>c.index===index),frame/30,false),distance=i=>{const v=point(pose,i);return v.addScaledVector(tangent,-v.dot(tangent)).length();};
   assert(Math.min(distance(9),distance(12))<.32,'the authored supporting hand stays at the lip for clip '+index);
  }
  const rock=samplePose(clips.find(c=>c.index===123),17/30,false),board=point(rock,18).sub(point(rock,17)).normalize();assert(Math.abs(board.dot(tangent))<.05,'Rock n Roll rocks across the coping, not along it');
 }
});
test('vert orientation stays finite and aligns the board to the guide through a full spin',()=>{
 for(const up of [new Vector3(0,0,1),new Vector3(1,0,0),new Vector3(.5,.1,.5).normalize()])for(let a=0;a<Math.PI*2;a+=.1){
  const q=skaterOrientation(up,a,0);assert(q.toArray().every(Number.isFinite));assert(Math.abs(q.length()-1)<1e-8);
  assert(new Vector3(0,1,0).applyQuaternion(q).distanceTo(up)<1e-8);
 }
});
test('ground orientation preserves the existing heading convention',()=>{
 for(const heading of [0,Math.PI/2,Math.PI]){
  const q=skaterOrientation(new Vector3(0,1,0),heading),forward=new Vector3(0,0,1).applyQuaternion(q);
  assert(forward.distanceTo(new Vector3(Math.sin(heading+Math.PI),0,Math.cos(heading+Math.PI)))<1e-8);
 }
});

test('Traditional ramp Front retains the same horizontal bearing as supported travel on diagonal steep faces',()=>{
 for(const up of [new Vector3(.15,.2,-.9682458).normalize(),new Vector3(-.4,.5,-.7681146).normalize()])for(const heading of [-.3,0,.3,Math.PI]){
  const expected=new Vector3(Math.sin(heading),0,Math.cos(heading));expected.y=-(up.x*expected.x+up.z*expected.z)/up.y;expected.normalize();const actual=new Vector3(0,0,-1).applyQuaternion(skaterOrientation(up,heading,null,false,true));assert(actual.distanceTo(expected)<1e-7);assert(Math.abs(actual.dot(up))<1e-7);
 }
});
test('visible vertical-ramp orientation preserves opposite normal and fakie poses',()=>{
 const up=new Vector3(0,0,1),a=new Vector3(0,0,1).applyQuaternion(skaterOrientation(up,Math.PI)),b=new Vector3(0,0,1).applyQuaternion(skaterOrientation(up,0));
 assert(a.dot(b)<-.999);assert(a.toArray().every(Number.isFinite));assert(b.toArray().every(Number.isFinite));
});

test('command queries convert wheel seating to the source thirty-unit body clearance without moving lip or wallride roots',()=>{
 for(const normal of [new Vector3(0,1,0),new Vector3(0,.3,-.9539392014).normalize(),new Vector3(1,0,0)]){
 const contact=new Vector3(1,2,3),p={normal,position:contact.clone().addScaledVector(normal,.06)};assert(skaterCollisionPosition(p).distanceTo(contact.clone().addScaledVector(normal,30/80))<1e-9);
 p.vertGuide={normal};p.position.copy(contact).addScaledVector(normal,.04);assert(skaterCollisionPosition(p).distanceTo(contact.clone().addScaledVector(normal,30/80))<1e-9);
 for(const state of ['lip','wallride']){p[state]={};const root=skaterCollisionPosition(p);assert(root.equals(p.position));assert.notEqual(root,p.position);delete p[state];}
 }
});

test('720 render direction remains pitched uphill on exact vert with small stick angles and lip admission preserves that Front',async()=>{
 const {lipEntryEligible}=await import('../dist/lip-tricks.js'),up=new Vector3(0,0,-1),rails=[{a:new Vector3(-10,10,0),b:new Vector3(10,10,0)}],raw={a:[-800,0,0],b:[800,0,0],c:[800,1600,0],surface:32,flags:0},w=new World([raw]);
 for(const angle of [-.02,0,.02]){
 const q=skaterOrientation(up,angle,null,true),front=new Vector3(0,0,-1).applyQuaternion(q);assert(front.y>.999);assert(Math.abs(front.x-Math.sin(angle))<1e-8);
 const p=new SkaterPhysics(w,rails);p.position.set(0,9.5,-.06);p.normal.copy(up);p.groundFace=w.faces[0];p.heading=angle;p.velocity.copy(front).multiplyScalar(12);p.grounded=false;p.lastGroundPosition.copy(p.position);p.tryGrind({absolute:true});assert(p.grind);assert(lipEntryEligible(p.grind.entry));assert(new Vector3(...p.grind.entry.front).distanceTo(front)<1e-8);p.beginLip();const held=new Vector3(0,0,-1).applyQuaternion(skaterOrientation(p.normal,p.heading,null,p.lip.entry.pointControl));assert(held.distanceTo(front)<1e-8);
 }
});
