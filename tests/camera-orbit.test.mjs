import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3,PerspectiveCamera} from '../dist/vendor/three.module.js';
import {CameraOrbit,readCameraStick} from '../dist/camera-orbit.js';
import {SkatingCameraRig,resolveCameraVisibility,decompiledCameraFov} from '../dist/skating-camera.js';
import {World} from '../dist/physics.js';
const root=new Vector3(0,1,0),focus=root.clone().add(new Vector3(0,.65,0));
function chase(){const r=new SkatingCameraRig();r.step(root,0,{dt:0});return r;}

test('right-stick input uses axes2/3, rescales its dead zone, and ignores left-stick motion and drift',()=>{
 assert.deepEqual(readCameraStick([1,-1,0,0]),{x:0,y:0});assert.deepEqual(readCameraStick([0,0,.1,-.1]),{x:0,y:0});
 assert.deepEqual(readCameraStick([]),{x:0,y:0});assert.deepEqual(readCameraStick([0,0,NaN,Infinity]),{x:0,y:0});
 assert.deepEqual(readCameraStick([0,0,1,0]),{x:1,y:0});
 const diagonal=readCameraStick([0,0,1,-1]);assert(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-10);assert(diagonal.x>0&&diagonal.y<0);
 const gentle=readCameraStick([0,0,.3,0]);assert(gentle.x>0&&gentle.x<.3);
});

test('right stick orbits the camera horizontally and vertically while keeping the skater framed',()=>{
 for(const axes of [[0,0,1,0],[0,0,-1,0],[0,0,0,1],[0,0,0,-1]]){
  const r=chase(),source=r.frame(),orbit=new CameraOrbit();for(let i=0;i<60;i++)orbit.update(1/120,readCameraStick(axes));
  const view=orbit.apply(r.frame(),root);assert(view.camera.distanceTo(source.camera)>.5);
  if(axes[2])assert(Math.sign(view.camera.x)===-Math.sign(axes[2]));
  if(axes[3])assert(Math.sign(view.camera.y-source.camera.y)===Math.sign(axes[3]));
  for(const aspect of [4/3,700/1300]){
   const camera=new PerspectiveCamera(decompiledCameraFov(aspect),aspect,.12,600);camera.position.copy(view.camera);camera.quaternion.copy(view.quaternion);camera.updateMatrixWorld(true);
   for(const point of [root,root.clone().add(new Vector3(0,1.2,0))]){const projected=point.clone().project(camera);assert(Math.abs(projected.x)<1&&Math.abs(projected.y)<1&&projected.z>-1&&projected.z<1);}
  }
  assert(r.frame().camera.equals(source.camera));assert(r.frame().quaternion.equals(source.quaternion),'manual look must not contaminate chase recovery');
 }
});

test('manual look recenters smoothly after release at every frame rate and respawn clears it',()=>{
 const results=[];
 for(const hz of [30,60,120]){
  const orbit=new CameraOrbit(),r=chase(),source=r.frame();for(let i=0;i<hz/2;i++)orbit.update(1/hz,{x:1,y:.3});
  const held=orbit.apply(r.frame(),root);orbit.update(.5);assert(orbit.apply(r.frame(),root).camera.distanceTo(held.camera)<1e-8,'brief release should retain the chosen angle');
  let previous=orbit.apply(r.frame(),root);
  for(let i=0;i<hz*4;i++){
   orbit.update(1/hz);const view=orbit.apply(r.frame(),root);assert(view.camera.distanceTo(previous.camera)<1.1,'return must orbit instead of teleporting');previous=view;
  }
  assert(previous.camera.distanceTo(source.camera)<.001);assert(previous.quaternion.angleTo(source.quaternion)<.001);results.push(previous.camera);
  orbit.update(.5,{x:1,y:1});orbit.reset();assert(orbit.apply(r.frame(),root).camera.equals(source.camera));
 }
 assert(results[0].distanceTo(results[2])<1e-8);
});

test('returning from a look behind never collapses the camera through the skater',()=>{
 const orbit=new CameraOrbit(),r=chase(),radius=r.frame().camera.distanceTo(focus);orbit.yaw=Math.PI;
 for(const weight of [.01,.25,.5,.75,1]){
  orbit.weight=weight;const view=orbit.apply(r.frame(),root);assert(Math.abs(view.camera.distanceTo(focus)-radius)<1e-8);assert(view.camera.distanceTo(root)>3);
  const forward=new Vector3(0,0,-1).applyQuaternion(view.quaternion);assert(forward.dot(focus.clone().sub(view.camera).normalize())>.95);
 }
});

test('orbit remains bounded through an air and retains the existing opaque-wall visibility guard',()=>{
 const orbit=new CameraOrbit(),r=chase();for(let i=0;i<120;i++)orbit.update(1/120,{x:1,y:1});
 const original=r.frame();for(const y of [0,10,60]){
  const actor=root.clone().add(new Vector3(0,y,0)),view={camera:original.camera.clone().add(new Vector3(0,y,0)),quaternion:original.quaternion.clone()};
  orbit.apply(view,actor);assert(view.camera.toArray().every(Number.isFinite));assert(Math.abs(view.quaternion.length()-1)<1e-10);
  assert(view.camera.y>actor.y);assert(view.camera.distanceTo(actor)<8);
 }
 orbit.yaw=Math.PI;orbit.pitch=0;orbit.weight=1;
 const face={a:[-10000,-10000,0],b:[10000,-10000,0],c:[0,10000,0],surface:384},world=new World([face]),actor=new Vector3(0,1,-1),view=orbit.apply(r.frame(),actor);
 assert(world.cameraBlocker(actor,view.camera),'the manual view must actually cross the wall before correction');
 resolveCameraVisibility(view,actor,(a,b)=>world.cameraBlocker(a,b));assert.equal(world.cameraBlocker(actor,view.camera),null);
});
