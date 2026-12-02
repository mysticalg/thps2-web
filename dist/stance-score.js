// Retail DisplaySwitchness80063c04. This latch belongs to the skater, so a
// combo bank does not reset it. Value2 is the combined switch+nollie display;
// any nonzero value enables the same20% initial-trick bonus.
// MAIN advances XFramesShifted by TimeScale*2: XFrames is60Hz, not the30Hz script clock.
export const STANCE_SCORE_CLOCK_HZ=60;
export function stanceFramesSinceLanding(elapsed,landedAt){return Math.floor(elapsed*STANCE_SCORE_CLOCK_HZ+1e-8)-Math.floor(landedAt*STANCE_SCORE_CLOCK_HZ+1e-8);}
export class StanceScoreBonus {
 constructor(){this.reset();}
 reset(){this.value=0;this.label=null;}
 update({state=0,framesSinceLanding=0,mirrored=false,naturalMirrored=false,nollie=false,hidden=false}={}){
  this.label=null;if(hidden)return this.value;
  if(state!==1&&state!==2&&framesSinceLanding>=16)this.value=+!!(!!mirrored!==!!naturalMirrored);
  if(nollie){this.label=this.value?'Fakie':'Nollie';if(this.value)this.value=2;}
  else if(this.value)this.label='Switch';
  return this.value;
 }
}
