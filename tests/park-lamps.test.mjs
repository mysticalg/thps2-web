import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as THREE from '../dist/vendor/three.module.js';
import {ParkLamps,parkLampLocations,LAMP_TEXTURE} from '../dist/park-lamps.js';
import {ParkAtmosphere} from '../dist/park-atmosphere.js';import {environmentState} from '../dist/marseille-weather.js';
import {World} from '../dist/physics.js';
const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
test('lamps are placed inside all twelve original illuminated housings, rather than flagpoles or fence posts',()=>{
 const locations=parkLampLocations(data);assert.deepEqual(locations.map(l=>l.object),[195,211,212,214,216,218,220,221,223,643,644,645]);
 for(const lamp of locations){const object=data.objects[lamp.object];for(let i=0;i<3;i++)assert(lamp.position[i]>=object.bounds[0][i]/80&&lamp.position[i]<=object.bounds[1][i]/80);assert.equal(lamp.position[1],875/80);}
 assert.equal(data.meshes.filter(m=>m.texture===LAMP_TEXTURE).reduce((n,m)=>n+m.positions.length/9,0),216);
});
test('night atmosphere powers the lamp housings and local skater fill, and daylight clears emission',()=>{
 const scene=new THREE.Scene();scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,1,100);let time=Date.UTC(2026,11,2,23);
 const weather={snapshot:()=>environmentState(null,time)},atmosphere=new ParkAtmosphere(scene,weather,{loader:{load:()=>new THREE.Texture()}});atmosphere.setPark(data);
 const bulb=new THREE.MeshStandardMaterial();bulb.userData.parkLamp=true;const skater=new THREE.MeshBasicMaterial(),materials=new Map([['bulb',bulb],['skater',skater]]),camera=new THREE.PerspectiveCamera(),near=atmosphere.lamps.entries[0].light.position.clone().add(new THREE.Vector3(0,-7,0));
 atmosphere.update(1/60,camera,materials,near);assert.equal(bulb.emissiveIntensity,2.8);assert(skater.color.r>.2);assert(atmosphere.lamps.entries.every(e=>e.light.visible));
 time=Date.UTC(2026,11,2,12);atmosphere.update(1/60,camera,materials,near);assert.equal(bulb.emissiveIntensity,0);assert(atmosphere.lamps.entries.every(e=>!e.light.visible));
});
test('night lamps illuminate the park and nearby skater, fade through dusk, and switch off by day without shadow maps',()=>{
 const scene=new THREE.Scene(),lamps=new ParkLamps(scene,data);assert.equal(lamps.entries.length,12);lamps.update(0);const first=lamps.entries[0];assert(first.light.isPointLight&&first.light.intensity>0&&first.glow.visible);assert(!first.light.castShadow);
 const below=first.light.position.clone().add(new THREE.Vector3(0,-7,0));assert(lamps.fillAt(below)>.1);assert.equal(lamps.fillAt(new THREE.Vector3(1000,0,1000)),0);
 const night=first.light.intensity;lamps.update(.4);assert(first.light.intensity>0&&first.light.intensity<night);lamps.update(1);assert.equal(first.light.intensity,0);assert(!first.glow.visible);assert.equal(lamps.fillAt(below),0);
});

test('all twelve brighter emitters sit below their housings and do not shadow themselves as the skater approaches',()=>{
 const world=new World(data.collision),lamps=new ParkLamps(new THREE.Scene(),data);
 for(const entry of lamps.entries){
  const head=data.objects[entry.object];assert(entry.light.position.y<head.bounds[0][1]/80);assert.equal(entry.glow.position.y,875/80);
  const hit=world.cameraBlocker(entry.light.position,entry.light.position.clone().add(new THREE.Vector3(0,-40,0)));assert(!hit||hit.face.object!==entry.object,'fixture cannot block its own downward beam');
  for(const distance of [15,10,5,0]){const viewer=entry.light.position.clone().add(new THREE.Vector3(distance,-8,0));lamps.update(0,viewer,4);assert(entry.light.visible,'nearest emitter remains lit on approach');assert.equal(entry.light.intensity,220);assert.equal(entry.light.distance,52);assert.equal(lamps.entries.filter(e=>e.light.visible).length,12);}
 }
});

test('moving between night lamp areas retains ambient, sky and fog without blacking out the environment',()=>{
 const scene=new THREE.Scene();scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,1,100);const weather={snapshot:()=>environmentState(null,Date.UTC(2026,11,3,23))},atmosphere=new ParkAtmosphere(scene,weather,{loader:{load:()=>new THREE.Texture()}});atmosphere.setPark(data);atmosphere.lampLimit=4;
 const camera=new THREE.PerspectiveCamera(),skater=new THREE.MeshBasicMaterial(),park=new THREE.MeshStandardMaterial(),materials=new Map([['skater',skater],['park',park]]),positions=atmosphere.lamps.entries.map(e=>new THREE.Vector3(e.light.position.x,2,e.light.position.z));positions.push(new THREE.Vector3(1000,2,1000));const sets=new Set();let background=null,fog=null;
 for(const position of positions){camera.position.copy(position).add(new THREE.Vector3(0,7,11));atmosphere.update(1/60,camera,materials,position);assert(atmosphere.ambient.intensity>=.48);assert(skater.color.toArray().every(v=>Number.isFinite(v)&&v>0));assert(park.color.toArray().every(v=>Number.isFinite(v)&&v>0));assert.equal(scene.background.getHex(),background??=scene.background.getHex());assert.equal(scene.fog.color.getHex(),fog??=scene.fog.color.getHex());assert(scene.background.getHex()>0);assert.equal(atmosphere.sky.material.uniforms.daylight.value,0);assert(atmosphere.sky.position.equals(camera.position));sets.add(atmosphere.lamps.entries.filter(e=>e.light.visible).map(e=>e.object).join(','));assert.equal(atmosphere.lamps.entries.filter(e=>e.light.visible).length,12);}
 assert.equal(sets.size,1,'moving the skater must not switch stationary park lights');
});

test('night lamp glare has a bright core and a softer depth-tested halo, with fixed emitter power on traversal',()=>{
 const lamps=new ParkLamps(new THREE.Scene(),data);for(const p of [new THREE.Vector3(),new THREE.Vector3(1000,2,-1000)]){lamps.update(0,p,4);for(const e of lamps.entries){assert.equal(e.light.intensity,220);assert(e.light.visible&&e.glow.visible&&e.halo.visible);assert(e.glow.scale.x>2&&e.halo.scale.x>e.glow.scale.x);assert(e.glow.material.opacity>e.halo.material.opacity);assert(e.glow.material.depthTest&&e.halo.material.depthTest);}}lamps.update(1);assert(lamps.entries.every(e=>!e.glow.visible&&!e.halo.visible));
});
