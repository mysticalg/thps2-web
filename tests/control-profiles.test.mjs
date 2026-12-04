import test from 'node:test';import assert from 'node:assert/strict';
import {ControlProfile,PointSteering} from '../dist/control-profiles.js';import {ArcadeCamera} from '../dist/arcade-camera.js';
import {World,SkaterPhysics} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {skatingSnapshot,verifySkatingFrame} from '../dist/skating-replay.js';
const pad=()=>({axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))});
test('THPS720 held forward follows changing camera bearings without releasing the stick',()=>{const c=new ControlProfile('720'),p=pad();p.axes[1]=-1;let heading=0;for(let i=0;i<200;i++){const reference=i*.05,input=c.read({pad:p,heading,reference,cameraRelative:true,cameraOffset:.2});heading=input.aimHeading;assert(Math.abs(Math.atan2(Math.sin(heading-reference),Math.cos(heading-reference)))<1e-8);}});
const face=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)}),flat=[face([-100,0,-100],[100,0,-100],[100,0,100]),face([-100,0,-100],[100,0,100],[-100,0,100])];
test('720 requires X to kick and uses RT for flips; pointing alone never kicks or requests the explicit transfer override',()=>{
 const c=new ControlProfile('720'),p=pad();p.axes[1]=-1;let input=c.read({pad:p});assert(!input.push&&!input.flip&&!input.transfer);assert(input.roll);assert.equal(input.direction,1);
 p.buttons[2].pressed=true;input=c.read({pad:p});assert(input.push&&!input.flip);p.buttons[2].pressed=false;p.buttons[7].pressed=true;input=c.read({pad:p});assert(!input.push&&input.flip);
 p.buttons[6].pressed=true;input=c.read({pad:p});assert(!input.transfer&&input.flip&&input.grab&&!input.brake);
});
test('Traditional uses Up/X kicks, RT flips, LT grabs, Down/B braking and left/right air spin',()=>{
 const c=new ControlProfile('traditional'),p=pad();p.axes=[1,-1,0,0];p.buttons[2].pressed=true;let input=c.read({pad:p});assert(input.push&&!input.flip&&input.transfer);assert.equal(input.spinRate,undefined);assert(input.nativeAir);assert.equal(input.turn,1);assert.equal(input.aimHeading,undefined);
 p.buttons[2].pressed=false;p.axes=[0,1,0,0];input=c.read({pad:p});assert(input.brake&&!input.push);p.axes=[0,0,0,0];p.buttons[7].pressed=true;assert(c.read({pad:p}).flip&&!c.read({pad:p}).push);p.buttons[6].pressed=true;assert(c.read({pad:p}).grab&&!c.read({pad:p}).brake);
});

test('LT and RT support partial analogue travel and never transfer, brake or kick in either profile',()=>{
 for(const mode of ['traditional','720']){const c=new ControlProfile(mode),p=pad();p.buttons[6]={pressed:false,value:.3};let input=c.read({pad:p});assert(input.grab&&!input.flip&&!input.brake&&!input.manualExit&&!input.push&&!input.transfer);p.buttons[7]={pressed:false,value:.3};input=c.read({pad:p});assert(input.grab&&input.flip&&!input.brake&&!input.push&&!input.transfer);p.buttons[6].value=.1;p.buttons[7].value=.1;input=c.read({pad:p});assert(!input.grab&&!input.flip);p.buttons[1].pressed=true;assert(c.read({pad:p}).brake&&c.read({pad:p}).manualExit&&!c.read({pad:p}).grab);}
});

