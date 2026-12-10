import {marseilleRollStarts} from './helpers/marseille-roll-starts.mjs';
// Exercise actual game.js initialization and event handlers with real assets,
// physics and skinning. DOM, WebGL and audio boundaries are stubs; this is not
// a browser screenshot or a physical gamepad/rendering test.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {setImmediate,setTimeout as pause} from 'node:timers/promises';
import {installCpuKtxWorkers} from './helpers/cpu-ktx-worker.mjs';
import * as THREE from '../dist/vendor/three.module.js';
import {CHARACTER_STAT_DATA} from '../dist/character-stat-data.js';
import {GPU_TEXTURES} from '../dist/gpu-textures.js';
import {SKY_TEXTURES} from '../dist/hd-park.js';
import {retailJumpVelocity,AIR_GRAVITY} from '../dist/skating-constants.js';
import {kickSpeedLimit} from '../dist/retail-kick.js';
import {RetailRandom} from '../dist/retail-balance.js';
import {AirSteering} from '../dist/air-steering.js';
import {guideFacingHeading} from '../dist/skater-orientation.js';
// Each VM is a separate simulated page; stop its real background weather timer
// when that test ends so it cannot retain the old DOM, park and render buffers.
const pageWeather=new Set();test.afterEach(()=>{for(const weather of pageWeather)weather.stop();pageWeather.clear();});
const dist=new URL('../dist/',import.meta.url),source=fs.readFileSync(new URL('game.js',dist),'utf8'),html=fs.readFileSync(new URL('index.html',dist),'utf8');
class Element {
 constructor(){this.hidden=false;this.value='';this.textContent='';this.disabled=false;this.checked=false;this.style={};this.dataset={};this.children=[];this.listeners=new Map();this.paused=true;this.classList={add(){},remove(){},toggle(){}};}
 replaceChildren(...children){this.children=children;}get options(){return this.children;}setAttribute(){}focus(){}
 addEventListener(name,fn){this.listeners.set(name,fn);}removeEventListener(name){this.listeners.delete(name);}emit(name){this.listeners.get(name)?.();}
 play(){this.paused=false;this.playCalls=(this.playCalls||0)+1;return Promise.resolve();}pause(){this.paused=true;}load(){this.loadCalls=(this.loadCalls||0)+1;}removeAttribute(name){delete this[name];}
 getContext(){return {createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){}};}
}
async function boot(saved='mullen',savedControls,graphics='hd',options={}){
 const elements=new Map([...html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)].map(m=>{const el=new Element();el.hidden=/\bhidden\b/.test(m[0]);return [m[1],el];})),events=new Map(),storage=new Map([['thps2-character-qa',saved],['thps2-controls-qa',savedControls],...(options.savedEntries||[])]),errors=[];
 const modeButtons=['free','session'].map(mode=>{const el=new Element();el.dataset.mode=mode;return el;});
 const document={getElementById:id=>{assert(elements.has(id),id);return elements.get(id);},createElement:()=>new Element(),querySelectorAll:selector=>selector==='[data-mode]'?modeButtons:[],addEventListener(){}};
 let frame,pad,blocked,release,failTexture,audio;const loadedTextures=[];
 class TextureLoader {load(path,onLoad,_progress,onError){const texture=new THREE.Texture();loadedTextures.push({path,texture,disposed:false});texture.addEventListener('dispose',()=>{loadedTextures.find(row=>row.texture===texture).disposed=true;});queueMicrotask(()=>{if(failTexture&&path.includes(failTexture)){onError?.();return;}texture.image={complete:true};onLoad?.(texture);});return texture;}}
 class Renderer {constructor(){this.shadowMap={};this.surfaceBlank=true;this.bufferChanges=[];this.capabilities={getMaxAnisotropy:()=>8};this.renderTarget=null;this.draws=[];this.extensions={has:name=>!!options.gpu&&(options.gpuExtensions||['EXT_texture_compression_bptc']).includes(name)};}setPixelRatio(ratio){this.surfaceBlank=true;this.bufferChanges.push({kind:'ratio',ratio});}setSize(width,height){this.surfaceBlank=true;this.bufferChanges.push({kind:'size',width,height});}setDrawingBufferSize(width,height,ratio){this.surfaceBlank=true;this.bufferChanges.push({kind:'buffer',width,height,ratio});}getRenderTarget(){return this.renderTarget;}setRenderTarget(target){this.renderTarget=target;}render(scene,camera){this.surfaceBlank=false;this.draws.push({target:this.renderTarget,scene,camera});}}
 class Audio {constructor(manifest,options){this.manifest=options?.map&&manifest.maps?.[options.map]?{...manifest,bindings:manifest.maps[options.map].bindings}:manifest;this.loopCalls=[];this.stopCalls=[];this.ready=true;this.calls=[];audio=this;}start(){return Promise.resolve();}play(...args){this.calls.push(args);}loop(...args){this.loopCalls.push(args);}stop(...args){this.stopCalls.push(args);}pause(){}mute(){}}
 const context={document,window:{},location:{search:'?qa'+(graphics==='original'?'&graphics=original':'')+(options.map?'&map='+options.map:'')+(options.compression?'&compression='+options.compression:''),href:'http://127.0.0.1:8765/?qa'},URL,URLSearchParams,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},innerWidth:1280,innerHeight:720,devicePixelRatio:options.deviceRatio??1,performance,crypto,console:{error:(...args)=>errors.push(args)},setTimeout,clearTimeout,matchMedia:()=>({matches:false}),navigator:{getGamepads:()=>pad?[pad]:[]},requestAnimationFrame:callback=>{frame=callback;},addEventListener:(name,fn)=>events.set(name,fn),HTMLInputElement:Element,HTMLSelectElement:Element,HTMLTextAreaElement:Element};
 context.fetch=async path=>{const url=new URL(path);if(blocked&&url.pathname.endsWith(blocked))await new Promise(resolve=>{release=resolve;});if(url.pathname.endsWith('/marseille-curved.json')&&options.bowlCache==='missing')return {ok:false,status:404};return {ok:true,json:()=>{const data=JSON.parse(fs.readFileSync(url,'utf8'));if(url.pathname.endsWith('/marseille-curved.json')&&options.bowlCache==='stale')data.build.recipeSha256='stale';return data;}};};
 const imports=[...source.matchAll(/^import (.+?) from '(.+?)';$/gm)];
 await Promise.all(imports.map(async m=>{const spec=m[1],module=await import(new URL(m[2],dist));if(spec==='* as THREE'){context.THREE={...THREE,WebGLRenderer:Renderer,TextureLoader};return;}for(const name of spec.slice(1,-1).split(',').map(n=>n.trim()))context[name]=name==='OriginalAudio'?Audio:name==='MarseilleWeather'?class extends module[name]{constructor(...args){super(...args);pageWeather.add(this);}}:name==='HdTextureLoader'&&options.onTextureLoader?class extends module[name]{constructor(args){super(args);options.onTextureLoader(this);}}:module[name];}));
 vm.runInNewContext(source.replace(/^import .+? from '.+?';\r?\n/gm,''),context,{filename:'game.js'});
 const flush=async predicate=>{for(let i=0;i<(options.gpu?5000:200)&&!predicate();i++)await(options.gpu?pause(2):setImmediate());assert(predicate(),'initialization or character change should settle');};
 await flush(()=>!!context.window.game||errors.length>0);assert.equal(errors.length,0,errors.map(args=>args.map(e=>e?.stack||String(e)).join(' ')).join('\n'));
 if(savedControls){elements.get('controls-select').value=savedControls;elements.get('controls-select').onchange();}
 return {elements,modeButtons,storage,errors,loadedTextures,game:context.window.game,audio:()=>audio,flush,key:(name,event)=>events.get(name)?.(event),frame:ms=>frame(ms),viewport:(width,height)=>{context.innerWidth=width;context.innerHeight=height;events.get('resize')?.();},pad:p=>{pad=p;},block:path=>{blocked=path;},unblock:()=>{blocked=null;release?.();},failTexture:path=>{failTexture=path;}};
}
test('all skaters display recovered crouched lean poses with held multiplayer frames and finite skinning',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),g=app.game,p=g.physics,select=app.elements.get('character-select');app.elements.get('start-button').onclick();
 for(const option of select.options){select.value=option.value;await select.onchange();p.position.set(29.3458333333,3.3975,6.6916666667);p.normal.set(0,1,0);p.grounded=true;p.speed=0;p.velocity.set(0,0,0);g.step({turn:1,crouch:true},.6);assert(p.leanPose.active,option.value);assert([9,10].includes(p.leanPose.clip));assert.equal(g.multiplayer.latest.clip,'clip-'+p.leanPose.clip);assert.equal(g.multiplayer.latest.rate,0);assert.equal(g.multiplayer.latest.phase,p.leanPose.frame/30);const avatar=g.scene.children[1];avatar.traverse(m=>{if(m.isMesh)assert([...m.geometry.attributes.position.array].every(Number.isFinite));});}
 assert(!app.audio().calls.some(c=>c[0]==='trick-232'),'stationary trucks stay silent');assert.equal(app.errors.length,0);
});

test('Free Skate stats edit real physics, survive start and character changes, and restore the source profile',async()=>{
 const app=await boot('hawk',undefined,'original'),p=app.game.physics;app.elements.get('stats-button').onclick();assert(!app.elements.get('stats-screen').hidden);assert(app.elements.get('stat-5').disabled,'landing rules are explicitly fixed in this build');
 app.elements.get('stat-3').value='10';app.elements.get('stat-3').oninput();assert.equal(p.stats.speed,100);assert(!p.special.active);assert.equal(JSON.parse(app.storage.get('thps2-free-skate-stats-qa')).hawk[3],10);
 app.elements.get('close-stats').onclick();app.elements.get('start-button').onclick();assert.equal(p.stats.speed,100);assert.equal(p.kick.maxSpeed,kickSpeedLimit(false,170,100));app.elements.get('pause-stats').onclick();assert(app.game.state().paused);
 app.elements.get('stat-0').value='10';app.elements.get('stat-0').oninput();assert.equal(p.stats.air,100);const select=app.elements.get('character-select');select.value='muska';await select.onchange();assert.equal(p.characterStats.abilities[3],6);select.value='hawk';await select.onchange();assert.equal(p.stats.speed,100);assert.equal(p.stats.air,100);app.elements.get('reset-stats').onclick();assert.equal(p.stats.speed,60);assert.equal(p.stats.air,70);assert(!p.special.active);assert.equal(app.errors.length,0);
});
test('saved Free Skate stats load across parks while Arcade always uses original stats and blocks editing',async()=>{
 const values=CHARACTER_STAT_DATA.skaters.hawk.abilities.slice(0,10);values[3]=10;const savedEntries=[['thps2-free-skate-stats-qa',JSON.stringify({hawk:values})]],app=await boot('hawk',undefined,'original',{map:'hangar',savedEntries}),p=app.game.physics;assert.equal(p.stats.speed,100);app.modeButtons.find(b=>b.dataset.mode==='session').onclick();assert.equal(p.stats.speed,60);assert(app.elements.get('stats-button').disabled);app.elements.get('stat-3').value='1';app.elements.get('stat-3').oninput();assert.equal(p.stats.speed,60);app.elements.get('start-button').onclick();assert.equal(p.stats.speed,60);assert.equal(JSON.parse(app.storage.get('thps2-free-skate-stats-qa')).hawk[3],10);
});
test('the actual start/pause playlist controls stream one song, advance, remember volume and keep music separate from sound effects',async()=>{
 const keyboard=await boot('hawk',undefined,'original');keyboard.elements.get('music-button').onclick();keyboard.key('keydown',{code:'Enter',target:{},preventDefault(){}});assert(!keyboard.game.state().running,'settings buttons must not start the game behind the dialog');let prevented=false;keyboard.key('keyup',{code:'Space',preventDefault(){prevented=true;}});assert(!prevented,'Space must retain native keyboard button activation inside settings');
 const app=await boot('hawk',undefined,'original'),media=app.elements.get('music-audio'),select=app.elements.get('music-track-select');assert.equal(select.options.length,9);assert.equal(media.src,undefined);assert.equal(media.loadCalls,undefined);app.elements.get('start-button').onclick();await app.flush(()=>media.playCalls===1);const opening=app.game.music.track.id;assert(media.src.includes(app.game.music.track.path));app.elements.get('pause-music').onclick();assert(app.game.state().paused);assert(!media.paused);await app.elements.get('music-next').onclick();const next=app.game.music.track.id;assert.notEqual(next,opening);media.emit('ended');assert(![opening,next].includes(app.game.music.track.id));app.elements.get('music-volume').value='23';app.elements.get('music-volume').oninput();assert.equal(media.volume,.23);app.elements.get('sound-button').onclick();assert(!media.paused,'SFX toggle must not mute the playlist');app.elements.get('music-toggle').onclick();assert(media.paused);assert.equal(JSON.parse(app.storage.get('thps2-music-qa')).enabled,false);select.value='full-throttle';select.onchange();assert.equal(app.game.music.track.id,'full-throttle');await app.elements.get('music-toggle').onclick();assert(media.src.includes('assets/music/full-throttle.mp3'));select.value='brave-captain';select.onchange();assert.equal(app.game.music.track.id,'brave-captain');assert(media.src.includes('assets/music/brave-captain.mp3'));assert(!media.paused);app.elements.get('music-toggle').onclick();assert(media.paused);assert.equal(app.errors.length,0);
});

test('rolling digital crouch leans request one original squeak until release, while kicks keep priority',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.position.set(29.3458333333,3.3975,6.6916666667);p.normal.set(0,1,0);p.grounded=true;p.speed=8;p.velocity.set(0,0,8);p.heading=0;
 g.step({turn:1,crouch:true},.9);assert(p.grounded);assert(p.leanPose.active);assert.equal(app.audio().calls.filter(c=>c[0]==='trick-232').length,1);g.step({turn:1,crouch:true},.2);assert.equal(app.audio().calls.filter(c=>c[0]==='trick-232').length,1);
 g.step({turn:0,crouch:true},.7);assert(!p.leanPose.active);assert.equal(g.multiplayer.latest.clip,'crouch');g.step({turn:1,crouch:true},.8);assert.equal(app.audio().calls.filter(c=>c[0]==='trick-232').length,2);for(const call of app.audio().calls.filter(c=>c[0]==='trick-232'))assert.deepEqual(call,['trick-232',8192/16383,0]);
 g.respawn();g.step({push:true,turn:1},.1);assert.match(g.multiplayer.latest.clip,/push/);assert.equal(app.errors.length,0);
});

test('native ground traces drive the actual game heading, input accumulator and neutral recovery',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),g=app.game,p=g.physics,e=JSON.parse(fs.readFileSync(new URL('retail-ground-steering-evidence.json',import.meta.url)));app.elements.get('start-button').onclick();
 const face=p.world.faces.find(f=>f.normal.y>.999&&f.triangle.getArea()>10&&!(f.flags&(64|128))&&!(f.surface&256)),spot=face.triangle.getMidpoint(new THREE.Vector3()).add(new THREE.Vector3(0,.06,0));
 for(const trace of e.traces){g.respawn();p.position.copy(spot);p.normal.set(0,1,0);p.heading=0;p.speed=0;p.velocity.set(0,0,0);p.grounded=true;p.groundFace=face;p.steering.setting=trace.setting;let heading=0;
  for(const row of trace.rows){const i=row.input;g.step({turn:i.left?-1:i.right?1:i.axis/128,steerAxis:i.axis,steerLeft:i.left,steerRight:i.right,brake:i.brake},1/30);heading-=(row.after.lean>>12)*Math.PI*2/4096;assert.equal(p.steering.lean,row.after.lean);assert.equal(p.steering.turning,row.after.turning);assert.equal(p.steering.sharp,row.after.sharp);assert(Math.abs(p.heading-heading)<1e-8);assert(p.grounded);}
 }assert.equal(app.errors.length,0);
});

test('game simulation uses recovered Traditional air rates and returns to neutral without moving the flight path',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),g=app.game,p=g.physics,s=new AirSteering();app.elements.get('start-button').onclick();p.position.set(0,100,0);p.heading=0;p.grounded=false;p.velocity.set(0,0,0);p.vertGuide=null;let heading=0;
 for(let i=0;i<60;i++){g.step({nativeAir:true,steerAxis:127},1/120);heading-=s.step(1/120,{axis:127},{stat:p.stats.values[4]});assert(Math.abs(p.heading-heading)<1e-8);assert.equal(p.position.x,0);assert.equal(p.position.z,0);}
 for(let i=0;i<4;i++){g.step({nativeAir:true,steerAxis:0},1/120);heading-=s.step(1/120,{axis:0},{stat:p.stats.values[4]});assert(Math.abs(p.heading-heading)<1e-8);}
 assert.equal(p.airSteering.lean,0);assert.equal(app.errors.length,0);
});

test('held lean poses reuse local skin buffers while motion, networking, frame changes and character swaps still update',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.position.set(29.3458333333,3.3975,6.6916666667);p.normal.set(0,1,0);p.grounded=true;p.speed=1;p.velocity.set(0,0,1);p.heading=0;const input={turn:1,crouch:true};g.step(input,.7);for(let n=0;n<10;n++)g.step(input,0);
 const avatar=g.scene.children[1],meshes=[];avatar.traverse(m=>{if(m.isMesh)meshes.push(m);});const versions=meshes.map(m=>m.geometry.attributes.position.version),before=g.performance().animation,position=avatar.position.clone();for(let n=0;n<60;n++)g.step(input,1/120);assert(avatar.position.distanceTo(position)>.1);assert.deepEqual(meshes.map(m=>m.geometry.attributes.position.version),versions);assert.equal(g.performance().animation.skinUpdates,before.skinUpdates);assert(g.performance().animation.heldPoseSkips>=before.heldPoseSkips+60);assert.equal(g.multiplayer.latest.rate,0);
 g.step({turn:-1,crouch:true},.2);assert(g.performance().animation.skinUpdates>before.skinUpdates);const select=app.elements.get('character-select');select.value='steamer';await select.onchange();const count=g.performance().animation.skinUpdates;g.step(input,.1);assert(g.performance().animation.skinUpdates>count);assert.equal(g.multiplayer.latest.character,'steamer');assert.equal(app.errors.length,0);
});

test('remote held lean frames reuse skin buffers but still move and invalidate on character replacement',async()=>{
 const app=await boot('hawk',undefined,'original'),oldDocument=globalThis.document;globalThis.document={createElement:()=>new Element()};
 try{const shared=app.game.multiplayer,packet={v:1,seq:1,p:[1,2,3],r:[0,0,0],clip:'clip-9',phase:.5,rate:0,loop:false,character:'hawk'};shared.receive('lean-peer',packet);await app.flush(()=>shared.peers.get('lean-peer')?.body);const peer=shared.peers.get('lean-peer');shared.render();const versions=peer.meshes.map(m=>m.geometry.attributes.position.version);for(let i=0;i<60;i++)shared.render();assert.deepEqual(peer.meshes.map(m=>m.geometry.attributes.position.version),versions);
 shared.receive('lean-peer',{...packet,seq:2,p:[4,2,3]});peer.samples=peer.samples.slice(-1);shared.render();assert.equal(peer.group.position.x,4);assert.deepEqual(peer.meshes.map(m=>m.geometry.attributes.position.version),versions);shared.receive('lean-peer',{...packet,seq:3,phase:.4});peer.samples=peer.samples.slice(-1);shared.render();assert(peer.meshes.some((m,i)=>m.geometry.attributes.position.version>versions[i]));
 shared.receive('lean-peer',{...packet,seq:4,character:'steamer'});await app.flush(()=>peer.rig.source==='steam2b.psx');shared.render();assert(peer.lastSkin.meshes===peer.meshes);for(const m of peer.meshes)assert([...m.geometry.attributes.position.array].every(Number.isFinite));shared.remove('lean-peer');
 }finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});

test('authored bail scripts recover in place, change pose and board mask, share the mask online and restore kicking',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),g=app.game,p=g.physics,origin=p.position.clone(),clips=new Set(),sounds=new Set();
 app.elements.get('start-button').onclick();
 for(const selector of [0,1,2,3,6,7,8,9,12,14,15,16,18,19,20,21]){
  g.respawn();p.position.copy(origin);p.velocity.set(0,0,selector===0?20:4);p.speed=p.velocity.length();const resets=g.state().resetCount;
  g.bail('BAIL',selector);assert(g.state().bailing);let hidden=false;
  for(let n=0;n<1800&&g.state().bailing;n++){
   g.step({},1/120);clips.add(g.multiplayer.latest.clip);const state=g.state();hidden||=state.boardHidden;
   assert.equal(g.multiplayer.latest.boardHidden,state.boardHidden);
   const avatar=g.scene.children[1];for(const index of [16,17,18])assert.equal(avatar.getObjectByName('body-'+index).visible,!state.boardHidden);
  }
  assert(!g.state().bailing,'selector '+selector+' must recover');assert.equal(g.state().resetCount,resets,'recovery must not teleport');assert(!g.state().boardHidden);assert(!p.nativeBail);assert(p.grounded);assert.equal(p.kick.lockout,4);g.step({push:true},.5);assert([1,3].includes(p.kick.clip),'kicking resumes for selector '+selector);
  if(selector===1)assert(hidden,'slow bail removes the board during recovery');
 }
 for(const call of app.audio().calls)sounds.add(call[0]);assert(clips.size>=9);assert([...sounds].some(s=>/^trick-19/.test(s)));assert.equal(app.errors.length,0);
});

