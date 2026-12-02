import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from '../dist/vendor/three.module.js';import {skatingCameraFrame} from '../dist/skating-camera.js';
test('vert air camera stays in the bowl and targets the skater regardless of spin heading',()=>{
 const guide={normal:new Vector3(0,0,-1),face:{minY:5}};
 for(const y of [5,10,20])for(const heading of [0,Math.PI/2,Math.PI,Math.PI*2]){
  const p=new Vector3(0,y,10),{camera,target}=skatingCameraFrame(p,heading,{guide});
  assert(camera.z<p.z,'camera must remain on the inward side of the guide');assert.equal(target.x,p.x);assert.equal(target.z,p.z);
  assert(camera.toArray().every(Number.isFinite));assert(camera.distanceTo(p)>9);
  if(y===20)assert(camera.y<p.y,'high air must not lift the camera above the skater and aim over the coping');
 }
});
test('ordinary chase framing preserves takeoff heading and high-camera choice',()=>{
 const p=new Vector3(0,2,0),normal=skatingCameraFrame(p,0),high=skatingCameraFrame(p,0,{high:true});
 assert.equal(normal.camera.z,-9.5);assert.equal(normal.target.z,3.3);assert(high.camera.y>normal.camera.y);assert(high.camera.z<normal.camera.z);
});
