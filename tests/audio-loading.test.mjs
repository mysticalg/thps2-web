import test from 'node:test';import assert from 'node:assert/strict';import {OriginalAudio} from '../dist/audio.js';
function mockAudio(t,fetcher){
 const oldFetch=globalThis.fetch,oldContext=globalThis.AudioContext;let contexts=0;
 globalThis.fetch=fetcher;globalThis.AudioContext=class{
  constructor(){contexts++;this.destination={};}async resume(){}createGain(){return {gain:{value:0},connect(){}};}async decodeAudioData(bytes){return {duration:1,bytes};}
 };
 t.after(()=>{globalThis.fetch=oldFetch;globalThis.AudioContext=oldContext;});return ()=>contexts;
}
const manifest={bindings:{ollie:{path:'pop.wav'},release:{path:'pop.wav'},rolling:{path:'rolling.wav'}}};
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
