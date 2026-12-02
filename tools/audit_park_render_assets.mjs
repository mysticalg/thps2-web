// Static asset budget, not a live WebGL allocation or FPS measurement.
import fs from 'node:fs';import os from 'node:os';import {performance} from 'node:perf_hooks';
import {PARKS} from '../dist/parks.js';import {HD_ATLAS_REGIONS,parkTexture} from '../dist/hd-park.js';
import {levelSurfaces} from '../dist/render-surfaces.js';import {batchParkSurfaces} from '../dist/park-batches.js';
import {RetailTrickQueue} from '../dist/trick-queue.js';
const dist=new URL('../dist/',import.meta.url),read=path=>JSON.parse(fs.readFileSync(new URL(path,dist))),addedSheets=process.argv[3]?.split(',')||['hangar-hd-06.png','hangar-hd-07.png','hangar-hd-08.png'],newSheets={test:path=>addedSheets.some(name=>path.endsWith('/'+name))};
function textureBudget(meshes,before=false){
 const paths=new Set();for(const mesh of meshes){if(!mesh.texture)continue;const region=HD_ATLAS_REGIONS[mesh.texture],newRegion=before&&newSheets.test(region?.path||'');paths.add(newRegion?mesh.texture:parkTexture(mesh.texture));if(!newRegion&&(region?.sourceAlpha||region?.sourceColor))paths.add(mesh.texture);}
 let rgba8MipBytes=0,downloadBytes=0;for(const path of paths){const file=fs.readFileSync(new URL(path,dist)),w=file.readUInt32BE(16),h=file.readUInt32BE(20);let width=w,height=h;do{rgba8MipBytes+=width*height*4;if(width===1&&height===1)break;width=Math.max(1,Math.floor(width/2));height=Math.max(1,Math.floor(height/2));}while(true);downloadBytes+=file.length;}
 return {images:paths.size,pngMiB:downloadBytes/2**20,estimatedRgba8MipMiB:rgba8MipBytes/2**20};
}
const parks=[];for(const park of PARKS){const world=read('assets/'+park.id+'.json'),groups=levelSurfaces(world.meshes),before=Object.fromEntries(Object.entries(HD_ATLAS_REGIONS).filter(([,r])=>!newSheets.test(r.path)));parks.push({map:park.id,sourceGroups:groups.length,baselineGroups:batchParkSurfaces(groups,before).length,groups:batchParkSurfaces(groups,HD_ATLAS_REGIONS).length,before:textureBudget(groups,true),after:textureBudget(groups)});}
const queue=new RetailTrickQueue();for(let i=0;i<50;i++)queue.add('Flip'+i,100+i,{lock:i%3});const samples=[];let checksum=0;
for(let batch=0;batch<24;batch++){const start=performance.now();for(let i=0;i<2000;i++){queue.rotate(.001);queue.refresh();checksum+=queue.baseScore();if(i%2===0)checksum+=queue.labels().length;}if(batch>=4)samples.push((performance.now()-start)/2000);}
samples.sort((a,b)=>a-b);const report={addedSheets,method:'Static visible level geometry and PNG dimensions; RGBA8 with full mip chain estimate. Excludes skaters, dynamic object prototypes, skies, shadows, framebuffers and driver overhead. Queue benchmark is CPU only, with50 entries and labels every second tick.',node:process.version,cpu:os.cpus()[0].model,parks,queueCpuMsPerTick:{median:samples[Math.floor(samples.length/2)],p95:samples.at(-1)},checksum};
const output=process.argv[2]||'tools/render-asset-budget-0.2.65.json';fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({hangar:parks.find(p=>p.map==='hangar'),queueCpuMsPerTick:report.queueCpuMsPerTick}));
