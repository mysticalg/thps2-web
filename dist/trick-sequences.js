export function trickDirection(input){
 if(Number.isInteger(input.direction)&&input.direction>=0&&input.direction<=8)return input.direction;
 const bits=(input.push?1:0)|(input.brake?2:0)|(input.turn<-.3?4:0)|(input.turn>.3?8:0);
 return [0,1,2,2,3,5,7,7,4,6,8,8,4,6,8,8][bits];
}
export class TrickSequences {
 constructor(bank,character='hawk'){this.bank=bank;this.character=character;this.unlocked=false;this.override=null;this.reset();}
 reset(){this.time=0;this.previous={};this.events=[];this.pending=[];this.manualPending=null;this.grindPending=null;this.serial=0;}
 get table(){const index=this.bank.skaters[this.character]?.index??0,rows=this.unlocked?[...this.bank.keyTables[index],...this.bank.keyTables.flat()]:this.bank.keyTables[index];return [this.override,this.manualOverride,this.grindOverride,...rows].filter(Boolean);}
 takeGrind(lipEligible=false){const request=this.grindPending;if(!request||this.time-request.time>=1-1e-9){this.grindPending=null;return null;}if(request.kind==='lip'&&!lipEligible)return null;this.grindPending=null;return request;}
 peekGrind(input,dt=0,special=false){
  if(!input.grind)return null;
  if(this.previous.grind)return this.grindPending&&this.time+Math.max(0,dt)-this.grindPending.time<1-1e-9?this.grindPending:null;
  // Predict the same input edge before movement catches a rail. The real
  // update still owns the input buffer, Special gate and request consumption.
  const preview=Object.assign(Object.create(Object.getPrototypeOf(this)),this,{events:this.events.slice(),pending:this.pending.map(p=>({...p})),manualPending:this.manualPending&&{...this.manualPending},grindPending:this.grindPending&&{...this.grindPending}});
  preview.update(input,dt,false,false,special);const request=preview.grindPending;return request&&preview.time-request.time<1-1e-9?request:null;
 }
 update(input,dt,air,ready=true,special=false,context={}){
  this.time+=Math.max(0,dt);const direction=trickDirection(input);
  this.pending=this.pending.filter(p=>(p.remaining-=dt)>0);
  if(this.manualPending&&(this.manualPending.remaining-=dt)<=0)this.manualPending=null;
  for(const p of this.pending)if(p.action==='grab'&&!input.grab)p.released=true;
  const changedDirection=direction&&direction!==this.previous.direction;
  if(changedDirection)this.events.push({button:direction,time:this.time,serial:++this.serial});
  this.events=this.events.filter(e=>this.time-e.time<2).slice(-32);
  const matches=(row,press)=>{
   const wants=row.buttons.slice(0,-1),recent=this.events.filter(e=>this.time-e.time<=row.window/30&&e.serial!==press.serial);
   if(wants.length===1&&direction===wants[0]&&press.button>8)return true;
   return recent.length>=wants.length&&wants.every((b,i)=>recent[recent.length-wants.length+i].button===b);
  };
  if(changedDirection){
   const press=this.events.at(-1),row=this.table.find(k=>k.flags&0x2000&&k.buttons.at(-1)===direction&&!(k.special&&!special)&&matches(k,press));
   if(row)this.manualPending={...row,kind:'manual',action:'manual',remaining:.25,holdButton:false};
  }
  if(input.manual&&!this.previous.manual){
   const selected=this.manualOverride?.binding==='manual-button'?this.manualOverride:null;
   if(!selected?.special||special)this.manualPending={script:selected?.script??([1,5,6].includes(direction)?this.bank.defaults.noseManual:this.bank.defaults.manual),kind:'manual',action:'manual',remaining:.12,holdButton:true};
  }
  for(const [action,button] of [['flip',10],['grab',9],['grind',12]])if(input[action]&&!this.previous[action]){
   const press={button,time:this.time,serial:++this.serial};this.events.push(press);
   if(action==='grind'){
    const shortcut=this.grindOverride?.binding==='lip-button'?this.grindOverride:null;
    const row=shortcut??this.table.find(k=>k.buttons.at(-1)===button&&!(k.special&&!special)&&matches(k,press));
    if(row){this.grindPending={...row,kind:row.flags&0x4000?'lip':'grind',action,time:this.time};this.manualPending=null;this.events=[];}
    continue;
   }
   const manual=this.table.find(k=>k.flags&0x2000&&k.buttons.at(-1)===button&&!(k.special&&!special)&&matches(k,press));
   if(manual&&context.grounded){this.manualPending={...manual,kind:'manual',action:'manual',remaining:.12,holdButton:false};this.events=[];continue;}
   const row=this.table.find(k=>{
    if(k.buttons.at(-1)!==button||k.flags&(0x2000|0x4000|0x800)||k.special&&!special)return false;
    return matches(k,press);
   });
   const script=row?.script??this.bank.defaults[action];
   this.pending.push({action,script,remaining:.12,special:!!row?.special});
   // Matched direction presses are consumed, so one sequence cannot award
   // two specials. A held direction remains available for ordinary moves.
   this.events=[];
  }
  this.previous={direction,flip:!!input.flip,grab:!!input.grab,grind:!!input.grind,manual:!!input.manual};
  if(context.grounded&&context.allowManual&&ready&&this.manualPending){const request=this.manualPending;this.manualPending=null;this.pending=[];this.events=[];return request;}
  if(!air||!ready)return null;return this.pending.shift()??null;
 }
}
