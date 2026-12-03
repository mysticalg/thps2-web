import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {HangarRules,crossesBox} from '../dist/level-rules.js';import {SCALE} from '../dist/physics.js';import {Vector3,Triangle} from '../dist/vendor/three.module.js';
const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/interactions.json',import.meta.url)));
const faces=JSON.parse(fs.readFileSync(new URL('../dist/assets/hangar.json',import.meta.url))).collision;
function contact(rules,object,{grounded=false,grinding=false,grindName='50-50'}={}){
 const f=faces.find(f=>f.object===object.object),triangle=new Triangle(...['a','b','c'].map(k=>new Vector3(...f[k]).multiplyScalar(SCALE))),center=triangle.getMidpoint(new Vector3()),normal=triangle.getNormal(new Vector3()).multiplyScalar(.5);
 const from=center.clone().sub(normal).toArray(),to=center.clone().add(normal).toArray();
 rules.step(.3,{from,to,speed:15,grounded,grinding,grindName,input:{grind:grinding}});
}
test('all 5 original barrel stacks count once, then award Barrel Hunt',()=>{
 const r=new HangarRules(data,faces);
 for(const c of data.barrelClusters){const p=c.objects[0].position.map(v=>v*SCALE);for(let i=0;i<2;i++)r.step(.1,{from:p,to:p,speed:10,grounded:true,grinding:false,input:{}});}
 assert.equal(r.barrels.size,5);assert.equal(r.events.filter(e=>e.type==='barrel').length,5);assert(r.events.some(e=>e.type==='goal'&&e.id==='barrels'));
});
test('each secret-area mechanism requires an actual rotor grind',()=>{
 const r=new HangarRules(data,faces);
 for(const name of ['helicopter','windTunnel']){
  const p=data.mechanisms[name].triggerObjects[0].position.map(v=>v*SCALE);
  const state={from:p,to:p,speed:12,grounded:false,grinding:false,input:{}};r.step(.1,state);assert(!r.mechanisms.has(name));
  r.step(.1,{...state,input:{grind:true}});assert(!r.mechanisms.has(name));
  r.step(.1,{...state,grinding:true,input:{grind:true}});assert(r.mechanisms.has(name));
 }
 assert.equal(r.events.filter(e=>e.type==='mechanism').length,2);
});
test('the three actual Hangtime polygon pairs require air and a clean bank',()=>{
 const r=new HangarRules(data,faces);
 for(const id of [2701,2709,2710]){
  const gap=data.gaps.find(g=>g.gapId===id);
  contact(r,gap.sourceObjects[0],{grounded:true});contact(r,gap.targetObjects[0],{grounded:true});assert(!r.pendingGaps.has(id));
  contact(r,gap.sourceObjects[0]);contact(r,gap.targetObjects[0]);assert(r.pendingGaps.has(id),id+' must cross actual geometry');
 }
 assert(!r.events.some(e=>e.type==='goal'&&e.id==='hangtime'));r.bank();assert(r.events.some(e=>e.type==='goal'&&e.id==='hangtime'));
});
test('bailing invalidates pending gap credit',()=>{
 const r=new HangarRules(data,faces),g=data.gaps.find(g=>g.gapId===2701);contact(r,g.sourceObjects[0]);contact(r,g.targetObjects[0]);assert(r.pendingGaps.has(2701));r.clearAttempt();r.bank();assert(r.landedGaps.has(2701),'discovery survives a failed attempt');assert.equal(r.career.groupMask,0,'unbanked objective candidate is discarded');
});
test('Nosegrind over pipe requires the actual grind pair and a matching banked queue entry',()=>{
 for(const name of ['50-50','Nosegrind','FS Fakie Nosegrind']){
  const r=new HangarRules(data,faces),g=data.gaps.find(g=>g.gapId===2702);
  contact(r,g.sourceObjects[0],{grinding:true,grindName:'50-50'});contact(r,g.targetObjects[0],{grinding:true,grindName:'50-50'});r.bank([name]);
  assert.equal(r.events.some(e=>e.type==='goal'&&e.id==='nosegrind'),name.includes('Nosegrind'));
 }
});
test('swept trigger catches fast crossings and rejects a miss',()=>{
 const b=[[0,0,0],[80,80,0]];assert(crossesBox([.5,.5,-5],[.5,.5,5],b));assert(!crossesBox([5,.5,-5],[5,.5,5],b));
});
