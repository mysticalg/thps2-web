export function trickDirection(input){
 if(Number.isInteger(input.direction)&&input.direction>=0&&input.direction<=8)return input.direction;
 const bits=(input.push?1:0)|(input.brake?2:0)|(input.turn<-.3?4:0)|(input.turn>.3?8:0);
 return [0,1,2,2,3,5,7,7,4,6,8,8,4,6,8,8][bits];
}
export class TrickSequences {
 constructor(bank,character='hawk'){this.bank=bank;this.character=character;this.unlocked=false;this.override=null;this.reset();}
 reset(){this.time=0;this.previous={};this.events=[];this.pending=[];this.serial=0;}
 get table(){const index=this.bank.skaters[this.character]?.index??0,rows=this.unlocked?[...this.bank.keyTables[index],...this.bank.keyTables.flat()]:this.bank.keyTables[index];return this.override?[this.override,...rows]:rows;}
 update(input,dt,air,ready=true,special=false){
  this.time+=Math.max(0,dt);const direction=trickDirection(input);
  this.pending=this.pending.filter(p=>(p.remaining-=dt)>0);
  for(const p of this.pending)if(p.action==='grab'&&!input.grab)p.released=true;
  if(direction&&direction!==this.previous.direction)this.events.push({button:direction,time:this.time,serial:++this.serial});
  this.events=this.events.filter(e=>this.time-e.time<2).slice(-32);
  for(const [action,button] of [['flip',10],['grab',9]])if(input[action]&&!this.previous[action]){
   const press={button,time:this.time,serial:++this.serial};this.events.push(press);
   const row=this.table.find(k=>{
    if(k.buttons.at(-1)!==button||k.flags&(0x2000|0x4000|0x800)||k.special&&!special)return false;
    const wants=k.buttons.slice(0,-1),recent=this.events.filter(e=>this.time-e.time<=k.window/30&&e.serial!==press.serial);
    if(wants.length===1&&direction===wants[0])return true;
    if(recent.length<wants.length)return false;
    return wants.every((b,i)=>recent[recent.length-wants.length+i].button===b);
   });
   const script=row?.script??this.bank.defaults[action];
   this.pending.push({action,script,remaining:.12,special:!!row?.special});
   // Matched direction presses are consumed, so one sequence cannot award
   // two specials. A held direction remains available for ordinary moves.
   this.events=[];
  }
  this.previous={direction,flip:!!input.flip,grab:!!input.grab};
  if(!air||!ready)return null;return this.pending.shift()??null;
 }
}
