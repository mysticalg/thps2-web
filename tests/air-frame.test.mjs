import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailAirPitchInput,retailRotationX,retailAirPitch} from '../tools/reference/air-frame-kernel.mjs';
const e=JSON.parse(fs.readFileSync(new URL('retail-air-frame-evidence.json',import.meta.url)));
test('2916 executed retail pitch input cases match state, trick-button and analogue threshold rules',()=>{
 assert.equal(e.inputs.length,2916);for(const row of e.inputs)assert.equal(retailAirPitchInput(row.input),row.angle,JSON.stringify(row));
});
test('all4096 native SDK X rotations match the integer trigonometry',()=>{
 assert.equal(e.rotations.length,4096);for(const row of e.rotations)assert.deepEqual(retailRotationX(row.angle),row.matrix,'angle'+row.angle);
});
test('176 executed pitch kernels retain the fixed pivot and reject inverted Up without changing velocity',()=>{
 assert.equal(e.pitches.length,176);let rejected=0,changed=0;
 for(const row of e.pitches){const after=retailAirPitch(row.input);assert.deepEqual(after,{matrix:row.after.matrix,position:row.after.position},JSON.stringify(row));assert.deepEqual(row.after.velocity,[12345,-23456,34567]);if(row.input.angle){if(after.matrix.every((v,i)=>v===row.input.matrix[i]))rejected++;else changed++;}}
 assert(rejected>0&&changed>0);
});
test('640 consecutive native pitch frames match through pivot movement, accumulated matrix rounding and inversion limits',()=>{
 let count=0;for(const trace of e.traces){let matrix=trace.matrix,position=trace.position;for(const row of trace.rows){const after=retailAirPitch({matrix,position,angle:trace.angle});assert.deepEqual(after,{matrix:row.matrix,position:row.position},'frame'+count);matrix=after.matrix;position=after.position;count++;}}assert.equal(count,640);
});
test('sixteen executed ground/guide-to-free-air transitions preserve Front, Up and the appropriate air count',()=>{
 assert.equal(e.transitions.length,16);for(const row of e.transitions){assert.deepEqual(row.after.matrix,row.input.matrix);assert.deepEqual(row.after.front,[2,5,8].map(i=>row.input.matrix[i]));assert.deepEqual(row.after.up,[1,4,7].map(i=>row.input.matrix[i]));assert.equal(row.after.state,1);assert.equal(row.after.airs,row.input.old_state===2?10:11);}
});
