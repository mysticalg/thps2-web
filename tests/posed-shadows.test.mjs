import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';import {World} from '../dist/physics.js';import {PosedSkaterShadow} from '../dist/posed-shadows.js';import {samplePose,skinSkater} from '../dist/skater-pose.js';
const load=name=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+name,import.meta.url))),model=load('skater.json'),rig=load('skater-animation-rig.json'),clips=load('animations.json').clips;
function actor(){const group=new T.Group(),mask=new T.Texture(),meshes=model.meshes.map(m=>{const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(m.positions.map(v=>v/80),3)).setAttribute('uv',new T.Float32BufferAttribute(m.uvs,2)),material=new T.MeshBasicMaterial();material.userData.sourceMap=mask;const mesh=new T.Mesh(geometry,material);group.add(mesh);return mesh;});return {group,meshes,mask};}
function receiver(slope=0){const p=(x,z)=>[x*80,x*slope*80,z*80];return new World([{a:p(-100,-100),b:p(-100,100),c:p(100,100)},{a:p(-100,-100),b:p(100,100),c:p(100,-100)}]);}
function positions(s){return [...s.geometry.attributes.position.array.slice(0,s.geometry.drawRange.count*3)];}

test('shadows project the changing skinned silhouette and board onto flat and sloping receivers',()=>{
 for(const slope of [0,.45]){const a=actor(),s=new PosedSkaterShadow(),w=receiver(slope);a.group.position.set(0,2,0);skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='ride'),0));s.update(w,a.meshes,null,1);assert(s.visible);assert(s.geometry.drawRange.count>300);const riding=positions(s);assert(riding.every(Number.isFinite));
  for(let i=0;i<riding.length;i+=3)assert(Math.abs((riding[i+1]-slope*riding[i])/Math.hypot(1,slope)-.004)<2e-6,'receiver normal clearance');
  skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='indy'),.4,false));s.update(w,a.meshes,null,1);assert.notDeepEqual(positions(s),riding,'the shadow must change with actual limbs and board');
  assert(s.material.every(m=>m.map===a.mask&&m.stencilWrite&&m.stencilFunc===T.NotEqualStencilFunc&&!m.depthWrite));let sourceDisposed=false;a.mask.addEventListener('dispose',()=>sourceDisposed=true);s.dispose();assert(!sourceDisposed,'shadow disposal must keep shared character textures');
 }
});

test('Marseille shadow follows an elevated skater and the selected light direction without an oval texture',()=>{
 const a=actor(),s=new PosedSkaterShadow(),w=new World(load('marseille.json').collision);a.group.position.set(48.4,10,-4.6);skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='ollie'),.1,false));s.update(w,a.meshes,{direction:new T.Vector3(.3,-1,.1)},1);assert(s.visible);const first=positions(s);s.update(w,a.meshes,{direction:new T.Vector3(-.3,-1,-.1)},1);assert(s.visible);assert.notDeepEqual(positions(s),first);assert(s.material.every(m=>m.map===a.mask));s.update(w,[],null,1);assert(!s.visible);s.dispose();
});

test('invisible bail parts do not leave ghost triangles in the projected shadow',()=>{
 const a=actor(),s=new PosedSkaterShadow(),w=receiver();a.group.position.set(0,2,0);skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='ride'),0));s.update(w,a.meshes,null,1);const initial=positions(s);assert(initial.length>0);for(const mesh of a.meshes)mesh.visible=false;s.update(w,a.meshes,null,1);assert.equal(s.geometry.drawRange.count,0);assert(!s.visible);for(const mesh of a.meshes)mesh.visible=true;s.update(w,a.meshes,null,1);assert.deepEqual(positions(s),initial);s.dispose();
});

test('the local silhouette follows every rendered frame instead of stepping at10 or20 Hz',()=>{
 const a=actor(),s=new PosedSkaterShadow(),w=receiver(),clip=clips.find(c=>c.name==='ride');a.group.position.set(0,2,0);let version=s.geometry.attributes.position.version,previous;
 for(let i=0;i<60;i++){a.group.position.x=i/60;skinSkater(a.meshes,rig,samplePose(clip,i/60,true));s.update(w,a.meshes,null,1/60);assert.equal(s.geometry.attributes.position.version,++version);const next=positions(s);if(previous)assert.notDeepEqual(next,previous);previous=next;}s.dispose();
});

test('steep and wall-tagged receivers retain the silhouette instead of projecting through to a lower floor',()=>{
 const a=actor(),s=new PosedSkaterShadow(),w=receiver(8);for(const f of w.queryFaces)f.surface|=256;a.group.position.set(0,6,0);skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='ride'),0));s.update(w,a.meshes,{direction:new T.Vector3(.2,-1,0).normalize()},1);assert(s.visible);const out=positions(s);for(let i=0;i<out.length;i+=3)assert(Math.abs((out[i+1]-8*out[i])/Math.sqrt(65)-.004)<3e-6);s.dispose();
});

test('vertical walls receive contact shadows even when no floor is directly below the caster',()=>{
 const a=actor(),s=new PosedSkaterShadow(),f=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80),surface:256}),w=new World([f([0,-10,-10],[0,10,-10],[0,10,10]),f([0,-10,-10],[0,10,10],[0,-10,10])]);a.group.position.set(1,5,0);skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='ride'),0));s.update(w,a.meshes,{direction:new T.Vector3(-1,-.2,0).normalize()},1);assert(s.visible);const out=positions(s);for(let i=0;i<out.length;i+=3)assert(Math.abs(out[i]-.004)<1e-6);s.dispose();
});

test('creases are clipped to their receiving planes rather than connected by floating shadow triangles',()=>{
 const a=actor(),s=new PosedSkaterShadow(),f=(a,b,c)=>({a:a.map(v=>v*80),b:b.map(v=>v*80),c:c.map(v=>v*80)}),w=new World([f([0,0,-10],[0,10,-10],[0,10,10]),f([0,0,-10],[0,10,10],[0,0,10]),f([0,0,-10],[0,0,10],[10,0,10]),f([0,0,-10],[10,0,10],[10,0,-10])]);a.group.position.set(1.2,1,0);skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='ride'),0));s.update(w,a.meshes,{direction:new T.Vector3(-.7,-1,0).normalize()},1);assert(s.visible);const out=positions(s);let floor=0,wall=0;for(let i=0;i<out.length;i+=9){const onFloor=[1,4,7].every(k=>Math.abs(out[i+k]-.004)<2e-6),onWall=[0,3,6].every(k=>Math.abs(out[i+k]-.004)<2e-6);assert(onFloor||onWall,'every triangle must belong to a receiver plane');floor+=onFloor;wall+=onWall;}assert(floor>0&&wall>0);s.dispose();
});

test('low sun, weak lighting and lamps below the skater cannot trigger a whole-shadow alpha cutoff',()=>{
 for(const light of [{direction:new T.Vector3(.995,-.07,0).normalize(),opacity:.08},{direction:new T.Vector3(0,-1,0),opacity:.03},{position:new T.Vector3(0,0,0),opacity:.2}]){const a=actor(),s=new PosedSkaterShadow();a.group.position.set(0,2,0);skinSkater(a.meshes,rig,samplePose(clips.find(c=>c.name==='ride'),0));s.update(receiver(),a.meshes,light,1);assert(s.visible);assert(s.material.every(m=>m.opacity>m.alphaTest&&m.opacity<=.2));s.dispose();}
});
