import test from 'node:test';import assert from 'node:assert/strict';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {ControlProfile} from '../dist/control-profiles.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)}),flat=[face([-100,0,-100],[100,0,-100],[100,0,100]),face([-100,0,-100],[100,0,100],[-100,0,100])];
test('Up in Traditional and X in720 kick out of a slow backwards roll in either stance',()=>{
 for(const mode of ['traditional','720'])for(const speed of [-.02,-.1,-.5,-1.5,-1.85])for(const mirrored of [false,true]){
  const p=new SkaterPhysics(new World(flat)),controls=new ControlProfile(mode),pad={axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};p.respawn(new Vector3(),0);p.speed=speed;p.velocity.set(0,0,speed);p.stanceMirrored=mirrored;
  if(mode==='720')pad.buttons[2].pressed=true;else pad.axes[1]=-1;let pushing=false;
  for(let i=0;i<180;i++){p.step(1/120,controls.read({pad,heading:p.heading,grounded:p.grounded}));pushing||=!!p.kick.playback;}
  assert(pushing,mode+' '+speed+' must enter the native push animation');assert(p.speed>1,mode+' '+speed+' must accelerate out of the dead zone');assert(p.velocity.z>0);assert.equal(p.stanceMirrored,mirrored,'sub-threshold rolls need no artificial stance flip');
 }
});
