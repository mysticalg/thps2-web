// Retail grounded trigger8001ee0c, and original sk2anim slot130.
export const STANCE_SWITCH_CLIP=130,STANCE_SWITCH_SECONDS=31/30,STANCE_DOUBLE_TAP_SECONDS=.35,ROLLING_SPIN_SECONDS=.45;
export function retailStanceSwitch({brakeMode=0,bailing=false,manual=false,clip=0,triggered=true,random=0}={}){
 if((brakeMode!==0&&brakeMode!==4)||bailing||manual||clip===130||!triggered)return null;
 return {clip:130,sound:random>=64?0xae:0xaf};
}
export function stancePoseYaw(root){return Math.atan2(Math.sin(Math.atan2(root[2],root[8])+Math.PI/2),Math.cos(Math.atan2(root[2],root[8])+Math.PI/2));}
export class StanceSwitchAnimation {
 constructor(){this.reset();}
 reset(){this.active=false;this.time=0;this.turns=1;this.spinTime=0;this.spinFrom=0;this.spinPoseTime=0;this.direction=1;}
 start(direction=1){this.reset();this.direction=direction<0?-1:1;this.active=true;}
 chain(angle=0){if(this.active){this.turns=2;this.spinTime=0;this.spinFrom=angle*this.direction;this.spinPoseTime=this.time;}}
 get spinning(){return this.active&&this.turns===2;}
 get progress(){return Math.min(1,this.spinTime/ROLLING_SPIN_SECONDS);}
 get clipTime(){const p=this.progress;return this.spinning?this.spinPoseTime*(1-p*p*(3-2*p)):this.time;}
 get spinAngle(){return this.spinFrom+(this.direction*2*Math.PI-this.spinFrom)*this.progress;}
 get playbackRate(){const p=this.progress;return this.spinning?-this.spinPoseTime*6*p*(1-p)/ROLLING_SPIN_SECONDS:1;}
 offsetForPose(root){return this.spinning?this.spinAngle-stancePoseYaw(root):(this.direction-1)*stancePoseYaw(root);}
 update(dt){if(!this.active)return;dt=Math.max(0,dt);if(this.spinning){this.spinTime+=dt;if(this.spinTime+1e-9>=ROLLING_SPIN_SECONDS)this.reset();}else{this.time+=dt;if(this.time+1e-9>=STANCE_SWITCH_SECONDS)this.reset();}}
}
// MaybeFlipAnimationTransition80011750 commits the local-X reflection once
// slot130 has reached frame16. M3d_RenderSuper mirrors its first matrix column;
// it does not rotate the actor's heading or reverse its ground velocity.
export function stanceTransitionCommits(elapsed){return elapsed+1e-9>=16/30;}
