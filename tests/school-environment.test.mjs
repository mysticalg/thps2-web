import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {visibilityFlags,SchoolClockScript,SchoolEnvironment,schoolVisibilityPartitions} from '../dist/school-environment.js';
import {SchoolRules} from '../dist/school-rules.js';import {levelSurfaces} from '../dist/render-surfaces.js';import {batchParkSurfaces} from '../dist/park-batches.js';import {HD_ATLAS_REGIONS} from '../dist/hd-park.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url))),evidence=read('tests/retail-school-environment-evidence.json'),data=read('dist/assets/school-ii-mechanisms.json'),world=read('dist/assets/school-ii.json');
test('retail item visibility agrees on inclusive bounds, native outside selection, region usability and split-screen masks',()=>{
 for(const row of evidence.visibility)assert.equal(visibilityFlags(row.position,[-3,-4,-5],[7,8,9],{...row,mech:0x80180000}),row.result,JSON.stringify(row));
});
test('native collision preprocessing rejects fully hidden items and dead items',()=>{
 for(const row of evidence.collision)assert.equal((row.flags&0x41)!==0x41&&!(row.flags&0x20),row.eligible);
});
test('the authored School II bell clock words match every cursor, wait, active state and output across3020 native AI ticks',()=>{
 assert.equal(data.sourceSha256,evidence.sourceSha256);assert.equal(data.retailExeSha256,evidence.retailExeSha256);
 for(const spec of evidence.scripts){const words=data.startupScripts.find(s=>s.node===spec.node).words;assert.deepEqual(words,spec.words);const script=new SchoolClockScript(words);for(const row of spec.frames){assert.deepEqual(script.tick(),row.calls,'node'+spec.node+' frame'+row.frame);assert.equal(script.cursor,row.cursor,'cursor '+spec.node+' frame'+row.frame);assert.equal(script.wait,row.wait);assert.equal(script.active,row.active);}}
});
test('recovered visibility boxes select original object origins and batching partitions never mix independent states',()=>{
 assert.equal(data.visibility.length,25);assert.equal(data.visibility.reduce((n,c)=>n+c.boxes.length,0),60);
 for(const op of data.visibility){const expected=world.objects.filter(o=>op.boxes.some(([lo,hi])=>o.position.every((v,i)=>op.inside?v>=lo[i]&&v<=hi[i]:v<lo[i]||v>hi[i]))).map(o=>o.index);assert.deepEqual(op.objects,expected);}
 const {partitions,byObject}=schoolVisibilityPartitions(data,world.objects);assert(partitions.size<25,'visibility cohorts retain atlas batching');assert.equal(byObject.size,world.objects.length);
 for(const op of data.visibility)for(const ids of partitions.values())assert(ids.every(id=>op.objects.includes(id))||ids.every(id=>!op.objects.includes(id)));
 assert.equal(partitions.get(byObject.get(data.permanentAccess.hideObject)).length,1);
});

