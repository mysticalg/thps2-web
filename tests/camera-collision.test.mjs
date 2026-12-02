import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Vector3,Quaternion} from '../dist/vendor/three.module.js';
import {CameraCollision} from '../dist/camera-collision.js';
const captured=JSON.parse(fs.readFileSync(new URL('./retail-camera-collision-evidence.json',import.meta.url))),unit=1/80;
const fromSource=p=>new Vector3(p[0]*unit,-p[1]*unit,p[2]*unit),flat=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI);
for(const fixture of captured.cases)test('retail collision response: '+fixture.name,()=>{
 const collision=new CameraCollision();collision.index=fixture.index;collision.cycle=1;
 collision.angles=[...(fixture.angles||[0,0,0,0])];collision.previous=[...collision.angles];
 for(const expected of fixture.outputs){
  let query=0;
  const desired=flat.clone().multiply(new Quaternion(...(fixture.desired||[0,0,0,4096]).map(n=>n/4096)).normalize().conjugate());
  const actual=collision.react(desired,{boom:fromSource([0,-200,-386]),tripod:new Vector3(),oldTripod:fromSource([0,0,-1]),orientation:flat,distance:386,mph:fixture.speed??20,airborne:fixture.state===1||fixture.state===2,tagged:!!fixture.tagged,grinding:fixture.state===4,bigAirTimer:fixture.bigAirTimer||0,cast:(from,to)=>{
   const reference=expected.queries[query++];assert(reference,'unexpected camera ray');
   assert(from.distanceTo(fromSource(reference.start))<1e-7,'ray start must match original MIPS');assert(to.distanceTo(fromSource(reference.end))<1e-7,'ray end must match original MIPS');
   assert.equal(Math.max(1,Math.floor(from.distanceTo(to)/unit+1e-7)),reference.length);
   return reference.distance===null?Infinity:reference.distance*unit;
  }});
  assert.equal(query,expected.queries.length);assert.equal(collision.index,expected.index);
  assert.deepEqual(collision.angles,expected.angles);assert.deepEqual(collision.previous,expected.previous);assert.equal(collision.down,expected.down);assert.equal(!!collision.stopped,expected.stoppedValid);
  const source=new Quaternion(...expected.desired.map(n=>n/4096)).normalize(),orientation=flat.clone().multiply(source.conjugate());
  assert(actual.angleTo(orientation)<.003,'float orientation must agree with the original fixed-point response');
 }
});
