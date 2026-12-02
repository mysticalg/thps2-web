// Preserve a brief button tap across the grounded-to-airborne boundary.
export class TrickInput {
  constructor(){this.reset();}
  reset(){this.previous={};this.pending=[];}
  update(input,dt,air,ready=true){
    this.pending=this.pending.filter(p=>(p.remaining-=dt)>0);
    for(const p of this.pending)if(p.action==='grab'&&!input.grab)p.released=true;
    for(const action of ['flip','grab'])if(input[action]&&!this.previous[action]){
      this.pending.push({action,turn:input.turn||0,push:!!input.push,brake:!!input.brake,remaining:.12});
    }
    this.previous={flip:!!input.flip,grab:!!input.grab};
    if(!air||!ready)return null;
    return this.pending.shift()||null;
  }
}
