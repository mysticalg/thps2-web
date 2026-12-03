// CPU/storage/batching comparison only; excludes physics, graphics and GPU FPS.
import fs from 'node:fs';import os from 'node:os';import {performance} from 'node:perf_hooks';
import {ParkGapRules} from '../dist/park-gap-rules.js';import {batchParkSurfaces} from '../dist/park-batches.js';
import {levelSurfaces} from '../dist/render-surfaces.js';import {HD_ATLAS_REGIONS} from '../dist/hd-park.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+p,import.meta.url))),data=read('ny-city-gaps.json'),subway=read('ny-subway.json'),world=read('ny-city.json'),triggers=read('ny-city-triggers.json'),at=triggers.restarts[0].position.map(v=>v/80),state={from:at,to:at,state:0},rows=[];
for(const mode of ['baseline','locked','unlocked']){
 const r=new ParkGapRules(mode==='baseline'?data:{...data,subway},world.collision,mode==='unlocked'?{flags:[5]}:{}),samples=[];
 for(let batch=0;batch<24;batch++){const start=performance.now();for(let i=0;i<1000;i++){r.step(1/120,state);r.events.length=0;}if(batch>=4)samples.push((performance.now()-start)/1000);}
 samples.sort((a,b)=>a-b);rows.push({mode,medianMs:samples[Math.floor(samples.length/2)],p95BatchAverageMs:samples.at(-1),storedTriggerTriangles:[...r.polygons.values()].reduce((n,p)=>n+p.length,0)});
}
const barriers=new Set(subway.crates.flatMap(c=>c.objects)),partitions=new Map(world.objects.map(o=>[o.index,barriers.has(o.index)?'subway-'+o.index:'static'])),base=batchParkSurfaces(levelSurfaces(world.meshes),HD_ATLAS_REGIONS),split=batchParkSurfaces(levelSurfaces(world.meshes,{partitions}),HD_ATLAS_REGIONS);
const report={method:'CPU-only original NY gap rules at exported spawn,24 batches of1000 fixed120Hz steps,4 warm batches omitted. Locked and unlocked access compared with same rules without subway adapter. Medians of batch averages, not tail frame latency. Excludes physics, rendering, audio, animation, native scheduling, GPU/driver memory and FPS.',cpu:os.cpus()[0].model,node:process.version,assetBytes:fs.statSync(new URL('../dist/assets/ny-subway.json',import.meta.url)).size,rows,batching:{before:base.length,after:split.length,partitions:new Set(partitions.values()).size}};
fs.writeFileSync(new URL('ny-subway-cpu-0.2.77.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
