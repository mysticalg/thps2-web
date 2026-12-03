import {Vector3} from './vendor/three.module.js';
// Requested coping policy: stalls/plants use a near-perpendicular surface
// approach. A diagonal or along-edge approach keeps the ordinary grind path.
export function headOnCoping(velocity,rail){
 const direction=rail.b.clone().sub(rail.a),length=direction.length()*velocity.length();if(length<1e-6)return false;
 return Math.abs(velocity.dot(direction)/length)<=.5+1e-10;
}
// Retail HandleStickToRail80012cb4..12d38; fixed-point vectors are4096=1.
export function nativeLipEligible({velocityY,upY,frontY,normalY,rightY}){
 return velocityY<0&&Math.abs(upY)<3000&&frontY>2048&&Math.abs(normalY)<1500&&Math.abs(rightY)<2048;
}
export function approachFrame(entry){
 const up=new Vector3(...entry.normal).normalize(),front=new Vector3(Math.sin(entry.heading),0,Math.cos(entry.heading)).projectOnPlane(up);
 if(entry.front)front.fromArray(entry.front).projectOnPlane(up);
 else if(entry.guideHeading!==undefined)front.set(0,1,0).projectOnPlane(up).applyAxisAngle(up,entry.heading-entry.guideHeading);
 if(front.lengthSq()<1e-8)front.set(0,1,0).projectOnPlane(up);front.normalize();
 const right=new Vector3().crossVectors(up,front).normalize();
 return {up,front,right};
}
export function lipEntryEligible(entry){
 if(!entry?.normal||!entry.velocity||!entry.groundNormal)return false;
 const {up,front,right}=approachFrame(entry);
 return nativeLipEligible({velocityY:-entry.velocity[1],upY:Math.round(up.y*4096),frontY:Math.round(front.y*4096),normalY:Math.round(entry.groundNormal[1]*4096),rightY:Math.round(right.y*4096)});
}
