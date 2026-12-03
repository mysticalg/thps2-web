import {HangarRules} from './level-rules.js?v=0.2.73';
import {RetailGapQueue} from './retail-gaps.js?v=0.2.73';
import {CareerGapProgress} from './career-gaps.js?v=0.2.73';

// Original School II polygon command graph. Collision entry detection and
// native actor shatter visuals remain browser adaptations.
export class SchoolRules extends HangarRules {
 constructor(data,faces,options={}){super(data,faces);this.career=new CareerGapProgress(data.definitions,{requiredTrick:data.requiredTrick,...options});this.landedGaps=new Set(this.career.generic);}
 reset(){super.reset();this.queue=new RetailGapQueue(this.data.definitions);this.points=new Map(this.data.points.map(p=>[p.node,p]));this.actorNodes=new Map(this.data.actors.map(a=>[a.node,a]));this.touching=new Set();this.fired=new Set();this.bells=new Set();this.counter=0;this.unhandled=new Set();}
 clearAttempt(){super.clearAttempt();this.queue.reset();this.touching.clear();}
 careerEvents(){for(const kind of this.career.events.splice(0))this.events.push({type:'goal',id:kind===2?'gaps':'trick'});}
 bank(names=[]){this.pendingGaps.clear();this.career.bank(names);this.careerEvents();}
 signal(node){const actor=this.actorNodes.get(node);if(!actor?.prototype||this.bells.has(node))return;this.bells.add(node);this.events.push({type:'bell',actor:node,sound:actor.sound,count:this.bells.size});}
 pulse(node,seen=new Set()){
  if(seen.has(node))return;seen.add(node);const actor=this.actorNodes.get(node);if(actor?.counter){this.counter++;if(this.counter===5)this.events.push({type:'goal',id:'objects'});return;}
  const point=this.points.get(node);if(!point)return;
  if(point.commands.includes('SetInitialPulses(1)')){if(this.fired.has(node))return;this.fired.add(node);}
  for(const command of point.commands){if(command==='SendPulse()')for(const link of point.links)this.pulse(link,seen);else if(command==='SendSignal()')for(const link of point.links)this.signal(link);else if(command!=='EndCommandList()'&&command!=='SetInitialPulses(1)')this.unhandled.add(node);}
 }
 outputs(events){for(const event of events){if(event.type==='award'){const d=this.data.definitions[event.index],before=this.career.generic.size;this.pendingGaps.add(d.id);this.career.record(d.id);this.landedGaps=new Set(this.career.generic);this.events.push({type:'gap',gap:{...d,points:event.points},lock:event.lock});this.careerEvents();if(this.career.generic.size!==before)this.events.push({type:'career-progress'});}else if(event.type==='sound')this.events.push(event);else if(event.type==='pulse')for(const node of this.points.get(event.node)?.links||[])this.pulse(node);}}
 step(dt,state){
  this.time+=dt;const context={state:state.state,manual:state.manual,bail:state.bail};this.outputs(this.queue.step(context));const touching=new Set();
  for(const gap of this.data.gaps){if(!gap.objects.length||!this.gapContact(gap.objects,state.from,state.to))continue;touching.add(gap.node);if(this.touching.has(gap.node))continue;this.outputs(this.queue.command({...context,node:gap.node,checksum:parseInt(gap.checksum,16),target:parseInt(gap.target,16),gap:gap.gap}));}
  this.touching=touching;
 }
}
