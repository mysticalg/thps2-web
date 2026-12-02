import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist');
const {version}=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
for(const name of fs.readdirSync(dist).filter(n=>n.endsWith('.js'))){
 const file=path.join(dist,name),source=fs.readFileSync(file,'utf8');
 const stamped=source.replace(/(['"])(\.\/[^'"?]+\.js)(?:\?v=[^'"]*)?\1/g,(match,quote,url)=>{
  if(url.includes('/vendor/'))return match;
  return quote+url+'?v='+version+quote;
 });
 fs.writeFileSync(file,stamped);
}
const index=path.join(dist,'index.html');fs.writeFileSync(index,fs.readFileSync(index,'utf8').replace(/(game\.js|style\.css)(?:\?v=[^"']*)?/g,'$1?v='+version).replace(/(id="build-version">)v[^<]+/g,'$1v'+version));
const manifest=path.join(dist,'build.json'),build=JSON.parse(fs.readFileSync(manifest,'utf8'));build.version=version;fs.writeFileSync(manifest,JSON.stringify(build,null,2)+'\n');
console.log('Stamped browser module graph '+version);
