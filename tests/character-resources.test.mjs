import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {CharacterResources} from '../dist/character-resources.js';

test('shared HD atlas and alpha mask survive another body and persistent park materials',()=>{
 const atlas=new THREE.Texture(),mask=new THREE.Texture(),materials=new Map(),textures=new Map([['atlas',atlas],['mask',mask]]),loads=new Map([['atlas',Promise.resolve()],['mask',Promise.resolve()]]),pool=new CharacterResources(materials,textures,loads);
 const body=new THREE.MeshBasicMaterial({map:atlas});body.userData.sourceMap=mask;
 body.userData.depthMaterial=new THREE.MeshDepthMaterial({map:mask});body.userData.distanceMaterial=new THREE.MeshDistanceMaterial({map:mask});
 const park=new THREE.MeshBasicMaterial({map:atlas});materials.set('body',body);materials.set('park',park);
 const first=new THREE.Mesh(new THREE.BufferGeometry(),body),pending=new THREE.Mesh(new THREE.BufferGeometry(),body);pool.retain(body);pool.retain(body);
 const disposed={atlas:0,mask:0,body:0,depth:0,distance:0};for(const [key,value] of Object.entries({atlas,mask,body,depth:body.userData.depthMaterial,distance:body.userData.distanceMaterial}))value.addEventListener('dispose',()=>disposed[key]++);
 pool.release([first]);assert.equal(disposed.body,0);assert.equal(textures.size,2);
 pool.release([pending]);assert.deepEqual(disposed,{atlas:0,mask:1,body:1,depth:1,distance:1});assert.equal(textures.size,1);assert.equal(loads.size,1);assert.equal(materials.size,1);
 pool.release([first,pending]);assert.deepEqual(disposed,{atlas:0,mask:1,body:1,depth:1,distance:1},'releasing a stale body twice is harmless');
});
