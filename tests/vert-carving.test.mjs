import fs from 'node:fs';import test from 'node:test';import assert from 'node:assert/strict';import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {MAX_SKATE_SPEED} from '../dist/skating-constants.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
const k=Math.tan(75*Math.PI/180),face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32}),slope=[face([-100,-100*k,-100],[100,-100*k,-100],[100,100*k,100]),face([-100,-100*k,-100],[100,100*k,100],[-100,100*k,100])];
function rider(absolute,speed){const p=new SkaterPhysics(new World(slope));p.respawn(new Vector3(0,12,12/k),Math.PI/2);p.speed=speed;p.velocity.set(speed,0,0);return p;}
test('fast contour carving on steep vert keeps its speed without changing downhill gravity or braking',()=>{
 for(const absolute of [false,true])for(const hz of [30,60,120]){const p=rider(absolute,20);for(let i=0;i<hz;i++)p.step(1/hz,{absolute,aimHeading:absolute?Math.PI/2:undefined});assert(p.grounded);assert(Math.abs(p.speed-20)<.05,'no artificial contour drag in mode'+absolute+' at'+hz+'Hz');assert(p.position.x>19);p.step(.1,{absolute,aimHeading:absolute?Math.PI/2:undefined,brake:true});assert(p.speed<18,'brakes still slow the contour');}
});
test('very slow sideways movement cannot hang on steep vert even while the pointer keeps aiming sideways',()=>{
 for(const absolute of [false,true])for(const hz of [30,60,120]){const p=rider(absolute,1),start=p.position.y;for(let i=0;i<hz/2;i++)p.step(1/hz,{absolute,aimHeading:absolute?Math.PI/2:undefined});assert(p.position.y<start-1,'gravity must bring the slow contour down');assert(p.velocity.y< -5,'downhill velocity accumulates instead of resetting every tick');assert(p.vertSlip.length()>5);}
});
test('coping depenetration parallel to travel is not a repeated speed penalty',()=>{
 const p=rider(true,20);p.world.walls=position=>{position.z+=.0001;return true;};for(let i=0;i<120;i++)p.step(1/120,{absolute:true,aimHeading:Math.PI/2});assert(p.speed>19.9,'brushing parallel coping must not multiply speed by.99 every step');
});
test('slow-vert slip survives partial-frame replay and resets on a new run',()=>{
 const p=rider(true,1);for(let i=0;i<20;i++)p.step(1/120,{absolute:true,aimHeading:Math.PI/2});const before=skatingSnapshot(p),input={absolute:true,aimHeading:Math.PI/2},dt=1/120;p.events.length=0;p.step(dt,input);assert(verifySkatingFrame(p,{before,after:skatingSnapshot(p),input,dt,events:p.events.slice()}).matches);p.respawn(new Vector3(0,12,12/k),Math.PI/2);assert.equal(p.vertSlip.length(),0);
});
test('the raised arcade ceiling retains pumped speed above the previous34m/s cap',()=>{
 assert.equal(MAX_SKATE_SPEED,38);const p=rider(true,37);p.step(1/120,{absolute:true,aimHeading:Math.PI/2});assert(p.speed>36.9);p.speed=100;p.step(1/120,{absolute:true,aimHeading:Math.PI/2});assert(p.speed<=MAX_SKATE_SPEED+.001);
});

test('slow sideways skating also descends on authored Marseille vert in both control modes',()=>{
 const world=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision);
 for(const absolute of [false,true])for(const speed of [0,1,3]){
  const p=new SkaterPhysics(world),f=world.faces[3847];p.position.copy(f.triangle.getMidpoint(new Vector3())).addScaledVector(f.supportNormal,.06);p.normal.copy(f.supportNormal);p.groundFace=f;p.grounded=true;p.heading=Math.PI/2;p.speed=speed;p.velocity.set(speed,0,0);const start=p.position.y;
  for(let tick=0;tick<60;tick++)p.step(1/120,{absolute,aimHeading:absolute?Math.PI/2:undefined});
  assert(p.position.y<start-.8,'low-speed Marseille contour must descend: '+absolute+' at '+speed+'m/s');
 }
});
