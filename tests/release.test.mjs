import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {releaseAssetUrl} from '../dist/asset-url.js';
test('new animation data cannot reuse a previous release cache key on GitHub Pages',async()=>{
 const owner='https://mysticalg.github.io/thps2-web/asset-url.js?v=0.2.38';
 for(const path of ['assets/animations.json','assets/skater-animation-rig.json','assets/marseille.json','assets/audio.json']){
  const fresh=releaseAssetUrl(path,owner),old=releaseAssetUrl(path,owner.replace('0.2.38','0.2.37'));
  assert.notEqual(fresh,old);assert.notEqual(fresh,new URL(path,owner).href);
  assert.equal(new URL(fresh).pathname,'/thps2-web/'+path);assert.equal(new URL(fresh).searchParams.get('v'),'0.2.38');
 }
 const {version}=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url)));
 const module=await import('../dist/asset-url.js?v='+version);
 assert.equal(new URL(module.releaseAssetUrl('assets/animations.json')).searchParams.get('v'),version);
});
test('every browser-owned module import has the current release version',()=>{
 const root=new URL('../',import.meta.url),{version}=JSON.parse(fs.readFileSync(new URL('package.json',root)));
 for(const file of fs.readdirSync(new URL('dist/',root)).filter(n=>n.endsWith('.js'))){
  const source=fs.readFileSync(new URL('dist/'+file,root),'utf8');
  for(const match of source.matchAll(/['"](\.\/[^'"]+\.js(?:\?[^'"]*)?)['"]/g)){
   if(match[1].includes('/vendor/'))continue;
   assert(match[1].endsWith('?v='+version),file+' imports stale-cache URL '+match[1]);
  }
 }
});
