import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';import {ArcadeCamera} from '../dist/arcade-camera.js';import {CameraOrbit} from '../dist/camera-orbit.js';import {World} from '../dist/physics.js';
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
