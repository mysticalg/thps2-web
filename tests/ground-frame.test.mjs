import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const evidence=JSON.parse(fs.readFileSync(new URL('retail-ground-frame-evidence.json',import.meta.url))),rows=[...evidence.cases,...evidence.traces.flat()],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),front=m=>[m[2],m[5],m[8]];

test('722 captured ground-owner calls and192 trace frames preserve the exact counter gates and cached fields',()=>{
 assert.equal(evidence.cases.length,722);assert.equal(evidence.traces.flat().length,192);
 for(const {input:c,after:a} of rows){assert.equal(a.counter,c.counter);if(c.counter<25)continue;assert.deepEqual(a.matrix,c.matrix);assert.deepEqual(a.previous,c.previous);assert.deepEqual(a.front,c.cached?.front??[123,456,789]);assert.deepEqual(a.right,c.cached?.right??[987,654,321]);assert.deepEqual(a.up,c.cached?.up??[-123,-456,-789]);}
});

test('active native ground frames normalize the quarter-step normal, rebuild the reflected basis and refresh FRU',()=>{
 for(const {input:c,after:a} of rows){if(c.counter>=25)continue;
  const target=c.counter===24?c.normal:c.normal.map((v,i)=>c.previous[i]+((v-c.previous[i])>>2));
  assert(dot(target,a.up)/(norm(target)*norm(a.up))>.999999,'normal direction');
  for(const v of [a.up,a.right,a.front])assert(Math.abs(norm(v)-4096)<6,'fixed-point basis length');
  const right=cross(front(c.matrix),a.up).map(v=>v>>12);if(norm(right))assert(dot(right,a.right)/(norm(right)*norm(a.right))>.999999,'Right=Front cross Up');else assert.deepEqual(a.right,[4096,0,0],'native normalization zero-vector fallback');
  assert.deepEqual(a.front,cross(a.up,a.right).map(v=>v>>12),'Front is the unnormalized fixed-point Up cross Right');
  assert.deepEqual(a.previous,a.up);assert.deepEqual(a.matrix,[a.right[0],a.up[0],a.front[0],a.right[1],a.up[1],a.front[1],a.right[2],a.up[2],a.front[2]]);
  assert(dot(a.right,cross(a.up,a.front))<0,'native ground matrix has negative determinant');
 }
});

test('ground orientation reads the matrix Front rather than stale cached Front/Up',()=>{
 const [a,b]=evidence.cases.slice(-2);assert.deepEqual(a.after,b.after);assert.deepEqual(a.after.matrix,[4096,0,0,0,-4096,0,0,0,4096]);
 for(const trace of evidence.traces)for(let i=1;i<trace.length;i++){assert.deepEqual(trace[i].input.matrix,trace[i-1].after.matrix);assert.deepEqual(trace[i].input.previous,trace[i-1].after.previous);}
});
