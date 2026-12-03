import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';import {MusicPlaylist} from '../dist/music-playlist.js';
class Media {
 constructor(){this.paused=true;this.events=new Map();this.loads=0;this.plays=0;}
 addEventListener(k,fn){this.events.set(k,fn);}removeEventListener(k){this.events.delete(k);}emit(k){this.events.get(k)?.();}load(){this.loads++;}pause(){this.paused=true;}removeAttribute(k){delete this[k];}
 play(){this.plays++;if(this.reject)return Promise.reject(Error('User gesture required'));this.paused=false;return Promise.resolve();}
}
const tracks=[{id:'a',title:'First',path:'a.mp3'},{id:'b',title:'Second',path:'b.mp3'}];
test('one streaming element starts on request, advances/wraps in order and does not preload the playlist',async()=>{
 const audio=new Media(),p=new MusicPlaylist({tracks,audio,url:path=>'versioned/'+path});assert.equal(audio.preload,'none');assert.equal(audio.loads,0);assert.equal(audio.src,undefined);await p.start();assert.equal(audio.src,'versioned/a.mp3');assert(p.playing);audio.emit('ended');assert.equal(p.track.id,'b');assert.equal(audio.src,'versioned/b.mp3');await p.next();assert.equal(p.track.id,'a');assert.equal(audio.loads,3);p.dispose();assert.equal(audio.events.size,0);assert.equal(audio.src,undefined);
});
test('manual pause, volume and track selection persist independently of game sound effects',async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},audio=new Media(),p=new MusicPlaylist({tracks,audio,storage});await p.play();p.pause();p.setVolume(.23);p.select('b');assert(!p.playing);assert.equal(audio.src,'a.mp3');const restoredAudio=new Media(),restored=new MusicPlaylist({tracks,audio:restoredAudio,storage});await restored.start();assert.equal(restored.track.id,'b');assert.equal(restored.volume,.23);assert.equal(restoredAudio.plays,0);await restored.play();assert.equal(restoredAudio.src,'b.mp3');assert.equal(restoredAudio.volume,.23);
});
test('autoplay rejection is handled and a failed stream can reload on explicit retry',async()=>{
 const audio=new Media(),p=new MusicPlaylist({tracks,audio});audio.reject=true;assert.equal(await p.start(),false);assert(p.blocked);audio.reject=false;assert.equal(await p.play(),true);assert(!p.blocked);audio.emit('error');assert(p.error);const count=audio.loads;await p.play();assert(!p.error);assert.equal(audio.loads,count+1);
});
test('the playlist contains all seven supplied tracks as verified standalone MP3 assets',()=>{
 const manifest=JSON.parse(fs.readFileSync(new URL('../dist/assets/music/playlist.json',import.meta.url))),proof=JSON.parse(fs.readFileSync(new URL('../tools/music-import-297.json',import.meta.url)));assert.equal(manifest.tracks.length,7);assert.equal(new Set(manifest.tracks.map(t=>t.id)).size,7);assert.deepEqual(manifest.tracks.map(t=>t.id),['down-2-tha-last-roach','eazy-duz-it','real-muthaphuckkin-gs','so-what-cha-want','the-power-of-equality','painkiller','move-your-body']);
 for(const t of manifest.tracks){const p=proof.tracks.find(r=>r.id===t.id),bytes=fs.readFileSync(new URL('../dist/'+t.path,import.meta.url));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),p.sha256);assert.equal(bytes.length,p.bytes);assert.equal(p.stream.codec_name,'mp3');assert.equal(p.stream.codec_type,'audio');assert.equal(p.stream.channels,2);assert(Math.abs(p.duration-p.sourceDuration)<.2);assert(t.duration>0);assert.equal(t.duration,p.duration);}
});
