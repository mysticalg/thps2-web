import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailFallLine,retailWallrideFallTurn,retailWallrideGravity,WallrideSteering} from '../dist/fall-line.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3,Quaternion} from '../dist/vendor/three.module.js';
import {skaterPhysicsOrientation} from '../dist/skater-orientation.js';
import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
const e=JSON.parse(fs.readFileSync(new URL('retail-fall-line-evidence.json',import.meta.url)));
test('990 executed retail fall-line captures preserve speed/stat scaling, slope, signed thresholds and hysteresis',()=>{
 assert.equal(e.retailExeSha256,JSON.parse(fs.readFileSync(new URL('../dist/assets/character-stats.json',import.meta.url))).retailExeSha256);assert.equal(e.cases.length,990);
 for(const c of e.cases)assert.deepEqual(retailFallLine({...c.input,speedStat:c.context.speedStat}),c.after,JSON.stringify(c));
});
test('56 retail wallride caller captures retain flip/tap gates, exact time scaling and visible velocity transport',()=>{
 assert.equal(e.owner.length,56);for(const c of e.owner)assert.deepEqual(retailWallrideFallTurn({...c.input,adjustment:9876}),c.after,JSON.stringify(c));
 // Holding the flip button is not the native body's pending somersault counter.
 assert.notEqual(retailWallrideFallTurn({flip:0}).angle,0);assert.equal(retailWallrideFallTurn({flip:1}).angle,0);
});
test('native hysteresis prevents reversing a correction until the facing threshold or frame gap resets it',()=>{
 const a=retailFallLine({front:[0,0,-4096]});assert(a.adjustment>0);
 const locked=retailFallLine({...a,front:[0,0,4096],frame:110});assert.equal(locked.adjustment,0);assert.equal(locked.lastDirection,a.lastDirection);
 const reset=retailFallLine({...locked,front:[0,-4096,0],frame:111});assert.equal(reset.lastDirection,0);
 assert(retailFallLine({...reset,front:[0,0,4096],frame:112}).adjustment<0);
 assert(retailFallLine({...a,front:[0,0,4096],frame:111}).adjustment<0);
});
test('ten executed retail gravity projections preserve signed rounding on vertical, sloped and horizontal support',()=>{
 assert.equal(e.gravity.length,10);for(const c of e.gravity)assert.deepEqual(retailWallrideGravity(c.normal),c.after);
});
test('a square wall corner and zero-motion entry retain a finite orthogonal facing frame',()=>{
 const s=new WallrideSteering(),v=new Vector3(0,0,10),n=new Vector3(0,0,1);s.begin(new Vector3(0,0,-1),new Vector3(1,0,0),v);s.step(1/30,v,n,60,2,{flip:true});s.support(n);assert(Math.abs(s.front.length()-1)<1e-10);assert(Math.abs(s.front.dot(s.up))<1e-10);assert(s.up.dot(n)>0&&s.up.dot(n)<1);const q=s.orientation();assert(q.toArray().every(Number.isFinite));assert(Math.abs(q.length()-1)<1e-10);
 s.begin(new Vector3(),new Vector3(0,1,0),new Vector3());assert(Math.abs(s.front.length()-1)<1e-10);assert.equal(s.front.y,0);
});
test('wallride steering previews the same source decisions at30/60/120Hz and restores partial ticks',()=>{
 const results=[];
 for(const hz of [30,60,120]){
  const s=new WallrideSteering(),normal=new Vector3(1,0,0),velocity=new Vector3(0,0,10);s.begin(new Vector3(0,0,-1),normal,velocity);s.support(normal);
  for(let i=0;i<hz*1.5;i++)s.step(1/hz,velocity,normal,60,Math.floor((i+1)*60/hz+1e-8));
  assert(velocity.y< -5);assert(Math.abs(velocity.length()-10)<1e-8);results.push({front:s.front.clone(),velocity:velocity.clone(),turn:s.turn,clock:s.clock});
  const copy=new WallrideSteering();copy.restore(s.snapshot());for(let i=0;i<9;i++){const v=velocity.clone();copy.step(1/120,v,normal,60,200+i);s.step(1/120,velocity,normal,60,200+i);assert.deepEqual(copy.snapshot(),s.snapshot());assert(v.distanceTo(velocity)<1e-12);}
 }
 for(const r of results.slice(1)){assert(r.front.distanceTo(results[0].front)<1e-8);assert(r.velocity.distanceTo(results[0].velocity)<1e-8);assert.equal(r.turn,results[0].turn);assert.equal(r.clock,0);}
});
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:256});
const walls=[face([0,-40,-100],[0,40,-100],[0,40,100]),face([0,-40,-100],[0,40,100],[0,-40,100])];
function ride(side,sign){const p=new SkaterPhysics(new World(walls));p.velocity.set(0,3,sign*12);p.beginWallRide({point:new Vector3(0,15,0),normal:new Vector3(side,0,0),face:p.world.faces[0]});return p;}
test('both wall sides and control profiles curve downward, retain support and share the tilted body frame',()=>{
 for(const absolute of [false,true])for(const side of [-1,1])for(const sign of [-1,1])for(const hz of [30,60,120]){
  const p=ride(side,sign);for(let i=0;i<hz*.7;i++)p.step(1/hz,{absolute,grind:true,flip:true});
  assert(p.wallride);assert(p.velocity.y< -10);assert(sign*p.velocity.z>0);assert(Math.abs(p.position.x-side*.375)<1e-7);assert(Math.abs(p.velocity.x)<.01);
  const q=skaterPhysicsOrientation(p),front=new Vector3(0,0,1).applyQuaternion(q);assert(front.dot(p.wallrideSteering.front)>.999999);assert(new Vector3(0,1,0).applyQuaternion(q).distanceTo(p.normal)<1e-7);assert(front.y>0,'the body follows its downhill pitch instead of remaining horizontal');assert(q.angleTo(p.airFrame.quaternion)<1e-7);
 }
});
test('actual wallride replays a partial steering tick and respawn clears cached steering',()=>{
 const p=ride(1,1);for(let i=0;i<19;i++)p.step(1/120,{grind:true});p.events.length=0;const before=skatingSnapshot(p);p.step(1/120,{grind:true});assert(verifySkatingFrame(new SkaterPhysics(new World(walls)),{before,dt:1/120,input:{grind:true},after:skatingSnapshot(p),events:p.events.slice()}).matches);
 p.respawn(new Vector3(-10,10,0));assert.equal(p.wallrideSteering.clock,0);assert.equal(p.wallrideSteering.lastDirection,0);assert.deepEqual(p.wallrideSteering.fallLine,[0,0,0]);
});
test('a mostly vertical wallride catch uses its retained facing for the native low-speed rail direction fallback',()=>{
 for(const facing of [-1,1]){
  const rail={a:new Vector3(0,4,-15),b:new Vector3(0,4,15),chain:17,type:2},p=new SkaterPhysics(new World(walls),[rail]);p.velocity.set(0,-10,.001);p.beginWallRide({point:new Vector3(0,3.8,0),normal:new Vector3(1,0,0),face:p.world.faces[0]});p.wallrideSteering.front.set(0,0,facing);
  p.tryGrind({from:p.position.clone().addScaledVector(p.velocity,-1/120)});assert(p.grind);assert.equal(p.grind.sign,-facing);assert(Math.abs(p.grind.entry.front[2]+facing)<1e-10);assert.equal(p.grind.rail.chain,17);
 }
});
