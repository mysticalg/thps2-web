import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {TrickInput} from '../dist/trick-input.js';
import {SkaterPhysics,World} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
test('a tap before takeoff fires once in the air with the original directional choice',()=>{
 const t=new TrickInput();assert.equal(t.update({flip:true,turn:-1},1/120,false),null);
 for(let i=0;i<6;i++)assert.equal(t.update({},1/120,false),null);
 assert.equal(t.update({},1/120,true).turn,-1);assert.equal(t.update({flip:true},1/120,true).action,'flip');
 assert.equal(t.update({flip:true},1/120,true),null,'holding does not repeat tricks');
});
test('old grounded taps expire and reset cancels queued tricks',()=>{
 const t=new TrickInput();t.update({grab:true},1/120,false);assert.equal(t.update({},.2,true),null);
 t.update({flip:true},1/120,false);t.reset();assert.equal(t.update({},1/120,true),null);
});
test('Marseille ramp tap triggers one kickflip with enough air to finish and land',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),p=new SkaterPhysics(new World(data.collision)),t=new TrickInput();
 p.respawn(new Vector3(91.8375,4.418333333333333,6.683333333333334),-2.4137422013463454);p.speed=30;
 let tricks=0,trickTime=-1,landTime=-1;
 for(let i=0;i<360;i++){
  const input={push:true,flip:i>=14&&i<18};p.step(1/120,input);
  if(t.update(input,1/120,!p.grounded)){tricks++;trickTime=i/120;}
  if(tricks&&p.grounded){landTime=i/120;break;}
 }
 assert.equal(tricks,1);assert(landTime-trickTime>.6);assert(!p.events.includes('bail'));
});
