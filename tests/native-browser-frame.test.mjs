import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {nativeRenderMatrix,nativeBrowserMatrix,nativeVectorToBrowser,bodyFromWheel,wheelFromBody} from '../tools/reference/native-browser-frame.mjs';
import {Vector3,Matrix4,Quaternion} from '../dist/vendor/three.module.js';import {skaterOrientation} from '../dist/skater-orientation.js';
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url))),e=read('retail-render-frame-evidence.json'),ground=read('retail-ground-frame-evidence.json'),apply=(m,v,scale=1)=>[0,1,2].map(i=>(m[3*i]*v[0]+m[3*i+1]*v[1]+m[3*i+2]*v[2])*scale),S=v=>nativeVectorToBrowser(v);
test('434 retail render builds correct the Up column, retain physics orientation and arithmetic-shift position',()=>{
 assert.equal(e.cases.length,434);for(const row of e.cases){assert.deepEqual(nativeRenderMatrix(row.input.matrix),row.after.matrix);assert.deepEqual(row.after.physicsMatrix,row.input.matrix);assert.deepEqual(row.after.translation,row.input.position.map(v=>v>>12));}
});
test('captured native pitch pivots convert through body coordinates rather than applying70 units directly to wheel contact',()=>{
 const pitch=read('retail-air-frame-evidence.json').pitches;let compared=0;
 for(const row of pitch){const oldUp=S([row.input.matrix[1],row.input.matrix[4],row.input.matrix[7]]).map(v=>v/4096),nextUp=S([row.after.matrix[1],row.after.matrix[4],row.after.matrix[7]]).map(v=>v/4096),body=S(row.input.position).map(v=>v/4096/80),nextBody=S(row.after.position).map(v=>v/4096/80),wheel=wheelFromBody(body,oldUp),nextWheel=wheelFromBody(nextBody,nextUp);
  assert(new Vector3(...bodyFromWheel(wheel,oldUp)).distanceTo(new Vector3(...body))<1e-12);
  const actualPivot=new Vector3(...nextBody).addScaledVector(new Vector3(...nextUp),70/80),oldPivot=new Vector3(...body).addScaledVector(new Vector3(...oldUp),70/80);assert(actualPivot.distanceTo(oldPivot)<1e-12);
  const wheelPivot=new Vector3(...nextWheel).addScaledVector(new Vector3(...nextUp),70/80+30/80-.06);assert(wheelPivot.distanceTo(oldPivot)<1e-12);compared++;
 }assert.equal(compared,176);
});
test('converted native rendering agrees point-for-point with the browser frame for original animated skeletons and both stances',()=>{
 const clips=read('../dist/assets/animations.json').clips,poses=[0,14,26,34,150].map(index=>clips.find(c=>c.index===index).frames[0]);let comparisons=0;
 for(const row of e.cases.filter((_,i)=>i%7===0))for(const pose of poses)for(const mirrored of [false,true])for(const joint of pose){
  const converted=joint.slice(9).map(v=>v/80);if(mirrored)converted[0]*=-1;
  const nativeLocal=S(converted),nativeWorld=apply(row.after.matrix,nativeLocal,1/4096),browser=apply(nativeBrowserMatrix(row.input.matrix),converted);
  assert(new Vector3(...S(nativeWorld)).distanceTo(new Vector3(...browser))<1e-12);comparisons++;
 }assert(comparisons>10000);
});
test('native ground-frame Front and Up map to the existing mesh heading and handedness on flat and sloped surfaces',()=>{
 for(const row of ground.cases){const {input:c,after:a}=row;if(c.counter>=25)continue;
  const up=new Vector3(...S(a.up)).normalize(),front=new Vector3(...S([c.matrix[2],c.matrix[5],c.matrix[8]]));
  if(Math.hypot(front.x,front.z)<.01)continue;
  // This checks the browser ground projection convention where incoming Front
  // is horizontal. Pitched seeds exercise source arithmetic in the other suite.
  if(Math.abs(front.y)>.001||Math.abs(up.y)<.001)continue;
  const expected=skaterOrientation(up,Math.atan2(-front.x,-front.z)),m=nativeBrowserMatrix(a.matrix),matrix=new Matrix4().set(m[0],m[1],m[2],0,m[3],m[4],m[5],0,m[6],m[7],m[8],0,0,0,0,1),actual=new Quaternion().setFromRotationMatrix(matrix).normalize();
  assert(actual.angleTo(expected)<.002,'source ground basis and mesh heading agree');
 }
});
