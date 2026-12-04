import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {nativeLipEligible,lipEntryEligible} from '../dist/lip-tricks.js';
import {AirTrickScript,LIP_HOLD_SCORE_CAP,LIP_HOLD_TICKS_CAP} from '../dist/trick-script.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),bank=read('../dist/assets/trick-table.json'),clips=read('../dist/assets/animations.json').clips,evidence=read('./retail-lip-script-evidence.json');
test('lip state, clips, holds, releases and sound cues match96 executed retail cases',()=>{
 assert.equal(evidence.tricksSha256,bank.sha256);assert.equal(evidence.cases.length,96);assert.equal(bank.lipScripts.length,12);
 for(const row of evidence.cases){
  const vm=new AirTrickScript(bank,clips,{random:()=>0});
  for(let i=0;i<row.steps.length;i++){
   const step=row.steps[i];if(!i)vm.start({script:row.root,action:'grind',kind:'lip'},{state:4,onRail:true,initialClip:14,mirrored:row.mirrored,ledge:row.ledge,railType:row.material,lipBalance:row.lipBalance});
   else{vm.frame=step.frame;vm.released=!step.held;vm.run();}
   const tag=row.root+'/'+row.mirrored+'/'+row.ledge+'/'+i;
   assert.equal(vm.cursor,step.cursor,'cursor '+tag);assert.equal(vm.clip.index,step.clip,'clip '+tag);assert.equal(vm.active,step.active,'active '+tag);assert.equal(vm.doingTrick,step.doing,'doing '+tag);assert.equal(vm.context.state,step.state,'state '+tag);assert.equal(!!vm.context.onRail,step.onRail,'onRail '+tag);assert.equal(vm.lipLimit,step.lipLimit,'limit '+tag);assert.equal(vm.tweakTicks,step.tweakTicks,'ticks '+tag);assert.equal(vm.context.mirrored,step.mirrored,'mirror '+tag);
   const expected=step.calls.flatMap(c=>c.type==='sound'||c.type==='hold'||c.type==='bail'?[c]:c.address==='0x800109cc'?[{type:'award',name:bank.records[c.args[1]-0x80160000-1].text.replace(/[{}]/g,''),points:c.args[2],lock:c.args[3]}]:[]);
   assert.deepEqual(vm.drain().filter(e=>['sound','award','hold','bail'].includes(e.type)),expected,'events '+tag);
  }
 }
});
test('all12 lip scripts can hold their original pose then exit on release',()=>{
 for(const script of bank.lipScripts){
  const vm=new AirTrickScript(bank,clips,{random:()=>0}),events=[];vm.start({script,action:'grind',kind:'lip'},{onRail:true,state:4,ledge:1});events.push(...vm.drain());
  for(let i=0;vm.tweakTicks<3&&i<120;i++){vm.advance(1/30,true);events.push(...vm.drain());}
  assert(vm.lip,'lip hold '+script);assert(events.some(e=>e.type==='award'),'award '+script);assert(events.some(e=>e.type==='hold'),'hold '+script);
  for(let i=0;vm.playing&&i<120;i++){vm.advance(1/30,false);events.push(...vm.drain());}
  assert(!vm.playing&&!vm.lip,'exit '+script);assert(events.some(e=>e.type==='lip-end'),'return '+script);
 }
});

test('coping admission matches750 executed retail boundary cases',()=>{
 assert.equal(evidence.admission.length,750);for(const row of evidence.admission)assert.equal(nativeLipEligible(row.input),row.eligible,JSON.stringify(row.input));
 assert(!lipEntryEligible({heading:0,normal:[0,1,0],groundNormal:[0,1,0],velocity:[0,12,-4]}),'an outside flat-deck ollie cannot become a lip');
});
test('lip hold limits preserve executed retail stat and counter boundaries',()=>{
 for(const row of evidence.holds){const vm=new AirTrickScript(bank,clips),i=row.input;vm.context={lipBalance:i.balance};vm.lipLimit=i.limit;vm.tweakTicks=i.ticks;vm.lipBail=19;vm.hold(123);assert.deepEqual(vm.drain(),row.events,JSON.stringify(i));}
});

test('unlimited gameplay holds keep every lip pose, cap points and release after long waits at every sample rate',()=>{
 for(const script of bank.lipScripts)for(const hz of [30,60,120])for(const mirrored of [false,true]){
  const vm=new AirTrickScript(bank,clips,{random:()=>0,unlimitedLipHolds:true}),events=[];
  vm.start({script,action:'grind',kind:'lip'},{state:4,onRail:true,initialClip:14,mirrored,ledge:0,lipBalance:0});events.push(...vm.drain());
  for(let i=0;i<hz*60;i++){vm.advance(1/hz,true);events.push(...vm.drain());}
  assert(vm.lip&&vm.playing,script+'/'+hz);assert(!events.some(e=>e.type==='bail'));assert.equal(vm.lipHoldPoints,LIP_HOLD_SCORE_CAP);assert.equal(vm.tweakTicks,LIP_HOLD_TICKS_CAP);
  assert.equal(events.filter(e=>e.type==='hold').reduce((sum,e)=>sum+e.points,0),LIP_HOLD_SCORE_CAP);
  const cursor=vm.cursor,frame=vm.frame;vm.advance(60,true);assert(vm.lip);assert.equal(vm.cursor,cursor);assert.equal(vm.drain().filter(e=>e.type==='hold').length,0);assert(Number.isFinite(vm.frame)&&Number.isFinite(frame));
  for(let i=0;vm.playing&&i<hz*4;i++){vm.advance(1/hz,false);events.push(...vm.drain());}
  assert(!vm.lip&&!vm.playing);const exit=events.find(e=>e.type==='lip-end');assert(exit);assert(exit.downSpeed<=65.625);assert(!events.some(e=>e.type==='bail'));
 }
});
