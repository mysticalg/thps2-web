import {skaterSupportUp,skaterRootPosition} from '../dist/skater-orientation.js';import fs from 'node:fs';import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3,Quaternion} from '../dist/vendor/three.module.js';import {ArcadeCamera} from '../dist/arcade-camera.js';import {CameraOrbit} from '../dist/camera-orbit.js';import {World,SkaterPhysics} from '../dist/physics.js';
test('720 obstruction triangle normals cannot flip the compass boom to opposite positions',()=>{
 const camera=new ArcadeCamera(),p=new Vector3(0,1,0);camera.reset(Math.PI/4);let previous;
 for(let i=0;i<80;i++){const view=camera.follow(p,1/120,false,null,(a,b)=>({point:a.clone().lerp(b,.4),normal:new Vector3(i%2?1:0,0,i%2?0:1)}));if(previous)assert(view.camera.distanceTo(previous)<1e-8);previous=view.camera;const offset=view.camera.clone().sub(p);assert(offset.x<0&&offset.z<0);}
 assert.equal(camera.reference,Math.PI/4);
});
test('720 boom recovery and high preset changes ease at30,60,120Hz instead of resetting in one frame',()=>{
 const results=[];for(const hz of [30,60,120]){const camera=new ArcadeCamera(),p=new Vector3();camera.follow(p,1/hz,false,null,(a,b)=>({point:a.clone().lerp(b,.4)}));let previous=camera.follow(p,1/hz).camera;
  for(let i=0;i<hz*4;i++){const view=camera.follow(p,1/hz,i>hz);assert(view.camera.distanceTo(previous)<1.5);previous=view.camera;}
  results.push(previous);camera.reset(0);assert.equal(camera.range,null);assert.equal(camera.anchor,null);
 }
 assert(results[0].distanceTo(results[2])<.01);
});
test('720 right-stick view remains framed and retracts in front of a real opaque wall',()=>{
 const w=new World([{a:[-400,-800,-800],b:[-400,1600,-800],c:[-400,1600,800],surface:384},{a:[-400,-800,-800],b:[-400,1600,800],c:[-400,-800,800],surface:384}]),camera=new ArcadeCamera(),orbit=new CameraOrbit(),p=new Vector3(0,1,0);camera.reset(Math.PI/2);
 for(let i=0;i<120;i++){orbit.update(1/120,i>60?{x:.5,y:0}:{});const view=camera.follow(p,1/120,false,orbit,(a,b)=>w.cameraBlocker(a,b)),focus=p.clone().add(new Vector3(0,.8,0));assert.equal(w.cameraBlocker(focus,view.camera),null);assert(new Vector3(0,0,-1).applyQuaternion(view.quaternion).dot(focus.sub(view.camera).normalize())>.999);assert(view.camera.toArray().every(Number.isFinite));}
});


test('720 camera anticipates an opaque wall edge instead of making a multi-metre zoom cut',()=>{
 const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:384}),w=new World([face([0,-10,5],[4,20,5],[4,-10,5]),face([0,-10,5],[0,20,5],[4,20,5])]),camera=new ArcadeCamera();camera.reset(Math.PI);let previous=null,maxStep=0;
 for(let i=0;i<360;i++){const position=new Vector3(-2+i*4/120,0,0),view=camera.follow(position,1/120,false,null,(a,b)=>w.cameraBlocker(a,b));if(previous)maxStep=Math.max(maxStep,view.camera.distanceTo(previous));previous=view.camera;assert.equal(w.cameraBlocker(position.clone().add(new Vector3(0,.8,0)),view.camera),null);}
 assert(maxStep<2,'anticipatory retraction must avoid the abrupt zoom: '+maxStep);
});


test('720 prediction-only blockers cannot repeatedly zoom an unobstructed current view',()=>{
 const camera=new ArcadeCamera();camera.reset(Math.PI);let minimum=Infinity,maximum=0;
 for(let i=0;i<480;i++){const p=new Vector3(i/120*3,1,0),focus=p.clone().add(new Vector3(0,.8,0)),view=camera.follow(p,1/120,false,null,(a,b)=>a.x>focus.x+.05&&Math.floor(i/15)%2===0?{point:a.clone().lerp(b,.3)}:null),distance=view.camera.distanceTo(focus);minimum=Math.min(minimum,distance);maximum=Math.max(maximum,distance);}
 assert(maximum-minimum<.02,'a future-only obstruction must not make the current view breathe: '+(maximum-minimum));
});

