import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {TrickSequences,trickDirection} from '../dist/trick-sequences.js';import {AirTrickScript} from '../dist/trick-script.js';
const bank=JSON.parse(fs.readFileSync(new URL('../dist/assets/trick-table.json',import.meta.url))),clips=JSON.parse(fs.readFileSync(new URL('../dist/assets/animations.json',import.meta.url))).clips;
const directions={1:{push:true},2:{brake:true},3:{turn:-1},4:{turn:1},5:{push:true,turn:-1},6:{push:true,turn:1},7:{brake:true,turn:-1},8:{brake:true,turn:1}};
function perform(sequence,row,special=true){
 for(const button of row.buttons.slice(0,-1)){sequence.update({},1/120,false,true,special);sequence.update(directions[button],1/120,false,true,special);}
 return sequence.update({...directions[row.buttons.at(-2)],[row.buttons.at(-1)===9?'grab':'flip']:true},1/120,true,true,special);
}
test('all eight stick directions retain their original direction enum',()=>{for(const [id,input] of Object.entries(directions))assert.equal(trickDirection(input),+id);});
test('every catalogued air move is unlocked and selectable in free skate, including overlapping special inputs',()=>{
 const catalog=bank.catalog.filter(r=>r.kind==='air');assert(catalog.length>=60);assert(catalog.filter(r=>r.special).length>=25);
 for(const row of catalog){const input=new TrickSequences(bank,'hawk');input.unlocked=true;input.override=row;const selected=perform(input,row);assert(selected);assert.equal(selected.script,row.script,row.name);const vm=new AirTrickScript(bank,clips,{random:()=>0});vm.start(selected);assert(vm.clip,row.name+' has its source animation');}
});
test('a special input still requires the Special meter while ordinary moves remain usable',()=>{
 const row=bank.catalog.find(r=>r.name==='The 900'),input=new TrickSequences(bank);input.unlocked=true;input.override=row;
 assert.notEqual(perform(input,row,false).script,row.script);input.reset();assert.equal(perform(input,row,true).script,row.script);
});
test('single, diagonal and repeated directions select distinct source moves and a button hold cannot retrigger',()=>{
 const input=new TrickSequences(bank);assert.equal(perform(input,{buttons:[3,10]}).script,21548);input.reset();assert.equal(perform(input,{buttons:[7,10]}).script,22047);
 input.reset();assert.equal(perform(input,{buttons:[2,2,10]}).script,21991);assert.equal(input.update({brake:true,flip:true},1/120,true),null);
});
test('nollie variants use their own original clip and cannot leak their prefix into the next normal move',()=>{
 const vm=new AirTrickScript(bank,clips,{random:()=>0});vm.start({script:21548,action:'flip'},{nollie:true});assert.notEqual(vm.clip.index,20);vm.frame=10;vm.run();assert(vm.drain().some(e=>e.type==='award'&&e.name.startsWith('Nollie ')));
 vm.start({script:21548,action:'flip'});vm.frame=5;vm.run();assert(vm.drain().some(e=>e.type==='award'&&e.name==='Kickflip'));
});
test('grounded manual sequences select every unlocked variant and retain the Special requirement',()=>{
 for(const row of bank.catalog.filter(r=>r.kind==='manual')){
  const sequence=new TrickSequences(bank);sequence.unlocked=true;sequence.manualOverride=row;const context={grounded:true,allowManual:true};let selected;
  if(row.binding==='manual-button'){
   assert.equal(sequence.update({manual:true},1/120,false,true,false,context),null);sequence.reset();selected=sequence.update({manual:true},1/120,false,true,true,context);assert.equal(selected.script,row.script);continue;
  }
  for(const button of row.buttons){
   if(button<=8)sequence.update({},1/120,false,true,true,context);
   selected=sequence.update(button<=8?{direction:button}:{direction:row.buttons.at(-2),grab:button===9},1/120,false,true,true,context);
  }
  assert.equal(selected?.script,row.script,row.name);assert.equal(selected.kind,'manual');
  if(row.special){sequence.reset();let blocked;for(const button of row.buttons){if(button<=8)sequence.update({},1/120,false,true,false,context);blocked=sequence.update(button<=8?{direction:button}:{direction:row.buttons.at(-2),grab:button===9},1/120,false,true,false,context);}assert.notEqual(blocked?.script,row.script);}
 }
 const sequence=new TrickSequences(bank);const c={grounded:true,allowManual:true};const held=sequence.update({manual:true,direction:1},1/120,false,true,false,c);assert(held.holdButton);assert.equal(held.script,bank.defaults.noseManual);
});