test('every startup character selection applies its own native charge and launch to actual held-release input, including Special',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),select=app.elements.get('character-select'),p=app.game.physics,spawn=p.position.clone();
 for(const option of select.options){
  select.value=option.value;await select.onchange();assert.equal(p.characterStats.character,option.value);assert.equal(p.stanceMirrored,CHARACTER_STAT_DATA.skaters[option.value].naturalMirrored);
  for(const special of [false,true]){
   p.respawn(spawn);if(special)p.special.land(3000);app.game.step({crouch:true},.6);assert(p.grounded,option.value+' remains supported while preparing');
   const stats=p.stats,frames=15-Math.trunc((stats.air+stats.ollie)/20);assert.equal(p.jumpChargeSeconds,frames/30);
   assert.equal(p.kick.maxSpeed,kickSpeedLimit(special,220,stats.speed),'crouched kick cap also uses selected character/Special/stance stats');
   assert.equal(p.normal.y,1,'test uses the flat authored spawn');const expected=retailJumpVelocity(frames,1,{stats});
   app.game.step({crouch:false},1/120);assert(!p.grounded);assert(Math.abs(p.velocity.y-(expected-AIR_GRAVITY/120))<1e-8,option.value+' release uses selected native stats');
  }
 }
 app.elements.get('start-button').onclick();assert.equal(p.characterStats.character,app.game.state().character);assert.equal(app.errors.length,0);
});
test('start screen remembers a skater, waits for a changed model and starts with the matching rig and network identity',async()=>{
 const app=await boot(),select=app.elements.get('character-select'),start=app.elements.get('start-button');
 assert.equal(select.options.length,12);assert.equal(select.value,'mullen');assert.equal(app.game.state().character,'mullen');assert.equal(app.elements.get('start-screen').hidden,false);
 app.block('skater-steamer.json');select.value='steamer';const pending=select.onchange();await setImmediate();assert(start.disabled);start.onclick();assert.equal(app.game.state().running,false);
 app.unblock();await pending;assert(!start.disabled);assert.equal(app.game.state().character,'steamer');assert.equal(app.storage.get('thps2-character-qa'),'steamer');
 start.onclick();assert(app.game.state().running);assert(app.elements.get('start-screen').hidden);app.game.step({push:true},.5);assert.equal(app.game.multiplayer.latest.character,'steamer');
 const avatar=app.game.scene.children[1];assert.equal(avatar.children.length,19);const positions=[];avatar.traverse(o=>{if(o.isMesh)positions.push(...o.geometry.attributes.position.array);});assert(positions.every(Number.isFinite));
 assert.equal(app.game.physics.stanceMirrored,true,'Steamer starts in her natural goofy stance');app.game.step({fakie:true},1.2);assert.equal(avatar.scale.x,1);assert.equal(app.game.multiplayer.latest.mirrored,false);assert.equal(app.errors.length,0);
});
test('controller shoulders cycle characters once per press before Start',async()=>{
 const app=await boot('hawk'),buttons=Array.from({length:16},()=>({pressed:false})),pad={connected:true,axes:[0,0,0,0],buttons};app.pad(pad);
 buttons[5].pressed=true;app.frame(1);await app.flush(()=>!app.elements.get('start-button').disabled);assert.equal(app.game.state().character,'burnquist');
 app.frame(20);assert.equal(app.game.state().character,'burnquist');buttons[5].pressed=false;app.frame(40);buttons[5].pressed=true;app.frame(60);await app.flush(()=>!app.elements.get('start-button').disabled);assert.equal(app.game.state().character,'campbell');
 buttons[5].pressed=false;buttons[9].pressed=true;app.frame(80);assert(app.game.state().running);assert.equal(app.game.state().character,'campbell');assert.equal(app.errors.length,0);
});
test('a failed character texture keeps the previous skater usable and can be retried',async()=>{
 const app=await boot('hawk'),select=app.elements.get('character-select');app.failTexture('hd/skater-muska.png');select.value='muska';await select.onchange();
 assert.equal(app.game.state().character,'hawk');assert.equal(select.value,'hawk');assert(!app.elements.get('start-button').disabled);assert.match(app.elements.get('character-status').textContent,/Could not load/);
 app.failTexture(null);select.value='muska';await select.onchange();assert.equal(app.game.state().character,'muska');assert(!app.elements.get('start-button').disabled);
});
test('remote skaters load their selected rig, mirror the body without the nameplate, and dispose replaced meshes',async()=>{
 const app=await boot('hawk'),previousDocument=globalThis.document;globalThis.document={createElement:()=>new Element()};
 try{
  const shared=app.game.multiplayer,packet={v:1,seq:1,p:[1,2,3],r:[0,0,0],clip:'clip-137',phase:.2,loop:false,character:'mullen',mirrored:true,boardHidden:true};
  shared.receive('remote-test',packet);await app.flush(()=>shared.peers.get('remote-test')?.body);const peer=shared.peers.get('remote-test');
  shared.render();assert.equal(peer.rig.source,'mullen2b.psx');assert.equal(peer.body.scale.x,-1);assert.equal(peer.group.scale.x,1);assert.equal(peer.label.parent,peer.group);
  for(const index of [16,17,18])assert(!peer.body.getObjectByName('body-'+index).visible);
  let disposed=0;const oldCount=peer.meshes.length;for(const m of peer.meshes)m.geometry.addEventListener('dispose',()=>disposed++);
  shared.receive('remote-test',{...packet,seq:2,character:'steamer',mirrored:false,boardHidden:false});await app.flush(()=>peer.rig.source==='steam2b.psx');shared.render();for(const index of [16,17,18])assert(peer.body.getObjectByName('body-'+index).visible);
  assert.equal(disposed,oldCount);assert.equal(peer.body.scale.x,1);assert.equal(peer.meshes.length,28);for(const m of peer.meshes)assert([...m.geometry.attributes.position.array].every(Number.isFinite));
  assert.equal(peer.shadow.name,'skater-posed-shadow');let shadowDisposed=false;peer.shadow.geometry.addEventListener('dispose',()=>shadowDisposed=true);shared.remove('remote-test');assert.equal(shared.peers.size,0);assert(shadowDisposed);
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});
test('a slower previous selection cannot overwrite the final character choice',async()=>{
 const app=await boot('hawk'),select=app.elements.get('character-select');app.block('skater-muska.json');select.value='muska';const first=select.onchange();await setImmediate();
 select.value='mullen';await select.onchange();assert.equal(app.game.state().character,'mullen');app.unblock();await first;
 assert.equal(app.game.state().character,'mullen');assert.equal(select.value,'mullen');assert(!app.elements.get('start-button').disabled);assert.equal(app.storage.get('thps2-character-qa'),'mullen');assert.equal(app.errors.length,0);
});
test('Free Skate can equip another skater’s special, play its real script and request its original sound',async()=>{
 const app=await boot('hawk');app.elements.get('tricks-button').onclick();const list=app.elements.get('trick-list');assert(list.children.length>=60);
 const christ=list.children.find(li=>li.children[0].textContent.startsWith('Christ Air'));assert(christ);christ.children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('start-button').onclick();
 const p=app.game.physics;p.position.set(-49,100,64);p.grounded=false;p.vertGuide=null;p.velocity.set(0,0,0);p.special.land(3000);assert(p.special.active);
 app.game.step({turn:-1,spinRate:0},1/120);app.game.step({spinRate:0},1/120);app.game.step({turn:1,spinRate:0,grab:true},1/120);app.game.step({spinRate:0,grab:true},.6);
 assert.match(app.elements.get('combo-name').textContent,/Christ Air/);assert(app.audio().calls.some(c=>c[0]==='trick-162'&&Math.abs(c[1]-8192/16383)<1e-9));assert.equal(app.errors.length,0);
});
test('startup defaults to hidden 720 controls while QA can select Traditional explicitly',async()=>{
 const app=await boot('hawk');assert.equal(app.elements.get('controls-select').value,'720');assert.match(html,/<label[^>]*hidden>Controls <select id="controls-select">/);assert.match(app.elements.get('controls-copy').textContent,/X kicks/);assert.equal(app.elements.get('flip-key').textContent,'J / RT');
 const traditional=await boot('hawk','traditional');assert.equal(traditional.elements.get('controls-select').value,'traditional');assert.match(traditional.elements.get('controls-copy').textContent,/Up or X pushes/);
});

test('actual controller LT grabs and RT kickflips in both modes, with matching help and no trigger transfer chord',async()=>{
 for(const mode of ['traditional','720']){
  const app=await boot('hawk',mode,'original'),g=app.game,p=g.physics,pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
  assert.match(app.elements.get('trick-input-help').textContent,/J \/ RT for flip and K \/ LT for grab/);assert.doesNotMatch(app.elements.get('movement-help').textContent,/both triggers/);
  app.elements.get('start-button').onclick();app.pad(pad);let time=0;app.frame(time);
  for(const [button,name] of [[6,/Indy/],[7,/Kickflip/]]){
   g.respawn();p.position.set(0,100,0);p.grounded=false;p.velocity.set(0,0,0);p.vertGuide=null;p.airtime=.3;pad.buttons[button]={pressed:false,value:.8};
   const seen=new Set();for(let i=0;i<80;i++){app.frame(time+=1000/120);seen.add(g.multiplayer.latest.clip);}
   assert.match(g.state().trick,name,mode+' trigger '+button);assert([...seen].some(clip=>new RegExp(name.source,'i').test(clip)));assert(!p.airTransfer);assert.equal(p.kick.playback,null);
   pad.buttons[button].value=0;for(let i=0;i<10;i++)app.frame(time+=1000/120);
  }
  assert.equal(app.errors.length,0);
 }
});

test('original manual inputs animate and score on the real park, suppress kicks and exit into an ollie',async()=>{
 const app=await boot('hawk');app.elements.get('start-button').onclick();const p=app.game.physics;p.speed=9;
 app.game.step({direction:1},1/120);app.game.step({direction:2},1/120);assert.equal(app.game.state().manual,1);
 app.game.step({direction:2,brake:true,manualExit:false,push:true},.8);assert.equal(app.game.state().manual,1);assert.equal(p.kick.playback,null);assert.match(app.elements.get('combo-name').textContent,/MANUAL/);assert(app.game.state().combo>=100);
 const clips=JSON.parse(fs.readFileSync(new URL('assets/animations.json',dist))).clips;assert.equal(clips.find(c=>c.name===app.game.multiplayer.latest.clip).index,40);assert(app.game.multiplayer.latest.range);
 app.game.step({crouch:true},.12);app.game.step({crouch:false},1/120);assert.equal(app.game.state().manual,0);assert(!p.grounded);assert.equal(app.errors.length,0);
});

test('kicking still accelerates and animates in both profiles while its sound is muted',async()=>{
 for(const controls of ['traditional','720']){const app=await boot('hawk',controls,'original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.respawn(new THREE.Vector3(29.3458333333,3.3975,6.6916666667),0);g.step({},.3);app.audio().calls.length=0;g.step({push:true,absolute:controls==='720'},.5);assert(p.speed>2);assert(p.kick.playback);assert(!app.audio().calls.some(c=>c[0]==='push'));assert(app.audio().loopCalls.some(c=>c[0].startsWith('surface-')));assert.equal(app.errors.length,0);}
});

test('manuals ignore balance and hold a fixed score until cancelled',async()=>{
 const {World}=await import('../dist/physics.js');const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:0});
 for(const controls of ['traditional','720']){
  const app=await boot('hawk',controls,'original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.world=new World([face([-10000,0,-10000],[10000,0,10000],[10000,0,-10000]),face([-10000,0,-10000],[-10000,0,10000],[10000,0,10000])]);p.respawn(new THREE.Vector3(0,.06,0),0);g.step({},.3);p.speed=30;p.velocity.set(0,0,30);g.step({direction:1},1/120);g.step({direction:2},1/120);assert.equal(g.state().manual,1);g.step({manualExit:false},.5);const score=g.state().combo;assert(score>0);g.balance.manual.lean=100000;
  g.step({manualExit:false,balanceY:1},15);assert.equal(g.state().manual,1);assert(!g.state().bailing);assert.equal(g.state().combo,score);assert(app.elements.get('balance').hidden);g.step({brake:true,manualExit:true},.1);assert.equal(g.state().manual,0);assert(!g.state().bailing);assert(g.state().combo>0||g.state().total>0);assert.equal(app.errors.length,0);
 }
});

test('grinds hold without balance or score growth and release without a forced bail',async()=>{
 for(const controls of ['traditional','720']){
  const app=await boot('hawk',controls,'original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();approachRail(app);g.step({absolute:controls==='720',grind:true,direction:1},.3);assert(p.grind);g.rules.step=()=>{};const score=g.state().combo,rail=p.grind.rail,start=p.position.clone(),direction=rail.b.clone().sub(rail.a).normalize().multiplyScalar(p.grind.sign);p.grind.rail={...rail,a:start.clone(),b:start.clone().addScaledVector(direction,10000)};p.grind.sign=1;p.grind.t=0;p.grind.length=10000;g.balance.rail.lean=100000;
  g.step({absolute:controls==='720',grind:true},60);assert(p.grind);assert(!g.state().bailing);assert.equal(g.state().combo,score,app.elements.get('combo-name').textContent);assert(app.elements.get('balance').hidden);p.grind.t=0;p.position.copy(start);g.step({absolute:controls==='720',grind:false},1.5);assert(!p.grind);assert(!g.state().bailing);assert(g.state().combo>0||g.state().total>0);assert.equal(app.errors.length,0);
 }
});

test('Free Skate manual specials equip across characters, require Special and play original cues',async()=>{
 const app=await boot('hawk');app.elements.get('tricks-button').onclick();const casper=app.elements.get('trick-list').children.find(li=>li.children[0].textContent.startsWith('MANUAL · Casper ·'));assert(casper);casper.children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('start-button').onclick();const p=app.game.physics;p.speed=9;
 const input=()=>{app.game.step({direction:3},1/120);app.game.step({direction:0},1/120);app.game.step({direction:2,grab:true},1/120);app.game.step({},1/120);};
 input();assert.equal(app.game.state().manual,0);p.special.land(3000);input();assert.equal(app.game.state().manual,1);
 app.game.step({},1);assert.match(app.elements.get('combo-name').textContent,/Casper/);assert(app.audio().calls.some(c=>c[0]==='trick-162'));assert(app.audio().calls.some(c=>c[0]==='trick-178'));assert.equal(p.kick.playback,null);
 app.game.step({brake:true},.6);assert.equal(app.game.state().manual,0);assert.equal(app.errors.length,0);
 app.elements.get('pause-tricks').onclick();const extra=app.elements.get('trick-list').children.find(li=>li.children[0].textContent.startsWith('MANUAL · One Foot 5-0 Manual'));assert(extra);assert.match(extra.children[1].textContent,/L3 \+ R3 \/ I \/ touch Manual/);extra.children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('resume-button').onclick();p.speed=9;p.special.land(3000);
 app.game.step({manual:true},.8);assert.equal(app.game.state().manual,1);assert.match(app.elements.get('combo-name').textContent,/One Foot 5-0 Manual/);app.game.step({},1/120);assert.equal(app.game.state().manual,0);assert.equal(app.errors.length,0);
});

test('720 X and Traditional forward inputs use the recovered fakie travel frame in the actual game loop',async()=>{
 for(const mode of ['720','traditional']){
  const app=await boot('hawk',mode);if(mode==='traditional'){app.elements.get('controls-select').value='traditional';app.elements.get('controls-select').onchange();}app.elements.get('start-button').onclick();const p=app.game.physics,buttons=Array.from({length:16},()=>({pressed:false})),pad={connected:true,axes:[0,0,0,0],buttons};if(mode==='720')buttons[2].pressed=true;else pad.axes[1]=-1;app.pad(pad);let time=0;
  for(const mirrored of [false,true]){
   app.game.respawn();p.stanceMirrored=mirrored;p.speed=-9;p.velocity.set(Math.sin(p.heading)*-9,0,Math.cos(p.heading)*-9);const incoming=p.velocity.clone(),heading=p.heading;app.audio().calls.length=0;
   for(let i=0;i<26;i++){app.frame(time);time+=1000/120;}
   assert(p.speed>0,mode);assert.equal(p.stanceMirrored,!mirrored);assert(Math.abs(p.heading-heading-Math.PI)<1e-9,JSON.stringify({mode,heading,actual:p.heading,speed:p.speed,position:p.position.toArray(),normal:p.normal.toArray()}));assert(p.velocity.dot(incoming)>0,'kicks must follow the original incoming travel');assert(p.kick.playback);assert.equal(app.errors.length,0);
  }
 }
});

test('Marseille builds actual point lights at the authored lamps and links their bulb textures to emission',async()=>{
 const app=await boot('hawk'),lights=app.game.scene.children.filter(o=>o.isPointLight);assert.equal(lights.length,12);assert(lights.every(o=>o.name.startsWith('park-lamp-')));assert(lights.filter(o=>o.castShadow).length<=1);
 const bulbs=[];app.game.scene.traverse(o=>{if(o.isMesh&&o.material?.userData.parkLamp)bulbs.push(o.material);});assert(bulbs.length);assert(bulbs.every(m=>m.isMeshStandardMaterial&&m.emissiveMap.userData.assetPath==='assets/marseille-eacbaa2f.png'));assert.equal(app.errors.length,0);
});


function approachRail(app,{mirrored=false,backwards=false}={}){
 const p=app.game.physics,rail=app.game.rails.reduce((a,b)=>a.a.distanceTo(a.b)>b.a.distanceTo(b.b)?a:b),direction=rail.b.clone().sub(rail.a).normalize();
 p.position.lerpVectors(rail.a,rail.b,.2).add(new THREE.Vector3(0,.7,0));p.velocity.copy(direction).multiplyScalar(12);p.heading=Math.atan2(direction.x,direction.z)+(backwards?Math.PI:0);p.stanceMirrored=mirrored;p.grounded=false;p.grind=null;p.vertGuide=null;p.airtime=.3;p.jumpLock=0;p.lastGroundPosition.copy(p.position).add(new THREE.Vector3(direction.z,0,-direction.x));return rail;
}

test('real Marseille rails select native approach variants, source poses and callbacks without generic grind points',async()=>{
 const app=await boot('hawk');app.elements.get('start-button').onclick();
 const {railGrindContext,grindTableIndex}=await import('../dist/grind-tricks.js'),{AirTrickScript}=await import('../dist/trick-script.js'),bank=JSON.parse(fs.readFileSync(new URL('assets/trick-table.json',dist))),clips=JSON.parse(fs.readFileSync(new URL('assets/animations.json',dist))).clips;
 for(const mirrored of [false,true])for(const backwards of [false,true]){
  app.game.respawn();approachRail(app,{mirrored,backwards});app.game.step({grind:true,direction:1},1/120);const p=app.game.physics;assert(p.grind);assert.equal(p.grind.entry.mirrored,mirrored);assert.equal(p.grind.entry.heading,Math.atan2(p.velocity.x,p.velocity.z)+(backwards?Math.PI:0));
  const ctx={...railGrindContext(p,app.game.world),mirrored},expected=new AirTrickScript(bank,clips,{random:()=>0});expected.start({kind:'grind',action:'grind',script:bank.grindTable[grindTableIndex(ctx,1)]},ctx);
  app.game.step({grind:true,direction:1},.5);for(let i=0;i<15;i++)expected.advance(1/30);const award=expected.drain().find(e=>e.type==='award');assert.equal(app.game.state().grindName,award.name);assert.equal(app.game.state().combo,award.points);assert.equal(clips.find(c=>c.name===app.game.multiplayer.latest.clip).index,expected.clip.index);assert.equal(app.game.state().multiplier,1);
  app.game.step({grind:true},.7);assert.equal(app.game.state().combo,award.points,'grind hold time cannot increase points');
  app.game.step({grind:true,jump:true},1/120);assert(!p.grind);app.game.step({},.1);assert.equal(app.errors.length,0);
 }
});

test('a recent ramp contact cannot turn a level-body along-rail approach into a blocked lip request',async()=>{
 const app=await boot('hawk');app.elements.get('start-button').onclick();approachRail(app);const p=app.game.physics;p.groundFace=app.game.world.faces.find(f=>(f.surface&32)&&f.normal.y>.1&&f.normal.y<.7);assert(p.groundFace);p.normal.set(0,1,0);app.game.step({grind:true,direction:1},1/120);assert(p.grind);assert(!p.lip);assert.equal(app.errors.length,0);
});

test('all20 key-bound grinds equip in Free Skate and enter their recovered scripts on a real rail',async()=>{
 const app=await boot('hawk'),bank=JSON.parse(fs.readFileSync(new URL('assets/trick-table.json',dist))),clips=JSON.parse(fs.readFileSync(new URL('assets/animations.json',dist))).clips,{AirTrickScript}=await import('../dist/trick-script.js'),{railGrindContext}=await import('../dist/grind-tricks.js');
 for(const row of bank.catalog.filter(r=>r.kind==='grind')){
  app.elements.get('tricks-button').onclick();const item=app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='GRIND · '+row.name+(row.special?' · SPECIAL':''));assert(item,row.name);item.children[2].onclick();app.elements.get('close-tricks').onclick();
  app.game.respawn();app.elements.get('start-button').onclick();const p=app.game.physics;
  for(const direction of row.buttons.slice(0,-1)){app.game.step({direction:0},1/120);app.game.step({direction},1/120);}
  approachRail(app);p.special.land(3000);app.game.step({direction:row.buttons.at(-2),grind:true},1/120);assert(p.grind,row.name);const expected=new AirTrickScript(bank,clips,{random:()=>0});expected.start({...row,kind:'grind',action:'grind'},{...railGrindContext(p,app.game.world),mirrored:false,naturalMirrored:bank.skaters.hawk.naturalMirrored});for(let i=0;i<21;i++)expected.advance(1/30);const award=expected.drain().find(e=>e.type==='award');app.game.step({grind:true},.7);assert.equal(app.game.state().grindName,award.name,row.name);assert(app.game.state().combo>0,row.name);assert.equal(app.errors.length,0,row.name);app.game.step({grind:false},1);assert(!app.game.state().bailing,row.name+' release must not run a bail exit script');
 }
 assert(app.audio().calls.some(c=>c[0]==='trick-162'));assert(app.audio().calls.some(c=>c[0]==='trick-231'));
});

function approachCoping(app){
 const p=app.game.physics,floor=app.game.world.ground(-49.12,61.7,6,-5);assert(floor.normal.y<1500/4096);p.position.set(-49.12,3.4,61.7);p.velocity.set(0,12,4);p.heading=0;p.normal.copy(floor.normal);p.groundFace=floor.face;p.grounded=false;p.grind=null;p.vertGuide=null;p.airtime=.3;p.jumpLock=0;p.lastGroundPosition.set(-49.12,floor.y+.06,61.7);
}
for(const character of ['hawk','rowley'])for(const mode of ['traditional','720'])test('all12 lip moves hold above Marseille coping and return onto support: '+character+' '+mode,async()=>{
 const app=await boot(character,mode),advance=app.game.step;app.game.step=(input,seconds)=>advance({absolute:mode==='720',...input},seconds);const bank=JSON.parse(fs.readFileSync(new URL('assets/trick-table.json',dist)));
 for(const row of bank.catalog.filter(r=>r.kind==='lip')){
  app.elements.get('tricks-button').onclick();const item=app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='LIP · '+row.name+(row.special?' · SPECIAL':''));assert(item,row.name);item.children[2].onclick();app.elements.get('close-tricks').onclick();app.game.respawn();app.elements.get('start-button').onclick();
  for(const direction of row.buttons.slice(0,-1)){app.game.step({direction:0},1/120);app.game.step({direction},1/120);}
  approachCoping(app);const p=app.game.physics;p.special.land(3000);app.game.step({direction:row.buttons.at(-2)??0,grind:true},1/120);assert(app.game.state().lip,row.name);assert(!p.grind,row.name);assert.equal(app.game.state().trick,row.name);const held=p.position.clone();
  for(let i=0;app.game.state().lipTicks<3&&i<100;i++)app.game.step({grind:true},1/30);
  assert(app.game.state().lip,row.name+' held');assert(p.position.distanceTo(held)<1e-9,row.name+' stationary');assert(app.game.state().combo>0,row.name+' scored');const avatar=app.game.scene.children[1],bounds=new THREE.Box3().setFromObject(avatar,true);assert(bounds.max.y>p.lip.entry.position[1]+.4,row.name+' body must extend above coping, not hang entirely below the ramp');
  app.game.step({grind:true},6);const capped=app.game.state().combo;assert(!app.game.state().bailing&&app.game.state().lip,row.name+' no timed bail');app.game.step({grind:true},10);assert.equal(app.game.state().combo,capped,row.name+' hold points capped');assert(p.position.distanceTo(held)<1e-9,row.name+' long hold stays seated');
  for(let i=0;app.game.state().lip&&i<100;i++)app.game.step({},1/30);
  assert(!app.game.state().lip,row.name+' released');assert(p.position.z<62.04,row.name+' returns inside '+JSON.stringify({p:p.position.toArray(),held:held.toArray(),normal:p.normal.toArray()}));assert(!p.vertGuide,row.name+' no curtain snap');assert(app.game.state().combo>0||app.game.state().total>0,row.name+' no false bail');assert.equal(app.errors.length,0,row.name);
  let supported=false;for(let tick=0;tick<180;tick++){app.game.step({},1/120);assert(p.position.y>-.1,row.name+' must not fall under the map');if(p.grounded){supported=true;const floor=app.game.world.ground(p.position.x,p.position.z,p.position.y+.2,p.position.y-2);assert(floor);assert(p.position.y>=floor.y+.059,row.name+' wheel clearance');}}assert(supported,row.name+' return must reach solid support');
 }
 assert(app.audio().calls.some(c=>c[0]==='trick-6'));assert(app.audio().calls.some(c=>c[0]==='trick-5'));
});

test('axle stall and rock n roll catch natural Marseille approaches before the ordinary airborne grind delay',async()=>{
 const bank=JSON.parse(fs.readFileSync(new URL('assets/trick-table.json',dist)));
 for(const mode of ['traditional','720']){const app=await boot('hawk',mode);app.elements.get('start-button').onclick();assert.equal(app.game.world.rampGeometry.renderTriangles,16823);assert(app.game.world.rampGeometry.precompiled);
  for(const name of ['BS Axle Stall','Rock n Roll'])for(const speed of [8,18,28])for(const angle of [-.2,0,.2]){
   app.game.respawn();app.elements.get('tricks-button').onclick();const item=app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='LIP · '+name);assert(item);item.children[2].onclick();app.elements.get('close-tricks').onclick();const row=bank.catalog.find(r=>r.name===name),p=app.game.physics,floor=app.game.world.ground(-49.12,60.2,6,-5);assert(floor);
   p.position.set(-49.12,floor.y+.06,60.2);p.normal.copy(floor.normal);p.groundFace=floor.face;p.grounded=true;p.heading=angle;p.speed=speed;const forward=new THREE.Vector3(Math.sin(angle),0,Math.cos(angle));forward.y=-(p.normal.x*forward.x+p.normal.z*forward.z)/p.normal.y;forward.normalize();p.velocity.copy(forward).multiplyScalar(speed);p.jumpLock=0;p.lastGroundPosition.copy(p.position);
   let caught=false;for(let tick=0;tick<180;tick++){app.game.step({absolute:mode==='720',direction:row.buttons.at(-2),grind:true},1/120);assert(!p.grind,'requested lip must not fall back to an early ordinary grind: '+[mode,name,speed,angle,tick]);if(p.lip){caught=true;break;}}
   assert(caught,'natural lip catch '+[mode,name,speed,angle]);assert.equal(app.game.state().trick,name);assert.equal(app.errors.length,0);
  }
 }
});

