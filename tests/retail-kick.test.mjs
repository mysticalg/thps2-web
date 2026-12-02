import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailKick,retailSpeed} from '../dist/retail-kick.js';
const evidence=JSON.parse(fs.readFileSync(new URL('./retail-kick-evidence.json',import.meta.url)));
test('the native kick routine agrees with all executed retail frame, speed, input and state branches',()=>{
 for(const row of evidence.cases){const {input,...expected}=row;assert.deepEqual(retailKick(input),expected,JSON.stringify(input));}
});
test('the retail magnitude quantizer preserves the measured speed gates',()=>{
 assert.equal(evidence.squareRootTable.verifiedCells,3072);
 for(const row of evidence.speedSamples)assert.equal(retailSpeed(row.speed),row.magnitude);
});
