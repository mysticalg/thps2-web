import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {parkTexture,HD_ATLAS_REGIONS} from '../dist/hd-park.js';import {SHARED_HD_TEXTURES,ADDITIONAL_HD_REGIONS} from '../dist/hd-additional-parks.js';
const root=new URL('../',import.meta.url),plan=JSON.parse(fs.readFileSync(new URL('tools/hd-additional-parks-layout.json',root))),manifest=JSON.parse(fs.readFileSync(new URL('dist/assets/hd/manifest.json',root))),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
test('additional park sheets admit only existing generated PNGs with source hashes, original masks and registered cells',()=>{
 assert.equal(plan.sheets.length,99);let admitted=0;
 for(const sheet of plan.sheets){if(!fs.existsSync(new URL('dist/'+sheet.output,root)))continue;admitted++;const file=fs.readFileSync(new URL('dist/'+sheet.output,root)),entry=manifest.assets.find(r=>r.path===sheet.output.split('/').at(-1));assert(entry);assert.equal(hash(file),entry.sha256);assert(entry.width>=1024&&entry.height===entry.width);
  for(const row of plan.regions.filter(r=>r.atlas===sheet.name)){const r=HD_ATLAS_REGIONS[row.source];if(row.source==='assets/philadelphia-68a0e8bc.png'){assert(!r);assert.equal(parkTexture(row.source),'assets/hd/philadelphia-concrete.png');}else if(row.source==='assets/philadelphia-69bb60d3.png'){assert.equal(r.path,'assets/hd/philadelphia-foliage.png');assert.equal(r.columns,1);assert.equal(r.rows,1);assert(r.sourceAlpha);}else{assert(r);assert.equal(r.path,sheet.output);assert.equal(r.column,row.column);assert.equal(r.row,row.row);assert.equal(r.sourceAlpha,row.sourceAlpha);}assert.equal(hash(fs.readFileSync(new URL('dist/'+row.source,root))),row.fileSha256);assert.equal(parkTexture(row.source,false),row.source);}
 }
 assert.equal(admitted,99);assert.equal(Object.keys(SHARED_HD_TEXTURES).length+Object.keys(ADDITIONAL_HD_REGIONS).length,1549);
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
 const paths=new Set(['philadelphia','philadelphia-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));assert.equal(paths.size,196);assert.equal([...paths].filter(p=>parkTexture(p)!==p).length,196);for(const p of paths)assert.equal(parkTexture(p,false),p);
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

test('all196 Philadelphia world/object textures resolve to admitted artwork with unchanged masks and original option',()=>{
 const sources=new Set(['philadelphia','philadelphia-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));assert.equal(sources.size,196);
 for(const path of sources){assert.notEqual(parkTexture(path),path,path);assert.equal(parkTexture(path,false),path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));}
 for(const file of ['hd-philadelphia-301-prompts.json','hd-philadelphia-301-final-prompts.json']){const m=JSON.parse(fs.readFileSync(new URL('tools/'+file,root)));assert(m.originalsCopiedUnchanged);assert.equal(m.assets.length,4);for(const a of m.assets)assert.equal(hash(fs.readFileSync(new URL(a.output,root))),a.sha256);}
 const rows=plan.regions.filter(r=>r.atlas.startsWith('philadelphia-hd-'));for(const row of rows){const r=HD_ATLAS_REGIONS[row.source];assert.equal(r.sourceAlpha,row.sourceAlpha);assert.equal(!!r.sourceColor,!!row.semiFaces&&!row.opaqueFaces);}
});

test('dedicated Philadelphia concrete and foliage preserve source files and the original foliage mask',()=>{
 const m=JSON.parse(fs.readFileSync(new URL('tools/hd-philadelphia-301-shared-prompts.json',root)));assert.equal(m.assets.length,2);for(const a of m.assets){assert.equal(hash(fs.readFileSync(new URL(a.output,root))),a.sha256);assert.equal(hash(fs.readFileSync(new URL(a.reference,root))),a.referenceSha256);assert.equal(parkTexture(a.reference.replace('dist/','')),'assets/hd/'+a.output.split('/').at(-1));}
 const r=HD_ATLAS_REGIONS['assets/philadelphia-69bb60d3.png'];assert(r.sourceAlpha);assert.equal(r.columns,1);assert.equal(r.rows,1);assert(!r.sourceColor);
});

test('all171 Venice world/object paths resolve to admitted artwork while source cutouts and functional colours remain original',()=>{
 const paths=new Set(['venice-beach','venice-beach-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean))),receipt=JSON.parse(fs.readFileSync(new URL('tools/hd-venice-316-prompts.json',root))),rows=plan.regions.filter(r=>r.atlas.startsWith('venice-beach-hd-'));
 assert.equal(paths.size,171);assert.equal(receipt.tool,'built-in imagegen');assert(receipt.originalsCopiedUnchanged);assert.equal(receipt.assets.length,11);assert.equal(rows.length,162);assert.equal(rows.filter(r=>r.sourceAlpha).length,37);assert.equal(rows.filter(r=>r.semiFaces&&!r.opaqueFaces).length,23);
 for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert.equal(parkTexture(path,false),path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));}
 for(const a of receipt.assets){assert(a.prompt.length>500);assert.equal(hash(fs.readFileSync(new URL(a.output,root))),a.sha256);const sheet=plan.sheets.find(s=>'dist/'+s.output===a.output);assert(sheet);for(const row of rows.filter(r=>r.atlas===sheet.name)){const region=HD_ATLAS_REGIONS[row.source];assert.equal(region.path,sheet.output);assert.equal(region.sourceAlpha,row.sourceAlpha);assert.equal(!!region.sourceColor,!!row.semiFaces&&!row.opaqueFaces);}}
});

test('all139 Skatestreet world/object paths resolve to HD while new masks, functional colours and source option remain intact',()=>{
 const paths=new Set(['skatestreet','skatestreet-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean))),receipt=JSON.parse(fs.readFileSync(new URL('tools/hd-skatestreet-322-prompts.json',root))),rows=plan.regions.filter(r=>r.atlas.startsWith('skatestreet-hd-')),own=rows.filter(r=>r.source.startsWith('assets/skatestreet-'));
 assert.equal(paths.size,139);assert.equal(receipt.tool,'built-in imagegen');assert(receipt.originalsCopiedUnchanged);assert.equal(receipt.assets.length,9);assert.equal(rows.length,133);assert.equal(own.length,130);assert.equal(own.filter(r=>r.sourceAlpha).length,47);assert.equal(own.filter(r=>r.semiFaces&&!r.opaqueFaces).length,4);
 for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert.equal(parkTexture(path,false),path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));}
 for(const a of receipt.assets){assert(a.prompt.length>500);assert.equal(hash(fs.readFileSync(new URL(a.output,root))),a.sha256);const sheet=plan.sheets.find(s=>'dist/'+s.output===a.output);assert(sheet);for(const row of own.filter(r=>r.atlas===sheet.name)){const region=HD_ATLAS_REGIONS[row.source];assert.equal(region.columns,4);assert.equal(region.rows,4);assert.equal(region.sourceAlpha,row.sourceAlpha);assert.equal(!!region.sourceColor,!!row.semiFaces&&!row.opaqueFaces);}}
 const corrected=receipt.assets.find(a=>a.sheet===2);assert.equal(corrected.revisions.length,1);assert.match(corrected.revisions[0].prompt,/black horizontal base strip/);
});

test('all90 Warehouse world/object paths resolve while source cutouts, blend colours and Original mode remain intact',()=>{
 const paths=new Set(['warehouse','warehouse-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean))),receipt=JSON.parse(fs.readFileSync(new URL('tools/hd-warehouse-323-prompts.json',root))),rows=plan.regions.filter(r=>r.atlas.startsWith('warehouse-hd-'));
 assert.equal(paths.size,90);assert.equal(receipt.tool,'built-in imagegen');assert(receipt.originalsCopiedUnchanged);assert.equal(receipt.assets.length,6);assert.equal(rows.length,86);assert.equal(rows.filter(r=>r.sourceAlpha).length,26);assert.equal(rows.filter(r=>r.semiFaces&&!r.opaqueFaces).length,10);
 for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert.equal(parkTexture(path,false),path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));}
 for(const a of receipt.assets){assert(a.prompt.length>500);assert.equal(hash(fs.readFileSync(new URL(a.output,root))),a.sha256);const sheet=plan.sheets.find(s=>'dist/'+s.output===a.output);assert(sheet);for(const row of rows.filter(r=>r.atlas===sheet.name)){const region=HD_ATLAS_REGIONS[row.source];assert.equal(region.columns,4);assert.equal(region.rows,4);assert.equal(region.sourceAlpha,row.sourceAlpha);assert.equal(!!region.sourceColor,!!row.semiFaces&&!row.opaqueFaces);}}
 const functional=HD_ATLAS_REGIONS['assets/warehouse-7f6b8ff9.png'];assert(functional.sourceAlpha&&functional.sourceColor,'the transparent magenta-keyed field must retain its original RGB/alpha rather than its HD illustration');
 assert.equal(receipt.assets.find(a=>a.sheet===2).revisions.length,1);assert.equal(receipt.assets.find(a=>a.sheet===3).revisions.length,1);
});


for(const [park,count,sheetCount] of [['bullring',110,6],['chopper-drop',69,5],['roswell',137,9],['skate-heaven',102,7]])test(park+' complete HD coverage preserves native cutouts, blend fields and Original selection',()=>{
 const receipt=JSON.parse(fs.readFileSync(new URL('tools/hd-remaining-parks-324-prompts.json',root))),assets=receipt.assets.filter(a=>a.park===park),rows=plan.regions.filter(r=>r.atlas.startsWith(park+'-hd-')),paths=new Set([park,park+'-objects'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('dist/assets/'+name+'.json',root))).meshes.map(m=>m.texture).filter(Boolean)));
 assert.equal(receipt.tool,'built-in imagegen');assert(receipt.originalsCopiedUnchanged);assert.equal(assets.length,sheetCount);assert.equal(paths.size,count);
 for(const a of assets){assert(a.inputReviewed&&a.outputReviewed);assert.equal(hash(fs.readFileSync(new URL(a.output,root))),a.sha256);assert.equal(manifest.assets.find(r=>r.path===a.name+'.png').width,1254);}
 for(const row of rows){const region=HD_ATLAS_REGIONS[row.source];assert.equal(region.sourceAlpha,row.sourceAlpha);assert.equal(!!region.sourceColor,!!row.semiFaces&&!row.opaqueFaces);assert.equal(region.columns,4);assert.equal(region.rows,4);assert.equal(region.column,row.column);assert.equal(region.row,row.row);}
 for(const path of paths){assert.notEqual(parkTexture(path),path,path);assert(fs.existsSync(new URL('dist/'+parkTexture(path),root)));assert.equal(parkTexture(path,false),path);}
});