test('real lip holds preserve selected character stats but no longer expire with native duration or Special changes',async()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-hangtime-lip-evidence.json',import.meta.url)));
 for(const character of ['mullen','rowley']){
  const app=await boot(character),item=(()=>{app.elements.get('tricks-button').onclick();return app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='LIP · Gymnast Plant');})();item.children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('start-button').onclick();
  for(const special of [false,true])for(const switched of [false,true]){
   app.game.respawn();const p=app.game.physics;p.stanceMirrored=p.characterStats.profile.naturalMirrored!==switched;if(special)p.special.land(3000);
   app.game.step({direction:1},1/120);approachCoping(app);app.game.step({direction:1,grind:true},1/120);assert(app.game.state().lip);
   const row=evidence.cases.find(c=>c.character===character&&c.special===special&&c.switched===(p.stanceMirrored!==p.characterStats.profile.naturalMirrored));assert.equal(p.stats.lipBalance,row.lipBalance);
   const oldLimit=Math.min(...row.holds.filter(h=>h.limit===20&&h.events.some(e=>e.type==='bail')).map(h=>h.ticks));app.game.step({grind:true},6);assert(app.game.state().lipTicks>oldLimit);assert.equal(app.game.state().lipTicks,90);const score=app.game.state().combo;app.game.step({grind:true},6);
   assert(app.game.state().lip&&!app.game.state().bailing,JSON.stringify({character,special,switched}));assert.equal(app.game.state().combo,score);assert.doesNotMatch(app.elements.get('notice').textContent,/LIP HOLD TOO LONG/);
  }
  if(character==='mullen'){
   app.game.respawn();const p=app.game.physics;p.special.land(3000);app.game.step({direction:1},1/120);approachCoping(app);app.game.step({direction:1,grind:true},1/120);
   for(let i=0;i<400&&app.game.state().lipTicks<11;i++)app.game.step({grind:true},1/120);assert(app.game.state().lip);assert.equal(app.game.state().lipTicks,11);
   p.special.reset();app.game.step({grind:true},.1);assert(app.game.state().lip&&!app.game.state().bailing,'Special expiry cannot end an admitted lip hold');const regular=evidence.cases.find(c=>c.character===character&&!c.special&&c.switched===(p.stanceMirrored!==p.characterStats.profile.naturalMirrored));assert.equal(p.stats.lipBalance,regular.lipBalance);app.game.step({},1);assert(!app.game.state().lip&&!app.game.state().bailing,'release still exits after live stat changes');
  }
  assert.equal(app.errors.length,0);
 }
});
test('lip specials require Special and flat approaches keep grinding while long admitted holds cap points until release',async()=>{
 const app=await boot('hawk');app.elements.get('tricks-button').onclick();const item=app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='LIP · Ho Ho Handplant · SPECIAL');item.children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('start-button').onclick();
 const input=()=>{app.game.step({direction:3},1/120);app.game.step({direction:0},1/120);app.game.step({direction:4},1/120);};input();approachCoping(app);app.game.step({direction:4,grind:true},1/120);assert.notEqual(app.game.state().trick,'Ho Ho Handplant');
 app.game.respawn();input();approachRail(app);app.game.physics.special.land(3000);app.game.step({direction:4,grind:true},1/120);assert(!app.game.state().lip);assert(app.game.physics.grind,'a flat approach remains a grind');
 app.game.respawn();input();approachCoping(app);app.game.physics.special.land(3000);app.game.step({direction:4,grind:true},1/120);assert(app.game.state().lip);app.game.step({grind:true},6);const capped=app.game.state().combo;assert(capped>0);app.game.step({grind:true},6);assert(app.game.state().lip&&!app.game.state().bailing);assert.equal(app.game.state().combo,capped);app.game.step({},1.5);assert(!app.game.state().lip&&!app.game.state().bailing);assert(app.game.state().combo>0||app.game.state().total>0);assert.equal(app.errors.length,0);
});

test('a standing ride up the north bowl can enter a lip from the actual air guide',async()=>{
 const app=await boot('hawk');app.elements.get('tricks-button').onclick();const item=app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='LIP · Gymnast Plant');item.children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('start-button').onclick();const p=app.game.physics;p.respawn(new THREE.Vector3(-49.1208333333,1,50),0);let holding=false;
 for(let i=0;i<900&&!app.game.state().lip;i++){holding||=!!p.vertGuide;app.game.step({push:p.position.z<58,crouch:false,grind:holding,direction:holding?1:0},1/120);}
 assert(app.game.state().lip,'standing ramp approach must reach the lip state');assert.equal(app.game.state().trick,'Gymnast Plant');assert(p.lip.entry.guideHeading!==undefined);const avatar=app.game.scene.children[1],{skaterOrientation}=await import('../dist/skater-orientation.js');assert(avatar.position.distanceTo(p.position)<1e-7,'lip body root must not receive the wheel offset');assert(avatar.quaternion.angleTo(skaterOrientation(p.normal,p.heading,p.lip.entry.guideHeading))<1e-7,'retain the captured guide-facing frame');assert.equal(app.errors.length,0);
});

test('Marseille renders native rolling pitches on its own bank and plays recovered landed combo feedback',async()=>{
 const app=await boot('hawk');app.elements.get('tricks-button').onclick();const move=app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='The 900 · SPECIAL');assert(move);move.children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone();
 app.game.step({push:true},.4);const roll=app.audio().loopCalls.find(c=>c[0].startsWith('surface-')&&c[1]>0);assert(roll);assert(roll[3].spuPitch>=700&&roll[3].spuPitch<=1534);assert.equal(app.audio().manifest.bindings[roll[0]].bank,'mar');
 p.position.copy(spawn);p.position.y=300;p.grounded=false;p.grind=null;p.vertGuide=null;p.velocity.set(0,0,0);p.airtime=.2;p.jumpLock=0;p.special.land(3000);
 const bank=JSON.parse(fs.readFileSync(new URL('assets/trick-table.json',dist))),row=bank.catalog.find(r=>r.name==='The 900');for(const direction of row.buttons.slice(0,-1)){app.game.step({direction:0},1/120);app.game.step({direction},1/120);}app.game.step({direction:row.buttons.at(-2),[row.buttons.at(-1)===9?'grab':'flip']:true},1/120);app.game.step({},3);assert.match(app.elements.get('combo-name').textContent,/900/);
 app.game.step({direction:3,flip:true},1/120);app.game.step({},.6);assert.match(app.elements.get('combo-name').textContent,/Kickflip/);assert(app.game.state().combo*app.game.state().multiplier>15000);
 p.position.copy(spawn).add(new THREE.Vector3(0,.03,0));p.velocity.set(0,-2,0);app.game.step({},.8);assert(app.game.state().total>15000);assert(app.audio().calls.some(c=>c[0]==='trick-222'));assert.equal(app.audio().manifest.bindings['trick-222'].bank,'mar');assert(app.audio().calls.some(c=>c[0]==='trick-178'));assert.equal(app.errors.length,0);
});

test('the animated skater casts and receives isolated self shadows while Marseille atlas art retains receivers',async()=>{
 const app=await boot('hawk'),avatar=app.game.scene.children[1],parts=[];avatar.traverse(o=>{if(o.isMesh)parts.push(o);});assert(parts.length>0&&parts.every(o=>o.castShadow&&o.receiveShadow&&o.layers.mask===2&&o.material.userData.skaterSelfShadow));app.game.step({},1/120);assert(app.game.scene.children.find(o=>o.name==='skater-posed-shadow').visible);
 const level=app.game.scene.children[0],receivers=[];level.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)receivers.push(o);});assert(receivers.length>0&&receivers.every(o=>o.receiveShadow));assert(receivers.some(o=>o.castShadow));
 const atlas=receivers.filter(o=>o.material.map?.image&&o.material.customProgramCacheKey().startsWith('park-atlas-'));assert(atlas.length>0&&atlas.length<69);assert(atlas.some(o=>o.geometry.attributes.parkAtlasRectAttribute));
 const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};atlas[0].material.onBeforeCompile(shader);assert(shader.fragmentShader.includes('textureGrad'));
});

test('every selectable skater loads the restored atlas and original cutout shadow masks, while Original textures bypasses both',async()=>{
 const app=await boot('hawk'),roster=JSON.parse(fs.readFileSync(new URL('assets/characters.json',dist)));
 for(const row of roster){
  app.elements.get('character-select').value=row.id;await app.elements.get('character-select').onchange();assert.equal(app.game.state().character,row.id);
  const meshes=[];app.game.scene.children[1].traverse(o=>{if(o.isMesh)meshes.push(o);});assert(meshes.length>0);
  assert(meshes.every(o=>o.material.map.userData.assetPath==='assets/hd/skater-'+row.id+'.png'));
  for(const mesh of meshes.filter(o=>o.material.userData.sourceMap)){
   for(const depth of [mesh.customDepthMaterial,mesh.customDistanceMaterial]){assert(depth);const shader={uniforms:{},fragmentShader:'#include <map_fragment>'};depth.map=mesh.material.map;depth.onBeforeCompile(shader);assert.equal(shader.uniforms.parkSourceMap.value,mesh.material.userData.sourceMap);assert(shader.fragmentShader.includes('texture2D(parkSourceMap,vMapUv).a'));}
  }
 }
 const original=await boot('hawk',undefined,'original'),meshes=[];original.game.scene.children[1].traverse(o=>{if(o.isMesh)meshes.push(o);});assert(meshes.every(o=>o.material.map.userData.assetPath.startsWith('assets/hawk-')&&!o.material.userData.sourceMap));assert.equal(app.errors.length,0);
});

test('all twelve map selections build the real park and share presence in free and arcade runs',async()=>{
 const {PARKS,parkRoom}=await import('../dist/parks.js');
 for(const park of PARKS){
  const app=await boot('hawk',undefined,'hd',{map:park.id});assert.equal(app.elements.get('map-select').options.length,12);assert.equal(app.game.state().map,park.id);assert.equal(app.game.state().controls,'720');assert(app.game.multiplayer);assert.equal(app.game.multiplayer.diagnostics().room,parkRoom(park.id));assert(!app.elements.get('online-settings').hidden);
  assert(app.game.physics.grounded||park.id==='chopper-drop',park.id+' spawn must have solid support or the authored chopper drop');
  assert(app.game.scene.children.some(o=>o.name==='skater-posed-shadow'),park.id+' has a posed skater shadow');
  let joined=0;app.game.multiplayer.connect=()=>{joined++;};app.elements.get('online-enabled').checked=true;app.modeButtons.find(b=>b.dataset.mode==='session').onclick();app.elements.get('start-button').onclick();assert.equal(joined,1,park.id+' arcade joins the same level session');assert.equal(app.game.state().mode,'session');app.game.step({push:true},.25);assert.equal(app.game.multiplayer.latest.mode,'session');assert.equal(app.game.multiplayer.latest.map,park.id);assert.equal(app.errors.length,0,park.id);
 }
});

for(const controls of ['traditional','720'])test('Marseille wallride enters native pose and audio and awards a charged Wallie: '+controls,async()=>{
 const app=await boot('hawk',controls),advance=app.game.step;app.game.step=(input,seconds)=>advance({absolute:controls==='720',...input},seconds);app.elements.get('start-button').onclick();const p=app.game.physics;
 // Original wall object119, not the bowl’s hidden air curtain.
 p.position.set(3.5625,12.4041666667-34.32/80,-17.3875-.8);p.velocity.set(-10,4,4);p.heading=Math.atan2(-10,4);p.grounded=false;p.airtime=.3;p.jumpLock=0;
 app.game.step({grind:true},.3);assert(p.wallride);assert.match(app.game.multiplayer.latest.clip,/wallride-/);assert.equal(app.elements.get('state-label').textContent,'WALLRIDE');assert(app.audio().calls.some(c=>c[0]==='wallride-start'));assert(app.audio().loopCalls.some(c=>c[0]==='wallride'));
 const avatar=app.game.scene.children[1];assert(avatar.position.distanceTo(p.position)<1e-7,'native wallride root receives no extra wheel offset');
 app.game.step({grind:true,crouch:true},.2);app.game.step({grind:true,crouch:false},1/120);assert(!p.wallride);assert(p.velocity.z<0&&p.velocity.y>0);assert.equal(app.game.state().combo,700);assert.match(app.elements.get('combo-name').textContent,/Wallride.*Wallie/);assert.equal(app.game.state().multiplier,2);assert(app.audio().calls.some(c=>c[0]==='ollie'));assert.equal(app.errors.length,0);
});

