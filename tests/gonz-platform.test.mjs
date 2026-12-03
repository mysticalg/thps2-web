import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {GonzPlatform,ScriptCameraShake} from '../dist/gonz-platform.js';import {PlatformCollider} from '../dist/platform-collider.js';import {World} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url))),data=read('dist/assets/school-ii-mechanisms.json'),evidence=read('tests/retail-gonz-platform-evidence.json');
test('Gonz platform agrees with720 retail AI ticks on signal/wait ordering, signed angular integration and all output requests',()=>{
 assert.equal(data.sourceSha256,evidence.sourceSha256);assert.equal(data.retailExeSha256,evidence.retailExeSha256);assert.deepEqual(data.gonz.words,evidence.words);
 for(const c of evidence.cases){const p=new GonzPlatform(data.gonz.words,data.gonz.angles);for(const row of c.frames){assert.deepEqual(p.tick(row.signal),row.calls,'outputs at'+row.frame);for(const key of ['cursor','wait','active','angles','angularVelocity','angularAcceleration'])assert.deepEqual(p[key],row[key],key+' at'+row.frame);}}
});
test('signals never restart the finished mechanism and interpolation follows the short wrapped angle',()=>{
 const p=new GonzPlatform(data.gonz.words);p.signal();for(let i=0;i<180;i++)p.tick();assert(!p.active);assert.equal(p.angles[2],904);p.signal();for(let i=0;i<20;i++)assert.deepEqual(p.tick(),[]);assert.equal(p.angles[2],904);p.previous=[0,0,4090];p.angles=[0,0,6];assert.equal(p.interpolatedAngles(.5)[2],4096);
});

test('camera shake setup and rail activation retain the captured native values',()=>{
 for(const row of evidence.cameraSetup){assert.deepEqual(data.cameraShake.amplitudes[row.magnitude],row.amplitude);assert.deepEqual(data.cameraShake.speed,row.speed);assert.deepEqual(data.cameraShake.decay,row.decay);}
 for(const row of evidence.railActivation)assert.equal(row.result,row.enabled);
 const shake=new ScriptCameraShake(data.cameraShake);for(const magnitude of [1,2]){shake.trigger(magnitude);let seen=false;for(let i=0;i<16;i++){shake.tick(i);seen||=shake.angles(.5).some(v=>Math.abs(v)>.001);}assert(seen);assert(!shake.active);assert.deepEqual(shake.angles(.5),[0,0,0]);}
});

test('the36 original platform triangles follow source angles while the static park index stays intact',()=>{
 const library=read('dist/assets/school-ii-objects.json'),source=[];for(const mesh of library.meshes)for(let i=0;i<mesh.objectIds.length;i++)if(mesh.objectIds[i]===data.gonz.prototype.object){const v=mesh.positions.slice(i*9,i*9+9);source.push({a:v.slice(0,3),b:v.slice(3,6),c:v.slice(6),flags:mesh.faceFlags[i],surface:mesh.surfaceFlags[i]});}assert.deepEqual(data.gonz.collision,source,'collision uses the original prototype vertices and flags');
 const world=new World([]),staticIndex=world.rayIndex,staticCells=world.cells,c=new PlatformCollider(data.gonz,world),base=data.gonz.prototype.position,position=data.gonz.position;
 assert.equal(c.world.faces.length,36);for(const angle of [0,200,930,904,0]){c.update([0,0,angle]);const r=-angle*Math.PI/2048,co=Math.cos(r),si=Math.sin(r);for(let i=0;i<36;i++)for(const k of ['a','b','c']){const source=data.gonz.collision[i][k],x=(source[0]-base[0])/80,y=(source[1]-base[1])/80,expected=[x*co-y*si+position[0]/80,x*si+y*co+position[1]/80,(source[2]-base[2]+position[2])/80];assert(c.world.faces[i][k].distanceTo(new Vector3(...expected))<1e-8);}assert.equal(world.rayIndex,staticIndex);assert.equal(world.cells,staticCells);assert.equal(world.dynamicWorlds.size,1);assert.equal(c.update([0,0,angle]),false);}
});

test('dynamic collision and camera queries follow the falling beam and discard its old bounds',()=>{
 const world=new World([]),c=new PlatformCollider(data.gonz,world),mid=new Vector3(...data.gonz.position).multiplyScalar(1/80).add(new Vector3(0,5,0)),from=mid.clone().add(new Vector3(-2,0,0)),to=mid.clone().add(new Vector3(2,0,0)),before=world.cameraBlocker(from,to);assert(before);assert.equal(before.face.source,'school-ii-platform');assert([...world.nearby(mid.x,mid.z)].some(f=>f.object===270));
 c.update([0,0,904]);assert.equal(world.cameraBlocker(from,to),null);const a=-904*Math.PI/2048,moved=new Vector3(...data.gonz.position).multiplyScalar(1/80).add(new Vector3(-5*Math.sin(a),5*Math.cos(a),0)),after=world.cameraBlocker(moved.clone().add(new Vector3(0,2,0)),moved.clone().add(new Vector3(0,-2,0)));assert(after);assert.equal(after.face.object,270);c.update([0,0,0]);assert(world.cameraBlocker(from,to));
});
