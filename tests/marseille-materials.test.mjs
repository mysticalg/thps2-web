import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {bakedPoleShadow} from '../dist/marseille-materials.js';import {levelSurfaces,surfaceState} from '../dist/render-surfaces.js';import {HD_TEXTURES,HD_ATLAS_REGIONS,parkTexture,parkTextureUV} from '../dist/hd-park.js';
const park=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
test('ten Marseille lamp-base shadow disks are removed from rendering without changing source geometry',()=>{
 const before=JSON.stringify(park),all=levelSurfaces(park.meshes),clean=levelSurfaces(park.meshes,{skipFace:bakedPoleShadow}),triangles=groups=>groups.reduce((n,g)=>n+g.positions.length/9,0);assert.equal(triangles(all)-triangles(clean),20);assert(!clean.some(g=>g.texture==='assets/marseille-56f5ca83.png'));assert.equal(JSON.stringify(park),before);
 const other=groups=>groups.filter(g=>g.texture!=='assets/marseille-56f5ca83.png').flatMap(g=>Array.from({length:g.positions.length/9},(_,i)=>g.texture+'|'+g.positions.slice(i*9,i*9+9).join(','))).sort();assert.deepEqual(other(clean),other(all));assert(!bakedPoleShadow({texture:'another-park.png',positions:[0,0,0,1,0,0,1,0,1]},0,surfaceState(64|256)));
});
test('the wide concrete floor uses its whole HD image without the old atlas crop',()=>{
 const source='assets/marseille-e795bfb4.png';assert.equal(parkTexture(source),HD_TEXTURES[source]);assert.equal(parkTexture(source),'assets/hd/marseille-floor-detail.png');assert(!HD_ATLAS_REGIONS[source]);assert.deepEqual(parkTextureUV(source,.2,.7),[.2,.7]);assert.equal(parkTexture(source,false),source);
 const png=fs.readFileSync(new URL('../dist/'+parkTexture(source),import.meta.url));assert(png.readUInt32BE(16)>=1200);assert(png.readUInt32BE(20)>=1200);
});
