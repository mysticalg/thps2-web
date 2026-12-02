import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AirTrickScript} from '../dist/trick-script.js';import {classifyGrind,grindTableIndex,tableContext,standardGrindCatalog} from '../dist/grind-tricks.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),bank=read('../dist/assets/trick-table.json'),clips=read('../dist/assets/animations.json').clips,evidence=read('./retail-grind-script-evidence.json');
test('approach flags, boundary decisions and208 table slots match362 executed retail classifier cases',()=>{
 assert.equal(evidence.tricksSha256,bank.sha256);assert.equal(bank.grindTable.length,208);assert.equal(evidence.selection.length,362);
 for(const row of evidence.selection){const context=classifyGrind(row.input);assert.deepEqual(context,row.context);assert.equal(grindTableIndex(context,row.direction),row.index);assert.equal(bank.grindTable[row.index],row.script);}
});
test('grind cursor, clips, held score rates, flags, awards and sound cues match152 retail entry/exit executions',()=>{
 assert.equal(evidence.cases.length,152);
 for(const row of evidence.cases){
  const vm=new AirTrickScript(bank,clips,{random:()=>0});let stage='entry';
  for(let i=0;i<row.steps.length;i++){
   const step=row.steps[i];if(!i)vm.start({script:row.root,action:'grind',kind:'grind'},{...row.context,state:4,onRail:true,initialClip:14});
   else if(step.stage!==stage){vm.frame=step.frame;vm.leaveGrind(step.stage==='jump');stage=step.stage;}else{vm.frame=step.frame;vm.run();}
   const tag=row.root+'/'+i+'/'+row.exit;
   assert.equal(vm.cursor,step.cursor,'cursor '+tag);assert.equal(vm.clip.index,step.clip,'clip '+tag);assert.equal(vm.active,step.active,tag);assert.equal(vm.doingTrick,step.doing,tag);assert.equal(vm.offCursor,step.off,tag);assert.equal(vm.jumpCursor,step.jump,tag);assert.equal(vm.holdRate,step.holdRate,'hold rate '+tag);assert.equal(vm.sparks,step.sparks,'sparks '+tag);assert.equal(!!vm.context.mirrored,step.mirrored,'mirrored '+tag);assert.equal(!!vm.context.badLedge,step.badLedge,'ledge '+tag);
   const expected=step.calls.flatMap(c=>c.type==='sound'?[c]:c.address==='0x800109cc'?[{type:'award',name:bank.records[c.args[1]-0x80160000-1].text.replace(/[{}]/g,''),points:c.args[2],lock:c.args[3]}]:[]);
   assert.deepEqual(vm.drain().filter(e=>['sound','award'].includes(e.type)),expected,'outputs '+tag);
  }
 }
});
test('every automatic grind slot and special can hold and leave through source callbacks',()=>{
 const rows=[...bank.grindTable.map((script,index)=>({script,context:tableContext(index)})),...bank.catalog.filter(r=>r.kind==='grind').map(row=>({script:row.script,context:tableContext(2)}))];
 for(const row of rows)for(const jump of [false,true]){
  const vm=new AirTrickScript(bank,clips,{random:()=>0}),events=[];vm.start({kind:'grind',script:row.script,action:'grind'},row.context);events.push(...vm.drain());
  for(let i=0;i<240;i++){vm.advance(1/60,true);events.push(...vm.drain());}
  assert(events.some(e=>e.type==='award'&&e.name&&e.points>0),'award '+row.script);assert(vm.playback&&Number.isFinite(vm.playback.time));assert(events.some(e=>e.type==='hold'&&e.points>0),'held points '+row.script);
  vm.leaveGrind(jump);for(let i=0;vm.playing&&i<360;i++)vm.advance(1/60,false);assert(!vm.playing,'exit '+row.script+'/'+jump);
 }
 const catalog=standardGrindCatalog(bank,clips);assert.equal(catalog.length,30);for(const name of ['FS Crooked','BS Feeble','FS Overcrook','BS Smith','FS Nosebluntslide'])assert(catalog.some(r=>r.name===name));
});
