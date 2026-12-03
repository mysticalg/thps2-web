import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {ControlProfile} from '../dist/control-profiles.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3,Quaternion} from '../dist/vendor/three.module.js';import {retailCopingRelease} from '../dist/coping-air.js';import {skaterOrientation} from '../dist/skater-orientation.js';
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:32,flags:0});
test('coping release matches180 executed retail facing, rising-velocity and normal-change boundaries',()=>{
 const evidence=JSON.parse(fs.readFileSync(new URL('retail-coping-air-evidence.json',import.meta.url)));assert.equal(evidence.cases.length,180);assert.equal(evidence.retailExeSha256,JSON.parse(fs.readFileSync(new URL('retail-jump-evidence.json',import.meta.url))).retailExeSha256);for(const row of evidence.cases)assert.equal(retailCopingRelease(row.input),row.release,JSON.stringify(row.input));
});
test('a shallow fast angled takeoff keeps along-coping speed and clears the deck with a low wide arc in both profiles',()=>{
 const w=new World([face([-100,0,0],[100,0,0],[100,5,1.5]),face([-100,0,0],[100,5,1.5],[-100,5,1.5]),face([-100,5,1.5],[100,5,1.5],[100,5,20]),face([-100,5,1.5],[100,5,20],[-100,5,20])]);
 for(const absolute of [false,true])for(const along of [-1,1]){
 const p=new SkaterPhysics(w),rise=new Vector3(0,5,1.5).normalize(),v=new Vector3(along*28,3.6*rise.y,3.6*rise.z);p.respawn(new Vector3(0,5.05,4.99*1.5/5),Math.atan2(v.x,absolute?3.6:v.z));p.normal.copy(w.faces[0].normal).multiplyScalar(w.faces[0].normal.y<0?-1:1);p.groundFace=w.faces[0];p.speed=v.length();p.velocity.copy(v);const heading=p.heading,start=p.position.clone();let launched=false,landed=false,peak=p.position.y,flight=0;
 for(let tick=0;tick<120;tick++){p.step(1/120,{absolute,aimHeading:absolute?heading:undefined,roll:true});peak=Math.max(peak,p.position.y);if(!p.grounded){launched=true;flight+=1/120;assert(p.velocity.x*along>27,'coping cannot redirect the fast along component');}else if(launched){landed=true;break;}}
 assert(launched,'the source release rule permits vertical speed below4');assert(landed);assert(flight>.1&&flight<.5);assert(peak<5.4,'wide air must stay shallow');assert((p.position.x-start.x)*along>4,'retain enough width for the intended low fast line');assert(!p.events.includes('bail'));
 }
});
test('a diagonal Marseille guide entry preserves the incoming facing and along-coping velocity instead of pointing straight up',()=>{
 const w=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision),guide=w.faces.find(f=>{if(!(f.flags&128)||!(f.surface&64)||f.normal.z>-.999999||Math.abs(f.minY-3.3375)>.001)return false;const bottom=[f.a,f.b,f.c].filter(v=>Math.abs(v.y-f.minY)<.001);if(bottom.length!==2)return false;const mid=bottom[0].clone().lerp(bottom[1],.5),floor=w.ground(mid.x,mid.z-.2,4,1.5);return floor&&floor.normal.y<.5;});assert(guide,'original Marseille coping fixture');const bottom=[guide.a,guide.b,guide.c].filter(v=>Math.abs(v.y-guide.minY)<.001),mid=bottom[0].clone().lerp(bottom[1],.5);
 for(const along of [-1,1]){
 const p=new SkaterPhysics(w),n=guide.normal,across=new Vector3(n.z,0,-n.x).multiplyScalar(along),oldNormal=n.clone().add(new Vector3(0,.22,0)).normalize(),rise=new Vector3(0,1,0).projectOnPlane(oldNormal).normalize(),front=across.clone().multiplyScalar(28).addScaledVector(rise,3).normalize(),point=front.clone().applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),oldNormal).invert());p.position.copy(mid).addScaledVector(n,.008).add(new Vector3(0,.18,0));p.normal.copy(oldNormal);p.heading=Math.atan2(point.x,point.z);p.velocity.copy(front).multiplyScalar(Math.hypot(28,3));p.speed=p.velocity.length();p.grounded=false;p.guideEligible=true;const heading=p.heading;let entered=false;
 for(let tick=0;tick<12;tick++){p.step(1/120,{absolute:true,aimHeading:heading});if(p.vertGuide){entered=true;const expected=front.clone().projectOnPlane(p.vertGuide.normal).normalize(),actual=new Vector3(0,0,-1).applyQuaternion(skaterOrientation(p.vertGuide.normal,p.heading,p.vertGuide.heading,true));assert(actual.distanceTo(expected)<1e-8,'guide must retain the approach Front');assert(actual.dot(across)>.98);assert(p.velocity.dot(across)>27);assert(p.velocity.y<4);break;}}
 assert(entered);
 }
});


