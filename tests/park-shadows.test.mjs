import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {configureSunShadow,configureParkShadowBounds,configureLampShadow,sunShadowCenter,updateParkShadows} from '../dist/park-shadows.js';
import {projectSkaterShadow} from '../dist/skater-shadow.js';
test('sun shadows stay fixed for subtexel movement and follow the skater rather than the camera',()=>{
 const sun=new THREE.DirectionalLight(),direction=[0,.8,.6],position=new THREE.Vector3(0,0,0);configureSunShadow(sun);
 const a=sunShadowCenter(position,new THREE.Vector3(...direction)),b=sunShadowCenter(new THREE.Vector3(.001,0,0),new THREE.Vector3(...direction));assert(a.distanceTo(b)<1e-9);
 updateParkShadows(sun,null,position,direction);assert(sun.castShadow);assert(sun.target.position.distanceTo(a)<1e-9);assert.equal(sun.shadow.mapSize.x,2048);
 sun.intensity=0;updateParkShadows(sun,null,position,[0,-1,0]);assert(!sun.castShadow);
});
test('only one nearby lamp casts shadows, with hysteresis at lamp boundaries and none in daylight',()=>{
 const entries=[0,20].map(x=>{const light=new THREE.PointLight();light.position.set(x,10,0);configureLampShadow(light);return {light};}),lamps={entries,level:1},sun=new THREE.DirectionalLight();
 const update=x=>updateParkShadows(sun,lamps,new THREE.Vector3(x,0,0),[0,-1,0]);
 update(9);assert.equal(lamps.shadowLamp,entries[0]);update(10.1);assert.equal(lamps.shadowLamp,entries[0]);update(14);assert.equal(lamps.shadowLamp,entries[1]);assert.equal(entries.filter(e=>e.light.castShadow).length,1);
 assert(entries.every(e=>e.light.shadow.mapSize.x===512));update(100);assert(entries.every(e=>!e.light.castShadow));lamps.level=0;update(0);assert(entries.every(e=>!e.light.castShadow));
});
test('contact shading fades during an ollie and disappears during high airs',()=>{
 const world={ground:()=>({y:0,normal:{x:0,y:1,z:0}})},p=y=>projectSkaterShadow(world,{x:0,y,z:0},0);
 assert(p(0).opacity>p(1).opacity*5);assert.equal(p(4).positions.length,0);assert.equal(p(4).opacity,0);
});

test('full park sun coverage stays fixed while the rider moves and includes the emitter-defined play area',()=>{
 const sun=new THREE.DirectionalLight();configureSunShadow(sun);const emitters=[new THREE.Vector3(-110,11,16),new THREE.Vector3(40,11,80)];configureParkShadowBounds(sun,{collision:[]},emitters);let target;for(const p of [new THREE.Vector3(-100,2,15),new THREE.Vector3(40,90,80)]){updateParkShadows(sun,null,p,[.3,.5,.8]);sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);assert(sun.target.position.equals(target??=sun.target.position.clone()));for(const e of emitters)for(const y of [-10,30]){const point=e.clone();point.y=y;point.project(sun.shadow.camera);assert(Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1);}}
});
test('night park shadow ownership fades before changing lamps, rather than removing a full-strength map',()=>{
 const entries=[0,20].map(x=>{const light=new THREE.PointLight();light.position.set(x,10,0);configureLampShadow(light);return {light};}),lamps={entries,level:1},sun=new THREE.DirectionalLight(),step=x=>updateParkShadows(sun,lamps,new THREE.Vector3(x,0,0),[0,-1,0],1/60);for(let i=0;i<90;i++)step(0);const old=lamps.shadowLamp;assert(old.light.shadow.intensity>.99);step(20);assert.equal(lamps.shadowLamp,old);assert(old.light.shadow.intensity>.8&&old.light.shadow.intensity<1);let switched=false;for(let i=0;i<90;i++){const previous=lamps.shadowLamp,strength=previous?.light.shadow.intensity??0;step(20);assert(entries.filter(e=>e.light.castShadow).length<=1);if(previous!==lamps.shadowLamp){assert(strength<.03);switched=true;}}assert(switched&&lamps.shadowLamp===entries[1]);assert(entries[1].light.shadow.intensity>.99);
});
