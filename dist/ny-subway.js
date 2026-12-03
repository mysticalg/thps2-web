// Retail script-only AI subset used by NY's token access counter. Signals
// collapse to a bit between30Hz ticks; the input count wraps as an unsigned byte.
export class SubwaySignalScript {
 constructor(words,links){this.words=words;this.links=links;this.cursor=0;this.count=0;this.wait=0;this.active=true;this.pending=false;this.dead=false;this.labels=[];}
 signal(){this.pending=true;}
 tick(signal=this.pending){
  this.pending=false;if(signal)this.count=(this.count+1)&255;
  if(!this.active){if(this.dead)return [];this.dead=true;return this.links.map(node=>({type:'pulse',node}));}
  for(let budget=0;budget<32;budget++){
   const command=this.words[this.cursor++],value=this.words[this.cursor];
   if(command===0x4100){this.cursor--;this.active=false;return [];}
   if(command===0x4104){this.cursor++;this.labels[value]=this.cursor;}
   else if(command===0x4281){if(!signal){this.cursor--;return [];}}
   else if(command===0x4113){if(value!==0x212c)throw Error('Unknown subway condition');this.cursor+=2;if(this.count>=this.words[this.cursor-1]){while(this.words[this.cursor]!==0x4120&&this.words[this.cursor]!==0x4100)this.cursor++;if(this.words[this.cursor]===0x4120)this.cursor++;}}
   else if(command===0x4102){this.cursor=this.labels[value];return [];}
   else if(command!==0x4120)throw Error('Unknown subway opcode '+command?.toString(16));
  }
  throw Error('Subway script instruction budget exceeded');
 }
}

// Only the verified subway access chain is dispatched here. It adds no
// per-tick polygon queries, rendered actor, HD image, light or shadow pass.
export class NySubway {
 constructor(data,{flags=[]}={}){this.data={...data,permanentAccess:{restore:data.restoreNode}};this.flags=new Set(flags);this.points=new Map(data.points.map(p=>[p.node,p]));this.crates=new Map(data.crates.map(c=>[c.node,c.objects]));this.rails=new Set(data.rails.map(r=>r.id));this.tokens=new Set(data.tokens.map(t=>t.node));this.contacts=[];this.reset();}
 reset(){this.events=[];this.hidden=new Set();this.accumulator=0;this.collected=new Set();this.pulseCounts=new Map();this.script=new SubwaySignalScript(this.data.script.words,this.data.script.links);this.enabledRails=new Set();for(const node of this.rails)this.events.push({type:'script-rail',node,enabled:false});}
 handles(node){return this.points.has(node)||this.crates.has(node)||this.rails.has(node);}
 activeObjects(objects){return objects;}
 collect(pickup){if(!this.tokens.has(pickup.node)||this.collected.has(pickup.node))return;this.collected.add(pickup.node);for(const node of pickup.links)this.pulse(node);}
 hide(objects){const changed=objects.filter(id=>!this.hidden.has(id));for(const id of changed)this.hidden.add(id);if(changed.length)this.events.push({type:'visibility',objects:changed,visible:false});}
 pulse(node,seen=new Set()){
  if(seen.has(node))return;seen.add(node);
  if(this.rails.has(node)){if(!this.enabledRails.has(node)){this.enabledRails.add(node);this.events.push({type:'script-rail',node,enabled:true});}return;}
  const point=this.points.get(node);if(!point)return;
  let skip=false;
  for(const command of point.commands){
   const initial=/^SetInitialPulses\((-?\d+)\)/.exec(command),condition=/^IfCareerFlag\((\d+)\)/.exec(command),flag=/^SetCareerFlag\((\d+)\)/.exec(command);
   if(command==='Endif()'){skip=false;continue;}if(skip)continue;
   if(initial){if(!this.pulseCounts.has(node))this.pulseCounts.set(node,Number(initial[1])&65535);}
   else if(condition)skip=!this.flags.has(Number(condition[1]));
   else if(flag){const f=Number(flag[1]);if(!this.flags.has(f)){this.flags.add(f);this.events.push({type:'career-progress'});}}
   else if(command==='SendSignal()'){if(point.links.includes(this.data.script.node))this.script.signal();}
   else if(command==='SendKill()'){for(const target of point.links)if(this.crates.has(target))this.hide(this.crates.get(target));}
   else if(command==='SendPulse()'){const count=this.pulseCounts.get(node)??65535;if(count){for(const target of point.links)this.pulse(target,seen);if(count!==65535)this.pulseCounts.set(node,count-1);}}
   else if(command!=='EndCommandList()')throw Error('Unknown NY access command '+command);
  }
 }
 step(dt,pulse){this.accumulator+=dt;while(this.accumulator+1e-10>=1/30){this.accumulator-=1/30;for(const event of this.script.tick())pulse(event.node);}}
}
