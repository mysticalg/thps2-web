import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {buildRailSegments} from '../dist/rails.js';import {grindDropInContact} from '../dist/grind-drop-in.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32}),ramp=[face([-10,5,0],[10,5,0],[10,0,5]),face([-10,5,0],[10,0,5],[-10,0,5]),face([-10,5,-10],[10,5,-10],[10,5,0]),face([-10,5,-10],[10,5,0],[-10,5,0]),face([-10,0,5],[10,0,5],[10,0,20]),face([-10,0,5],[10,0,20],[-10,0,20])];
function skater(world,rail,sign,facing){const p=new SkaterPhysics(world,[rail]);p.position.copy(rail.a).lerp(rail.b,.5).add(new Vector3(0,.12,0));p.grind={rail,sign,facing,t:.5,speed:14,length:rail.a.distanceTo(rail.b)};return p;}
test('720 held entry pointing cannot automatically steer off a curving rail, while a new pointing direction can turn in',()=>{
 const rail={a:new Vector3(-10,5,0),b:new Vector3(10,5,0),id:'test'},p=skater(new World(ramp),rail,1,1);let attempts=0;p.tryGrindDropIn=()=>{attempts++;return false;};p.step(1/120,{absolute:true,grind:true,aimHeading:Math.PI/2});p.grind.rail={...rail,a:new Vector3(0,5,-10),b:new Vector3(0,5,10)};p.step(1/120,{absolute:true,grind:true,aimHeading:Math.PI/2});assert.equal(attempts,0);p.step(1/120,{absolute:true,grind:true,aimHeading:Math.PI/2+.3});assert.equal(attempts,1);
});
test('direct inward steering drops from coping with no balance wait and retains its pointing state in replay',async()=>{
 const {skatingSnapshot,verifySkatingFrame}=await import('../dist/skating-replay.js');for(const absolute of [false,true]){const w=new World(ramp),rail={a:new Vector3(-10,5,0),b:new Vector3(10,5,0),id:'test'},p=skater(w,rail,1,1);p.step(1/120,{absolute,grind:true,aimHeading:absolute?Math.PI/2:undefined});p.events.length=0;const before=skatingSnapshot(p),input=absolute?{absolute,grind:true,aimHeading:0}:{grind:true,turn:1};p.step(1/120,input);assert(!p.grind&&p.grounded);assert(p.events.includes('grind-drop-in'));assert(verifySkatingFrame(new SkaterPhysics(new World(ramp),[rail]),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);}
});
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

test('720 pointing memory survives connected rail traversal so a new inward point exits immediately',()=>{
 const rail={a:new Vector3(-10,5,0),b:new Vector3(0,5,0),chain:1},next={a:rail.b.clone(),b:new Vector3(10,5,0),chain:1},p=skater(new World(ramp),rail,1,1);p.rails.push(next);p.grind.t=.999;p.grind.exitAim=Math.PI/2;p.step(1/120,{absolute:true,grind:true,aimHeading:Math.PI/2});assert.equal(p.grind.rail,next);assert.equal(p.grind.exitAim,Math.PI/2);p.step(1/120,{absolute:true,grind:true,aimHeading:0});assert(!p.grind&&p.grounded);assert(p.events.includes('grind-drop-in'));
});

test('rounded Marseille coping missed by downward probes rolls down with Grind and steering continuously held',async()=>{
 const {cachedRampGeometry}=await import('../dist/curved-ramps.js'),read=n=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+n+'.json',import.meta.url))),rounded=cachedRampGeometry(read('marseille'),read('marseille-curved')),w=new World(rounded.collision),rails=rounded.curve.rails(buildRailSegments(read('marseille-triggers').rails));
 for(const id of ['6:156','5:6','5:402'])for(const sign of [-1,1])for(const facing of [-1,1])for(const absolute of [false,true]){
  const rail=rails.find(r=>r.id===id),p=skater(w,rail,sign,facing),axis=-sign*facing,travel=rail.b.clone().sub(rail.a).normalize().multiplyScalar(sign),side=travel.clone().cross(new Vector3(0,1,0)).multiplyScalar(-sign);p.grind.exitAim=Math.atan2(travel.x,travel.z);const input={absolute,grind:true,turn:axis,balance:axis,...(absolute?{aimHeading:Math.atan2(side.x,side.z)}:{})},start=p.position.clone();
  for(let tick=0;tick<42;tick++){p.step(1/120,input);assert(p.grounded&&!p.grind,'rolling contact '+JSON.stringify({id,sign,facing,absolute,tick,p:p.position.toArray(),v:p.velocity.toArray()}));assert(!p.vertGuide);assert(!p.events.includes('ollie'));assert(!p.events.includes('bail'));assert(p.position.y<=start.y+.01);}
  assert(p.position.y<start.y-.5);
 }
});
