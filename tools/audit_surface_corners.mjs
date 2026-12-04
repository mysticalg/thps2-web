// Bounded joined-wall and CPU audit. No live renderer or GPU FPS.
import fs from 'node:fs';import os from 'node:os';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';import {performance} from 'node:perf_hooks';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3 as V} from '../dist/vendor/three.module.js';
const root=new URL('../',import.meta.url),dist=new URL('dist/',root),baseline='87832a0ef64bf95400ff434816612de8737c5200',git=p=>execFileSync('git',['show',baseline+':dist/'+p],{cwd:root,encoding:'utf8'}),data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const oldFall=data(git('fall-line.js').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,dist).href+"'")),old=await import(data(git('physics.js').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+(p.split('?')[0]==='./fall-line.js'?oldFall:new URL(p,dist).href)+"'")));
import {joinedWalls} from '../tests/helpers/joined-walls.mjs';
const rows=[],versions=[['published125',old],['candidate126',{World,SkaterPhysics}]];
for(const degrees of [15,30,60,90])for(const hz of [30,60,120])for(const side of [-1,1])for(const sign of [-1,1])for(const absolute of [false,true])for(const mirrored of [false,true]){
 const setup=joinedWalls(degrees,sign),pair=[];
 for(const [name,module] of versions){const p=new module.SkaterPhysics(new module.World(setup.faces));p.velocity.set(0,0,10*sign);p.stanceMirrored=mirrored;p.beginWallRide({point:new V(0,10,-.8*sign),normal:new V(side,0,0),face:p.world.faces[0]});let maxUpAngle=0,retained=0,touched=false;const begin=performance.now();
  for(let i=0;i<Math.round(hz*.7);i++){const up=p.wallrideSteering.up?.clone()??p.normal.clone();p.step(1/hz,{absolute});if(!p.position.toArray().every(Number.isFinite)||!p.velocity.toArray().every(Number.isFinite))throw Error('Nonfinite route');if(!p.wallride)break;retained++;touched||=p.normal.dot(setup.normal.clone().multiplyScalar(side))>.99;maxUpAngle=Math.max(maxUpAngle,up.angleTo(p.wallrideSteering.up??p.normal));}
  pair.push({name,retained,frames:Math.round(hz*.7),touched,maxUpDegrees:maxUpAngle*180/Math.PI,routeMs:performance.now()-begin,endpoint:p.position.toArray()});
 }
 rows.push({degrees,hz,side,sign,absolute,mirrored,versions:pair});
}
const summary=versions.map(([name],index)=>({name,routes:rows.length,retained:rows.filter(r=>r.versions[index].retained===r.versions[index].frames).length,retainedUpTo60:rows.filter(r=>r.degrees<=60&&r.versions[index].retained===r.versions[index].frames).length,maxUpDegrees:Math.max(...rows.filter(r=>r.degrees<=60).map(r=>r.versions[index].maxUpDegrees))}));
const report={baseline,node:process.version,cpu:os.cpus()[0].model,method:'Synthetic adjoining vertical walls at15/30/60/90 degrees; both sides, travel signs, input profiles, stances and30/60/120Hz. Each starts0.8m before the join at10m/s and runs0.7s. Square outer corners may lack an intersecting next face and must release. This is bounded source-shaped collision/pose behavior, not every authored park route or browser FPS. Baseline freezes physics.js and fall-line.js Git blobs; other helper arithmetic is shared unchanged current code.',summary,rows,sha256:Object.fromEntries(['physics.js','fall-line.js','surface-frame.js'].map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(new URL(p,dist))).digest('hex')]))};
fs.writeFileSync(new URL('surface-corners-0.2.126.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({summary,failedUpTo60:rows.filter(r=>r.degrees<=60&&r.versions[1].retained!==r.versions[1].frames).slice(0,4)}));
if(summary[1].retainedUpTo60!==rows.filter(r=>r.degrees<=60).length)process.exitCode=1;
