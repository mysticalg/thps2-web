// Retail ordinary free-flight frames advance position with the OLD velocity,
// then add gravity to the next frame's velocity. This smooth curve passes
// through that30Hz sequence at120Hz substeps without changing launch impulse.
// It does not reproduce the native collision, steering or guided-air solver.
const NATIVE_TICK=1/30;
export function advanceFreeAir(position,velocity,dt,gravity){
 position.x+=velocity.x*dt;position.y+=velocity.y*dt+gravity*dt*(NATIVE_TICK-dt)/2;position.z+=velocity.z*dt;
 velocity.y-=gravity*dt;
}
