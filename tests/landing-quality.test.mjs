import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Vector3} from '../dist/vendor/three.module.js';
import {retailLandingQuality,landingQuality,landingScoreQuality,landingQualitySounds} from '../dist/landing-quality.js';
import {RetailTrickQueue} from '../dist/trick-queue.js';
import {World,SkaterPhysics} from '../dist/physics.js';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-landing-evidence.json',import.meta.url)));
test('landing classification matches300 executed retail speed/dot/suppression cases',()=>{
 assert.equal(evidence.classification.length,300);for(const row of evidence.classification)assert.deepEqual(retailLandingQuality(row.input),{perfect:row.perfect,sloppy:row.sloppy,bail:row.bail},JSON.stringify(row.input));
});
test('quality score and sound gates match112 executed retail queue cases',()=>{
 assert.equal(evidence.finish.length,112);for(const row of evidence.finish){const {spins,oldState,...quality}=row.input,result=landingScoreQuality(spins.map(spins=>({spins})),oldState,quality);assert.deepEqual(result,{perfect:row.perfect,sloppy:row.sloppy});assert.deepEqual(landingQualitySounds(result),row.sounds);}
 const manifest=JSON.parse(fs.readFileSync(new URL('../dist/assets/audio.json',import.meta.url)));for(const [map,data] of Object.entries(manifest.maps))for(const alias of [188,189]){const binding=data.bindings['trick-'+alias];assert.equal(binding?.alias,alias,map);assert.equal(binding.invalidPredictors,0);assert(fs.existsSync(new URL('../dist/'+binding.path,import.meta.url)),map);}
});
test('surface-plane quality treats reverse travel equally and excludes normal velocity from speed',()=>{
 const normal=new Vector3(0,1,0),front=new Vector3(0,0,1);
 assert(landingQuality(new Vector3(0,-100,14),front,normal).perfect);
 assert(landingQuality(new Vector3(0,-100,-14),front,normal).perfect);
 assert(!landingQuality(new Vector3(0,-100,2),front,normal).perfect);
 const slope=new Vector3(0,1,-1).normalize(),travel=new Vector3(0,1,1).normalize().multiplyScalar(14);
 assert(landingQuality(travel,front,slope).perfect);assert(landingQuality(travel.clone().addScaledVector(slope,-100),front,slope).perfect);
});
test('landed quality changes the whole spin queue until the next takeoff, and plain ollies have no eligible slots',()=>{
 const queue=new RetailTrickQueue();queue.add('Kickflip',100);queue.rotate(Math.PI*2);queue.land({perfect:true});assert.equal(queue.baseScore(),300);assert.deepEqual(queue.labels(),['PERFECT 360° Kickflip']);queue.takeoff();assert.equal(queue.baseScore(),200);assert(!queue.perfect);
 queue.rotate(Math.PI*2);queue.add('Heelflip',100);queue.land({sloppy:true});assert(queue.sloppy);assert.equal(queue.baseScore(),300);assert.match(queue.labels()[0],/^SLOPPY /);
 const ollie=new RetailTrickQueue();ollie.rotate(Math.PI*2);ollie.land({perfect:true});assert(!ollie.perfect);assert.equal(ollie.spinCounter,2);
});
test('physics uses native sideways speed/dot gates and keeps reverse and slow landings controllable',()=>{
 const world=new World([{a:[-8000,0,-8000],b:[8000,0,8000],c:[8000,0,-8000],flags:0,surface:0},{a:[-8000,0,-8000],b:[-8000,0,8000],c:[8000,0,8000],flags:0,surface:0}]);
 for(const [speed,alignment,event,reverse] of [[14,.39,'sketchy',false],[14,.41,'sketchy',false],[14,.6,'sketchy',false],[10,.1,'sketchy',false],[14,1,'land',true]]){
  const p=new SkaterPhysics(world);p.position.set(0,.08,0);p.heading=0;p.grounded=false;p.velocity.set(speed*Math.sqrt(1-alignment*alignment),-6,speed*alignment*(reverse?-1:1));p.step(1/60,{});
  assert(p.grounded);assert(p.events.includes(event),JSON.stringify({speed,alignment,events:p.events}));if(alignment<.4){assert(p.skid);assert(!p.lastLandingQuality.bail);assert(!p.events.includes('bail'));}assert(Math.abs(Math.abs(p.speed)-speed)<1e-9);assert.equal(p.speed<0,reverse);
 }
});
