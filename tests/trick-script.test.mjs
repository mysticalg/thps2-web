import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AirTrickScript} from '../dist/trick-script.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),bank=read('../dist/assets/trick-table.json'),clips=read('../dist/assets/animations-all.json').clips;
const airKeys=bank.keyTables.flat().filter(k=>[9,10].includes(k.buttons.at(-1))&&!(k.flags&(0x2000|0x4000|0x800)));
test('each original skater air input reaches a named award and finishes its own source animation after release',()=>{
 const roots=[...new Set(airKeys.map(k=>k.script))];assert(roots.length>35);
 for(const state of [1,2])for(const mirrored of [false,true])for(const nollie of [false,true])for(const root of roots){
  const vm=new AirTrickScript(bank,clips,{random:()=>0}),events=[];vm.start({script:root,action:'grab'},{state,mirrored,nollie,naturalMirrored:false});events.push(...vm.drain());
  for(let i=0;i<600&&vm.active;i++){vm.advance(1/60,i<60);events.push(...vm.drain());assert(Number.isFinite(vm.frame));}
  assert(!vm.active,'script '+root+' must finish');assert(events.some(e=>e.type==='award'&&e.name&&e.points>0),'script '+root+' must award its source move');
 }
});
test('the original Kickflip cue occurs at its frame5 wait with the authored pitch and volume',()=>{
 const vm=new AirTrickScript(bank,clips,{random:()=>0});vm.start({script:21548,action:'flip'},{state:1});assert.equal(vm.clip.index,20);assert.equal(vm.drain().filter(e=>e.type==='sound').length,0);
 vm.advance(4/30);assert.equal(vm.drain().filter(e=>e.type==='sound').length,0);vm.advance(1/30);
 assert.deepEqual(vm.drain().find(e=>e.type==='sound'),{type:'sound',alias:178,volume:8192,pitch:10});
});
test('script waits, clips, named points and cues match controlled executions of the retail interpreter',()=>{
 const fixture=read('./retail-air-script-evidence.json');assert.equal(fixture.tricksSha256,bank.sha256);
 for(const row of fixture.cases){
  const vm=new AirTrickScript(bank,clips,{random:()=>0});
  for(let i=0;i<row.steps.length;i++){
   const step=row.steps[i];
   if(!i)vm.start({script:row.root,action:'grab'},{state:1});else{vm.frame=step.frame;vm.released=!step.held;vm.run();}
   assert.equal(vm.cursor,step.cursor,'cursor at '+row.root+'/'+i);assert.equal(vm.clip.index,step.clip);assert.equal(vm.active,step.active);assert.equal(vm.doingTrick,step.doing);
   const expected=step.calls.flatMap(c=>c.type==='sound'?[c]:c.address==='0x800109cc'?[{type:'award',name:bank.records[c.args[1]-0x80160000-1].text.replace(/[{}]/g,''),points:c.args[2],lock:c.args[3]}]:[]);
   assert.deepEqual(vm.drain().filter(e=>['sound','award'].includes(e.type)),expected,'outputs at '+row.root+'/'+i);
  }
 }
});
