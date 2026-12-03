import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {advanceFreeAir} from '../dist/free-air.js';import {AIR_GRAVITY} from '../dist/skating-constants.js';import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),e=read('./retail-free-air-evidence.json'),position=v=>new Vector3(v[0],-v[1],v[2]).multiplyScalar(1/(4096*80)),velocity=v=>position(v).multiplyScalar(30);
const close=(a,b,label)=>assert(a.distanceTo(b)<1e-8,label+': '+a.toArray()+' / '+b.toArray());
test('ordinary free flight passes through all225 executed retail position and velocity frames at30/60/120Hz',()=>{
 assert.equal(e.retailExeSha256,read('../dist/assets/level-career.json').retailExeSha256);let n=0;
 for(const c of e.cases)for(const hz of [30,60,120]){const p=position(c.initial),v=velocity(c.velocity);for(const row of c.frames){for(let i=0;i<hz/30;i++)advanceFreeAir(p,v,1/hz,AIR_GRAVITY);close(p,position(row.position),c.kind+' '+hz+' position');close(v,velocity(row.velocity),c.kind+' '+hz+' velocity');assert.deepEqual(row.acceleration,[0,13000,0]);n++;}}assert.equal(n,675);
});
test('actual physics free-flight path matches the retail frame contracts for launch, fall and descent',()=>{
 for(const c of e.cases){const p=new SkaterPhysics(new World([]));p.position.copy(position(c.initial));p.velocity.copy(velocity(c.velocity));p.grounded=false;p.jumpLock=.2;
  for(const row of c.frames){for(let i=0;i<4;i++)p.step(1/120,{spinRate:0});close(p.position,position(row.position),c.kind+' body position');close(p.velocity,velocity(row.velocity),c.kind+' body velocity');assert(!p.grounded);assert(!p.vertGuide);}
 }
});
