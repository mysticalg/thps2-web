import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {HD_TEXTURES,SKY_TEXTURES,parkTexture} from '../dist/hd-park.js';
test('the park uses actual HD imagegen assets and keeps original textures available',()=>{
 for(const [original,hd] of Object.entries(HD_TEXTURES)){
  assert.equal(parkTexture(original),hd);assert.equal(parkTexture(original,false),original);
  const bytes=fs.readFileSync(new URL('../dist/'+hd,import.meta.url));assert.equal(bytes.toString('ascii',1,4),'PNG');assert(bytes.readUInt32BE(16)>=1024&&bytes.readUInt32BE(20)>=1024);
 }
 assert.equal(parkTexture('assets/marseille-sign.png'),'assets/marseille-sign.png');
 for(const path of Object.values(SKY_TEXTURES)){const bytes=fs.readFileSync(new URL('../dist/'+path,import.meta.url));assert(bytes.readUInt32BE(16)>=1600);assert.equal(bytes.readUInt32BE(16)/bytes.readUInt32BE(20),2);}
});
