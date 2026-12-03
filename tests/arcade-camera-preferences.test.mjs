import test from 'node:test';import assert from 'node:assert/strict';import {ArcadeCameraPreferences} from '../dist/arcade-camera-preferences.js';import {ArcadeCamera} from '../dist/arcade-camera.js';import {CameraOrbit} from '../dist/camera-orbit.js';import {Vector3} from '../dist/vendor/three.module.js';
test('720 retains a chosen orbit and restores the same world view after a new launch without writing each frame',()=>{
 for(const hz of [30,60,120]){let saved=null,writes=0;const storage={getItem:()=>saved,setItem(k,v){saved=v;writes++;}},prefs=new ArcadeCameraPreferences(storage),camera=new ArcadeCamera(),orbit=new CameraOrbit(),p=new Vector3();camera.reset(1.1);
  for(let i=0;i<hz/2;i++){orbit.update(1/hz,{x:.8,y:-.3},true);prefs.remember(camera.reference,orbit,true,1/hz);}
  const yaw=orbit.yaw,pitch=orbit.pitch;for(let i=0;i<hz*4;i++){orbit.update(1/hz,{},true);prefs.remember(camera.reference,orbit,true,1/hz);}
  assert.equal(orbit.yaw,yaw);assert.equal(orbit.pitch,pitch);assert(writes>0&&writes<10);const before=orbit.apply(camera.frame(p,true),p),other=new ArcadeCamera(),restoredOrbit=new CameraOrbit(),loaded=new ArcadeCameraPreferences(storage);assert(loaded.restore(other,restoredOrbit));const after=restoredOrbit.apply(other.frame(p,true),p);assert(after.camera.distanceTo(before.camera)<.00002);assert(after.quaternion.angleTo(before.quaternion)<.00002);assert(loaded.value.high);
 }
});
test('corrupt or inaccessible camera storage does not prevent play',()=>{
 for(const text of ['bad','null','{}','{"version":1,"heading":"wrong","pitch":0}']){const prefs=new ArcadeCameraPreferences({getItem:()=>text,setItem(){}});assert.equal(prefs.value,null);}
 const prefs=new ArcadeCameraPreferences({getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}),orbit=new CameraOrbit();orbit.update(.3,{x:1},true);prefs.remember(0,orbit,false,1,true);assert(prefs.value);assert(prefs.restore(new ArcadeCamera(),new CameraOrbit()));
});
