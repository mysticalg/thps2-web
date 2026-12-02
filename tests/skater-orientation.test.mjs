import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';import {skaterOrientation} from '../dist/skater-orientation.js';
import fs from 'node:fs';import {World,SkaterPhysics} from '../dist/physics.js';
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
test('visible vertical-ramp orientation preserves opposite normal and fakie poses',()=>{
 const up=new Vector3(0,0,1),a=new Vector3(0,0,1).applyQuaternion(skaterOrientation(up,Math.PI)),b=new Vector3(0,0,1).applyQuaternion(skaterOrientation(up,0));
 assert(a.dot(b)<-.999);assert(a.toArray().every(Number.isFinite));assert(b.toArray().every(Number.isFinite));
});
