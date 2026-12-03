import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Vector3} from '../dist/vendor/three.module.js';
import {SkatingCameraRig} from '../dist/skating-camera.js';
import {World,SkaterPhysics} from '../dist/physics.js';
import {OllieInput} from '../dist/ollie-input.js';
import {skaterRootPosition,skaterSupportUp} from '../dist/skater-orientation.js';
const floor=(a,b)=>a.y>=0&&b.y<=0?a.distanceTo(b)*a.y/(a.y-b.y):Infinity;

test('ordinary jumps clear airborne collision pitch and recover stopped chase framing without a vert guide',()=>{
 for(const hz of [30,60,120])for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const r=new SkatingCameraRig(),reference=new SkatingCameraRig(),p=new Vector3(0,1,0),dt=1/hz,cast=()=>Infinity;
  r.step(p,heading,{dt:0});reference.step(p,heading,{dt:0});
  for(let repeat=0;repeat<3;repeat++){
   for(let i=0;i<hz;i++){
    p.y=1+2*Math.sin(Math.PI*(i+1)/hz);r.step(p,heading,{dt,grounded:false,cast});
   }
   assert.equal(r.collision.angles[2],512,'reproduce the airborne floor-miss branch');
   p.y=1;const before=r.frame().quaternion;
   for(let i=0;i<hz*3;i++){r.step(p,heading,{dt,cast});reference.step(p,heading,{dt,cast});if(i===hz/30-1)assert(before.angleTo(r.frame().quaternion)<.4);}
   assert.equal(r.collision.angles[2],0,'a normal landing must clear the air-only45-degree correction');
   assert(r.frame().quaternion.angleTo(reference.frame().quaternion)<.03);
   assert(r.frame().camera.distanceTo(reference.frame().camera)<.2);
  }
 }
});

test('short hops between camera ticks still latch a landing recovery',()=>{
 const r=new SkatingCameraRig(),p=new Vector3(0,1,0);r.step(p,1,{dt:0});
 r.step(p,1,{dt:1/120,grounded:false});assert.equal(r.airRecoveryPending,true);
 r.step(p,1,{dt:1/120});r.step(p,1,{dt:1/60});assert.equal(r.airRecoveryPending,false);
});

test('a stopped landing after a stance change retains the last travel camera instead of following the board180degrees',()=>{
 const r=new SkatingCameraRig(),reference=new SkatingCameraRig(),p=new Vector3(0,1,0),dt=1/120,cast=()=>Infinity;
 for(const rig of [r,reference])rig.step(p,0,{dt:0});
 for(let i=0;i<120;i++){p.y=1+2*Math.sin(Math.PI*(i+1)/120);r.step(p,Math.PI,{dt,grounded:false,cast});}
 p.y=1;for(let i=0;i<600;i++){r.step(p,Math.PI,{dt,cast});reference.step(p,0,{dt,cast});}
 assert(r.frame().quaternion.angleTo(reference.frame().quaternion)<.03);assert(r.frame().camera.distanceTo(reference.frame().camera)<.2);
});

test('standing Marseille ollies in different headings recover the same camera as uninterrupted ground riding',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision),dt=1/120;
 for(const heading of [0,Math.PI/2,Math.PI]){
  const p=new SkaterPhysics(world),r=new SkatingCameraRig(),reference=new SkatingCameraRig();p.respawn(new Vector3(-49.12,3.3975,74),heading);p.jumpLock=0;
  const options=()=>({dt,up:p.normal,velocity:p.velocity,grounded:p.grounded,guide:p.vertGuide,cast:(a,b)=>world.cameraHit(a,b)});
  const root=()=>skaterRootPosition(p.position,p.normal);r.step(root(),heading,{...options(),dt:0});reference.step(root(),heading,{...options(),dt:0});
  let airborne=false,landed=false,recovery=0;
  for(let i=0;i<900;i++){
   p.step(dt,{jump:i===0});airborne||=!p.grounded;if(airborne&&p.grounded)landed=true;
   r.step(root(),heading,options());
   if(landed){reference.step(root(),heading,options());if(++recovery===600)break;}
  }
  assert(airborne&&landed&&recovery===600);assert.equal(r.airRecoveryPending,false);
  assert(r.frame().quaternion.angleTo(reference.frame().quaternion)<.03,'ordinary Marseille ollie must restore the ground camera');
  assert(r.frame().camera.distanceTo(reference.frame().camera)<.2);
 }
});