test('every special and advanced grind queues for the next rail catch with a one-second expiry',()=>{
 for(const row of bank.catalog.filter(r=>r.kind==='grind')){
  const sequence=new TrickSequences(bank);sequence.unlocked=true;sequence.grindOverride=row;
  const perform=special=>{for(const b of row.buttons.slice(0,-1)){sequence.update({},1/120,false,true,special);sequence.update({direction:b},1/120,false,true,special);}sequence.update({direction:row.buttons.at(-2),grind:true},1/120,true,false,special);};
  perform(true);const queued=sequence.takeGrind();assert.equal(queued?.script,row.script,row.name);assert.equal(queued.kind,'grind');assert.equal(sequence.takeGrind(),null);
  sequence.reset();perform(true);sequence.update({grind:true},1,false);assert.equal(sequence.takeGrind(),null,'expired '+row.name);
  if(row.special){sequence.reset();perform(false);assert.notEqual(sequence.takeGrind()?.script,row.script,'meter '+row.name);}
 }
});

test('lip requests keep their original inputs, meter gate, expiry and steep-coping requirement',()=>{
 for(const row of bank.catalog.filter(r=>r.kind==='lip')){
  const sequence=new TrickSequences(bank);sequence.unlocked=true;sequence.grindOverride=row;
  const perform=special=>{for(const direction of row.buttons.slice(0,-1)){sequence.update({},1/120,false,true,special);sequence.update({direction},1/120,false,true,special);}sequence.update({direction:row.buttons.at(-2)??0,grind:true},1/120,true,true,special);};
  perform(true);assert.equal(sequence.takeGrind(false),null,row.name+' ordinary rail');assert.equal(sequence.takeGrind(true)?.script,row.script,row.name+' coping');
  sequence.reset();perform(true);sequence.update({grind:true},1,false);assert.equal(sequence.takeGrind(true),null,row.name+' expired');
  if(row.special){sequence.reset();perform(false);assert.notEqual(sequence.takeGrind(true)?.script,row.script,row.name+' meter');}
 }
});

test('a pre-movement lip preview matches input admission without consuming or changing the real buffer',()=>{
 for(const row of bank.catalog.filter(r=>r.kind==='lip'))for(const special of [false,true]){const sequence=new TrickSequences(bank);sequence.unlocked=true;sequence.grindOverride=row;for(const direction of row.buttons.slice(0,-1)){sequence.update({},1/120,false,true,special);sequence.update({direction},1/120,false,true,special);}const input={direction:row.buttons.at(-2)??0,grind:true},before=JSON.stringify(sequence),preview=sequence.peekGrind(input,1/120,special);assert.equal(JSON.stringify(sequence),before);sequence.update(input,1/120,true,true,special);assert.deepEqual(preview,sequence.grindPending);assert.deepEqual(sequence.peekGrind(input,1/120,special),sequence.grindPending);}
});

test('lip previews cannot revive an expired request on a held or newly pressed grind button',()=>{
 const sequence=new TrickSequences(bank),row=bank.catalog.find(r=>r.name==='BS Axle Stall');sequence.unlocked=true;sequence.grindOverride=row;sequence.update({direction:5,grind:true},1/120,false);const before=JSON.stringify(sequence);assert.equal(sequence.peekGrind({direction:5,grind:true},1),null);assert.equal(JSON.stringify(sequence),before);sequence.update({},1.1,false);assert.equal(sequence.peekGrind({direction:0,grind:true},1/120),null);
});
