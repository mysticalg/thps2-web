import test from 'node:test';import assert from 'node:assert/strict';import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3,Quaternion} from '../dist/vendor/three.module.js';import {skaterOrientation} from '../dist/skater-orientation.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
const face=(a,b,c)=>({a:a.map(x=>x*80),b:b.map(x=>x*80),c:c.map(x=>x*80),surface:32});
function setup(kx,kz,yaw,fakie,offset=0){const y=(x,z)=>kx*x+kz*z,w=new World([face([-100,y(-100,-100),-100],[100,y(100,-100),-100],[100,y(100,100),100]),face([-100,y(-100,-100),-100],[100,y(100,100),100],[-100,y(-100,100),100])]),n=w.faces[0].supportNormal,p=new SkaterPhysics(w),travel=new Vector3(Math.sin(yaw),kx*Math.sin(yaw)+kz*Math.cos(yaw),Math.cos(yaw)).normalize();p.position.copy(n).multiplyScalar(.12);p.normal.copy(n);p.heading=yaw+(fakie?Math.PI:0)+offset;p.airFrame.seed(skaterOrientation(n,p.heading,null,false,true));p.airFrame.begin();p.grounded=false;p.steering.lean=0x2d000;p.velocity.copy(travel).multiplyScalar(16);p.velocity.y-=6;return {p,w,n};}
test('straight and fakie touchdown on oblique slopes retains contact-plane velocity without a sideways heading impulse in either control mode',()=>{for(const absolute of [false,true])for(const [kx,kz] of [[0,.5],[.8,.5],[-.8,.5],[2,1],[-2,-1]])for(const yaw of [0,.5,1,2])for(const fakie of [false,true])for(const held of [false,true]){const {p,w,n}=setup(kx,kz,yaw,fakie),input={absolute,...(held?(absolute?{aimHeading:p.heading}:{push:true}):{})};const incomingHorizontal=new Vector3(p.velocity.x,0,p.velocity.z).normalize();for(let i=0;i<90&&!p.grounded;i++)p.step(1/120,input);assert(p.grounded&&!p.skid,JSON.stringify({absolute,kx,kz,yaw,fakie,held}));assert(Math.abs(p.velocity.dot(n))<1e-7,'touchdown removes normal velocity');assert(new Vector3(p.velocity.x,0,p.velocity.z).normalize().dot(incomingHorizontal)>1-1e-9,'a vertical landing impact must not inject sideways motion');assert.equal(p.steering.lean,0,'air-turn lean must not steer the next ground frame');const incoming=p.velocity.clone().normalize(),before=skatingSnapshot(p);p.events.length=0;p.step(1/120,input);const angle=incoming.angleTo(p.velocity)*180/Math.PI;if(!absolute||!held)assert(angle<1,JSON.stringify({absolute,kx,kz,yaw,fakie,held,angle}));assert(verifySkatingFrame(new SkaterPhysics(w),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);for(let i=0;i<12;i++){p.step(1/120,input);if(!absolute||!held)assert(p.velocity.dot(incoming)>0,'no uncommanded travel reversal');assert(!p.skid);}if(absolute&&held){assert.notEqual(p.landingAim,null,'held aim still protects the landing stance, not steering');p.step(1/120,{});assert.equal(p.landingAim,null);const heading=p.heading;p.step(1/120,{absolute:true,aimHeading:heading+.6});assert(Math.abs(p.heading-heading)>.01,'fresh aim resumes steering');}}});

test('slightly crooked wheel landings preserve their flight line across the former eighteen-degree cutoff',()=>{
 for(const absolute of [false,true])for(const [kx,kz] of [[.8,.5],[-.8,.5],[2,1],[-2,-1]])for(const yaw of [.5,1,2])for(const fakie of [false,true])for(const degrees of [-30,-20,-18.3,-18,-10,10,18,18.3,20,30])for(const held of [false,true]){
  const {p,n}=setup(kx,kz,yaw,fakie,degrees*Math.PI/180),input={absolute,...(held?(absolute?{aimHeading:p.heading}:{push:true}):{})},line=p.velocity.clone().setY(0).normalize(),details=JSON.stringify({absolute,kx,kz,yaw,fakie,degrees,held});
  for(let i=0;i<90&&!p.grounded;i++)p.step(1/120,input);
  assert(p.grounded&&!p.skid,details);assert(Math.abs(p.velocity.dot(n))<1e-7,details);
  assert(line.angleTo(p.velocity.clone().setY(0))<1e-7,'no angle-dependent sideways touchdown kick '+details);
  const before=p.velocity.clone();p.step(1/120,input);if(!absolute||!held)assert(before.angleTo(p.velocity)<Math.PI/180,'uncommanded ground handoff keeps the incoming line '+details);
  for(let i=0;i<12;i++){p.step(1/120,input);if(!absolute||!held)assert(p.velocity.dot(before)>0,'no uncommanded reversed exit '+details);assert(!p.skid,details);}
 }
});

test('720 held pointing steers travel after touchdown without release, including a fakie board pose',()=>{
 for(const fakie of [false,true])for(const degrees of [-35,35]){
  const {p,n}=setup(.8,.5,.5,fakie),aim=.5+degrees*Math.PI/180,input={absolute:true,aimHeading:aim};
  for(let i=0;i<90&&!p.grounded;i++)p.step(1/120,input);
  assert(p.grounded&&!p.skid);const speedSign=Math.sign(p.speed),target=aim+(speedSign<0?Math.PI:0),error=()=>Math.abs(Math.atan2(Math.sin(target-p.heading),Math.cos(target-p.heading))),initial=error();
  p.step(1/120,input);assert(error()<initial,'held direction responds on the first grounded step');
  for(let i=0;i<20;i++)p.step(1/120,input);
  assert(error()<.02,'no release/repoint required');assert.equal(Math.sign(p.speed),speedSign,'pointing retains forward/fakie pose');
  const local=p.velocity.clone().applyQuaternion(new Quaternion().setFromUnitVectors(n,new Vector3(0,1,0)));assert(Math.abs(Math.atan2(Math.sin(Math.atan2(local.x,local.z)-aim),Math.cos(Math.atan2(local.x,local.z)-aim)))<.03,'travel follows pointed direction');
 }
});
