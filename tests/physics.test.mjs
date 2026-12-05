import {buildRailSegments} from '../dist/rails.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {World,SkaterPhysics,SCALE} from '../dist/physics.js';
import {Vector3} from '../dist/vendor/three.module.js';
const face=(a,b,c,surface=0)=>({a:a.map(v=>v/SCALE),b:b.map(v=>v/SCALE),c:c.map(v=>v/SCALE),flags:0,surface});
const flat=[face([-50,0,-50],[50,0,-50],[50,0,50]),face([-50,0,-50],[50,0,50],[-50,0,50])];
test('camera segment probes use solid geometry, skip invisible air guides and honor disabled objects',()=>{
 const wall={...face([0,-5,-5],[0,5,-5],[0,5,5],16),object:1},guide={...face([-1,-5,-5],[-1,5,-5],[-1,5,5],64),flags:128,object:2};
 const w=new World([wall,guide]),from=new Vector3(-2,0,0),to=new Vector3(2,0,0);
 assert.equal(w.cameraHit(from,to),2,'the guide must not block the camera before the visible wall');
 assert.equal(w.cameraHit(to,from),2,'camera collision tests both sides of a wall');assert.equal(w.cameraHit(from,new Vector3(-.5,0,0)),Infinity,'an intersection beyond the segment is irrelevant');
 w.disable('hangar',1);assert.equal(w.cameraHit(from,to),Infinity);
});
test('camera rays admit the original camera surface bit and reject decorative and trigger-only faces',()=>{
 for(const [surface,hit] of [[0,false],[384,false],[16,true],[17,false],[18,false]]){
  const w=new World([face([0,-5,-5],[0,5,-5],[0,5,5],surface)]),distance=w.cameraHit(new Vector3(-2,0,0),new Vector3(2,0,0));
  assert.equal(Number.isFinite(distance),hit,'surface '+surface+' must follow the recovered camera mask');
 }
});
test('hidden solid camera blockers retain their authored wheel support',()=>{
 const f={...face([-5,0,-5],[5,0,-5],[5,0,5],16),flags:128},w=new World([f]);
 assert.equal(w.cameraHit(new Vector3(0,2,0),new Vector3(0,-2,0)),2);assert.equal(w.ground(0,0).y,0);assert.equal(w.cameraBlocker(new Vector3(0,2,0),new Vector3(0,-2,0)),null);
});
test('pressing forward after Marseille vert takeoff cannot cancel the air or alter its return',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),paths=[];
 for(const forward of [false,true]){
  const p=new SkaterPhysics(new World(data.collision));p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;
  let entered=false,heldFrames=0;const path=[];
  for(let i=0;i<600;i++){
   p.step(1/120,{push:entered&&forward});entered||=!!p.vertGuide;if(entered&&forward&&!p.grounded)heldFrames++;
   path.push(p.position.toArray());if(entered&&p.grounded)break;
  }
  assert(entered);assert(p.grounded);if(forward)assert(heldFrames>30);paths.push(path);
 }
 assert.deepEqual(paths[0],paths[1],'a forward trick direction must not change the airborne trajectory');
});
test('airborne bails fall onto solid ground and slide to rest without trick events',()=>{
 const p=new SkaterPhysics(new World(flat));p.position.set(0,6,0);p.velocity.set(10,-2,0);p.jumpBuffer=.18;p.takeoffGrace=.12;p.beginBail();
 assert.equal(p.jumpBuffer,0);assert.equal(p.takeoffGrace,0);const initialY=p.position.y;
 for(let i=0;i<360;i++)p.stepBail(1/120);
 assert(p.position.y<initialY);assert(p.grounded);assert(Math.abs(p.position.y-.06)<1e-8);assert(p.position.x>1);
 assert(p.velocity.length()<.01);assert.equal(p.speed,0);assert.deepEqual(p.events,[]);
});
test('fakie toggle changes board facing once per press while preserving travel',()=>{
 const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(0,.06,0),0);p.speed=10;
 p.step(1/120,{fakie:true});assert(p.speed>0);assert(p.velocity.z>0);assert(p.stancePending);const heading=p.heading;
 p.step(1/120,{fakie:true});assert.equal(p.heading,heading,'holding a shoulder must not toggle repeatedly');
 p.step(1/120,{fakie:false});p.step(1/120,{fakie:true});assert(p.stancePending,'an active source switch clip blocks a second toggle');
 for(let i=0;i<125;i++)p.step(1/120,{fakie:true});assert(p.stanceMirrored,'holding through the animation end must not retrigger');
 p.step(1/120,{fakie:false});p.step(1/120,{fakie:true});assert(p.speed>0);assert(p.velocity.z>0);assert(p.stancePending);
});
test('airborne fakie toggle preserves incoming velocity and flips the board',()=>{
 const p=new SkaterPhysics(new World([]));p.position.y=10;p.velocity.set(3,12,8);p.heading=0;
 p.step(1/120,{fakie:true});assert.equal(p.heading,Math.PI);assert.equal(p.velocity.x,3);assert.equal(p.velocity.z,8);
});
test('forward input in an air does not kick against incoming fakie momentum',()=>{
 for(const speed of [-10,10]){
  const p=new SkaterPhysics(new World([]));p.position.set(0,10,0);p.heading=0;p.velocity.set(0,12,speed);
  for(let i=0;i<60;i++)p.step(1/120,{push:true});
  assert.equal(p.velocity.z,speed,'ground kick acceleration must not act while airborne');assert.equal(p.velocity.x,0);
 }
});
test('holding forward rolls over a small crest while an explicit ollie still launches',()=>{
 const section=(z0,y0,z1,y1)=>[face([-10,y0,z0],[10,y0,z0],[10,y1,z1]),face([-10,y0,z0],[10,y1,z1],[-10,y1,z1])];
 const faces=[...section(-20,0,0,0),...section(0,0,2,1),...section(2,1,4,0),...section(4,0,30,0)];
 for(const jump of [false,true]){
  const p=new SkaterPhysics(new World(faces));p.respawn(new Vector3(0,.06,-2),0);p.speed=24;let air=false;
  for(let i=0;i<100;i++){p.step(1/120,{push:true,jump:jump&&i===12});air||=!p.grounded;}
  assert.equal(air,jump,'forward-held terrain following must not suppress a deliberate ollie');assert(p.position.z>5);
 }
});
test('a curved transition continues up its visible vertical section before launching',()=>{
 const faces=[face([-10,0,0],[10,0,0],[10,5,5]),face([-10,0,0],[10,5,5],[-10,5,5]),
 face([-10,5,5],[10,5,5],[10,9,5]),face([-10,5,5],[10,9,5],[-10,9,5])];
 const p=new SkaterPhysics(new World(faces));p.respawn(new Vector3(0,1.06,1),0);p.speed=30;
 let vertical=false,launched=false;
 for(let i=0;i<240;i++){p.step(1/120,{});if(p.grounded&&p.normal.y<.01&&p.position.y>6)vertical=true;if(vertical&&!p.grounded&&p.position.y>9){launched=true;break;}}
 assert(vertical,'the wheel support probe must follow the vertical ramp face');assert(launched,'release from the visible lip with upward velocity');assert(p.velocity.y>5);
});
test('hidden sloping air guides never become solid ground or bank a landing',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/hangar.json',import.meta.url))),original=new World(data.collision);
 const guides=original.faces.filter(f=>(f.flags&128)&&(f.surface&64)&&Math.abs(f.normal.y)>=.13);assert.equal(guides.length,5);
 for(const f of guides){
  const source={a:f.a.toArray().map(v=>v/SCALE),b:f.b.toArray().map(v=>v/SCALE),c:f.c.toArray().map(v=>v/SCALE),flags:f.flags,surface:f.surface};
  const w=new World([source]),center=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3);
  assert.equal(w.ground(center.x,center.z,center.y+1,center.y-1),null);
  const n=f.normal.clone();if(n.y<0)n.negate();
  assert.equal(w.landing(center.clone().addScaledVector(n,.2),center.clone().addScaledVector(n,-.2)),null);
 }
});
test('Marseille original air guides allow a ramp air and clean return while Up preserves transfers',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 for(const push of [false,true]){
  const p=new SkaterPhysics(new World(data.collision));p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;
  let guided=false,air=0,returned=false;
  for(let i=0;i<600;i++){
   p.step(1/120,{push});guided||=!!p.vertGuide;
   if(!p.grounded)air+=1/120;else if(guided&&air>.6){returned=true;break;}else air=0;
  }
  if(push)assert(!guided,'holding Up selects transfer instead of sticking to invisible guide');
  else{assert(guided);assert(returned);assert(!p.events.includes('bail'));}
 }
});
test('original-style invisible air guide sends a vert air up and back into the ramp',()=>{
 const ramp=[face([-10,0,0],[10,0,0],[10,5,5],32),face([-10,0,0],[10,5,5],[-10,5,5],32)];
 // Authored normals face the bowl (negativeZ), matching the real Marseille curtains.
 const guides=[face([-10,5,5],[10,40,5],[10,5,5],64),face([-10,5,5],[-10,40,5],[10,40,5],64)].map(f=>({...f,flags:128}));
 const p=new SkaterPhysics(new World([...ramp,...guides]));p.respawn(new Vector3(0,1.06,1),0);p.speed=30;
 let guided=false,apex=0,landed=false;
 for(let i=0;i<600;i++){
  p.step(1/120,{});guided||=!!p.vertGuide;apex=Math.max(apex,p.position.y);
  if(guided&&p.grounded){landed=true;break;}
 }
 assert(guided);assert(apex>8);assert(landed,'vert air must return to the original transition');assert(p.position.z<5.1,'air must not carry out across the deck');
});
test('dropping back onto a transition judges alignment along the ramp rather than the vertical fall',()=>{
 const ramp=[face([-20,-20,-20],[20,20,-20],[20,20,20]),face([-20,-20,-20],[20,20,20],[-20,-20,20])];
 const p=new SkaterPhysics(new World(ramp));p.position.set(0,.3,0);p.heading=-Math.PI/2;p.velocity.set(0,-25,0);
 for(let i=0;i<20&&!p.grounded;i++)p.step(1/120,{});
 assert(p.grounded);assert(!p.events.includes('bail'),'a board facing downhill is aligned with projected landing travel');
 assert(p.events.includes('land'));assert(p.speed>15);
 const x=p.position.x;p.step(1/120,{});assert(p.position.x<x,'landing must continue down the ramp');
});
test('riding up a ramp carries upward momentum into an air above its flat deck',()=>{
 const faces=[face([-10,0,0],[10,0,0],[10,5,5]),face([-10,0,0],[10,5,5],[-10,5,5]),
 face([-10,5,5],[10,5,5],[10,5,30]),face([-10,5,5],[10,5,30],[-10,5,30])];
 const p=new SkaterPhysics(new World(faces));p.respawn(new Vector3(0,1.06,1),0);p.speed=24;
 let air=false,apex=0;for(let i=0;i<180;i++){p.step(1/120,{});if(!p.grounded&&p.position.z>=5)air=true;apex=Math.max(apex,p.position.y);}
 assert(air,'flattening at a ramp lip must release the board into the air');assert(apex>6,'retain sufficient upward momentum to perform an air');
});
test('releasing forward on Marseille ramp approach launches enough air for the original kickflip and lands',()=>{
 const d=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url)));
 const p=new SkaterPhysics(new World(d.collision));
 p.respawn(new Vector3(-49.12083333333334,3.3975,64.05),Math.PI);p.speed=30;
 assert(p.grounded);assert.equal(p.groundFace.surface&3,0);
 let airborne=0,longest=0,landed=false;
 for(let i=0;i<480;i++){
  p.step(1/120,{push:false});
  if(!p.grounded)airborne+=1/120;
  else{if(airborne>.5){longest=airborne;landed=true;break;}airborne=0;}
 }
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips,kick=clips.find(c=>c.name==='kickflip');
 assert(landed,'must launch from original ramp geometry and return to solid ground');assert.equal(p.groundFace.surface&3,0);
 assert(longest>kick.frameCount/kick.fps,'the recovered kickflip must finish before ramp re-entry');
 assert(!p.events.includes('bail'));assert(p.events.includes('land'));
});
test('a grounded skater can climb steep support triangles without body-wall rejection',()=>{
 const ramp=[face([-10,0,0],[10,0,0],[10,12,3]),face([-10,0,0],[10,12,3],[-10,12,3])];
 const w=new World(ramp),p=new Vector3(0,4.06,1),before=p.clone();
 assert.equal(w.walls(p,.43,true),false);assert(p.distanceTo(before)<1e-9);
});
test('respawn discards queued crash and trick events and airborne contact state',()=>{
 const s=new SkaterPhysics(new World(flat));s.events.push('bail','ollie','grind');s.pendingJumpStrength=.1;
 s.respawn(new Vector3(0,10,0));
 assert.deepEqual(s.events,[]);assert.equal(s.groundFace,null);assert.equal(s.pendingJumpStrength,1);
 assert.equal(s.grounded,false);assert.equal(s.grind,null);assert.equal(s.jumpBuffer,0);
 s.respawn(new Vector3(0,.1,0));assert(s.grounded);assert(s.groundFace);
});
test('rail seams preserve travel through multiple short segments in one step',()=>{
 const rails=Array.from({length:100},(_,i)=>({a:new Vector3(0,1,i*.11),b:new Vector3(0,1,(i+1)*.11)}));
 const s=new SkaterPhysics(new World(flat),rails);s.position.set(0,1.12,0);s.velocity.set(0,0,34);s.tryGrind();
 s.step(1/120,{grind:true});assert(s.grind);assert(Math.abs(s.position.z-(34-.8/120)/120)<1e-8);
 assert(Math.abs(s.velocity.length()-s.grind.speed)<1e-8,'jump-off velocity must track current grind speed');
});
test('a rail junction chooses the forward continuation regardless of file order',()=>{
 const start={a:new Vector3(0,1,0),b:new Vector3(0,1,1)},turn={a:start.b.clone(),b:new Vector3(1,1,1)},straight={a:start.b.clone(),b:new Vector3(0,1,3)};
 const s=new SkaterPhysics(new World(flat),[start,turn,straight]);s.position.set(0,1.12,.95);s.velocity.set(0,0,20);s.tryGrind();
 s.step(1/120,{grind:true});assert.equal(s.grind.rail,straight);assert(s.position.z>1);assert.equal(s.position.x,0);
});
test('original Marseille connected rail seams keep moving without a frozen transition frame',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille-triggers.json',import.meta.url))),rails=buildRailSegments(data.rails);
 let checked=0;
 for(const rail of rails){
  const length=rail.a.distanceTo(rail.b);if(length<.3)continue;
  const dir=rail.b.clone().sub(rail.a).normalize();
  if(!rails.some(r=>r!==rail&&r.a.distanceTo(rail.b)<.001&&r.b.clone().sub(r.a).normalize().dot(dir)>.2))continue;
  const s=new SkaterPhysics(new World([]),rails);s.grind={rail,t:1-.05/length,sign:1,speed:20,length};
  s.position.lerpVectors(rail.a,rail.b,s.grind.t).add(new Vector3(0,.12,0));s.velocity.copy(dir).multiplyScalar(20);
  const before=s.position.clone();s.step(1/120,{grind:true});assert(s.grind);assert(s.position.distanceTo(before)>.05);assert(s.grind.t>0);checked++;
 }
 assert(checked>10,'check connected seams from the actual Marseille rail graph');
});
test('grinding follows its authored chain instead of snapping onto an unrelated touching rail',()=>{
 const start={a:new Vector3(0,1,0),b:new Vector3(0,1,1),chain:1},unrelated={a:start.b.clone(),b:new Vector3(0,1,3),chain:2},authored={a:start.b.clone(),b:new Vector3(1,1,2),chain:1};
 const p=new SkaterPhysics(new World([]),[start,unrelated,authored]);p.grind={rail:start,t:.95,sign:1,speed:20,length:1};p.position.set(0,1.12,.95);
 p.step(1/120,{grind:true});assert.equal(p.grind.rail,authored);assert(p.position.x>0);
});
test('an airborne skater lands against a rising bowl even while moving upward',()=>{
 const ramp=[face([-10,0,0],[10,0,0],[10,10,10]),face([-10,0,0],[10,10,10],[-10,10,10])];
 const s=new SkaterPhysics(new World(ramp));s.position.set(0,2.06,0);s.heading=0;s.velocity.set(0,6,20);
 for(let i=0;i<30&&!s.grounded;i++)s.step(1/120,{});
 assert(s.grounded,'contact depends on motion relative to the slope, not vertical velocity');
 assert(s.velocity.y>0);assert(Math.abs(s.position.y-s.position.z-.06)<1e-6);assert(s.events.includes('land'));
});
test('swept landing catches a narrow platform crossed between fixed steps',()=>{
 const w=new World([face([-1,0,-.05],[1,0,-.05],[1,0,.05]),face([-1,0,-.05],[1,0,.05],[-1,0,.05])]);
 const hit=w.landing(new Vector3(0,1.06,-1),new Vector3(0,-.94,1));
 assert(hit);assert(hit.point.distanceTo(new Vector3(0,0,0))<1e-8);
 assert.equal(w.landing(new Vector3(0,-.94,1),new Vector3(0,1.06,-1)),null,'rising through the underside must not land');
});
test('swept landing intersects original Marseille bowl triangles',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/marseille.json',import.meta.url))),world=new World(data.collision);
 let checked=0;
 for(const f of world.faces){
  const n=f.normal.clone();if(n.y<0)n.negate();
  if(n.y<.3||n.y>.85||(f.surface&256))continue;
  const center=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3),up=new Vector3(0,.06,0);
  const from=center.clone().addScaledVector(n,.02).add(up),to=center.clone().addScaledVector(n,-.02).add(up);
  assert(world.landing(from,to),'original sloped face must intercept an airborne wheel path');checked++;
 }
 assert(checked>50,'exercise the original bowl geometry rather than a single synthetic ramp');
});
test('ollie rises and lands on original floor without sinking',()=>{
 const s=new SkaterPhysics(new World(flat));s.respawn(new Vector3(0,.1,0));let apex=0;
 for(let i=0;i<240;i++){s.step(1/120,{jump:i<40});apex=Math.max(apex,s.position.y);}
 const retail=JSON.parse(fs.readFileSync(new URL('./retail-free-air-evidence.json',import.meta.url))).cases.find(c=>c.kind==='baseline'),nativeApex=.06+Math.max(...retail.frames.map(r=>(retail.initial[1]-r.position[1])/(4096*80)));
 assert(Math.abs(apex-nativeApex)<.01,'smooth apex remains within1cm of the captured retail frame maximum');assert(s.grounded);assert(Math.abs(s.position.y-.06)<.001);
 assert.equal(s.events.filter(e=>e==='ollie').length,1);assert.equal(s.events.filter(e=>e==='land').length,1);
});
test('fast movement cannot pass through a vertical wall',()=>{
 const wall=[face([-20,0,-4],[20,0,-4],[20,5,-4]),face([-20,0,-4],[20,5,-4],[-20,5,-4])];
 const s=new SkaterPhysics(new World([...flat,...wall]));s.respawn(new Vector3(0,0,0));s.speed=34;
 for(let i=0;i<120;i++)s.step(1/120,{push:true});
 assert(s.position.z>-4);assert(s.position.z<=-3.5);
});
test('connected rail is catchable, and jumping releases the grind',()=>{
 const rail={a:new Vector3(0,1,0),b:new Vector3(0,1,-15)};
 const s=new SkaterPhysics(new World(flat),[rail]);s.respawn(new Vector3(.2,1.1,-4));s.position.y=1.1;s.grounded=false;s.airtime=.3;s.velocity.set(0,0,-12);s.jumpLock=0;
 s.step(1/120,{grind:true});assert(s.grind);s.step(1/120,{grind:true,jump:true});assert.equal(s.grind,null);assert(s.velocity.y>5&&s.velocity.y<10,'grind jump clears the rail with the requested lower pop');
});
test('Hangar roll-in reaches the skateable park and stays finite',()=>{
 const d=JSON.parse(fs.readFileSync(new URL('../dist/assets/hangar.json',import.meta.url)));
 const s=new SkaterPhysics(new World(d.collision));s.respawn(new Vector3(-1001,2154,2801).multiplyScalar(SCALE));
 const initial=s.position.clone();for(let i=0;i<360;i++)s.step(1/120,{push:true});
 assert(s.position.z<initial.z-40);assert(s.position.y<initial.y-10);assert(s.position.y>-1);assert(s.grounded);
 for(let i=0;i<3600;i++)s.step(1/120,{push:true,turn:.65,jump:i%130<8,grind:true});
 assert(s.position.toArray().every(Number.isFinite));
});
test('all converted texture references exist and animation matrices are finite',()=>{
 for(const name of ['hangar','hangar-objects','skater']){
  const data=JSON.parse(fs.readFileSync(new URL('../dist/assets/'+name+'.json',import.meta.url)));
  for(const m of data.meshes){assert.equal(m.positions.length/3,m.uvs.length/2);assert.equal(m.positions.length,m.colors.length);if(m.texture)assert(fs.existsSync(new URL('../dist/'+m.texture,import.meta.url)));}
 }
 const clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
 for(const c of clips)for(const f of c.frames){assert.equal(f.length,19);for(const m of f){assert.equal(m.length,12);assert(m.every(Number.isFinite));}}
});

