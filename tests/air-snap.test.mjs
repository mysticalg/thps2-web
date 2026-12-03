import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {retailArcCos,retailAirSnapAngle,retailAirSnapDot,retailAirSnap,guideAirSnap} from '../dist/air-snap.js';
const e=JSON.parse(fs.readFileSync(new URL('retail-air-snap-evidence.json',import.meta.url)));
test('every8193 native fixed cosine input retains the original search ties rather than floating acos',()=>{
 assert.equal(e.retailExeSha256,JSON.parse(fs.readFileSync(new URL('retail-jump-evidence.json',import.meta.url))).retailExeSha256);assert.equal(e.arcCos.length,8193);for(let d=-4096;d<=4096;d++)assert.equal(retailArcCos(d),e.arcCos[d+4096],String(d));
});
test('native air snap captures retain sign reset, tiny-angle accumulation and strict release threshold',()=>{
 for(const row of e.angles)assert.deepEqual(retailAirSnapAngle(row.total,row.angle),row.after,JSON.stringify(row));for(const row of e.gates)assert.deepEqual(retailAirSnapDot(row.total,row.dot),row.after,JSON.stringify(row));
});
test('actual normalized velocity and normal kernels feed the original snap owner',()=>{
 for(const row of e.motion)assert.deepEqual(retailAirSnap(row.total,row.velocity,row.normal),{total:row.after.total,release:row.after.release},JSON.stringify(row));
});

import {guideFacingHeading} from '../dist/skater-orientation.js';import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skatingSnapshot,restoreSkatingSnapshot} from '../dist/skating-replay.js';
const face=(a,b,c,flags=128,surface=64)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),flags,surface});
function curvedGuide(){
 const points=Array.from({length:7},(_,i)=>[3*Math.cos(i*Math.PI/6),0,3*Math.sin(i*Math.PI/6)]),faces=[];
 for(let i=0;i<6;i++){const a=points[i],b=points[i+1],at=[a[0],100,a[2]],bt=[b[0],100,b[2]];faces.push(face(a,at,b),face(b,at,bt));}
 const w=new World(faces),p=new SkaterPhysics(w),f=w.faces[0],mid=new Vector3(...points[0]).lerp(new Vector3(...points[1]),.5);mid.y=50;p.position.copy(mid).addScaledVector(f.normal,.04);p.velocity.copy(new Vector3(...points[1]).sub(new Vector3(...points[0])).normalize()).multiplyScalar(12);p.velocity.y=3;p.speed=p.velocity.length();p.normal.copy(f.normal);p.heading=Math.atan2(p.velocity.x,p.velocity.z);p.vertGuide={face:f,normal:f.normal.clone(),point:mid.clone(),heading:guideFacingHeading(f.normal,p.heading,p.velocity.clone().normalize())};p.guideEligible=true;return p;
}
test('a convex guide releases a wide air at the native snap limit without rotating away its outgoing momentum at30,60 and120Hz',()=>{
 for(const absolute of [false,true])for(const dt of [1/30,1/60,1/120]){const p=curvedGuide();let released=false;
  for(let tick=0;tick<150;tick++){const before=p.velocity.clone();p.step(dt,{absolute,aimHeading:absolute?p.heading:undefined});if(!p.vertGuide){released=true;assert(p.airSnapTotal< -1024,'exit must come from the native snap owner, not missing support');assert.equal(p.velocity.x,before.x);assert.equal(p.velocity.z,before.z);assert(p.velocity.y<before.y,'gravity continues without an upward impulse at release');assert(Math.hypot(p.velocity.x,p.velocity.z)>11);assert(p.position.x< -1.4&&p.position.x> -2,'same guide panel at every cadence');const outgoing=p.velocity.clone();p.step(dt,{absolute,aimHeading:absolute?p.heading:undefined});assert(!p.vertGuide);assert.equal(p.velocity.x,outgoing.x);assert.equal(p.velocity.z,outgoing.z);break;}}
  assert(released);
 }
});
test('grounding and respawn clear the native snap counter, while ordinary airborne frames preserve it',()=>{
 const w=new World([face([-10,0,-10],[-10,0,10],[10,0,10],0,0),face([-10,0,-10],[10,0,10],[10,0,-10],0,0)]),p=new SkaterPhysics(w);
 for(const row of e.resets.filter(r=>r.state===0)){p.respawn(new Vector3(0,.06,0));p.airSnapTotal=row.total;p.step(1/120,{});assert.equal(p.airSnapTotal,row.after.total);}
 p.grounded=false;p.position.y=100;p.airSnapTotal=-900;p.velocity.set(1,0,0);p.step(1/120,{});assert.equal(p.airSnapTotal,-900);p.respawn(new Vector3(0,.06,0));assert.equal(p.airSnapTotal,0);
});
test('a replay round trip preserves a partially accumulated curved-air snap and its exit frame',()=>{
 const p=curvedGuide();for(let i=0;i<30;i++)p.step(1/120,{});assert(p.vertGuide&&p.airSnapTotal<0);const state=skatingSnapshot(p),copy=curvedGuide();restoreSkatingSnapshot(copy,state);assert.equal(copy.airSnapTotal,p.airSnapTotal);
 for(let i=0;i<60;i++){p.step(1/120,{});copy.step(1/120,{});assert.deepEqual(skatingSnapshot(copy),skatingSnapshot(p));if(!p.vertGuide){assert(!copy.vertGuide);break;}}
});

