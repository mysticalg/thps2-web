import test from 'node:test';import assert from 'node:assert/strict';import {FrameBudget,renderingMode,shadowMode} from '../dist/render-quality.js';
test('auto targets sustained slow frames without changing physics or HD assets, and respects ratio bounds',()=>{
 const budget=new FrameBudget('auto',2);assert.equal(budget.ratio,1.5);for(let i=0;i<800;i++)budget.observe(32,8,true);assert(budget.ratio<1.5&&budget.ratio>=1.5*.65);const reduced=budget.ratio;for(let i=0;i<1200;i++)budget.observe(16.67,5,true);assert(budget.ratio>reduced&&budget.ratio<=1.5);assert(budget.snapshot().fps>59);
});
test('hidden/paused samples do not tune quality, slow visible intervals remain in measured FPS, and fixed profiles stay fixed',()=>{
 const b=new FrameBudget('auto',1);for(let i=0;i<600;i++)b.observe(100,0,false);assert.equal(b.ratio,1);assert.equal(b.snapshot().fps,0);b.observe(5000,20,true);assert.equal(b.snapshot().fps,0,'resume interval is not a rendered frame');b.observe(300,20,true);assert.equal(b.snapshot().p95,300);b.observe(1500,20,true);assert.equal(b.snapshot().p95,1500,'long visible hitches must not disappear from FPS statistics');
 for(const mode of ['high','performance']){const fixed=new FrameBudget(mode,2);for(let i=0;i<600;i++)fixed.observe(50,5,true);assert.equal(fixed.ratio,mode==='high'?2:1);}
 assert.equal(renderingMode('unknown'),'auto');assert.equal(shadowMode('unknown'),'skaters');
});
