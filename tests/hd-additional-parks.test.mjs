import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {parkTexture,HD_ATLAS_REGIONS} from '../dist/hd-park.js';import {SHARED_HD_TEXTURES,ADDITIONAL_HD_REGIONS} from '../dist/hd-additional-parks.js';
const root=new URL('../',import.meta.url),plan=JSON.parse(fs.readFileSync(new URL('tools/hd-additional-parks-layout.json',root))),manifest=JSON.parse(fs.readFileSync(new URL('dist/assets/hd/manifest.json',root))),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
test('additional park sheets admit only existing generated PNGs with source hashes, original masks and registered cells',()=>{
 assert.equal(plan.sheets.length,99);let admitted=0;
 for(const sheet of plan.sheets){if(!fs.existsSync(new URL('dist/'+sheet.output,root)))continue;admitted++;const file=fs.readFileSync(new URL('dist/'+sheet.output,root)),entry=manifest.assets.find(r=>r.path===sheet.output.split('/').at(-1));assert(entry);assert.equal(hash(file),entry.sha256);assert(entry.width>=1024&&entry.height===entry.width);
  for(const row of plan.regions.filter(r=>r.atlas===sheet.name)){const r=HD_ATLAS_REGIONS[row.source];assert(r);assert.equal(r.path,sheet.output);assert.equal(r.column,row.column);assert.equal(r.row,row.row);assert.equal(r.sourceAlpha,row.sourceAlpha);assert.equal(hash(fs.readFileSync(new URL('dist/'+row.source,root))),row.fileSha256);assert.equal(parkTexture(row.source,false),row.source);}
 }
 assert.equal(admitted,38);assert.equal(Object.keys(SHARED_HD_TEXTURES).length+Object.keys(ADDITIONAL_HD_REGIONS).length,652);
 for(const row of plan.reuse){assert.deepEqual(fs.readFileSync(new URL('dist/'+row.source,root)),fs.readFileSync(new URL('dist/'+row.match.source,root)),'reuse is an exact source-image match');assert.equal(parkTexture(row.source),parkTexture(row.match.source));}
});



test('every tracked Hangar level and object texture resolves to admitted HD artwork',()=>{
 const paths=new Set(['hangar','hangar-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));
 assert.equal(paths.size,128);for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));}
});

test('four Philadelphia sheets restore67 paths, preserve12 source masks and4 functional-colour mappings',()=>{
 const prompts=JSON.parse(fs.readFileSync(new URL('tools/hd-philadelphia-291-prompts.json',root))),sheets=plan.sheets.filter(s=>prompts.assets.some(a=>a.output==='dist/'+s.output)),rows=plan.regions.filter(r=>sheets.some(s=>s.name===r.atlas));assert.equal(prompts.tool,'built-in imagegen');assert(prompts.originalsCopiedUnchanged);assert.equal(sheets.length,4);assert.equal(rows.length,67);assert.equal(rows.filter(r=>r.sourceAlpha).length,12);assert.equal(rows.filter(r=>r.semiFaces&&!r.opaqueFaces).length,4);
 for(const a of prompts.assets)assert.equal(hash(fs.readFileSync(new URL(a.output,root))),a.sha256);
 for(const row of rows){const region=HD_ATLAS_REGIONS[row.source];assert.equal(region.sourceAlpha,row.sourceAlpha);assert.equal(!!region.sourceColor,!!row.semiFaces&&!row.opaqueFaces);}
 const paths=new Set(['philadelphia','philadelphia-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));assert.equal(paths.size,196);assert.equal([...paths].filter(p=>parkTexture(p)!==p).length,69);for(const p of paths)assert.equal(parkTexture(p,false),p);
});

test('every tracked School II level and object texture resolves to admitted HD artwork with the original option intact',()=>{
 const paths=new Set(['school-ii','school-ii-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));
 assert.equal(paths.size,221);for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));assert.equal(parkTexture(path,false),path);}
});

test('all twelve registered NY imagegen sheets cover186 source paths while preserving source cutouts and functional blend colours',()=>{
 const sources=new Set(['ny-city','ny-city-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean))),restored=[...sources].filter(p=>parkTexture(p)!==p),prompts=JSON.parse(fs.readFileSync(new URL('tools/hd-ny-280-prompts.json',root)));for(const file of ['tools/hd-ny-285-prompts.json','tools/hd-ny-286-prompts.json'])prompts.assets.push(...JSON.parse(fs.readFileSync(new URL(file,root))).assets);
 assert.equal(sources.size,186);assert.equal(restored.length,186);assert.equal(prompts.tool,'built-in imagegen');assert.equal(prompts.assets.length,12);assert(prompts.originalsCopiedUnchanged);
 for(const asset of prompts.assets){assert(asset.prompt.includes('grid')||asset.prompt.includes('4x4'));assert(fs.existsSync(new URL(asset.output,root)));assert.equal(hash(fs.readFileSync(new URL(asset.output,root))),asset.sha256);const sheet=plan.sheets.find(s=>'dist/'+s.output===asset.output);assert(sheet);const entry=manifest.assets.find(a=>a.path===asset.output.split('/').at(-1));assert.equal(entry.width,1254);assert.equal(entry.height,1254);for(const row of plan.regions.filter(r=>r.atlas===sheet.name)){const region=HD_ATLAS_REGIONS[row.source];assert.equal(region.columns,4);assert.equal(region.rows,4);assert.equal(!!region.sourceColor,!!row.semiFaces&&!row.opaqueFaces);assert.equal(region.sourceAlpha,row.sourceAlpha);assert.equal(parkTexture(row.source,false),row.source);}}
});
