import {Vector3,Quaternion} from './vendor/three.module.js';
import {sharedContactEdge} from './contact-edges.js?v=0.2.137';
import {movementCollisionFace} from './collision-face.js?v=0.2.137';
import {rideOutApproach} from './coping-air.js?v=0.2.137';
const bary=new Vector3(),endBary=new Vector3();
const inside=(triangle,p)=>{const b=triangle.getBarycoord(p,new Vector3());return b&&(b.x>=-1e-6&&b.y>=-1e-6&&b.z>=-1e-6||triangle.closestPointToPoint(p,new Vector3()).distanceToSquared(p)<.00025**2);};
function copingSeam(face,next,cut,exits){
 if(!((face.surface|next.surface)&32)||!((face.supportNormal.y>.8&&next.supportNormal.y<.75)||(next.supportNormal.y>.8&&face.supportNormal.y<.75)))return null;
 const p=[face.a,face.b,face.c],q=[next.a,next.b,next.c];let best=null;
 for(const opposite of exits){const direction=p[(opposite+1)%3].clone().sub(p[(opposite+2)%3]).normalize();for(let i=0;i<3;i++){
  const a=q[i],b=q[(i+1)%3],axis=b.clone().sub(a),length=axis.length();if(length<.01||Math.abs(axis.dot(direction)/length)<.995)continue;
  const t=Math.max(0,Math.min(1,cut.clone().sub(a).dot(axis)/(length*length))),point=a.clone().addScaledVector(axis,t),distance=point.distanceTo(cut);
  // Some authored coping/deck borders differ by one or two source units.
  // A tightly bounded horizontal wheel seam is not a bridge over a real drop.
  if(distance<=.025&&Math.abs(point.y-cut.y)<.01&&(!best||distance<best.distance))best={face:next,edge:[a,b],seam:true,distance};
 }}return best;
}
// Walk the remaining tangent distance across connected faces. Looking only
// vertically below the end of a step can skip the upper (near-vertical) face.
export function rollContactPath(world,initial,from,to,up,{coping=true}={}){
 if(!initial?.supportNormal||!world.enabled(initial)||!world.contactNeighbors?.has(initial))return null;
 let face=initial,normal=face.supportNormal,origin=from.clone().addScaledVector(up,-.06),remaining=to.clone().sub(from),crossings=0;
 origin.addScaledVector(normal,-origin.clone().sub(face.a).dot(normal));
 const closest=face.triangle.closestPointToPoint(origin,new Vector3());if(closest.distanceToSquared(origin)>.0004)return null;origin.copy(closest);
 const length=remaining.length();remaining.projectOnPlane(normal);if(remaining.lengthSq()<1e-12)return null;remaining.setLength(length);
 const rotation=new Quaternion(),visited=new Set();
 for(let step=0;step<12;step++){
  const end=origin.clone().add(remaining);if(inside(face.triangle,end))return {point:end,normal,face,rotation,crossings};
  face.triangle.getBarycoord(origin,bary);face.triangle.getBarycoord(end,endBary);let time=Infinity;const exits=[];
  for(let i=0;i<3;i++){const a=bary.getComponent(i),b=endBary.getComponent(i);if(b>=-1e-7||a-b<1e-12)continue;const t=Math.max(0,a/(a-b));if(t<time-1e-6){time=t;exits.length=0;}if(Math.abs(t-time)<1e-6)exits.push(i);}
  if(time>1||!exits.length)return null;
  const cut=origin.clone().addScaledVector(remaining,time),rest=remaining.clone().multiplyScalar(1-time);let best=null;
  const consider=row=>{
   const next=row.face;if(!world.enabled(next)||visited.has(next)||next===face)return;
   const [a,b]=row.edge,axis=b.clone().sub(a),t=Math.max(0,Math.min(1,cut.clone().sub(a).dot(axis)/axis.lengthSq())),seat=a.clone().addScaledVector(axis,t);if(!row.seam&&seat.distanceToSquared(cut)>1e-7)return;
   const nextNormal=next.supportNormal,alignment=normal.dot(nextNormal);if(alignment<-.001)return;
   // Interior wheel contact also needs tangent transport on a refined ramp.
   // Without roll intent it cannot cross onto a deck or down from its edge.
   if(!coping&&(!(face.surface&32)||!(next.surface&32)||nextNormal.y>.85))return;
   if(nextNormal.y<.5&&!(next.surface&32)||normal.y<.5&&!(face.surface&32))return;
   if(rest.y>0&&nextNormal.y>normal.y+.12&&normal.y<.75&&!rideOutApproach(rest,normal))return;
   const turn=new Quaternion().setFromUnitVectors(normal,nextNormal),move=rest.clone().applyQuaternion(turn),probe=seat.clone().addScaledVector(move,Math.min(1,.002/Math.max(move.length(),1e-9)));
   if(!inside(next.triangle,probe))return;
   if(!best||alignment>best.alignment)best={face:next,normal:nextNormal,move,turn,alignment,seat};
  };
  const known=world.contactNeighbors?.get(face)||[];for(const row of known)consider(row);
  if(!best){const candidates=known.slice(),seen=new Set(known.map(row=>row.face));
  // Partial edges left by older subdivision are discovered only at the seam.
  for(const next of world.nearby(cut.x,cut.z,.12))if(next!==face&&!seen.has(next)&&next.supportNormal&&world.enabled(next)&&movementCollisionFace(next)&&!(next.surface&256)){const edge=sharedContactEdge(face,next);if(edge.length===2)candidates.push({face:next,edge});else{const seam=copingSeam(face,next,cut,exits);if(seam)candidates.push(seam);}}
   for(let i=known.length;i<candidates.length;i++)consider(candidates[i]);
   if(!best){const before=candidates.length;
  // At a subdivided edge midpoint the destination may be the middle of a
  // connected triangle fan, touching the old deck only at that vertex.
  const fanSeen=new Set(candidates.map(row=>row.face));fanSeen.add(face);
  for(let fan=0;fan<candidates.length&&fan<64;fan++){
   const seed=candidates[fan];
   const [a,b]=seed.edge,axis=b.clone().sub(a),t=Math.max(0,Math.min(1,cut.clone().sub(a).dot(axis)/axis.lengthSq()));if(a.clone().addScaledVector(axis,t).distanceToSquared(cut)>.025**2)continue;
   for(const row of world.contactNeighbors?.get(seed.face)||[])if(!fanSeen.has(row.face)&&world.enabled(row.face)&&row.face.supportNormal.dot(seed.face.supportNormal)>-.001){const [u,v]=row.edge,delta=v.clone().sub(u),along=Math.max(0,Math.min(1,cut.clone().sub(u).dot(delta)/delta.lengthSq()));if(u.clone().addScaledVector(delta,along).distanceToSquared(cut)<=.025**2){fanSeen.add(row.face);candidates.push({...row,seam:true});}}
  }
    for(let i=before;i<candidates.length;i++)consider(candidates[i]);
   }
  }
  if(!best)return null;visited.add(face);origin=best.seat;remaining=best.move;rotation.premultiply(best.turn);face=best.face;normal=best.normal;crossings++;
 }
 return null;
}
