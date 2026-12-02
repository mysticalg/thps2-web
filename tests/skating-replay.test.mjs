import test from 'node:test';import assert from 'node:assert/strict';
import {SkatingReplay,skatingSnapshot} from '../dist/skating-replay.js';import {SkaterPhysics,World} from '../dist/physics.js';
test('bounded replay retains recent controls and independent before/after state',()=>{
 const r=new SkatingReplay(3),p=new SkaterPhysics(new World([]));p.position.y=10;
 for(let i=0;i<5;i++){const before=skatingSnapshot(p),input={turn:i/10,push:true,playerName:'must not be captured'};p.step(1/120,input);r.record(input,before,p,1/120);}
 const data=r.export('marseille','test');assert.equal(data.frames.length,3);assert.equal(data.frames[0].input.turn,.2);
 assert(!JSON.stringify(data).includes('must not be captured'));const y=data.frames[0].after.position[1];p.position.y=99;assert.equal(data.frames[0].after.position[1],y);
 assert(data.frames[0].before.position[1]>data.frames[0].after.position[1]);r.clear();assert.equal(r.export('marseille','test').frames.length,0);
});
