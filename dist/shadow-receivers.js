// Same non-culling ray/triangle tests as Three r170, with per-update edges.
export const shadowReceiverFace=face=>!(face.flags&(128|64));
export const SHADOW_SURFACE_BIAS=.004;
// Receivers can move between updates; no persistent geometry/enable cache.
export function prepareShadowReceiver(face){
 const ax=face.a.x,ay=face.a.y,az=face.a.z,ex=face.b.x-ax,ey=face.b.y-ay,ez=face.b.z-az,fx=face.c.x-ax,fy=face.c.y-ay,fz=face.c.z-az;
 return {face,ax,ay,az,ex,ey,ez,fx,fy,fz,nx:ey*fz-ez*fy,ny:ez*fx-ex*fz,nz:ex*fy-ey*fx};
}
export function shadowReceiverHit(origin,direction,r,target){
 const {ax,ay,az,ex,ey,ez,fx,fy,fz,nx,ny,nz}=r,dx=direction.x,dy=direction.y,dz=direction.z;
 let denominator=dx*nx+dy*ny+dz*nz;if(denominator===0)return null;const sign=denominator>0?1:-1;denominator*=sign;
 const qx=origin.x-ax,qy=origin.y-ay,qz=origin.z-az;
 const b1=sign*(dx*(qy*fz-qz*fy)+dy*(qz*fx-qx*fz)+dz*(qx*fy-qy*fx));if(b1<0)return null;
 const b2=sign*(dx*(ey*qz-ez*qy)+dy*(ez*qx-ex*qz)+dz*(ex*qy-ey*qx));if(b2<0||b1+b2>denominator)return null;
 const t=-sign*(qx*nx+qy*ny+qz*nz);if(t<0)return null;return target.copy(direction).multiplyScalar(t/denominator).add(origin);
}
