import {GonzPlatform,ScriptCameraShake} from './gonz-platform.js?v=0.2.131';
// Retail item-origin box selection. "Outside" means outside on every axis,
// rather than the ordinary complement of an inside-box test.
export function visibilityFlags(position,lo,hi,{inside=true,visible=true,flags=0,player=0,mech=0,players=1,game=1,usable=true}={}){
 if(!usable||!position.every((v,i)=>inside?v>=lo[i]&&v<=hi[i]:v<lo[i]||v>hi[i]))return flags;
 const mask=!player||players===1||game===7?0x41:player===mech?0x40:1;
 return visible?flags&~mask:flags|mask;
}

// The small bytecode subset used by the two authored School II bell clocks.
// Wait decrement and parse happen on different AI ticks in the retail game.
export class SchoolClockScript {
 constructor(words){this.words=words;this.cursor=0;this.wait=0;this.active=true;this.labels=[];}
 tick(){
  const events=[];if(!this.active)return events;if(this.wait){this.wait--;return events;}
  for(let budget=0;budget<64;budget++){
   const command=this.words[this.cursor++],value=this.words[this.cursor];
   if(command===0x4100){this.active=false;this.cursor--;return events;}
   if(command===0x4280){this.cursor++;this.wait=value;return events;}
   if(command===0x4290){this.cursor++;events.push({type:'sound',alias:value,volume:8192,pitch:0});}
   else if(command===0x42b4){this.cursor++;events.push({type:'pulse',node:value});}
   else if(command===0x4104){this.cursor++;this.labels[value]=this.cursor;}
   else if(command===0x4102){this.cursor=this.labels[value];return events;}
   else throw Error('Unsupported School clock opcode '+command?.toString(16));
  }
  throw Error('School clock exceeded its instruction budget');
 }
}

export class SchoolEnvironment {
 constructor(data,{flags=[]}={}){this.data=data;this.flags=new Set(flags);this.contacts=data.gonz?[...data.contacts,data.gonz.trigger]:data.contacts;this.visibility=new Map(data.visibility.map(c=>[c.node,c]));this.reset();}
 reset(){this.hidden=new Set();this.events=[];this.revision=0;this.activeCache=new WeakMap();this.accumulator=0;this.frame=0;this.scripts=this.data.startupScripts.map(s=>new SchoolClockScript(s.words));this.gonz=this.data.gonz?new GonzPlatform(this.data.gonz.words,this.data.gonz.angles):null;this.cameraShake=this.data.cameraShake?new ScriptCameraShake(this.data.cameraShake):null;this.railEnabled=false;if(this.gonz)this.events.push({type:'platform-rail',enabled:false});this.applyVisibility(this.data.startupVisibilityNode);}
 setObjects(objects,visible){
  const changed=[];for(const id of objects){if(this.hidden.has(id)===!visible)continue;visible?this.hidden.delete(id):this.hidden.add(id);changed.push(id);}
  if(changed.length){this.revision++;this.events.push({type:'visibility',objects:changed,visible});}
 }
 activeObjects(objects){let cached=this.activeCache.get(objects);if(cached?.revision!==this.revision){cached={revision:this.revision,objects:objects.filter(o=>!this.hidden.has(o.object))};this.activeCache.set(objects,cached);}return cached.objects;}
 applyVisibility(node){const op=this.visibility.get(node);if(op)this.setObjects(op.objects,!!(op.mode&1));}
 setFlag(flag){if(this.flags.has(flag))return;this.flags.add(flag);this.events.push({type:'career-progress'});}
 enableRail(){if(this.railEnabled)return;this.railEnabled=true;this.events.push({type:'platform-rail',enabled:true});}
 step(dt,pulse){
  this.accumulator+=dt;
  while(this.accumulator+1e-10>=1/30){
   this.accumulator-=1/30;for(const script of this.scripts)for(const event of script.tick())event.type==='pulse'?pulse(event.node):this.events.push(event);
   if(this.gonz)for(const event of this.gonz.tick()){if(event.type==='pulse')pulse(event.node);else{if(event.type==='camera-shake')this.cameraShake?.trigger(event.magnitude);this.events.push(event);}}
   this.cameraShake?.tick(this.frame);
   this.frame++;
  }
 }
}

// Preserve batching across objects that always receive the same visibility
// commands. A separate mesh for every affected object would greatly inflate
// draw calls. A singleton partition handles the gym's linked closed doorway.
export function schoolVisibilityPartitions(data,objects){
 const commands=data.visibility.filter(c=>c.objects.length),closed=data.permanentAccess.hideObject,partitions=new Map(),byObject=new Map();
 for(const object of objects){const key=commands.map(c=>c.objects.includes(object.index)?c.node:'').filter(String).join(',')+(object.index===closed?':closed':'');if(!partitions.has(key))partitions.set(key,[]);partitions.get(key).push(object.index);byObject.set(object.index,key);}
 return {partitions,byObject};
}