test('an already airborne shallow Marseille coping pass exits the over-bending original curtain and lands on solid support',()=>{
 const w=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision),f=w.faces[34],center=f.triangle.getMidpoint(new Vector3());assert.equal(f.object,3);assert(center.distanceTo(new Vector3(-97.175,14.670833333333334,64.17083333333332))<1e-8);center.y=f.minY+.25;
 for(const absolute of [false,true]){const p=new SkaterPhysics(w),n=f.normal.clone(),across=new Vector3(-n.z,0,n.x);p.position.copy(center).addScaledVector(n,.04);p.velocity.copy(across).multiplyScalar(24);p.velocity.y=3;p.speed=p.velocity.length();p.normal.copy(n);p.heading=Math.atan2(across.x,across.z);p.vertGuide={face:f,point:center.clone(),normal:n,heading:guideFacingHeading(n,p.heading,p.velocity.clone().normalize())};p.guideEligible=true;let released=false,landed=false;
  for(let tick=0;tick<360;tick++){const before=p.velocity.clone(),guided=!!p.vertGuide;p.step(1/120,{absolute,aimHeading:absolute?p.heading:undefined});if(guided&&!p.vertGuide&&p.airSnapTotal< -1024){assert.equal(p.velocity.x,before.x);assert.equal(p.velocity.z,before.z);assert(!p.grounded);assert(p.position.y>3.3&&p.position.y<4);released=true;}if(p.grounded){assert(released,'the tested pass must reach the native release before landing');assert.equal(p.groundFace.surface&3,0);landed=true;break;}}assert(released&&landed);assert(!p.events.includes('bail'));}
});

test('Marseille uses authored PSX guide normals for snap lookup while retaining geometric support normals',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),report=JSON.parse(fs.readFileSync(new URL('../tools/marseille-guide-normals-302.json',import.meta.url)));assert.equal(report.polygons,123);assert.equal(report.triangles,246);assert.equal(report.faces.length,246);assert(report.minDerivedNormalDot>.9995);
 for(const row of report.faces){const f=data.collision[row.collisionIndex];assert.equal(f.object,row.object);assert(f.flags&128&&f.surface&64);assert.deepEqual(f.nativeGuideNormal,row.normal);}assert.equal(data.collision.filter(f=>f.nativeGuideNormal).length,246);
 for(const row of e.motion.slice(100)){const v=new Vector3(row.velocity[0],-row.velocity[1],row.velocity[2]).multiplyScalar(30/(4096*80));assert.deepEqual(guideAirSnap(row.total,v,new Vector3(0,1,0),row.normal),{total:row.after.total,release:row.after.release});}
});
