import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailTriggerSweep,triggerSweep} from '../dist/trigger-sweep.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),e=read('./retail-trigger-sweep-evidence.json');
test('trigger segment and short signed movement rounding match64 executed retail probes',()=>{
 assert.equal(e.retailExeSha256,read('../dist/assets/level-career.json').retailExeSha256);assert.equal(e.cases.length,64);
 for(const c of e.cases){const result=retailTriggerSweep(c.first,c.last),query=c.calls.find(r=>r.type==='query');if(!query){assert.equal(result,null);assert.deepEqual(c.calls,[]);continue;}assert.deepEqual(result.start,query.start);assert.deepEqual(result.end,query.end);assert.equal(query.record,1);assert.equal(query.mask,1);assert.equal(query.player,'actor');assert.equal(c.currentPlayer,0);assert.deepEqual(c.calls.map(r=>r.type),['line-init','reset-collision','query','reset-executed']);for(const reset of c.calls.filter(r=>r.type.startsWith('reset-')))assert.equal(reset.player,c.index+1);}
});
test('browser trigger probe preserves Y conversion, stationary suppression and movement direction',()=>{
 const from=[10,2,30],to=[10,2,30.1],probe=triggerSweep(from,to);assert(probe.from[2]<from[2]);assert.deepEqual(probe.to,to);assert.equal(triggerSweep(from,from),null);const up=triggerSweep(from,[10,2.1,30]);assert(up.from[1]<from[1]);assert.equal(up.from[0],10);
});
