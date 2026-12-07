import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {skatingSoundAlias} from '../dist/skating-sounds.js';
import {rollingSoundAlias,rollingSoundNames,grindLoopVolume} from '../dist/skating-sounds.js';
const manifest=JSON.parse(fs.readFileSync(new URL('../dist/assets/audio.json',import.meta.url)));
test('recovered terrain rolling choices select distinct original aliases present on Marseille surfaces',()=>{
 for(const [terrain,alias] of [[0,0],[2,1],[12,0x37],[13,0x38]])assert.equal(manifest.bindings[rollingSoundAlias(terrain)].alias,alias);
 assert.equal(rollingSoundAlias(8),'rolling','unrecovered terrain types use an explicit fallback');assert.equal(new Set(rollingSoundNames).size,4);
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),types=new Set(data.collision.map(f=>(f.surface>>9)&15));
 for(const terrain of [2,12,13])assert(types.has(terrain));
});
test('ollie uses the recovered jump-handler aliases rather than the old candidate sample',()=>{
 assert.equal(manifest.bindings[skatingSoundAlias('ollie',0)].alias,6);
 assert.equal(manifest.bindings[skatingSoundAlias('ollie',12)].alias,199);
 assert.equal(manifest.bindings.ollie.path,manifest.bindings['grind-end'].path,'normal jump and metal grind-off share the recovered pop alias');
});
test('landing selects recovered surface samples and preserves the original silent terrain',()=>{
 for(const [terrain,alias] of [[0,5],[2,200],[10,203],[12,203],[13,5]]){
  const binding=manifest.bindings[skatingSoundAlias('land',terrain)];assert.equal(binding.alias,alias);assert.equal(binding.bank,'hangar');
 }
 assert.equal(skatingSoundAlias('land',6),null,'the recovered jump handler explicitly skips landing sound on terrain6');
 assert.equal(manifest.bindings.rolling.volumeModifier,0x333);
 assert.equal(manifest.bindings.rolling.volumeScale,0x333/4096);
 assert.equal(manifest.bindings['land-terrain2'].volumeModifier,0x99a);
 assert.equal(manifest.bindings.land.volumeScale,1);
});
test('trick scoring cannot create a second pop and letter pickups use their original alias',()=>{
 for(const kind of ['trick','bank','goal'])assert.equal(skatingSoundAlias(kind),null);
 assert.equal(manifest.bindings[skatingSoundAlias('letter')].alias,0x14);assert.equal(skatingSoundAlias('grind'),'grind-start');
 for(const binding of Object.values(manifest.bindings)){
  const bytes=fs.readFileSync(new URL('../dist/'+binding.path,import.meta.url));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WAVE');assert.equal(binding.invalidPredictors,0);
 }
});

test('grind loop loudness falls continuously with speed to silence and retains its high-entry reference',()=>{for(const entry of [3,12,28.5]){let previous=.5;for(let i=100;i>=0;i--){const speed=entry*i/100,volume=grindLoopVolume(speed,entry);assert(volume<=previous+1e-12);assert(volume>=0&&volume<=.5);assert.equal(volume,grindLoopVolume(-speed,entry));previous=volume;}assert.equal(previous,0);}assert.equal(grindLoopVolume(12),.5);assert.equal(grindLoopVolume(6),.25);assert.equal(grindLoopVolume(0),0);assert.equal(grindLoopVolume(NaN),0);});
