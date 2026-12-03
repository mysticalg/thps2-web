// Static candidate batches, not measured GPU calls or FPS.
import fs from 'node:fs';
import {HD_ATLAS_REGIONS} from '../dist/hd-park.js';
import {levelSurfaces} from '../dist/render-surfaces.js';
import {batchParkSurfaces} from '../dist/park-batches.js';
import {nyVisibilityPartitions} from '../dist/ny-hydrants.js';
import {ParkGapRules} from '../dist/park-gap-rules.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+n+'.json',import.meta.url))),world=read('ny-city'),subway=read('ny-subway'),hydrants=read('ny-hydrants'),data=read('ny-city-gaps'),partitions=nyVisibilityPartitions(subway,hydrants,world.objects).byObject,surfaces=levelSurfaces(world.meshes,{partitions}),baseline=Object.fromEntries(Object.entries(HD_ATLAS_REGIONS).filter(([,r])=>! /ny-city-hd-(?:09|1[0-2])\.png$/.test(r.path)));
const rows=[];for(const [label,regions] of [['before',baseline],['after',HD_ATLAS_REGIONS]]){
 const groups=batchParkSurfaces(surfaces,regions),rules=new ParkGapRules({...data,subway,hydrants},world.collision),visible=()=>groups.filter(g=>!world.objects.some(o=>partitions.get(o.index)===g.partition&&rules.environment.hidden.has(o.index))).length,initialVisible=visible();
 for(const c of hydrants.contacts)rules.pulse(c.node);for(let i=0;i<10;i++)rules.step(1/30,{from:[0,0,0],to:[0,0,0],state:0});
 rows.push({label,groups:groups.length,initialVisible,hydrantsOpenVisible:visible(),triangles:groups.reduce((s,g)=>s+g.positions.length/9,0)});
}
if(rows[0].triangles!==rows[1].triangles)throw Error('Source triangles changed');
const report={method:'Static original NY world geometry with current subway/hydrant visibility cohorts. Excludes dynamic objects, skaters, other passes and driver/GPU. Candidate batches, not FPS.',rows};
fs.writeFileSync(new URL('ny-hd-batching-286.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
