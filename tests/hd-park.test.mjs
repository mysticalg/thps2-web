import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {HD_TEXTURES,HD_ATLAS_REGIONS,SKY_TEXTURES,parkTexture,parkTextureUV,configureParkAtlas} from '../dist/hd-park.js';
test('the park uses actual HD imagegen assets and keeps original textures available',()=>{
 for(const [original,hd] of Object.entries(HD_TEXTURES)){
  assert.equal(parkTexture(original),hd);assert.equal(parkTexture(original,false),original);
  const bytes=fs.readFileSync(new URL('../dist/'+hd,import.meta.url));assert.equal(bytes.toString('ascii',1,4),'PNG');assert(bytes.readUInt32BE(16)>=1024&&bytes.readUInt32BE(20)>=1024);
 }
 assert.equal(parkTexture('assets/marseille-sign.png'),'assets/marseille-sign.png');
 for(const path of Object.values(SKY_TEXTURES)){const bytes=fs.readFileSync(new URL('../dist/'+path,import.meta.url));assert(bytes.readUInt32BE(16)>=1600);assert.equal(bytes.readUInt32BE(16)/bytes.readUInt32BE(20),2);}
});
test('69 restored graffiti sections stay inside their assigned atlas cells, including repeated source UVs',()=>{
 assert.equal(Object.keys(HD_ATLAS_REGIONS).length,69);
 for(const [source,r] of Object.entries(HD_ATLAS_REGIONS)){
  assert.equal(parkTexture(source),r.path);assert.equal(parkTexture(source,false),source);
  const bytes=fs.readFileSync(new URL('../dist/'+r.path,import.meta.url));assert(bytes.readUInt32BE(16)/5>=250);
  for(const [u,v] of [[0,0],[.984375,.984375],[3.9375,2.25]]){const [x,y]=parkTextureUV(source,u,v);assert(x>r.column/5&&x<(r.column+1)/5);assert(y>(4-r.row)/5&&y<(5-r.row)/5);}
  assert.deepEqual(parkTextureUV(source,3.25,2.5),parkTextureUV(source,.25,.5));
  assert.deepEqual(parkTextureUV(source,3.25,2.5,false),[3.25,2.5]);
  const material={},shader={uniforms:{},fragmentShader:'#include <map_fragment>'};configureParkAtlas(material,source);material.onBeforeCompile(shader);assert.deepEqual(shader.uniforms.parkAtlasOrigin.value,[r.column,4-r.row]);assert.equal(material.customProgramCacheKey(),'park-atlas-v1');assert(shader.fragmentShader.includes('textureGrad'));assert(shader.fragmentShader.includes('fract(vMapUv)'));
 }
});
