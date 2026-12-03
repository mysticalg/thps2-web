// Retail DoOnGroundPhysics80018abc..80018ae4: rising through a sharp
// skateable normal change releases even a shallow low-speed vertical arc.
export const retailCopingRelease=({frontDot,velocityY,upDot})=>frontDot<0&&velocityY<=0&&upDot>0&&upDot<3000;
const q=v=>Math.round(v*4096),dot=(a,b)=>q(a.x)*q(b.x)+q(a.y)*q(b.y)+q(a.z)*q(b.z);
export function copingRelease(forward,velocity,oldNormal,newNormal){
 return retailCopingRelease({frontDot:Math.floor(-dot(forward,newNormal)/4096),velocityY:Math.round(-velocity.y*4096*80/30),upDot:Math.floor(dot(oldNormal,newNormal)/4096)});
}

// Requested ride-out policy: at most45 degrees from the uphill surface
// direction. An along-coping carve must retain its ordinary wide air.
export function rideOutApproach(velocity,normal){
 const riseY=1-normal.y*normal.y;
 if(riseY<1e-8||velocity.y<=0)return false;
 const uphill=(-normal.y*normal.x*velocity.x+riseY*velocity.y-normal.y*normal.z*velocity.z)/Math.sqrt(riseY);
 return uphill>0&&uphill*uphill>=velocity.lengthSq()*.5;
}