test('Marseille wallride catches a native edge and changes pose, rail audio and score in both control profiles',async()=>{
 for(const controls of ['traditional','720'])for(const character of ['hawk','muska']){
  const app=await boot(character,controls,'original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();
  const rail=g.rails.find(r=>r.id==='232:233');assert(rail);const point=rail.a.clone().lerp(rail.b,.5).add(new THREE.Vector3(0,-.2,0)),near=new THREE.Vector3(),face=p.world.faces.find(f=>(f.surface&256)&&!(f.surface&128)&&Math.abs(f.normal.y)<.1&&f.triangle.closestPointToPoint(point,near).distanceTo(point)<.05);assert(face);
  const normal=face.normal.clone(),tangent=rail.b.clone().sub(rail.a).normalize();p.position.copy(point).addScaledVector(normal,.8).add(new THREE.Vector3(0,-1.5-34.32/80,0));p.velocity.copy(tangent).multiplyScalar(12).addScaledVector(normal,-6).add(new THREE.Vector3(0,10,0));p.heading=Math.atan2(p.velocity.x,p.velocity.z);p.grounded=false;p.airtime=.3;p.jumpLock=.3;
  let sawWallride=false;for(let i=0;i<30&&!p.grind;i++){g.step({absolute:controls==='720',grind:true},1/120);sawWallride||=!!p.wallride;}
  assert(sawWallride,'approach must enter the original wall before catching its rail');assert(p.grind);assert.equal(p.grind.rail.chain,rail.chain);assert(!p.wallride);assert.equal(app.elements.get('state-label').textContent,'GRINDING');assert.doesNotMatch(g.multiplayer.latest.clip,/wallride-/);assert(app.audio().calls.some(c=>c[0]==='wallride-start'));assert(app.audio().calls.some(c=>/^rail-/.test(c[0])));assert.match(app.elements.get('combo-name').textContent,/Wallride/);assert(g.state().combo>=500);assert(!g.state().bailing);assert.equal(app.errors.length,0);
 }
});

test('rendering and shadow controls apply independently, preserve lamp lighting and show measured frame intervals',async()=>{
 const app=await boot('hawk');assert.equal(app.elements.get('render-select').value,'auto');assert.equal(app.game.performance().shadows,'skaters');assert(app.game.renderer.shadowMap.enabled);assert.equal(app.game.scene.children.find(o=>o.name==='skater-posed-shadow').interval,0);
 app.elements.get('pause-render-select').value='high';app.elements.get('pause-render-select').onchange();app.elements.get('shadows-select').value='full';app.elements.get('shadows-select').onchange();assert(app.game.renderer.shadowMap.enabled);assert.equal(app.elements.get('render-select').value,'high');assert.equal(app.elements.get('pause-shadows-select').value,'full');
 app.elements.get('start-button').onclick();app.game.step({},1/120);const lamps=app.game.scene.children.filter(o=>o.isPointLight),power=lamps.map(l=>l.intensity);
 app.elements.get('shadows-select').value='off';app.elements.get('shadows-select').onchange();app.game.step({},1/120);assert(!app.game.renderer.shadowMap.enabled);assert(!app.game.scene.children.find(o=>o.name==='skater-posed-shadow').visible);assert.deepEqual(lamps.map(l=>l.intensity),power);
 app.elements.get('render-select').value='auto';app.elements.get('render-select').onchange();app.elements.get('fps-button').onclick();for(let i=1;i<=200;i++)app.frame(i*33.33);assert(!app.elements.get('performance-hud').hidden);assert.match(app.elements.get('performance-hud').textContent,/30 FPS/);assert(app.game.performance().pixelRatio<1);assert.equal(app.game.performance().shadows,'off');assert.equal(JSON.parse(app.storage.get('thps2-render-settings-qa')).shadows,'off');assert.equal(app.errors.length,0);
});
test('a long actual trick chain caps at50 entries and banks the retail half-step multiplier',async()=>{
 const app=await boot('hawk');app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone();p.position.y=100000;p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;
 for(let i=0;i<55;i++){app.game.step({direction:3,flip:true},1/120);app.game.step({},.7);}
 const before=app.game.state();assert.equal(before.multiplier,50);assert.match(app.elements.get('combo-score').textContent,/× 32$/);const expected=Math.trunc(before.combo*32);p.position.copy(spawn).add(new THREE.Vector3(0,.03,0));p.velocity.set(0,-2,0);app.game.step({},.8);assert.equal(app.game.state().total,expected);assert.equal(app.errors.length,0);
});
test('repeat counts persist after banking, roll back on bail, separate stance and reset on a new run',async()=>{
 const app=await boot('hawk');app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone();
 const award=()=>{p.position.copy(spawn);p.position.y=1000;p.velocity.set(0,0,0);p.grounded=false;p.grind=null;p.vertGuide=null;p.jumpLock=0;app.game.step({direction:3,flip:true},1/120);app.game.step({},.7);return app.game.state().combo;};
 const land=()=>{p.position.copy(spawn).add(new THREE.Vector3(0,.03,0));p.velocity.set(0,-2,0);app.game.step({},.8);};
 const first=award();assert(first>0);land();assert.equal(app.game.state().total,first);const second=award();assert.equal(second,Math.trunc(first*.75));land();
 assert.equal(award(),Math.trunc(first*.5));p.position.copy(spawn).add(new THREE.Vector3(0,.03,0));p.heading=0;p.velocity.set(20,-2,0);app.game.bail('BAIL');app.game.step({},2);assert.equal(app.game.state().combo,0,'explicit bail rolls back the attempt');for(let n=0;n<1200&&app.game.state().bailing;n++)app.game.step({},1/120);assert(!app.game.state().bailing,'authored recovery completes before the next attempt');p.stanceMirrored=false;assert.equal(award(),Math.trunc(first*.5),'bailed attempt was rolled back');land();p.stanceMirrored=!p.stanceMirrored;assert.equal(award(),first,'other stance has a fresh count');land();
 app.elements.get('restart-button').onclick();assert.equal(award(),first,'new run clears history');assert.equal(app.errors.length,0);
});


test('cycling the full roster releases unused HD resources while a remote body keeps shared assets alive',async()=>{
 const app=await boot('hawk'),select=app.elements.get('character-select'),initial=app.loadedTextures.filter(r=>!r.disposed).length;
 for(const entry of select.options){select.value=entry.value;await select.onchange();assert.equal(app.game.state().character,entry.value);}
 select.value='hawk';await select.onchange();
 assert.equal(app.loadedTextures.filter(r=>!r.disposed).length,initial,'visiting the roster must not retain every character atlas');
 const previousDocument=globalThis.document;globalThis.document={createElement:()=>new Element()};
 try{
  const shared=app.game.multiplayer;shared.receive('resource-peer',{v:1,seq:1,p:[1,2,3],r:[0,0,0],clip:'ride',phase:0,loop:true,character:'hawk'});
  await app.flush(()=>shared.peers.get('resource-peer')?.body);
  const peer=shared.peers.get('resource-peer'),material=peer.meshes[0].material,texture=material.map;let materialDisposed=0,textureDisposed=0;
  material.addEventListener('dispose',()=>materialDisposed++);texture.addEventListener('dispose',()=>textureDisposed++);
  select.value='mullen';await select.onchange();assert.equal(materialDisposed,0);assert.equal(textureDisposed,0);
  shared.render();assert(peer.meshes.every(m=>[...m.geometry.attributes.position.array].every(Number.isFinite)));
  shared.remove('resource-peer');assert.equal(materialDisposed,1);assert.equal(textureDisposed,1);
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
 assert.equal(app.errors.length,0);
});


test('actual air inputs multiply every trick in a spin run and a plain spinning ollie scores its native award',async()=>{
 const app=await boot('hawk');app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone();
 const air=()=>{p.position.copy(spawn);p.position.y=1000;p.velocity.set(0,0,0);p.grounded=false;p.grind=null;p.vertGuide=null;p.jumpLock=0;};
 const land=()=>{p.position.copy(spawn).add(new THREE.Vector3(0,.03,0));p.velocity.set(0,-2,0);app.game.step({spinRate:0},.8);};
 air();app.game.step({direction:3,flip:true,spinRate:0},1/120);app.game.step({spinRate:0},.7);const first=app.game.state().combo;assert.equal(first,100);
 app.game.step({spinRate:Math.PI*2},.5);assert.equal(app.game.state().combo,150);
 app.game.step({direction:4,flip:true,spinRate:0},1/120);app.game.step({spinRate:0},.7);assert.equal(app.game.state().combo,300);
 app.game.step({spinRate:Math.PI*2},.5);assert.equal(app.game.state().combo,400);assert.equal(app.game.state().multiplier,2);assert.match(app.elements.get('combo-name').textContent,/360° Kickflip/);
 land();assert.equal(app.game.state().total,800,'spin scales both moves, then the chain multiplier applies');
 air();app.game.step({spinRate:Math.PI*2},1);assert.equal(app.game.state().combo,0);land();assert.equal(app.game.state().total,1000,'a360 ollie awards100 raw points with a2x spin factor');assert.equal(app.errors.length,0);
});

test('Marseille spin landings apply perfect/sloppy score labels and recovered sound requests before banking',async()=>{
 for(const [alignment,word,amount,alias] of [[1,'PERFECT',300,188],[.6,'SLOPPY',150,189]]){
  const app=await boot('hawk');app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone();
  p.position.y=1000;p.velocity.set(0,0,0);p.heading=0;p.grounded=false;p.vertGuide=null;p.jumpLock=0;
  app.game.step({direction:3,flip:true,spinRate:0},1/120);app.game.step({spinRate:0},.7);app.game.step({spinRate:Math.PI*2},1);
  const floor=app.game.world.ground(spawn.x,spawn.z,spawn.y+1,spawn.y-2),front=new THREE.Vector3(0,0,1).projectOnPlane(floor.normal).normalize(),side=new THREE.Vector3().crossVectors(front,floor.normal).normalize();
  p.heading=0;p.position.copy(spawn);p.position.y=floor.y+.08;p.velocity.copy(front).multiplyScalar(alignment*14).addScaledVector(side,Math.sqrt(1-alignment*alignment)*14).addScaledVector(floor.normal,-5);
  for(let i=0;i<10&&!p.grounded;i++)app.game.step({spinRate:0},1/120);
  assert(p.grounded);assert(p.lastLandingQuality[word.toLowerCase()]);assert.equal(app.game.state().combo,amount);assert.match(app.elements.get('combo-name').textContent,new RegExp('^'+word+' 360° Kickflip'));
  const cue=app.audio().calls.find(call=>call[0]==='trick-'+alias);assert(cue);assert.equal(cue[1],8192/16383);assert.equal(cue[2],0);
  assert(Math.abs(p.speed)>13,'sloppy quality does not apply the former artificial35% speed reduction');app.game.step({},.3);assert.equal(app.game.state().total,amount);assert.equal(app.errors.length,0);
 }
});


test('natural goofy stance starts regular; switch bonus latches through air and clears16 ticks after landing',async()=>{
 const goofy=await boot('mullen');goofy.elements.get('start-button').onclick();goofy.game.step({},.6);assert(goofy.game.physics.stanceMirrored);assert.equal(goofy.game.state().stanceBonus,0);assert.equal(goofy.elements.get('stance-label').hidden,true);assert.equal(goofy.elements.get('state-label').textContent,'SKATING');
 const app=await boot('hawk');app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone();app.game.step({fakie:true},1.2);assert(p.stanceMirrored);assert.equal(app.game.state().stanceBonus,1);assert.equal(app.elements.get('stance-label').textContent,'SWITCH');
 p.position.y=1000;p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;app.game.step({direction:3,flip:true,spinRate:0},1/120);app.game.step({spinRate:0},.7);assert.equal(app.game.state().combo,120,'switch scales the native100 point award');
 p.stanceMirrored=false;app.game.step({spinRate:0},.1);assert.equal(app.game.state().stanceBonus,1,'an in-air stance change cannot reclassify the takeoff bonus');
 p.position.copy(spawn).add(new THREE.Vector3(0,.03,0));p.velocity.set(0,-2,0);for(let i=0;i<30&&!p.grounded;i++)app.game.step({spinRate:0},1/120);assert(p.grounded);assert.equal(app.game.state().stanceBonus,1);app.game.step({},15/60);assert.equal(app.game.state().stanceBonus,1,'15/60 seconds does not clear the landing latch');app.game.step({},1/60);assert.equal(app.game.state().stanceBonus,0,'16/60 source ticks clear the latch');assert.equal(app.game.state().total,120);assert.equal(app.errors.length,0);
});

test('nollie display alone does not enable the switch bonus, and Special is independent',async()=>{
 const values=[];for(const switched of [false,true]){
  const app=await boot('hawk');app.elements.get('start-button').onclick();if(switched)app.game.step({fakie:true},1.2);else app.game.step({},.6);const p=app.game.physics;
  p.position.y=1000;p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;app.game.step({direction:3,flip:true,nollie:true,spinRate:0},1/120);app.game.step({nollie:true,spinRate:0},.7);
  assert.equal(app.game.state().stanceBonus,switched?2:0);assert.equal(app.elements.get('stance-label').textContent,switched?'FAKIE':'NOLLIE');assert.match(app.elements.get('combo-name').textContent,/Nollie/);values.push(app.game.state().combo);assert.equal(app.errors.length,0);
 }assert(values[0]>0);assert.equal(values[1],Math.trunc(values[0]*1.2));
 const app=await boot('hawk');app.elements.get('start-button').onclick();app.game.step({},.6);const p=app.game.physics;p.special.land(3000);p.position.y=1000;p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;app.game.step({direction:3,flip:true,spinRate:0},1/120);app.game.step({spinRate:0},.7);assert(p.special.active);assert.equal(app.game.state().stanceBonus,0);assert.equal(app.game.state().combo,100);
});


test('actual game initialization and character replacement use the real compressed worker path while masks stay original',async()=>{
 const bridge=installCpuKtxWorkers();let loader;
 try{
  const app=await Promise.race([boot('hawk',undefined,'hd',{gpu:true,onTextureLoader:value=>loader=value}),bridge.failure]);const performance=app.game.performance();assert(performance.compression.residentCompressed>=15);assert.equal(performance.compression.fallbacks,0);app.game.scene.traverse(o=>{if(o.isMesh&&o.material?.userData.parkAtlas){const state=o.material.userData.parkAtlas;assert.equal(state.inset.value,state.columns/o.material.map.image.width);}});assert(performance.compression.residentCompressedMipBytes>20_000_000);
  const body=app.game.scene.children[1],maps=new Set();body.traverse(o=>{if(o.isMesh){assert(o.material.map.isCompressedTexture);maps.add(o.material.map);if(o.material.userData.sourceMap)assert(!o.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,1);let disposed=0;for(const map of maps)map.addEventListener('dispose',()=>disposed++);
  app.elements.get('character-select').value='muska';await Promise.race([app.elements.get('character-select').onchange(),bridge.failure]);assert.equal(disposed,1);assert.equal(app.game.state().character,'muska');app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);assert.equal(app.game.performance().compression.fallbacks,0);
 }finally{loader?.dispose();await bridge.restore();}
});


test('the PNG comparison query preserves HD artwork while bypassing compressed loads',async()=>{
 const app=await boot('hawk',undefined,'hd',{gpu:true,compression:'png'});assert.equal(app.game.performance().compression.residentCompressed,0);assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.compressed,0);const maps=[];app.game.scene.children[1].traverse(o=>{if(o.isMesh)maps.push(o.material.map);});assert(maps.every(t=>!t.isCompressedTexture&&t.userData.assetPath.includes('assets/hd/')));assert.equal(app.errors.length,0);
});

test('Marseille sky maps share the release-keyed cache, complete before Start and use compressed mip buffers',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'marseille',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),sky=app.game.scene.children.find(o=>o.material?.uniforms?.clearSky),uniforms=sky.material.uniforms;assert(app.game.state().ready);let bytes=0;const maps=[];
   for(const [key,uniform] of [['clear','clearSky'],['overcast','overcastSky'],['night','nightSky']]){const texture=uniforms[uniform].value,source=SKY_TEXTURES[key];maps.push(texture);assert(texture.isCompressedTexture);assert.equal(texture.userData.assetPath,source);assert.equal(texture.format,format);assert.equal(texture.image.width,1776);assert.equal(texture.image.height,888);assert.equal(texture.mipmaps.length,11);assert.equal(texture.flipY,false);assert.equal(texture.colorSpace,THREE.SRGBColorSpace);assert.equal(texture.userData.gpuMipBytes,GPU_TEXTURES[source].bc7MipBytes/divisor);bytes+=texture.userData.gpuMipBytes;assert(!app.loadedTextures.some(r=>r.path.includes(source)),'skies bypass PNG when supported');}
   assert(bytes<7*2**20);assert.equal(app.game.performance().compression.pending,0);assert.equal(app.game.performance().compression.fallbacks,0);let disposed=0;for(const t of maps)t.addEventListener('dispose',()=>disposed++);app.elements.get('character-select').value='muska';await app.elements.get('character-select').onchange();assert.equal(disposed,0,'character changes must retain sky storage');assert.deepEqual([uniforms.clearSky.value,uniforms.overcastSky.value,uniforms.nightSky.value],maps);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
});

test('sky PNG comparison and unsupported hardware preserve source image paths and finish loading',async()=>{
 for(const options of [{gpu:true,compression:'png'},{gpu:false}]){const app=await boot('hawk',undefined,'hd',{map:'marseille',...options}),sky=app.game.scene.children.find(o=>o.material?.uniforms?.clearSky);for(const [key,uniform] of [['clear','clearSky'],['overcast','overcastSky'],['night','nightSky']]){const t=sky.material.uniforms[uniform].value;assert(!t.isCompressedTexture);assert.equal(t.userData.assetPath,SKY_TEXTURES[key]);assert.equal(app.loadedTextures.filter(r=>r.path.includes(SKY_TEXTURES[key])).length,1);}assert(app.game.state().ready);assert.equal(app.game.performance().compression.compressed,0);assert.equal(app.errors.length,0);}
});

test('NY uses all twelve HD atlases through the pinned GPU worker while original masks and material colours stay available',async()=>{
 const bridge=installCpuKtxWorkers();let loader;
 try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'ny-city',gpu:true,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();app.game.scene.traverse(m=>{if(m.isMesh&&m.material?.map?.userData.assetPath?.includes('assets/hd/ny-city-hd-'))maps.set(m.material.map.userData.assetPath,m.material.map);if(m.material?.userData.sourceMap)assert(!m.material.userData.sourceMap.isCompressedTexture);});assert.equal(maps.size,12);for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);}assert.equal(app.game.performance().compression.fallbacks,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/ny-city-hd-')),'HD PNGs are bypassed when the GPU format is supported');assert(app.loadedTextures.some(r=>r.path.includes('assets/ny-city-')),'source masks/functional colours remain original PNGs');app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
 }finally{loader?.dispose();await bridge.restore();}
});

test('Philadelphia loads all fourteen HD images through the actual compressed worker and retains original cutouts and functional colours',async()=>{
 const bridge=installCpuKtxWorkers();let loader;
 try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'philadelphia',gpu:true,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();app.game.scene.traverse(m=>{if(m.isMesh&&m.material?.map?.userData.assetPath?.includes('assets/hd/philadelphia-'))maps.set(m.material.map.userData.assetPath,m.material.map);if(m.material?.userData.sourceMap)assert(!m.material.userData.sourceMap.isCompressedTexture);if(m.material?.map?.userData.assetPath==='assets/hd/philadelphia-foliage.png')assert.equal(m.material.userData.sourceMap.userData.assetPath,'assets/philadelphia-69bb60d3.png');});assert.equal(maps.size,14);for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);}assert.equal(app.game.performance().compression.fallbacks,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/philadelphia-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/philadelphia-')));app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
 }finally{loader?.dispose();await bridge.restore();}
});

test('Venice loads all eleven HD atlases through the real worker with source masks retained in BC7 and ETC2',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'venice-beach',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();let sourceMaps=0;app.game.scene.traverse(m=>{const map=m.material?.map;if(m.isMesh&&map?.userData.assetPath?.includes('assets/hd/venice-beach-hd-'))maps.set(map.userData.assetPath,map);if(m.material?.userData.sourceMap){sourceMaps++;assert(!m.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,11);assert(sourceMaps>=23);
   for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.format,format);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/divisor);}assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.pending,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/venice-beach-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/venice-beach-')));assert(app.game.state().ready);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
});

test('Original Venice keeps source textures and does not load restored park atlases',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'venice-beach'});assert(app.game.state().ready);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/venice-beach-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/venice-beach-')));assert.equal(app.errors.length,0);
});

test('Skatestreet loads all nine HD atlases through the real worker with source masks in BC7 and ETC2',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'skatestreet',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();let sourceMaps=0;
   app.game.scene.traverse(m=>{const map=m.material?.map;if(m.isMesh&&map?.userData.assetPath?.includes('assets/hd/skatestreet-hd-'))maps.set(map.userData.assetPath,map);if(m.material?.userData.sourceMap){sourceMaps++;assert(!m.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,9);assert(sourceMaps>=4);
   for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.format,format);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/divisor);}
   assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.pending,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/skatestreet-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/skatestreet-')));assert(app.game.state().ready);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
});

test('Original Skatestreet retains source images without loading restored park atlases',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'skatestreet'});assert(app.game.state().ready);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/skatestreet-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/skatestreet-')));assert.equal(app.errors.length,0);
});

test('Warehouse loads all six HD atlases through the real worker with source masks in BC7 and ETC2',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'warehouse',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();let sourceMaps=0;
   app.game.scene.traverse(m=>{const map=m.material?.map;if(m.isMesh&&map?.userData.assetPath?.includes('assets/hd/warehouse-hd-'))maps.set(map.userData.assetPath,map);if(m.material?.userData.sourceMap){sourceMaps++;assert(!m.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,6);assert(sourceMaps>=10);
   for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.format,format);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/divisor);}
   assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.pending,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/warehouse-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/warehouse-')));assert(app.game.state().ready);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
});

