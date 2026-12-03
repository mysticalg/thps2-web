import test from 'node:test';import assert from 'node:assert/strict';
import {OutdoorSun} from '../dist/outdoor-sun.js';import {Scene,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.js';
test('the outdoor disc follows the light direction and camera, with a real-sized core and no indoor sun',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(66,16/9,.12,600),sun=new OutdoorSun(scene,'philadelphia');camera.lookAt(sun.direction);sun.update(1/60,camera,null);assert(sun.mesh.visible);assert(sun.mesh.position.clone().sub(camera.position).normalize().angleTo(sun.direction)<1e-8);assert.equal(sun.mesh.material.depthWrite,false);assert(sun.mesh.material.depthTest);const before=sun.mesh.position.clone();camera.position.set(10,3,-4);sun.update(1/60,camera,null);assert(sun.mesh.position.clone().sub(before).equals(camera.position));
 const indoor=new OutdoorSun(scene,'hangar');indoor.update(1,camera,null);assert(!indoor.mesh.visible);assert(!scene.children.includes(indoor.mesh));assert.equal(indoor.amount,0);
});
test('Marseille night and cloud cover hide the sun, and flare visibility is blocked by scenery with bounded raycasts',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(66,16/9,.12,600),sun=new OutdoorSun(scene,'marseille'),environment={sun:{direction:[0,.3,-1]},cloud:0,daylight:1,warmth:1};camera.lookAt(new Vector3(...environment.sun.direction));let blocked=false,rays=0;const world={cameraBlocker(a,b){assert(Math.abs(a.distanceTo(b)-camera.far)<1e-8,'even distant buildings must block the sun');rays++;return blocked?{}:null;}};
 for(let i=0;i<120;i++)sun.update(1/120,camera,world,environment,true);assert(sun.amount>.99);assert(rays<=14&&rays>=10);assert(sun.uv.distanceTo(new Vector3(.5,.5,0))<1e-8);blocked=true;for(let i=0;i<120;i++)sun.update(1/120,camera,world,environment,true);assert(sun.amount<.001);
 environment.cloud=1;sun.update(1/60,camera,world,environment,true);assert(!sun.mesh.visible);assert.equal(sun.amount,0);environment.cloud=0;environment.sun.direction=[0,-.3,-1];sun.update(1/60,camera,world,environment,true);assert(!sun.mesh.visible);assert.equal(sun.amount,0);
});
