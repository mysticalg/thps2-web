import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {HD_TEXTURES,HD_ATLAS_REGIONS,SKY_TEXTURES} from '../dist/hd-park.js';
import {GPU_TEXTURES} from '../dist/gpu-textures.js';import {read,KHR_DF_TRANSFER_SRGB,KHR_SUPERCOMPRESSION_ZSTD} from '../dist/vendor/gpu/libs/ktx-parse.module.js';
const dist=new URL('../dist/',import.meta.url),sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
test('all105 GPU albedo and sky files match source/encoded hashes, aligned mip metadata and quality evidence',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('../tools/gpu-texture-pack-evidence.json',import.meta.url)));assert.equal(Object.keys(GPU_TEXTURES).length,105);assert.equal(evidence.assets.length,105);const expected=[...new Set([...Object.values(HD_TEXTURES),...Object.values(HD_ATLAS_REGIONS).map(r=>r.path),...Object.values(SKY_TEXTURES)])].filter(p=>p.startsWith('assets/hd/')).sort();assert.deepEqual(Object.keys(GPU_TEXTURES).sort(),expected);let rgba=0,bc7=0;
 for(const row of evidence.assets){const entry=GPU_TEXTURES[row.source],source=fs.readFileSync(new URL(row.source,dist)),bytes=fs.readFileSync(new URL(entry.path,dist)),container=read(bytes);assert.equal(sha(source),row.sourceSha256);assert.equal(sha(bytes),entry.sha256);assert.equal(sha(bytes),row.ktx2Sha256);assert.equal(bytes.length,entry.bytes);assert.equal(entry.width,Math.ceil(source.readUInt32BE(16)/4)*4);assert.equal(entry.height,Math.ceil(source.readUInt32BE(20)/4)*4);assert.equal(container.pixelWidth,entry.width);assert.equal(container.pixelHeight,entry.height);assert.equal(entry.width%4,0);assert.equal(entry.height%4,0);assert.equal(container.levels.length,entry.levels);assert.equal(entry.levels,Math.floor(Math.log2(Math.max(entry.width,entry.height)))+1);assert.equal(container.dataFormatDescriptor[0].transferFunction,KHR_DF_TRANSFER_SRGB);assert.equal(container.supercompressionScheme,KHR_SUPERCOMPRESSION_ZSTD);assert(row.psnrRgbAgainstAlignedSource>=40);assert.equal(entry.bc7MipBytes,row.bc7MipBytes);rgba+=row.rgba8MipBytes;bc7+=row.bc7MipBytes;}
 assert(bc7<rgba*.26,'compressed mip storage is about one quarter of RGBA storage');
});


test('the pinned decoder dependencies match their recorded source hashes and carry license notices',()=>{
 const sources=JSON.parse(fs.readFileSync(new URL('../tools/gpu-vendor-sources.json',import.meta.url)));assert.equal(sources.length,7);for(const row of sources){assert.equal(sha(fs.readFileSync(new URL('../'+row.path,import.meta.url))),row.sha256);if(row.patch){assert.equal(sha(fs.readFileSync(new URL('../'+row.patch,import.meta.url))),row.patchSha256);assert.match(row.baselineSha256,/^[0-9a-f]{64}$/);}}
 for(const file of ['NOTICE.txt','libs/KTX-PARSE-LICENSE.txt','libs/ZSTDDEC-LICENSE.txt','libs/ZSTD-LICENSE.txt','libs/basis/LICENSE'])assert(fs.statSync(new URL('../dist/vendor/gpu/'+file,import.meta.url)).size>100);
});
