import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {CareerGapProgress} from '../dist/career-gaps.js';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url))),data=read('../dist/assets/school-ii-interactions.json'),evidence=read('retail-career-gap-evidence.json');
test('career gap bitsets, pointer replacement, name matching and clearing match285 executed retail operations',()=>{
 let operations=0;for(const scenario of evidence.cases){const definitions=scenario.profile==='hangar'?read('../dist/assets/interactions.json').gapDefinitions.map(d=>({...d,flags:d.metadata})):data.definitions,p=new CareerGapProgress(definitions,{game:scenario.game,editor:scenario.editor,goals:scenario.initialGoals,requiredTrick:scenario.profile==='hangar'?'NOSEGRIND':'Kickflip'});
  for(const row of scenario.steps){p.events.length=0;const input=row.input;if(input.op==='record')p.record(input.gap);else if(input.op==='bank')p.bank(input.names);else p.clear(input);assert.equal(p.groupMask,row.groupMask);assert.equal(p.trickMask,row.trickMask);assert.equal(p.pendingGroup,row.pendingGroup);assert.equal(p.pendingTrick,row.pendingTrick);assert.deepEqual(definitions.filter(d=>p.generic.has(d.id)).map(d=>d.id),row.generic);assert.deepEqual([...p.goals].sort(),row.goals);assert.deepEqual(p.events,row.awards,JSON.stringify(input));operations++;}
 }assert.equal(operations,285);
});
test('new runs reset objective bits while retaining the discovered gap list and completed goals',()=>{
 const p=new CareerGapProgress(data.definitions,{requiredTrick:'Kickflip'});for(const id of [3400,3409,3412]){p.record(id);p.bank();}assert(p.goals.has(2));p.record(3304);p.bank(['Kickflip To Indy']);assert(p.goals.has(5));p.resetRun();assert.equal(p.groupMask,0);assert.equal(p.trickMask,0);assert(p.generic.has(3304));assert(p.goals.has(2)&&p.goals.has(5));p.record(3400);assert.equal(p.pendingGroup,null);
});