test('720 clears an open wall by changing elevation while keeping the skater at a stable viewing distance',()=>{
 const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:384}),w=new World([face([0,-10,5],[4,20,5],[4,-10,5]),face([0,-10,5],[0,20,5],[4,20,5])]),camera=new ArcadeCamera();camera.reset(Math.PI);let minimum=Infinity,maximum=0;
 for(let i=0;i<360;i++){const p=new Vector3(-2+i/120*4,0,0),focus=p.clone().add(new Vector3(0,.8,0)),view=camera.follow(p,1/120,false,null,(a,b)=>w.cameraBlocker(a,b));minimum=Math.min(minimum,view.camera.distanceTo(focus));maximum=Math.max(maximum,view.camera.distanceTo(focus));assert.equal(w.cameraBlocker(focus,view.camera),null);}
 assert(maximum-minimum<.15,'avoid a multi-metre zoom when a full-length elevated view is available: '+(maximum-minimum));
});

test('brief clear gaps between actual obstruction hits do not repeatedly extend and snap the 720 boom',()=>{
 const camera=new ArcadeCamera(),p=new Vector3(),focus=p.clone().add(new Vector3(0,.8,0));let minimum=Infinity,maximum=0;
 for(let i=0;i<360;i++){const view=camera.follow(p,1/120,false,null,(a,b)=>i%20<3?{point:a.clone().lerp(b,.4)}:null);if(i>60){const distance=view.camera.distanceTo(focus);minimum=Math.min(minimum,distance);maximum=Math.max(maximum,distance);}}
 assert(maximum-minimum<.02,'short clear gaps must not pump the zoom: '+(maximum-minimum));
});

test('authored Marseille bowl contours keep a full camera boom around close walls and crossbars',()=>{
 const world=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision),up=new Vector3(0,1,0);
 for(const index of [3847,4339,3616,4448])for(const sign of [-1,1]){
  const p=new SkaterPhysics(world),f=world.faces[index],camera=new ArcadeCamera();camera.reset(Math.PI/4);
  p.position.copy(f.triangle.getMidpoint(new Vector3())).addScaledVector(f.supportNormal,.06);p.normal.copy(f.supportNormal);p.groundFace=f;p.grounded=true;p.speed=18;p.velocity.set(p.normal.z,0,-p.normal.x).normalize().multiplyScalar(sign*18);
  let previous=null;const visual=p.normal.clone();
  for(let tick=0;tick<480;tick++){
   const along=new Vector3(p.normal.z,0,-p.normal.x).normalize();if(along.dot(p.velocity)<0)along.negate();along.applyQuaternion(new Quaternion().setFromUnitVectors(up,p.normal).invert());p.heading=Math.atan2(along.x,along.z);p.step(1/120,{absolute:true,aimHeading:p.heading,roll:true});visual.lerp(skaterSupportUp(p,up),1-Math.exp(-14/120)).normalize();if(tick%2===0)continue;
   const position=skaterRootPosition(p.position,visual),focus=position.clone().addScaledVector(up,.8),view=camera.follow(position,1/60,false,null,(a,b)=>world.cameraBlocker(a,b)),desired=camera.pose(camera.anchor,11,7).camera.distanceTo(focus);
   assert(Math.abs(view.camera.distanceTo(focus)-desired)<.01,'no repeated zoom at face '+index);assert.equal(world.cameraBlocker(focus,view.camera),null);
   if(previous)assert(view.camera.distanceTo(previous)<2.2,'no large obstruction cut at face '+index);previous=view.camera;
  }
 }
});

test('stable-camera zooms preserve compass and optical angle while changing range before collision checks',()=>{const p=new Vector3(3,2,4),focus=p.clone().add(new Vector3(0,.8,0)),samples=[];for(const zoom of [.6,.8,1.05]){const cam=new ArcadeCamera();cam.reset(.9);const view=cam.follow(p,1/60,false,null,null,{zoom,maxElevation:Math.PI/3});samples.push({distance:view.camera.distanceTo(focus),quaternion:view.quaternion});}assert(samples[0].distance<samples[1].distance&&samples[1].distance<samples[2].distance);assert(samples[0].quaternion.angleTo(samples[2].quaternion)<1e-7);});
test('optional cinematic camera drifts gently in the fixed world frame and retains a level horizon at every frame rate',()=>{const results=[];for(const hz of [30,60,120]){const cam=new ArcadeCamera();cam.reset(.9);let previous=null;for(let i=0;i<hz*8;i++){const p=new Vector3(i/hz*10,2,0),focus=p.clone().add(new Vector3(0,.8,0)),view=cam.follow(p,1/hz,false,null,null,{zoom:.75,cinematic:true,maxElevation:Math.PI/3});assert(view.camera.distanceTo(focus)<10);const right=new Vector3(1,0,0).applyQuaternion(view.quaternion);assert(Math.abs(right.y)<1e-7);if(previous)assert(view.quaternion.angleTo(previous)<.01);previous=view.quaternion;}results.push(previous);assert.equal(cam.reference,.9);}assert(results[0].angleTo(results[2])<1e-7);});
