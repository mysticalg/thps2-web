const inputKeys=['turn','push','brake','crouch','jump','jumpStrength','flip','grab','grind','manual','fakie'];
export function skatingSnapshot(p){
 const state={};
 for(const key of ['heading','grounded','speed','airtime','jumpLock','jumpBuffer','pendingJumpStrength','lastJump','lastFakie','takeoffGrace','straightPushTime'])state[key]=p[key]??0;
 for(const key of ['position','velocity','normal'])state[key]=p[key].toArray();
 state.grind=p.grind?{a:p.grind.rail.a.toArray(),b:p.grind.rail.b.toArray(),t:p.grind.t,sign:p.grind.sign,speed:p.grind.speed}:null;
 const g=p.vertGuide;state.guide=g?{point:g.point.toArray(),normal:g.normal.toArray(),heading:g.heading,a:g.face.a.toArray(),b:g.face.b.toArray(),c:g.face.c.toArray()}:null;
 return state;
}
export class SkatingReplay {
 constructor(capacity=1800){this.capacity=capacity;this.frames=new Array(capacity);this.count=0;this.cursor=0;}
 clear(){this.frames.fill(undefined);this.count=0;this.cursor=0;}
 record(input,before,physics,dt){
  const controls={};for(const key of inputKeys)if(input[key]!==undefined)controls[key]=input[key];
  this.frames[this.cursor]={dt,input:controls,before,after:skatingSnapshot(physics),events:physics.events.slice()};
  this.cursor=(this.cursor+1)%this.capacity;this.count=Math.min(this.count+1,this.capacity);
 }
 export(map,version){
  const frames=Array.from({length:this.count},(_,i)=>this.frames[(this.cursor-this.count+i+this.capacity)%this.capacity]);
  return {format:'thps2-skating-replay-v1',map,version,frames};
 }
}
