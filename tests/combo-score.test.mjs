import test from 'node:test';import assert from 'node:assert/strict';
import {chainMultiplier,chainScore,queuedTrickScore} from '../dist/combo-score.js';import fs from 'node:fs';
test('source chain multipliers change to half steps after fourteen queued tricks',()=>{
 const expected=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,14.5,15,15.5,16,16.5];for(let count=0;count<expected.length;count++)assert.equal(chainMultiplier(count),expected[count]);
 assert.equal(chainScore(1000,15),14500);assert.equal(chainScore(101,15),1464);assert.equal(chainScore(1000,19),16500);
});
test('retail queue arithmetic matches200 executed cases with spins, history, perfect and sloppy modifiers',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-scoring-evidence.json',import.meta.url)));assert.equal(evidence.cases.length,200);
 for(const row of evidence.cases){const base=queuedTrickScore(row.input.entries,row.input);assert.equal(base,row.base);assert.equal(chainScore(base,row.input.entries.length),row.total);}
});