test('Original Warehouse retains source images without loading restored park atlases',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'warehouse'});assert(app.game.state().ready);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/warehouse-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/warehouse-')));assert.equal(app.errors.length,0);
});

test('Marseille ETC2 albedos use RGB mip buffers while original colour and shadow cutouts remain active',async()=>{
 const bridge=installCpuKtxWorkers();let loader;
 try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'marseille',gpu:true,gpuExtensions:['WEBGL_compressed_texture_etc'],onTextureLoader:value=>loader=value}),bridge.failure]);let compressed=0,masks=0;
  app.game.scene.traverse(m=>{if(!m.isMesh)return;const map=m.material?.map;if(map?.isCompressedTexture){compressed++;assert.equal(map.format,THREE.RGB_ETC2_Format);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/2);}const mask=m.material?.userData.sourceMap;if(mask){masks++;assert(!mask.isCompressedTexture);const shader={uniforms:{},fragmentShader:'#include <map_fragment>'};m.material.onBeforeCompile(shader);assert.equal(shader.uniforms.parkSourceMap.value,mask);assert(!shader.fragmentShader.includes('sampledDiffuseColor.a'));for(const depth of [m.customDepthMaterial,m.customDistanceMaterial]){assert(depth);const s={uniforms:{},fragmentShader:'#include <map_fragment>'};depth.map=map;depth.onBeforeCompile(s);assert.equal(s.uniforms.parkSourceMap.value,mask);}}});assert(compressed>10&&masks>10);assert.equal(app.game.performance().compression.fallbacks,0);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
 }finally{loader?.dispose();await bridge.restore();}
});

test('five career parks instantiate original collectibles and complete letter, local item and tape goals without invented score',async()=>{
 for(const map of ['hangar','school-ii','ny-city','venice-beach','philadelphia']){
  const app=await boot('hawk',undefined,'hd',{map});app.elements.get('start-button').onclick();const p=app.game.physics;
  const repeated=app.game.pickups.filter(p=>p.type==='MoneyPickup50');let first,second;repeated[0].mesh.traverse(m=>{if(m.isMesh&&!first)first=m;});repeated[1].mesh.traverse(m=>{if(m.isMesh&&!second)second=m;});assert.equal(first.geometry,second.geometry);assert.equal(first.material,second.material);assert.equal(repeated[0].halo.geometry,repeated[1].halo.geometry);assert.equal(repeated[0].halo.material,repeated[1].halo.material);
  const collect=item=>{app.game.respawn();p.position.copy(item.base).add(new THREE.Vector3(0,-1.4,0));p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;app.game.step({},1/120);assert(item.collected,map+' '+item.type);assert(!item.mesh.visible&&!item.halo.visible);};
  assert.equal(app.elements.get('goals-button').hidden,false);for(const item of app.game.pickups.filter(p=>/^[SKATE]Pickup$/.test(p.type)))collect(item);assert(app.game.state().goals.includes('skate'),map);
  for(const item of app.game.pickups.filter(p=>p.type==='LevelPickup'))collect(item);assert(app.game.state().goals.includes(map==='hangar'?'wings':'items'),map);
  collect(app.game.pickups.find(p=>p.type==='TapePickup'));assert(app.game.state().goals.includes('tape'),map);assert.equal(app.game.state().total,0,'letters, local items and tape do not give the former arbitrary500 points');
  app.elements.get('restart-button').onclick();assert(app.game.pickups.filter(p=>p.type==='LevelPickup').every(p=>!p.collected));assert.equal(app.errors.length,0);
 }
});

test('Marseille recovered cash persists across runs and reloads without exposing placeholder career goals',async()=>{
 const app=await boot('hawk'),p=app.game.physics;assert.equal(app.game.pickups.length,8);assert(app.elements.get('goals-button').hidden);app.elements.get('start-button').onclick();const cash=app.game.pickups.find(p=>p.type==='MoneyPickup100');p.position.copy(cash.base).add(new THREE.Vector3(0,-1.4,0));p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;app.game.step({},1/120);assert(cash.collected);assert.match(app.elements.get('notice').textContent,/CASH.*100.*500/);assert.equal(app.game.state().total,0);
 const saved=app.storage.get('thps2-marseille-qa');assert(JSON.parse(saved).cash.includes(cash.id));app.elements.get('restart-button').onclick();assert(cash.collected);const reloaded=await boot('hawk',undefined,'hd',{savedEntries:[['thps2-marseille-qa',saved]]});assert(reloaded.game.pickups.find(p=>p.id===cash.id).collected);assert(!reloaded.game.pickups.find(p=>p.id===cash.id).mesh.visible);assert.equal(app.errors.length+reloaded.errors.length,0);
});

test('Warehouse original bonus pickups enter the trick queue with the recovered one-shot pitch',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'warehouse'});app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone(),bonus=app.game.pickups.find(p=>p.type==='BonusPickup500');p.position.copy(bonus.base).add(new THREE.Vector3(0,-1.4,0));p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;app.game.step({},1/120);assert(bonus.collected);assert.equal(app.game.state().combo,500);assert.equal(app.game.state().total,0);assert.match(app.elements.get('combo-name').textContent,/Bonus 500/);assert(app.audio().calls.some(c=>c[0]==='pickup'&&c[3]?.spuPitch===1500));p.position.copy(spawn);p.velocity.set(0,-5,0);app.game.step({},.6);assert.equal(app.game.state().total,500);assert.equal(app.errors.length,0);
});

test('an actual School II wallride crosses original bell triggers, scores the gap and hides/rings the original actor once',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'school-ii'});app.elements.get('start-button').onclick();const p=app.game.physics,bell=app.game.scene.getObjectByName('actor-592');assert(bell?.visible);assert.equal(app.game.scene.getObjectByName('actor-594').children.length,1);
 p.position.set(47.2,3.57,99.5);p.velocity.set(3,0,12);p.heading=Math.atan2(3,12);p.grounded=false;p.vertGuide=null;p.jumpLock=0;p.airtime=.3;
 app.game.step({grind:true},.25);assert(app.game.rules.bells.has(592));assert(!bell.visible);assert(app.audio().calls.some(c=>c[0]==='trick-267'));assert(app.audio().calls.some(c=>c[0]==='trick-161'));assert.match(app.elements.get('combo-name').textContent,/ROCK THE BELLS!/);assert(app.game.state().combo>=500);assert.equal(app.game.rules.counter,1);app.game.rules.queue.command({gap:3450,target:123});assert(app.game.rules.queue.slots.some(s=>s.target));app.game.respawn();assert(app.game.rules.queue.slots.every(s=>!s.target),'reset discards pending gap attempts');assert(!bell.visible,'resetting position keeps this run’s completed bell');app.elements.get('restart-button').onclick();assert(bell.visible);assert.equal(app.game.rules.counter,0);assert.equal(app.errors.length,0);
});

test('School II source gap contacts complete native career goals through banking and preserve discovery across reloads',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'school-ii'});app.elements.get('start-button').onclick();const r=app.game.rules,data=JSON.parse(fs.readFileSync(new URL('assets/school-ii-interactions.json',dist))),collision=JSON.parse(fs.readFileSync(new URL('assets/school-ii.json',dist))).collision,p=app.game.physics;
 const contact=(gap,state)=>{const f=collision.find(f=>gap.objects.some(o=>o.object===f.object)),v=['a','b','c'].map(k=>new THREE.Vector3(...f[k]).multiplyScalar(1/80)),at=v.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/3),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();r.step(1/120,{from:at.clone().addScaledVector(n,.3).toArray(),to:at.clone().addScaledVector(n,-.3).toArray(),state});r.step(1/120,{from:[10000,10000,10000],to:[10000,10000,10000],state});};
 for(const id of [3400,3409,3412]){const start=data.gaps.find(g=>g.gap===id&&data.gaps.some(end=>end.checksum===g.target)),end=data.gaps.find(g=>g.checksum===start.target);contact(start,4);contact(end,4);app.game.step({},.3);assert(app.game.state().gaps.includes(id));}assert(app.game.state().goals.includes('gaps'));assert(app.elements.get('goal-list').children.some(e=>e.textContent==='Grind 3 Roll Call Rails'));
 // Keep a real completed Kickflip in the queue, then deliver the source TC
 // polygon contacts before landing. No synthetic trick name is inserted.
 const spawn=p.position.clone();p.position.y=1000;p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;p.jumpLock=0;app.game.step({direction:3,flip:true,spinRate:0},1/120);app.game.step({spinRate:0},.7);assert.match(app.elements.get('combo-name').textContent,/Kickflip/);
 const start=data.gaps.find(g=>g.gap===3304&&data.gaps.some(end=>end.checksum===g.target)),end=data.gaps.find(g=>g.checksum===start.target);contact(start,1);contact(end,1);p.position.copy(spawn);p.velocity.set(0,-5,0);app.game.step({spinRate:0},.6);assert(app.game.state().goals.includes('trick'));
 const saved=app.storage.get('thps2-school-ii-qa');assert(JSON.parse(saved).gaps.includes(3304));app.elements.get('restart-button').onclick();assert.equal(r.career.groupMask,0);assert(r.career.generic.has(3304));const loaded=await boot('hawk',undefined,'hd',{map:'school-ii',savedEntries:[['thps2-school-ii-qa',saved]]});assert(loaded.game.state().goals.includes('gaps')&&loaded.game.state().goals.includes('trick'));assert(loaded.game.rules.career.generic.has(3304));assert.equal(loaded.game.rules.career.groupMask,0);assert.equal(app.errors.length+loaded.errors.length,0);
});

test('Hangar pipe goal checks the real banked Nosegrind queue and preserves native gap discovery',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'hangar'});app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone();approachRail(app);app.game.step({grind:true,direction:1},.6);assert.match(app.game.state().grindName,/Nosegrind/i);
 const data=JSON.parse(fs.readFileSync(new URL('assets/interactions.json',dist))),faces=JSON.parse(fs.readFileSync(new URL('assets/hangar.json',dist))).collision,gap=data.gaps.find(g=>g.gapId===2702),r=app.game.rules;
 const hit=object=>{const f=faces.find(f=>f.object===object.object),at=['a','b','c'].reduce((v,k)=>v.add(new THREE.Vector3(...f[k]).multiplyScalar(1/240)),new THREE.Vector3()).toArray();r.step(1/120,{from:at,to:at,state:4,grounded:false,grinding:true,grindName:'50-50',speed:12,input:{}});};hit(gap.sourceObjects[0]);hit(gap.targetObjects[0]);app.game.step({grind:true},1/120);assert.equal(r.career.pendingTrick,2702);assert(!app.game.state().goals.includes('nosegrind'));
 app.game.step({jump:true,grind:true},1/120);p.position.copy(spawn);p.velocity.set(0,-5,0);p.grounded=false;p.grind=null;p.vertGuide=null;app.game.step({},.8);assert(app.game.state().goals.includes('nosegrind'));assert(JSON.parse(app.storage.get('thps2-hangar-qa')).gaps.includes(2702));assert.equal(app.errors.length,0);
});

test('School II gym clock, physical trigger crossings, collision visibility, saved access and restart work through the game loop',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'school-ii'}),data=JSON.parse(fs.readFileSync(new URL('assets/school-ii-mechanisms.json',dist))),world=JSON.parse(fs.readFileSync(new URL('assets/school-ii.json',dist)));app.elements.get('start-button').onclick();const r=app.game.rules,p=app.game.physics,env=r.environment,closed=app.game.world.faces.find(f=>f.object===713),open=app.game.world.faces.find(f=>f.object===803);assert(closed&&open);assert(app.game.world.enabled(closed));assert(!app.game.world.enabled(open));
 app.game.step({},502/30+.001);assert(!env.hidden.has(37));assert(app.audio().calls.some(c=>c[0]==='trick-266'));
 const cross=node=>{const object=data.contacts.find(c=>c.node===node).objects[0].object,f=world.collision.find(f=>f.object===object),vertices=['a','b','c'].map(k=>new THREE.Vector3(...f[k]).multiplyScalar(1/80)),mid=vertices.reduce((a,v)=>a.add(v),new THREE.Vector3()).multiplyScalar(1/3),normal=vertices[1].clone().sub(vertices[0]).cross(vertices[2].clone().sub(vertices[0])).normalize();p.position.copy(mid).addScaledVector(normal,.35);p.velocity.copy(normal).multiplyScalar(-12);p.heading=Math.atan2(-normal.x,-normal.z);p.grounded=false;p.vertGuide=null;p.grind=null;p.wallride=null;p.jumpLock=.3;p.airtime=.3;app.game.step({},.09);};
 cross(193);assert(!env.hidden.has(38),'first original approach polygon enables the second');cross(194);assert(env.flags.has(4),'second original approach opens the gym');assert(!app.game.world.enabled(closed));assert(app.game.world.enabled(open));assert(JSON.parse(app.storage.get('thps2-school-ii-qa')).flags.includes(4));
 const closedPartition=(await import('../dist/school-environment.js')).schoolVisibilityPartitions(data,world.objects).byObject.get(713),closedMeshes=[];app.game.scene.traverse(m=>{if(m.userData.schoolPartition===closedPartition)closedMeshes.push(m);});assert(closedMeshes.length>0);assert(closedMeshes.every(m=>!m.visible));
 app.elements.get('restart-button').onclick();assert(env.flags.has(4));assert(!app.game.world.enabled(closed));assert(app.game.world.enabled(open));assert(closedMeshes.every(m=>!m.visible));const loaded=await boot('hawk',undefined,'hd',{map:'school-ii',savedEntries:[['thps2-school-ii-qa',app.storage.get('thps2-school-ii-qa')]]});assert(loaded.game.rules.environment.flags.has(4));assert(!loaded.game.world.enabled(loaded.game.world.faces.find(f=>f.object===713)));assert.equal(app.errors.length,0);assert.equal(loaded.errors.length,0);
});

test('Gonz source contact drops the original platform, moves its collider, plays native cues, enables its grind rail and resets',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'school-ii'}),data=JSON.parse(fs.readFileSync(new URL('assets/school-ii-mechanisms.json',dist))),world=JSON.parse(fs.readFileSync(new URL('assets/school-ii.json',dist)));app.elements.get('start-button').onclick();const p=app.game.physics,env=app.game.rules.environment,actor=app.game.scene.getObjectByName('actor-270'),id='211:212';assert(actor?.visible);assert(actor.children.length>0);assert(!p.rails.some(r=>r.id===id));const child=app.game.world.dynamicWorlds.get(270);assert.equal(child.faces.length,36);const initial=child.faces[0].a.clone();
 const f=world.collision.find(f=>f.object===data.gonz.trigger.objects[0].object),v=['a','b','c'].map(k=>new THREE.Vector3(...f[k]).multiplyScalar(1/80)),mid=v.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/3),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();p.position.copy(mid).addScaledVector(n,.35);p.velocity.copy(n).multiplyScalar(-12);p.heading=Math.atan2(-n.x,-n.z);p.grounded=false;p.vertGuide=null;p.grind=null;p.jumpLock=.3;p.airtime=.3;app.game.step({},.12);assert(env.gonz.started||env.gonz.pendingSignal,'the authored physical trigger sends its signal');app.game.step({},.5);assert(!env.railEnabled);app.game.step({},3.3);assert(env.railEnabled);assert(!env.gonz.active);assert.equal(env.gonz.angles[2],904);assert(Math.abs(actor.rotation.z+904*Math.PI/2048)<1e-8);assert(initial.distanceTo(child.faces[0].a)>.1);assert(app.game.world.disabled.has('school-ii:42'));assert(app.audio().calls.some(c=>c[0]==='trick-268'));assert.equal(app.audio().calls.filter(c=>c[0]==='trick-40').length,2);assert(!env.cameraShake.active,'the impact shake expires');
 const rail=p.rails.find(r=>r.id===id);assert(rail);const direction=rail.b.clone().sub(rail.a).normalize();p.position.copy(rail.a).lerp(rail.b,.5).add(new THREE.Vector3(0,.15,0));p.velocity.copy(direction).multiplyScalar(7);p.speed=7;p.heading=Math.atan2(direction.x,direction.z);p.grounded=false;p.vertGuide=null;p.grind=null;p.jumpLock=0;p.airtime=.4;app.game.step({grind:true},.09);assert.equal(p.grind?.rail.id,id,'the newly enabled fallen support is grindable');
 app.elements.get('restart-button').onclick();assert(Math.abs(actor.rotation.z)<1e-10);assert(!p.rails.some(r=>r.id===id));assert(!app.game.rules.environment.gonz.started);assert(!app.game.rules.environment.cameraShake.active);assert.equal(app.game.world.dynamicWorlds.size,1);assert(child.faces[0].a.distanceTo(initial)<1e-8);assert.equal(app.errors.length,0);
});

test('eight additional parks score and bank an original gap through actual game-loop contacts and save its discovery',async()=>{
 for(const map of ['marseille','ny-city','venice-beach','skatestreet','philadelphia','bullring','chopper-drop','skate-heaven']){
  const app=await boot('hawk',undefined,'original',{map}),data=JSON.parse(fs.readFileSync(new URL('assets/'+map+'-gaps.json',dist))),world=JSON.parse(fs.readFileSync(new URL('assets/'+map+'.json',dist)));app.elements.get('start-button').onclick();const p=app.game.physics,spawn=p.position.clone(),r=app.game.rules;let completed;
  const cross=gap=>{const faces=world.collision.filter(f=>gap.objects.some(o=>o.object===f.object));let selected;for(const f of faces){const v=['a','b','c'].map(k=>new THREE.Vector3(...f[k]).multiplyScalar(1/80)),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();if(Math.abs(n.y)<.25){selected={v,n};break;}}if(!selected)return false;const {v,n}=selected,mid=v.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/3);p.position.copy(mid).addScaledVector(n,.4);p.velocity.copy(n).multiplyScalar(-16);p.heading=Math.atan2(-n.x,-n.z);p.grounded=false;p.grind=null;p.wallride=null;p.lip=null;p.vertGuide=null;p.jumpLock=.3;p.airtime=.3;app.game.step({},.08);return true;};
  for(const start of data.gaps){const d=data.definitions.find(d=>d.id===start.gap),end=data.gaps.find(end=>end.checksum===start.target&&end.objects.length);if(!start.objects.length||!end||!d||(d.flags&(8|32|64))||r.career.generic.has(d.id))continue;r.clearAttempt();if(!cross(start)||!cross(end))continue;if(r.career.generic.has(d.id)){completed=d;break;}}
  assert(completed,map+' should complete a source polygon pair');assert(app.audio().calls.some(c=>c[0]==='trick-161'),map+' native cue');p.position.copy(spawn).add(new THREE.Vector3(0,.5,0));p.velocity.set(0,-5,0);p.grounded=false;p.grind=null;p.vertGuide=null;p.jumpLock=0;app.game.step({},.6);assert(app.game.state().total>=completed.points,map+' banks gap points');assert(JSON.parse(app.storage.get('thps2-'+map+'-qa')).gaps.includes(completed.id));assert.equal(app.errors.length,0,map);
 }
});

test('Venice native transfer contacts bank the four-gap career goal and persist the completed objective',async()=>{
 const map='venice-beach',app=await boot('hawk',undefined,'original',{map}),data=JSON.parse(fs.readFileSync(new URL('assets/'+map+'-gaps.json',dist))),world=JSON.parse(fs.readFileSync(new URL('assets/'+map+'.json',dist)));app.elements.get('start-button').onclick();const r=app.game.rules,p=app.game.physics,spawn=p.position.clone(),groups=data.definitions.filter(d=>d.flags>>>16===1);assert.equal(groups.length,4);
 const contact=gap=>{const f=world.collision.find(f=>gap.objects.some(o=>o.object===f.object)),v=['a','b','c'].map(k=>new THREE.Vector3(...f[k]).multiplyScalar(1/80)),mid=v.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/3),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();r.step(1/120,{from:mid.clone().addScaledVector(n,.4).toArray(),to:mid.clone().addScaledVector(n,-.4).toArray(),state:1});r.step(1/120,{from:[10000,10000,10000],to:[10000,10000,10000],state:1});};
 for(const d of groups){const start=data.gaps.find(g=>g.gap===d.id&&g.objects.length&&data.gaps.some(end=>end.checksum===g.target&&end.objects.length)),end=data.gaps.find(g=>g.checksum===start.target&&g.objects.length);contact(start);contact(end);p.position.copy(spawn).add(new THREE.Vector3(0,.5,0));p.velocity.set(0,-5,0);p.grounded=false;p.vertGuide=null;p.jumpLock=0;app.game.step({},.6);assert(r.career.generic.has(d.id));}
 assert(app.game.state().goals.includes('gaps'));assert(app.elements.get('goal-list').children.some(e=>e.textContent==='Hit 4 VB Transfers'));const saved=JSON.parse(app.storage.get('thps2-'+map+'-qa'));assert(saved.goals.includes('gaps'));assert(groups.every(g=>saved.gaps.includes(g.id)));assert.equal(app.errors.length,0);
});

