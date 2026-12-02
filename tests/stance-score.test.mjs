import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {StanceScoreBonus,STANCE_SCORE_CLOCK_HZ,stanceFramesSinceLanding} from '../dist/stance-score.js';
test('switch/nollie scoring latch and labels match579 executed retail cases',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-stance-bonus-evidence.json',import.meta.url)));assert.equal(evidence.cases.length,579);
 for(const row of evidence.cases){const latch=new StanceScoreBonus();latch.value=row.input.initial;latch.update(row.input);assert.equal(latch.value,row.value,JSON.stringify(row.input));assert.equal(latch.label,row.label,JSON.stringify(row.input));}
});


test('retail creation initializes the render mirror to the selected natural stance',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-stance-bonus-evidence.json',import.meta.url)));assert.equal(evidence.initialization.length,4);for(const row of evidence.initialization)assert.equal(row.resultFlags,row.flags|(row.naturalMirrored?2:0));
});


test('retail main-loop clock advances60Hz independently of30Hz script ticks',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-stance-bonus-evidence.json',import.meta.url)));assert.equal(evidence.clock.length,30);for(const row of evidence.clock){assert.equal(row.frames,Math.floor(row.steps*row.scale*2/256));if(row.scale===256)assert.equal(row.frames,row.steps*STANCE_SCORE_CLOCK_HZ/30);}
});


test('landing delay uses the global source clock phase, including a120Hz half tick',()=>{
 assert.equal(stanceFramesSinceLanding(15/60,0),15);assert.equal(stanceFramesSinceLanding(16/60,0),16);assert.equal(stanceFramesSinceLanding(15/60+1/120,1/120),15);assert.equal(stanceFramesSinceLanding(16/60,1/120),16);
});
