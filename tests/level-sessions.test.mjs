import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from '../dist/vendor/three.module.js';
import {SharedFreeSkate} from '../dist/multiplayer.js';import {PARKS,parkRoom} from '../dist/parks.js';import {validateSkateState} from '../dist/network-state.js';
function transport(){
 const channels=new Map();let seq=0;
 return {channels,getRelaySockets:()=>({}),joinRoom(_config,id){
  if(!channels.has(id))channels.set(id,new Map());const peers=channels.get(id),userId='player-'+(++seq),entry={};peers.set(userId,entry);
  return {makeUserState(_name,profile){entry.profile=profile;return {set:p=>{entry.profile=p;},getAll:()=>Object.fromEntries([...peers].map(([id,p])=>[id,p.profile])),onChange:fn=>{entry.changed=fn;}};},
   makeAction(){return {onMessage:fn=>{entry.message=fn;},async send(value,options){for(const [id,p] of peers)if(id!==userId&&(!options?.target||options.target===id))p.message?.(structuredClone(value),{userId});}};},
   onUserJoin:fn=>{entry.joined=fn;},onUserLeave:fn=>{entry.left=fn;},onError(){},async getSelf(){for(const [id,p] of peers)if(id!==userId){p.joined?.({userId});entry.joined?.({userId:id});}return {userId};},async leave(){peers.delete(userId);for(const p of peers.values())p.left?.({userId});}};
 }};
}
test('Free Skate and arcade peers share a level room while other maps stay isolated',async()=>{
 const previous=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};const hub=transport(),sessions=[];
 const clip={name:'ride',fps:30,frameCount:1,frames:[[]]},make=map=>new SharedFreeSkate({map,scene:new THREE.Scene(),avatar:new THREE.Group(),animations:{clips:[clip]},buildCharacter:async()=>({group:new THREE.Group(),meshes:[],rig:{meshes:[]}}),onStatus(){},onRoster(){},loadTransport:async()=>hub});
 try{
  for(const [map,mode] of [['hangar','free'],['hangar','session'],['school-ii','free'],['marseille','session']]){const s=make(map);sessions.push(s);s.update({mode,p:[1,2,3],r:[0,0,0],clip:'ride',phase:0,loop:true});await s.connect(map+' '+mode);s.send();}
  sessions.forEach(s=>s.send());assert.equal(sessions[0].peers.size,1);assert.equal(sessions[1].peers.size,1);assert.equal(sessions[2].peers.size,0);assert.equal(sessions[3].peers.size,0);
  assert.equal([...sessions[0].peers.values()][0].samples.at(-1).mode,'session');assert.equal([...sessions[1].peers.values()][0].samples.at(-1).mode,'free');
  assert.equal(hub.channels.size,3);assert.equal(parkRoom('marseille'),'marseille-free-skate-v1');assert.equal(new Set(PARKS.map(p=>parkRoom(p.id))).size,PARKS.length);
  const s=sessions[0];s.receive('wrong-level',{...s.latest,seq:99,map:'school-ii'});assert.equal(s.peers.size,1);
  s.update({...s.latest,mode:'session'});s.send();assert.equal([...sessions[1].peers.values()][0].samples.at(-1).mode,'session');assert.equal(sessions[1].peers.size,1,'changing run mode keeps the same level session');
  await s.leave();assert.equal(sessions[1].peers.size,0);
 }finally{await Promise.allSettled(sessions.map(s=>s.leave()));globalThis.document=previous;}
});
test('room state validates level, run mode and the larger authored park coordinates',()=>{
 const packet={v:1,seq:1,p:[1050,10,20],r:[0,0,0],clip:'ride',phase:0,map:'skate-heaven',mode:'session'},names=new Set(['ride']);assert.equal(validateSkateState(packet,names),null);assert(validateSkateState(packet,names,{positionLimit:1120}));
 for(const fields of [{map:'outside-game'},{mode:'unknown'},{p:[Infinity,0,0]},{p:[3000,0,0]}])assert.equal(validateSkateState({...packet,...fields},names,{positionLimit:1120}),null);
});
