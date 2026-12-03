import test from 'node:test';import assert from 'node:assert/strict';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3,Quaternion} from '../dist/vendor/three.module.js';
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

import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
import {roundRampGeometry} from '../dist/curved-ramps.js';
import fs from 'node:fs';import {ControlProfile} from '../dist/control-profiles.js';import {OllieInput} from '../dist/ollie-input.js';

test('the rendered rounded Marseille mesh retains continuous roll-in and roll-out at every input cadence',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(roundRampGeometry(data).collision);
 for(const absolute of [false,true])for(const hz of [30,60,120])for(const action of ['in','out'])for(const speed of action==='in'?[10,30]:[30]){
  const p=new SkaterPhysics(world),heading=action==='in'?Math.PI:0;p.respawn(action==='in'?new Vector3(13.7625,3.3975,79.225):new Vector3(-49.12,1,50),heading);p.speed=speed;p.velocity.set(0,0,action==='in'?-speed:speed);p.jumpLock=0;let complete=false;
  // The browser samples input at display cadence but advances contact at120Hz.
  for(let packet=0;packet<Math.ceil(hz*(action==='in'?.45:2))&&!complete;packet++){
   const input={absolute,aimHeading:absolute?heading:undefined,roll:true,push:!absolute};
   for(let step=0;step<120/hz;step++){const before=p.position.clone(),v=p.velocity.length();p.step(1/120,input);assert(p.grounded,[absolute,hz,action,speed].join('/'));assert(!p.vertGuide);assert(p.position.distanceTo(before)<v/120+.08,'no contact snap');if(action==='out'&&p.position.z>62.06&&p.normal.y>.95){complete=true;break;}}
  }
  assert(action==='in'?p.position.y<3:complete,'finish '+action+' '+absolute+' '+hz);
 }
});
test('a fast grounded step catches the steep Marseille bank at body height instead of passing underneath it',()=>{
 const w=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision),p=new SkaterPhysics(w),position=new Vector3(-49.10725827271913,.7839778985189474,44.55768195440326),floor=w.ground(position.x,position.z,.8,.6);assert(floor);
 p.position.copy(position);p.normal.copy(floor.normal);p.groundFace=floor.face;p.grounded=true;p.heading=Math.PI;p.speed=29.28616851971896;p.velocity.set(.08145036368534855,-.01136516702586254,-29.28616851971896);
 p.step(1/30,{crouch:true});assert(p.grounded,'body sweep must catch the rising bank');assert(p.position.y>position.y);assert(p.normal.y<.9);for(let i=0;i<4;i++)p.step(1/120,{crouch:true});assert(p.position.y>1,'the caught transition carries motion uphill');
});
test('a charged Marseille air keeps its guide and returns despite held forward or720 pointing',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const mode of ['traditional','720'])for(const hz of [30,60,120]){
  const p=new SkaterPhysics(new World(data.collision)),profile=new ControlProfile(mode),ollie=new OllieInput();p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;
  let charging=false,released=false,guided=false,landed=false,ollied=false,peak=0;
  for(let tick=0;tick<hz*8;tick++){
   if(p.grounded&&p.position.y<1.3)charging=true;
   if(charging&&!released&&p.grounded&&p.normal.y<.65&&p.velocity.y>0&&p.position.y>2)released=true;
   const raw=profile.read({pad:{axes:[0,mode==='720'?1:-1],buttons:Array.from({length:16},(_,i)=>({pressed:i===0&&charging&&!released}))},heading:p.heading,grounded:p.grounded});
   p.step(1/hz,ollie.update(raw,1/hz,p.grounded||p.takeoffGrace>0));
   ollied||=p.events.includes('ollie');guided||=!!p.vertGuide;peak=Math.max(peak,p.position.y);
   if(guided&&p.grounded){landed=true;break;}
  }
  assert(released&&ollied,'charged release must occur '+mode+' '+hz);assert(guided,'jump must not be diverted into a transfer '+mode+' '+hz);assert(landed,'return onto solid support '+mode+' '+hz);assert(peak>5,'usable air height '+mode+' '+hz);assert(!p.events.includes('bail'));
 }
});


test('Marseille held roll-ins follow the edge without a downward snap and build downhill speed',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const absolute of [false,true])for(const hz of [30,60,120])for(const speed of (hz===120?[10,30]:[10]))for(const action of ['held','crouch','released','ollie']){
  const p=new SkaterPhysics(new World(data.collision));p.respawn(new Vector3(13.7625,3.3975,79.225),Math.PI);p.speed=speed;p.velocity.set(0,0,-speed);p.jumpLock=0;
  let airborne=false,steep=false,maxSpeed=speed;
  for(let tick=0;tick<Math.ceil(hz*.45);tick++){
   const before=p.position.clone(),v=p.velocity.length(),held=action!=='released';
   p.step(1/hz,{absolute,aimHeading:absolute&&held?Math.PI:undefined,roll:held,push:!absolute&&held,crouch:action==='crouch',jump:action==='ollie'&&tick===0});
   airborne||=!p.grounded;steep||=p.grounded&&p.normal.y<.5;maxSpeed=Math.max(maxSpeed,Math.abs(p.speed));
   if(action==='held')assert(p.position.distanceTo(before)<v/hz+.16,'no vertical teleport at '+hz+'Hz');
  }
  if(action==='held'){assert(!airborne,'stay on joined transition '+absolute+' '+hz+' '+speed);assert(steep);assert(p.position.y<3);assert(maxSpeed>speed+1,'gravity must increase rolling speed');}
  else assert(airborne,action+' must disable automatic roll-in');
 }
});

