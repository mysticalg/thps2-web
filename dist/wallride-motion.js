const TICK=1/30;
export const WALLRIDE_GRAVITY=9000/4096*900/80;
// The owner clears acceleration before this state advances position; its
// projected gravity is added to velocity afterwards. Interpolate that30Hz
// sequence at the browser substep rate, including the wall's tangent plane.
export function advanceWallride(position,velocity,normal,dt,afterPosition){
 const g=normal.clone().multiplyScalar(WALLRIDE_GRAVITY*normal.y);g.y-=WALLRIDE_GRAVITY;
 position.addScaledVector(velocity,dt).addScaledVector(g,dt*(dt-TICK)/2);
 afterPosition?.();
 velocity.addScaledVector(g,dt);
}
