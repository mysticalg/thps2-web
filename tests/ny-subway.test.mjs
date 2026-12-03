import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {SubwaySignalScript,NySubway} from '../dist/ny-subway.js';
import {ParkGapRules} from '../dist/park-gap-rules.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url))),data=read('dist/assets/ny-subway.json'),evidence=read('tests/retail-ny-subway-evidence.json');
test('NY token script matches every executed retail signal, cursor, count and death-pulse transition',()=>{
 assert.equal(data.sourceSha256,evidence.sourceSha256);assert.equal(evidence.retailExeSha256,read('dist/assets/level-career.json').retailExeSha256);let ticks=0;
 for(const c of evidence.cases){const script=new SubwaySignalScript(data.script.words,data.script.links);script.count=c.initial;for(const row of c.frames){const calls=script.tick(row.signal);assert.equal(script.cursor,row.cursor);assert.equal(script.active,row.active);assert.equal(script.count,row.count);assert.equal(script.wait,row.wait);assert.deepEqual(calls,row.calls);ticks++;}}
 assert.equal(ticks,61);for(const row of evidence.railInitial)assert.equal(!(row.flags&64),!!row.active);for(const row of evidence.railEnable)assert.equal(row.enabled,row.active);
});
test('NY subway uses original token links, barrier checksums and access rails without adding a per-step collision store',()=>{
 const triggers=read('dist/assets/ny-city-triggers.json'),world=read('dist/assets/ny-city.json'),points=read('dist/assets/ny-city-gaps.json').points;
 assert.deepEqual(data.tokens,triggers.pickups.filter(p=>p.type==='LevelPickup'));assert.equal(data.tokens.length,5);assert(data.tokens.every(t=>t.links.length===1&&t.links[0]===331));assert.equal(data.script.node,333);assert.deepEqual(data.script.links,[332,668,719,717]);
 for(const c of data.crates)for(const id of c.objects)assert.equal(world.objects[id].modelHash,c.checksum);
 const barriers=new Set(data.crates.flatMap(c=>c.objects));assert(!read('dist/assets/ny-city-gaps.json').gaps.some(g=>g.objects.some(o=>barriers.has(o.object))));
 for(const r of data.rails){assert.deepEqual(r,triggers.rails.find(n=>n.id===r.id));assert(r.flags&64);}for(const p of data.points)assert.deepEqual(p,points.find(n=>n.node===p.node));
 const env=new NySubway(data);const objects=[];assert.equal(env.activeObjects(objects),objects);assert.equal(env.contacts.length,0);
});
test('five distinct token contacts unlock source access once; reset and reload preserve flag5 without inventing shortcut flag6',()=>{
 const r=new ParkGapRules({...read('dist/assets/ny-city-gaps.json'),subway:data},[]),step=()=>r.step(1/30,{from:[0,0,0],to:[0,0,0],state:0}),env=r.environment;
 r.events.length=0;r.collectPickup({node:-1,links:[331]});step();assert.equal(env.script.count,0);
 for(const token of data.tokens.slice(0,4)){r.collectPickup(token);r.collectPickup(token);step();step();}assert.equal(env.script.count,4);assert(!env.flags.has(5));assert.equal(env.hidden.size,0);assert.equal(env.enabledRails.size,0);
 r.collectPickup(data.tokens[4]);step();assert(!env.flags.has(5),'native death pulse occurs on the following AI tick');step();assert(env.flags.has(5));assert(!env.flags.has(6));assert.deepEqual([...env.enabledRails],[719]);assert.deepEqual([...env.hidden].sort((a,b)=>a-b),data.crates.flatMap(c=>c.objects).sort((a,b)=>a-b));assert.equal(r.events.filter(e=>e.type==='career-progress').length,1);const before=r.events.length;step();step();assert.equal(r.events.length,before);
 r.reset();assert.equal(env.collected.size,0);assert.equal(env.script.count,0);assert(env.flags.has(5));assert(env.enabledRails.has(719));assert(!env.enabledRails.has(965));assert.equal(env.hidden.size,2);
 const loaded=new ParkGapRules({...read('dist/assets/ny-city-gaps.json'),subway:data},[],{flags:[5]});assert.equal(loaded.environment.hidden.size,2);assert(loaded.environment.enabledRails.has(719));assert(!loaded.environment.flags.has(6));
 const fresh=new NySubway(data);fresh.pulse(data.restoreNode);assert.equal(fresh.hidden.size,0);assert.equal(fresh.enabledRails.size,0);
});