test('ollie commitment survives a brief ramp touch and replay without becoming a roll-out',()=>{
 const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.speed=20;p.jumpLock=0;p.jump();p.grounded=true;
 for(let i=0;i<12;i++)p.step(1/120,{push:true,roll:true});assert(p.ollieIntentTime>0);assert(!p.airTransfer);p.events.length=0;const before=skatingSnapshot(p),input={push:true,roll:true};p.step(1/120,input);const replay=verifySkatingFrame(new SkaterPhysics(new World(flat)),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()});assert(replay.matches,JSON.stringify(replay));
});


test('keeping jump held on the uphill approach retains a natural bowl air instead of rolling over the coping',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const mode of ['traditional','720']){
  const p=new SkaterPhysics(new World(data.collision)),profile=new ControlProfile(mode),ollie=new OllieInput();p.respawn(new Vector3(-49.12,1,50),Math.PI);p.speed=30;let guided=false,returned=false;
  for(let tick=0;tick<720;tick++){
   const raw=profile.read({pad:{axes:[0,mode==='720'?1:-1],buttons:Array.from({length:16},(_,i)=>({pressed:i===0}))},heading:p.heading,grounded:p.grounded});p.step(1/120,ollie.update(raw,1/120,p.grounded||p.takeoffGrace>0));guided||=!!p.vertGuide;assert(!p.airTransfer);if(guided&&p.grounded){returned=true;break;}
  }
  assert(guided&&returned,mode+' crouch must retain the bowl air');
 }
});


test('a grounded descent gains a substantial pump without kicking, while braking and uphill slowdown remain',()=>{
 const k=Math.tan(Math.PI/6),face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32}),slope=[face([-100,100*k,-100],[100,100*k,-100],[100,-100*k,100]),face([-100,100*k,-100],[100,-100*k,100],[-100,-100*k,100])];
 for(const absolute of [false,true])for(const hz of [30,60,120])for(const action of ['down','up','brake']){
  const p=new SkaterPhysics(new World(slope)),heading=action==='up'?Math.PI:0;p.respawn(new Vector3(),heading);p.speed=8;p.velocity.set(0,action==='up'?4:-4,action==='up'?-Math.sqrt(48):Math.sqrt(48));
  for(let i=0;i<Math.ceil(hz*.75);i++)p.step(1/hz,{absolute,aimHeading:absolute?heading:undefined,brake:action==='brake'});
  if(action==='down'){assert(p.grounded);assert(p.speed>17,'strong downhill pump without a kick at '+hz+'Hz');assert(p.position.y< -3);}
  else if(action==='up')assert(p.speed<8,'climbing still spends speed');else assert(Math.abs(p.speed)<1,'braking suppresses the extra pump');
 }
});


test('rolling support cannot bridge an unconnected drop to a ramp underneath',()=>{
 const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32}),w=new World([face([-10,5,-10],[10,5,-10],[10,5,0]),face([-10,5,-10],[10,5,0],[-10,5,0]),face([-10,4,.1],[10,4,.1],[10,0,1.5]),face([-10,4,.1],[10,0,1.5],[-10,0,1.5])]);
 const p=new SkaterPhysics(w);p.respawn(new Vector3(0,5.06,-.04),0);p.speed=10;p.step(1/120,{push:true,roll:true});assert(!p.grounded);
});


test('forward input cannot hold a stopped skater on steep Marseille faces or kick him uphill from rest',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const index of [3616,3847,4339,4448])for(const absolute of [false,true])for(const crouch of [false,true]){
  const w=new World(data.collision),p=new SkaterPhysics(w),f=w.faces[index],n=f.supportNormal.clone(),up=new Vector3(0,1,0).projectOnPlane(n).normalize();
  p.position.copy(f.triangle.getMidpoint(new Vector3())).addScaledVector(n,.06);p.normal.copy(n);p.groundFace=f;p.grounded=true;p.speed=0;p.velocity.set(0,0,0);const aim=up.clone();
  if(absolute)aim.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),n).invert());p.heading=Math.atan2(aim.x,aim.z);const start=p.position.y;let min=start;
  for(let tick=0;tick<120;tick++){p.step(1/120,{absolute,aimHeading:absolute?Math.atan2(aim.x,aim.z):undefined,push:true,roll:true,crouch});min=Math.min(min,p.position.y);if(tick===0){assert(p.velocity.y<0,'gravity wins immediately');assert.equal(p.kick.force,0,'a near-vertical surface cannot be kicked');}}
  assert(min<start-.8,'must descend from steep face '+index+' mode'+absolute+' crouch'+crouch);
 }
});
