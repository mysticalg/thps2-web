import test from 'node:test';import assert from 'node:assert/strict';
import {OllieInput} from '../dist/ollie-input.js';import {SkaterPhysics,World,SCALE} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const f=(a,b,c)=>({a:a.map(n=>n/SCALE),b:b.map(n=>n/SCALE),c:c.map(n=>n/SCALE),flags:0,surface:0});
const flat=[f([-50,0,-50],[50,0,-50],[50,0,50]),f([-50,0,-50],[50,0,50],[-50,0,50])];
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
 assert(apex[1]>apex[0]+.8);assert(apex[0]>1.4&&apex[1]<3.5);
});
test('release in the air does not create a second jump and menu cancellation clears the latch',()=>{
 const c=new OllieInput();c.update({crouch:true},.3,true);assert.equal(c.update({crouch:false},.01,false).jump,false);
 c.update({crouch:true},.3,true);c.reset();assert.equal(c.update({crouch:false},.01,true).jump,false);
});