test('long vert airs recover the chase side after stopped and slow landings in every heading',()=>{
 for(const hz of [30,60,120])for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const speed of [0,.5]){
  const r=new SkatingCameraRig(),dt=1/hz,p=new Vector3(0,1,0),travel=new Vector3(Math.sin(heading),0,Math.cos(heading));
  for(let i=0;i<hz*2;i++){p.addScaledVector(travel,20*dt);r.step(p,heading,{dt,velocity:travel.clone().multiplyScalar(20),cast:floor});}
  for(let i=0;i<hz*4;i++){
   p.y=1+40*Math.sin(Math.PI*(i+1)/(hz*4));
   r.step(p,heading,{dt,grounded:false,up:new Vector3(0,0,1),guide:{},doingTrick:true,cast:floor});
  }
  assert(r.airRecoveryPending);const before=r.frame().quaternion;
  const reference=new SkatingCameraRig(),velocity=travel.clone().multiplyScalar(speed);reference.step(p,heading,{dt:0});
  for(let i=0;i<hz*5;i++){
   p.addScaledVector(velocity,dt);const options={dt,velocity,cast:floor};r.step(p,heading,options);reference.step(p,heading,options);
   if(i===hz/30-1)assert(before.angleTo(r.frame().quaternion)<.4,'landing eases rather than snapping to chase');
   if(i===hz*3-1)assert(r.frame().quaternion.angleTo(reference.frame().quaternion)<.05,'chase framing must settle within three seconds');
  }
  assert.equal(r.airRecoveryPending,false);assert.equal(r.recovering,false);assert.equal(r.bigAirTimer,0);
  assert(r.frame().quaternion.angleTo(reference.frame().quaternion)<.03,'must recover the ordinary chase angle');
  assert(r.frame().camera.distanceTo(reference.frame().camera)<.2,'must recover the ordinary chase position');
  assert(r.frame().camera.clone().sub(p).dot(travel)<-3,'camera must finish behind the travel heading');
 }
});

test('brief guide loss does not restore ground framing until the skater actually lands',()=>{
 const r=new SkatingCameraRig(),p=new Vector3(0,40,0),up=new Vector3(0,0,1);
 for(let i=0;i<150;i++){p.y+=.1;r.step(p,1,{dt:1/30,grounded:false,up,guide:{},doingTrick:true});}
 const before=r.front.clone();r.step(p,2,{dt:1/30,grounded:false});
 assert.equal(r.airRecoveryPending,true);assert(r.front.distanceTo(before)<1e-10);
 r.step(p,2,{dt:1/30,grounded:false,up,guide:{}});assert.equal(r.airRecoveryPending,true);
 r.step(p,2,{dt:1/30,grinding:true,grounded:false,velocity:new Vector3(8,0,0)});
 assert.equal(r.airRecoveryPending,false);assert(r.front.x>.99,'a rail catch restores the travel frame too');
 r.reset();assert.equal(r.airRecoveryPending,false);
});

test('above-guide Marseille airs return to ordinary chase framing after controlled stationary normal and fakie landings',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const fakie of [false,true]){
  const p=new SkaterPhysics(world),r=new SkatingCameraRig(),jump=new OllieInput(),dt=1/120;
  p.respawn(new Vector3(-49.12083333333334,1,50),0);p.stanceMirrored=fakie;
  let boosted=false,extended=false,landed=false,reference=null,recovery=0;
  for(let i=0;i<1600;i++){
   if(!reference)p.step(dt,jump.update({push:!boosted&&p.position.z<58,crouch:!boosted&&p.position.z<60.8},dt,p.grounded));
   if(p.vertGuide&&!boosted){p.velocity.y=60;boosted=true;}
   extended||=!!p.vertGuide?.extended;
   const up=skaterSupportUp(p,new Vector3(0,1,0)),root=skaterRootPosition(p.position,up),heading=p.heading+(p.speed<0?Math.PI:0);
   const options={dt,up,grounded:p.grounded,velocity:p.velocity,guide:p.vertGuide,cast:(a,b)=>world.cameraHit(a,b),canTilt:(a,b)=>world.cameraHit(a,b)>=a.distanceTo(b)};
   if(boosted&&p.grounded&&!landed){landed=true;reference=new SkatingCameraRig();reference.step(root,Math.PI,{...options,dt:0});}
   r.step(root,heading,options);
   if(reference){reference.step(root,heading,options);if(++recovery>=600)break;
    // The stronger requested downhill pump can start another air. After the
    // genuine above-guide flight, isolate this stationary camera-recovery case.
    p.speed=0;p.velocity.set(0,0,0);
   }
  }
  assert(extended&&landed&&recovery===600,'must test a complete flight above the authored guide');
  assert.equal(r.airRecoveryPending,false);assert.equal(r.bigAirTimer,0);
  assert.equal(r.collision.angles[2],0,'airborne floor-miss pitch must not survive a supported landing');
  assert(r.frame().quaternion.angleTo(reference.frame().quaternion)<.05,'a stopped normal/fakie landing must restore the approach camera, independent of board facing');
  assert(r.frame().camera.distanceTo(reference.frame().camera)<.4);
 }
});
