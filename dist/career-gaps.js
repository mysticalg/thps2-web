// Retail career gap bitsets, pending replacement and PANEL bank matching.
// Goal kinds2/5 are native group-gap / trick-over-gap objectives.
export class CareerGapProgress {
 constructor(definitions,{requiredTrick='',game=1,editor=false,goals=[],generic=[]}={}){
  this.definitions=definitions;this.byId=new Map(definitions.map(d=>[d.id,d]));this.groups=definitions.filter(d=>d.flags>>>16===1).map(d=>d.id);this.tricks=definitions.filter(d=>d.flags>>>16===2).map(d=>d.id);Object.assign(this,{requiredTrick,game,editor});this.goals=new Set(goals);this.generic=new Set(generic.filter(id=>this.byId.has(id)));this.events=[];this.resetRun();
 }
 resetRun(){this.groupMask=0;this.trickMask=0;this.pendingGroup=this.pendingTrick=null;this.events.length=0;}
 bit(ids,id){const index=ids.indexOf(id);return index<0?0:1<<index;}
 count(mask){let count=0;for(let value=mask>>>0;value;value>>>=1)count+=value&1;return count;}
 complete(kind){this.goals.add(kind);this.events.push(kind);}
 commitGroup(id){const bit=this.bit(this.groups,id);if(!bit)return;this.groupMask|=bit;if(this.count(this.groupMask)===this.groups.length)this.complete(2);}
 commitTrick(id){const bit=this.bit(this.tricks,id);if(!bit||(this.trickMask&bit)||this.goals.has(5))return;this.trickMask|=bit;if(this.count(this.trickMask)===this.tricks.length)this.complete(5);}
 record(id){
  const d=this.byId.get(id);if(!d||this.editor||![1,2,3].includes(this.game))return;this.generic.add(id);if(this.game!==1)return;
  const groupBit=this.bit(this.groups,id),trickBit=this.bit(this.tricks,id);
  if(groupBit&&!(this.groupMask&groupBit)&&!this.goals.has(2)){if(this.pendingGroup!==null)this.commitGroup(this.pendingGroup);this.pendingGroup=id;}
  else if(trickBit&&!(this.trickMask&trickBit)&&!this.goals.has(5))this.pendingTrick=id;
 }
 bank(names=[]){
  const needle=this.requiredTrick.toLowerCase();if(this.pendingTrick!==null&&needle&&names.some(name=>name.toLowerCase().includes(needle)))this.commitTrick(this.pendingTrick);
  this.pendingTrick=null;if(this.pendingGroup!==null)this.commitGroup(this.pendingGroup);this.pendingGroup=null;
 }
 clear({state=0,manual=false}={}){if(!manual&&state!==4&&state!==5)this.pendingGroup=this.pendingTrick=null;}
 abandon(){this.pendingGroup=this.pendingTrick=null;}
}
