import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';import {HdTextureLoader} from '../dist/hd-texture-loader.js';
import {GPU_TEXTURES} from '../dist/gpu-textures.js';
import {OPAQUE_ALBEDOS} from '../dist/gpu-albedo-policy.js';
import fs from 'node:fs';
import {KTX2Loader} from '../dist/vendor/gpu/loaders/KTX2Loader.js?v=opaque-albedo-1';
import {installCpuKtxWorkers} from './helpers/cpu-ktx-worker.mjs';
function assertDxtColourCompatibility(texture){
 for(const mip of texture.mipmaps){const d=mip.data;for(let i=0;i<d.length;i+=8){const a=d[i]|d[i+1]<<8,b=d[i+2]|d[i+3]<<8;if(a>b)continue;const indices=(d[i+4]|d[i+5]<<8|d[i+6]<<16|d[i+7]<<24)>>>0;for(let p=0;p<16;p++){const index=indices>>>(p*2)&3;if(index<2)continue;assert.equal(a,b,'RGB targets must not reinterpret a four-colour interpolant as a three-colour interpolant');if(index===3)assert.equal(a,0,'transparent DXT1 black must retain its prior DXT5 RGB colour');}}}
}

test('the pinned KTX2Loader worker and WASM produce valid compressed textures through the real async loading path',async()=>{
 const bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url),registry={};
 Object.assign(registry,GPU_TEXTURES);
 let loader;try{
  loader=new HdTextureLoader({THREE,renderer:{extensions:{has:name=>name==='EXT_texture_compression_bptc'}},pngLoader:{load(){throw Error('Unexpected PNG fallback');}},url:path=>new URL(path,dist).href,registry,timeoutMs:10000});
  const textures=await Promise.race([Promise.all(Object.keys(registry).map(path=>new Promise((resolve,reject)=>{const initial=loader.load(path,t=>{assert.equal(t,initial);resolve(t);},undefined,reject);}))),bridge.failure]);
  for(const texture of textures){assert.equal(texture.isCompressedTexture,true);assert.equal(texture.format,THREE.RGBA_BPTC_Format);assert.equal(texture.colorSpace,THREE.SRGBColorSpace);assert.equal(texture.flipY,false);assert.equal(texture.generateMipmaps,false);const expected=registry[texture.userData.assetPath];assert.equal(texture.image.width,expected.width);assert.equal(texture.userData.gpuMipBytes,expected.bc7MipBytes);assert.equal(texture.mipmaps.length,expected.levels);texture.dispose();}
  assert.equal(loader.stats.compressed,105);assert.equal(loader.stats.fallbacks,0);
 }finally{loader?.dispose();await bridge.restore();}
});


test('the real worker supports ASTC, ETC2 and sRGB S3TC targets with PNG fallback still available',async()=>{
 const bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url);let loader;
 try{for(const [extensions,format,bytes] of [[['WEBGL_compressed_texture_astc'],THREE.RGBA_ASTC_4x4_Format,2_000_000],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,1_000_000],[['WEBGL_compressed_texture_s3tc','WEBGL_compressed_texture_s3tc_srgb'],THREE.RGBA_S3TC_DXT1_Format,1_000_000]]){
  loader=new HdTextureLoader({THREE,renderer:{extensions:{has:n=>extensions.includes(n),get:()=>({getSupportedProfiles:()=>['ldr']})}},pngLoader:{load(){throw Error('Unexpected PNG fallback');}},url:path=>new URL(path,dist).href,registry:GPU_TEXTURES,timeoutMs:10000});
  const texture=await Promise.race([new Promise((resolve,reject)=>loader.load('assets/hd/graffiti-atlas-1.png',resolve,undefined,reject)),bridge.failure]);assert.equal(texture.format,format);assert.equal(texture.colorSpace,THREE.SRGBColorSpace);assert(texture.userData.gpuMipBytes>=bytes);assert.equal(loader.stats.fallbacks,0);texture.dispose();loader.dispose();loader=null;
 }}finally{loader?.dispose();await bridge.restore();}
});

test('all19 optimized atlases use half-size ETC2 RGB and DXT1 mip buffers in the actual worker',async()=>{
 const report=JSON.parse(fs.readFileSync(new URL('../tools/opaque-albedo-cpu-0.2.92.json',import.meta.url))),changed=report.rows.filter(r=>r.optimized);assert.equal(changed.length,19);const bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url);let loader;
 try{for(const [extensions,format] of [[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format],[['WEBGL_compressed_texture_s3tc','WEBGL_compressed_texture_s3tc_srgb'],THREE.RGBA_S3TC_DXT1_Format]]){
  loader=new HdTextureLoader({THREE,renderer:{extensions:{has:n=>extensions.includes(n)}},pngLoader:{load(){throw Error('Unexpected fallback');}},url:p=>new URL(p,dist).href,registry:GPU_TEXTURES,timeoutMs:10000});
  for(const row of changed){const t=await Promise.race([new Promise((resolve,reject)=>loader.load(row.source,resolve,undefined,reject)),bridge.failure]);assert.equal(t.format,format,row.source);assert.equal(t.userData.gpuMipBytes,GPU_TEXTURES[row.source].bc7MipBytes/2);assert.equal(t.colorSpace,THREE.SRGBColorSpace);if(format===THREE.RGBA_S3TC_DXT1_Format)assertDxtColourCompatibility(t);t.dispose();}assert.equal(loader.stats.compressed,19);assert.equal(loader.stats.fallbacks,0);loader.dispose();loader=null;
 }}finally{loader?.dispose();await bridge.restore();}
});

