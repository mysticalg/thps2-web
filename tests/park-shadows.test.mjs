import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {configureSunShadow,configureLampShadow,sunShadowCenter,updateParkShadows} from '../dist/park-shadows.js';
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