test('held approach intent rides out across Marseille coping only within45 degrees of uphill in both profiles',()=>{
 const w=new World(JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))).collision);
 const guide=w.faces.find(f=>(f.flags&128)&&(f.surface&64)&&f.normal.z<-.999999&&Math.abs(f.minY-3.3375)<.001&&[f.a,f.b,f.c].filter(v=>Math.abs(v.y-f.minY)<.001).length===2);
 assert(guide);const bottom=[guide.a,guide.b,guide.c].filter(v=>Math.abs(v.y-guide.minY)<.001),mid=bottom[0].clone().lerp(bottom[1],.5),n=guide.normal;
 for(const absolute of [false,true])for(const hz of [30,60,120])for(const degrees of [0,20,40,55,80])for(const along of [-1,1]){
  const a=degrees*Math.PI/180,normal=n.clone().add(new Vector3(0,.22,0)).normalize(),rise=new Vector3(0,1,0).projectOnPlane(normal).normalize(),across=new Vector3(n.z,0,-n.x).multiplyScalar(along),v=rise.multiplyScalar(24*Math.cos(a)).addScaledVector(across,24*Math.sin(a)),p=new SkaterPhysics(w);
  p.position.copy(mid).addScaledVector(n,.008).add(new Vector3(0,.18,0));p.normal.copy(normal);p.velocity.copy(v);p.speed=v.length();p.grounded=false;p.guideEligible=true;p.airTransfer=true;
  const facing=absolute?v.clone().applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),normal).invert()):v;
  p.heading=Math.atan2(facing.x,facing.z);const before=p.velocity.clone();for(let tick=0;tick<12&&!p.vertGuide&&p.guideEligible;tick++)p.step(1/hz,{absolute,aimHeading:absolute?p.heading:undefined});
  if(degrees<45){assert(!p.vertGuide);assert(!p.guideEligible,'ride-out must not be recaptured');assert(p.velocity.dot(n)<before.dot(n)-4,'exit must carry outward');assert(Math.abs(p.velocity.dot(across)-before.dot(across))<1e-8,'preserve along-coping speed');}
  else{assert(p.vertGuide,'shallow approach must keep its air at '+degrees+' degrees');assert(p.velocity.dot(across)>before.dot(across)-.4);}
 }
});

test('grounded720 pointing can select a Marseille ride-out without kicking; airborne input cannot cancel a guide',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const absolute of [false,true])for(const held of [false,true]){
  const p=new SkaterPhysics(new World(data.collision));p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;const profile=new ControlProfile(absolute?'720':'traditional');let guided=false,exited=false,eligible=false;
  for(let tick=0;tick<600;tick++){
   const active=held||!p.grounded,input=profile.read({pad:{axes:[0,active?(absolute?1:-1):0],buttons:[]},heading:p.heading,grounded:p.grounded});p.step(1/120,input);
   guided||=!!p.vertGuide;eligible||=p.guideEligible;if(guided)break;if(eligible&&!p.grounded&&!p.guideEligible){exited=true;break;}
  }
  if(held){assert(exited,'held approach exits in '+absolute);assert(!guided);}
  else assert(guided,'input first applied airborne must keep the guide in '+absolute);
 }
});


test('held input follows a joined steep Marseille roll-in while released input and explicit ollies remain airborne',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const absolute of [false,true])for(const hz of [30,60,120])for(const action of ['held','released','ollie']){
  const w=new World(data.collision),p=new SkaterPhysics(w),deck=w.faces[394],ramp=w.faces[3847];assert(w.connectedSupport(deck,ramp));
  p.respawn(new Vector3(13.7625,3.3975,79.225),Math.PI);p.groundFace=deck;p.speed=10;p.velocity.set(0,0,-10);let airborne=false,steep=false;
  for(let tick=0;tick<hz*.45;tick++){
   const held=action!=='released';p.step(1/hz,{absolute,aimHeading:absolute&&held?Math.PI:undefined,roll:held,push:!absolute&&held,jump:action==='ollie'&&tick===0});
   airborne||=!p.grounded;steep||=p.grounded&&p.normal.y<.5;
  }
  if(action==='held'){assert(!airborne,'held roll-in stays supported at '+hz+'Hz mode'+absolute);assert(steep);assert(p.position.y<3,'must descend into bowl');}
  else assert(airborne,action+' remains free flight');
 }
});

test('held input does not attach across a disconnected drop even when a steep ramp lies underneath',()=>{
 const deck=[face([-10,5,-10],[10,5,-10],[10,5,0]),face([-10,5,-10],[10,5,0],[-10,5,0])];
 const ramp=[face([-10,4,.1],[10,4,.1],[10,0,1.5]),face([-10,4,.1],[10,0,1.5],[-10,0,1.5])],w=new World([...deck,...ramp]);
 assert(!w.connectedSupport(w.faces[0],w.faces[2]));
 const p=new SkaterPhysics(w);p.respawn(new Vector3(0,5.06,-.04),0);p.speed=10;p.step(1/120,{push:true,roll:true});assert(!p.grounded);
});
