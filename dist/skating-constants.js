// Retail baseline Tony stats: GetStat executes against record0xa7034's bytes.
// Fixed-point accelerations are units/tick²; the original nominal tick is30Hz.
const SCALE=1/80,FIXED=4096,HZ=30;
export const TONY_STATS={air:70,ollie:20};
export const JUMP_CHARGE_FRAMES=15-Math.trunc((TONY_STATS.air+TONY_STATS.ollie)/20);
export const JUMP_CHARGE_SECONDS=JUMP_CHARGE_FRAMES/HZ;
export const GROUND_GRAVITY=6500/FIXED*HZ*HZ*SCALE;
export const AIR_GRAVITY=13000/FIXED*HZ*HZ*SCALE;
export function retailJumpVelocity(chargeFrames,upY=1){
 const frames=Math.max(0,Math.min(JUMP_CHARGE_FRAMES,Math.trunc(chargeFrames+1e-8)));
 const steep=Math.abs(upY)<2500/4096,stat=steep?TONY_STATS.air:TONY_STATS.ollie;
 const max=steep?Math.trunc((27000+30*stat)/100):Math.trunc((540+stat)/2),min=Math.trunc((14700+33*stat)/100);
 const raw=3*(Math.trunc(Math.trunc(frames*(max-min)*1024/10)/JUMP_CHARGE_FRAMES)+Math.trunc(max*1024/10));
 return raw/FIXED*HZ*SCALE;
}
