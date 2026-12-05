import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {SkaterPhysics,World,SCALE} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skaterOrientation} from '../dist/skater-orientation.js';
import {skatingSnapshot,restoreSkatingSnapshot} from '../dist/skating-replay.js';
const face=(a,b,c,flags=128,surface=64)=>({a:a.map(v=>v/SCALE),b:b.map(v=>v/SCALE),c:c.map(v=>v/SCALE),flags,surface});
test('an invisible guide admits its authored bowl side and never captures a back-face crossing',()=>{
 const world=new World([face([-5,0,0],[5,0,0],[-5,10,0]),face([-5,10,0],[5,0,0],[5,10,0])]);
 assert(world.airGuide(new Vector3(0,4,1),new Vector3(0,5,-1)));assert.equal(world.airGuide(new Vector3(0,4,-1),new Vector3(0,5,1)),null);
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),park=new World(data.collision);let checked=0;
 for(const f of park.faces.filter(f=>(f.flags&128)&&(f.surface&64)&&Math.abs(f.normal.y)<.4)){
  const centre=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3),front=centre.clone().addScaledVector(f.normal,.1),back=centre.clone().addScaledVector(f.normal,-.1);
  assert.equal(park.airGuide(back,front),null,'outside entry at object '+f.object);assert(park.airGuide(front,back),'bowl entry at object '+f.object);checked++;
 }
 assert(checked>10);
});
test('an outside Marseille ollie passes through the curtain and lands on the transition without a guided-air pause',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),p=new SkaterPhysics(new World(data.collision));p.position.set(-49,8,62.3);p.velocity.set(0,5,-6);p.heading=Math.PI;p.grounded=false;let crossed=false,landed=false;
 for(let i=0;i<360;i++){p.step(1/120,{});assert(!p.vertGuide,'an ordinary outside ollie must not attach to the air curtain');crossed||=p.position.z<62;if(p.grounded){landed=true;break;}}
 assert(crossed&&landed);assert(p.position.z<62);
});
test('a rising ordinary ollie cannot arm a guide by merely crossing its front face',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const armed of [false,true]){
  const p=new SkaterPhysics(world);p.position.set(-49,8,61.8);p.velocity.set(0,5,6);p.heading=0;p.guideEligible=armed;
  for(let i=0;i<8;i++)p.step(1/120,{});
  if(armed)assert(p.vertGuide,'a takeoff armed from a tagged transition still attaches');else{assert(!p.vertGuide);assert.equal(p.velocity.z,6);assert(p.position.z>62.1);}
 }
});
test('a vert air crosses the diagonal of its invisible ramp quad without flattening the board',()=>{
 const triangles=[face([-5,0,0],[5,0,0],[-5,10,0]),face([-5,10,0],[5,0,0],[5,10,0])],world=new World(triangles),p=new SkaterPhysics(world);
 p.position.set(4,.4,.04);p.velocity.set(0,12,0);p.heading=0;p.vertGuide={face:world.faces[0],point:new Vector3(4,.4,0),normal:new Vector3(0,0,1),heading:0};let changes=0;
 for(let i=0;i<75;i++){
  if(i===20){const before=skatingSnapshot(p);restoreSkatingSnapshot(p,before);assert(world.faces.includes(p.vertGuide.face),'replay must restore the real world face and its seam neighbors');}
  const old=p.vertGuide.face;p.step(1/120,{});assert(p.vertGuide,'a triangle diagonal must not become a mid-air exit');changes+=p.vertGuide.face!==old;
  const up=new Vector3(0,1,0).applyQuaternion(skaterOrientation(p.vertGuide.normal,p.heading,p.vertGuide.heading));assert(up.z>.999,'the board must retain the ramp plane through the seam');
 }
 assert(changes>=1);
 // A true outer boundary still releases the guide; it is not an infinite wall.
 p.position.set(6,3,.04);p.step(1/120,{});assert.equal(p.vertGuide,null);
});
test('disabled neighboring guide geometry cannot retain an air',()=>{
 const a={...face([-5,0,0],[5,0,0],[-5,10,0]),object:1},b={...face([-5,10,0],[5,0,0],[5,10,0]),object:2},w=new World([a,b]);w.disable('hangar',2);
 assert.equal(w.airGuideSupport(new Vector3(4,5,.04),{face:w.faces[0],normal:new Vector3(0,0,1)}),null);
});
test('a high vert air rises above the guide top then returns without crossing out of its ramp plane',()=>{
 const guide=[face([-5,0,0],[5,0,0],[-5,8,0]),face([-5,8,0],[5,0,0],[5,8,0])],floor=[face([-30,0,-30],[30,0,-30],[30,0,30],0,0),face([-30,0,-30],[30,0,30],[-30,0,30],0,0)],world=new World([...guide,...floor]);
 for(const lateral of [0,3]){
 const p=new SkaterPhysics(world);p.position.set(lateral?-4:4,.4,.04);p.velocity.set(lateral,40,0);p.vertGuide={face:world.faces[0],point:new Vector3(p.position.x,.4,0),normal:new Vector3(0,0,1),heading:0};
 let extended=false,reentered=false,peak=0;
 for(let i=0;i<720;i++){
  p.step(1/120,{push:true,turn:.4});peak=Math.max(peak,p.position.y);
  if(p.grounded)break;assert(p.vertGuide,'a high air must not become an accidental transfer');assert(Math.abs(p.position.z-.04)<1e-8);assert(Math.abs(p.velocity.z)<1e-8);
  extended||=p.vertGuide.extended;if(extended&&!p.vertGuide.extended&&p.velocity.y<0)reentered=true;
 }
 assert(peak>15);assert(extended);assert(reentered);assert(p.grounded);
 }
});
test('high normal and fakie Marseille airs retain the guide above its authored top and land in the bowl',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const fakie of [false,true]){
  const p=new SkaterPhysics(world);p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),fakie?0:Math.PI);p.speed=fakie?-30:30;
  let launched=false,extended=false,reentered=false,peak=0,entryZ=null;
  for(let i=0;i<1200;i++){
   p.step(1/120,{push:launched,turn:launched?.2:0});
   if(p.vertGuide&&!launched){p.velocity.y=60;launched=true;entryZ=p.position.z;}
   peak=Math.max(peak,p.position.y);if(launched&&p.grounded)break;
   if(launched){assert(p.vertGuide,'exceeding the top must not pop the skater outside');extended||=p.vertGuide.extended;if(extended&&!p.vertGuide.extended&&p.velocity.y<0)reentered=true;}
  }
  assert(launched);assert(peak>40);assert(extended);assert(reentered);assert(p.grounded);assert(Math.abs(p.position.z-entryZ)<.1);
 }
});
test('elevated Marseille seam fixtures keep normal and fakie airs attached through ascent and return',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const x of [-48.5,-48])for(const fakie of [false,true])for(const forward of [false,true]){
  const p=new SkaterPhysics(world);p.respawn(new Vector3(x,3.3975,64.05),fakie?0:Math.PI);p.speed=fakie?-30:30;
  let entered=false,changes=0,landed=false,guideHeading=null;
  for(let i=0;i<600;i++){
   const guide=p.vertGuide,oldFace=guide?.face;p.step(1/120,{push:entered&&forward,turn:entered?.3:0});
   if(p.vertGuide&&guideHeading===null){guideHeading=p.vertGuide.heading;p.velocity.y=26;/* Exercise the high seam independently of the lower gameplay launch. */}entered||=!!p.vertGuide;
   if(guide&&!p.grounded)assert(p.vertGuide,'Marseille quad seam must not pop the skater out of an air');
   if(oldFace&&p.vertGuide&&oldFace!==p.vertGuide.face)changes++;
   if(entered&&p.grounded){landed=true;break;}
   if(p.vertGuide){assert(Math.abs(p.velocity.dot(p.vertGuide.normal))<1e-7);assert.equal(p.vertGuide.heading,guideHeading,'seams preserve the captured incoming facing origin');}
  }
  assert(entered);assert(changes>=2,'traverse the triangle seam on ascent and descent');assert(landed);assert(!p.events.includes('bail'));
 }
});

test('720 Marseille approaches keep normal and fakie travel through guide takeoff and a solid return',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 for(const fakie of [false,true])for(const aimHeading of [undefined,Math.PI]){
 const p=new SkaterPhysics(world);p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),fakie?0:Math.PI);p.speed=fakie?-30:30;let entered=false,air=0,landed=false;
 for(let tick=0;tick<720;tick++){p.step(1/120,{absolute:true,aimHeading});entered||=!!p.vertGuide;if(!p.grounded)air+=1/120;else if(entered){landed=true;break;}}
 assert(entered,'720 approach must reach the authored air guide');assert(landed);assert(air>.6);assert.equal(p.groundFace.surface&3,0);assert(!p.events.includes('bail'));
 }
});
