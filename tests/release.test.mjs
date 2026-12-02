import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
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
