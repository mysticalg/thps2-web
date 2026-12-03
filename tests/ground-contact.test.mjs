import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailNormalize,retailGroundFrame,retailGroundContact} from '../tools/reference/ground-frame-kernel.mjs';
const seed=c=>({...c,cached:c.cached??{front:[123,456,789],right:[987,654,321],up:[-123,-456,-789]}});
const read=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url))),e=read('retail-ground-contact-evidence.json'),ground=read('retail-ground-frame-evidence.json');
test('native vector normalization matches zero, large-vector scaling, signs and521 executed samples',()=>{
 assert.equal(e.normalizations.length,521);for(const row of e.normalizations)assert.deepEqual(retailNormalize(row.input),row.after,JSON.stringify(row.input));
});
test('the exact ground-frame reference matches all captured matrix, FRU, counter and previous-normal fields',()=>{
 assert.equal(ground.cases.length,722);for(const row of [...ground.cases,...ground.traces.flat()])assert.deepEqual(retailGroundFrame(seed(row.input)),row.after,JSON.stringify(row.input));
});
test('both native contact owners match84 executed equality/reset/counter-boundary cases',()=>{
 assert.equal(e.cases.length,84);for(const row of e.cases)assert.deepEqual(retailGroundContact(seed(row.input)),row.after,JSON.stringify(row.input));
 const repeated=e.cases.find(r=>r.input.counter===23&&r.input.normal.every((v,i)=>v===r.input.oldNormal[i]));assert.equal(repeated.after.counter,24);
 const changed=e.cases.find(r=>r.input.counter===25&&r.input.normal[1]===-4095);assert.equal(changed.after.counter,0,'one normal unit resets smoothing');
});
test('320 consecutive native contact/orientation steps reproduce settling, freezing and new-face recovery exactly',()=>{
 let count=0;for(const trace of e.traces){let c=seed(trace[0].input);for(const row of trace){const after=retailGroundContact({...c,normal:row.input.normal});assert.deepEqual(after,row.after,'contact frame'+count);c={...c,matrix:after.matrix,previous:after.previous,oldNormal:after.normal,counter:after.counter,cached:{front:after.front,right:after.right,up:after.up}};count++;}}assert.equal(count,320);
});
