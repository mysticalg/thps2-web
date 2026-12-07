import {HangarRules} from './level-rules.js?v=0.2.146';
import {RetailGapQueue} from './retail-gaps.js?v=0.2.146';
import {CareerGapProgress} from './career-gaps.js?v=0.2.146';
import {SchoolEnvironment} from './school-environment.js?v=0.2.146';
import {triggerSweep} from './trigger-sweep.js?v=0.2.146';

// Original School II polygon command graph. Collision entry detection and
// native actor shatter visuals remain browser adaptations.
export class SchoolRules extends HangarRules {
 constructor(data,faces,options={}){super(data,faces);this.career=new CareerGapProgress(data.definitions,{requiredTrick:data.requiredTrick,...options});this.landedGaps=new Set(this.career.generic);if(data.environment){this.environment=new SchoolEnvironment(data.environment,{flags:options.flags});this.pulse(data.environment.permanentAccess.restore);this.environmentEvents();}}
 reset(){super.reset();this.queue=new RetailGapQueue(this.data.definitions);this.points=new Map(this.data.points.map(p=>[p.node,p]));this.actorNodes=new Map(this.data.actors.map(a=>[a.node,a]));this.touching=new Set();this.fired=new Set();this.pulseCounts=new Map();this.bells=new Set();this.counter=0;this.unhandled=new Set();if(this.environment){this.environment.reset();this.pulse(this.environment.data.permanentAccess.restore);this.environmentEvents();}}
 clearAttempt(){super.clearAttempt();this.queue.reset();this.touching.clear();}
 careerEvents(){for(const kind of this.career.events.splice(0))this.events.push({type:'goal',id:kind===2?'gaps':'trick'});}
 bank(names=[]){this.pendingGaps.clear();this.career.bank(names);this.careerEvents();}
 signal(node){if(node===this.environment?.data.gonz?.node){this.environment.gonz.signal();return;}const actor=this.actorNodes.get(node);if(!actor?.prototype||this.bells.has(node))return;this.bells.add(node);this.events.push({type:'bell',actor:node,sound:actor.sound,count:this.bells.size});}
 pulse(node,seen=new Set()){
  if(seen.has(node))return;seen.add(node);const actor=this.actorNodes.get(node);if(actor?.counter){this.counter++;if(this.counter===5)this.events.push({type:'goal',id:'objects'});return;}
  if(node===this.environment?.data.gonz?.railActivateNode){this.environment.enableRail();return;}
  const point=this.points.get(node);if(!point)return;
  let skip=false;
  for(const command of point.commands){
   const initial=/^SetInitialPulses\((-?\d+)\)/.exec(command),condition=/^IfCareerFlag\((\d+)\)/.exec(command),flag=/^SetCareerFlag\((\d+)\)/.exec(command);
   if(command==='Endif()'){skip=false;continue;}if(skip)continue;
   if(initial){if(!this.pulseCounts.has(node))this.pulseCounts.set(node,Number(initial[1])&65535);}
   else if(command==='SendPulse()'){const count=this.pulseCounts.get(node)??65535;if(count){for(const link of point.links)this.pulse(link,seen);if(count!==65535){this.pulseCounts.set(node,count-1);if(count===1)this.fired.add(node);}}}
   else if(command==='SendSignal()')for(const link of point.links)this.signal(link);
   else if(condition)skip=!this.environment?.flags.has(Number(condition[1]));
   else if(flag)this.environment?.setFlag(Number(flag[1]));
   else if(command.startsWith('SetVisibilityInBox(')&&this.environment)this.environment.applyVisibility(node);
   else if(command==='SendVisible(0)'&&this.environment&&point.links.includes(this.environment.data.permanentAccess.hideNode))this.environment.setObjects([this.environment.data.permanentAccess.hideObject],false);
   else if(command!=='EndCommandList()')this.unhandled.add(node);
  }
 }
 environmentEvents(){if(this.environment)this.events.push(...this.environment.events.splice(0));}
 outputs(events){for(const event of events){if(event.type==='award'){const d=this.data.definitions[event.index],before=this.career.generic.size;this.pendingGaps.add(d.id);this.career.record(d.id);this.landedGaps=new Set(this.career.generic);this.events.push({type:'gap',gap:{...d,points:event.points},lock:event.lock});this.careerEvents();if(this.career.generic.size!==before)this.events.push({type:'career-progress'});}else if(event.type==='sound')this.events.push(event);else if(event.type==='pulse')for(const node of this.points.get(event.node)?.links||[])this.pulse(node);}}
 step(dt,state){
  this.time+=dt;this.environment?.step(dt,node=>this.pulse(node));const context={state:state.state,manual:state.manual,bail:state.bail};this.outputs(this.queue.step(context));const touching=new Set();
  const probe=triggerSweep(state.triggerFrom??state.from,state.triggerTo??state.to);
  if(probe)for(const gap of this.data.gaps){const objects=this.environment?this.environment.activeObjects(gap.objects):gap.objects;if(!objects.length||!this.gapContact(objects,probe.from,probe.to,!!this.directedGaps))continue;touching.add(gap.node);if(this.touching.has(gap.node))continue;this.outputs(this.queue.command({...context,node:gap.node,checksum:parseInt(gap.checksum,16),target:parseInt(gap.target,16),gap:gap.gap}));}
  if(probe)for(const point of this.environment?.contacts||[]){const objects=this.environment.activeObjects(point.objects);if(!objects.length||!this.gapContact(objects,probe.from,probe.to,true))continue;touching.add(point.node);if(!this.touching.has(point.node))this.pulse(point.node);}
  this.touching=touching;this.environmentEvents();
 }
}
