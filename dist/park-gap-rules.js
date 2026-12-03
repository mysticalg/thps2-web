import {SchoolRules} from './school-rules.js?v=0.2.102';
import {NySubway} from './ny-subway.js?v=0.2.102';
import {NyEnvironment} from './ny-hydrants.js?v=0.2.102';
// Reuse the executed retail gap queue, banking and career kernels. These
// NY's verified token access and hydrant chains have adapters here. Other linked
// effects stay recorded as unsupported rather than completing object goals.
export class ParkGapRules extends SchoolRules {
 constructor(data,faces,options={}){if(data.nativeProfileVerified===false)throw Error('Legacy park gap table is not verified');const objects=new Set([...data.gaps,...(data.hydrants?.contacts||[])].flatMap(g=>g.objects.map(o=>o.object)));super({...data,actors:[]},faces.filter(f=>objects.has(f.object)),options);this.directedGaps=true;if(data.subway){this.environment=data.hydrants?new NyEnvironment(data.subway,{...options,hydrants:data.hydrants}):new NySubway(data.subway,options);this.pulse(data.subway.restoreNode);this.environmentEvents();}}
 collectPickup(pickup){this.environment?.collect(pickup);this.environmentEvents();}
 pulse(node,seen=new Set()){
  if(this.environment?.handles(node)){this.environment.pulse(node,seen);return;}
  if(seen.has(node))return;seen.add(node);const point=this.points.get(node);if(!point){this.unhandled.add(node);return;}
  for(const command of point.commands){const initial=/^SetInitialPulses\((-?\d+)\)/.exec(command);
   if(initial){if(!this.pulseCounts.has(node))this.pulseCounts.set(node,Number(initial[1])&65535);}
   else if(command==='SendPulse()'){const count=this.pulseCounts.get(node)??65535;if(count){for(const link of point.links)this.pulse(link,seen);if(count!==65535)this.pulseCounts.set(node,count-1);}}
   else if(command!=='EndCommandList()'){this.unhandled.add(node);return;}
  }
 }
}
