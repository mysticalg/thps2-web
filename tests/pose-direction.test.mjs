import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';import {World,SkaterPhysics} from '../dist/physics.js';import {samplePose,skinSkater} from '../dist/skater-pose.js';import {skaterOrientation} from '../dist/skater-orientation.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../dist/'+p,import.meta.url))),roster=read('assets/characters.json'),clips=read('assets/animations-all.json').clips;
function bodyOffset(character,clip,frame){
 const model=read(character.model),rig=read(character.rig),meshes=model.meshes.map(m=>({geometry:new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(m.positions,3))}));
 skinSkater(meshes,rig,samplePose(clips.find(c=>c.index===clip),frame/30,false));
 const centre=joint=>{const sum=new T.Vector3();let count=0;for(let m=0;m<meshes.length;m++)for(let v=0;v<rig.meshes[m].joints.length;v++)if(rig.meshes[m].joints[v]===joint){sum.add(new T.Vector3().fromBufferAttribute(meshes[m].geometry.attributes.position,v));count++;}assert(count);return sum.divideScalar(count);};
 const result=centre(15).sub(centre(16));for(const m of meshes)m.geometry.dispose();return result;
}
const floor=[{a:[-80000,0,-80000],b:[80000,0,80000],c:[80000,0,-80000]},{a:[-80000,0,-80000],b:[-80000,0,80000],c:[80000,0,80000]}];
test('all twelve skaters lean toward their actual turn centre in both stances, crouched and slowly reversing',()=>{
 for(const mirrored of [false,true])for(const crouch of [false,true])for(const turn of [-1,1])for(const speed of [10,-1.5]){
  const p=new SkaterPhysics(new World(floor));p.respawn(new T.Vector3(),0);p.speed=speed;p.velocity.set(0,0,speed);p.stanceMirrored=mirrored;
  for(let i=0;i<72;i++)p.step(1/120,{turn,crouch});
  const before=p.velocity.clone().normalize();p.step(1/120,{turn,crouch});const inward=p.velocity.clone().normalize().sub(before).normalize(),q=skaterOrientation(p.normal,p.heading);
  assert(p.leanPose.active);for(const c of roster){const lean=bodyOffset(c,p.leanPose.clip,p.leanPose.frame).sub(bodyOffset(c,crouch?8:0,crouch?19:0));if(mirrored)lean.x*=-1;lean.applyQuaternion(q);assert(lean.dot(inward)>.01,JSON.stringify({character:c.id,mirrored,crouch,turn,speed,clip:p.leanPose.clip,inward:inward.toArray(),lean:lean.toArray()}));}
 }
});
test('wallride poses keep every skater above their board on either wall side and in either stance',()=>{
 for(const mirrored of [false,true])for(const direction of [-1,1])for(const angle of [0,.7,Math.PI/2,Math.PI]){
  const normal=new T.Vector3(Math.cos(angle),0,Math.sin(angle)),travel=new T.Vector3().crossVectors(new T.Vector3(0,1,0),normal).multiplyScalar(direction),p=new SkaterPhysics(new World([]));p.velocity.copy(travel).multiplyScalar(10);p.stanceMirrored=mirrored;p.beginWallRide({normal,point:new T.Vector3(),face:{}});
  const clip=clips.find(c=>c.name===p.wallride.clip),q=skaterOrientation(normal,p.heading);
  for(const c of roster){const offset=bodyOffset(c,clip.index,8);if(mirrored)offset.x*=-1;offset.applyQuaternion(q);assert(offset.y>.5,JSON.stringify({character:c.id,mirrored,direction,angle,clip:clip.index,height:offset.y}));}
 }
});
