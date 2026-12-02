import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';import {samplePose} from '../dist/skater-pose.js';import {skaterOrientation} from '../dist/skater-orientation.js';
const face=(a,b,c,surface=256)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface}),wall=[face([0,0,-20],[0,8,-20],[0,8,20]),face([0,0,-20],[0,8,20],[0,0,20])],ground=[face([-30,0,-30],[-30,0,30],[30,0,30],0),face([-30,0,-30],[30,0,30],[30,0,-30],0)];
function approach(faces=wall,mirrored=false){const p=new SkaterPhysics(new World([...faces,...ground]));p.position.set(-.6,1.5,0);p.velocity.set(4,6,10);p.heading=Math.atan2(4,10);p.grounded=false;p.airtime=.3;p.jumpLock=0;p.stanceMirrored=mirrored;return p;}
test('a glancing airborne grind input enters a wallride, follows the wall, animates and wallies out',()=>{
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const mirrored of [false,true]){const p=approach(wall,mirrored);for(let i=0;i<30&&!p.wallride;i++)p.step(1/120,{grind:true});assert(p.wallride);assert(p.events.includes('wallride-start'));assert(Math.abs(p.position.x+.375)<.01);const start=p.position.clone(),clip=clips.find(c=>c.name===p.wallride.clip);assert([35,36].includes(clip.index));assert(samplePose(clip,2,true).flat().every(Number.isFinite));assert(skaterOrientation(p.normal,p.heading).toArray().every(Number.isFinite));
  for(let i=0;i<30;i++)p.step(1/120,{grind:true});assert(p.wallride);assert(p.position.z>start.z+2);assert(Math.abs(p.position.x+.375)<.01);p.jumpLock=0;p.step(1/120,{grind:true,jump:true});assert(!p.wallride);assert(p.events.includes('wallride-end'));assert(p.events.includes('ollie'));assert(p.velocity.x<0&&p.velocity.y>0,'wallie must move away from the wall and upward');}
});
test('head-on approaches, unrideable tags and no grind press cannot enter a wallride',()=>{
 for(const kind of ['head-on','forbidden','no-input']){const p=approach(kind==='forbidden'?wall.map(f=>({...f,surface:256|128})):wall);if(kind==='head-on')p.velocity.set(12,5,0);for(let i=0;i<30;i++){p.step(1/120,{grind:kind!=='no-input'});assert(!p.wallride,kind);}}
});
test('wallride state replays and drops cleanly onto the floor',()=>{
 const p=approach();while(!p.wallride)p.step(1/120,{grind:true});p.events.length=0;const before=skatingSnapshot(p);p.step(1/120,{grind:true});assert(verifySkatingFrame(new SkaterPhysics(new World([...wall,...ground])),{before,input:{grind:true},dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);
 for(let i=0;i<300&&!p.grounded;i++)p.step(1/120,{});assert(p.grounded);assert(!p.wallride);assert(p.position.y>=.059);
});
