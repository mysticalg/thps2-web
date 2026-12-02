import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {HD_TEXTURES,HD_ATLAS_REGIONS,SKY_TEXTURES,parkTexture,parkTextureUV,configureParkAtlas,configureShadowMask} from '../dist/hd-park.js';
test('the park uses actual HD imagegen assets and keeps original textures available',()=>{
 for(const [original,hd] of Object.entries(HD_TEXTURES)){
  assert.equal(parkTexture(original),hd);assert.equal(parkTexture(original,false),original);
  const bytes=fs.readFileSync(new URL('../dist/'+hd,import.meta.url));assert.equal(bytes.toString('ascii',1,4),'PNG');assert(bytes.readUInt32BE(16)>=1024&&bytes.readUInt32BE(20)>=1024);
 }
 assert.equal(parkTexture('assets/marseille-sign.png'),'assets/marseille-sign.png');
 for(const path of Object.values(SKY_TEXTURES)){const bytes=fs.readFileSync(new URL('../dist/'+path,import.meta.url));assert(bytes.readUInt32BE(16)>=1600);assert.equal(bytes.readUInt32BE(16)/bytes.readUInt32BE(20),2);}
});
test('all Marseille and selectable skater source textures have registered imagegen replacements',()=>{
 const read=p=>JSON.parse(fs.readFileSync(new URL('../dist/'+p,import.meta.url))),park=read('assets/marseille.json'),roster=read('assets/characters.json');
 const sources=new Set(park.meshes.map(m=>m.texture).filter(Boolean));assert.equal(sources.size,153);
 for(const row of roster){const model=read(row.model);for(const mesh of model.meshes)if(mesh.texture)sources.add(mesh.texture);}
 for(const source of sources){assert.notEqual(parkTexture(source),source,source);assert.equal(parkTexture(source,false),source);assert(fs.existsSync(new URL('../dist/'+parkTexture(source),import.meta.url)));}
 assert.equal(roster.length,12);
});
test('colour and both shadow shaders use the same original transparency mask rather than generated cutouts',()=>{
 const path=Object.keys(HD_ATLAS_REGIONS).find(p=>p.startsWith('assets/hawk-')&&HD_ATLAS_REGIONS[p].sourceAlpha);assert(path);
 const mask={original:path},material={},shader={uniforms:{},fragmentShader:'#include <map_fragment>'};configureParkAtlas(material,path,true,mask);material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.parkSourceMap.value,mask);assert(shader.fragmentShader.includes('sampledDiffuseColor.rgb'));assert(shader.fragmentShader.includes('texture2D(parkSourceMap,vMapUv).a'));
 for(const kind of ['depth','distance']){const m={map:{atlas:true},kind},s={uniforms:{},fragmentShader:'#include <map_fragment>'};configureShadowMask(m,mask);m.onBeforeCompile(s);assert.equal(s.uniforms.parkSourceMap.value,mask);assert(!s.fragmentShader.includes('textureGrad'));}
});
test('69 restored graffiti sections stay inside their assigned atlas cells, including repeated source UVs',()=>{
 assert(Object.keys(HD_ATLAS_REGIONS).length>=69);
 for(const [source,r] of Object.entries(HD_ATLAS_REGIONS)){
  assert.equal(parkTexture(source),r.path);assert.equal(parkTexture(source,false),source);
  const bytes=fs.readFileSync(new URL('../dist/'+r.path,import.meta.url));const cols=r.columns??5,rows=r.rows??5;assert(bytes.readUInt32BE(16)/cols>=250);
  for(const [u,v] of [[0,0],[.984375,.984375],[3.9375,2.25]]){const [x,y]=parkTextureUV(source,u,v);assert(x>r.column/cols&&x<(r.column+1)/cols);assert(y>(rows-1-r.row)/rows&&y<(rows-r.row)/rows);}
  assert.deepEqual(parkTextureUV(source,3.25,2.5),parkTextureUV(source,.25,.5));
  assert.deepEqual(parkTextureUV(source,3.25,2.5,false),[3.25,2.5]);
  const material={},shader={uniforms:{},fragmentShader:'#include <map_fragment>'};configureParkAtlas(material,source);material.onBeforeCompile(shader);assert.deepEqual(shader.uniforms.parkAtlasRect.value,[r.column/cols,(rows-1-r.row)/rows,1/cols,1/rows]);assert.equal(material.customProgramCacheKey(),'park-atlas-v2');assert(shader.fragmentShader.includes('textureGrad'));assert(shader.fragmentShader.includes('fract(vMapUv)'));
 }
});
