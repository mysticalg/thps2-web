import {HangarRules} from './level-rules.js?v=0.2.71';
import {RetailGapQueue} from './retail-gaps.js?v=0.2.71';

// Original School II polygon command graph. Collision entry detection and
// native actor shatter visuals remain browser adaptations.
export class SchoolRules extends HangarRules {
 reset(){super.reset();this.queue=new RetailGapQueue(this.data.definitions);this.points=new Map(this.data.points.map(p=>[p.node,p]));this.actorNodes=new Map(this.data.actors.map(a=>[a.node,a]));this.touching=new Set();this.fired=new Set();this.bells=new Set();this.counter=0;this.unhandled=new Set();}
 clearAttempt(){super.clearAttempt();this.queue.reset();this.touching.clear();}
 bank(){for(const id of this.pendingGaps)this.landedGaps.add(id);this.pendingGaps.clear();}
 signal(node){const actor=this.actorNodes.get(node);if(!actor?.prototype||this.bells.has(node))return;this.bells.add(node);this.events.push({type:'bell',actor:node,sound:actor.sound,count:this.bells.size});}
 pulse(node,seen=new Set()){
  if(seen.has(node))return;seen.add(node);const actor=this.actorNodes.get(node);if(actor?.counter){this.counter++;if(this.counter===5)this.events.push({type:'goal',id:'objects'});return;}
  const point=this.points.get(node);if(!point)return;
  if(point.commands.includes('SetInitialPulses(1)')){if(this.fired.has(node))return;this.fired.add(node);}
  for(const command of point.commands){if(command==='SendPulse()')for(const link of point.links)this.pulse(link,seen);else if(command==='SendSignal()')for(const link of point.links)this.signal(link);else if(command!=='EndCommandList()'&&command!=='SetInitialPulses(1)')this.unhandled.add(node);}
 }
 outputs(events){for(const event of events){if(event.type==='award'){const d=this.data.definitions[event.index];this.pendingGaps.add(d.id);this.events.push({type:'gap',gap:{...d,points:event.points},lock:event.lock});}else if(event.type==='sound')this.events.push(event);else if(event.type==='pulse')for(const node of this.points.get(event.node)?.links||[])this.pulse(node);}}
 step(dt,state){
  this.time+=dt;const context={state:state.state,manual:state.manual,bail:state.bail};this.outputs(this.queue.step(context));const touching=new Set();
  for(const gap of this.data.gaps){if(!gap.objects.length||!this.gapContact(gap.objects,state.from,state.to))continue;touching.add(gap.node);if(this.touching.has(gap.node))continue;this.outputs(this.queue.command({...context,node:gap.node,checksum:parseInt(gap.checksum,16),target:parseInt(gap.target,16),gap:gap.gap}));}
  this.touching=touching;
 }
}
