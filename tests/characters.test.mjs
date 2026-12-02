import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {CharacterLibrary,CHARACTER_IDS,characterId} from '../dist/characters.js';
import {skinSkater,samplePose} from '../dist/skater-pose.js';import {BufferGeometry,Float32BufferAttribute} from '../dist/vendor/three.module.js';
import {validateSkateState} from '../dist/network-state.js';
const read=path=>JSON.parse(fs.readFileSync(new URL('../dist/'+path,import.meta.url))),roster=read('assets/characters.json'),clips=read('assets/animations.json').clips;
test('every selectable original skater has its own complete model, textures and matching animation rig',()=>{
 assert.equal(roster.length,12);assert.deepEqual(new Set(roster.map(c=>c.id)),CHARACTER_IDS);assert.equal(new Set(roster.map(c=>c.source)).size,12);
 for(const c of roster){
  const model=read(c.model),rig=read(c.rig);assert.equal(model.source,rig.source);assert.equal(model.meshes.length,rig.meshes.length);
  const meshes=model.meshes.map((m,i)=>{const r=rig.meshes[i];assert.equal(m.model,r.model);assert.equal(m.texture,r.texture);assert.equal(m.positions.length,r.localPositions.length);assert.equal(m.positions.length/3,r.joints.length);assert(r.joints.every(j=>Number.isInteger(j)&&j>=0&&j<19));if(m.texture)assert(fs.existsSync(new URL('../dist/'+m.texture,import.meta.url)));return {geometry:new BufferGeometry().setAttribute('position',new Float32BufferAttribute(m.positions,3))};});
  for(const name of ['ride','push','stance-switch','kickflip','bail']){
   skinSkater(meshes,rig,samplePose(clips.find(c=>c.name===name),.3,false));
   for(const m of meshes){const a=m.geometry.attributes.position.array;assert([...a].every(Number.isFinite));assert(Math.max(...a.map(Math.abs))<5,'skinning must stay in skater scale');}
  }
 }
});
test('character loading caches requests, rejects failures, and allows retry',async()=>{
 let calls=0,fail=false;const library=new CharacterLibrary(roster,async path=>{calls++;if(fail)throw Error('offline');return read(path);});
 const a=library.get('mullen'),b=library.get('mullen');assert.equal(a,b);assert.equal((await a).id,'mullen');assert.equal(calls,2);
 assert.equal(characterId('../../bad'),'hawk');assert.equal((await library.get('invalid')).id,'hawk');
 fail=true;await assert.rejects(library.get('muska'));fail=false;assert.equal((await library.get('muska')).id,'muska');
});
test('multiplayer character and mirror state accept only known bounded values and keep old clients compatible',()=>{
 const names=new Set(clips.map(c=>c.name)),packet={v:1,seq:1,p:[0,0,0],r:[0,0,0],clip:'ride',phase:0};
 for(const c of roster){const s=validateSkateState({...packet,character:c.id,mirrored:true},names);assert.equal(s.character,c.id);assert.equal(s.mirrored,true);}
 for(const fields of [{character:'../../test'},{character:null},{mirrored:1},{mirrored:'true'}])assert.equal(validateSkateState({...packet,...fields},names),null);
 assert.equal(validateSkateState(packet,names).character,undefined);
});
