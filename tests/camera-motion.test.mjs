import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World} from '../dist/physics.js';import {SkatingCameraRig,CAMERA_PRESETS,resolveCameraVisibility} from '../dist/skating-camera.js';
import {Vector3,Quaternion} from '../dist/vendor/three.module.js';
const e=JSON.parse(fs.readFileSync(new URL('./retail-camera-motion-evidence.json',import.meta.url))),flat=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI);
const fromSource=q=>flat.clone().multiply(new Quaternion(...q).normalize().conjugate());
test('the full Marseille camera motion agrees with 76 executed retail routine ticks',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),w=new World(data.collision),r=new SkatingCameraRig(),v=a=>new Vector3(...a),i=e.initial;
 r.step(v(i.tripod),Math.PI,{dt:0});r.tripod.copy(v(i.tripod));r.boom.copy(v(i.boom));r.orientation.copy(fromSource(i.orientation));r.front.copy(v(i.front));r.speedLag=i.distance;
 assert.equal(e.frames.length,76);let air=0;
 for(const f of e.frames){
  const up=v(f.up),guide=f.state===2?{normal:up,face:{surface:64|(f.tagged?32:0)}}:null;
  r.tick(v(f.root),{up,velocity:v(f.velocity),grounded:f.state===0,grinding:false,guide,doingTrick:f.doingTrick,bailing:false,preset:CAMERA_PRESETS.normal,cast:(a,b)=>w.cameraHit(a,b),canTilt:(a,b)=>w.cameraHit(a,b)>=a.distanceTo(b)});
  assert(r.current.camera.distanceTo(v(f.reference.camera))<.25,'source camera position at step '+f.step);
  assert(r.current.quaternion.angleTo(fromSource(f.reference.orientation))<.045,'source orientation at step '+f.step);
  assert.equal(r.mph,f.reference.speed);assert.equal(r.bigAir,!!f.reference.bigAir);assert.equal(r.turnDelay,f.reference.turnDelay);assert.equal(r.bigAirTimer,f.reference.bigAirTimer);air+=f.state===2;
 }
 assert(air>20);
});
const wall=(axis,value)=>{
 const points=axis==='x'?[[value,-10,-10],[value,10,-10],[value,0,20]]:[[-10,-10,value],[-10,10,value],[20,0,value]];
 return {a:points[0].map(v=>v*80),b:points[1].map(v=>v*80),c:points[2].map(v=>v*80),flags:0,surface:384};
};
test('the visibility guard leaves a clear source camera pose unchanged',()=>{
 const view={camera:new Vector3(1,3,5),quaternion:new Quaternion()},p=view.camera.clone(),q=view.quaternion.clone();resolveCameraVisibility(view,new Vector3(),()=>null);
 assert(view.camera.equals(p));assert(view.quaternion.equals(q));
});
test('a visible wall slides the camera on the skater side while preserving its focal point',()=>{
 const w=new World([wall('x',0)]),root=new Vector3(-1,0,0),view={camera:new Vector3(2,2,4),quaternion:new Quaternion()},forward=root.clone().sub(view.camera).normalize();
 view.quaternion.setFromUnitVectors(new Vector3(0,0,-1),forward);const source=view.camera.clone();resolveCameraVisibility(view,root,(a,b)=>w.cameraBlocker(a,b));
 assert(view.camera.x<=-.35+1e-8);assert.equal(view.camera.y,source.y);assert.equal(view.camera.z,source.z);assert.equal(w.cameraBlocker(root,view.camera),null);
 const actual=new Vector3(0,0,-1).applyQuaternion(view.quaternion);assert(actual.distanceTo(root.clone().sub(view.camera).normalize())<1e-8);assert(Math.abs(view.quaternion.length()-1)<1e-8);
});