test('Traditional preserves raw signed analogue steering separately from digital left/right',()=>{
 const c=new ControlProfile('traditional'),p=pad();p.axes[0]=.5;let input=c.read({pad:p});assert.equal(input.steerAxis,64);assert(!input.steerLeft&&!input.steerRight);p.buttons[14].pressed=true;input=c.read({pad:p});assert(input.steerLeft&&!input.steerRight);assert.equal(input.steerAxis,64);p.axes[0]=-1;assert.equal(c.read({pad:p}).steerAxis,-128);p.axes[0]=1;assert.equal(c.read({pad:p}).steerAxis,127);p.axes[1]=31/128;assert.equal(c.read({pad:p}).steerVertical,31);p.axes[1]=30/128;assert.equal(c.read({pad:p}).steerVertical,30);
});
test('720 points the body once, then a held direction stops turning on the ground or in the air',()=>{
 for(const air of [false,true]){const p=new SkaterPhysics(new World(air?[]:flat)),c=new ControlProfile('720'),controller=pad();p.respawn(new Vector3(0,air?100:0,0),0);p.grounded=!air;controller.axes[0]=1;
  for(let i=0;i<60;i++)p.step(1/120,c.read({pad:controller,heading:p.heading}));assert(Math.abs(p.heading+Math.PI/2)<1e-9);
  const heading=p.heading;for(let i=0;i<60;i++)p.step(1/120,c.read({pad:controller,heading:p.heading}));assert.equal(p.heading,heading);
 }
});
test('one or two circular stick turns produce matching body turns at different frame rates without redirecting air velocity',()=>{
 for(const hz of [30,60,120])for(const turns of [1,2]){
  const p=new SkaterPhysics(new World([])),c=new ControlProfile('720'),controller=pad();p.respawn(new Vector3(0,100,0),0);p.grounded=false;p.velocity.set(4,5,2);
  for(let i=0;i<=hz;i++){const a=-Math.PI/2+i/hz*2*Math.PI*turns;controller.axes=[Math.cos(a),Math.sin(a),0,0];p.step(1/hz,c.read({pad:controller,heading:p.heading}));}
  assert(Math.abs(p.heading+turns*2*Math.PI)<1e-8);assert.equal(p.velocity.x,4);assert.equal(p.velocity.z,2);
 }
});
test('720 steering changes the actual rolling direction while standing direction input alone stays still',()=>{
 const p=new SkaterPhysics(new World(flat)),c=new ControlProfile('720'),controller=pad();p.respawn(new Vector3(),0);controller.axes[0]=1;
 const standing=p.position.clone();for(let i=0;i<120;i++)p.step(1/120,c.read({pad:controller,heading:p.heading}));assert(p.position.distanceTo(standing)<1e-8);assert.equal(p.kick.playback,null);
 controller.buttons[2].pressed=true;for(let i=0;i<120;i++)p.step(1/120,c.read({pad:controller,heading:p.heading}));assert(p.position.x< -1);assert(Math.abs(p.position.z)<1e-8);
});
test('720 resolves the native fakie frame and follows a new point direction instead of pinning backward momentum',()=>{
 const p=new SkaterPhysics(new World(flat));p.respawn(new Vector3(),0);p.speed=-10;p.velocity.set(0,0,-10);
 p.step(1/120,{absolute:true,aimHeading:Math.PI});assert(p.speed>0);assert(p.stanceMirrored);assert(p.velocity.z<0);
 for(let i=0;i<60;i++)p.step(1/120,{absolute:true,aimHeading:0});assert(p.speed>0);assert(p.velocity.z>0);assert(Math.abs(p.velocity.x)<.01);
});
test('point steering resets at the centre and mode changes do not carry a queued spin',()=>{
 const s=new PointSteering();assert.equal(s.update(0,-1,0),0);s.update(1,0,0);assert.equal(s.update(0,0,0),undefined);assert.equal(s.update(0,-1,8*Math.PI),8*Math.PI);
 const c=new ControlProfile('720');c.read({pad:{axes:[1,0],buttons:[]}});c.setMode('traditional');assert.equal(c.point.target,null);
});
test('the 720 follow view keeps a stable compass through body movement and returns to the same position after a jump',()=>{
 const view=new ArcadeCamera();view.reset(Math.PI);const start=new Vector3(2,0,3),a=view.frame(start),b=view.frame(start.clone().add(new Vector3(20,50,10)));
 assert(1-Math.abs(a.quaternion.dot(b.quaternion))<1e-12);assert(a.camera.clone().sub(start).distanceTo(b.camera.clone().sub(new Vector3(22,50,13)))<1e-8);assert.deepEqual(view.frame(start).camera.toArray(),a.camera.toArray());
});
test('absolute inputs, kick choice and applied air rotation reproduce through physics replay',()=>{
 const p=new SkaterPhysics(new World([]));p.respawn(new Vector3(0,100,0),0);p.grounded=false;const before=skatingSnapshot(p),input={absolute:true,aimHeading:-Math.PI/2,push:false,transfer:false,roll:true,spinRate:0};p.step(1/120,input);
 assert(verifySkatingFrame(new SkaterPhysics(new World([])),{before,input,dt:1/120,after:skatingSnapshot(p),events:p.events.slice()}).matches);
});
test('both profiles steer the same world path after a backwards landing, and720 carries no extra full turn into the next ollie',()=>{
 for(const mode of ['720','traditional']){
  const normal=new SkaterPhysics(new World(flat)),fakie=new SkaterPhysics(new World(flat)),a=new ControlProfile(mode),b=new ControlProfile(mode),controller=pad();normal.respawn(new Vector3(),0);fakie.respawn(new Vector3(),Math.PI);normal.speed=10;normal.velocity.set(0,0,10);fakie.speed=-10;fakie.velocity.set(0,0,10);controller.axes=[0,-1,0,0];
  const input=(p,c)=>c.read({pad:controller,heading:p.heading,reference:0,grounded:p.grounded});
  for(let i=0;i<60;i++){normal.step(1/120,input(normal,a));fakie.step(1/120,input(fakie,b));assert(normal.position.distanceTo(fakie.position)<1e-8);}
  assert(fakie.stanceMirrored);assert(fakie.speed>0);
  controller.axes=[.6,-.8,0,0];for(let i=0;i<60;i++){normal.step(1/120,input(normal,a));fakie.step(1/120,input(fakie,b));assert(normal.position.distanceTo(fakie.position)<1e-8);}
  controller.axes=[0,-1,0,0];for(let i=0;i<60;i++){normal.step(1/120,input(normal,a));fakie.step(1/120,input(fakie,b));}
  fakie.jumpLock=0;fakie.jump();const heading=fakie.heading;for(let i=0;i<20;i++)fakie.step(1/120,input(fakie,b));assert(Math.abs(fakie.heading-heading)<1e-8,'a frame rebase must not queue a360 in '+mode);
 }
});
test('720 can ollie on the same tick as native fakie resolution without an extra spin between input samples',()=>{
 for(const hz of [30,60,120]){
  const p=new SkaterPhysics(new World(flat)),profile=new ControlProfile('720'),controller=pad();p.respawn(new Vector3(),Math.PI);p.speed=-10;p.velocity.set(0,0,10);p.jumpLock=0;controller.axes[1]=-1;
  const input=profile.read({pad:controller,heading:p.heading,reference:0,grounded:true});p.step(1/120,{...input,jump:true});assert(!p.grounded);assert(p.stanceMirrored);const heading=p.heading;
  for(let i=0;i<120/hz;i++)p.step(1/120,input);assert(Math.abs(p.heading-heading)<1e-9,'one input packet must not carry a hidden360 at '+hz+'Hz');
 }
});

