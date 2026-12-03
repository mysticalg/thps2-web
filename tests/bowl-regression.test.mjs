import test from 'node:test';import assert from 'node:assert/strict';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const flat=[{a:[-8000,0,-8000],b:[8000,0,8000],c:[8000,0,-8000],surface:32},{a:[-8000,0,-8000],b:[-8000,0,8000],c:[8000,0,8000],surface:32}];
test('crouching for an air suppresses automatic ride-out intent in both profiles',()=>{
 for(const absolute of [false,true]){const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.speed=20;
  for(let tick=0;tick<20;tick++)p.step(1/120,{absolute,aimHeading:absolute?0:undefined,push:!absolute,roll:true,crouch:true});
  assert(!p.airTransfer,'preparing an ollie must not request a ride-out in mode'+absolute);
 }
});
test('an explicit ollie clears already-latched ride-out intent before guide entry',()=>{
 for(const absolute of [false,true]){const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.speed=20;
  for(let tick=0;tick<20;tick++)p.step(1/120,{absolute,aimHeading:absolute?0:undefined,push:!absolute,roll:true});
  assert(p.airTransfer);p.step(1/120,{absolute,aimHeading:absolute?0:undefined,push:!absolute,roll:true,jump:true});assert(!p.airTransfer,'ollie wins over held-direction ride-out');assert(!p.grounded);
 }
});

import fs from 'node:fs';import {ControlProfile} from '../dist/control-profiles.js';import {OllieInput} from '../dist/ollie-input.js';
test('a charged Marseille air keeps its guide and returns despite held forward or720 pointing',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const mode of ['traditional','720'])for(const hz of [30,60,120]){
  const p=new SkaterPhysics(new World(data.collision)),profile=new ControlProfile(mode),ollie=new OllieInput();p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;
  let released=false,guided=false,landed=false,ollied=false,peak=0;
  for(let tick=0;tick<hz*8;tick++){
   if(!released&&p.grounded&&p.normal.y<.65&&p.velocity.y>0&&p.position.y>2)released=true;
   const raw=profile.read({pad:{axes:[0,mode==='720'?1:-1],buttons:Array.from({length:16},(_,i)=>({pressed:i===0&&!released}))},heading:p.heading,grounded:p.grounded});
   p.step(1/hz,ollie.update(raw,1/hz,p.grounded||p.takeoffGrace>0));
   ollied||=p.events.includes('ollie');guided||=!!p.vertGuide;peak=Math.max(peak,p.position.y);
   if(guided&&p.grounded){landed=true;break;}
  }
  assert(released&&ollied,'charged release must occur '+mode+' '+hz);assert(guided,'jump must not be diverted into a transfer '+mode+' '+hz);assert(landed,'return onto solid support '+mode+' '+hz);assert(peak>5,'usable air height '+mode+' '+hz);assert(!p.events.includes('bail'));
 }
});
