import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';import {HdTextureLoader} from '../dist/hd-texture-loader.js';
import {GPU_TEXTURES} from '../dist/gpu-textures.js';
import {installCpuKtxWorkers} from './helpers/cpu-ktx-worker.mjs';

test('the pinned KTX2Loader worker and WASM produce valid compressed textures through the real async loading path',async()=>{
 const bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url),registry={};
 Object.assign(registry,GPU_TEXTURES);
 let loader;try{
  loader=new HdTextureLoader({THREE,renderer:{extensions:{has:name=>name==='EXT_texture_compression_bptc'}},pngLoader:{load(){throw Error('Unexpected PNG fallback');}},url:path=>new URL(path,dist).href,registry,timeoutMs:10000});
  const textures=await Promise.race([Promise.all(Object.keys(registry).map(path=>new Promise((resolve,reject)=>{const initial=loader.load(path,t=>{assert.equal(t,initial);resolve(t);},undefined,reject);}))),bridge.failure]);
  for(const texture of textures){assert.equal(texture.isCompressedTexture,true);assert.equal(texture.format,THREE.RGBA_BPTC_Format);assert.equal(texture.colorSpace,THREE.SRGBColorSpace);assert.equal(texture.flipY,false);assert.equal(texture.generateMipmaps,false);const expected=registry[texture.userData.assetPath];assert.equal(texture.image.width,expected.width);assert.equal(texture.userData.gpuMipBytes,expected.bc7MipBytes);assert.equal(texture.mipmaps.length,expected.levels);texture.dispose();}
  assert.equal(loader.stats.compressed,53);assert.equal(loader.stats.fallbacks,0);
 }finally{loader?.dispose();await bridge.restore();}
});


test('the real worker supports ASTC, ETC2 and sRGB S3TC targets with PNG fallback still available',async()=>{
 const bridge=installCpuKtxWorkers(),dist=new URL('../dist/',import.meta.url);let loader;
 try{for(const [extensions,format,bytes] of [[['WEBGL_compressed_texture_astc'],THREE.RGBA_ASTC_4x4_Format,2_000_000],[['WEBGL_compressed_texture_etc'],THREE.RGB_ETC2_Format,1_000_000],[['WEBGL_compressed_texture_s3tc','WEBGL_compressed_texture_s3tc_srgb'],THREE.RGBA_S3TC_DXT1_Format,1_000_000]]){
  loader=new HdTextureLoader({THREE,renderer:{extensions:{has:n=>extensions.includes(n),get:()=>({getSupportedProfiles:()=>['ldr']})}},pngLoader:{load(){throw Error('Unexpected PNG fallback');}},url:path=>new URL(path,dist).href,registry:GPU_TEXTURES,timeoutMs:10000});
  const texture=await Promise.race([new Promise((resolve,reject)=>loader.load('assets/hd/graffiti-atlas-1.png',resolve,undefined,reject)),bridge.failure]);assert.equal(texture.format,format);assert.equal(texture.colorSpace,THREE.SRGBColorSpace);assert(texture.userData.gpuMipBytes>=bytes);assert.equal(loader.stats.fallbacks,0);texture.dispose();loader.dispose();loader=null;
 }}finally{loader?.dispose();await bridge.restore();}
});
