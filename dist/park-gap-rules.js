import {SchoolRules} from './school-rules.js?v=0.2.76';
// Reuse the executed retail gap queue, banking and career kernels. These
// parks have no custom actor/visibility adapter yet: linked effects stay
// recorded as unsupported rather than completing invented object objectives.
export class ParkGapRules extends SchoolRules {
 constructor(data,faces,options={}){if(data.nativeProfileVerified===false)throw Error('Legacy park gap table is not verified');const objects=new Set(data.gaps.flatMap(g=>g.objects.map(o=>o.object)));super({...data,actors:[]},faces.filter(f=>objects.has(f.object)),options);this.directedGaps=true;}
 pulse(node,seen=new Set()){
  if(seen.has(node))return;seen.add(node);const point=this.points.get(node);if(!point){this.unhandled.add(node);return;}
  for(const command of point.commands){const initial=/^SetInitialPulses\((-?\d+)\)/.exec(command);
   if(initial){if(!this.pulseCounts.has(node))this.pulseCounts.set(node,Number(initial[1])&65535);}
   else if(command==='SendPulse()'){const count=this.pulseCounts.get(node)??65535;if(count){for(const link of point.links)this.pulse(link,seen);if(count!==65535)this.pulseCounts.set(node,count-1);}}
   else if(command!=='EndCommandList()'){this.unhandled.add(node);return;}
  }
 }
}
