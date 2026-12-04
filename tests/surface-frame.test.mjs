import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailOrientToNormal,retailSurfaceContact} from '../dist/surface-frame.js';
import {WallrideSteering} from '../dist/fall-line.js';import {nativeMatrixQuaternion} from '../dist/native-air-frame.js';
import {Vector3} from '../dist/vendor/three.module.js';import {World,SkaterPhysics} from '../dist/physics.js';
import {skaterSupportUp,skaterPhysicsOrientation} from '../dist/skater-orientation.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
import {joinedWalls} from './helpers/joined-walls.mjs';
const e=JSON.parse(fs.readFileSync(new URL('retail-surface-orient-evidence.json',import.meta.url)));
test('1347 executed retail orientation captures preserve quarter shifts, normalization, FRU stores and24/25 gates',()=>{
 assert.equal(e.retailExeSha256,JSON.parse(fs.readFileSync(new URL('../dist/assets/character-stats.json',import.meta.url))).retailExeSha256);assert.equal(e.cases.length,1347);for(const c of e.cases)assert.deepEqual(retailOrientToNormal(c.input),c.after,JSON.stringify(c.input));
});
test('32 thirty-update retail orientation traces retain exact committed frames and the final normal snap',()=>{
 assert.equal(e.traces.length,32);for(const t of e.traces){let state={matrix:t.matrix,oldNormal:t.oldNormal};for(let i=0;i<t.rows.length;i++){const result=retailOrientToNormal({...state,normal:t.normal,sameNormal:i});assert.deepEqual(result,t.rows[i]);state=result;}}
});
test('576 executed wallride contact updates preserve normal comparison, counter reset/increment and orientation order',()=>{
 assert.equal(e.contacts.length,576);for(const c of e.contacts)assert.deepEqual(retailSurfaceContact(c.input),c.after,JSON.stringify(c.input));
});
function seeded(t){const s=new WallrideSteering(),q=nativeMatrixQuaternion(t.matrix),up=new Vector3(0,1,0).applyQuaternion(q),front=new Vector3(0,0,1).applyQuaternion(q);s.begin(front,up,new Vector3(0,0,1));s.matrix=t.matrix.slice();s.oldNormal=t.oldNormal.slice();s.contactNormal=[t.matrix[1],t.matrix[4],t.matrix[7]];s.polyNormal=s.contactNormal.slice();s.sameNormal=-1;return s;}
test('30/60/120Hz orientation previews commit all32 captured native traces exactly without normalizing the integer state',()=>{
 for(const hz of [30,60,120])for(const t of e.traces){const s=seeded(t),n=new Vector3(t.normal[0],-t.normal[1],t.normal[2]).normalize(),v=new Vector3(0,0,1);
  for(let tick=0;tick<30;tick++){for(let sub=0;sub<hz/30;sub++){s.step(1/hz,v,n,60,tick*2,{flip:true});s.support(n);assert(s.orientation().toArray().every(Number.isFinite));}assert.deepEqual(s.matrix,t.rows[tick].matrix);assert.deepEqual(s.oldNormal,t.rows[tick].oldNormal);assert.equal(s.sameNormal,t.rows[tick].sameNormal);assert.equal(s.clock,0);}
 }
});
test('front and support contacts in one native tick compose two original orientation updates',()=>{
 const t=e.traces[0],s=seeded(t),v=new Vector3(0,0,1),a=new Vector3(1,0,0),b=new Vector3(.5,0,Math.sqrt(3)/2),raw=x=>[Math.round(x.x*4096),Math.round(-x.y*4096),Math.round(x.z*4096)];
 let expected=retailSurfaceContact({matrix:s.matrix,oldNormal:s.oldNormal,previousNormal:s.contactNormal,normal:raw(a),sameNormal:s.sameNormal});expected=retailSurfaceContact({...expected,previousNormal:expected.normal,normal:raw(b)});
 s.step(1/30,v,a,60,2,{flip:true});s.contact(a);s.support(b);assert.deepEqual(s.matrix,expected.matrix);assert.deepEqual(s.oldNormal,expected.oldNormal);assert.equal(s.sameNormal,expected.sameNormal);
});
test('partial orientation targets and pending contact commits restore without aliasing cached arrays',()=>{
 const t=e.traces[1],s=seeded(t),n=new Vector3(1,0,0),v=new Vector3(0,0,1);s.step(1/120,v,n,60,1,{flip:true});s.support(n);const saved=s.snapshot(),copy=new WallrideSteering();copy.restore(saved);copy.target.matrix[0]++;assert.notEqual(copy.target.matrix[0],s.target.matrix[0]);copy.restore(saved);
 for(let i=0;i<20;i++){const w=v.clone();s.step(1/120,v,n,60,i+2,{flip:true});copy.step(1/120,w,n,60,i+2,{flip:true});s.support(n);copy.support(n);assert.deepEqual(copy.snapshot(),s.snapshot());assert(w.distanceTo(v)<1e-10);}
 const ready=seeded(t);ready.step(1/30,new Vector3(0,0,1),n,60,2,{flip:true});const restored=new WallrideSteering();restored.restore(ready.snapshot());ready.support(n);restored.support(n);assert.deepEqual(restored.snapshot(),ready.snapshot());
});
test('joined wall contact keeps its physical normal while the body, support rays and rail facing use the native blend',()=>{
 for(const degrees of [15,30,60])for(const hz of [30,60,120])for(const side of [-1,1])for(const sign of [-1,1])for(const absolute of [false,true]){
  const setup=joinedWalls(degrees,sign),target=setup.normal.clone().multiplyScalar(side),p=new SkaterPhysics(new World(setup.faces));p.velocity.set(0,0,10*sign);p.beginWallRide({point:new Vector3(0,10,-.8*sign),normal:new Vector3(side,0,0),face:p.world.faces[0]});let maximum=0,sawBlend=false;
  for(let i=0;i<Math.round(hz*.7);i++){const up=p.wallrideSteering.up.clone();p.step(1/hz,{absolute});assert(p.wallride);maximum=Math.max(maximum,up.angleTo(p.wallrideSteering.up));assert.equal(skaterSupportUp(p,new Vector3(0,1,0)),p.wallrideSteering.up);assert(new Vector3(0,1,0).applyQuaternion(skaterPhysicsOrientation(p)).distanceTo(p.wallrideSteering.up)<1e-7);
   if(p.normal.dot(target)>.999){sawBlend||=p.normal.dot(p.wallrideSteering.up)<.995;assert(p.position.dot(target)> -1e-6);}
  }
  assert(sawBlend);assert(p.normal.dot(target)>.999);assert(p.wallrideSteering.up.dot(target)>.99);assert(maximum<degrees*Math.PI/180*.75,'no instantaneous normal snap');
 }
});
test('a square inner join retains support while a square outer join without a next-face hit releases cleanly',()=>{
 for(const hz of [30,60,120])for(const side of [-1,1])for(const sign of [-1,1]){
  const setup=joinedWalls(90,sign),p=new SkaterPhysics(new World(setup.faces));p.velocity.set(0,0,10*sign);p.beginWallRide({point:new Vector3(0,10,-.8*sign),normal:new Vector3(side,0,0),face:p.world.faces[0]});
  for(let i=0;i<Math.round(hz*.7)&&p.wallride;i++)p.step(1/hz,{});assert.equal(!!p.wallride,side<0);assert(p.position.toArray().every(Number.isFinite));assert(p.velocity.toArray().every(Number.isFinite));
 }
});
test('a real joined-wall partial blend replays and remains separate from the collider normal',()=>{
 const setup=joinedWalls(60),p=new SkaterPhysics(new World(setup.faces));p.velocity.set(0,0,10);p.beginWallRide({point:new Vector3(0,10,-.8),normal:new Vector3(1,0,0),face:p.world.faces[0]});let saw=false;
 for(let i=0;i<60;i++){p.step(1/120,{});if(p.normal.dot(setup.normal)>.999&&p.normal.dot(p.wallrideSteering.up)<.99){saw=true;p.events.length=0;const before=skatingSnapshot(p);p.step(1/120,{});assert(verifySkatingFrame(new SkaterPhysics(new World(setup.faces)),{before,input:{},dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);break;}}
 assert(saw);
});
