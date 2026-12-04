import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {buildRailSegments} from '../dist/rails.js';import {grindDropInContact} from '../dist/grind-drop-in.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32}),ramp=[face([-10,5,0],[10,5,0],[10,0,5]),face([-10,5,0],[10,0,5],[-10,0,5]),face([-10,5,-10],[10,5,-10],[10,5,0]),face([-10,5,-10],[10,5,0],[-10,5,0]),face([-10,0,5],[10,0,5],[10,0,20]),face([-10,0,5],[10,0,20],[-10,0,20])];
function skater(world,rail,sign,facing){const p=new SkaterPhysics(world,[rail]);p.position.copy(rail.a).lerp(rail.b,.5).add(new Vector3(0,.12,0));p.grind={rail,sign,facing,t:.5,speed:14,length:rail.a.distanceTo(rail.b)};return p;}
test('reinforced inward overflow finds a descending ramp while outward drift and neutral overflow keep their bail outcome',()=>{
 const w=new World(ramp),rail={a:new Vector3(-10,5,0),b:new Vector3(10,5,0),id:'test'};
 for(const sign of [-1,1])for(const facing of [-1,1]){const p=skater(w,rail,sign,facing),lean=4500*sign,contact=grindDropInContact(p,lean,sign*facing);assert(contact);assert(contact.velocity.y<0&&contact.velocity.z>0);assert(Math.abs(contact.velocity.length()-14)<1e-8);assert(contact.point.distanceTo(new Vector3(0,5,0))<.01);assert(!grindDropInContact(p,-lean,-sign*facing));assert(!grindDropInContact(p,lean,0));assert(!grindDropInContact(p,lean,-sign*facing));assert(p.grind,'contact selection must not mutate state');}
});
test('both directions and facings of actual Marseille coping select the bowl side without teleporting below the ramp',()=>{
 const d=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),trg=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille-triggers.json',import.meta.url))),w=new World(d.collision),rail=buildRailSegments(trg.rails).find(r=>r.id==='4:402');assert(rail);
 for(const sign of [-1,1])for(const facing of [-1,1]){const p=skater(w,rail,sign,facing),contact=grindDropInContact(p,-4500*sign,-sign*facing);assert(contact);assert(contact.velocity.y<0&&contact.velocity.z<0);assert(contact.point.distanceTo(p.position)<.4);assert(contact.normal.y>.13&&contact.normal.y<.5);assert(!grindDropInContact(p,4500*sign,sign*facing));}
});

test('physical drop-in seats wheels on the ramp and keeps downward tangent motion through return to the bowl',()=>{
 const w=new World(ramp),rail={a:new Vector3(-10,5,0),b:new Vector3(10,5,0),id:'test'};
 for(const sign of [-1,1])for(const facing of [-1,1])for(const absolute of [false,true]){const p=skater(w,rail,sign,facing),before=p.position.clone();assert(p.tryGrindDropIn(4500*sign,sign*facing,{absolute}));assert(!p.grind&&p.grounded);assert(p.position.distanceTo(before)<.3);assert(p.velocity.y<0&&p.velocity.z>0);assert(Math.abs(p.velocity.dot(p.normal))<1e-8);assert(!p.vertGuide);for(let i=0;i<50;i++){p.step(1/120,{absolute,grind:true});assert(!p.grind,'held Grind cannot recatch the coping during an intentional drop-in');}assert(p.grounded);assert(p.position.y<before.y-.5);}
});