test('NY token pickup contacts remove subway barriers, enable its rail and save access across runs and reloads',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'ny-city'}),data=JSON.parse(fs.readFileSync(new URL('assets/ny-subway.json',dist))),p=app.game.physics,env=app.game.rules.environment,barriers=data.crates.flatMap(c=>c.objects),barrierMeshes=()=>{const found=[];app.game.scene.traverse(m=>{if(m.isMesh&&barriers.some(id=>m.userData.levelPartition==='subway-'+id))found.push(m);});return found;};
 app.elements.get('start-button').onclick();const tokens=app.game.pickups.filter(p=>p.type==='LevelPickup');assert.equal(tokens.length,5);for(const id of barriers)assert(!app.game.world.disabled.has('ny-city:'+id));assert(!p.rails.some(r=>r.id==='718:719'));assert(!p.rails.some(r=>r.id==='964:965'));const countBefore=app.game.scene.children.length;
 const barrierRays=barriers.map(id=>{const f=app.game.world.faces.find(f=>f.object===id),mid=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3);return()=>app.game.world.castRay(mid.clone().addScaledVector(f.normal,.5),f.normal.clone().negate(),1,face=>face.object===id&&app.game.world.enabled(face));});assert(barrierRays.every(cast=>cast()),'original barrier triangles block collision rays before unlock');
 for(const [i,token] of tokens.entries()){p.position.copy(token.base).add(new THREE.Vector3(0,-1.4,0));p.velocity.set(0,0,0);p.grounded=false;p.vertGuide=null;p.grind=null;app.game.step({},.08);assert(token.collected);assert.equal(env.script.count,i+1);if(i<4){assert(!env.flags.has(5));for(const id of barriers)assert(!app.game.world.disabled.has('ny-city:'+id));}}
 assert(app.game.state().goals.includes('items'));assert(env.flags.has(5));assert(!env.flags.has(6));for(const id of barriers)assert(app.game.world.disabled.has('ny-city:'+id));assert(barrierRays.every(cast=>!cast()),'barrier triangles no longer block collision rays');assert(p.rails.some(r=>r.id==='718:719'));assert(!p.rails.some(r=>r.id==='964:965'));assert.equal(app.game.scene.children.length,countBefore,'unlock adds no actor or lighting pass');
 assert(barrierMeshes().length>0);assert(barrierMeshes().every(m=>!m.visible),'only the barrier render cohorts are hidden');const saved=app.storage.get('thps2-ny-city-qa');assert(JSON.parse(saved).flags.includes(5));
 const rail=p.rails.find(r=>r.id==='718:719'),direction=rail.b.clone().sub(rail.a).normalize();p.position.copy(rail.a).lerp(rail.b,.5).add(new THREE.Vector3(0,.15,0));p.velocity.copy(direction).multiplyScalar(7);p.speed=7;p.heading=Math.atan2(direction.x,direction.z);p.grounded=false;p.vertGuide=null;p.grind=null;p.jumpLock=0;p.airtime=.4;app.game.step({grind:true},.09);assert.equal(p.grind?.rail.id,rail.id,'unlocked subway access rail catches a real grind');
 app.elements.get('restart-button').onclick();assert(tokens.every(t=>!t.collected));assert.equal(env.script.count,0);assert(env.enabledRails.has(719));for(const id of barriers)assert(app.game.world.disabled.has('ny-city:'+id));assert(barrierMeshes().every(m=>!m.visible));assert(p.rails.some(r=>r.id==='718:719'));
 const loaded=await boot('hawk',undefined,'original',{map:'ny-city',savedEntries:[['thps2-ny-city-qa',saved]]});assert(loaded.game.rules.environment.flags.has(5));for(const id of barriers)assert(loaded.game.world.disabled.has('ny-city:'+id));assert(loaded.game.physics.rails.some(r=>r.id==='718:719'));assert.equal(app.errors.length+loaded.errors.length,0);
});

test('NY hydrants respond to charged sidewalk ollies, reveal source water, count the goal and reset their loops',async()=>{
 const app=await boot('hawk',undefined,'hd',{map:'ny-city'}),data=JSON.parse(fs.readFileSync(new URL('assets/ny-hydrants.json',dist))),p=app.game.physics,env=app.game.rules.environment;app.elements.get('start-button').onclick();
 const water=data.visibility.filter(v=>v.mode===1).flatMap(v=>v.objects),collision=JSON.parse(fs.readFileSync(new URL('assets/ny-city.json',dist))).collision;assert(water.every(id=>app.game.world.disabled.has('ny-city:'+id)));
 for(const [index,contact] of data.contacts.entries()){
  const approaches=collision.filter(f=>contact.objects.some(o=>o.object===f.object)).map(raw=>{const v=['a','b','c'].map(k=>new THREE.Vector3(...raw[k]).multiplyScalar(1/80)),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));n.y=0;n.normalize();const bottom=v.filter(p=>p.y===Math.min(...v.map(p=>p.y))),target=bottom.reduce((a,v)=>a.add(v),new THREE.Vector3()).multiplyScalar(1/bottom.length),start=target.clone().addScaledVector(n,2.2),ground=app.game.world.ground(start.x,start.z,5,-5);return {start,n,ground};}).filter(a=>a.ground&&a.ground.normal.y>.85).sort((a,b)=>b.ground.y-a.ground.y);
  const {start,n,ground}=approaches[0];p.position.copy(start);p.position.y=ground.y+.04;p.velocity.set(0,0,0);p.speed=0;p.heading=Math.atan2(-n.x,-n.z);p.grounded=true;p.normal.copy(ground.normal);p.groundFace=ground.face;p.vertGuide=null;p.grind=null;p.wallride=null;p.lip=null;p.jumpLock=0;
  if(index===0){p.speed=6;p.velocity.copy(n).multiplyScalar(-6);app.game.step({},.5);assert.equal(env.hydrantCount,0,'rolling below the source trigger cannot substitute for an ollie');p.position.copy(start);p.position.y=ground.y+.04;p.velocity.set(0,0,0);p.speed=0;p.grounded=true;p.normal.copy(ground.normal);p.groundFace=ground.face;p.jumpLock=0;}
  assert(!p.special.active,'ordinary baseline Tony clears the source trigger without Special');app.game.step({crouch:true},.5);p.speed=6;p.velocity.copy(n).multiplyScalar(-6);app.game.step({crouch:false},.6);assert.equal(env.hydrantCount,index===2?99:index+1,'native count after charged sidewalk ollie '+contact.node);app.game.step({},.3);
 }
 assert(app.game.state().goals.includes('objects'));assert(JSON.parse(app.storage.get('thps2-ny-city-qa')).goals.includes('objects'));assert.equal(app.audio().calls.filter(c=>c[0]==='trick-362').length,3);assert.equal(env.waterLoops.size,3);assert(water.every(id=>!app.game.world.disabled.has('ny-city:'+id)));
 for(const node of [898,899,900])assert(app.audio().loopCalls.some(c=>c[0]==='hydrant-'+node&&c[1]>0));app.game.respawn();app.game.step({},1);for(const node of [898,899,900])assert.equal(app.audio().loopCalls.findLast(c=>c[0]==='hydrant-'+node)[1],0,'distant camera mutes the water voice');const saved=app.storage.get('thps2-ny-city-qa');app.elements.get('restart-button').onclick();app.game.step({},1/120);assert.equal(env.waterLoops.size,0);assert.equal(env.hydrantCount,0);assert(water.every(id=>app.game.world.disabled.has('ny-city:'+id)));for(const node of [898,899,900])assert(app.audio().stopCalls.some(c=>c[0]==='hydrant-'+node));const loaded=await boot('hawk',undefined,'original',{map:'ny-city',savedEntries:[['thps2-ny-city-qa',saved]]});assert(loaded.game.rules.environment.objectGoalComplete);assert.equal(loaded.game.rules.environment.waterLoops.size,0);assert.equal(app.errors.length+loaded.errors.length,0);
});


test('lip entry discards an unfinished airborne fakie visual turn instead of rotating the held skater underneath coping',async()=>{
 const app=await boot('rowley'),bank=JSON.parse(fs.readFileSync(new URL('assets/trick-table.json',dist))),row=bank.catalog.find(r=>r.kind==='lip'&&r.name==='Ho Ho Handplant');app.elements.get('tricks-button').onclick();app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='LIP · '+row.name+' · SPECIAL').children[2].onclick();app.elements.get('close-tricks').onclick();app.elements.get('start-button').onclick();for(const direction of row.buttons.slice(0,-1)){app.game.step({direction:0},1/120);app.game.step({direction},1/120);}approachCoping(app);const p=app.game.physics;p.special.land(3000);
 // Both airborne switches are valid physical inputs and return the travel
 // frame to its original facing, while their visual turn is still unfinished.
 app.game.step({fakie:true},1/120);app.game.step({fakie:false},1/120);app.game.step({fakie:true},1/120);app.game.step({fakie:false},1/120);app.game.step({direction:row.buttons.at(-2),grind:true},1/120);assert(p.lip);
 const {skaterOrientation}=await import('../dist/skater-orientation.js');for(let tick=0;tick<40;tick++){app.game.step({grind:true},1/120);assert(p.lip);const avatar=app.game.scene.children[1],expected=skaterOrientation(p.normal,p.heading,p.lip.entry.guideHeading??null);assert(avatar.quaternion.angleTo(expected)<1e-6,'the source lip frame must not inherit the old fakie render turn');const bounds=new THREE.Box3().setFromObject(avatar,true);assert(bounds.max.y>p.lip.entry.position[1]+.4,'held body stays above coping');}
});

