import test from 'node:test';import assert from 'node:assert/strict';import {helicopterAscent} from '../dist/level-animation.js';
test('helicopter respects startup delay and the original 25-frame first ascent stage',()=>{
 assert.equal(helicopterAscent(95/30).height,0);assert.equal(helicopterAscent(95/30).started,false);
 assert.equal(helicopterAscent(120/30).height,100/80);
 assert.equal(helicopterAscent(150/30).height,(100+240)/80);
 assert.equal(helicopterAscent(300/30).height,4300/80);assert(!helicopterAscent(300/30).visible);
 assert.equal(helicopterAscent(100).height,4300/80);
});
test('helicopter scripted position is independent of render update frequency',()=>{
 for(const fps of [30,60,120]){let time=0;for(let i=0;i<fps*5;i++)time+=1/fps;assert(Math.abs(helicopterAscent(time).height-helicopterAscent(5).height)<1e-9);}
});
