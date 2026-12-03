// Retail DoOnGroundPhysics80018abc..80018ae4: rising through a sharp
// skateable normal change releases even a shallow low-speed vertical arc.
export const retailCopingRelease=({frontDot,velocityY,upDot})=>frontDot<0&&velocityY<=0&&upDot>0&&upDot<3000;
const q=v=>Math.round(v*4096),dot=(a,b)=>q(a.x)*q(b.x)+q(a.y)*q(b.y)+q(a.z)*q(b.z);
export function copingRelease(forward,velocity,oldNormal,newNormal){
 return retailCopingRelease({frontDot:Math.floor(-dot(forward,newNormal)/4096),velocityY:Math.round(-velocity.y*4096*80/30),upDot:Math.floor(dot(oldNormal,newNormal)/4096)});
}
