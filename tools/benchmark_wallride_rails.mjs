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

const root=new URL('../',import.meta.url),dist=new URL('dist/',root),read=p=>JSON.parse(fs.readFileSync(new URL('assets/'+p,dist)));
const baseline='27e00b188ea92cdd4aa2d921599130dbcff20867';
const source=execFileSync('git',['show',baseline+':dist/physics.js'],{cwd:root,encoding:'utf8'}).replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,dist).href+"'");
const old=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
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
const versions=[['published120',old],['candidate121',{World,SkaterPhysics}]],report={baseline,cpu:os.cpus()[0].model,node:process.version,method:'Select native Marseille rail midpoints 0.2m above a permitted near-vertical wall, validate actual body support on both sides, then test both input profiles, both travel signs, both mirrored stances and30/60/120Hz. One supported wallride step with held Grind; no live scene renderer, audio or GPU. Not all approaches or all maps.',targets:targets.length,versions:[]};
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

// Identical supported trajectories with all original rails well outside reach.
// Input-held and input-released routes quantify the added query separately.
const face=(a,b,c)=>({a:a.map(x=>x*80),b:b.map(x=>x*80),c:c.map(x=>x*80),surface:256}),farWall=[face([200,-50,100],[200,50,100],[200,50,300]),face([200,-50,100],[200,50,300],[200,-50,300])];
const traces=new Map();report.cpu=[];
for(const held of [false,true])for(const [name,module] of versions){
 const farWorld=new module.World(farWall),run=()=>{
  const p=new module.SkaterPhysics(farWorld,rails);p.velocity.set(0,0,12);p.beginWallRide({point:new V(200,30,200),normal:new V(1,0,0),face:farWorld.faces[0]});
  const rows=[];for(let i=0;i<240;i++){p.step(1/120,{grind:held});rows.push([...p.position.toArray(),...p.velocity.toArray(),Number(!!p.wallride),Number(!!p.grind)]);}return rows;
 };
 run();run();const cpu=process.cpuUsage(),start=performance.now();let rows;for(let n=0;n<12;n++)rows=run();const elapsed=process.cpuUsage(cpu),hash=crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');traces.set(name+held,hash);
 report.cpu.push({name,held,steps:2880,cpuMsPerStep:(elapsed.user+elapsed.system)/1000/2880,wallMsPerStep:(performance.now()-start)/2880,trajectoryHash:hash});
}
report.unrelatedTrajectoriesMatch=[false,true].every(held=>traces.get('published120'+held)===traces.get('candidate121'+held));
report.sha256=Object.fromEntries(['physics.js','rail-contact.js'].map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(new URL(p,dist))).digest('hex')]));
fs.writeFileSync(new URL('wallride-rails-0.2.121.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,versions:report.versions.map(({rows,...row})=>row)}));
if(!report.unrelatedTrajectoriesMatch||report.versions[1].caught!==report.versions[1].routes||report.versions[1].sameChain!==report.versions[1].routes)process.exitCode=1;
