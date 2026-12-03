import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
import {GROUND_GRAVITY} from '../dist/skating-constants.js';
import {skaterSupportUp} from '../dist/skater-orientation.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)});
test('small steering inputs rotate along a steep transition instead of amplifying into an upward or downward lurch',()=>{
 for(const tilt of [70,80,88,89])for(const turn of [-1,1])for(const speed of [10,-1.5]){
  const slope=Math.tan(tilt*Math.PI/180),world=new World([face([-100,-20*slope,-20],[100,-20*slope,-20],[100,20*slope,20]),face([-100,-20*slope,-20],[100,20*slope,20],[-100,20*slope,20])]),p=new SkaterPhysics(world);p.respawn(new Vector3(0,0,0),Math.PI/2);const normal=world.faces[0].normal.clone();if(normal.y<0)normal.negate();p.normal.copy(normal);p.position.copy(normal).multiplyScalar(.06);p.grounded=true;p.speed=speed;p.velocity.set(speed,0,0);const before=p.velocity.clone().normalize();p.step(1/120,{turn});assert(p.grounded);const withoutGravity=p.velocity.clone().sub(new Vector3(0,-GROUND_GRAVITY,0).projectOnPlane(normal).multiplyScalar(1/120));assert(before.angleTo(withoutGravity.normalize())<.04,`${tilt}deg slope must keep bounded steering`);assert(Math.abs(p.velocity.dot(p.normal))<1e-7);assert(p.events.every(e=>e!=='fakie'));
 }
});

test('neutral Marseille coasting keeps travel momentum when the fakie frame flips on a bank',()=>{
 const world=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision),p=new SkaterPhysics(world);p.position.set(58.37845447191107,6.507670547416523,-5.422036037403574);p.normal.set(.34185345558760977,.9308891044530925,.12876991152179068);p.heading=1.3968833275445773;p.speed=-7.567642436198859;p.velocity.set(5.474246838065498,-5.821509695011238,2.0485389110999837);p.grounded=true;p.groundFace=world.ground(p.position.x,p.position.z,p.position.y+.8,p.position.y-1).face;const travel=p.velocity.clone().projectOnPlane(p.normal).normalize();p.step(1/120,{});assert(p.grounded);assert(travel.dot(p.velocity.clone().normalize())>.999,'releasing steering must not reverse bank travel');assert(Math.abs(p.velocity.dot(p.normal))<1e-7);
});
test('connected Marseille transition triangles share interpolated ride normals across ascent and descent seams',()=>{
 const world=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision),edges=new Map(),key=v=>v.toArray().map(n=>Math.round(n*1e4)).join(',');let checked=0;
 for(const f of world.faces)if(f.cornerNormals&&f.supportNormal.y>.13&&f.supportNormal.y<.95)for(const [a,b] of [[f.a,f.b],[f.b,f.c],[f.c,f.a]]){const k=[key(a),key(b)].sort().join('|');if(!edges.has(k))edges.set(k,[]);edges.get(k).push(f);}
 for(const faces of edges.values())if(faces.length===2){const [a,b]=faces,angle=a.supportNormal.angleTo(b.supportNormal);if(angle<.01||angle>.3)continue;const common=[a.a,a.b,a.c].filter(v=>[b.a,b.b,b.c].some(w=>v.distanceTo(w)<1e-5));if(common.length!==2)continue;const point=common[0].clone().add(common[1]).multiplyScalar(.5);assert(world.supportNormalAt(a,point).angleTo(world.supportNormalAt(b,point))<1e-6);checked++;}assert(checked>40);
});
test('a sharp bank edge remains a hard support boundary',()=>{
 const w=new World([face([-1,0,-1],[1,0,-1],[1,0,0]),face([-1,0,-1],[1,0,0],[-1,0,0]),face([-1,0,0],[1,0,0],[1,1,1])]),point=new Vector3(0,0,0);assert(w.supportNormalAt(w.faces[1],point).angleTo(w.supportNormalAt(w.faces[2],point))>.7);
});
test('the smooth visible frame keeps the supported side of a vertical ramp on ascent and descent',()=>{
 const world=new World([face([-10,0,0],[10,0,0],[10,10,0])]),p=new SkaterPhysics(world);p.grounded=true;p.groundFace=world.faces[0];p.normal.set(0,0,-1);p.position.set(0,3,-.06);assert(skaterSupportUp(p,new Vector3(0,1,0)).dot(p.normal)>.99999);
});
test('contour carving stays controlled on actual Marseille ramp faces in both directions',()=>{
 const world=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision);let checked=0;
 for(const f of world.faces){if(!(f.surface&32)||!f.cornerNormals||f.supportNormal.y<.01||f.supportNormal.y>.75||f.maxY-f.minY<.5)continue;
  for(const turn of [-.5,.5]){const p=new SkaterPhysics(world),n=f.supportNormal,dir=new Vector3(n.z,0,-n.x).normalize();p.position.copy(f.triangle.getMidpoint(new Vector3())).addScaledVector(n,.06);p.normal.copy(n);p.groundFace=f;p.grounded=true;p.heading=Math.atan2(dir.x,dir.z);p.speed=10;p.velocity.copy(dir).multiplyScalar(10);p.step(1/120,{turn});if(p.grounded)assert(dir.angleTo(p.velocity.clone().normalize())<.09,JSON.stringify({object:f.object,surface:f.surface,normal:n.toArray(),nextNormal:p.normal.toArray(),nextObject:p.groundFace?.object,angle:dir.angleTo(p.velocity.clone().normalize()),position:p.position.toArray(),turn}));assert(p.events.every(e=>e!=='fakie'&&e!=='bail'));checked++;}
  if(checked>=160)break;
 }assert(checked>=40);
});

