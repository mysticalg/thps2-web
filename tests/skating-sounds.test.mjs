import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {skatingSoundAlias} from '../dist/skating-sounds.js';
const manifest=JSON.parse(fs.readFileSync(new URL('../dist/assets/audio.json',import.meta.url)));
test('ollie uses the recovered jump-handler aliases rather than the old candidate sample',()=>{
 assert.equal(manifest.bindings[skatingSoundAlias('ollie',0)].alias,6);
 assert.equal(manifest.bindings[skatingSoundAlias('ollie',12)].alias,199);
 assert.equal(manifest.bindings.ollie.path,manifest.bindings['grind-end'].path,'normal jump and metal grind-off share the recovered pop alias');
});
test('trick scoring cannot create a second pop and letter pickups use their original alias',()=>{
 for(const kind of ['trick','bank','goal'])assert.equal(skatingSoundAlias(kind),null);
 assert.equal(manifest.bindings[skatingSoundAlias('letter')].alias,0x14);assert.equal(skatingSoundAlias('grind'),'grind-start');
 for(const binding of Object.values(manifest.bindings)){
  const bytes=fs.readFileSync(new URL('../dist/'+binding.path,import.meta.url));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WAVE');assert.equal(binding.invalidPredictors,0);
 }
});
