// CPU-only repeatable geometry workload. This does not measure browser/GPU FPS.
import fs from 'node:fs';import os from 'node:os';import crypto from 'node:crypto';
import * as T from '../dist/vendor/three.module.js';import {World} from '../dist/physics.js';import {PosedSkaterShadow} from '../dist/posed-shadows.js';import {samplePose,skinSkater} from '../dist/skater-pose.js';
const load=name=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+name,import.meta.url))),world=new World(load('marseille.json').collision),model=load('skater.json'),rig=load('skater-animation-rig.json'),clip=load('animations.json').clips.find(c=>c.name==='ride'),group=new T.Group(),meshes=model.meshes.map(m=>{const o=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(m.positions.map(v=>v/80),3)));group.add(o);return o;});
const stats=values=>{values.sort((a,b)=>a-b);return {median:values[Math.floor(values.length*.5)],p95:values[Math.floor(values.length*.95)],min:values[0],max:values.at(-1)};},results={};
for(const [name,height] of [['grounded',4.2],['high-air',55.2]]){
 group.position.set(48.4,height,-4.6);const shadow=new PosedSkaterShadow(),samples=[];
 for(let i=0;i<36;i++){skinSkater(meshes,rig,samplePose(clip,i/30,true));const start=performance.now();shadow.update(world,meshes,null,1);if(i>=8)samples.push(performance.now()-start);}
 results['shadow.'+name]={unit:'ms/update',...stats(samples),triangles:shadow.geometry.drawRange.count/3};shadow.dispose();
}
for(const [name,a,b] of [['near-camera',[48.4,6,-4.6],[42,7,-14]],['wide-air-camera',[48.4,55,-4.6],[-60,12,80]]]){
 const samples=[];
 for(let i=0;i<36;i++){const from=new T.Vector3(...a).add(new T.Vector3(i*.003,0,0)),to=new T.Vector3(...b),start=performance.now();for(let j=0;j<40;j++){world.cameraHit(from,to);world.cameraBlocker(from,to);}if(i>=8)samples.push((performance.now()-start)/80);}
 results[name]={unit:'ms/ray',...stats(samples)};
}
const report={kind:'CPU geometry timing, not browser/GPU frame-rate evidence',node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model,powerState:'not controlled',instrumentation:'performance.now; eight warmups, twenty-eight samples; shadow actual skinned meshes, camera80 rays/sample',physicsSha256:crypto.createHash('sha256').update(fs.readFileSync(new URL('../dist/physics.js',import.meta.url))).digest('hex'),results};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
