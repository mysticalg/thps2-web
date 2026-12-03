import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailAirUpright} from '../tools/reference/air-frame-kernel.mjs';
const e=JSON.parse(fs.readFileSync(new URL('retail-air-upright-evidence.json',import.meta.url)));
test('416 native sideways-upright executions match tilt, deadzone and stale FRU inputs',()=>{
 assert.equal(e.cases.length,416);for(const row of e.cases)assert.deepEqual(retailAirUpright(row.input),row.after,JSON.stringify(row));
});
test('1920 consecutive native local-roll adjustments match the captured matrix and refreshed FRU',()=>{
 let count=0;for(const trace of e.traces){let matrix=trace.matrix;for(const row of trace.rows){const next=retailAirUpright({matrix});assert.deepEqual(next,row,'frame'+count);matrix=next.matrix;count++;}}assert.equal(count,1920);
});