const rulesData={...read('dist/assets/school-ii-interactions.json'),environment:data},far={from:[10000,10000,10000],to:[10000,10000,10000],state:4};
function contact(r,node){const point=data.contacts.find(p=>p.node===node);assert(point);const face=world.collision.find(f=>point.objects.some(o=>o.object===f.object));assert(face);const vertices=['a','b','c'].map(k=>new Vector3(...face[k]).multiplyScalar(1/80)),at=vertices.reduce((v,p)=>v.add(p),new Vector3()).multiplyScalar(1/3),normal=vertices[1].clone().sub(vertices[0]).cross(vertices[2].clone().sub(vertices[0])).normalize();r.step(1/120,{from:at.clone().addScaledVector(normal,.4).toArray(),to:at.clone().addScaledVector(normal,-.4).toArray(),state:4});r.step(1/120,far);}
test('the timed gym trigger requires the bell window, follows both original contact polygons and restores permanent access',()=>{
 const r=new SchoolRules(rulesData,world.collision),env=r.environment;assert(env.hidden.has(37)&&env.hidden.has(38));assert(!env.hidden.has(713));contact(r,193);contact(r,194);assert(!env.flags.has(4));
 r.step((501-env.frame)/30,far);assert(env.hidden.has(37),'native frame501 has not run');r.step(1/30,far);assert(!env.hidden.has(37));assert(env.hidden.has(38));contact(r,193);assert(!env.hidden.has(38));contact(r,194);assert(env.flags.has(4));assert(env.hidden.has(713));for(const id of [803,838,839,840,842,843])assert(!env.hidden.has(id));assert(r.events.some(e=>e.type==='career-progress'));
 r.step(6,far);assert(env.hidden.has(37)&&env.hidden.has(38),'the timed approach window closes');assert(env.hidden.has(713),'opened doorway stays open');r.reset();assert(env.flags.has(4));assert(env.hidden.has(713));assert(!env.hidden.has(803));
 const loaded=new SchoolRules(rulesData,world.collision,{flags:[...env.flags]});assert(loaded.environment.hidden.has(713));assert(!loaded.environment.hidden.has(803));
});
test('visibility commands can run again after their one outgoing pulse has been used',()=>{
 const r=new SchoolRules(rulesData,world.collision),ids=data.visibility.find(c=>c.node===201).objects;assert(ids.length>50);r.pulse(201);assert(ids.every(id=>!r.environment.hidden.has(id)));r.pulse(202);assert(ids.every(id=>r.environment.hidden.has(id)));r.pulse(201);assert(ids.every(id=>!r.environment.hidden.has(id)));assert.equal(r.pulseCounts.get(201),0);
});
test('visibility cohorts preserve every source triangle and keep independently hidden objects out of atlas batches',()=>{
 const {byObject}=schoolVisibilityPartitions(data,world.objects),source=levelSurfaces(world.meshes),groups=levelSurfaces(world.meshes,{partitions:byObject}),batches=batchParkSurfaces(groups,HD_ATLAS_REGIONS),sum=rows=>rows.reduce((n,r)=>n+r.positions.length,0);assert.equal(sum(groups),sum(source));assert.equal(sum(batches),sum(source));assert(batches.length<300);assert(batches.every(g=>typeof g.partition==='string'));
 const r=new SchoolRules(rulesData,world.collision),visible=()=>batches.filter(b=>!r.environment.hidden.has(world.objects.find(o=>byObject.get(o.index)===b.partition).index)).length;assert(visible()<batches.length,'closed/cullable rooms are not drawn at startup');
});

test('the closed gym blocks a physical approach and the opened doorway admits the skater onto the original interior floor',()=>{
 const r=new SchoolRules(rulesData,world.collision),collision=new World(world.collision.map(f=>({...f,source:'school-ii'}))),apply=()=>{r.environmentEvents();for(const e of r.events.splice(0))if(e.type==='visibility')for(const id of e.objects)e.visible?collision.enable('school-ii',id):collision.disable('school-ii',id);};
 const approach=()=>{const z=26387/80,floor=collision.ground(2,z,-9,-30);assert.equal(floor.face.object,703);const p=new SkaterPhysics(collision);p.respawn(new Vector3(2,floor.y+.06,z),-Math.PI/2);p.speed=8;p.velocity.set(-8,0,0);for(let i=0;i<60;i++)p.step(1/120,{});return p;};
 apply();const closed=approach();assert(closed.position.x>1);assert(closed.grounded);r.pulse(194);apply();const opened=approach();assert(opened.position.x<-1);assert(opened.grounded);assert(Math.abs(opened.position.y-closed.position.y)<.01,'the opened hall provides continuous support');
});

test('oppositely wound gym portal polygons select entry or exit and show the room again on return',()=>{
 const r=new SchoolRules(rulesData,world.collision),ids=data.visibility.find(c=>c.node===201).objects,enter={from:[5,-10,329.8],to:[4,-10,329.8],state:0},exit={from:enter.to,to:enter.from,state:0};r.pulse(194);assert(ids.some(id=>r.environment.hidden.has(id)));r.step(1/120,enter);assert(ids.every(id=>!r.environment.hidden.has(id)),'entry must not also execute the reverse exit polygon');r.step(1/120,far);r.step(1/120,exit);assert(ids.every(id=>r.environment.hidden.has(id)));r.step(1/120,far);r.step(1/120,enter);assert(ids.every(id=>!r.environment.hidden.has(id)));
});
