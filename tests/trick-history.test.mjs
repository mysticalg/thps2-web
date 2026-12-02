import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {TrickHistory,TrickAward,historyChecksum,depreciatedPoints} from '../dist/trick-history.js';
test('history hash, repeat counts, stance separation, capacity replacement and reset match executed retail code',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-history-evidence.json',import.meta.url)));for(const scenario of evidence.cases){const history=new TrickHistory();for(const row of scenario.rows){if(row.input.reset){history.reset();continue;}if(row.input.bail){assert.equal(row.queueAfter,0);if(![2,4].includes(row.input.game))for(const entry of row.input.bail)history.remove(entry.name,entry.seed);continue;}assert.equal(historyChecksum(row.input.name,row.input.seed),row.checksum);assert.equal(history.add(row.input.name,row.input.seed),row.count);assert.equal(history.entries.length,row.used);}assert.deepEqual(history.entries,scenario.entries);}
});
test('held points are depreciated with the complete trick, retaining integer remainders between ticks',()=>{
 const award=new TrickAward(101,2);assert.equal(award.value,75);assert.equal(award.hold(1),1);assert.equal(award.hold(1),1);assert.equal(award.hold(1),1);assert.equal(award.value,78);
 const small=new TrickAward(0,5);assert.equal(small.hold(2),0);assert.equal(small.hold(8),1);const exempt=new TrickAward(-500,5);assert.equal(exempt.hold(1234),1234);assert.equal(exempt.value,1734);
});
test('repeat depreciation uses the native integer percentages and floor, with an exemption for non-depreciating awards',()=>{
 assert.deepEqual([1,2,3,4,5,6].map(n=>depreciatedPoints(101,n)),[101,75,50,25,10,10]);assert.equal(depreciatedPoints(500,20,false),500);
});
