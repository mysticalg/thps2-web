import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,SkaterPhysics} from '../dist/physics.js';import {roundRampGeometry} from '../dist/curved-ramps.js';import {Vector3} from '../dist/vendor/three.module.js';import {ControlProfile} from '../dist/control-profiles.js';import {marseilleRollStarts} from './helpers/marseille-roll-starts.mjs';
const face=(a,b,c,object=1)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32,object});
test('720 held point roll-ins stay on96 Marseille rims at four speeds and three approach angles without kicking',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(roundRampGeometry(data).collision),starts=marseilleRollStarts(data);assert.equal(starts.length,96);let cases=0;
 for(const {object,mid,start,inward} of starts)for(const speed of [6,12,24,32])for(const angle of [0,-.35,.35]){
  const heading=Math.atan2(inward.x,inward.z)+angle,p=new SkaterPhysics(world),controls=new ControlProfile('720'),pad={axes:[0,-1,0,0],buttons:[]};p.respawn(start,heading);p.speed=speed;p.velocity.set(Math.sin(heading)*speed,0,Math.cos(heading)*speed);p.jumpLock=0;let drop=0;
  for(let tick=0;tick<120&&drop<.7;tick++){const before=p.position.clone(),v=p.velocity.length();p.step(1/120,controls.read({pad,heading:p.heading,reference:heading,grounded:p.grounded}));const tag=[object,speed,angle,tick].join('/');assert(p.grounded,'wheels stay supported '+tag);assert(!p.vertGuide,'roll-in is not a guided air '+tag);assert.equal(p.kick.playback,null);assert(p.position.distanceTo(before)<v/120+.1,'no downward teleport '+tag);drop=Math.max(drop,mid.y-p.position.y);}
  assert(drop>.1,'must actually descend '+[object,speed,angle].join('/'));cases++;
 }assert.equal(cases,1152);
});
test('a true platform gap and disabled support still release instead of becoming magnetic roll contact',()=>{
 for(const gap of [.1,.5]){const w=new World([face([-10,5,-10],[10,5,0],[10,5,-10]),face([-10,5,-10],[-10,5,0],[10,5,0]),face([-10,4,gap],[10,0,gap+2],[10,4,gap]),face([-10,4,gap],[-10,0,gap+2],[10,0,gap+2])]),p=new SkaterPhysics(w);p.respawn(new Vector3(0,5.06,-.04),0);p.speed=10;p.velocity.set(0,0,10);p.step(1/120,{absolute:true,aimHeading:0,roll:true});assert(!p.grounded);}
 const w=new World([face([-10,0,-10],[10,0,10],[10,0,-10]),face([-10,0,-10],[-10,0,10],[10,0,10])]),p=new SkaterPhysics(w);p.respawn(new Vector3(0,.06,0),0);w.disable('hangar',1);p.step(1/120,{absolute:true,aimHeading:0,roll:true});assert(!p.grounded,'removed scenery cannot keep supporting a held direction');
});


test('held pointing cannot turn an ordinary building wall into a magnetic ramp',()=>{
 const floor=[face([-10,0,-10],[10,0,0],[10,0,-10]),face([-10,0,-10],[-10,0,0],[10,0,0])].map(f=>({...f,surface:0})),walls=[face([-10,0,0],[10,4,0],[10,0,0],2),face([-10,0,0],[-10,4,0],[10,4,0],2)].map(f=>({...f,surface:0})),p=new SkaterPhysics(new World([...floor,...walls]));p.respawn(new Vector3(0,.06,-.3),0);p.speed=6;p.velocity.set(0,0,6);for(let i=0;i<120;i++){p.step(1/120,{absolute:true,aimHeading:0,roll:true});assert(p.position.y<.1);assert(!p.wallride);}
});


test('downhill drift during a held Traditional push cannot turn the board without steering input',()=>{
 const slope=[face([-40,-4,-40],[40,4,40],[40,4,-40]),face([-40,-4,-40],[-40,-4,40],[40,4,40])],p=new SkaterPhysics(new World(slope));p.respawn(new Vector3(0,.06,0),0);p.speed=6;p.velocity.set(0,0,6);for(let i=0;i<120;i++){p.step(1/120,{push:true,roll:true});assert(Math.abs(p.heading)<1e-10);assert(p.grounded);}assert(p.position.x<0,'gravity may still contribute lateral motion');assert(p.position.z>0);
});


test('a held roll-in follows a vertical upper strip through the lower transition onto the bowl floor',()=>{
 const quads=[[[ -10,4,-10],[10,4,0],[10,4,-10],[-10,4,0]],[[ -10,4,0],[10,2,0],[10,4,0],[-10,2,0]],[[ -10,2,0],[10,0,2],[10,2,0],[-10,0,2]],[[ -10,0,2],[10,0,10],[10,0,2],[-10,0,10]]],faces=quads.flatMap(([a,b,c,d])=>[face(a,b,c),face(a,d,b)]),p=new SkaterPhysics(new World(faces));p.respawn(new Vector3(0,4.06,-.7),0);p.speed=12;p.velocity.set(0,0,12);let vertical=false;
 for(let tick=0;tick<240&&p.position.z<4;tick++){p.step(1/120,{absolute:true,aimHeading:0,roll:true});assert(p.grounded);vertical||=p.normal.y<.1;assert(!p.vertGuide);}assert(vertical);assert(p.position.z>4);assert(Math.abs(p.position.y-.06)<1e-6);assert(p.speed>12,'descent still pumps speed');
});
