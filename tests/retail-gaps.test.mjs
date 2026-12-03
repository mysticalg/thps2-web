import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {RetailGapQueue} from '../dist/retail-gaps.js';
test('retail gap queue matches372 executed command, cancellation, deferred and overflow operations',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-gap-evidence.json',import.meta.url)));let n=0;
 for(const scenario of evidence.cases){const q=new RetailGapQueue([{id:3450,points:500,flags:scenario.flags}]);for(const row of scenario.steps){const input={gap:3450,node:9,...row.input},result=input.step?q.step(input):q.command(input);assert.deepEqual(q.slots,row.slots,JSON.stringify(input));assert.equal(!!q.grind,row.grind);assert.equal(!!q.manual,row.manual);assert.deepEqual(result.map(({index,node,...e})=>e.type==='pulse'?{...e,node}:e),row.calls,JSON.stringify(input));n++;}}
 assert.equal(n,372);
});
