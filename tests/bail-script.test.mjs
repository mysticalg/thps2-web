import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AirTrickScript} from '../dist/trick-script.js';import {RetailRandom} from '../dist/retail-balance.js';import {retailBailIndex,retailBailVelocity} from '../dist/bail-script.js';
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url))),bank=read('../dist/assets/bail-scripts.json'),clips=read('../dist/assets/animations-all.json').clips,e=read('retail-bail-evidence.json');
test('all198 executed native bail selectors retain their table roots and quantized slow/fast speed boundary',()=>{
 assert.equal(bank.roots.length,22);for(const row of e.selectors){assert.equal(retailBailIndex(row.requested,row.velocity),row.index);assert.equal(bank.roots[row.index],row.root);}
});

test('all144 executed bail friction, signed truncation and vertical-clamp cases match',()=>{
 assert.equal(e.friction.length,144);for(const row of e.friction)assert.deepEqual(retailBailVelocity(row.input.velocity,row.input),row.velocity);
});

test('executed recovery requires crouch and forward together, restores board and zeroes velocity',()=>{
 assert.equal(e.recovery.length,4);for(const row of e.recovery){const vm=new AirTrickScript({records:{0:{op:49,args:[],next:1},1:{op:7,args:[],next:2}}},clips);vm.start({script:0,kind:'bail'},{crouched:row.crouched,push:row.push,bailing:true,velocity:[1,2,3]});assert.equal(vm.clip.index,row.clip);assert.equal(vm.context.bailing,row.bailing);assert.deepEqual(vm.context.velocity,row.velocity);assert.equal(!vm.boardVisible,row.boardHidden);assert.equal(row.lockout,4);}
});

test('bail bank adds only nine unchanged source clips and binds authored sounds to existing PCM',()=>{
 const main=read('../dist/assets/animations.json').clips,audio=read('../dist/assets/audio.json');assert.equal(bank.clips.length,9);
 for(const clip of bank.clips){assert(!main.some(c=>c.index===clip.index));assert.deepEqual(clip,clips.find(c=>c.index===clip.index));}
 for(const [map,data] of Object.entries(audio.maps))for(const alias of bank.soundAliases){if(alias===16&&['warehouse','roswell'].includes(map))continue;const binding=data.bindings['trick-'+alias];assert(binding,map+' '+alias);assert(fs.existsSync(new URL('../dist/'+binding.path,import.meta.url)));}
 assert.deepEqual(bank.boardParts,[16,17,18]);
});
test('88 authored bail cases match6570 actual VM updates, integer RNG, masks, physics flags and timed sound calls',()=>{
 assert.equal(e.tricksSha256,bank.sha256);let steps=0;
 for(const c of e.cases){
  const rng=new RetailRandom(c.seed),vm=new AirTrickScript(bank,clips,{randomInt:n=>rng.next(n)});
  for(let i=0;i<c.steps.length;i++){
   const row=c.steps[i],context={state:row.input.state,speedUnits:row.input.speed,mirrored:c.mirrored,bailing:true,velocity:[0,0,row.input.speed*4096],position:[0,0,0],right:[4096,0,0]};
   if(!i)vm.start({script:c.root,kind:'bail'},context);else{Object.assign(vm.context,{state:context.state,speedUnits:context.speedUnits,velocity:context.velocity});vm.frame=row.input.frame;vm.run();}
   const tag=JSON.stringify([c.root,c.mirrored,c.pattern,i]);assert.equal(vm.cursor,row.cursor,tag+' cursor');assert.equal(vm.clip.index,row.clip,tag+' clip');assert.equal(vm.frame,row.frame,tag+' frame');assert.equal(vm.active,row.active,tag+' active');assert.equal(vm.doingTrick,row.doing,tag+' doing');assert.equal(!vm.boardVisible,row.boardHidden,tag+' board');assert.equal(vm.frozen,row.frozen,tag+' freeze');assert.equal(vm.heavyFriction,row.friction,tag+' friction');assert.equal(vm.gravityMultiplier,row.gravity,tag+' gravity');assert.equal(vm.context.bailing,row.bailing,tag+' bailing');assert.equal(vm.context.mirrored,row.mirrored,tag+' mirror');assert.deepEqual(vm.context.velocity,row.velocity,tag+' velocity');assert.deepEqual(vm.context.position,row.position,tag+' position');assert.deepEqual(rng.words,row.rng,tag+' RNG');assert.equal(Math.round(vm.rate*65536),row.rate,tag+' rate');
   assert.deepEqual(vm.drain().filter(x=>x.type==='sound'),row.calls.filter(x=>x.type==='sound'),tag+' SFX');steps++;
  }
 }assert.equal(steps,6570);
});
