import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';import {sharedContactEdge} from '../dist/contact-edges.js';
const face=(...p)=>Object.fromEntries(p.map((v,i)=>[['a','b','c'][i],new Vector3(...v)]));
test('contact joins full and partially subdivided edges in either direction without mutating faces',()=>{
 const a=face([0,0,0],[4,0,0],[0,0,4]);
 for(const ends of [[[0,0,0],[4,0,0]],[[2,0,0],[4,0,0]],[[3,0,0],[1,0,0]]]){
  const b=face(...ends,[2,3,0]),before=JSON.stringify([a,b]),length=new Vector3(...ends[0]).distanceTo(new Vector3(...ends[1]));
  for(const pair of [[a,b],[b,a]]){const edge=sharedContactEdge(...pair);assert.equal(edge.length,2);assert.equal(edge[0].distanceTo(edge[1]),length);}
  assert.equal(JSON.stringify([a,b]),before);
 }
});
test('contact never joins a point touch, parallel gap or separated collinear span',()=>{
 const a=face([0,0,0],[4,0,0],[0,0,4]);
 for(const b of [face([4,0,0],[5,0,0],[5,3,0]),face([0,.001,0],[4,.001,0],[2,3,0]),face([4.001,0,0],[5,0,0],[5,3,0])])assert.deepEqual(sharedContactEdge(a,b),[]);
});
