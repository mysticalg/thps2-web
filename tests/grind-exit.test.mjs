import test from 'node:test';import assert from 'node:assert/strict';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32}),ramp=[face([-100,5,0],[100,5,0],[100,0,5]),face([-100,5,0],[100,0,5],[-100,0,5]),face([-100,5,-100],[100,5,-100],[100,5,0]),face([-100,5,-100],[100,5,0],[-100,5,0])];
const rail={a:new Vector3(-100,5,0),b:new Vector3(100,5,0),id:'coping'};
function seed(w,sign=1,facing=1){const p=new SkaterPhysics(w,[rail]);p.position.set(0,5.12,0);p.grind={rail,sign,facing,t:.5,speed:14,length:200,entry:{ground:[0,4,1]}};p.grounded=false;return p;}
test('release rolls into the source ramp and steering out rolls onto deck without a hop in either stance',()=>{
 for(const sign of [-1,1])for(const facing of [-1,1])for(const outward of [false,true])for(const absolute of [false,true]){const p=seed(new World(ramp),sign,facing);p.grind.exitAim=sign*Math.PI/2;p.step(1/120,outward?{absolute,aimHeading:absolute?Math.PI:undefined,grind:true,turn:-sign*facing}:{absolute,grind:false});assert(!p.grind&&p.grounded);assert(p.events.includes('grind-drop-in'));assert(p.grindExitSafe);assert(!p.events.includes('bail'));assert(p.velocity.y<=1e-8);assert(outward?p.velocity.z<0:p.velocity.z>0);assert(Math.abs(p.velocity.dot(p.normal))<1e-8);assert(p.position.distanceTo(new Vector3(0,5.12,0))<.4);}
});
test('unsupported rail release and pushing away fall naturally without hop or sideways-landing bail and replay deterministically',()=>{
 const ground=[face([-1000,0,-1000],[1000,0,-1000],[1000,0,1000]),face([-1000,0,-1000],[1000,0,1000],[-1000,0,1000])];
 for(const turn of [0,1,-1]){const w=new World(ground),p=seed(w),before=skatingSnapshot(p),input={grind:turn!==0,turn};p.step(1/120,input);assert(!p.grind&&!p.grounded);assert.equal(p.velocity.y,0);assert(p.grindExitSafe);assert(verifySkatingFrame(new SkaterPhysics(new World(ground),[rail]),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);let landed=false;for(let i=0;i<240;i++){p.heading+=.03;p.step(1/120,{});assert(!p.events.includes('bail'));if(p.grounded){landed=true;break;}}assert(landed);assert(!p.lastLandingQuality.bail);}
});
