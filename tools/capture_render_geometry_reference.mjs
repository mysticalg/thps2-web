// Freeze the published0.2.60 ray/projection results before acceleration changes.
// Sources come from an explicit Git object, never the candidate implementation.
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import crypto from 'node:crypto';
import * as T from '../dist/vendor/three.module.js';import {samplePose,skinSkater} from '../dist/skater-pose.js';
const commit='0e85291519b7167a8140b951d1c33c832c751e56',root=new URL('../dist/',import.meta.url),read=name=>JSON.parse(fs.readFileSync(new URL('assets/'+name,root))),hash=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
async function original(path){const source=execFileSync('git',['show',commit+':dist/'+path],{encoding:'utf8'}).replaceAll("from './","from '"+root.href);return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));}
const {World}=await original('physics.js'),{PosedSkaterShadow}=await original('posed-shadows.js'),clips=read('animations.json').clips,rig=read('skater-animation-rig.json'),model=read('skater.json'),shadows=[];
for(const c of [
 {name:'ground',position:[48.4,4.2,-4.6],clip:'ride',time:.3},
 {name:'high-air',position:[48.4,55.2,-4.6],clip:'ollie',time:.2},
 {name:'bowl',position:[-49.12,10,61.7],clip:'indy',time:.4},
 {name:'lamp',position:[48.4,4.2,-4.6],clip:'ride',time:.3,light:[48,11,0]},
 {name:'mirrored-lamp',position:[48.4,8.2,-4.6],clip:'kickflip',time:.2,light:[48,15,0],mirror:true}
]){
 const group=new T.Group();group.position.fromArray(c.position);group.scale.x=c.mirror?-1:1;const meshes=model.meshes.map(m=>{const mesh=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(m.positions.map(v=>v/80),3)).setAttribute('uv',new T.Float32BufferAttribute(m.uvs,2)));group.add(mesh);return mesh;}),s=new PosedSkaterShadow(),world=new World(read('marseille.json').collision);skinSkater(meshes,rig,samplePose(clips.find(p=>p.name===c.clip),c.time,false));s.update(world,meshes,c.light?{position:new T.Vector3(...c.light)}:null,1);const count=s.geometry.drawRange.count;
 shadows.push({...c,count,positions:hash(s.geometry.attributes.position.array.subarray(0,count*3)),uvs:hash(s.geometry.attributes.uv.array.subarray(0,count*2))});s.dispose();
}
let seed=261;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},cameras=[];
for(const map of ['marseille','hangar','school-ii','skate-heaven']){
 const data=read(map+'.json'),world=new World(data.collision.map(f=>({...f,source:map}))),cases=[],bounds=data.bounds.map(a=>a.map(v=>v/80));
 const vec=()=>new T.Vector3(...[0,1,2].map(i=>bounds[0][i]+random()*(bounds[1][i]-bounds[0][i])+ (i===1?5:0)));
 for(let i=0;i<48;i++){let from=vec(),to=vec();if(i<16){const f=world.faces[Math.floor(random()*world.faces.length)],middle=f.triangle.getMidpoint(new T.Vector3());from=middle.clone().addScaledVector(f.normal,4);to=middle.clone().addScaledVector(f.normal,-4);}const hit=world.cameraBlocker(from,to),distance=world.cameraHit(from,to);cases.push({from:from.toArray(),to:to.toArray(),distance:Number.isFinite(distance)?distance:null,blocker:hit?{point:hit.point.toArray(),distance:hit.distance}:null});}
 cameras.push({map,cases});
}
fs.writeFileSync(new URL('../tests/render-geometry-reference.json',import.meta.url),JSON.stringify({sourceCommit:commit,method:'Frozen published implementation; actual original collision and skinned meshes',shadows,cameras},null,2)+'\n');console.log('Captured',shadows.length,'silhouettes and',cameras.reduce((n,c)=>n+c.cases.length,0),'camera rays');
