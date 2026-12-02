import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from '../dist/vendor/three.module.js';import {skatingCameraFrame} from '../dist/skating-camera.js';
import {SkatingCameraRig,followAirTranslation} from '../dist/skating-camera.js';
import {PerspectiveCamera} from '../dist/vendor/three.module.js';
test('vert camera side remains latched through guide loss and changing normals until landing',()=>{
 const rig=new SkatingCameraRig(),p=new Vector3(0,15,0),guide={normal:new Vector3(0,0,-1),face:{minY:0}};
 for(let i=0;i<60;i++)rig.frame(p,0,{guide,airborne:true});const weight=rig.weight;
 for(let i=0;i<30;i++)rig.frame(p,Math.PI,{airborne:true});assert(rig.weight>=weight);assert.equal(rig.guide,guide);
 const changed={normal:new Vector3(0,0,1),face:{minY:0}},frame=rig.frame(p,Math.PI,{guide:changed,airborne:true});assert(frame.camera.z<0,'camera cannot flip across the skater in the same air');
 rig.frame(p,0,{airborne:false});rig.frame(p,0,{guide:changed,airborne:true});assert.equal(rig.guide,changed,'a later air can choose its own ramp side');
});
test('takeoff and return blend targets without snapping and behave consistently across frame rates',()=>{
 const guide={normal:new Vector3(0,0,-1),face:{minY:5}},p=new Vector3(0,15,10),a=new SkatingCameraRig();
 const ground=a.frame(p,0),first=a.frame(p,0,{guide,dt:1/60});assert(first.target.distanceTo(ground.target)<.6);
 for(let i=0;i<60;i++)a.frame(p,0,{guide,dt:1/60});
 const air=a.frame(p,0,{guide,dt:0}),returning=a.frame(p,0,{dt:1/60});assert(returning.target.distanceTo(air.target)<.6);
 const sample=fps=>{const rig=new SkatingCameraRig();let result;for(let i=0;i<fps;i++)result=rig.frame(p,0,{guide,dt:1/fps});return result;};
 assert(sample(30).camera.distanceTo(sample(120).camera)<1e-8);
 a.reset();assert(a.frame(p,0).target.distanceTo(ground.target)<1e-8);
});
test('vert air camera stays in the bowl and targets the skater regardless of spin heading',()=>{
 const guide={normal:new Vector3(0,0,-1),face:{minY:5}};
 for(const y of [5,10,20])for(const heading of [0,Math.PI/2,Math.PI,Math.PI*2]){
  const p=new Vector3(0,y,10),{camera,target}=skatingCameraFrame(p,heading,{guide});
  assert(camera.z<p.z,'camera must remain on the inward side of the guide');assert(target.distanceTo(p.clone().addScaledVector(guide.normal,1.2))<1e-8);
  assert(camera.toArray().every(Number.isFinite));assert(camera.distanceTo(p)>9);
  const pitch=Math.atan2(camera.y-target.y,Math.hypot(camera.x-target.x,camera.z-target.z))*180/Math.PI;
  assert(Math.abs(pitch-12)<1e-8,'air height must not turn the view upward into the sky');
 }
});
test('portrait air framing follows rapid ascent without camera lag tipping the view upward',()=>{
 for(const guided of [false,true]){
  const p=new Vector3(0,5,0),previous=p.clone(),rig=new SkatingCameraRig(),view=new PerspectiveCamera(66,700/1300,.12,600);
  const guide=guided?{normal:new Vector3(0,0,-1),face:{minY:0}}:null;
  let subject=p.clone().add(new Vector3(0,1.2,0));view.position.copy(skatingCameraFrame(p,0,{airborne:true,guide,subject}).camera);
  for(let i=0;i<80;i++){
   p.y+=i<40?.25:-.25;subject=p.clone().add(new Vector3(0,1.2,0));
   const f=rig.frame(p,0,{airborne:true,guide,subject,dt:1/60});
   followAirTranslation(view.position,previous,p,true);view.position.lerp(f.camera,1-Math.exp(-7/60));view.lookAt(f.target);view.updateMatrixWorld(true);
   const projected=subject.clone().project(view);assert(Math.abs(projected.x)<.01&&Math.abs(projected.y)<.01,'skater body stays centered through rise and descent');
   assert(view.position.y>subject.y,'camera must not lag below the skater and fill the view with sky');
  }
 }
});
test('ordinary chase framing preserves takeoff heading and high-camera choice',()=>{
 const p=new Vector3(0,2,0),normal=skatingCameraFrame(p,0),high=skatingCameraFrame(p,0,{high:true});
 assert.equal(normal.camera.z,-9.5);assert.equal(normal.target.z,3.3);assert(high.camera.y>normal.camera.y);assert(high.camera.z<normal.camera.z);
});
