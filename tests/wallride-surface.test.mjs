import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {retailWallrideTransport,retailWallrideSupportProbe,retailWallrideFrontProbe,wallrideSupportDecision,wallrideSurfaceKind,wallrideSolidFace} from '../dist/wallride-surface.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const e=JSON.parse(fs.readFileSync(new URL('retail-wallride-surface-evidence.json',import.meta.url)));
test('144 retail vector transports preserve original projection, magnitude quantization, aliasing and zero guard',()=>{
 assert.equal(e.retailExeSha256,JSON.parse(fs.readFileSync(new URL('../dist/assets/character-stats.json',import.meta.url))).retailExeSha256);assert.equal(e.transport.length,144);for(const c of e.transport)assert.deepEqual(retailWallrideTransport(c.velocity,c.normal),c.after,JSON.stringify(c));
});
const face=(a,b,c,surface=256)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface}),wall=[face([0,-10,-20],[0,10,-20],[0,10,20]),face([0,-10,-20],[0,10,20],[0,-10,20])];
function ride(faces,point=new Vector3(0,3,0),velocity=new Vector3(0,0,10)){
 const p=new SkaterPhysics(new World(faces));p.velocity.copy(velocity);p.beginWallRide({point,normal:new Vector3(1,0,0),face:p.world.faces[0]});return p;
}
test('crossing a sixty-degree wall seam keeps contact and magnitude instead of dropping or losing half the speed',()=>{
 const normal=new Vector3(.5,0,Math.sqrt(3)/2),u=new Vector3(-normal.z,0,normal.x),a=u.clone().multiplyScalar(-20),b=u.clone().multiplyScalar(20),vertices=[a.clone().setY(-10),a.clone().setY(10),b.clone().setY(10),b.clone().setY(-10)],faces=[face(...[0,1,2].map(i=>vertices[i].toArray())),face(...[0,2,3].map(i=>vertices[i].toArray()))],p=ride(faces);
 p.step(1/120,{});assert(p.wallride);assert(p.normal.dot(normal)>.999);assert(p.velocity.length()>9.9&&p.velocity.length()<10.1);assert(Math.abs(p.velocity.dot(normal))<.01);assert(p.velocity.x< -8&&p.velocity.z>4);
});
test('native support reach seats close walls, retains a distant hit without seating, and releases on a missing wall',()=>{
 for(const [distance,expected] of [[.55,'seat'],[.6,'keep'],[.75,'exit']]){const p=ride(wall);p.position.x=distance;p.step(1/120,{});assert.equal(!!p.wallride,expected!=='exit');assert(Math.abs(p.position.x-(expected==='seat'?.375:distance))<1e-6);}
 const forbidden=ride(wall.map(f=>({...f,surface:256|128})));forbidden.step(1/120,{});assert(!forbidden.wallride,'support still enforces the retail WallRide permission bit');
});
test('an upward wallride lands on an approaching skateable ramp and cannot attach through a platform underside',()=>{
 const ramp=[face([0,-8,-10],[0,12,10],[10,12,10],0),face([0,-8,-10],[10,12,10],[10,-8,-10],0)],p=ride([...wall,...ramp],new Vector3(0,3,.8),new Vector3(0,1,10));
 p.events.length=0;p.step(1/120,{});assert(p.grounded);assert(!p.wallride);assert(p.velocity.y>0);assert(p.events.includes('wallride-end'));assert(p.events.includes('land'));assert(Math.abs(p.position.y-(p.position.z+2+.06))<1e-6);
 const platform=[face([0,3,-10],[0,3,10],[10,3,10],0),face([0,3,-10],[10,3,10],[10,3,-10],0)],under=ride([...wall,...platform],new Vector3(0,2.98,0),new Vector3(0,4,6));under.step(1/120,{});assert(!under.grounded);assert(under.wallride);
});
test('36 support/front probe endpoints match the actual retail query-building instructions',()=>{
 assert.equal(e.rays.length+e.front.length,36);for(const c of e.rays)assert.deepEqual(retailWallrideSupportProbe(c.position,c.up),c.after);for(const c of e.front)assert.deepEqual(retailWallrideFrontProbe(c.first,c.last),c.after,JSON.stringify(c));
});
test('46 retail surface decisions retain support distance116, permission and skateable/ceiling branches',()=>{
 assert.equal(e.support.length+e.surface.length,46);for(const c of e.support)assert.equal(wallrideSupportDecision(c.hit,c.permission,c.distance),c.after);for(const c of e.surface)assert.equal(wallrideSurfaceKind(c.skateable,c.normalY),c.after);
});
test('twenty retail movement-query face gates exclude decoration and trigger-only polygons from physical support',()=>{
 assert.equal(e.solid.length,20);for(const c of e.solid)assert.equal(wallrideSolidFace(c.surface),c.allowed);
 const decoration=wall.map(f=>({...f,surface:1,a:f.a.map((v,i)=>v+(i===0?8:0)),b:f.b.map((v,i)=>v+(i===0?8:0)),c:f.c.map((v,i)=>v+(i===0?8:0))})),p=ride([...wall,...decoration]);p.step(1/120,{});assert(p.wallride);assert(!p.grounded);assert.equal(p.wallride.face.surface,256);
 const fakeWall=wall.map(f=>({...f,surface:257,a:f.a.map((v,i)=>v-(i===0?4:0)),b:f.b.map((v,i)=>v-(i===0?4:0)),c:f.c.map((v,i)=>v-(i===0?4:0))})),world=new World([...wall,...fakeWall]),hit=world.wallRideContact(new Vector3(-.5,3,0),new Vector3(-.4,3,.1),new Vector3(4,2,10));assert(hit);assert.equal(hit.face.surface,256);
 const fakeFloor=[face([0,2.55,-10],[0,2.55,10],[10,2.55,10],1),face([0,2.55,-10],[10,2.55,10],[10,2.55,-10],1)],falling=ride([...wall,...fakeFloor],new Vector3(0,3,0),new Vector3(0,-5,10));falling.step(1/120,{});assert(falling.wallride);assert(!falling.grounded,'the wheel-height landing fallback also excludes decorative surfaces');
});