test('every admitted additional-park atlas uses compact RGB targets without DXT1 colour loss',async()=>{
 const plan=JSON.parse(fs.readFileSync(new URL('../tools/hd-additional-parks-layout.json',import.meta.url))),paths=plan.sheets.map(s=>s.output).filter(p=>GPU_TEXTURES[p]),bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url);let loader;
 assert(paths.length>0);for(const path of paths)assert(OPAQUE_ALBEDOS.has(path),'source masks own alpha for '+path);
 try{for(const [extensions,format] of [[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format],[['WEBGL_compressed_texture_s3tc','WEBGL_compressed_texture_s3tc_srgb'],THREE.RGBA_S3TC_DXT1_Format]]){
  loader=new HdTextureLoader({THREE,renderer:{extensions:{has:n=>extensions.includes(n)}},pngLoader:{load(){throw Error('Unexpected PNG fallback');}},url:p=>new URL(p,dist).href,registry:GPU_TEXTURES,timeoutMs:10000});
  for(const path of paths){const texture=await Promise.race([new Promise((resolve,reject)=>loader.load(path,resolve,undefined,reject)),bridge.failure]);assert.equal(texture.format,format,path);assert.equal(texture.colorSpace,THREE.SRGBColorSpace);assert.equal(texture.userData.gpuMipBytes,GPU_TEXTURES[path].bc7MipBytes/2);if(format===THREE.RGBA_S3TC_DXT1_Format)assertDxtColourCompatibility(texture);texture.dispose();}
  assert.equal(loader.stats.compressed,paths.length);assert.equal(loader.stats.fallbacks,0);loader.dispose();loader=null;
 }}finally{loader?.dispose();await bridge.restore();}
});

test('one cached input buffer supports concurrent source and RGB policies without detachment or format confusion',async()=>{
 const bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url);let loader;
 try{loader=new KTX2Loader().setTranscoderPath(new URL('vendor/gpu/libs/basis/',dist).href).setWorkerLimit(2).detectSupport({extensions:{has:n=>n==='WEBGL_compressed_texture_etc'}});const bytes=fs.readFileSync(new URL('assets/gpu/philadelphia-hd-01.ktx2',dist)),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),copy=new Uint8Array(buffer).slice(),parse=ignoreAlpha=>new Promise((resolve,reject)=>loader.parse(buffer,resolve,reject,{ignoreAlpha}));
  const [source,rgb]=await Promise.race([Promise.all([parse(false),parse(true)]),bridge.failure]);assert.equal(source.format,THREE.RGBA_ETC2_EAC_Format);assert.equal(rgb.format,THREE.RGB_ETC2_Format);assert.equal(source.mipmaps.reduce((n,m)=>n+m.data.byteLength,0),2*rgb.mipmaps.reduce((n,m)=>n+m.data.byteLength,0));assert.deepEqual(new Uint8Array(buffer),copy);assert.equal(await parse(true),rgb);assert.equal(await parse(false),source);source.dispose();rgb.dispose();loader.dispose();loader=new KTX2Loader().setTranscoderPath(new URL('vendor/gpu/libs/basis/',dist).href).setWorkerLimit(2).detectSupport({extensions:{has:n=>n==='EXT_texture_compression_bptc'}});const bc7=await new Promise((resolve,reject)=>loader.parse(buffer,resolve,reject,{ignoreAlpha:true}));assert.equal(bc7.format,THREE.RGBA_BPTC_Format,'shared buffer cache must respect device target flags');bc7.dispose();
 }finally{loader?.dispose();await bridge.restore();}
});

test('a direct texture keeps meaningful alpha even when its compressed file is shared with an opaque atlas',async()=>{
 const bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url);let loader;
 try{const entry=GPU_TEXTURES['assets/hd/philadelphia-hd-01.png'];loader=new HdTextureLoader({THREE,renderer:{extensions:{has:n=>n==='WEBGL_compressed_texture_etc'}},pngLoader:{load(){throw Error('Unexpected fallback');}},url:p=>new URL(p,dist).href,registry:{'assets/hd/concrete.png':entry,'assets/hd/philadelphia-hd-01.png':entry}});const load=path=>new Promise((resolve,reject)=>loader.load(path,resolve,undefined,reject)),[direct,atlas]=await Promise.race([Promise.all([load('assets/hd/concrete.png'),load('assets/hd/philadelphia-hd-01.png')]),bridge.failure]);assert.equal(direct.format,THREE.RGBA_ETC2_EAC_Format);assert.equal(atlas.format,THREE.RGB_ETC2_Format);assert.equal(direct.userData.gpuMipBytes,2*atlas.userData.gpuMipBytes);assert.equal(loader.stats.fallbacks,0);direct.dispose();atlas.dispose();
 }finally{loader?.dispose();await bridge.restore();}
});
