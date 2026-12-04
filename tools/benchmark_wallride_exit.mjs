// CPU-only paired physics workload. Does not measure rendered FPS.
import fs from 'node:fs';import os from 'node:os';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';import {performance} from 'node:perf_hooks';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const root=new URL('../',import.meta.url),dist=new URL('dist/',root),baseline='65ad1fc406d92689419d8b8b0d200edd06723304',git=p=>execFileSync('git',['show',baseline+':dist/'+p],{cwd:root,encoding:'utf8'}),data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const oldFall=data(git('fall-line.js').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,dist).href+"'")),old=await import(data(git('physics.js').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+(p.split('?')[0]==='./fall-line.js'?oldFall:new URL(p,dist).href)+"'")));
const map=JSON.parse(fs.readFileSync(new URL('assets/marseille.json',dist))),players=[new old.SkaterPhysics(new old.World(map.collision)),new SkaterPhysics(new World(map.collision))],rows=[];
function run(p,route,mirrored){
 p.respawn(new Vector3(29.3458333333,3.3975,6.6916666667),0);p.stanceMirrored=mirrored;
 if(route==='wallride'){p.position.set(3.5625,12.4041666667-34.32/80,-17.3875-.8);p.velocity.set(-10,4,4);p.heading=Math.atan2(-10,4);p.grounded=false;p.airtime=.3;p.jumpLock=0;}
 else if(route==='free-air'){p.position.set(0,300,0);p.velocity.set(7,12,10);p.grounded=false;}
 else {p.speed=10;p.velocity.set(0,0,10);}
 let riding=0,entered=0;const positions=[],begin=performance.now();
 for(let tick=0;tick<240;tick++){p.events.length=0;p.step(1/120,{grind:route==='wallride',turn:route==='carve'?Math.sin(tick/30):0});riding+=!!p.wallride;entered+=p.events.filter(e=>e==='wallride-start').length;positions.push([...p.position.toArray(),...p.velocity.toArray()]);}
 const msPerStep=(performance.now()-begin)/240;assertFinite(positions);return {msPerStep,riding,entered,endpoint:p.position.toArray(),trajectorySha256:crypto.createHash('sha256').update(JSON.stringify(positions)).digest('hex')};
}
function assertFinite(rows){if(!rows.flat().every(Number.isFinite))throw Error('Nonfinite route');}
const stats=a=>{a.sort((a,b)=>a-b);return {medianRouteAverageMs:a[a.length>>1],maxRouteAverageMs:a.at(-1)};};
for(const route of ['coast','carve','free-air','wallride'])for(const mirrored of [false,true]){
 const times=[[],[]];let pair;
 for(let batch=0;batch<8;batch++){pair=[];for(const n of batch%2?[1,0]:[0,1]){pair[n]=run(players[n],route,mirrored);if(batch>=2)times[n].push(pair[n].msPerStep);}if(route!=='wallride'&&pair[0].trajectorySha256!==pair[1].trajectorySha256)throw Error('Unrelated trajectory changed: '+route);}
 if(route==='wallride'&&pair.some(p=>!p.entered||!p.riding))throw Error('Wallride workload never entered state');
 rows.push({route,mirrored,baseline:{...pair[0],timing:stats(times[0])},candidate:{...pair[1],timing:stats(times[1])}});
}
const report={method:'CPU only, actual Marseille collision, four routes x two stances; eight alternating pairs of240 steps at120Hz; first two warm pairs omitted. Includes state/collision and trajectory collection, excludes construction, camera, skinning, shadows, audio, network, renderer and GPU. Route averages are not FPS or peak latency. Ground/free-air trajectories must remain byte-identical; wallride trajectories intentionally change. Baseline physics.js and fall-line.js are frozen exact Git blobs; other imported helper arithmetic is unchanged current code. Power state uncontrolled.',baselineCommit:baseline,node:process.version,cpu:os.cpus()[0].model,sourceSha256:Object.fromEntries(['physics.js','wallride-entry.js','wallride-motion.js','wallride-surface.js','fall-line.js','surface-frame.js','native-air-frame.js','skater-orientation.js','wallride-exit.js'].map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(new URL(n,dist))).digest('hex')])),stepsPerVersion:8*8*240,rows};
fs.writeFileSync(new URL('wallride-exit-cpu-0.2.128.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({contexts:rows.length,stepsPerVersion:report.stepsPerVersion,rows:rows.map(r=>({route:r.route,mirrored:r.mirrored,old:r.baseline.timing,new:r.candidate.timing,riding:r.candidate.riding}))}));
