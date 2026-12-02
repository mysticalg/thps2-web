import test from 'node:test';import assert from 'node:assert/strict';
import {SkatingReplay,skatingSnapshot} from '../dist/skating-replay.js';import {SkaterPhysics,World} from '../dist/physics.js';
import {verifySkatingFrame} from '../dist/skating-replay.js';import fs from 'node:fs';import {Vector3} from '../dist/vendor/three.module.js';
test('captured original Marseille approach and guided air reproduce each physics step',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),p=new SkaterPhysics(new World(data.collision)),r=new SkatingReplay();
 p.respawn(new Vector3(-49.12083333333334,3.3975,77.05),Math.PI);
 let guided=false;for(let i=0;i<500;i++){
  const input={turn:0,push:p.position.z>67.05},before=skatingSnapshot(p);p.events.length=0;p.step(1/120,input);guided||=!!p.vertGuide;r.record(input,before,p,1/120);
 }
 assert(guided);const frames=r.export('marseille','test').frames,q=new SkaterPhysics(new World(data.collision));
 for(const frame of frames)assert(verifySkatingFrame(q,frame).matches);
 const changed=structuredClone(frames[100]);changed.after.position[1]+=1;assert(!verifySkatingFrame(q,changed).matches,'verifier must detect a changed trajectory');
});
test('bounded replay retains recent controls and independent before/after state',()=>{
 const r=new SkatingReplay(3),p=new SkaterPhysics(new World([]));p.position.y=10;
 for(let i=0;i<5;i++){const before=skatingSnapshot(p),input={turn:i/10,push:true,playerName:'must not be captured'};p.step(1/120,input);r.record(input,before,p,1/120);}
 const data=r.export('marseille','test');assert.equal(data.frames.length,3);assert.equal(data.frames[0].input.turn,.2);
 assert(!JSON.stringify(data).includes('must not be captured'));const y=data.frames[0].after.position[1];p.position.y=99;assert.equal(data.frames[0].after.position[1],y);
 assert(data.frames[0].before.position[1]>data.frames[0].after.position[1]);r.clear();assert.equal(r.export('marseille','test').frames.length,0);
});