test('720 stick directions preserve their angle in the supported plane through steep and vertical transitions',()=>{
 for(const degrees of [0,70,85,89,90])for(const angle of [0,.02,Math.PI/4,Math.PI/2,-Math.PI/2]){
 const a=degrees*Math.PI/180,n=new Vector3(0,Math.cos(a),-Math.sin(a)),rise=new Vector3(0,Math.sin(a),Math.cos(a)),v=[new Vector3(-100,0,0).addScaledVector(rise,-100),new Vector3(100,0,0).addScaledVector(rise,-100),new Vector3(100,0,0).addScaledVector(rise,100),new Vector3(-100,0,0).addScaledVector(rise,100)],w=new World([face(v[0].toArray(),v[1].toArray(),v[2].toArray()),face(v[0].toArray(),v[2].toArray(),v[3].toArray())]),p=new SkaterPhysics(w);p.position.copy(n).multiplyScalar(.06);p.normal.copy(n);p.groundFace=w.faces[0];p.grounded=true;p.heading=angle;p.speed=24;p.velocity.set(Math.sin(angle)*24,Math.cos(angle)*rise.y*24,Math.cos(angle)*rise.z*24);p.step(1/120,{absolute:true,aimHeading:angle});
 const expected=new Vector3(Math.sin(angle),Math.cos(angle)*rise.y,Math.cos(angle)*rise.z),gravity=new Vector3(0,-6500/4096*900/80,0).projectOnPlane(n),withoutGravity=p.velocity.clone().sub(gravity.multiplyScalar(1/120)).normalize();assert(expected.angleTo(withoutGravity)<1e-6,degrees+' degree point direction '+angle);assert(p.grounded);assert(p.position.toArray().every(Number.isFinite));
 }
});

test('720 held pointing stays in its initial world frame when a chase camera turns, then centres into the new view',()=>{const s=new PointSteering(),first=s.update(1,0,0,.2);for(const reference of [.4,1,2,-2])assert.equal(s.update(1,0,first,reference),first);assert.equal(s.update(0,0,first,2),undefined);const next=s.update(0,-1,first,2);assert(Math.abs(Math.atan2(Math.sin(next-2),Math.cos(next-2)))<1e-8);});
test('right-stick click is reserved for the camera instead of requesting a manual in either profile',()=>{for(const mode of ['traditional','720']){const p=pad();p.buttons[11].pressed=true;const input=new ControlProfile(mode).read({pad:p});assert(!input.manual&&!input.flip&&!input.grab&&!input.grind);p.buttons[10].pressed=true;const chord=new ControlProfile(mode).read({pad:p});assert(chord.manual&&!chord.nollie);p.buttons[11].pressed=false;assert(new ControlProfile(mode).read({pad:p}).nollie);assert(new ControlProfile(mode).read({pressed:key=>key==='manual'}).manual);}});


test('720 held pointing tracks deliberate camera orbit through wraparound without extra stick turns',()=>{
 for(const hz of [30,60,120]){const c=new ControlProfile('720'),controller=pad();controller.axes[1]=-1;let previous=0;
  for(let tick=0;tick<=hz*4;tick++){const angle=tick/hz*2.4,wrapped=Math.atan2(Math.sin(angle),Math.cos(angle)),input=c.read({pad:controller,reference:wrapped,cameraOffset:wrapped,heading:previous,attached:true});assert(Math.abs(input.aimHeading-angle)<1e-8);assert(Math.abs(input.aimHeading-previous)<=2.4/hz+1e-8);previous=input.aimHeading;}
  const held=c.read({pad:controller,reference:-2,cameraOffset:Math.atan2(Math.sin(9.6),Math.cos(9.6)),heading:previous,attached:true});assert(Math.abs(held.aimHeading-previous)<1e-8,'automatic framing cannot steer a held gesture');
 }
});
