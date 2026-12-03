import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {solidCollisionSurface,movementCollisionFace} from '../dist/collision-face.js';import {World} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {PARKS} from '../dist/parks.js';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-wallride-surface-evidence.json',import.meta.url))),face=(a,b,c,surface=0,flags=0)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface,flags}),floor=(y,surface,flags)=>[face([-5,y,-5],[-5,y,5],[5,y,5],surface,flags),face([-5,y,-5],[5,y,5],[5,y,-5],surface,flags)];
test('shared physical face classes match every captured retail movement-query gate',()=>{
 for(const c of evidence.solid)assert.equal(solidCollisionSurface(c.surface),c.allowed);
 assert(movementCollisionFace({surface:0,flags:128}));assert(!movementCollisionFace({surface:64,flags:128}));
});
test('invisible authored support catches wheels while non-colliding art remains available to camera and shadows',()=>{
 const w=new World([...floor(1,0,128),...floor(2,1,0)]),from=new Vector3(0,3,0),to=new Vector3(0,0,0);assert.equal(w.faces.length,2);assert.equal(w.queryFaces.length,4);
 assert.equal(w.ground(0,0,3,-1).y,1);assert.equal(w.landing(from,to).point.y,1);assert.equal(w.cameraBlocker(from,to).point.y,2);assert.equal(w.shadowHit(from,new Vector3(0,-1,0),4).point.y,2);
 const w2=new World(floor(2,2,0));assert.equal(w2.ground(0,0,3,-1),null);assert.equal(w2.landing(from,to),null);assert.equal(w2.faces.length,0);assert.equal(w2.queryFaces.length,2);
});
test('hidden physical walls block wheels and decoration does not change body position or transition support',()=>{
 const wall=(surface,flags)=>[face([0,-5,-5],[0,5,-5],[0,5,5],surface,flags),face([0,-5,-5],[0,5,5],[0,-5,5],surface,flags)];
 for(const surface of [0,1,2,3]){const w=new World(wall(surface,128)),p=new Vector3(-.1,0,0);assert.equal(w.walls(p),surface===0);assert.equal(p.x<-.1,surface===0);}
 const visibleDecoration=new World(wall(1,0));assert.equal(visibleDecoration.transitionSupport(new Vector3(-.375,0,0),new Vector3(-1,0,0)),null);
});
test('all twelve physical park worlds retain only solid faces, include hidden proxies and leave raw command geometry unchanged',()=>{
 let hidden=0,triggers=0;for(const park of PARKS){const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/'+park.id+'.json',import.meta.url))),before=JSON.stringify(raw.collision),w=new World(raw.collision);assert(w.faces.length>100);assert(w.faces.every(f=>solidCollisionSurface(f.surface)));hidden+=w.faces.filter(f=>(f.flags&128)&&!(f.surface&64)).length;triggers+=raw.collision.filter(f=>(f.surface&3)===2).length;assert.equal(JSON.stringify(raw.collision),before);}
 assert(hidden>100);assert(triggers>100);
});

// The former air fixture stood on scenic mesh109, whose source faces all have
// class1. Keep the rejection explicit rather than treating render art as a ramp.
test('Marseille scenic ramp109 cannot provide a floor or landing; the playable bowl uses solid source geometry',()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),scenery=raw.collision.filter(f=>f.object===109);assert(scenery.length>0);assert(scenery.every(f=>(f.surface&3)===1));
 const w=new World(raw.collision),p=new Vector3(91.8375,4.418333333333333,6.683333333333334);assert.equal(w.ground(p.x,p.z),null);assert.equal(w.landing(p.clone().add(new Vector3(0,1,0)),p.clone().add(new Vector3(0,-1,0))),null);
 const actual=w.ground(-49.12083333333334,64.05,4);assert(actual);assert.equal(actual.face.object,144);assert.equal(actual.face.surface&3,0);
});
