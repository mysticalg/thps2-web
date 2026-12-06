import {MAX_SKATE_SPEED} from './skating-constants.js?v=0.2.142';
import {Vector3} from './vendor/three.module.js';
const UP=new Vector3(0,1,0),DOWN=new Vector3(0,-1,0);
// Requested controlled exit. Native balance arithmetic is unchanged: this
// only interprets an actively reinforced rail overflow beside a real ramp.
export function grindDropInContact(physics,lean,axis){
 const g=physics.grind;
 if(!g||Math.abs(lean)<=4000||Math.abs(axis)<41/127||axis*(g.facing??1)*lean<=0)return null;
 const travel=g.rail.b.clone().sub(g.rail.a).normalize().multiplyScalar(g.sign),side=travel.clone().cross(UP);
 if(side.lengthSq()<1e-8)return null;side.normalize().multiplyScalar(Math.sign(lean));
 const lip=g.rail.a.clone().lerp(g.rail.b,g.t);
 for(const distance of [.12,.25,.5,.9]){
  const probe=lip.clone().addScaledVector(side,distance),floor=physics.world.ground(probe.x,probe.z,lip.y+.2,lip.y-3);
  if(!floor||floor.normal.y<.13||floor.normal.y>.85||floor.y>lip.y-.04||floor.normal.dot(side)<.25)continue;
  const point=floor.face.triangle.closestPointToPoint(lip,new Vector3());if(point.distanceTo(lip)>.3)continue;
  const downhill=DOWN.clone().projectOnPlane(floor.normal).normalize(),along=travel.projectOnPlane(floor.normal).normalize();
  const velocity=along.multiplyScalar(.65).addScaledVector(downhill,.76).normalize().multiplyScalar(Math.min(MAX_SKATE_SPEED,Math.max(5,g.speed)));
  return {point,normal:floor.normal,face:floor.face,velocity,facing:g.facing??1};
 }
 // Rounded/near-vertical coping can lie between all downward probes. Find
 // the actual tagged transition beside the rail, rather than dropping free.
 const probe=lip.clone().addScaledVector(side,.08).addScaledVector(DOWN,.08);let best=null;
 for(const face of physics.world.nearby(lip.x,lip.z,1)){
  const normal=face.supportNormal;if(!normal||!physics.world.enabled(face)||!(face.surface&32)||(face.surface&256)||normal.y<0||normal.y>.85||normal.dot(side)<.25)continue;
  const point=face.triangle.closestPointToPoint(probe,new Vector3()),distance=point.distanceTo(lip);if(distance>.55||point.y>lip.y+.08||point.y<lip.y-.5||best&&distance>=best.distance)continue;
  const downhill=DOWN.clone().projectOnPlane(normal).normalize(),along=travel.clone().projectOnPlane(normal).normalize(),velocity=along.multiplyScalar(.65).addScaledVector(downhill,.76).normalize().multiplyScalar(Math.min(MAX_SKATE_SPEED,Math.max(5,g.speed)));
  best={point,normal:normal.clone(),face,velocity,facing:g.facing??1,distance};
 }
 return best;
}

// A deliberate exit toward level deck uses real support, without an ollie hop.
export function grindRollOutContact(physics,sideSign){
 const g=physics.grind;if(!g)return null;
 const travel=g.rail.b.clone().sub(g.rail.a).normalize().multiplyScalar(g.sign),side=travel.clone().cross(UP).normalize().multiplyScalar(sideSign),lip=g.rail.a.clone().lerp(g.rail.b,g.t);
 for(const distance of [.2,.4,.7]){const probe=lip.clone().addScaledVector(side,distance),floor=physics.world.ground(probe.x,probe.z,lip.y+.2,lip.y-.6);if(!floor||floor.normal.y<.85||floor.y<lip.y-.35)continue;
  const velocity=travel.clone().multiplyScalar(.65).addScaledVector(side,.76).projectOnPlane(floor.normal).normalize().multiplyScalar(Math.min(MAX_SKATE_SPEED,Math.max(5,g.speed)));
  return {point:new Vector3(probe.x,floor.y,probe.z),normal:floor.normal,face:floor.face,velocity,facing:g.facing??1};}
 return null;
}
