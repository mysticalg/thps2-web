import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {railNextNodes,buildRailSegments} from '../dist/rails.js';
import {grindSoundId,grindSoundAlias,grindHasSparks} from '../dist/skating-sounds.js';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url))),evidence=read('./retail-rail-evidence.json'),audio=read('../dist/assets/audio.json');
for(const map of ['hangar','marseille'])test(`all ${map} rail flags and next links match executed retail queries`,()=>{
 const data=read('../dist/assets/'+(map==='hangar'?'triggers':'marseille-triggers')+'.json'),next=railNextNodes(data.rails),rows=new Map(data.rails.map(n=>[n.id,n]));
 assert.equal(rows.size,evidence.maps[map].nodes.length);
 for(const original of evidence.maps[map].nodes){assert.equal(rows.get(original.id).flags,original.flags);assert.equal(next.get(original.id),original.next);}
 const rails=buildRailSegments(data.rails);assert(rails.length>100);assert(rails.some(r=>r.type===0));assert(rails.some(r=>r.type===1));if(map==='marseille')assert(rails.some(r=>r.type===2));
 const chainTypes=new Map();for(const rail of rails){if(chainTypes.has(rail.chain))assert.equal(chainTypes.get(rail.chain),rail.type);else chainTypes.set(rail.chain,rail.type);assert(rail.a.toArray().concat(rail.b.toArray()).every(Number.isFinite));}
});
test('rail building respects authored choice, player masks, disabled targets and chain material',()=>{
 const node=(id,links,flags=0)=>({id,links,flags,position:[0,0,id*80]});
 const rows=[node(1,[2,3,4]),node(2,[],1),node(3,[],0x8002),node(4,[],0x21)];
 assert.equal(railNextNodes(rows).get(1),2);assert.equal(railNextNodes(rows,2).get(1),4);
 const chain=buildRailSegments([node(1,[2],1),node(2,[3],2),node(3,[],0)]);assert.equal(chain.length,2);assert(chain.every(r=>r.type===1&&r.chain===1));
 const loop=buildRailSegments([node(1,[2],2),node(2,[3]),node(3,[1])]);assert.equal(loop.length,3);assert(loop.every(r=>r.chain===1&&r.type===2));
});
test('grind contact, loop and exit choices reproduce all 24 retail branch captures',()=>{
 for(const row of evidence.sounds){
  assert.equal(grindSoundId(row.event,row.railType,row.sparks),row.alias);
  assert.equal(row.volume,0x2000);assert.equal(row.pitch,0);
  const name=grindSoundAlias(row.event,row.railType,row.sparks);
  if(row.alias===null||[0xd0,0xd4,0xd7].includes(row.alias)){assert.equal(name,null);continue;}
  const binding=audio.bindings[name];assert(binding);assert.equal(binding.alias,row.alias);assert.equal(binding.loop,row.event==='loop');assert.equal(binding.invalidPredictors,0);
 }
 for(const row of evidence.scripts)assert.equal(grindHasSparks(row.name),row.sparks);
});
