// Half of the recovered push pulse: force8, four30Hz ticks at1.25x.
export const TIC_TAC_HALF_KICK_GAIN=6;
const MIN_ANGLE=8*Math.PI/180,MAX_ANGLE=70*Math.PI/180,MIN_TIME=.08,MAX_TIME=1,BOOST_TIME=.2;
export class TicTacPump {
 constructor(){this.reset();}
 reset(){this.direction=0;this.angle=0;this.elapsed=0;this.idle=0;this.ready=false;this.paid=false;this.boost=0;}
 step(dt,turn,eligible=true){
  if(!eligible){this.reset();return 0;}
  dt=Math.max(0,dt);this.elapsed+=dt;this.idle+=dt;
  if(Math.abs(turn)>1e-6){
   const direction=Math.sign(turn);this.idle=0;
   if(direction!==this.direction){
    this.ready=!!this.direction&&!this.paid&&this.angle>=MIN_ANGLE&&this.angle<=MAX_ANGLE&&this.elapsed-dt>=MIN_TIME&&this.elapsed-dt<=MAX_TIME;
    this.direction=direction;this.angle=0;this.elapsed=dt;this.paid=false;
   }
   this.angle+=Math.abs(turn);
   if(this.angle>MAX_ANGLE||this.elapsed>MAX_TIME)this.ready=false;
  }
  if(this.ready&&this.angle+1e-9>=MIN_ANGLE&&this.elapsed+1e-9>=MIN_TIME&&this.elapsed<=MAX_TIME){this.boost+=TIC_TAC_HALF_KICK_GAIN;this.ready=false;this.paid=true;}
  const gain=Math.min(this.boost,TIC_TAC_HALF_KICK_GAIN/BOOST_TIME*dt);this.boost=Math.max(0,this.boost-gain);
  if(this.idle>.5){this.direction=0;this.angle=0;this.elapsed=0;this.ready=false;this.paid=false;}
  return gain;
 }
}
