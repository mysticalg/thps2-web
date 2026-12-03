import fs from 'node:fs';import crypto from 'node:crypto';import os from 'node:os';
import {World} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {ArcadeCamera} from '../dist/arcade-camera.js';import {SkatingCameraRig,resolveCameraVisibility} from '../dist/skating-camera.js';import {CameraOrbit} from '../dist/camera-orbit.js';import {CameraViews,viewHeading} from '../dist/camera-views.js';
const dist=new URL('../dist/',import.meta.url),scene=fs.readFileSync(new URL('assets/marseille.json',dist)),world=new World(JSON.parse(scene).collision),version=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url))).version,contexts=[];
for(const index of [3847,4339,3616,4448])for(const sign of [-1,1]){const f=world.faces[index],up=f.supportNormal.clone(),along=new Vector3(up.z,0,-up.x).normalize().multiplyScalar(sign),start=f.triangle.getMidpoint(new Vector3()).addScaledVector(up,.489),heading=Math.atan2(along.x,along.z);contexts.push({index,sign,up,heading,velocity:along.clone().multiplyScalar(12),poses:Array.from({length:120},(_,i)=>start.clone().addScaledVector(along,i/60*12))});}
function run(kind,cycles=1,validate=false){let nativeCasts=0,visibleCasts=0,frames=0,invalid=0;const began=process.cpuUsage();
 for(let cycle=0;cycle<cycles;cycle++)for(const c of contexts){const rig=new SkatingCameraRig(),free=new ArcadeCamera(),orbit=new CameraOrbit(),views=new CameraViews();free.reset(c.heading);if(kind==='free')views.toggle();
  const cast=(a,b)=>{nativeCasts++;return world.cameraHit(a,b);},visible=(a,b)=>{visibleCasts++;return world.cameraBlocker(a,b);};
  for(const [frame,p] of c.poses.entries()){
   if(kind==='toggle'&&frame>0&&frame%30===0){views.toggle();if(views.mode==='free')free.reset(viewHeading(views.last.quaternion,c.heading));orbit.reset();}
   if(kind!=='previous-free')for(let tick=0;tick<2;tick++)rig.step(p,c.heading,{dt:1/120,up:c.up,velocity:c.velocity,grounded:true,cast,canTilt:(a,b)=>cast(a,b)>=a.distanceTo(b)});
   const isFree=kind==='previous-free'||views.mode==='free',blending=views.blending;
   let view=isFree?free.follow(p,1/60,false,orbit,visible):orbit.apply(rig.frame(true),p);
   if(kind!=='previous-free'){view=views.apply(view,p,1/60);if(!isFree||blending)view=resolveCameraVisibility(view,p,visible);views.record(view,p);}
   if(validate&&(![...view.camera.toArray(),...view.quaternion.toArray()].every(Number.isFinite)||Math.abs(view.quaternion.length()-1)>1e-6))invalid++;
   frames++;
  }
 }
 const used=process.cpuUsage(began);return {cpuMsPerFrame:(used.user+used.system)/1000/frames,frames,nativeCastsPerFrame:nativeCasts/frames,visibleCastsPerFrame:visibleCasts/frames,invalid};
}
const kinds=['previous-free','free','chase','toggle'],samples=Object.fromEntries(kinds.map(k=>[k,[]]));for(let repeat=0;repeat<5;repeat++)for(const kind of repeat%2?[...kinds].reverse():kinds){const r=run(kind,4);if(repeat>=2)samples[kind].push(r.cpuMsPerFrame);}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex'),report={version,cpu:os.cpus()[0].model,node:process.version,method:'CPU process time, two warm and three measured alternating-order passes per mode, four repetitions of eight two-second authored-face pose sequences. Poses travel synthetic straight lines at 12m/s; these are not physics routes. Native chase advances at120Hz, free framing at60Hz. Previous-free skips the chase rig as the prior runtime did; the new free mode keeps it warm. Toggle switches every0.5s. Includes collision queries, interpolation and final visibility; excludes scene construction, physics, skins, rendering, GPU, shadows, textures, audio and multiplayer. Not FPS or controller acceptance.',sourceHashConvention:'UTF-8 with LF line endings',sourceSha256:Object.fromEntries(['game.js','camera-views.js','control-profiles.js','skating-camera.js','arcade-camera.js','camera-orbit.js'].map(n=>[n,sha(fs.readFileSync(new URL(n,dist),'utf8').replace(/\r\n/g,'\n'))])),sceneSha256:sha(scene),results:Object.fromEntries(kinds.map(k=>[k,{...run(k,1,true),samples:samples[k],median:[...samples[k]].sort((a,b)=>a-b)[1]}]))};
if(Object.values(report.results).some(r=>r.invalid))throw Error('Invalid camera output');fs.writeFileSync(new URL('camera-views-cpu-'+version+'.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
