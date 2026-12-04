import {GPU_TEXTURES} from './gpu-textures.js?v=0.2.124';
import {OPAQUE_ALBEDOS} from './gpu-albedo-policy.js?v=0.2.124';

export function gpuTextureSupport(renderer){
 const has=name=>{try{return !!renderer.extensions?.has(name);}catch{return false;}};
 return {astc:has('WEBGL_compressed_texture_astc'),bptc:has('EXT_texture_compression_bptc'),etc2:has('WEBGL_compressed_texture_etc'),dxt:has('WEBGL_compressed_texture_s3tc')&&has('WEBGL_compressed_texture_s3tc_srgb')};
}
async function createGpuLoader(renderer,support){
 if(typeof Worker!=='function'||typeof WebAssembly!=='object')throw Error('Compressed texture workers unavailable');
 const {KTX2Loader}=await import('./vendor/gpu/loaders/KTX2Loader.js?v=opaque-albedo-1');
 const loader=new KTX2Loader().setTranscoderPath(new URL('./vendor/gpu/libs/basis/',import.meta.url).href).setWorkerLimit(2).detectSupport(renderer);
 // Avoid legacy formats without a portable sRGB sampling path.
 Object.assign(loader.workerConfig,{astcSupported:support.astc,bptcSupported:support.bptc,etc2Supported:support.etc2,dxtSupported:support.dxt,etc1Supported:false,pvrtcSupported:false});await loader.init();return loader;
}
export function validateGpuTexture(texture,entry,THREE){
 if(!texture?.isCompressedTexture||texture.isCompressedCubeTexture||texture.isCompressedArrayTexture||texture.image?.width!==entry.width||texture.image?.height!==entry.height||texture.mipmaps.length!==entry.levels)return false;
 const blockBytes=new Map([[THREE.RGBA_BPTC_Format,16],[THREE.RGBA_ASTC_4x4_Format,16],[THREE.RGBA_S3TC_DXT1_Format,8],[THREE.RGBA_S3TC_DXT5_Format,16],[THREE.RGB_ETC2_Format,8],[THREE.RGBA_ETC2_EAC_Format,16]]).get(texture.format);if(!blockBytes)return false;
 return texture.mipmaps.every((mip,i)=>{const w=Math.max(1,entry.width>>i),h=Math.max(1,entry.height>>i);return mip.width===w&&mip.height===h&&(w<<i)%4===0&&(h<<i)%4===0&&mip.data?.byteLength===Math.ceil(w/4)*Math.ceil(h/4)*blockBytes;});
}

// A material keeps the same Texture reference throughout async GPU loading and
// PNG fallback. Dispose its earlier GL allocation before changing storage type.
export class HdTextureLoader {
 constructor({THREE,renderer,pngLoader,url=path=>path,configure=()=>{},enabled=true,registry=GPU_TEXTURES,createGpu=createGpuLoader,timeoutMs=15000,opaqueAlbedos=OPAQUE_ALBEDOS}){
  Object.assign(this,{THREE,renderer,pngLoader,url,configure,registry,createGpu,timeoutMs,opaqueAlbedos});this.support=gpuTextureSupport(renderer);this.available=enabled&&Object.values(this.support).some(Boolean);this.queue=[];this.active=0;this.stats={compressed:0,png:0,fallbacks:0,failed:0,pending:0};this.closed=false;this.activeCancels=new Set();
 }
 getGpu(){if(!this.gpuPending)this.gpuPending=Promise.resolve().then(()=>this.createGpu(this.renderer,this.support)).then(loader=>{if(this.closed){loader.dispose?.();throw Error('Texture loader closed');}return this.gpu=loader;}).catch(error=>{this.available=false;throw error;});return this.gpuPending;}
 timedGpu(path,ignoreAlpha=false){
  return new Promise((resolve,reject)=>{
   let finished=false;const finish=(error,texture)=>{if(finished){texture?.dispose();return;}finished=true;clearTimeout(timer);this.activeCancels.delete(cancel);if(error)reject(error);else resolve(texture);};
   const cancel=()=>finish(Error('Texture loader closed')),timer=setTimeout(()=>{this.available=false;finish(Error('Compressed texture timed out'));},this.timeoutMs);this.activeCancels.add(cancel);
   this.getGpu().then(loader=>{if(finished)throw Error('Compressed load cancelled');return loader.loadAsync(this.url(path),undefined,{ignoreAlpha});}).then(texture=>finish(null,texture),error=>finish(error));
  });
 }
 enqueue(path,ignoreAlpha=false){return new Promise((resolve,reject)=>{this.queue.push({path,ignoreAlpha,resolve,reject});this.drain();});}
 drain(){
  while(this.active<2&&this.queue.length){const task=this.queue.shift();if(!this.available||this.closed){task.reject(Error('Compressed textures unavailable'));continue;}this.active++;this.timedGpu(task.path,task.ignoreAlpha).then(task.resolve,task.reject).finally(()=>{this.active--;this.drain();});}
 }
 png(path){return new Promise((resolve,reject)=>this.pngLoader.load(this.url(path),resolve,undefined,reject));}
 load(path,onLoad,_progress,onError){
  const entry=this.registry[path],maxSize=this.renderer.capabilities?.maxTextureSize??Infinity;if(!this.available||!entry||entry.width>maxSize||entry.height>maxSize)return this.pngLoader.load(this.url(path),texture=>{this.stats.png++;this.configure(texture,path);texture.userData.assetPath=path;texture.userData.compression='png';onLoad?.(texture);},_progress,onError);
  const texture=new this.THREE.Texture();this.configure(texture,path);texture.userData.assetPath=path;let released=false,replacing=false;texture.addEventListener('dispose',()=>{if(!replacing)released=true;});this.stats.pending++;
  const run=async()=>{
   let result,compressed=true;
   try{result=await this.enqueue(entry.path,this.opaqueAlbedos.has(path));if(!validateGpuTexture(result,entry,this.THREE)){result.dispose();throw Error('Invalid compressed texture');}}
   catch(error){if(error?.name==='SecurityError'||/worker|WebAssembly|content security policy/i.test(error?.message||''))this.available=false;this.stats.fallbacks++;compressed=false;if(released||this.closed)throw Error('Texture released');result=await this.png(path);}
   if(released||this.closed){result.dispose();throw Error('Texture released');}
   replacing=true;texture.dispose();replacing=false;texture.copy(result);texture.isCompressedTexture=compressed;this.configure(texture,path);texture.userData.assetPath=path;texture.userData.compression=compressed?'gpu':'png';texture.userData.gpuMipBytes=compressed?texture.mipmaps.reduce((s,m)=>s+m.data.byteLength,0):0;result.dispose();texture.needsUpdate=true;
   if(compressed)this.stats.compressed++;else this.stats.png++;onLoad?.(texture);
  };
  run().catch(error=>{this.stats.failed++;texture.userData.failed=true;onError?.(error);}).finally(()=>this.stats.pending--);return texture;
 }
 dispose(){this.closed=true;this.available=false;for(const cancel of [...this.activeCancels])cancel();for(const task of this.queue.splice(0))task.reject(Error('Texture loader closed'));this.gpu?.dispose?.();}
}
