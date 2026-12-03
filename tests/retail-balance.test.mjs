import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {RetailRandom,balanceState,startManualBalance,startRailBalance,balanceTick,BalanceController} from '../dist/retail-balance.js';
const e=JSON.parse(fs.readFileSync(new URL('retail-balance-evidence.json',import.meta.url)));
test('native seed/random arithmetic matches120 executions including zero range and signed overflow',()=>{
 let n=0;for(const sequence of e.rng){const rng=new RetailRandom(sequence.seed);for(const row of sequence.rows){assert.equal(rng.next(row.limit),row.value);assert.deepEqual(rng.words,row.state);n++;}}assert.equal(n,120);
 assert.deepEqual(e.clocks.map(r=>r.frameDelta),[0,2048,4096,8192]);
});
test('all260 native manual/regrind initializers and1872 balance/input boundary ticks match',()=>{
 let initial=0,ticks=0;for(const c of e.contexts){
  for(const row of c.initial){const s=Object.assign(balanceState(),row.before),stat=row.kind==='manual'?c.manualStat:c.railStat;if(row.kind==='manual')startManualBalance(s,stat,row.mode);else startRailBalance(s,stat,row.same);assert.deepEqual(s,row.after);initial++;}
  for(const row of c.single){const s={...row.before},rng=new RetailRandom(row.before.lean===300||row.before.lean===-300?12345:1),stat=row.kind==='manual'?c.manualStat:c.railStat,events=balanceTick(row.kind,s,stat,rng,row.input);assert.deepEqual({state:s,rng:rng.words,events},row.after,JSON.stringify([c.character,c.special,c.switched,row]));ticks++;}
 }assert.equal(initial,260);assert.equal(ticks,1872);
});
test('all1656 successive native rail/manual ticks retain time growth, RNG, neutral latch and distinct bail/step-off results',()=>{
 let ticks=0;for(const trace of e.traces){const c=e.contexts.find(c=>c.character===trace.character&&c.special===trace.special&&c.switched===trace.switched),s={...trace.initial},rng=new RetailRandom(trace.seed),stat=trace.kind==='manual'?c.manualStat:c.railStat;
  for(const row of trace.rows){const events=balanceTick(trace.kind,s,stat,rng,row.input);assert.deepEqual({state:s,rng:rng.words,events},{state:row.state,rng:row.rng,events:row.events},JSON.stringify([trace.character,trace.special,trace.switched,trace.kind,ticks]));ticks++;}
 }assert.equal(ticks,1656);
});
test('the30Hz balance adapter gives identical states and random sequence at30,60 and120Hz',()=>{
 const output=[];for(const hz of [30,60,120]){const b=new BalanceController(12345);for(let i=0;i<hz/2;i++)b.step(1/hz,{kind:'manual',stat:50,mode:1});output.push({state:b.manual,rng:b.random.words});}assert.deepEqual(output[0],output[1]);assert.deepEqual(output[1],output[2]);
});
