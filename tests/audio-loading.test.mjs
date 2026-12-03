import test from 'node:test';import assert from 'node:assert/strict';import {OriginalAudio} from '../dist/audio.js';
function mockAudio(t,fetcher){
 const oldFetch=globalThis.fetch,oldContext=globalThis.AudioContext;let contexts=0;
 globalThis.fetch=fetcher;globalThis.AudioContext=class{
  constructor(){contexts++;this.destination={};}async resume(){}createGain(){return {gain:{value:0},connect(){}};}async decodeAudioData(bytes){return {duration:1,bytes};}
 };
 t.after(()=>{globalThis.fetch=oldFetch;globalThis.AudioContext=oldContext;});return ()=>contexts;
}
const manifest={bindings:{ollie:{path:'pop.wav'},release:{path:'pop.wav'},rolling:{path:'rolling.wav'}}};
test('bonus one-shot overrides use absolute SPU pitches instead of note offsets',()=>{
 const sources=[],audio=new OriginalAudio({bindings:{pickup:{path:'bonus.wav',sampleRate:44100,note:60,center:84,rate:11025}}});audio.ready=true;audio.master={};audio.buffers.set('bonus.wav',{});audio.context={createGain:()=>({gain:{},connect(){}}),createBufferSource:()=>{const source={playbackRate:{},connect(node){return node;},start(){}};sources.push(source);return source;}};
 for(const pitch of [900,1114,1500,20000])audio.play('pickup',.5,0,{spuPitch:pitch});assert.deepEqual(sources.map(s=>s.playbackRate.value),[900,1114,1500,16383].map(p=>p/4096));
});
test('a failed sound request can retry without reloading successful WAVs or recreating the context',async t=>{
 const calls={},contexts=mockAudio(t,async path=>{calls[path]=(calls[path]||0)+1;return {ok:path!=='rolling.wav'||calls[path]>1,arrayBuffer:async()=>new ArrayBuffer(4)};});
 const audio=new OriginalAudio(manifest);await assert.rejects(audio.start(),/Sound asset missing/);assert(!audio.ready);assert(audio.buffers.has('pop.wav'));
 await audio.start();assert(audio.ready);assert.equal(calls['pop.wav'],1);assert.equal(calls['rolling.wav'],2);assert.equal(contexts(),1);
});
test('concurrent starts share loading and deduplicate aliases referencing the same sample',async t=>{
 const calls={},pending=[];mockAudio(t,path=>{calls[path]=(calls[path]||0)+1;return new Promise(resolve=>pending.push(()=>resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})));});
 const audio=new OriginalAudio(manifest),a=audio.start(),b=audio.start();await Promise.resolve();
 assert.equal(pending.length,2);for(const resolve of pending)resolve();await Promise.all([a,b]);assert(audio.ready);assert.deepEqual(calls,{'pop.wav':1,'rolling.wav':1});
});
test('one-shot and loop playback apply authored alias gain once and retain the SPU volume limit',()=>{
 const gains=[];
 const audio=new OriginalAudio({bindings:{land:{path:'land.wav',volumeScale:.6},roll:{path:'roll.wav',volumeScale:.2},loud:{path:'land.wav',volumeScale:4}}});
 audio.ready=true;audio.master={};audio.context={currentTime:1,
  createGain(){const n={gain:{value:0,setTargetAtTime(value){this.target=value;}},connect(){return this;},disconnect(){}};gains.push(n);return n;},
  createBufferSource(){return {connect(node){return node;},start(){},disconnect(){},playbackRate:{setTargetAtTime(value){this.target=value;}}};}
 };
 for(const path of ['land.wav','roll.wav'])audio.buffers.set(path,{duration:1});
 audio.play('land',.5);assert.equal(gains[0].gain.value,.3);
 audio.loop('roll',.5,1.2);assert.equal(gains[1].gain.target,.1);assert.equal(audio.loops.get('roll').source.playbackRate.target,1.2);
 audio.loop('roll',.25);assert.equal(gains[1].gain.target,.05,'updating a loop must not multiply its previous gain a second time');
 audio.play('loud',.5);assert.equal(gains[2].gain.value,1);
 audio.enabled=false;audio.loop('roll',.5);assert.equal(gains[1].gain.target,0);
});
test('stopping a grind loop releases its source and a later contact starts a fresh voice',()=>{
 let created=0,stopped=0,disconnected=0;
 const audio=new OriginalAudio({bindings:{rail:{path:'rail.wav',loopStart:.1,loopEnd:.8}}});audio.ready=true;audio.master={};audio.buffers.set('rail.wav',{duration:1});
 audio.context={currentTime:0,createGain:()=>({gain:{setTargetAtTime(){}},connect(){return this;},disconnect(){disconnected++;}}),createBufferSource:()=>{created++;return {playbackRate:{setTargetAtTime(){}},connect(n){return n;},start(){},stop(){stopped++;},disconnect(){disconnected++;}};}};
 audio.loop('rail',.5);assert.equal(created,1);audio.loop('rail',.5);assert.equal(created,1);
 audio.stop('rail');assert.equal(stopped,1);assert.equal(disconnected,2);assert(!audio.loops.has('rail'));
 audio.stop('rail');assert.equal(stopped,1);audio.loop('rail',.5);assert.equal(created,2);
});


test('selected kick B retains original source metadata and schedules0.1ms fades in playback time',async()=>{
 const fs=await import('node:fs'),manifest=JSON.parse(fs.readFileSync(new URL('../dist/assets/audio.json',import.meta.url)));const audio=new OriginalAudio(manifest,{map:'marseille'}),binding=audio.manifest.bindings.push;assert.equal(binding.alias,7);assert.equal(binding.nativeKickAlias,34);assert.equal(binding.fadeSeconds,.0001);assert.equal(manifest.maps.marseille.bindings.push.alias,34);assert.equal(binding.volumeScale,manifest.maps.marseille.bindings.push.volumeScale);
 const events=[],sources=[];audio.ready=true;audio.master={};const duration=binding.duration;audio.buffers.set(binding.path,{duration});audio.context={currentTime:10,createGain(){return {gain:{setValueAtTime(v,t){events.push(['set',v,t]);},linearRampToValueAtTime(v,t){events.push(['ramp',v,t]);}},connect(){return this;},disconnect(){}};},createBufferSource(){const s={playbackRate:{value:1},connect(n){return n;},start(t){this.started=t;},disconnect(){}};sources.push(s);return s;}};
 for(const spuPitch of [1024,2048]){events.length=0;audio.play('push',.5,0,{spuPitch});const length=duration/(spuPitch/4096);assert(Math.abs(events[1][2]-10-.0001)<1e-10);assert(Math.abs(events[3][2]-events[2][2]-.0001)<1e-10);assert(Math.abs(events[3][2]-10-length)<1e-10);assert.equal(events[0][1],0);assert.equal(events[3][1],0);assert.equal(sources.at(-1).started,10);}
});