test('the actual Marseille game releases the curved-guide air, lands and keeps the camera aimed at the skater in both controls',async()=>{
 for(const controls of ['traditional','720']){const app=await boot('hawk',controls,'original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();const native=JSON.parse(fs.readFileSync(new URL('assets/marseille.json',dist))).collision[34],anchor=new THREE.Vector3(...native.a).add(new THREE.Vector3(...native.b)).add(new THREE.Vector3(...native.c)).multiplyScalar(1/240);anchor.y=Math.min(native.a[1],native.b[1],native.c[1])/80+.25;anchor.fromArray(g.world.bowlCurve.map(anchor.clone().multiplyScalar(80).toArray())).multiplyScalar(1/80);const candidates=g.world.faces.filter(f=>f.geometrySource===34),distance=f=>f.triangle.closestPointToPoint(anchor,new THREE.Vector3()).distanceToSquared(anchor),f=candidates.reduce((a,b)=>distance(a)<distance(b)?a:b),center=f.triangle.closestPointToPoint(anchor,new THREE.Vector3()),n=f.normal.clone(),across=new THREE.Vector3(-n.z,0,n.x);assert.equal(f.object,3);p.position.copy(center).addScaledVector(n,.04);p.velocity.copy(across).multiplyScalar(24);p.velocity.y=3;p.speed=p.velocity.length();p.normal.copy(n);p.heading=Math.atan2(across.x,across.z);p.grounded=false;p.vertGuide={face:f,point:center.clone(),normal:n,heading:guideFacingHeading(n,p.heading,p.velocity.clone().normalize())};p.guideEligible=true;p.airSnapTotal=0;p.airtime=.15;let released=false,landed=false;
  for(let tick=0;tick<180;tick++){const guided=!!p.vertGuide;g.step({absolute:controls==='720',aimHeading:p.heading},1/120);if(guided&&!p.vertGuide&&p.airSnapTotal< -1024)released=true;assert([...g.camera.position.toArray(),...g.camera.quaternion.toArray()].every(Number.isFinite));if(p.grounded){landed=true;break;}}assert(released&&landed);assert(!g.state().bailing);g.step({},.25);const toSkater=p.position.clone().add(new THREE.Vector3(0,1,0)).sub(g.camera.position).normalize(),look=g.camera.getWorldDirection(new THREE.Vector3());assert(look.dot(toSkater)>.6);assert.equal(app.errors.length,0);
 }
});


test('the actual720 Marseille camera stays continuous when obstruction face normals alternate',async()=>{
 const app=await boot('hawk','720','original',{map:'marseille'}),g=app.game;app.elements.get('start-button').onclick();let frame=0;
 g.world.cameraBlocker=(a,b)=>({point:a.clone().addScaledVector(b.clone().sub(a).normalize(),5),normal:new THREE.Vector3(frame%2?1:0,0,frame%2?0:1)});
 g.step({},0);let previous=g.camera.position.clone();
 for(frame=1;frame<50;frame++){g.step({},0);assert(g.camera.position.distanceTo(previous)<.05,'no angular obstruction snap');previous.copy(g.camera.position);}
 assert.equal(g.state().controls,'720');assert.equal(app.errors.length,0);
});


test('steering into Marseille ramps drops from a real grind without needing balance overflow',async()=>{
 for(const controls of ['traditional','720'])for(const sign of [-1,1]){
  const app=await boot('hawk',controls,'original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();const rail=g.rails.find(r=>r.id==='4:402');assert(rail);p.position.copy(rail.a).lerp(rail.b,.5).add(new THREE.Vector3(0,.3,0));p.velocity.copy(rail.b).sub(rail.a).normalize().multiplyScalar(sign*14);p.heading=Math.atan2(p.velocity.x,p.velocity.z);p.normal.set(0,1,0);p.grounded=false;p.airtime=.3;p.jumpLock=0;
  g.step({absolute:controls==='720',grind:true,direction:1},.2);assert(p.grind);assert(g.state().combo>0);const axis=-sign*(p.grind.facing??1);
  g.step({absolute:controls==='720',grind:true,balance:axis,...(controls==='720'?{aimHeading:Math.PI}:{turn:axis})},1/30);assert(!g.state().bailing);assert(!p.grind&&p.grounded);assert(p.velocity.y<0&&p.velocity.z<0);assert(app.elements.get('balance').hidden);assert.doesNotMatch(app.elements.get('notice').textContent,/LOST BALANCE/);assert(app.audio().calls.some(c=>c[0]==='rail-6'));assert(g.state().combo>0||g.state().total>0);
  for(let tick=0;tick<42;tick++){g.step({absolute:controls==='720',grind:true,balance:axis,...(controls==='720'?{aimHeading:Math.PI}:{turn:axis})},1/120);assert(p.grounded,'held turn must roll down without a hop: '+JSON.stringify({controls,sign,tick,p:p.position.toArray(),v:p.velocity.toArray(),n:p.normal.toArray(),guide:!!p.vertGuide}));assert(!p.grind,'held Grind cannot reattach after the intentional inward drop');}assert(!g.state().bailing);assert(p.position.y> -1);assert(g.state().total>0);assert.equal(app.errors.length,0);
 }
});

test('outward steering on Marseille coping rolls onto deck without a balance bail',async()=>{
 const app=await boot('hawk','720','original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();const rail=g.rails.find(r=>r.id==='4:402');p.position.copy(rail.a).lerp(rail.b,.5).add(new THREE.Vector3(0,.3,0));p.velocity.copy(rail.b).sub(rail.a).normalize().multiplyScalar(14);p.heading=Math.PI/2;p.normal.set(0,1,0);p.grounded=false;p.airtime=.3;p.jumpLock=0;
 g.step({absolute:true,grind:true,direction:1},.3);assert(p.grind);const b=g.balance,axis=p.grind.facing??1;b.mode='rail';b.rail.lean=5000;b.rail.direction=0;b.accumulator=0;g.step({absolute:true,grind:true,balance:axis},1/30);assert(!g.state().bailing);assert(!p.grind&&p.grounded,JSON.stringify({p:p.position.toArray(),v:p.velocity.toArray(),up:p.normal.toArray()}));assert(p.normal.y>.85,'seat the wheels on deck support');assert(p.velocity.y<=.01,'no exit hop');assert(g.state().combo>0||g.state().total>0);assert(app.elements.get('balance').hidden);assert.equal(app.errors.length,0);
});


test('720 stable camera keeps its right-stick pose through zooms, respawn and another map without restoring old high shots',async()=>{
 const app=await boot('hawk','720','original',{map:'marseille'}),g=app.game;app.elements.get('start-button').onclick();g.step({cameraX:.8,cameraY:-.3},.5);g.step({},2);app.elements.get('camera-view-button').onclick();const stored=JSON.parse(app.storage.get('thps2-camera-720-qa'));assert(stored&&!stored.high);assert(Math.abs(stored.pitch)>.1);g.step({},2);const after=JSON.parse(app.storage.get('thps2-camera-720-qa'));assert(Math.abs(after.heading-stored.heading)<.001);assert(Math.abs(after.pitch-stored.pitch)<.001);
 g.respawn();g.step({},0);const offset=g.camera.position.clone().sub(g.physics.position),heading=Math.atan2(-offset.x,-offset.z);assert(Math.abs(Math.atan2(Math.sin(heading-after.heading),Math.cos(heading-after.heading)))<.01);assert(app.elements.get('camera-button').hidden);assert.equal(g.state().cameraMode,'stable');
 const second=await boot('hawk','720','original',{map:'school-ii',savedEntries:[...app.storage]});second.elements.get('start-button').onclick();second.game.step({},0);const v=second.game.camera.position.clone().sub(second.game.physics.position),angle=Math.atan2(-v.x,-v.z);assert(Math.abs(Math.atan2(Math.sin(angle-after.heading),Math.cos(angle-after.heading)))<.01);assert.equal(second.game.state().cameraMode,'stable');assert.equal(app.errors.length+second.errors.length,0);
});

test('the actual game renders retained ordinary-air pitch and shares the same frame with camera support and replay',async()=>{
 const app=await boot('hawk','traditional','original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.position.set(-49,15,50);p.normal.set(0,1,0);p.heading=0;p.velocity.set(0,8,6);p.grounded=false;p.vertGuide=null;p.airFrame.mode='attached';
 for(let i=0;i<24;i++)g.step({nativeAir:true,steerVertical:-128,direction:1},1/120);
 assert(!p.grounded&&!p.vertGuide);assert(p.airFrame.up.y<.99);const {skaterPhysicsOrientation,skaterSupportUp}=await import('../dist/skater-orientation.js'),avatar=g.scene.children[1];assert(avatar.quaternion.angleTo(skaterPhysicsOrientation(p))<1e-6);assert(skaterSupportUp(p,new THREE.Vector3(0,1,0)).distanceTo(p.airFrame.up)<1e-9);
 const {skatingSnapshot,verifySkatingFrame}=await import('../dist/skating-replay.js'),before=skatingSnapshot(p),input={nativeAir:true,steerVertical:-128,direction:1},dt=1/120;p.events.length=0;p.step(dt,input);const after=skatingSnapshot(p);assert(verifySkatingFrame(p,{before,after,input,dt,events:p.events.slice()}).matches);assert.equal(app.errors.length,0);
});


test('adaptive resolution never clears a finished frame before presentation',async()=>{
 for(const graphics of ['original','hd']){
  const app=await boot('hawk',undefined,graphics,{map:'marseille',deviceRatio:2}),r=app.game.renderer;app.elements.get('start-button').onclick();app.frame(0);const initial=r.bufferChanges.length;let blanks=0;
  for(let frame=1;frame<=400;frame++){app.frame(frame*32);if(r.surfaceBlank)blanks++;}
  assert(r.bufferChanges.length>initial,'exercise actual adaptive drawing-buffer changes');assert(app.game.performance().pixelRatio<1.5);assert.equal(blanks,0,'a resized/cleared buffer must be redrawn before the callback returns in '+graphics);assert.equal(app.errors.length,0);
 }
});

test('graphics controls and repeated viewport events preserve the drawn frame and coalesce into one sizing update',async()=>{
 const app=await boot('hawk',undefined,'original',{deviceRatio:2}),r=app.game.renderer;app.frame(16);assert(!r.surfaceBlank);const initial=r.bufferChanges.length;
 app.elements.get('fps-button').onclick();app.elements.get('shadows-select').value='full';app.elements.get('shadows-select').onchange();assert(!r.surfaceBlank,'settings events cannot clear the displayed scene');app.frame(32);assert.equal(r.bufferChanges.length,initial,'same size/ratio must not resize again');
 app.elements.get('render-select').value='performance';app.elements.get('render-select').onchange();app.viewport(1600,900);app.viewport(1500,800);assert(!r.surfaceBlank,'resize events keep the old rendered frame until the next draw');assert.equal(r.bufferChanges.length,initial);
 app.frame(48);assert(!r.surfaceBlank);assert.equal(r.bufferChanges.length,initial+1);assert.deepEqual(r.bufferChanges.at(-1),{kind:'buffer',width:1500,height:800,ratio:1});assert.equal(app.game.camera.aspect,1500/800);
 app.viewport(0,0);assert(Number.isFinite(app.game.camera.aspect));app.frame(64);assert(!r.surfaceBlank);assert.deepEqual(r.bufferChanges.at(-1),{kind:'buffer',width:1,height:1,ratio:1});app.viewport(1280,720);app.frame(80);assert(!r.surfaceBlank);assert.equal(app.errors.length,0);
});

test('720 mode across all twelve parks keeps finite camera output and presents adaptive-resolution frames',async()=>{
 const {PARKS}=await import('../dist/parks.js');
 for(const park of PARKS){
  const app=await boot('hawk','720','hd',{map:park.id}),g=app.game,r=g.renderer;assert.equal(g.state().controls,'720');app.elements.get('start-button').onclick();g.physics.speed=12;g.physics.velocity.set(Math.sin(g.physics.heading)*12,0,Math.cos(g.physics.heading)*12);app.frame(0);const before=r.bufferChanges.length;
  for(let tick=1;tick<=130;tick++){
   if([25,45,65,85,105].includes(tick)){app.elements.get('camera-view-select').value=({25:'close',45:'wide',65:'cinematic',85:'normal',105:'thps'})[tick];app.elements.get('camera-view-select').onchange();}app.frame(tick*32);assert(!r.surfaceBlank,'720 '+park.id+' must draw after sizing');assert(g.camera.position.toArray().every(Number.isFinite),park.id+' finite camera position');assert(g.camera.quaternion.toArray().every(Number.isFinite),park.id+' finite camera orientation');assert(Math.abs(g.camera.quaternion.length()-1)<1e-6,park.id+' normalized view');
  }
  assert(g.performance().pixelRatio<1,'exercise automatic quality under load on '+park.id);assert(r.bufferChanges.length>before,'commit the new ratio on '+park.id);assert.equal(app.errors.length,0,park.id);
 }
});

test('720 camera stays on a world compass instead of chasing body turns, while Traditional retains follow',async()=>{
 const savedEntries=[['thps2-camera-720-qa',JSON.stringify({version:1,heading:2,pitch:.1,high:true})]],app=await boot('hawk','720','original',{savedEntries}),g=app.game;app.elements.get('start-button').onclick();g.step({},.5);assert.equal(g.state().cameraView,'normal');assert.equal(g.state().cameraMode,'stable');assert.equal(g.state().cameraHeight,'normal');const q=g.camera.quaternion.clone();for(const heading of [0,1,2,-2]){g.physics.heading=heading;g.step({},.2);assert(g.camera.quaternion.angleTo(q)<1e-7,'body heading cannot turn the720 camera');}const traditional=await boot('hawk','traditional','original');assert.equal(traditional.game.state().cameraMode,'follow');assert.equal(app.errors.length+traditional.errors.length,0);
});
test('R3 includes THPS follow for720 and keeps Cinematic separately selectable',async()=>{
 for(const controls of ['traditional','720']){const app=await boot('hawk',controls,'original'),g=app.game,pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};assert.equal(app.elements.get('camera-view-select').options.length,5);app.elements.get('start-button').onclick();g.physics.speed=8;g.physics.velocity.set(0,0,8);app.pad(pad);let time=16;app.frame(time);
 for(const mode of controls==='720'?['close','wide','thps','normal']:['close','wide','normal']){pad.buttons[11].pressed=true;app.frame(time+=16);assert.equal(g.state().cameraView,mode);assert.equal(g.state().manual,0);for(let i=0;i<6;i++)app.frame(time+=16);assert.equal(g.state().cameraView,mode);pad.buttons[11].pressed=false;app.frame(time+=16);}app.elements.get('cinematic-camera-button').onclick();assert.equal(g.state().cameraView,'cinematic');assert.equal(g.state().cameraMode,'stable');app.elements.get('camera-view-button').onclick();assert.equal(g.state().cameraView,'normal');app.key('keydown',{code:'KeyC',target:{},repeat:false});assert.equal(g.state().cameraView,'close');app.key('keydown',{code:'KeyC',target:{},repeat:true});assert.equal(g.state().cameraView,'close');g.respawn();g.physics.speed=8;g.physics.velocity.set(0,0,8);pad.buttons[10].pressed=pad.buttons[11].pressed=true;app.frame(time+=16);assert.equal(g.state().cameraView,'close');assert(g.state().manual>0);assert.equal(app.errors.length,0);}
});
test('changing720 zoom or selecting Cinematic while pointing cannot add an unintended turn',async()=>{
 const app=await boot('hawk','720','original'),g=app.game,pad={connected:true,axes:[1,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};app.elements.get('start-button').onclick();app.pad(pad);let time=0;for(let tick=0;tick<30;tick++)app.frame(time+=16);const heading=g.physics.heading;
 for(const mode of ['close','wide','normal','cinematic']){app.elements.get('camera-view-select').value=mode;app.elements.get('camera-view-select').onchange();for(let tick=0;tick<32;tick++)app.frame(time+=16);assert.equal(g.state().cameraView,mode);assert.equal(g.state().cameraMode,mode==='thps'?'follow':'stable');assert(Math.abs(g.physics.heading-heading)<1e-7);}assert.equal(app.errors.length,0);
});
test('legacy high free-camera settings cannot force720 into an overhead high preset',async()=>{
 const savedEntries=[['thps2-camera-720-qa',JSON.stringify({version:1,heading:2,pitch:.1,high:true})]],app=await boot('hawk','720','original',{savedEntries});assert.equal(app.game.state().cameraHeight,'normal');assert(app.elements.get('camera-button').hidden);for(const mode of ['close','wide','cinematic','normal']){app.elements.get('camera-view-select').value=mode;app.elements.get('camera-view-select').onchange();assert.equal(app.game.state().cameraHeight,'normal');}
});

test('actual720 controller input cannot carry old full turns from a Marseille grind into its charged jump',async()=>{
 const app=await boot('hawk','720','original'),g=app.game,p=g.physics,pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};app.elements.get('start-button').onclick();app.pad(pad);let time=0;
 for(const winding of [-4*Math.PI,4*Math.PI]){g.respawn();g.step({},0);const reference=Math.atan2(g.camera.getWorldDirection(new THREE.Vector3()).x,g.camera.getWorldDirection(new THREE.Vector3()).z),rail=approachRail(app),direction=rail.b.clone().sub(rail.a).normalize(),target=Math.atan2(direction.x,direction.z),angle=reference-target;p.heading=target+winding;pad.axes[0]=Math.sin(angle);pad.axes[1]=-Math.cos(angle);pad.buttons[3].pressed=true;pad.buttons[0].pressed=false;app.frame(time);p.tryGrind({absolute:true});assert(p.grind);app.frame(time+=16);pad.buttons[0].pressed=true;for(let tick=0;tick<20;tick++)app.frame(time+=16);assert(p.grind,'charge on the original long rail');pad.buttons[0].pressed=false;app.frame(time+=16);assert(!p.grind&&!p.grounded,'charged controller release leaves the rail');const heading=p.heading;let air=0;for(let tick=0;tick<30&&!p.grounded;tick++){app.frame(time+=16);air++;assert(Math.abs(p.heading-heading)<Math.PI+.1,'no queued full turn after the grind');}assert(air>2);assert.equal(app.errors.length,0);pad.buttons[3].pressed=false;}
});


for(const view of ['normal','thps'])test('720 keeps held forward aligned through right-stick orbit: '+view,async()=>{
 const app=await boot('hawk','720','original'),g=app.game,p=g.physics,pad={connected:true,axes:[0,-1,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};app.elements.get('start-button').onclick();app.elements.get('camera-view-select').value=view;app.elements.get('camera-view-select').onchange();p.position.set(29.3458333333,3.3975,6.6916666667);p.grounded=true;p.normal.set(0,1,0);p.speed=0;p.velocity.set(0,0,0);g.step({},.5);app.pad(pad);let time=0;for(let i=0;i<30;i++)app.frame(time+=1000/60);const initial=p.heading;pad.axes[2]=.55;
 for(let i=0;i<100;i++)app.frame(time+=1000/60);pad.axes[2]=0;for(let i=0;i<50;i++)app.frame(time+=1000/60);
 const forward=new THREE.Vector3(0,0,-1).applyQuaternion(g.camera.quaternion),heading=Math.atan2(forward.x,forward.z);assert(Math.abs(Math.atan2(Math.sin(p.heading-heading),Math.cos(p.heading-heading)))<.04,JSON.stringify({view,error:Math.atan2(Math.sin(p.heading-heading),Math.cos(p.heading-heading))}));assert(Math.abs(p.heading-initial)>1);assert.equal(app.errors.length,0);
});


test('graphics controls persist across parks, stay separate from quality, pause safely and turn all effects off',async()=>{
 const app=await boot('hawk','720','original'),g=app.game;assert.deepEqual(JSON.parse(JSON.stringify(g.performance().effects)),{motion:'off',bloom:'off',colour:'original',vignette:'off',flare:'off',lighting:'original',occlusion:'off',lens:'normal',skater:'original'});app.elements.get('effects-button').onclick();assert(!app.elements.get('effects-screen').hidden);app.key('keydown',{code:'Enter',target:{},preventDefault(){}});assert(!g.state().running);
 for(const [name,value] of [['motion','subtle'],['bloom','subtle'],['colour','film'],['vignette','subtle'],['flare','subtle']]){const el=app.elements.get(name+'-select');el.value=value;el.onchange();}app.elements.get('close-effects').onclick();app.elements.get('start-button').onclick();app.frame(16);app.frame(32);assert.equal(g.renderer.draws.slice(-4).filter(d=>d.scene===g.scene).length,1);assert.equal(g.renderer.draws.at(-1).target,null);app.elements.get('pause-effects').onclick();assert(g.state().paused);assert(!app.elements.get('effects-screen').hidden);
 app.elements.get('pause-render-select').value='performance';app.elements.get('pause-render-select').onchange();assert.equal(g.performance().effects.colour,'film');const stored=app.storage.get('thps2-render-settings-qa'),restored=await boot('hawk',undefined,'original',{map:'hangar',savedEntries:[['thps2-render-settings-qa',stored]]});assert.equal(restored.elements.get('motion-select').value,'subtle');assert.equal(restored.elements.get('colour-select').value,'film');assert.equal(restored.game.performance().rendering,'performance');
 app.elements.get('effects-reset').onclick();assert.equal(g.performance().effects.motion,'off');assert.equal(g.performance().effects.colour,'original');const count=g.renderer.draws.length;app.frame(48);assert.equal(g.renderer.draws.length,count+1);assert(g.state().paused);assert.equal(app.errors.length+restored.errors.length,0);
});

test('the six-second riding sway publishes its slower rate for remote skaters',async()=>{
 const app=await boot('hawk','720','original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.position.set(29.3458333333,3.3975,6.6916666667);p.grounded=true;p.normal.set(0,1,0);p.speed=0;p.velocity.set(0,0,0);for(let tick=0;tick<=180;tick++)app.frame(tick*1000/60);assert.equal(g.multiplayer.latest.clip,'ride');assert(Math.abs(g.multiplayer.latest.rate-1/15)<1e-12);assert(Math.abs(g.multiplayer.latest.phase-.2)<1e-8);assert.equal(app.errors.length,0);
});


test('outdoor maps render the sun disc while indoor maps omit it, with no required post-processing',async()=>{
 const outdoor=await boot('hawk',undefined,'original',{map:'philadelphia'});outdoor.frame(16);const sun=outdoor.game.scene.getObjectByName('outdoor-sun-disc');assert(sun&&sun.visible);assert(sun.material.depthTest&&!sun.material.depthWrite);assert.equal(outdoor.game.renderer.draws.length,1);const indoor=await boot('hawk',undefined,'original',{map:'hangar'});indoor.frame(16);assert(!indoor.game.scene.getObjectByName('outdoor-sun-disc'));assert.equal(indoor.game.renderer.draws.length,1);assert.equal(outdoor.errors.length+indoor.errors.length,0);
});


test('actual720 controller roll-ins retain wheel contact at shallow, curved and raised Marseille lips at30/60/120Hz',async()=>{
 const app=await boot('hawk','720','original',{map:'marseille'}),g=app.game,p=g.physics,rows=marseilleRollStarts(JSON.parse(fs.readFileSync(new URL('assets/marseille.json',dist))),g.world.bowlCurve),starts=[rows.find(r=>r.object===688),rows.find(r=>r.object===706&&Math.abs(r.mid.x-3.1375)<.1&&r.mid.y>4),rows.find(r=>r.object===252)],pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};app.elements.get('start-button').onclick();app.pad(pad);let time=0;
 for(const start of starts)for(const hz of [30,60,120])for(const speed of [6,24])for(const angle of [0,.35]){
  g.respawn();const heading=Math.atan2(start.inward.x,start.inward.z)+angle;p.respawn(start.start,heading);p.speed=0;p.velocity.set(0,0,0);g.step({},0);const forward=new THREE.Vector3(0,0,-1).applyQuaternion(g.camera.quaternion),reference=Math.atan2(forward.x,forward.z),relative=heading-reference;pad.axes[0]=-Math.sin(relative);pad.axes[1]=-Math.cos(relative);p.speed=speed;p.velocity.set(Math.sin(heading)*speed,0,Math.cos(heading)*speed);p.jumpLock=0;let drop=0;
  for(let tick=0;tick<hz&&drop<.6;tick++){app.frame(time+=1000/hz);assert(p.grounded,[start.object,hz,speed,angle,tick].join('/'));assert(!p.vertGuide);assert.equal(p.kick.playback,null);drop=Math.max(drop,start.mid.y-p.position.y);}assert(drop>.1);
 }assert.equal(app.errors.length,0);
});


test('holding720 point toward Marseille coping still allows axle stalls and rock n rolls with Grind',async()=>{
 const app=await boot('hawk','720','original'),g=app.game,p=g.physics,bank=JSON.parse(fs.readFileSync(new URL('assets/trick-table.json',dist)));app.elements.get('start-button').onclick();
 for(const name of ['BS Axle Stall','Rock n Roll']){g.respawn();app.elements.get('tricks-button').onclick();app.elements.get('trick-list').children.find(li=>li.children[0].textContent==='LIP · '+name).children[2].onclick();app.elements.get('close-tricks').onclick();const row=bank.catalog.find(r=>r.name===name),floor=g.world.ground(-49.12,60.2,6,-5);p.position.set(-49.12,floor.y+.06,60.2);p.normal.copy(floor.normal);p.groundFace=floor.face;p.grounded=true;p.heading=0;p.speed=18;const forward=new THREE.Vector3(0,-p.normal.z/p.normal.y,1).normalize();p.velocity.copy(forward).multiplyScalar(18);p.jumpLock=0;p.lastGroundPosition.copy(p.position);
  for(let tick=0;tick<120&&!p.lip;tick++)g.step({absolute:true,aimHeading:0,roll:true,direction:row.buttons.at(-2),grind:true},1/120);assert(p.lip,name);assert.equal(g.state().trick,name);
 }assert.equal(app.errors.length,0);
});


test('Marseille uses prebuilt bowl geometry and safely rebuilds a missing or stale cache',async()=>{
 for(const bowlCache of [undefined,'missing','stale']){const app=await boot('hawk','720','original',{map:'marseille',bowlCache}),g=app.game;assert.equal(g.world.rampGeometry.precompiled,!bowlCache);assert.equal(g.world.rampGeometry.renderTriangles,16823);assert.equal(g.world.rampGeometry.invertedTriangles,0);const expected=new Map();for(const f of JSON.parse(fs.readFileSync(new URL('assets/marseille-curved.json',dist))).collision)expected.set(f.object,(expected.get(f.object)||0)+1);for(const [id,triangles] of g.rules.polygons)assert.equal(triangles.length,expected.get(id),'game gap contact uses the actual rounded polygons');app.elements.get('start-button').onclick();g.step({},1/120);assert(Number.isFinite(g.physics.position.y));assert.equal(app.errors.length,0);}
});

test('bullring loads all 6 HD atlases through the real worker with source masks in BC7 and ETC2',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'bullring',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();let sourceMaps=0;
   app.game.scene.traverse(m=>{const map=m.material?.map;if(m.isMesh&&map?.userData.assetPath?.includes('assets/hd/bullring-hd-'))maps.set(map.userData.assetPath,map);if(m.material?.userData.sourceMap){sourceMaps++;assert(!m.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,6);assert(sourceMaps>0);
   for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.format,format);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/divisor);}
   assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.pending,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/bullring-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/bullring-')));assert(app.game.state().ready);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
 const app=await boot('hawk',undefined,'original',{map:'bullring'});assert(app.game.state().ready);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/bullring-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/bullring-')));assert.equal(app.errors.length,0);
});


test('chopper-drop loads all 5 HD atlases through the real worker with source masks in BC7 and ETC2',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'chopper-drop',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();let sourceMaps=0;
   app.game.scene.traverse(m=>{const map=m.material?.map;if(m.isMesh&&map?.userData.assetPath?.includes('assets/hd/chopper-drop-hd-'))maps.set(map.userData.assetPath,map);if(m.material?.userData.sourceMap){sourceMaps++;assert(!m.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,5);assert(sourceMaps>0);
   for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.format,format);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/divisor);}
   assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.pending,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/chopper-drop-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/chopper-drop-')));assert(app.game.state().ready);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
 const app=await boot('hawk',undefined,'original',{map:'chopper-drop'});assert(app.game.state().ready);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/chopper-drop-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/chopper-drop-')));assert.equal(app.errors.length,0);
});


test('roswell loads all 9 HD atlases through the real worker with source masks in BC7 and ETC2',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'roswell',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();let sourceMaps=0;
   app.game.scene.traverse(m=>{const map=m.material?.map;if(m.isMesh&&map?.userData.assetPath?.includes('assets/hd/roswell-hd-'))maps.set(map.userData.assetPath,map);if(m.material?.userData.sourceMap){sourceMaps++;assert(!m.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,9);assert(sourceMaps>0);
   for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.format,format);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/divisor);}
   assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.pending,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/roswell-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/roswell-')));assert(app.game.state().ready);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
 const app=await boot('hawk',undefined,'original',{map:'roswell'});assert(app.game.state().ready);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/roswell-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/roswell-')));assert.equal(app.errors.length,0);
});


test('skate-heaven loads all 7 HD atlases through the real worker with source masks in BC7 and ETC2',async()=>{
 for(const [extensions,format,divisor] of [[['EXT_texture_compression_bptc'],THREE.RGBA_BPTC_Format,1],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,2]]){
  const bridge=installCpuKtxWorkers();let loader;
  try{const app=await Promise.race([boot('hawk',undefined,'hd',{map:'skate-heaven',gpu:true,gpuExtensions:extensions,onTextureLoader:value=>loader=value}),bridge.failure]),maps=new Map();let sourceMaps=0;
   app.game.scene.traverse(m=>{const map=m.material?.map;if(m.isMesh&&map?.userData.assetPath?.includes('assets/hd/skate-heaven-hd-'))maps.set(map.userData.assetPath,map);if(m.material?.userData.sourceMap){sourceMaps++;assert(!m.material.userData.sourceMap.isCompressedTexture);}});assert.equal(maps.size,7);assert(sourceMaps>0);
   for(const map of maps.values()){assert(map.isCompressedTexture);assert.equal(map.format,format);assert.equal(map.image.width,1256);assert.equal(map.mipmaps.length,11);assert.equal(map.userData.gpuMipBytes,GPU_TEXTURES[map.userData.assetPath].bc7MipBytes/divisor);}
   assert.equal(app.game.performance().compression.fallbacks,0);assert.equal(app.game.performance().compression.pending,0);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/skate-heaven-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/skate-heaven-')));assert(app.game.state().ready);app.elements.get('start-button').onclick();app.game.step({push:true},.5);assert.equal(app.errors.length,0);
  }finally{loader?.dispose();await bridge.restore();}
 }
 const app=await boot('hawk',undefined,'original',{map:'skate-heaven'});assert(app.game.state().ready);assert(!app.loadedTextures.some(r=>r.path.includes('assets/hd/skate-heaven-hd-')));assert(app.loadedTextures.some(r=>r.path.includes('assets/skate-heaven-')));assert.equal(app.errors.length,0);
});
test('native wallride facing reaches the rendered avatar and shared online pose during a Marseille run',async()=>{
 for(const controls of ['traditional','720']){
  const app=await boot('hawk',controls,'original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();
  const f=g.world.faces.filter(f=>(f.surface&256)&&!(f.surface&128)&&Math.abs(f.normal.y)<.01).sort((a,b)=>b.triangle.getArea()-a.triangle.getArea())[0],point=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3),normal=f.normal.clone(),travel=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),normal).multiplyScalar(12);
  p.velocity.copy(travel);p.airFrame.matrix=null;p.beginWallRide({point,normal,face:f});g.step({},.5);assert(p.wallride);const expected=p.wallrideSteering.orientation(p.normal),avatar=g.scene.children[1];assert(avatar.quaternion.angleTo(expected)<1e-7);assert(Math.abs(p.wallrideSteering.front.y)>.01);
  const shared=new THREE.Quaternion().setFromEuler(new THREE.Euler(...g.multiplayer.latest.r));assert(shared.angleTo(avatar.quaternion)<1e-7);assert.equal(app.errors.length,0);
 }
});
test('flatground ollies retain original clip timing and physical orientation in both controls',async()=>{
 const {skaterPhysicsOrientation}=await import('../dist/skater-orientation.js');
 for(const controls of ['traditional','720']){
 const app=await boot('hawk',controls,'original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.respawn(new THREE.Vector3(29.3458333333,3.3975,6.6916666667),0);g.step({},.25);g.step({jump:true,absolute:controls==='720'},1/120);assert(!p.grounded&&!p.vertGuide);
 for(let i=0;i<40;i++){g.step({absolute:controls==='720'},1/120);assert(!p.grounded);const avatar=g.scene.children[1],remote=g.multiplayer.latest;assert(avatar.quaternion.angleTo(skaterPhysicsOrientation(p,0,controls==='720'))<1e-7);assert.equal(remote.clip,'ollie');assert(Math.abs(remote.phase-p.airtime)<.02);}
 g.step({},1);assert(p.grounded&&!g.state().bailing);assert.equal(app.errors.length,0);
 }
});

test('720 THPS view follows from behind, blends without a cut and restores the free camera angle',async()=>{
 const app=await boot('hawk','720','original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();g.step({},.6);
 const set=mode=>{app.elements.get('camera-view-select').value=mode;app.elements.get('camera-view-select').onchange();};
 const advance=seconds=>{for(let i=0;i<seconds*60;i++)g.step({},1/60);};g.step({cameraX:.5},.6);const free=g.camera.quaternion.clone(),before=g.camera.position.clone();set('thps');const saved=app.storage.get('thps2-camera-720-qa');g.step({},0);assert(g.camera.position.distanceTo(before)<.15,'first rendered transition frame stays near the displayed camera');assert.equal(g.state().cameraMode,'follow');advance(1);
 const offset=g.camera.position.clone().sub(p.position);assert(offset.dot(new THREE.Vector3(Math.sin(p.heading),0,Math.cos(p.heading)))<0,'camera settles behind the skater');const initial=g.camera.quaternion.clone();p.heading+=Math.PI/2;p.speed=8;p.velocity.set(Math.sin(p.heading)*8,0,Math.cos(p.heading)*8);advance(1.5);assert(g.camera.quaternion.angleTo(initial)>.5,'THPS view follows the changed travel direction');assert(g.camera.position.toArray().every(Number.isFinite));
 set('normal');advance(1);assert.equal(g.state().cameraMode,'stable');const bearing=q=>{const d=new THREE.Vector3(0,0,-1).applyQuaternion(q);return Math.atan2(d.x,d.z);};assert(Math.abs(Math.atan2(Math.sin(bearing(g.camera.quaternion)-bearing(free)),Math.cos(bearing(g.camera.quaternion)-bearing(free))))<1e-5,'return restores free-camera compass while collision can adjust elevation');assert.equal(app.storage.get('thps2-camera-720-qa'),saved);assert.equal(app.errors.length,0);
});

test('Marseille wallride body-up recovers gradually on real support and reaches avatar, camera support and shared pose',async()=>{
 for(const controls of ['traditional','720']){
  const app=await boot('hawk',controls,'original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();
  const f=g.world.faces.filter(f=>(f.surface&256)&&!(f.surface&128)&&Math.abs(f.normal.y)<.01).sort((a,b)=>b.triangle.getArea()-a.triangle.getArea())[0],point=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3),normal=f.normal.clone(),travel=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),normal).multiplyScalar(12);
  p.velocity.copy(travel);p.airFrame.matrix=null;p.beginWallRide({point,normal,face:f});const front=p.wallrideSteering.front.clone(),tilted=normal.clone().applyAxisAngle(front,.4);p.wallrideSteering.begin(front,tilted,p.velocity);g.step({},1/120);assert(p.wallride);assert(p.normal.dot(normal)>.999);assert(p.wallrideSteering.up.dot(normal)<.999);
  const avatar=g.scene.children[1],up=new THREE.Vector3(0,1,0).applyQuaternion(avatar.quaternion);assert(up.distanceTo(p.wallrideSteering.up)<1e-7);assert(up.distanceTo(normal)>.05);g.step({},.5);assert(p.wallride);assert(p.wallrideSteering.up.dot(normal)>.999);assert(avatar.quaternion.angleTo(p.wallrideSteering.orientation())<1e-7);
  const shared=new THREE.Quaternion().setFromEuler(new THREE.Euler(...g.multiplayer.latest.r));assert(shared.angleTo(avatar.quaternion)<1e-7);assert(g.camera.position.toArray().every(Number.isFinite));assert.equal(app.errors.length,0);
 }
});