test('a stationary sideways skater descends steep and vertical support under gravity instead of clinging in place',()=>{
 for(const absolute of [false,true])for(const degrees of [70,85,90])for(const heading of [Math.PI/2,-Math.PI/2]){
 const a=degrees*Math.PI/180,n=new Vector3(0,Math.cos(a),-Math.sin(a)),up=new Vector3(0,Math.sin(a),Math.cos(a)),vertices=[new Vector3(-100,0,0).addScaledVector(up,-100),new Vector3(100,0,0).addScaledVector(up,-100),new Vector3(100,0,0).addScaledVector(up,100),new Vector3(-100,0,0).addScaledVector(up,100)],w=new World([face(...[vertices[0],vertices[1],vertices[2]].map(v=>v.toArray())),face(...[vertices[0],vertices[2],vertices[3]].map(v=>v.toArray()))]),p=new SkaterPhysics(w);
 p.position.copy(n).multiplyScalar(.06);p.normal.copy(n);p.heading=heading;p.grounded=true;p.groundFace=w.faces[0];p.speed=0;p.velocity.set(0,0,0);const start=p.position.clone();for(let i=0;i<120;i++)p.step(1/120,{absolute});assert(p.position.y<start.y-.1,degrees+' degree idle support must descend');assert(p.position.distanceTo(start)>.1);assert(!p.lip&&!p.grind&&!p.vertGuide);assert(p.position.toArray().every(Number.isFinite));
 }
});
test('fast sideways travel on vertical support retains its contour direction instead of rotating straight up to the lip',()=>{
 const w=new World([face([-100,-100,0],[100,-100,0],[100,100,0]),face([-100,-100,0],[100,100,0],[-100,100,0])]);for(const absolute of [false,true])for(const direction of [-1,1]){const p=new SkaterPhysics(w);p.position.set(0,5,-.06);p.normal.set(0,0,-1);p.groundFace=w.faces[0];p.grounded=true;p.heading=direction*Math.PI/2;p.speed=24;p.velocity.set(direction*24,0,0);for(let i=0;i<120;i++){p.step(1/120,{absolute});assert(p.grounded);assert(!p.vertGuide);assert(p.velocity.x*direction>15);assert(p.position.y<=5.001);}assert(p.position.x*direction>20);}
});

test('sideways zero-speed acceleration follows the captured retail full in-plane gravity on flat, banked and vertical support',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-ground-gravity-evidence.json',import.meta.url)));assert.equal(evidence.cases.length,80);assert.equal(evidence.retailExeSha256,JSON.parse(fs.readFileSync(new URL('retail-jump-evidence.json',import.meta.url))).retailExeSha256);
 const normals=new Map();for(const row of evidence.cases){assert.deepEqual(row.after.acceleration,row.after.fallLine);const key=row.normal.join(',');if(normals.has(key))assert.deepEqual(row.after.acceleration,normals.get(key).after.acceleration);else normals.set(key,row);}
 for(const row of normals.values()){
 const normal=new Vector3(row.normal[0],-row.normal[1],row.normal[2]).normalize(),rise=new Vector3().crossVectors(normal,new Vector3(1,0,0)).normalize(),a=new Vector3(-100,0,0).addScaledVector(rise,-100),b=new Vector3(100,0,0).addScaledVector(rise,-100),c=new Vector3(100,0,0).addScaledVector(rise,100),d=new Vector3(-100,0,0).addScaledVector(rise,100),w=new World([face(a.toArray(),b.toArray(),c.toArray()),face(a.toArray(),c.toArray(),d.toArray())]),p=new SkaterPhysics(w);p.position.copy(normal).multiplyScalar(.06);p.normal.copy(normal);p.groundFace=w.faces[0];p.grounded=true;p.heading=Math.PI/2;p.speed=0;p.velocity.set(0,0,0);p.step(1/120,{});
 const acceleration=new Vector3(row.after.acceleration[0],-row.after.acceleration[1],row.after.acceleration[2]).multiplyScalar(900/(4096*80)),actual=p.velocity.clone().multiplyScalar(120);assert(actual.distanceTo(acceleration)<4*900/(4096*80),'continuous plane projection stays within four fixed acceleration units: '+row.normal);
 }
});
