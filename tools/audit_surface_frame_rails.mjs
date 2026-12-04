// Bounded state-5 routes and CPU measurements; no browser, rendering or FPS.
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {World,SkaterPhysics} from '../dist/physics.js';
import {Vector3 as V} from '../dist/vendor/three.module.js';
import {cachedRampGeometry} from '../dist/curved-ramps.js';
import {buildRailSegments} from '../dist/rails.js';
import {ControlProfile} from '../dist/control-profiles.js';

const root=new URL('../',import.meta.url),dist=new URL('dist/',root),baseline='87832a0ef64bf95400ff434816612de8737c5200',git=p=>execFileSync('git',['show',baseline+':dist/'+p],{cwd:root,encoding:'utf8'}),data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const oldFall=data(git('fall-line.js').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,dist).href+"'")),old=await import(data(git('physics.js').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+(p.split('?')[0]==='./fall-line.js'?oldFall:new URL(p,dist).href)+"'")));
const read=p=>JSON.parse(fs.readFileSync(new URL('assets/'+p,dist)));
const rounded=cachedRampGeometry(read('marseille.json'),read('marseille-curved.json')),world=new World(rounded.collision),rails=rounded.curve.rails(buildRailSegments(read('marseille-triggers.json').rails));
const walls=world.faces.filter(f=>(f.surface&256)&&!(f.surface&128)&&Math.abs(f.normal.y)<.1),targets=[];
for(const rail of rails){
 if(rail.a.y< -40)continue;
 const point=rail.a.clone().lerp(rail.b,.5).add(new V(0,-.2,0)),tangent=rail.b.clone().sub(rail.a).normalize();
 if(Math.abs(tangent.y)>.2)continue;
 for(const face of walls){
  if(face.triangle.closestPointToPoint(point,new V()).distanceTo(point)>.05)continue;
  for(const side of [-1,1]){
   const normal=face.normal.clone().multiplyScalar(side),support=world.wallrideSupport(point.clone().addScaledVector(normal,.375),normal);
   if(!support||support.face!==face&&!(support.face.surface&256))continue;
   targets.push({rail,point,tangent,normal,face});
  }
  break;
 }
}
const versions=[['published125',old],['candidate126',{World,SkaterPhysics}]],report={baseline,cpu:os.cpus()[0].model,node:process.version,method:'Select native Marseille rail midpoints 0.2m above a permitted near-vertical wall, validate actual body support on both sides, then test both input profiles, both travel signs, both mirrored stances and30/60/120Hz. One supported wallride step with held Grind; no live scene renderer, audio or GPU. Not all approaches or all maps. Baseline freezes both physics.js and fall-line.js; other helper arithmetic is unchanged.',targets:targets.length,versions:[]};
for(const [name,module] of versions){
 const rows=[];
 for(const target of targets)for(const mode of ['traditional','720'])for(const sign of [-1,1])for(const mirrored of [false,true])for(const hz of [30,60,120]){
  const {rail,point,tangent,normal,face}=target,p=new module.SkaterPhysics(world,rails),profile=new ControlProfile(mode),pad={axes:[0,0,0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===3}))};
  p.velocity.copy(tangent).multiplyScalar(sign*12).add(new V(0,2,0));p.stanceMirrored=mirrored;p.beginWallRide({point,normal,face});p.events.length=0;
  p.step(1/hz,profile.read({pad,heading:p.heading,reference:p.heading,grounded:false}));
  rows.push({target:rail.id,chain:rail.chain,normal:normal.toArray(),mode,sign,mirrored,hz,caught:!!p.grind,sameChain:p.grind?.rail.chain===rail.chain,wallride:!!p.wallride,events:p.events});
 }
 report.versions.push({name,routes:rows.length,caught:rows.filter(r=>r.caught).length,sameChain:rows.filter(r=>r.sameChain).length,rows});
}

report.sha256=Object.fromEntries(['physics.js','fall-line.js'].map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(new URL(p,dist))).digest('hex')]));
fs.writeFileSync(new URL('surface-frame-rails-0.2.126.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,versions:report.versions.map(({rows,...row})=>row)}));
if(report.versions.some(v=>v.caught!==v.routes||v.sameChain!==v.routes))process.exitCode=1;
