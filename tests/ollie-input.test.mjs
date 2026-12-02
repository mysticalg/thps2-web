import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';
import {OllieInput} from '../dist/ollie-input.js';import {SkaterPhysics,World,SCALE} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const f=(a,b,c)=>({a:a.map(n=>n/SCALE),b:b.map(n=>n/SCALE),c:c.map(n=>n/SCALE),flags:0,surface:0});
const flat=[f([-50,0,-50],[50,0,-50],[50,0,50]),f([-50,0,-50],[50,0,50],[-50,0,50])];
test('release just before Marseille coping adds height over the same unboosted approach',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),apex=[];
 for(const boost of [false,true]){
  const p=new SkaterPhysics(new World(data.collision)),c=new OllieInput();p.respawn(new Vector3(-49.12083333333334,3.3975,77.05),Math.PI);
  let high=p.position.y,air=false,landed=false;
  for(let i=0;i<720;i++){
   const raw={push:p.position.z>67.05,crouch:boost&&p.position.z>63.05};
   p.step(1/120,c.update(raw,1/120,p.grounded||!!p.grind));high=Math.max(high,p.position.y);air||=!p.grounded;
   if(air&&p.grounded){landed=true;break;}
  }
  assert(landed);assert(!p.events.includes('bail'));assert.equal(p.events.filter(e=>e==='ollie').length,boost?1:0);apex.push(high);
 }
 assert(apex[1]>apex[0]+2,'charged release must measurably boost the same ramp air: '+apex.join(','));
});
test('holding prepares the original crouch state; release creates exactly one ollie action',()=>{
 const c=new OllieInput();for(let i=0;i<60;i++){assert.equal(c.update({crouch:true},1/120,true).jump,false);assert(c.crouching);}
 const release=c.update({crouch:false},1/120,true);assert.equal(release.jump,true);assert.equal(release.jumpStrength,1);assert.equal(c.crouching,false);assert.equal(c.update({crouch:false},1/120,true).jump,false);
});
test('a longer prepare gives a stronger launch while neither hold jumps before release',()=>{
 const apex=[];for(const holdFrames of [6,60]){
  const c=new OllieInput(),s=new SkaterPhysics(new World(flat));s.respawn(new Vector3(0,0,0));
  for(let i=0;i<holdFrames;i++)s.step(1/120,c.update({crouch:true},1/120,s.grounded));
  assert(s.grounded);assert.equal(s.events.filter(e=>e==='ollie').length,0);let max=s.position.y;
  for(let i=0;i<240;i++){s.step(1/120,c.update({crouch:false},1/120,s.grounded));max=Math.max(max,s.position.y);}
  assert.equal(s.events.filter(e=>e==='ollie').length,1);assert(s.grounded);apex.push(max);
 }
 assert(apex[1]>apex[0]+.8);
 // Independent executed-retail launch values for1 and11 charge ticks.
 for(const [i,raw] of [89562,125028].entries()){
  const v=raw/4096*30/80,g=13000/4096*900/80,expected=.06+v*v/(2*g);
  assert(Math.abs(apex[i]-expected)<.06,'flat ollie height must follow the captured retail impulse and gravity');
 }
});
test('late airborne releases expire and menu cancellation clears the latch',()=>{
 const c=new OllieInput();c.update({crouch:true},.3,true);c.update({crouch:true},.2,false);assert.equal(c.update({crouch:false},.01,false).jump,false);
 c.update({crouch:true},.3,true);c.reset();assert.equal(c.update({crouch:false},.01,true).jump,false);
});
test('a charged release just off the coping boosts upward momentum once, also in fakie',()=>{
 const ramp=[f([-10,0,0],[10,0,0],[10,5,5]),f([-10,0,0],[10,5,5],[-10,5,5])];
 for(const fakie of [false,true]){
  const p=new SkaterPhysics(new World(ramp)),c=new OllieInput();p.respawn(new Vector3(0,1.06,1),fakie?Math.PI:0);p.speed=fakie?-30:30;
  while(p.grounded)p.step(1/120,c.update({crouch:true},1/120,p.grounded));
  const before=p.velocity.y;assert(before>5);p.step(1/120,c.update({crouch:false},1/120,p.grounded));
  assert(p.velocity.y>before+8,'the release adds lift to the existing ramp velocity');assert.equal(p.events.filter(e=>e==='ollie').length,1);
  c.update({crouch:true},.01,false);p.step(1/120,c.update({crouch:false},.01,false));
  assert.equal(p.events.filter(e=>e==='ollie').length,1,'cannot boost twice after takeoff');
  assert(p.velocity.z>0,'fakie must keep incoming travel direction');
 }
});
