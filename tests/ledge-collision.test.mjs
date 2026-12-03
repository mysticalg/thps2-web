import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)}),top=[face([0,1,-5],[0,1,5],[5,1,5]),face([0,1,-5],[5,1,5],[5,1,-5])];
test('descending over a ledge corner catches the tread even when the old wheel skin starts just below its plane',()=>{
 const world=new World(top),hit=world.landing(new Vector3(-.1,1.04,0),new Vector3(.1,.94,0));assert(hit);assert.equal(hit.point.y,1);
});
test('a low stair riser blocks airborne wheels instead of letting the skater fall under its tread',()=>{
 const world=new World([...top,face([0,0,-5],[0,1,-5],[0,1,5]),face([0,0,-5],[0,1,5],[0,0,5])].map(f=>({...f,a:f.a.map((v,i)=>i===1?v*.25:v),b:f.b.map((v,i)=>i===1?v*.25:v),c:f.c.map((v,i)=>i===1?v*.25:v)}))),p=new SkaterPhysics(world);p.position.set(-.6,.05,0);p.velocity.set(15,0,0);p.heading=Math.PI/2;p.grounded=false;
 for(let i=0;i<12;i++)p.step(1/120,{});assert(p.position.x<-.3,'wheels must remain on the approach side until the ollie clears the step');
});
test('the ledge recovery cannot pull a skater through the underside of a high platform',()=>{
 const world=new World(top);assert.equal(world.landing(new Vector3(.2,-.1,0),new Vector3(.3,-.2,0)),null);assert.equal(world.landing(new Vector3(.2,.5,0),new Vector3(.3,.6,0)),null);
});

test('the nine tread corners beside Marseille’s starting stairs catch descending wheels',()=>{
 const fixture=JSON.parse(fs.readFileSync(new URL('marseille-start-stairs.json',import.meta.url))),world=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision);
 assert.equal(fixture.cases.length,9);
 for(const c of fixture.cases){const hit=world.landing(new Vector3(...c.from),new Vector3(...c.to));assert(hit,JSON.stringify(c.point));assert.equal(hit.face.object,c.collisionObject);assert.equal(hit.face.surface&3,0);assert(Math.abs(hit.point.y-c.point[1])<1e-6);}
});
