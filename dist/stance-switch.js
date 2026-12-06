// Retail grounded trigger8001ee0c, and original sk2anim slot130.
export const STANCE_SWITCH_CLIP=130,STANCE_SWITCH_SECONDS=31/30,STANCE_DOUBLE_TAP_SECONDS=.35;
export function retailStanceSwitch({brakeMode=0,bailing=false,manual=false,clip=0,triggered=true,random=0}={}){
 if((brakeMode!==0&&brakeMode!==4)||bailing||manual||clip===130||!triggered)return null;
 return {clip:130,sound:random>=64?0xae:0xaf};
}
export class StanceSwitchAnimation {
 constructor(){this.reset();}
 reset(){this.active=false;this.time=0;this.turns=1;}
 start(){this.active=true;this.time=0;this.turns=1;}
 chain(){if(this.active)this.turns=2;}
 get clipTime(){return this.time>=STANCE_SWITCH_SECONDS?this.time-STANCE_SWITCH_SECONDS:this.time;}
 get turnOffset(){return this.active&&this.time>=STANCE_SWITCH_SECONDS?Math.PI:0;}
 update(dt){if(this.active){this.time+=Math.max(0,dt);if(this.time+1e-9>=STANCE_SWITCH_SECONDS*this.turns)this.reset();}}
}
// MaybeFlipAnimationTransition80011750 commits the local-X reflection once
// slot130 has reached frame16. M3d_RenderSuper mirrors its first matrix column;
// it does not rotate the actor's heading or reverse its ground velocity.
export function stanceTransitionCommits(elapsed){return elapsed+1e-9>=16/30;}
