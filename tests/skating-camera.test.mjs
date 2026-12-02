import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Vector3,PerspectiveCamera} from '../dist/vendor/three.module.js';
import {SkatingCameraRig,CAMERA_PRESETS,decompiledCameraFov,constrainSkatingCamera,resolveCameraVisibility} from '../dist/skating-camera.js';
import {World,SkaterPhysics} from '../dist/physics.js';
import {OllieInput} from '../dist/ollie-input.js';
import {skaterOrientation,skaterRootPosition} from '../dist/skater-orientation.js';
import {samplePose} from '../dist/skater-pose.js';
const evidence=JSON.parse(fs.readFileSync(new URL('./camera-source-evidence.json',import.meta.url)));
const forward=q=>new Vector3(0,0,-1).applyQuaternion(q),close=(a,b,tolerance=1e-5)=>assert(a.distanceTo(new Vector3(...b))<tolerance,JSON.stringify({actual:a.toArray(),expected:b}));
function approach(){const r=new SkatingCameraRig(),p=new Vector3();r.step(p,0,{dt:0});for(let i=0;i<60;i++){p.z+=20/30;r.step(p,0,{dt:1/30,velocity:new Vector3(0,0,20)});}return {r,p};}
test('camera presets match the values extracted from the supplied retail executable',()=>{
 for(const [key,index] of [['normal',2],['high',1]]){const p=evidence.presets[index];assert.deepEqual(CAMERA_PRESETS[key],{yOffset:p.yOffset,pitch:p.pitch,distance:p.distance});}
 assert.equal(evidence.matchedFunctions.length,4);assert(evidence.matchedFunctions.every(f=>f.match===100));
});
test('rest camera rotates its local height offset with the recovered orientation',()=>{
 for(const [high,name] of [[false,'default-rest'],[true,'far-rest']]){
  const r=new SkatingCameraRig();r.step(new Vector3(),0,{dt:0,high});const f=r.frame(),reference=evidence.fixtures.find(f=>f.name===name);
  close(f.camera,reference.offset);close(forward(f.quaternion),reference.forward);
 }
});
test('vert camera converges to the decompiled ramp-relative pose with and without a trick',()=>{
 for(const trick of [false,true])for(const spin of [false,true]){
  const {r,p}=approach();assert.equal(r.mph,32);assert.equal(r.speedLag,513);
  for(let i=0;i<360;i++){p.y+=20/30;r.step(p,spin?i/10:0,{dt:1/30,grounded:false,up:new Vector3(0,0,1),guide:{},velocity:new Vector3(0,20,0),doingTrick:trick});}
  const f=r.frame(),reference=evidence.fixtures.find(f=>f.name===(trick?'guided-trick':'guided-no-trick'));
  close(f.camera.sub(r.tripod),reference.offset);close(forward(f.quaternion),reference.forward);assert.equal(r.bigAirMph,trick?30:0);
 }
});
test('the recovered 450-unit tilt requires a clear probe of the base camera distance',()=>{
 const {r,p}=approach();let probes=0;
 for(let i=0;i<360;i++){p.y+=20/30;r.step(p,0,{dt:1/30,grounded:false,up:new Vector3(0,0,1),guide:{},doingTrick:true,canTilt:(a,b)=>{probes++;assert(Math.abs(a.distanceTo(b)-386/80)<1e-8);return false;}});}
 assert(probes>300);close(forward(r.frame().quaternion),[0,-1,0]);
});
test('seven-tick big-air offset and its exit use the recovered saturated branch and decay',()=>{
 const {r,p}=approach(),step=guide=>{p.y+=20/30;r.step(p,0,{dt:1/30,grounded:false,up:guide?new Vector3(0,0,1):new Vector3(0,1,0),guide:guide?{}:null,doingTrick:guide});};
 for(let i=0;i<8;i++)step(true);
 const f=r.frame(),local=f.camera.sub(r.tripod).applyQuaternion(f.quaternion.clone().invert()),ref=evidence.fixtures.find(f=>f.name==='guided-trick');
 assert(Math.abs(local.z-ref.distance/80)<1e-8);assert(Math.abs(local.y+ref.yOffset/80)<1e-8);assert.equal(r.bigAirTimer,8);
 for(let i=0;i<8;i++)step(false);assert.equal(r.bigAirTimer,0);assert.equal(r.bigAirEndTimer,0);
});
test('the original 30Hz camera filters run on the physics clock independently of rendering',()=>{
 const a=new SkatingCameraRig(),b=new SkatingCameraRig();for(const r of [a,b])r.step(new Vector3(),0,{dt:0});
 for(let i=1;i<=240;i++){
  const p=new Vector3(0,0,i*20/120);b.step(p,0,{dt:1/120,velocity:new Vector3(0,0,20)});
  if(i%4===0)a.step(p,0,{dt:1/30,velocity:new Vector3(0,0,20)});
 }
 close(a.frame().camera,b.frame().camera.toArray(),1e-10);assert(a.frame().quaternion.angleTo(b.frame().quaternion)<1e-7);
});
test('projection preserves the recovered 320x240 coverage when the browser is portrait',()=>{
 const base=decompiledCameraFov(4/3)*Math.PI/180;assert(Math.abs(base-2*Math.atan(120/192))<1e-10);
 const aspect=700/1300,portrait=decompiledCameraFov(aspect)*Math.PI/180;
 assert(Math.abs(Math.tan(portrait/2)*aspect-Math.tan(base/2)*4/3)<1e-10);assert(portrait>base);
});
test('close camera obstructions cannot force the camera past the wall',()=>{
 const origin=new Vector3(0,2,0),camera=new Vector3(0,4,-10);constrainSkatingCamera(camera,origin,.6);assert(camera.distanceTo(origin)<.31);
});
test('original Marseille air and fakie return keep recovered camera state finite through ascent and landing',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const fakie of [false,true]){
  const p=new SkaterPhysics(world),r=new SkatingCameraRig();p.respawn(new Vector3(-49.12083333333334,3.3975,77.05),Math.PI);
  let guided=false,falling=false,airFrames=0;
  for(let i=0;i<720;i++){
   if(fakie&&p.position.z<=67.05&&p.speed>0){p.heading=0;p.speed=-p.speed;}
   p.step(1/120,{push:p.position.z>67.05});
   const guide=p.vertGuide,up=p.grounded?p.normal:guide?.normal||new Vector3(0,1,0);r.step(skaterRootPosition(p.position,up),Math.PI,{up,grounded:p.grounded,velocity:p.velocity,guide,doingTrick:!!guide&&p.airtime>.3,cast:(a,b)=>world.cameraHit(a,b),canTilt:(a,b)=>world.cameraHit(a,b)>=a.distanceTo(b)});
   guided||=!!guide;if(!p.grounded){airFrames++;falling||=p.velocity.y<0;}
   const f=r.frame(true);assert(f.camera.toArray().every(Number.isFinite));assert(f.quaternion.toArray().every(Number.isFinite));assert(Math.abs(f.quaternion.length()-1)<1e-8);
   if(guided&&falling&&p.grounded)break;
  }
  assert(guided);assert(falling);assert(airFrames>40);assert(p.grounded);
 }
});
test('the original skater mesh fits the recovered camera at a charged Marseille air apex in normal and fakie',()=>{
 const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+name+'.json',import.meta.url))),world=new World(read('marseille').collision),rig=read('skater-animation-rig'),clip=read('animations').clips.find(c=>c.name==='air'),pose=samplePose(clip,.2);
 for(const fakie of [false,true])for(const high of [false,true]){
  const p=new SkaterPhysics(world),r=new SkatingCameraRig(),jump=new OllieInput(),up=new Vector3(0,1,0);p.respawn(new Vector3(-49.12083333333334,3.3975,77.05),Math.PI);let apex=null,launchY=null,boosted=false;
  for(let i=0;i<720;i++){
   if(fakie&&p.position.z<=67.05&&p.speed>0){p.heading=0;p.speed=-p.speed;}
   p.step(1/120,jump.update({push:p.position.z>67.05,crouch:p.position.z>63.05},1/120,p.grounded));const guide=p.vertGuide;
   if(high&&guide&&!boosted){p.velocity.y=60;boosted=true;}
   up.lerp(p.grounded?p.normal:guide?.normal||new Vector3(0,1,0),1-Math.exp(-14/120)).normalize();
   if(!p.grounded&&launchY===null)launchY=p.position.y;
   const cameraUp=p.grounded?p.normal:guide?.normal||new Vector3(0,1,0);
   r.step(skaterRootPosition(p.position,cameraUp),Math.PI,{up:cameraUp,grounded:p.grounded,velocity:p.velocity,guide,doingTrick:!!guide&&p.airtime>.1&&p.airtime<.7,cast:(a,b)=>world.cameraHit(a,b),canTilt:(a,b)=>world.cameraHit(a,b)>=a.distanceTo(b)});
   if(!p.grounded&&(!apex||p.position.y>apex.p.y)){
    const view=r.frame(true),body=skaterRootPosition(p.position,up);resolveCameraVisibility(view,body,(a,b)=>world.cameraBlocker(a,b));
    apex={p:p.position.clone(),up:up.clone(),heading:p.heading,guideHeading:guide?.heading??null,extended:!!guide?.extended,view};
   }
   if(apex&&p.grounded)break;
  }
  assert(apex&&apex.p.y>launchY+2,'charged air must rise visibly above its takeoff');if(high){assert(apex.extended);assert(apex.p.y>40);}const orientation=skaterOrientation(apex.up,apex.heading,apex.guideHeading),origin=skaterRootPosition(apex.p,apex.up),vertices=[];
  for(const mesh of rig.meshes)for(let i=0;i<mesh.joints.length;i++){
   const a=pose[mesh.joints[i]],v=mesh.localPositions.slice(i*3,i*3+3);
   vertices.push(new Vector3(a[0]*v[0]+a[1]*v[1]+a[2]*v[2]+a[9],a[3]*v[0]+a[4]*v[1]+a[5]*v[2]+a[10],a[6]*v[0]+a[7]*v[1]+a[8]*v[2]+a[11]).multiplyScalar(1/80).applyQuaternion(orientation).add(origin));
  }
  for(const aspect of [4/3,700/1300]){
   const view=new PerspectiveCamera(decompiledCameraFov(aspect),aspect,.12,600);view.position.copy(apex.view.camera);view.quaternion.copy(apex.view.quaternion);view.updateMatrixWorld(true);
   for(const vertex of vertices){const p=vertex.clone().project(view);assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z>-1&&p.z<1,'the complete recovered mesh must fit in the air view');}
   for(const vertex of vertices)assert.equal(world.cameraBlocker(vertex,view.position),null,'the original park must not obscure the air pose');
  }
 }
});
