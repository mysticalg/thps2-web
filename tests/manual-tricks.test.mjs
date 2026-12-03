import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AirTrickScript} from '../dist/trick-script.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),bank=read('../dist/assets/trick-table.json'),clips=read('../dist/assets/animations.json').clips;

test('manual entry and exit bytecodes agree with128 executed retail cases, including controlled crouch/forward and speed branches',()=>{
 const fixture=read('./retail-manual-script-evidence.json');assert.equal(fixture.tricksSha256,bank.sha256);assert.equal(fixture.cases.length,128);
 for(const row of fixture.cases){
  const vm=new AirTrickScript(bank,clips,{random:()=>0});let stage='entry';
  for(let i=0;i<row.steps.length;i++){
   const step=row.steps[i];
   if(!i)vm.start({script:row.root,action:'manual',kind:'manual'},{state:0,initialClip:0,fromGround:row.fromGround,speedUnits:row.speed,crouched:row.crouched,push:row.push});
   else if(step.stage!==stage){vm.frame=step.frame;vm.exitManual(step.stage==='jump');stage=step.stage;}
   else{vm.frame=step.frame;vm.run();}
   assert.equal(vm.cursor,step.cursor,'cursor '+row.root+'/'+i+'/'+row.exit);assert.equal(vm.clip.index,step.clip,'clip '+row.root+'/'+i);assert.equal(vm.active,step.active);assert.equal(vm.doingTrick,step.doing);
   assert.equal(vm.manual,step.manual);assert.equal(vm.offCursor,step.off);assert.equal(vm.jumpCursor,step.jump);assert.equal(vm.holdRate,step.holdRate);assert.equal(vm.manualLimit,step.manualLimit);
   const expected=step.calls.flatMap(c=>c.type==='sound'?[c]:c.address==='0x800109cc'?[{type:'award',name:bank.records[c.args[1]-0x80160000-1].text.replace(/[{}]/g,''),points:c.args[2],lock:c.args[3]}]:[]);
   assert.deepEqual(vm.drain().filter(e=>['sound','award'].includes(e.type)),expected,'outputs '+row.root+'/'+i);
  }
 }
});

test('all manual variants reach their named hold pose, keep animating after script end, and clear on reset',()=>{
 const names=new Set();
 for(const row of bank.catalog.filter(r=>r.kind==='manual')){
  const vm=new AirTrickScript(bank,clips,{random:()=>0});vm.start({...row,kind:'manual',action:'manual'},{state:0,initialClip:0});let events=vm.drain();
  for(let i=0;i<300;i++){vm.advance(1/60,true);events.push(...vm.drain());}
  assert(vm.manual,'holding '+row.name);assert(vm.playing);assert(events.some(e=>e.type==='award'&&e.name===row.name));names.add(row.name);
  const count=events.filter(e=>e.type==='hold').reduce((n,e)=>n+e.points,0);assert(count>30);assert(vm.playback.range,'the source ping-pong hold must remain active');
  vm.exitManual(true);for(let i=0;i<300&&vm.playing;i++)vm.advance(1/60,false);assert(!vm.playing,'jump exit '+row.name);
  vm.reset();assert(!vm.manual&&!vm.playing);assert.equal(vm.offCursor,null);assert.equal(vm.jumpCursor,null);
 }
 assert.equal(names.size,7);
});
