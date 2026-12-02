import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {surfaceRollingSound,comboSoundCues} from '../dist/skating-sounds.js';import {OriginalAudio} from '../dist/audio.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),bank=read('../dist/assets/audio.json'),surface=read('./retail-surface-audio-evidence.json'),combo=read('./retail-combo-audio-evidence.json');
test('rolling alias, absolute pitch and gain match224 executed retail surface/speed/stat cases',()=>{
 for(const row of surface.cases.slice(0,224)){
  const i=row.input,actual=surfaceRollingSound(i.terrain,i.speed,i.stat),play=row.calls.find(c=>c.type==='play'),pitch=row.calls.find(c=>c.type==='pitch'),vol=row.calls.find(c=>c.type==='volume');
  assert.equal(actual.name,'surface-'+play.alias,JSON.stringify(i));assert.equal(actual.pitch,pitch.value,JSON.stringify(i));assert.equal(actual.volume,vol.left,JSON.stringify(i));
 }
});
test('Free Skate landed combo cues match40 executed retail level/player/score cases',()=>{assert.equal(combo.cases.length,40);for(const row of combo.cases)assert.deepEqual(comboSoundCues(row.input.score,row.input),row.calls,JSON.stringify(row.input));});
test('Marseille uses its recovered mar bank and native global-first alias resolution',()=>{
 const audio=new OriginalAudio(bank,{map:'marseille'});assert.equal(audio.manifest.bindings.rolling.bank,'mar');assert.equal(audio.manifest.bindings['trick-222'].bank,'mar');assert.equal(audio.manifest.bindings.push.bank,'skate2');
 for(const [name,e] of Object.entries(audio.manifest.bindings)){const bytes=fs.readFileSync(new URL('../dist/'+e.path,import.meta.url));assert.equal(bytes.readUInt32LE(24),44100,name);assert.equal(e.sampleRate,44100);assert.equal(e.invalidPredictors,0);assert(e.loopStart<=e.loopEnd);}
 const pitch=bank.pitchTables[audio.manifest.bindings.rolling.center][audio.manifest.bindings.rolling.note];assert(pitch>7000,'the alias startup note must not stand in for dynamic rolling pitch');
});
test('WebAudio applies absolute rolling pitch and native note pitch to raw PCM without baking/resampling the startup note',()=>{
 const audio=new OriginalAudio(bank,{map:'marseille'}),sources=[];audio.ready=true;audio.master={};audio.context={currentTime:0,createGain:()=>({gain:{setTargetAtTime(){}},connect(){return this;},disconnect(){}}),createBufferSource:()=>{const node={playbackRate:{setTargetAtTime(v){this.value=v;}},connect(n){return n;},start(){},stop(){},disconnect(){}};sources.push(node);return node;}};
 for(const b of Object.values(audio.manifest.bindings))audio.buffers.set(b.path,{duration:b.duration});audio.loop('surface-0',.5,1,{spuPitch:700});assert.equal(sources[0].playbackRate.value,700/4096);audio.play('trick-178',.5,2);const b=audio.manifest.bindings['trick-178'];assert.equal(sources[1].playbackRate.value,Math.min(16383,bank.pitchTables[b.center][(b.note+2)&255])/4096);
});
