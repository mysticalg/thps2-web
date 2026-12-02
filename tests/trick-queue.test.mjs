import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {RetailTrickQueue,spinRuns,spinDisplay} from '../dist/trick-queue.js';

test('retail insertion, spin grouping, labels and scores match423 executed operations',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-queue-evidence.json',import.meta.url)));let requests=0;
 for(const scenario of evidence.cases){const queue=new RetailTrickQueue();for(const row of scenario){
  const input=row.input;for(const key of ['manual','noSpin','scoreBoost','state','oldState','perfect','sloppy'])if(key in input)queue[key]=input[key];
  if('spins' in input)queue.spinCounter=input.spins;if('tally' in input)queue.tally=input.tally;
  if(input.name)queue.add(input.name,input.points,input);else queue.refresh();
  assert.deepEqual(queue.entries,row.entries,JSON.stringify(input));assert.deepEqual(spinRuns(queue.entries),row.groups);assert.deepEqual(spinDisplay(queue.entries),row.display);
  assert.equal(queue.baseScore(),row.base);assert.equal(queue.totalScore(),row.total);assert.equal(queue.spinCounter,row.spinCounter);assert.equal(queue.tally,row.tally);requests++;
 }}assert.equal(requests,423);
});

test('air rotation retains residual angle between tricks, counts reverse full turns and rounds at native threshold',()=>{
 const queue=new RetailTrickQueue();queue.add('Kickflip',100);queue.rotate(Math.PI);queue.refresh();assert.equal(queue.baseScore(),150);queue.add('Heelflip',100);queue.rotate(-Math.PI);queue.refresh();assert.equal(queue.baseScore(),400);assert.deepEqual(queue.labels(),['360° Kickflip','Heelflip']);
 queue.takeoff();queue.rotate(1500*Math.PI/2048);assert.equal(queue.get180s(),0);queue.rotate(Math.PI/2048);assert.equal(queue.get180s(),1);assert.equal(queue.tally,0);
});
