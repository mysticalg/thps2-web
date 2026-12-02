import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';import {skaterOrientation} from '../dist/skater-orientation.js';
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
