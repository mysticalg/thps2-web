import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {batchParkSurfaces} from '../dist/park-batches.js';import {levelSurfaces} from '../dist/render-surfaces.js';import {HD_ATLAS_REGIONS,configureBatchedParkAtlas} from '../dist/hd-park.js';
const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),groups=levelSurfaces(data.meshes);
test('opaque Marseille atlas batching reduces181 source groups to67 while preserving every triangle, colour and source UV',()=>{
 const batches=batchParkSurfaces(groups,HD_ATLAS_REGIONS);assert.equal(groups.length,181);assert.equal(batches.length,67);
 const signatures=rows=>rows.flatMap(g=>{const r=HD_ATLAS_REGIONS[g.texture],rect=r?[r.column/(r.columns??5),((r.rows??5)-1-r.row)/(r.rows??5),1/(r.columns??5),1/(r.rows??5)]:null,path=r?.path||g.texture;return Array.from({length:g.positions.length/9},(_,i)=>JSON.stringify([path,g.state,g.layer,g.positions.slice(i*9,i*9+9),g.uvs.slice(i*6,i*6+6),g.colors.slice(i*9,i*9+9),g.atlasBatch?g.atlasRects.slice(i*12,i*12+4):rect]));}).sort();
 assert.deepEqual(signatures(batches),signatures(groups));
 for(const batch of batches.filter(b=>b.atlasBatch)){assert(!batch.state.semi);assert.equal(batch.atlasRects.length,batch.positions.length/3*4);}
});
test('the batched shader receives a distinct UV rectangle per vertex, while source masks remain unbatched',()=>{
 const batches=batchParkSurfaces(groups,HD_ATLAS_REGIONS),batch=batches.find(b=>b.atlasBatch),material={},shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};configureBatchedParkAtlas(material,batch.texture);material.onBeforeCompile(shader);assert(shader.vertexShader.includes('vParkAtlasRect=parkAtlasRectAttribute'));assert(shader.fragmentShader.includes('#define parkAtlasRect vParkAtlasRect'));assert(shader.fragmentShader.includes('textureGrad'));assert.equal(material.customProgramCacheKey(),'park-atlas-batched-v1');
 for(const group of groups.filter(g=>HD_ATLAS_REGIONS[g.texture]?.sourceAlpha||HD_ATLAS_REGIONS[g.texture]?.sourceColor||g.state.semi))assert(batches.includes(group),'masked/blend artwork retains its source material');
});