test('landing a 180 preserves backward travel instead of reversing momentum',()=>{
 const s=new SkaterPhysics(new World(flat));s.respawn(new Vector3(0,.5,0),0);s.position.y=.5;s.grounded=false;s.velocity.set(0,-3,-10);s.jumpLock=0;
 for(let i=0;i<120&&!s.grounded;i++)s.step(1/120,{});
 assert(s.grounded);assert(s.speed<0,'a fakie landing must retain signed speed');const z=s.position.z;
 s.step(1/120,{});assert(s.position.z<z,'the board must continue along its incoming travel direction');assert(!s.events.includes('bail'));
});

test('backward rolling suppresses pushing while braking remains progressive',()=>{
 const s=new SkaterPhysics(new World(flat));s.respawn(new Vector3(0,0,0),0);s.speed=-10;s.step(1/120,{push:true,flipAfter:true});assert(s.speed>-10&&s.speed<0);assert.equal(s.kick.playback,null);assert(!s.events.includes('push'));
 s.speed=-10;s.step(1/120,{brake:true,flipAfter:true});assert(s.speed>-10&&s.speed<-9,'braking must decelerate without stopping instantly');
 for(let i=0;i<120;i++)s.step(1/120,{brake:true});assert(Math.abs(s.speed)<.01);
});

test('body collision does not push away from a triangle lying below the capsule',()=>{
 const w=new World([face([0,0,0],[10,0,0],[10,1,0])]),p=new Vector3(.1,0,.1),before=p.clone();
 assert.equal(w.walls(p),false);assert(p.distanceTo(before)<1e-10);
});

test('a flat-topped curb blocks riding but remains reachable with an ollie',()=>{
 const top=[face([-50,.6,-4],[50,.6,-4],[50,.6,-50]),face([-50,.6,-4],[50,.6,-50],[-50,.6,-50])];
 const wall=[face([-50,0,-4],[50,0,-4],[50,.6,-4]),face([-50,0,-4],[50,.6,-4],[-50,.6,-4])];
 for(const jump of [false,true]){
  const s=new SkaterPhysics(new World([...flat,...top,...wall]));s.respawn(new Vector3(0,0,0));s.speed=8;
  for(let i=0;i<240;i++)s.step(1/120,{push:true,jump:jump&&i>=20&&i<28});
  if(jump){assert(s.grounded);assert(s.position.z<-4);assert(Math.abs(s.position.y-.66)<.01);}
  else{assert(s.position.z>-4);assert(s.position.y<.2,'riding must not snap upward onto a curb');}
 }
});
