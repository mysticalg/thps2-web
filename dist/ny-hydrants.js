import {NySubway} from './ny-subway.js?v=0.2.123';
// Recovered Panel_GoalCounter: the table's kind4 goal, not the bytecode's0
// parameter, supplies the required count. Completion replaces the count by99.
export function objectCounterStep(count,{game=1,got=false,playback=false,slot=4,target=3}={}){
 if(game!==1||got||playback||slot===-1)return {count,award:false,changed:false};
 const next=(count+1)>>>0,award=next===target;return {count:award?99:next,award,changed:true};
}
// Native radial envelope before the GTE/stereo branch. Positions are source
// world units; listener coordinates are camera integers, as in the retail code.
// The browser downmixes this envelope to mono; native stereo phase is open.
export function radialSoundLevel(source,listener,far){
 const a=source.map((v,i)=>Math.abs(Math.round(v*4096)-Math.trunc(listener[i])*4096)).sort((a,b)=>a-b),distance=Math.floor((Math.floor(a[0]/4)+Math.floor(a[1]/2)+a[2])/4096);
 return distance<=(far>>3)?4095:distance>=far?0:Math.trunc((far-distance)*4095/far);
}
export class HydrantScript {
 constructor(spec){this.spec=spec;this.words=spec.words;this.cursor=0;this.wait=0;this.active=true;this.dead=false;this.interval=0;this.labels=[];}
 tick(){
  if(!this.active){if(this.dead)return [];this.dead=true;return this.spec.links.map(node=>({type:'pulse',node}));}
  if(this.wait){this.wait--;return [];}
  const events=[];
  for(let budget=0;budget<32;budget++){
   const command=this.words[this.cursor++],value=this.words[this.cursor];
   if(command===0x4100){this.cursor--;this.active=false;return events;}
   if(command===0x4280){this.cursor++;this.wait=value;return events;}
   if(command===0x42c0){this.cursor++;events.push({type:'counter',kind:4});}
   else if(command===0x4290){this.cursor++;events.push({type:'sound',alias:value,volume:8192,pitch:0});}
   else if(command===0x4508){this.cursor+=2;this.interval=this.words[this.cursor-1];events.push({type:'loop',alias:value,pitch:0,position:this.spec.position,interval:this.interval});}
   else if(command===0x4104){this.cursor++;this.labels[value]=this.cursor;}
   else if(command===0x4102){this.cursor=this.labels[value];return events;}
   else throw Error('Unsupported NY hydrant opcode '+command?.toString(16));
  }
  throw Error('Hydrant script instruction budget exceeded');
 }
}

export class NyEnvironment extends NySubway {
 constructor(data,options={}){super(data,options);this.hydrants=options.hydrants;this.objectGoalComplete=!!options.objectGoalComplete;this.game=options.game??1;this.hydrantPoints=new Map(this.hydrants.points.map(p=>[p.node,p]));this.specs=new Map(this.hydrants.scripts.map(s=>[s.node,s]));this.visibility=new Map(this.hydrants.visibility.map(v=>[v.node,v]));this.contacts=this.hydrants.contacts;this.reset();}
 reset(){super.reset();if(!this.hydrants)return;this.actors=[];this.waterLoops=new Map();this.frame=0;this.hydrantCount=0;this.revision=0;this.activeCache=new WeakMap();for(const node of this.hydrants.startupNodes)this.pulse(node);}
 handles(node){return this.hydrantPoints?.has(node)||this.specs?.has(node)||super.handles(node);}
 activeObjects(objects){let cached=this.activeCache.get(objects);if(cached?.revision!==this.revision){cached={revision:this.revision,objects:objects.filter(o=>!this.hidden.has(o.object))};this.activeCache.set(objects,cached);}return cached.objects;}
 setObjects(objects,visible){const changed=[];for(const id of objects){if(this.hidden.has(id)===!visible)continue;visible?this.hidden.delete(id):this.hidden.add(id);changed.push(id);}if(changed.length){this.revision++;this.events.push({type:'visibility',objects:changed,visible});}}
 pulse(node,seen=new Set()){
  if(!this.hydrants||!this.hydrantPoints.has(node)&&!this.specs.has(node))return super.pulse(node,seen);
  if(seen.has(node))return;seen.add(node);const spec=this.specs.get(node);if(spec){this.actors.push(new HydrantScript(spec));return;}
  const point=this.hydrantPoints.get(node);
  for(const command of point.commands){const initial=/^SetInitialPulses\((-?\d+)\)/.exec(command);
   if(initial){if(!this.pulseCounts.has(node))this.pulseCounts.set(node,Number(initial[1])&65535);}
   else if(command.startsWith('SetVisibilityInBox(')){const v=this.visibility.get(node);this.setObjects(v.objects,!!(v.mode&1));}
   else if(command==='SendPulse()'){const count=this.pulseCounts.get(node)??65535;if(count){for(const target of point.links)this.pulse(target,seen);if(count!==65535)this.pulseCounts.set(node,count-1);}}
   else if(command!=='EndCommandList()')throw Error('Unsupported hydrant point command '+command);
  }
 }
 step(dt,pulse){
  this.accumulator+=dt;while(this.accumulator+1e-10>=1/30){
   this.accumulator-=1/30;for(const event of this.script.tick())pulse(event.node);
   for(const actor of this.actors)for(const event of actor.tick()){
    if(event.type==='pulse')pulse(event.node);
    else if(event.type==='counter'){const result=objectCounterStep(this.hydrantCount,{game:this.game,got:this.objectGoalComplete,target:this.hydrants.goal.value,slot:this.hydrants.goal.slot});this.hydrantCount=result.count;if(result.award){this.objectGoalComplete=true;this.events.push({type:'goal',id:'objects'});}else if(result.changed)this.events.push({type:'object-progress',count:this.hydrantCount,total:this.hydrants.goal.value,label:this.hydrants.goal.parameter});}
    else if(event.type==='loop')this.waterLoops.set(actor.spec.node,{...event,node:actor.spec.node,revision:0});
    else this.events.push(event);
   }
   if(this.actors.some(a=>a.dead))this.actors=this.actors.filter(a=>!a.dead);
   for(const loop of this.waterLoops.values())if(this.frame%loop.interval===0)loop.revision++;
   this.frame++;
  }
 }
}

// Objects receiving the same visibility commands remain in the same batch.
// Keep each subway barrier independent for its original linked kill command.
export function nyVisibilityPartitions(subway,hydrants,objects){const barriers=new Set(subway.crates.flatMap(c=>c.objects));return {byObject:new Map(objects.map(o=>[o.index,barriers.has(o.index)?'subway-'+o.index:hydrants.visibility.filter(v=>v.objects.includes(o.index)).map(v=>v.node).join(',')]))};}
