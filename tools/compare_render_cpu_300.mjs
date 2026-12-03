// Paired CPU-only benchmark, requires the published baseline Git object locally.
import fs from 'node:fs';import os from 'node:os';import {execFileSync} from 'node:child_process';import crypto from 'node:crypto';
import * as T from '../dist/vendor/three.module.js';import {World} from '../dist/physics.js';import {PosedSkaterShadow} from '../dist/posed-shadows.js';import {samplePose,skinSkater} from '../dist/skater-pose.js';
const baseline='006b37dacf78ee7808b20af78e1da017165f6f73',root=new URL('../dist/',import.meta.url),read=name=>JSON.parse(fs.readFileSync(new URL('assets/'+name,root))),source=name=>fs.readFileSync(new URL(name,root)),digest=b=>crypto.createHash('sha256').update(b).digest('hex');
async function original(name){const code=execFileSync('git',['show',baseline+':dist/'+name],{encoding:'utf8'}).replaceAll("from './","from '"+root.href);return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));}
const oldPhysics=await original('physics.js'),oldShadow=await original('posed-shadows.js'),worlds=[new oldPhysics.World(read('marseille.json').collision),new World(read('marseille.json').collision)],classes=[oldShadow.PosedSkaterShadow,PosedSkaterShadow],model=read('skater.json'),rig=read('skater-animation-rig.json'),clip=read('animations.json').clips.find(c=>c.name==='ride'),group=new T.Group(),meshes=model.meshes.map(m=>{const mesh=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(m.positions.map(v=>v/80),3)));group.add(mesh);return mesh;});
const stats=a=>{a.sort((a,b)=>a-b);return {median:a[a.length>>1],p95:a[Math.floor(a.length*.95)]};},results={};
for(const [name,height] of [['shadow.grounded',4.2],['shadow.high-air',55.2]]){
 group.position.set(48.4,height,-4.6);const shadows=classes.map(C=>new C()),samples=[[],[]];
 for(let i=0;i<100;i++){skinSkater(meshes,rig,samplePose(clip,i/30,true));for(const index of i%2?[1,0]:[0,1]){const start=performance.now();shadows[index].update(worlds[index],meshes,null,1);if(i>=40)samples[index].push(performance.now()-start);}if(shadows[0].geometry.drawRange.count!==shadows[1].geometry.drawRange.count)throw Error('Projection changed');}
 results[name]={unit:'ms/update',baseline:stats(samples[0]),candidate:stats(samples[1]),triangles:shadows[1].geometry.drawRange.count/3};for(const s of shadows)s.dispose();
}
for(const [name,a,b] of [['camera.near',[48.4,6,-4.6],[42,7,-14]],['camera.wide-air',[48.4,55,-4.6],[-60,12,80]]]){
 const samples=[[],[]];for(let i=0;i<100;i++){const from=new T.Vector3(...a).add(new T.Vector3(i*.003,0,0)),to=new T.Vector3(...b);for(const index of i%2?[1,0]:[0,1]){const start=performance.now();for(let j=0;j<20;j++){worlds[index].cameraHit(from,to);worlds[index].cameraBlocker(from,to);}if(i>=40)samples[index].push((performance.now()-start)/40);}}
 results[name]={unit:'ms/ray',baseline:stats(samples[0]),candidate:stats(samples[1])};
}
// Actual60Hz render schedule, with the published20/10Hz throttles versus local every-frame projection.
for(const [name,height,interval] of [['cadence.grounded-auto',4.2,.05],['cadence.air-auto',55.2,.05],['cadence.air-performance',55.2,.1]]){
 group.position.set(48.4,height,-4.6);const shadows=[new classes[0]({interval}),new classes[1]()],costs=[[],[]],updates=[0,0];
 for(let i=0;i<240;i++){group.position.x=48.4+i*.002;skinSkater(meshes,rig,samplePose(clip,i/60,true));for(const index of i%2?[1,0]:[0,1]){const before=shadows[index].geometry.attributes.position.version,start=performance.now();shadows[index].update(worlds[index],meshes,null,1/60);const elapsed=performance.now()-start;if(i>=60){costs[index].push(elapsed);if(shadows[index].geometry.attributes.position.version!==before)updates[index]++;}}}
 const row=a=>({...stats(a),mean:a.reduce((s,v)=>s+v,0)/a.length});results[name]={unit:'ms/rendered-frame',baseline:row(costs[0]),candidate:row(costs[1]),updatesIn180Frames:updates};for(const shadow of shadows)shadow.dispose();
}
for(const r of Object.values(results))r.medianReductionPercent=100*(1-r.candidate.median/r.baseline.median);
const report={evidence:'CPU geometry timings, not browser/GPU FPS',method:'Same process, actual Marseille collision and skinned Hawk; alternating order;per-update:40 warmup/60 recorded pairs; cadence:60 warmup/180 recorded rendered frames at60Hz',baselineCommit:baseline,candidatePhysicsSha256:digest(source('physics.js')),candidateShadowSha256:digest(source('posed-shadows.js')),node:process.version,cpu:os.cpus()[0].model,platform:process.platform,powerState:'not controlled',results};if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
