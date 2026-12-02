import test from 'node:test';import assert from 'node:assert/strict';
import {selectSkaterAnimation as select} from '../dist/skater-animation.js';
const base={clock:10,bail:0,trick:null,trickTime:0,grounded:true,grind:false,grindName:'50-50',grindTime:0,manual:false,manualClip:'manual',manualTime:0,crouching:false,holdTime:0,landing:0,ollie:0,grab:0,holdCrouch:false,push:false,speed:10};
test('manuals play their original entry clip before looping from frame zero',()=>{
 for(const [manualClip,duration] of [['manual',9/30],['nose-manual',11/30]]){
  assert.deepEqual(select({...base,manual:true,manualClip,manualTime:.1}),{name:manualClip+'-enter',time:.1,loop:false});
  assert.deepEqual(select({...base,manual:true,manualClip,manualTime:duration}),{name:manualClip,time:0,loop:true});
 }
});
test('50-50 enters once while linked rail traversal keeps its animation phase',()=>{
 assert.deepEqual(select({...base,grind:true,grindTime:.1}),{name:'fifty-fifty-enter',time:.1,loop:false});
 const a=select({...base,grind:true,grindTime:1});assert.equal(a.name,'fifty-fifty');assert.equal(a.time,.8);assert(a.loop);
});
test('an early grounded landing takes priority over the unfinished ollie',()=>{
 assert.equal(select({...base,ollie:.5,landing:.3}).name,'landing');
 assert.equal(select({...base,grounded:false,ollie:.5}).name,'ollie');
 assert.equal(select({...base,ollie:.5}).name,'ride');
});
test('pushing in fakie uses the same complete original push cycle',()=>{
 for(const speed of [-10,10]){
  assert.equal(select({...base,clock:.1,push:true,speed}).name,'push');
  const recovery=select({...base,clock:.8,push:true,speed});assert.equal(recovery.name,'push-recover');assert(!recovery.loop);
 }
});
