import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {bakedPoleShadow} from '../dist/marseille-materials.js';import {levelSurfaces,surfaceState} from '../dist/render-surfaces.js';import {HD_TEXTURES,HD_ATLAS_REGIONS,parkTexture,parkTextureUV} from '../dist/hd-park.js';
const park=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
test('Marseille removes legacy flat subtractive pole and rail shadows without touching additive detail or source geometry',()=>{
 const before=JSON.stringify(park),all=levelSurfaces(park.meshes),clean=levelSurfaces(park.meshes,{skipFace:bakedPoleShadow}),triangles=groups=>groups.reduce((n,g)=>n+g.positions.length/9,0),removed=new Set();
 for(const mesh of park.meshes)for(let i=0;i<mesh.positions.length/9;i++)if(bakedPoleShadow(mesh,i,surfaceState(mesh.faceFlags?.[i]??0)))removed.add(mesh.texture+'|'+mesh.positions.slice(i*9,i*9+9).join(','));
 assert.equal(removed.size,135);assert.equal(triangles(all)-triangles(clean),135);assert.equal(JSON.stringify(park),before);
 const keys=groups=>groups.flatMap(g=>Array.from({length:g.positions.length/9},(_,i)=>g.texture+'|'+g.positions.slice(i*9,i*9+9).join(','))).sort();assert.deepEqual(keys(clean),keys(all).filter(k=>!removed.has(k)));
 const flat={texture:'assets/marseille-85ef92f9.png',positions:[0,0,0,1,0,0,1,0,1]};assert(!bakedPoleShadow(flat,0,surfaceState(64|128)));assert(!bakedPoleShadow({...flat,texture:'another-park.png'},0,surfaceState(64|256)));
});

test('the wide concrete floor uses its whole HD image without the old atlas crop',()=>{
 const source='assets/marseille-e795bfb4.png';assert.equal(parkTexture(source),HD_TEXTURES[source]);assert.equal(parkTexture(source),'assets/hd/marseille-floor-detail.png');assert(!HD_ATLAS_REGIONS[source]);assert.deepEqual(parkTextureUV(source,.2,.7),[.2,.7]);assert.equal(parkTexture(source,false),source);
 const png=fs.readFileSync(new URL('../dist/'+parkTexture(source),import.meta.url));assert(png.readUInt32BE(16)>=1200);assert(png.readUInt32BE(20)>=1200);
});
