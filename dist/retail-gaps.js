export function gapCancelMask(state,manual=false,bail=false){return bail?-1:state===0?(manual?16:1):state===1||state===2?32:state===4?2:state===5?4:0;}
export class RetailGapQueue {
 constructor(definitions){this.definitions=definitions;this.byId=new Map(definitions.map((d,i)=>[d.id,i]));this.reset();}
 reset(){this.slots=Array.from({length:20},()=>({target:0,index:0}));this.grind=null;this.manual=null;}
 award(index,node,lock=0,manual=false){const d=this.definitions[index],award={type:'award',points:-d.points,lock,index,node},sound={type:'sound',alias:161,volume:8192,pitch:0},pulse={type:'pulse',node};return manual?[award,pulse,sound]:[award,sound,pulse];}
 command({checksum=0,target=0,gap,state=1,manual=false,bail=false,playback=false,node=0}){
  if(bail||playback)return [];const events=[];
  for(const slot of this.slots)if(slot.target&&slot.target===checksum){slot.target=0;const d=this.definitions[slot.index];if(d.flags&8)this.grind={index:slot.index,node};else if(d.flags&64)this.manual={index:slot.index,node};else events.push(...this.award(slot.index,node));}
  const index=this.byId.get(gap);if(target&&index!==undefined){let slot=this.slots.find(s=>!s.target);if(!slot){for(const s of this.slots)s.target=0;slot=this.slots[0];}slot.target=target;slot.index=index;}
  return events;
 }
 step({state=1,manual=false,bail=false}){
  const mask=gapCancelMask(state,manual,bail),events=[];for(const slot of this.slots)if(slot.target&&(this.definitions[slot.index].flags&mask))slot.target=0;
  if(state===0){if(manual&&this.manual)events.push(...this.award(this.manual.index,this.manual.node,2,true));this.manual=null;}
  if(state===4&&this.grind){events.push(...this.award(this.grind.index,this.grind.node,2));this.grind=null;}
  return events;
 }
}