test('self and local terrain shadows work by default without enabling full park shadow maps',async()=>{
 for(const map of ['hangar','marseille']){const app=await boot('hawk',undefined,'original',{map});app.frame(16);const light=app.game.scene.getObjectByName('skater-self-shadow-light');assert(light&&light.castShadow);assert.equal(light.intensity,0);assert.equal(light.shadow.camera.layers.mask,2);assert.equal(light.shadow.mapSize.x,1024);assert(app.game.renderer.shadowMap.enabled);const body=app.game.scene.children[1],meshes=[];body.traverse(m=>{if(m.isMesh)meshes.push(m);});assert(meshes.length&&meshes.every(m=>m.castShadow&&m.receiveShadow&&m.layers.mask===2&&m.material.isMeshPhongMaterial));const parkLights=[];app.game.scene.traverse(o=>{if(o.isLight&&o!==light)parkLights.push(o);});assert(parkLights.filter(l=>l.name!=='park-contact-shadow-light').every(l=>!l.castShadow));if(map==='marseille'){const contact=app.game.scene.getObjectByName('park-contact-shadow-light');assert(contact&&contact.castShadow&&contact.intensity===0);const order=[];app.game.scene.traverse(l=>{if(l.isDirectionalLight&&l.castShadow)order.push(l);});assert.equal(order[0],contact);const posed=app.game.scene.getObjectByName('skater-posed-shadow');assert(posed.contactShadows&&posed.receiveShadow&&posed.material.every(m=>m.userData.parkContactShadow));}const before=light.position.clone();app.game.physics.position.x+=4;app.frame(32);assert(light.position.distanceTo(before)>3);app.elements.get('shadows-select').value='off';app.elements.get('shadows-select').onchange();app.frame(48);assert(!light.castShadow&&!app.game.renderer.shadowMap.enabled);assert.equal(app.errors.length,0);}
});

test('moving the rider leaves terrain and full park shadows fixed while the skater shadow follows',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'}),{environmentState}=await import('../dist/marseille-weather.js');const weather=[...pageWeather][0];assert(weather);weather.snapshot=()=>environmentState(null,Date.UTC(2026,11,4,23));app.elements.get('shadows-select').value='full';app.elements.get('shadows-select').onchange();app.elements.get('start-button').onclick();app.game.step({},0);
 const contact=app.game.scene.getObjectByName('park-contact-shadow-light'),self=app.game.scene.getObjectByName('skater-self-shadow-light'),point=app.game.scene.children.find(o=>o.isPointLight&&o.castShadow);assert(point);const fixed=contact.position.clone(),target=contact.target.position.clone(),body=self.position.clone();for(const p of [[10,4,40],[-80,8,70],[50,40,-10]]){app.game.physics.respawn(new THREE.Vector3(...p),0);app.game.step({},0);assert(contact.position.equals(fixed));assert(contact.target.position.equals(target));assert.equal(app.game.scene.children.find(o=>o.isPointLight&&o.castShadow),point);}assert(self.position.distanceTo(body)>5);assert.equal(app.errors.length,0);
});

test('sideways landings hold the native quarter-turn pose in both directions, share it and play wheel braking until cancelled',async()=>{
 for(const side of [-1,1]){const app=await boot('hawk','720','original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();const spawn=p.position.clone();p.respawn(spawn,0);p.position.y+=.08;p.grounded=false;p.velocity.set(side*14,-6,0);g.step({},.1);assert(p.skid&&!g.state().bailing);const body=g.scene.children[1],state=g.multiplayer.latest;assert.equal(state.clip,'stance-switch');assert.equal(state.rate,0);assert(Math.abs(state.phase-14.39/30)<1e-9);assert.equal(state.mirrored,body.scale.x<0);assert(app.audio().loopCalls.some(c=>c[0]==='wheel-skid'&&c[1]>0));assert.equal(app.elements.get('state-label').textContent,'SKIDDING');
  g.step({absolute:true,aimHeading:.7},1/120);assert(!p.skid&&!g.state().bailing);assert(app.audio().stopCalls.some(c=>c[0]==='wheel-skid'));assert.notEqual(g.multiplayer.latest.clip,'stance-switch');assert.equal(app.errors.length,0);
 }
});

test('shoulder skid chord overrides a pending fakie switch and uses live outdoor wetness without a release-toggle',async()=>{
 const app=await boot('hawk','720','original',{map:'marseille'}),g=app.game,p=g.physics,{environmentState}=await import('../dist/marseille-weather.js'),weather=[...pageWeather][0];weather.snapshot=()=>({...environmentState(null,Date.UTC(2026,11,6,12)),wet:1,rain:true});app.elements.get('start-button').onclick();g.step({},0);assert.equal(p.surfaceWetness,1);p.speed=14;p.velocity.set(0,0,14);const original=p.stanceMirrored,buttons=Array.from({length:16},()=>({pressed:false})),pad={connected:true,axes:[0,0,0,0],buttons};app.pad(pad);buttons[4].pressed=true;app.frame(16);buttons[5].pressed=true;app.frame(32);assert(p.skid);assert(!p.stancePending);assert.equal(p.stanceMirrored,original);buttons[4].pressed=false;app.frame(48);assert(p.skid);assert.equal(p.stanceMirrored,original);buttons[5].pressed=false;app.frame(64);pad.axes[0]=1;app.frame(80);assert(!p.skid);assert.equal(p.stanceMirrored,original);assert(!g.state().bailing);assert.equal(app.errors.length,0);
});

test('natural materials, subtle occlusion and the optional fisheye lens save and restore without changing camera modes or physics',async()=>{const app=await boot('hawk','720','original'),g=app.game,p=g.physics,position=p.position.clone(),view=g.state().cameraView;for(const [name,value] of [['lighting','natural'],['occlusion','subtle'],['lens','fisheye']]){app.elements.get(name+'-select').value=value;app.elements.get(name+'-select').onchange();assert.equal(g.performance().effects[name],value);}assert(p.position.equals(position));assert.equal(g.state().cameraView,view);const saved=app.storage.get('thps2-render-settings-qa'),other=await boot('hawk','720','original',{savedEntries:[['thps2-render-settings-qa',saved]]});assert.equal(other.elements.get('lens-select').value,'fisheye');assert.equal(other.elements.get('lighting-select').value,'natural');app.elements.get('effects-reset').onclick();assert.equal(g.performance().effects.lens,'normal');assert.equal(g.performance().effects.occlusion,'off');assert.equal(g.performance().effects.lighting,'original');assert.equal(app.errors.length+other.errors.length,0);});


test('double shoulder turns in both directions keep the rolling switch animation and shared pose continuous without a hop or skid conflict',async()=>{for(const left of [false,true]){const app=await boot('hawk','traditional','original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.respawn(new THREE.Vector3(29.3458333333,3.3975,6.6916666667),0);p.speed=8;p.velocity.set(0,0,8);const mirrored=p.stanceMirrored;g.step({fakie:true,fakieLeft:left},.05);g.step({},.12);g.step({fakie:true,fakieLeft:left},.05);assert.equal(p.stanceTurns,2);g.step({},.2);assert(p.stancePending&&p.grounded);assert.equal(g.multiplayer.latest.clip,'stance-switch');assert(g.multiplayer.latest.phase<.1);assert(g.scene.children[1].quaternion.toArray().every(Number.isFinite));g.step({},.3);assert(!p.stancePending);assert.equal(p.stanceMirrored,mirrored);assert(!g.state().bailing);assert(p.velocity.z>0);assert.equal(app.errors.length,0);}});

test('optional smooth Tony geometry rebuilds safely, saves the choice and restores the original without changing physics',async()=>{const app=await boot('hawk','720','original'),g=app.game,p=g.physics,pos=p.position.clone(),set=async value=>{app.elements.get('skater-select').value=value;app.elements.get('skater-select').onchange();for(let i=0;app.elements.get('start-button').disabled&&i<1000;i++)await setImmediate();assert(!app.elements.get('start-button').disabled);};assert.equal(g.performance().skaterTriangles,561);await set('smooth');assert.equal(g.performance().skaterTriangles,2064);assert(p.position.equals(pos));assert.equal(g.state().character,'hawk');const stored=app.storage.get('thps2-render-settings-qa'),other=await boot('hawk','720','original',{savedEntries:[['thps2-render-settings-qa',stored]]});assert.equal(other.game.performance().skaterTriangles,2064);await set('original');assert.equal(g.performance().skaterTriangles,561);assert.equal(app.errors.length+other.errors.length,0);});

test('straight and fakie landings on authored Marseille bowl faces preserve tangent direction in both control modes',async()=>{const {skaterOrientation}=await import('../dist/skater-orientation.js');for(const controls of ['traditional','720']){const app=await boot('hawk',controls,'original',{map:'marseille'}),g=app.game,p=g.physics,selected=[],bins=new Set();const pool=g.world.faces.filter(f=>f.supportNormal&&f.curveParent!==undefined&&f.a.y>-.5&&f.a.y<8&&f.supportNormal.y>.25&&f.supportNormal.y<.9).sort((a,b)=>b.triangle.getArea()-a.triangle.getArea());for(const f of pool){const key=Math.round(Math.atan2(f.supportNormal.x,f.supportNormal.z)*4);if(!bins.has(key)){bins.add(key);selected.push(f);}if(selected.length===6)break;}assert.equal(selected.length,6);app.elements.get('start-button').onclick();for(const f of selected)for(const fakie of [false,true])for(const degrees of [-25,0,25]){g.respawn();const n=f.supportNormal.clone(),point=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3),down=new THREE.Vector3(0,-1,0).projectOnPlane(n).normalize(),side=new THREE.Vector3().crossVectors(n,down),travel=down.addScaledVector(side,.35).normalize(),heading=Math.atan2(travel.x,travel.z)+(fakie?Math.PI:0)+degrees*Math.PI/180;p.position.copy(point).addScaledVector(n,.08);p.normal.copy(n);p.groundFace=null;p.grounded=false;p.guideEligible=false;p.heading=heading;p.airFrame.seed(skaterOrientation(n,heading,null,false,true));p.airFrame.begin();p.velocity.copy(travel).multiplyScalar(12);p.velocity.y-=6;const incoming=p.velocity.clone().setY(0);const input={absolute:controls==='720'};for(let i=0;i<60&&!p.grounded;i++)g.step(input,1/120);assert(p.grounded&&!p.skid&&!g.state().bailing,JSON.stringify({controls,fakie,point:point.toArray()}));assert(Math.abs(p.velocity.dot(p.normal))<1e-7);assert(incoming.angleTo(p.velocity.clone().setY(0))<1e-7,'slightly crooked touchdown retains flight line');const before=p.velocity.clone().normalize();g.step(input,1/120);const angle=before.angleTo(p.velocity)*180/Math.PI;assert(angle<8,JSON.stringify({controls,fakie,angle,point:point.toArray()}));assert(!g.state().bailing);for(let i=0;i<10;i++){g.step(input,1/120);assert(p.velocity.dot(before)>0,'landing must not reverse incoming travel');}}assert.equal(app.errors.length,0);}});


test('720 continuous aim steers immediately after Marseille air landings without releasing the stick',async()=>{
 const {skaterOrientation}=await import('../dist/skater-orientation.js'),app=await boot('hawk','720','original',{map:'marseille'}),g=app.game,p=g.physics;
 app.elements.get('start-button').onclick();
 const faces=g.world.faces.filter(f=>f.supportNormal&&f.curveParent!==undefined&&f.a.y>-.5&&f.a.y<8&&f.supportNormal.y>.3&&f.supportNormal.y<.8).sort((a,b)=>b.triangle.getArea()-a.triangle.getArea()).slice(0,2);
 for(const f of faces)for(const fakie of [false,true])for(const offset of [-.4,.4]){
  g.respawn();const n=f.supportNormal.clone(),point=f.triangle.getMidpoint(new THREE.Vector3()),travel=new THREE.Vector3(0,-1,0).projectOnPlane(n).normalize(),local=travel.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(n,new THREE.Vector3(0,1,0))),aim=Math.atan2(local.x,local.z)+offset;
  p.position.copy(point).addScaledVector(n,.08);p.normal.copy(n);p.groundFace=null;p.grounded=false;p.guideEligible=false;p.heading=Math.atan2(local.x,local.z)+(fakie?Math.PI:0);p.airFrame.seed(skaterOrientation(n,p.heading,null,true,true));p.airFrame.begin();p.velocity.copy(travel).multiplyScalar(12);p.velocity.y-=6;const input={absolute:true,aimHeading:aim};
  for(let i=0;i<60&&!p.grounded;i++)g.step(input,1/120);assert(p.grounded&&!p.skid&&!g.state().bailing);
  const heading=p.heading,sign=Math.sign(p.speed),target=aim+(sign<0?Math.PI:0),error=h=>Math.abs(Math.atan2(Math.sin(target-h),Math.cos(target-h)));
  g.step(input,1/120);assert(error(p.heading)<error(heading),'first grounded frame accepts continuous aim');
  for(let i=0;i<12;i++)g.step(input,1/120);assert(error(p.heading)<.06);assert(!g.state().bailing&&!p.skid);assert.equal(p.landingAim,aim);
 }
 assert.equal(app.errors.length,0);
});


test('tic-tac weaving adds speed without kicking in both game control modes',async()=>{for(const mode of ['traditional','720']){const app=await boot('hawk',mode,'original'),g=app.game,p=g.physics;app.elements.get('start-button').onclick();p.respawn(new THREE.Vector3(29.3458333333,3.3975,6.6916666667),0);p.speed=4;p.velocity.set(0,0,4);let peak=4;for(let i=0;i<144;i++){const side=Math.floor(i/36)%2?1:-1;g.step(mode==='720'?{absolute:true,aimHeading:side*.25}:{turn:side*.8,steerAxis:side*102,steerLeft:false,steerRight:false},1/120);peak=Math.max(peak,Math.abs(p.speed));assert(!g.state().bailing);}assert(peak>8,'weave accelerates '+mode);assert.equal(app.errors.length,0);}});


test('actual game grind catch keeps the25percent entry reduction and stronger drag while held',async()=>{const app=await boot('hawk','720','original',{map:'marseille'}),g=app.game,p=g.physics;app.elements.get('start-button').onclick();const rail={a:new THREE.Vector3(20,5,-50),b:new THREE.Vector3(20,5,50),chain:'entry-loss-qa'};p.rails=[rail];p.position.set(20,5.12,0);p.normal.set(0,1,0);p.heading=0;p.grounded=false;p.velocity.set(0,0,16);p.tryGrind({absolute:true});assert(p.grind);assert.equal(p.grind.speed,12);assert.equal(p.velocity.length(),12);g.step({absolute:true,grind:true},1/120);const first=app.audio().loopCalls.findLast(c=>c[0].startsWith('rail-'));assert(first&&first[1]>0);g.step({absolute:true,grind:true},119/120);const slower=app.audio().loopCalls.findLast(c=>c[0].startsWith('rail-'));assert(slower[1]<first[1]);assert(p.grind&&!g.state().bailing);assert(p.grind.speed<=9.0001&&p.grind.speed>=7.64,'held grind applies drag without restoring or repeating the entry cut');g.step({absolute:true,grind:true},4);assert(p.grind&&p.grind.speed===0);assert.equal(app.audio().loopCalls.findLast(c=>c[0].startsWith('rail-'))[1],0,'stationary grind is silent');assert.equal(app.errors.length,0);});

test('Marseille startup weather choices apply through the real lighting and wet-grip path',async()=>{
 const app=await boot('hawk',undefined,'original',{map:'marseille'});
 assert(!app.elements.get('environment-selectors').hidden);
 app.elements.get('weather-select').value='rain';app.elements.get('daytime-select').value='night';app.elements.get('weather-select').onchange();
 app.elements.get('start-button').onclick();app.game.step({},0);
 assert(app.game.physics.surfaceWetness>.6);assert.match(app.elements.get('weather-hud').textContent,/Rain/);assert.match(app.elements.get('weather-detail').textContent,/Manual/);
 app.elements.get('weather-select').value='clear';app.elements.get('daytime-select').value='day';app.elements.get('weather-select').onchange();app.game.step({},0);assert.equal(app.game.physics.surfaceWetness,0);assert.match(app.elements.get('weather-hud').textContent,/Clear/);assert.equal(app.errors.length,0);
});
