// Requested arcade top end; native stat and kick tables remain unchanged.
export const MAX_SKATE_SPEED=38;
// Requested momentum tuning; the recovered jump/stat kernels stay separate.
export const OLLIE_SPEED_GAIN=.8;
export const DOWNHILL_PUMP_GAIN=1.25;
// Requested realistic ramp tuning, separate from the recovered native kernels.
export const MAX_RAMP_AIR_RISE=3;
export function rampAirLaunchVelocity(velocityY,gravity,special=false){
 const lowAir=4,scaled=velocityY<=lowAir?velocityY:lowAir+(velocityY-lowAir)*.7;
 return Math.min(scaled,Math.sqrt(2*gravity*MAX_RAMP_AIR_RISE*(special?1.2:1)));
}
// Retail baseline Tony stats: GetStat executes against record0xa7034's bytes.
// Fixed-point accelerations are units/tick²; the original nominal tick is30Hz.
const SCALE=1/80,FIXED=4096,HZ=30;
export const TONY_STATS={air:70,ollie:20};
export const TONY_SPECIAL_STATS={air:79,ollie:50};
export const jumpChargeFrames=(special=false,stats=special?TONY_SPECIAL_STATS:TONY_STATS)=>15-Math.trunc((stats.air+stats.ollie)/20);
export const JUMP_CHARGE_FRAMES=jumpChargeFrames();
export const JUMP_CHARGE_SECONDS=JUMP_CHARGE_FRAMES/HZ;
export const GROUND_GRAVITY=6500/FIXED*HZ*HZ*SCALE;
export const AIR_GRAVITY=13000/FIXED*HZ*HZ*SCALE;
// Retail8001fba8..1fc20: Hangtime applies only in on-invisible state2.
export function retailAirGravity(multiplier=100,state=1,hangTime=0){
 const raw=130*multiplier;return state===2?Math.trunc(raw*(10000-20*hangTime)/10000):raw;
}
export function retailJumpVelocity(chargeFrames,upY=1,{special=false,speed=0,rampHeight=0,stats=special?TONY_SPECIAL_STATS:TONY_STATS}={}){
 const limit=jumpChargeFrames(special,stats);
 const frames=Math.max(0,Math.min(limit,Math.trunc(chargeFrames+1e-8)));
 const steep=Math.abs(upY)<2500/4096,stat=steep?stats.air:stats.ollie;
 const max=steep?Math.trunc((27000+30*stat)/100):Math.trunc((540+stat)/2),min=Math.trunc((14700+33*stat)/100);
 let raw=3*(Math.trunc(Math.trunc(frames*(max-min)*1024/10)/limit)+Math.trunc(max*1024/10));
 // Retail8001c554..c5cc: full speed >=40 source units/tick and a supported
 // ramp rise >500 source units. Preserve its integer gates and120% factor.
 const height=Math.floor(rampHeight/SCALE+1e-8);
 if(steep&&speed>=40*HZ*SCALE&&height>500){raw=Math.trunc(raw*(Math.min(height,700)-300)/200);raw=Math.trunc(raw*120/100);}
 return raw/FIXED*HZ*SCALE;
}
