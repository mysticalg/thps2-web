import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {HdTextureLoader,validateGpuTexture,gpuTextureSupport} from '../dist/hd-texture-loader.js';
import {configureParkAtlas,refreshParkAtlasTexture} from '../dist/hd-park.js';
const entry={path:'gpu.ktx2',width:32,height:32,levels:6};
const supported={extensions:{has:name=>name==='EXT_texture_compression_bptc'}};
function compressed(){const mips=Array.from({length:6},(_,i)=>{const size=Math.max(1,32>>i);return {width:size,height:size,data:new Uint8Array(Math.ceil(size/4)**2*16)};});const t=new THREE.CompressedTexture(mips,32,32,THREE.RGBA_BPTC_Format);t.colorSpace=THREE.SRGBColorSpace;return t;}
function pngLoader({fail=false}={}){return {paths:[],load(path,ok,_p,error){this.paths.push(path);const t=new THREE.Texture({width:1254,height:1254});queueMicrotask(()=>fail?error(Error('PNG failed')):ok(t));return t;}};}
function load(loader,path='albedo.png'){let texture;const ready=new Promise((resolve,reject)=>texture=loader.load(path,resolve,undefined,reject));return {texture,ready};}
const settings={THREE,renderer:supported,registry:{'albedo.png':entry},configure:(t,path)=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.userData.assetPath=path;}};

test('supported GPU albedo updates the existing texture and atlas uniforms; original masks stay PNG',async()=>{
 const png=pngLoader(),result=compressed(),loader=new HdTextureLoader({...settings,pngLoader:png,createGpu:async()=>({loadAsync:async()=>result})});
 const {texture,ready}=load(loader);const material={map:texture,userData:{}},shader={uniforms:{},fragmentShader:'#include <map_fragment>'};configureParkAtlas(material,'assets/marseille-a2fa42a9.png');material.onBeforeCompile(shader);const inset=shader.uniforms.parkAtlasInset;
 await ready;refreshParkAtlasTexture(material);assert.equal(material.map,texture);assert(texture.isCompressedTexture);assert.equal(texture.colorSpace,THREE.SRGBColorSpace);assert.equal(texture.flipY,false);assert.equal(texture.generateMipmaps,false);assert.equal(inset.value,5/32);assert.equal(texture.userData.assetPath,'albedo.png');assert.equal(loader.stats.compressed,1);assert.equal(png.paths.length,0);
 const mask=load(loader,'original-mask.png');await mask.ready;assert(!mask.texture.isCompressedTexture);assert.deepEqual(png.paths,['original-mask.png']);
});

test('unsupported hardware and explicit PNG mode skip decoder initialization',async()=>{
 for(const options of [{renderer:{}},{enabled:false},{renderer:{extensions:supported.extensions,capabilities:{maxTextureSize:16}}}]){let calls=0;const png=pngLoader(),loader=new HdTextureLoader({...settings,...options,pngLoader:png,createGpu:async()=>{calls++;throw Error('should not initialize');}});await load(loader).ready;assert.equal(calls,0);assert.deepEqual(png.paths,['albedo.png']);}
 assert.equal(gpuTextureSupport({extensions:{has:n=>n==='WEBGL_compressed_texture_s3tc'}}).dxt,false,'S3TC needs the sRGB extension too');
});

test('invalid GPU data and failed loads fall back; an unavailable decoder is not reinitialized',async()=>{
 for(const mode of ['invalid','load','init']){let initializations=0;const png=pngLoader(),loader=new HdTextureLoader({...settings,pngLoader:png,createGpu:async()=>{initializations++;if(mode==='init')throw Error('init');return {loadAsync:async()=>{if(mode==='load')throw Error('load');const t=compressed();t.mipmaps[0].data=new Uint8Array(1);return t;}};}});const first=load(loader);await first.ready;assert.equal(first.texture.userData.compression,'png');assert.equal(first.texture.image.width,1254);assert.equal(loader.stats.fallbacks,1);await load(loader).ready;if(mode==='init')assert.equal(initializations,1);}
 const loader=new HdTextureLoader({...settings,pngLoader:pngLoader({fail:true}),createGpu:async()=>{throw Error('init');}}),broken=load(loader);await assert.rejects(broken.ready);assert(broken.texture.userData.failed);
});

test('at most two GPU jobs run at once and released textures do not resurrect',async()=>{
 let active=0,max=0;const release=[],loader=new HdTextureLoader({...settings,pngLoader:pngLoader(),createGpu:async()=>({loadAsync:()=>new Promise(resolve=>{active++;max=Math.max(max,active);release.push(()=>{active--;resolve(compressed());});})})});
 const jobs=Array.from({length:5},()=>load(loader));for(let i=0;i<5;i++){while(!release.length)await new Promise(setImmediate);release.shift()();}await Promise.all(jobs.map(j=>j.ready));assert.equal(max,2);
 let finish;const lateResult=compressed();let disposed=0;lateResult.addEventListener('dispose',()=>disposed++);const late=new HdTextureLoader({...settings,pngLoader:pngLoader(),createGpu:async()=>({loadAsync:()=>new Promise(resolve=>finish=resolve)})}),job=load(late);job.texture.dispose();while(!finish)await new Promise(setImmediate);finish(lateResult);await assert.rejects(job.ready,/released/);assert.equal(disposed,1);assert(!job.texture.isCompressedTexture);
});

test('timeouts fall back once and dispose late compressed results',async()=>{
 let finish;const png=pngLoader(),result=compressed();let disposed=0;result.addEventListener('dispose',()=>disposed++);const loader=new HdTextureLoader({...settings,pngLoader:png,timeoutMs:10,createGpu:async()=>({loadAsync:()=>new Promise(resolve=>finish=resolve)})}),job=load(loader);await job.ready;assert.equal(job.texture.userData.compression,'png');finish(result);await new Promise(setImmediate);assert.equal(disposed,1);await load(loader).ready;assert.equal(png.paths.length,2);assert.equal(loader.available,false);
 assert(validateGpuTexture(compressed(),entry,THREE));assert(!validateGpuTexture(compressed(),{...entry,width:30},THREE));
});
