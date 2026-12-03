import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {parkTexture,HD_ATLAS_REGIONS} from '../dist/hd-park.js';import {SHARED_HD_TEXTURES,ADDITIONAL_HD_REGIONS} from '../dist/hd-additional-parks.js';
const root=new URL('../',import.meta.url),plan=JSON.parse(fs.readFileSync(new URL('tools/hd-additional-parks-layout.json',root))),manifest=JSON.parse(fs.readFileSync(new URL('dist/assets/hd/manifest.json',root))),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
test('additional park sheets admit only existing generated PNGs with source hashes, original masks and registered cells',()=>{
 assert.equal(plan.sheets.length,99);let admitted=0;
 for(const sheet of plan.sheets){if(!fs.existsSync(new URL('dist/'+sheet.output,root)))continue;admitted++;const file=fs.readFileSync(new URL('dist/'+sheet.output,root)),entry=manifest.assets.find(r=>r.path===sheet.output.split('/').at(-1));assert(entry);assert.equal(hash(file),entry.sha256);assert(entry.width>=1024&&entry.height===entry.width);
  for(const row of plan.regions.filter(r=>r.atlas===sheet.name)){const r=HD_ATLAS_REGIONS[row.source];assert(r);assert.equal(r.path,sheet.output);assert.equal(r.column,row.column);assert.equal(r.row,row.row);assert.equal(r.sourceAlpha,row.sourceAlpha);assert.equal(hash(fs.readFileSync(new URL('dist/'+row.source,root))),row.fileSha256);assert.equal(parkTexture(row.source,false),row.source);}
 }
 assert.equal(admitted,22);assert.equal(Object.keys(SHARED_HD_TEXTURES).length+Object.keys(ADDITIONAL_HD_REGIONS).length,396);
 for(const row of plan.reuse){assert.deepEqual(fs.readFileSync(new URL('dist/'+row.source,root)),fs.readFileSync(new URL('dist/'+row.match.source,root)),'reuse is an exact source-image match');assert.equal(parkTexture(row.source),parkTexture(row.match.source));}
});



test('every tracked Hangar level and object texture resolves to admitted HD artwork',()=>{
 const paths=new Set(['hangar','hangar-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));
 assert.equal(paths.size,128);for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));}
});

test('every tracked School II level and object texture resolves to admitted HD artwork with the original option intact',()=>{
 const paths=new Set(['school-ii','school-ii-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));
 assert.equal(paths.size,221);for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));assert.equal(parkTexture(path,false),path);}
});
