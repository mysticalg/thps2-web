import {TicTacPump} from './tic-tac.js?v=0.2.153';
import {SKID_DECELERATION,skidAim} from './skid.js?v=0.2.153';
import {shadowReceiverFace} from './shadow-receivers.js?v=0.2.153';
import {retailWallrideExit} from './wallride-exit.js?v=0.2.153';
import {NativeAirFrame} from './native-air-frame.js?v=0.2.153';
import {sharedContactEdge} from './contact-edges.js?v=0.2.153';
import {rollContactPath} from './roll-contact.js?v=0.2.153';
import {findRailContact,RailCatchClock,railChainKey,retailRailTimer} from './rail-contact.js?v=0.2.153';
import {lipEntryEligible,headOnCoping} from './lip-tricks.js?v=0.2.153';
import {grindDropInContact,grindRollOutContact} from './grind-drop-in.js?v=0.2.153';
import {guideAirSnap} from './air-snap.js?v=0.2.153';
import {copingRelease,rideOutApproach} from './coping-air.js?v=0.2.153';
import {Vector3, Triangle, Ray,Quaternion} from './vendor/three.module.js';
import {CollisionRayIndex} from './collision-rays.js?v=0.2.153';
import {AIR_GRAVITY,GROUND_GRAVITY,MAX_RAMP_AIR_RISE,rampAirLaunchVelocity,MAX_SKATE_SPEED,OLLIE_SPEED_GAIN,DOWNHILL_PUMP_GAIN,jumpChargeFrames,retailJumpVelocity,retailAirGravity} from './skating-constants.js?v=0.2.153';
import {retailBailVelocity} from './bail-script.js?v=0.2.153';
import {advanceWallride} from './wallride-motion.js?v=0.2.153';
import {WallrideSteering} from './fall-line.js?v=0.2.153';
import {wallrideSupportProbe,wallrideFrontProbe,wallrideSupportDecision,wallrideSurfaceKind,wallrideSolidFace,transportWallrideVelocity} from './wallride-surface.js?v=0.2.153';
import {WallrideEntryClock,retailWallrideEntry} from './wallride-entry.js?v=0.2.153';
import {GroundLeanPose} from './lean-pose.js?v=0.2.153';
import {AirSteering} from './air-steering.js?v=0.2.153';
import {GroundSteering,groundSteeringInput} from './ground-steering.js?v=0.2.153';
import {advanceFreeAir} from './free-air.js?v=0.2.153';
import {CharacterStats,normalizeStatAbilities} from './character-stats.js?v=0.2.153';
import {SpecialMeter} from './special-meter.js?v=0.2.153';
import {KickController} from './retail-kick.js?v=0.2.153';
import {STANCE_SWITCH_SECONDS,STANCE_DOUBLE_TAP_SECONDS,ROLLING_SPIN_SECONDS,retailStanceSwitch,stanceTransitionCommits} from './stance-switch.js?v=0.2.153';
import {retailFlipToVelocity} from './fakie-motion.js?v=0.2.153';
import {landingQuality} from './landing-quality.js?v=0.2.153';
import {guideFacingHeading,skaterOrientation,skaterCollisionPosition} from './skater-orientation.js?v=0.2.153';
import {solidCollisionSurface,airGuideFace,movementCollisionFace} from './collision-face.js?v=0.2.153';
export const SCALE=1/80;
const UP=new Vector3(0,1,0), closest=new Vector3();
function surfaceHeading(direction,normal,absolute=false){
  const front=direction.clone().projectOnPlane(normal);
  if(absolute)front.applyQuaternion(new Quaternion().setFromUnitVectors(normal,UP));
  return Math.atan2(front.x,front.z);
}
function alignHeading(physics,direction,absolute=false){if(direction.lengthSq()<1e-10)return;const heading=surfaceHeading(direction,physics.normal,absolute);physics.heading+=Math.atan2(Math.sin(heading-physics.heading),Math.cos(heading-physics.heading));}
const wallrideCollisionFace=face=>wallrideSolidFace(face.surface);
function groundForward(normal,heading,velocity,speed){
  if(normal.y<.95&&Math.abs(speed)>1e-6&&velocity.lengthSq()>.001){const forward=velocity.clone().multiplyScalar(Math.sign(speed)).projectOnPlane(normal);if(forward.lengthSq()>1e-8)return forward.normalize();}
  const forward=new Vector3(Math.sin(heading),0,Math.cos(heading));if(normal.y>.001)forward.y=-(normal.x*forward.x+normal.z*forward.z)/normal.y;else forward.projectOnPlane(normal);return forward.normalize();
}
export class World {
  constructor(faces) {
    // Refined bowls have more small triangles. Smaller static buckets avoid
    // testing the whole side of a bowl for each local wheel/body probe.
    this.cells=new Map();this.size=faces.some(f=>f.curveParent!==undefined)?6:12;this.faces=[];this.queryFaces=[];this.disabled=new Set();this.dynamicWorlds=new Map();
    for(const f of faces){
      const solid=solidCollisionSurface(f.surface);if(!solid&&(f.flags&128))continue;
      const a=new Vector3(...f.a).multiplyScalar(SCALE),b=new Vector3(...f.b).multiplyScalar(SCALE),c=new Vector3(...f.c).multiplyScalar(SCALE);
      const triangle=new Triangle(a,b,c),normal=triangle.getNormal(new Vector3());
      if(normal.lengthSq()<.1) continue;
      const face={...f,a,b,c,triangle,normal,minY:Math.min(a.y,b.y,c.y),maxY:Math.max(a.y,b.y,c.y)};
      if(solid)this.faces.push(face);this.queryFaces.push(face);
      for(let x=Math.floor(Math.min(a.x,b.x,c.x)/this.size);x<=Math.floor(Math.max(a.x,b.x,c.x)/this.size);x++)
        for(let z=Math.floor(Math.min(a.z,b.z,c.z)/this.size);z<=Math.floor(Math.max(a.z,b.z,c.z)/this.size);z++) {
          const key=x+','+z;if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(face);
        }
    }
    // One shared index retains visible art for camera/shadow queries as well
    // as hidden physical proxies. Movement query filters select only class0.
    this.rayIndex=new CollisionRayIndex(this.queryFaces);
    const corners=new Map(),vertexKey=v=>v.toArray().map(x=>Math.round(x*10000)).join(',');
    for(const f of this.faces)if(movementCollisionFace(f)&&!(f.flags&64)&&!(f.surface&256)){
      const normal=f.normal.clone();if(f.rampNativeNormal){const reference=new Vector3(...f.rampNativeNormal);if(reference.y<0)reference.negate();if(normal.dot(reference)<0)normal.negate();}else if(normal.y<0)normal.negate();f.supportNormal=normal;const vertices=[f.a,f.b,f.c];
      f.cornerNormals=[];for(let i=0;i<3;i++){const p=vertices[i],a=vertices[(i+1)%3].clone().sub(p).normalize(),b=vertices[(i+2)%3].clone().sub(p).normalize(),angle=Math.acos(Math.max(-1,Math.min(1,a.dot(b)))),key=vertexKey(p);if(!corners.has(key))corners.set(key,[]);corners.get(key).push({normal,angle,face:f,index:i});}
    }
    for(const entries of corners.values()){
      const remaining=new Set(entries);while(remaining.size){const group=[remaining.values().next().value];remaining.delete(group[0]);for(let i=0;i<group.length;i++)for(const candidate of remaining)if(candidate.normal.dot(group[i].normal)>.85){group.push(candidate);remaining.delete(candidate);}const normal=new Vector3();for(const n of group)normal.addScaledVector(n.normal,n.angle);normal.normalize();for(const n of group)n.face.cornerNormals[n.index]=normal;}
    }
    this.contactNeighbors=new Map();const contactEdges=new Map();
    for(const f of this.faces)if(f.supportNormal){this.contactNeighbors.set(f,[]);for(const [a,b] of [[f.a,f.b],[f.b,f.c],[f.c,f.a]]){const k=[vertexKey(a),vertexKey(b)].sort().join('|');if(!contactEdges.has(k))contactEdges.set(k,[]);contactEdges.get(k).push({face:f,edge:[a,b]});}}
    for(const rows of contactEdges.values())for(const a of rows)for(const b of rows)if(a.face!==b.face)this.contactNeighbors.get(a.face).push(b);
    // Invisible ramp quads are exported as two triangles. Their shared edge
    // is a support seam, not an exit from the original on-invisible state.
    this.guideNeighbors=new Map();const edges=new Map(),key=v=>v.toArray().map(n=>Math.round(n*1e6)).join(',');
    for(const f of this.faces)if(airGuideFace(f)){
      this.guideNeighbors.set(f,new Set());
      for(const [a,b] of [[f.a,f.b],[f.b,f.c],[f.c,f.a]]){const edge=[key(a),key(b)].sort().join('|');if(!edges.has(edge))edges.set(edge,[]);edges.get(edge).push(f);}
    }
    for(const group of edges.values())for(const a of group)for(const b of group)if(a!==b)this.guideNeighbors.get(a).add(b);
  }
  disable(source,object){this.disabled.add(source+':'+object);}
  enable(source,object){this.disabled.delete(source+':'+object);}
  enabled(face){return !this.disabled.size||!this.disabled.has((face.source||'hangar')+':'+face.object);}
  supportNormalAt(face,point){
    if(!face.cornerNormals)return face.normal.y<0?face.normal.clone().negate():face.normal.clone();const b=face.triangle.getBarycoord(point,new Vector3());if(!b)return face.supportNormal.clone();const n=new Vector3();for(let i=0;i<3;i++)n.addScaledVector(face.cornerNormals[i],Math.max(0,Math.min(1,b.getComponent(i))));return n.normalize();
  }
  nearby(x,z,r=.8){
    const set=new Set();for(let ix=Math.floor((x-r)/this.size);ix<=Math.floor((x+r)/this.size);ix++)for(let iz=Math.floor((z-r)/this.size);iz<=Math.floor((z+r)/this.size);iz++)for(const f of this.cells.get(ix+','+iz)||[])set.add(f);
    if(this.dynamicWorlds.size)for(const child of this.dynamicWorlds.values()){const b=child.dynamicBounds;if(b&&(x+r<b[0]||z+r<b[1]||x-r>b[2]||z-r>b[3]))continue;for(const face of child.nearby(x,z,r))set.add(face);}
    return set;
  }
  ground(x,z,cap=Infinity,bottom=-Infinity,faceFilter=null) {
    let best=null;
    for(const f of this.nearby(x,z,0)) {
      if(!this.enabled(f)||!movementCollisionFace(f)||faceFilter&&!faceFilter(f)||Math.abs(f.normal.y)<.13 || (f.surface&256) || f.minY>cap || f.maxY<bottom)continue;
      const {a,b,c}=f,den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
      if(Math.abs(den)<1e-9)continue;
      const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/den;
      const v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/den,w=1-u-v;
      if(u<-.001||v<-.001||w<-.001)continue;
      const y=u*a.y+v*b.y+w*c.y;
      if(y>cap+.001||y<bottom||best&&y<=best.y)continue;
      const normal=f.normal.y<0?f.normal.clone().negate():f.normal.clone();best={y,normal,rideNormal:this.supportNormalAt(f,new Vector3(x,y,z)),face:f};
    }
    return best;
  }
  landing(from,to,faceFilter=null) {
    const origin=from.clone().addScaledVector(UP,-.06),delta=to.clone().sub(from),length=delta.length();
    if(length<1e-9)return null;
    const ray=new Ray(origin,delta.clone().divideScalar(length));let best=null;
    const radius=Math.hypot(delta.x,delta.z)/2;
    for(const f of this.nearby((from.x+to.x)/2,(from.z+to.z)/2,radius+.01)){
      if(!this.enabled(f)||!movementCollisionFace(f)||faceFilter&&!faceFilter(f)||Math.abs(f.normal.y)<.13||(f.surface&256))continue;
      const normal=f.normal.clone();if(normal.y<0)normal.negate();
      if(delta.dot(normal)>=-1e-9)continue;
      const point=ray.intersectTriangle(f.a,f.b,f.c,false,new Vector3());
      if(!point)continue;const distance=point.distanceTo(origin);
      if(distance>length+1e-7||best&&distance>=best.distance)continue;
      best={point,normal,rideNormal:this.supportNormalAt(f,point),face:f,distance};
    }
    // At a tread corner the wheel skin can start just below the new plane
    // while the previous centre was still above it. Recover only a shallow,
    // descending penetration; never pull through a platform's underside.
    if(!best&&delta.y<=0){
      const floor=this.ground(to.x,to.z,from.y+.06,to.y-.06,faceFilter);
      if(floor&&to.y<=floor.y+.06&&floor.y-to.y<=.3)best={point:new Vector3(to.x,floor.y,to.z),normal:floor.normal,face:floor.face,distance:length};
    }
    return best;
  }
  cameraHit(from,to){
    const delta=to.clone().sub(from),length=delta.length();if(length<1e-9)return Infinity;
    return this.castRay(from,delta.divideScalar(length),length+1e-8,f=>this.enabled(f)&&!!(f.surface&16)&&(f.surface&3)!==1)?.distance??Infinity;
  }
  cameraBlocker(from,to){
    const delta=to.clone().sub(from),length=delta.length();if(length<1e-9)return null;
    const hit=this.castVisibleRay(from,delta.divideScalar(length),length+1e-8,f=>this.enabled(f)&&!(f.flags&128));if(!hit)return null;
    const normal=hit.face.normal.clone();if(normal.dot(from.clone().sub(hit.point))<0)normal.negate();return {...hit,normal};
  }
  castRay(origin,direction,distance,filter){return this.castVisibleRay(origin,direction,distance,f=>solidCollisionSurface(f.surface)&&filter(f));}
  castVisibleRay(origin,direction,distance,filter){let best=this.rayIndex.cast(origin,direction,distance,filter);if(this.dynamicWorlds.size)for(const child of this.dynamicWorlds.values()){const hit=child.castVisibleRay(origin,direction,best?.distance??distance,filter);if(hit&&(!best||hit.distance<best.distance))best=hit;}return best;}
  shadowHit(origin,direction,distance){return this.castVisibleRay(origin,direction,distance,f=>this.enabled(f)&&shadowReceiverFace(f));}
  airGuide(from,to){
    const delta=to.clone().sub(from),length=delta.length();if(length<1e-9)return null;
    const ray=new Ray(from,delta.clone().divideScalar(length));let best=null;
    for(const f of this.nearby((from.x+to.x)/2,(from.z+to.z)/2,Math.hypot(delta.x,delta.z)/2+.1)){
      if(!this.enabled(f)||!airGuideFace(f)||Math.abs(f.normal.y)>.4)continue;
      if(f.normal.dot(delta)>=-1e-9)continue;
      const point=ray.intersectTriangle(f.a,f.b,f.c,true,new Vector3());if(!point)continue;
      const distance=point.distanceTo(from);if(distance>length+1e-7||best&&distance>=best.distance)continue;
      const normal=f.normal.clone();best={face:f,normal,point,distance};
    }
    return best;
  }
  airGuideSupport(position,guide){
    const nearby=this.nearby(position.x,position.z,.6),pending=[guide.face],seen=new Set();let best=null,above=null;
    while(pending.length){
      const face=pending.pop();if(seen.has(face))continue;seen.add(face);
      if(!nearby.has(face)||!this.enabled(face))continue;
      const normal=face.normal.clone();if(normal.dot(guide.normal)<0)normal.negate();
      if(normal.dot(guide.normal)<.7)continue;
      const point=face.triangle.closestPointToPoint(position,new Vector3()),distance=point.distanceTo(position);
      if(distance<.6&&(!best||distance<best.distance))best={face,normal,point,distance};
      // A normal vert air can exceed the curtain's authored height. Extend
      // its plane upward only over the curtain's horizontal footprint; the
      // flight stays attached until it returns to real support below.
      const across=new Vector3(normal.z,0,-normal.x).normalize(),u=position.dot(across),heights=[];
      for(const [a,b] of [[face.a,face.b],[face.b,face.c],[face.c,face.a]]){
        const ua=a.dot(across),ub=b.dot(across),width=ub-ua;
        if(Math.abs(width)<1e-8){if(Math.abs(u-ua)<1e-6)heights.push(a.y,b.y);}
        else{const t=(u-ua)/width;if(t>=-1e-6&&t<=1+1e-6)heights.push(a.y+(b.y-a.y)*t);}
      }
      const planeDistance=position.clone().sub(face.a).dot(normal);
      if(heights.length&&position.y>Math.max(face.maxY,...heights)&&Math.abs(planeDistance)<.6&&(!above||Math.abs(planeDistance)<above.distance))above={face,normal,point:position.clone().addScaledVector(normal,-planeDistance),distance:Math.abs(planeDistance),extended:true};
      for(const next of this.guideNeighbors.get(face)||[])if(!seen.has(next))pending.push(next);
    }
    return best||above;
  }
  rollContact(a,b,from,to,normal){
    if(!a||!b||a===b)return null;
    const shared=sharedContactEdge;
    let edge=shared(a,b);
    if(edge.length<2){for(const f of this.nearby(to.x,to.z,.4))if(this.enabled(f)&&f!==a&&f!==b&&f.supportNormal&&a.supportNormal?.dot(f.supportNormal)>.99999&&shared(a,f).length>=2){const pair=shared(f,b);if(pair.length>=2){edge=pair;break;}}}
    if(edge.length<2)return null;
    const origin=from.clone().addScaledVector(normal,-.06),move=to.clone().sub(from).projectOnPlane(normal);origin.addScaledVector(normal,-origin.clone().sub(a.a).dot(normal));const target=origin.clone().add(move),side=edge[1].clone().sub(edge[0]),offset=edge[0].clone().sub(origin);
    const cross=new Vector3().crossVectors(move,side),den=cross.dot(normal);if(Math.abs(den)<1e-10)return null;
    const t=new Vector3().crossVectors(offset,side).dot(normal)/den,u=new Vector3().crossVectors(offset,move).dot(normal)/den;
    if(t<-.001||t>1.001||u<-.001||u>1.001)return null;
    const cut=origin.clone().addScaledVector(move,Math.max(0,Math.min(1,t))),rotation=new Quaternion().setFromUnitVectors(normal,b.supportNormal),point=target.clone().sub(cut).applyQuaternion(rotation).add(cut);
    if(b.triangle.closestPointToPoint(point,new Vector3()).distanceToSquared(point)>.0004)return null;
    return {point,rotation};
  }
  transitionSupport(position,previousNormal,{wallride=false}={}){
    const origin=position.clone().addScaledVector(previousNormal,.5),ray=new Ray(origin,previousNormal.clone().negate());let best=null;
    for(const f of this.nearby(position.x,position.z,1.5)){
      if(!this.enabled(f)||!movementCollisionFace(f)||!wallride&&(f.surface&256))continue;
      const normal=f.normal.clone();if(normal.dot(previousNormal)<0)normal.negate();if(normal.dot(previousNormal)<.7)continue;
      const point=ray.intersectTriangle(f.a,f.b,f.c,false,new Vector3());if(!point)continue;
      const distance=point.distanceTo(origin);if(distance>1.3||best&&distance>=best.distance)continue;
      const smooth=wallride?normal:this.supportNormalAt(f,point);if(smooth.dot(previousNormal)<0)smooth.negate();best={point,normal,rideNormal:smooth,face:f,distance};
    }
    return best;
  }
  wallrideRay(probe){
    if(!probe)return null;
    const origin=new Vector3(...probe.start),delta=new Vector3(...probe.end).sub(origin),length=delta.length();if(length<1e-9)return null;delta.divideScalar(length);
    const hit=this.castRay(origin,delta,length+1e-8,f=>{
      if(!this.enabled(f)||!movementCollisionFace(f))return false;
      // Never turn an upward underside hit into a grounded skateable surface.
      if(!(f.surface&256)){const up=f.normal.y<0?f.normal.clone().negate():f.normal;return delta.dot(up)<-1e-9;}
      return true;
    });
    if(!hit)return null;const normal=hit.face.normal.clone();if(normal.dot(delta)>0)normal.negate();return {...hit,normal};
  }
  wallrideFrontContact(from,to){return this.wallrideRay(wallrideFrontProbe(from.toArray(),to.toArray()));}
  wallrideSupport(position,up){return this.wallrideRay(wallrideSupportProbe(position.toArray(),up.toArray()));}
  wallRideContact(from,to,velocity,entry={}){
    const horizontal=velocity.clone().setY(0);if(horizontal.length()<1)return null;let nearest=null;
    for(const f of this.nearby(to.x,to.z,.9)){
      if(!this.enabled(f)||!movementCollisionFace(f)||(f.surface&128)||!(f.surface&256)||Math.abs(f.normal.y)>=.8)continue;
      const normal=f.normal.clone();if(from.clone().sub(f.a).dot(normal)<0)normal.negate();
      if(velocity.dot(normal)>=-.01)continue;
      const before=from.clone().sub(f.a).dot(normal),after=to.clone().sub(f.a).dot(normal);if(after>.55||after>before+.001)continue;
      const projected=to.clone().addScaledVector(normal,-after),contact=f.triangle.closestPointToPoint(projected,new Vector3());
      if(contact.distanceTo(projected)>.2||nearest&&Math.abs(after)>=nearest.distance)continue;
      if(!retailWallrideEntry({...entry,normal:[normal.x*4096,-normal.y*4096,normal.z*4096].map(Math.round),velocity:[velocity.x,-velocity.y,velocity.z].map(v=>Math.round(v*4096*80/30))}))continue;
      nearest={point:contact,normal,face:f,distance:Math.abs(after)};
    }
    return nearest;
  }
  walls(position,radius=.43,riding=false,supportNormal=null) {
    let hit=false;
    for(const f of this.nearby(position.x,position.z,1.2)) {
      const riser=Math.abs(f.normal.y)<.13;
      if(!this.enabled(f)||!movementCollisionFace(f)||Math.abs(f.normal.y)>.38||f.maxY<position.y+(riser?-.05:.3)||f.minY>position.y+2.5)continue;
      // Steep but skateable transition triangles are support, not vertical barriers.
      if(riding&&Math.abs(f.normal.y)>=.13&&!(f.surface&256))continue;
      if(riding&&supportNormal&&Math.abs(f.normal.dot(supportNormal))>.7&&!(f.surface&256))continue;
      for(const height of riser?[.08,.65,1.8]:[.65,1.8]){
        const center=new Vector3(position.x,position.y+height,position.z);
        f.triangle.closestPointToPoint(center,closest);
        if(height===.08&&closest.y<position.y+.04)continue;
        const delta=center.sub(closest),distance=delta.length();delta.y=0;const horizontal=delta.length();
        if(distance<radius&&horizontal>.0001){position.addScaledVector(delta,(radius-distance)/horizontal);hit=true;}
      }
    }
    return hit;
  }
}

export class SkaterPhysics {
  constructor(world,rails=[]) {
    this.world=world;this.rails=rails;this.position=new Vector3();this.velocity=new Vector3();this.normal=UP.clone();
    this.surfaceWetness=0;this.special=new SpecialMeter();this.characterStats=new CharacterStats();this.jumpUprightY=0;this.jumpGroundY=0;this.railCatch=new RailCatchClock();
    this.resetBailPhysics();
    this.airSteering=new AirSteering();this.leanPose=new GroundLeanPose();this.steering=new GroundSteering();this.ticTac=new TicTacPump();this.kick=new KickController();this.lastGroundPosition=new Vector3();this.wallrideEntry=new WallrideEntryClock();this.lip=null;this.wallride=null;this.wallrideCooldown=0;this.grindReleaseTime=1e6;
    this.stanceOrigin=null;this.stanceTurns=1;this.stanceLeft=false;this.fakieCooldown=0;this.stanceMirrored=false;this.stancePending=false;this.airFrame=new NativeAirFrame();this.wallrideSteering=new WallrideSteering();this.vertSlip=new Vector3();this.inputSpinDelta=0;this.guideEligible=false;this.airSnapTotal=0;this.rampAirTuned=false;this.grindExitSafe=false;
    this.heading=Math.PI;this.grounded=false;this.speed=0;this.airtime=0;this.grind=null;this.jumpLock=0;this.ollieIntentTime=0;this.jumpBuffer=0;this.pendingJumpStrength=1;this.lastJump=false;this.events=[];
    this.lastSkid=false;this.landingAim=null;this.skid=null;this.lastLandingQuality={perfect:false,sloppy:false,bail:false};
  }
  respawn(position,heading=Math.PI) {
    this.railCatch.reset();this.ticTac.reset();
    this.steering.reset();this.leanPose.reset();this.airSteering.reset();
    this.resetBailPhysics();
    this.lastSkid=false;this.landingAim=null;this.skid=null;this.lastLandingQuality={perfect:false,sloppy:false,bail:false};
    this.wallrideEntry.reset();this.lip=null;this.wallride=null;this.wallrideCooldown=0;this.grindReleaseTime=1e6;
    this.wallrideSteering.reset();
    this.lastFakie=false;
    this.takeoffGrace=0;
    this.vertGuide=null;this.airSnapTotal=0;this.rampAirTuned=false;this.grindExitSafe=false;this.straightPushTime=0;this.airTransfer=false;
    this.events.length=0;this.groundFace=null;this.pendingJumpStrength=1;
    this.airFrame=new NativeAirFrame();this.vertSlip.set(0,0,0);this.position.copy(position);this.heading=heading;this.velocity.set(0,0,0);this.speed=0;this.grounded=false;this.grind=null;this.normal.copy(UP);this.airtime=0;this.jumpLock=.15;this.ollieIntentTime=0;this.jumpBuffer=0;this.lastJump=false;
    const floor=this.world.ground(position.x,position.z,position.y+.8,position.y-5);
    if(floor){this.position.y=floor.y+.06;this.grounded=true;this.normal.copy(floor.normal);this.groundFace=floor.face;}
    this.rampAirTuned=false;this.grindExitSafe=false;this.special.reset();this.jumpUprightY=this.jumpGroundY=this.position.y;this.guideEligible=!!(this.groundFace?.surface&32);
    this.kick.reset(this.characterStats.get().speed);this.lastGroundPosition.copy(this.position);
    this.stanceOrigin=null;this.stanceTurns=1;this.stanceLeft=false;this.fakieCooldown=0;this.stanceMirrored=this.characterStats.profile.naturalMirrored;this.stancePending=false;this.inputSpinDelta=0;
  }
  setCharacter(id){if(this.characterStats.character!==id){this.characterStats=new CharacterStats(id);this.kick.reset(this.characterStats.get().speed);}}
  setStatAbilities(abilities){
    const values=normalizeStatAbilities(this.characterStats.character,abilities);
    if(values.every((v,i)=>v===this.characterStats.abilities[i]))return;
    this.characterStats=new CharacterStats(this.characterStats.character,{abilities:values});this.kick.reset(this.stats.speed);
  }
  get stats(){return this.characterStats.get(this.special.active,this.stanceMirrored);}
  get jumpChargeSeconds(){return jumpChargeFrames(this.special.active,this.stats)/30;}
  updateJumpHeightReferences(){
    if(this.stancePending&&(!this.grounded||this.grind))this.finishStanceSwitch();
    // Retail800207a8..207ec. Up is Y-down there, so its <-3800 test flips.
    if((this.vertGuide?.normal.y??this.normal.y)>3800/4096)this.jumpUprightY=this.position.y;
    if(this.grounded)this.jumpGroundY=this.position.y;
  }
  limitRampAir(gravity){
    // Scale once per launch, then only enforce the ceiling if a guide rotates
    // more approach energy upward. Curved guide seams cannot keep damping it.
    this.velocity.y=this.rampAirTuned?Math.min(this.velocity.y,Math.sqrt(2*gravity*MAX_RAMP_AIR_RISE*(this.special.active?1.2:1))):rampAirLaunchVelocity(this.velocity.y,gravity,this.special.active);this.rampAirTuned=true;
  }
  jump(strength=1){
    if(this.wallride&&this.jumpLock<=0){this.endWallRide();this.velocity.addScaledVector(this.wallrideExitNormal,8);this.velocity.y=Math.max(this.velocity.y,retailJumpVelocity(jumpChargeFrames(this.special.active,this.stats)*strength,1,{special:this.special.active,stats:this.stats}));this.jumpLock=.24;this.ollieIntentTime=.24;this.airTransfer=false;this.events.push('ollie','wallie');return;}
    if((this.grounded||this.grind||this.takeoffGrace>0)&&this.jumpLock<=0){
      if(this.grind)this.railCatch.leave(this.grind.rail,5);
      this.takeoffGrace=0;this.airTransfer=false;this.straightPushTime=0;
      this.finishStanceSwitch();
      const horizontal=Math.hypot(this.velocity.x,this.velocity.z);
      if(this.grounded&&!this.grind&&this.normal.y>=.5&&horizontal>1){
        const limit=Math.sqrt(Math.max(0,MAX_SKATE_SPEED**2-this.velocity.y**2)),gain=Math.min(limit-horizontal,OLLIE_SPEED_GAIN*(.5+.5*Math.max(0,Math.min(1,strength))));
        if(gain>0){const scale=(horizontal+gain)/horizontal;this.velocity.x*=scale;this.velocity.z*=scale;this.speed=Math.sign(this.speed||1)*Math.min(MAX_SKATE_SPEED,Math.abs(this.speed)+gain);}
      }
      this.velocity.y+=retailJumpVelocity(jumpChargeFrames(this.special.active,this.stats)*Math.max(0,Math.min(1,strength)),this.vertGuide?.normal.y??this.normal.y,{special:this.special.active,stats:this.stats,speed:this.velocity.length(),rampHeight:this.jumpGroundY-this.jumpUprightY});if(this.vertGuide)this.limitRampAir(this.stats.vertGravity);this.grounded=false;this.grind=null;this.jumpLock=.24;this.ollieIntentTime=.24;this.airtime=0;this.events.push('ollie');
    }
  }
  toggleFakie({manual=false,left=false}={}){
    if(this.grounded&&left===this.stanceLeft&&this.stancePending&&this.stanceTurns===1&&STANCE_SWITCH_SECONDS-this.fakieCooldown<=STANCE_DOUBLE_TAP_SECONDS){this.stanceTurns=2;this.stanceOrigin={heading:this.heading,mirrored:this.stanceMirrored};this.fakieCooldown=ROLLING_SPIN_SECONDS;this.events.push('fakie-chain');return;}
    if(this.grounded&&!retailStanceSwitch({manual,clip:this.fakieCooldown>0?130:0}))return;
    if(this.grounded){this.stanceTurns=1;this.stanceLeft=left;this.fakieCooldown=STANCE_SWITCH_SECONDS;this.stancePending=true;this.kick.interrupt();}
    else{this.heading+=Math.PI;this.airFrame.rotateYaw(Math.PI);this.speed=-this.speed;if(this.grind)this.grind.facing=-(this.grind.facing??1);}
    this.events.push('fakie');
  }
  finishStanceSwitch(){
    const elapsed=this.stanceTurns*STANCE_SWITCH_SECONDS-this.fakieCooldown,complete=Math.floor((elapsed+1e-9)/STANCE_SWITCH_SECONDS),turns=complete+(stanceTransitionCommits(elapsed-complete*STANCE_SWITCH_SECONDS)?1:0);
    if(this.stancePending&&this.stanceTurns===2&&this.stanceOrigin){this.stanceMirrored=this.stanceOrigin.mirrored;}else if(this.stancePending&&turns%2)this.stanceMirrored=!this.stanceMirrored;
    this.stancePending=false;this.fakieCooldown=0;
  }
  removeRailNodes(nodeIds){
    const removed=new Set(nodeIds);this.rails=this.rails.filter(r=>!r.id?.split(':').some(id=>removed.has(Number(id))));
    if(this.grind&&!this.rails.includes(this.grind.rail)){
      this.railCatch.leave(this.grind.rail);
      this.grind=null;this.grounded=false;this.airtime=0;this.jumpLock=.2;
    }
  }
  resetBailPhysics(){this.nativeBail=false;this.bailFrozen=false;this.bailFriction=0;this.bailGravity=100;this.bailClock=0;}
  beginBail(){
    this.ticTac.reset();
    this.skid=null;this.landingAim=null;this.lastSkid=false;
    this.railCatch.reset();
    this.airFrame=new NativeAirFrame();this.vertSlip.set(0,0,0);
    this.ollieIntentTime=0;this.straightPushTime=0;this.airTransfer=false;
    this.steering.reset();this.leanPose.reset();this.airSteering.reset();
    this.resetBailPhysics();
    if(this.wallride)this.endWallRide(false,false);
    this.lip=null;
    this.special.reset();
    this.kick.reset();
    this.finishStanceSwitch();
    this.grind=null;this.vertGuide=null;this.speed=0;this.jumpBuffer=0;this.takeoffGrace=0;
    if(this.grounded)this.velocity.projectOnPlane(this.normal);
  }
  stepBail(dt){
    const old=this.position.clone();this.events.length=0;
    if(this.nativeBail&&this.bailFrozen)return;
    if(this.grounded){
      this.velocity.projectOnPlane(this.normal);if(!this.nativeBail)this.velocity.multiplyScalar(Math.exp(-4*dt));
      this.position.addScaledVector(this.velocity,dt);
      const floor=this.world.ground(this.position.x,this.position.z,old.y+.6,old.y-1.5);
      if(floor){this.position.y=floor.y+.06;this.normal.copy(floor.normal);this.groundFace=floor.face;}
      else this.grounded=false;
    }else{
      this.airtime+=dt;if(this.nativeBail)advanceFreeAir(this.position,this.velocity,dt,retailAirGravity(this.bailGravity)/4096*30*30/80);else{this.velocity.y-=AIR_GRAVITY*dt;this.position.addScaledVector(this.velocity,dt);}
      const floor=this.world.landing(old,this.position);
      if(floor){this.position.copy(floor.point).addScaledVector(UP,.06);this.normal.copy(floor.normal);this.groundFace=floor.face;this.grounded=true;this.velocity.projectOnPlane(this.normal);}
    }
    this.world.walls(this.position);this.speed=0;
    if(this.nativeBail){this.bailClock+=dt;while(this.bailClock+1e-10>=1/30){this.bailClock=Math.max(0,this.bailClock-1/30);const unit=4096*80/30,raw=[Math.round(this.velocity.x*unit),Math.round(-this.velocity.y*unit),Math.round(this.velocity.z*unit)],v=retailBailVelocity(raw,{friction:this.bailFriction});this.velocity.set(v[0]/unit,-v[1]/unit,v[2]/unit);}}
  }
  alignGroundNormal(normal,carving=false){
    if(this.vertSlip.lengthSq()>1e-12)this.vertSlip.applyQuaternion(new Quaternion().setFromUnitVectors(this.normal,normal));
    if(!carving||this.normal.y>.95&&normal.y>.95){this.normal.copy(normal);return;}
    this.velocity.applyQuaternion(new Quaternion().setFromUnitVectors(this.normal,normal));this.normal.copy(normal);
    if(Math.abs(this.speed)>1e-6&&Math.hypot(this.velocity.x,this.velocity.z)>1e-6){const heading=Math.atan2(this.velocity.x*Math.sign(this.speed),this.velocity.z*Math.sign(this.speed));this.heading+=Math.atan2(Math.sin(heading-this.heading),Math.cos(heading-this.heading));}
  }
  step(dt,input={}) {
    const guideBefore=this.vertGuide,groundBefore=this.grounded&&!this.grind&&!this.lip&&!this.wallride,attached=()=>this.grounded||this.grind||this.lip||this.wallride||this.vertGuide;
    const seed=()=>this.airFrame.seed(this.wallride?this.wallrideSteering.orientation(this.normal):skaterOrientation(this.vertGuide?.normal??this.normal,this.heading,this.vertGuide?.heading??this.lip?.entry.guideHeading??null,!!input.absolute,!!this.grounded&&!this.grind&&!this.lip&&!this.wallride));
    if(attached()||this.airFrame.mode!=='air')seed();
    this.stepPhysics(dt,input);
    if(!this.grounded||this.grind||this.lip||this.wallride||this.vertGuide)this.vertSlip.set(0,0,0);
    if(attached())seed();else if(!this.nativeBail){if(this.airFrame.mode!=='air'){this.airFrame.seed(skaterOrientation(guideBefore?.normal??this.normal,this.heading,guideBefore?.heading??null,!!input.absolute,!!groundBefore));if(guideBefore)this.position.addScaledVector(this.airFrame.up,.06-.04);}this.airFrame.begin();this.normal.copy(this.airFrame.up);}
  }
  stepSkid(dt,input){
    const aim=input.skid||this.landingAim!==null?null:skidAim(input,this.skid.travelHeading);
    if(aim!==null){
      const speed=this.velocity.length();this.heading=aim;const front=new Vector3(Math.sin(aim),0,Math.cos(aim));if(input.absolute)front.applyQuaternion(new Quaternion().setFromUnitVectors(UP,this.normal));else front.projectOnPlane(this.normal);
      front.normalize();const sign=this.velocity.dot(front)<0?-1:1;this.velocity.projectOnPlane(this.normal);this.speed=speed*sign;this.skid=null;this.steering.reset();this.events.push('skid-end');return false;
    }
    this.kick.interrupt();this.steering.reset();this.leanPose.reset();const old=this.position.clone(),before=this.velocity.clone();
    this.velocity.projectOnPlane(this.normal).addScaledVector(new Vector3(0,-GROUND_GRAVITY,0).projectOnPlane(this.normal),dt);const speed=this.velocity.length(),after=Math.max(0,speed-SKID_DECELERATION*(1-.65*this.surfaceWetness)*dt);if(speed)this.velocity.multiplyScalar(after/speed);
    this.position.addScaledVector(before,dt*.5).addScaledVector(this.velocity,dt*.5);this.world.walls(this.position,.43,true,this.normal.y<.75?this.normal:null);
    const floor=this.world.ground(this.position.x,this.position.z,old.y+.8,old.y-1.5),support=this.normal.y<.5?this.world.transitionSupport(this.position,this.normal):null;
    if(support){this.position.copy(support.point).addScaledVector(support.normal,.06);this.normal.copy(support.normal);this.groundFace=support.face;this.velocity.projectOnPlane(this.normal);this.speed=this.velocity.length();if(this.speed>.01)this.skid.travelHeading=Math.atan2(this.velocity.x,this.velocity.z);return true;}
    if(!floor){this.grounded=false;this.skid=null;this.airtime=0;return true;}
    this.position.y=floor.y+.06;this.normal.copy(floor.normal);this.groundFace=floor.face;this.velocity.projectOnPlane(this.normal);this.speed=this.velocity.length();if(this.speed>.01)this.skid.travelHeading=Math.atan2(this.velocity.x,this.velocity.z);this.airtime=0;return true;
  }
  stepPhysics(dt,input={}) {
    const ticTacEligible=this.grounded&&!this.grind&&!this.lip&&!this.wallride&&!this.skid&&!this.nativeBail&&!this.stancePending&&!input.brake&&!input.crouch&&!input.manual&&!input.jump&&this.normal.y>=.5;
    if(!ticTacEligible)this.ticTac.reset();
    this.railCatch.step(dt);
    this.inputSpinDelta=0;this.ollieIntentTime=Math.max(0,(this.ollieIntentTime||0)-dt);
    if(this.grounded&&!this.grind)this.lastGroundPosition.copy(this.position);
    if(this.grounded){this.guideEligible=!!(this.groundFace?.surface&32);this.airSnapTotal=0;this.rampAirTuned=false;this.grindExitSafe=false;}
    this.special.step(dt);
    this.wallrideEntry.step(dt,input.grind);this.wallrideCooldown=Math.max(0,this.wallrideCooldown-dt);this.grindReleaseTime=input.grind?0:Math.min(1e6,this.grindReleaseTime+dt);
    // Retail state8 holds position while its lip script owns entry/release.
    if(this.lip){this.steering.reset();this.leanPose.reset();this.airSteering.reset();this.kick.interrupt();return;}
    if(this.landingAim!==null&&(!Number.isFinite(input.aimHeading)||Math.abs(Math.atan2(Math.sin(input.aimHeading-this.landingAim),Math.cos(input.aimHeading-this.landingAim)))>.2))this.landingAim=null;
    if(input.skid&&!this.lastSkid&&this.grounded&&!this.grind&&!this.wallride&&this.velocity.length()>.5){this.landingAim=null;this.stancePending=false;this.fakieCooldown=0;this.skid={side:Math.sign(input.balance||input.turn||1),travelHeading:Math.atan2(this.velocity.x,this.velocity.z)};this.events.push('skid-start');}this.lastSkid=!!input.skid;
    if(this.skid){if(this.grounded&&!this.grind&&!this.wallride){if(this.stepSkid(dt,input))return;}else this.skid=null;}
    const rollingSpin=this.stancePending&&this.stanceTurns===2;
    let flippedToVelocity=false;
    // On steep720 rollbacks, automatic fakie rebasing followed by the held
    // uphill aim would turn gravity-driven downhill velocity back uphill.
    if(this.grounded&&!rollingSpin&&!(input.absolute&&(this.normal.y<.75||this.landingAim!==null))){
      const direction=groundForward(this.normal,this.heading,this.velocity,this.speed);
      const velocity=this.velocity.lengthSq()>.001?this.velocity:direction.clone().multiplyScalar(this.speed),unit=4096*80/30;
      const flip=retailFlipToVelocity({front:[-direction.x*4096,direction.y*4096,-direction.z*4096],velocity:[velocity.x*unit,-velocity.y*unit,velocity.z*unit],mirrored:this.stanceMirrored,clip:input.animationClip??0,flipAfter:input.flipAfter,rotateAfter:input.rotateAfter});
      if(flip.flipped){
        flippedToVelocity=true;
        this.heading+=Math.PI;
        // Source matrices have no accumulated turns. Keep the equivalent720
        // heading beside the current pointer, including a same-tick ollie.
        if(input.absolute&&Number.isFinite(input.aimHeading))this.heading+=Math.round((input.aimHeading-this.heading)/(Math.PI*2))*Math.PI*2;
        this.speed=Math.abs(this.speed);this.stanceMirrored=flip.mirrored;
      }
    }
    this.fakieCooldown=Math.max(0,this.fakieCooldown-dt);
    if(this.stancePending&&!this.fakieCooldown)this.finishStanceSwitch();
    if(input.fakie&&!this.lastFakie&&!this.wallride)this.toggleFakie({manual:!!input.manual&&Math.abs(this.speed)>2,left:!!input.fakieLeft});this.lastFakie=!!input.fakie;
    if(rollingSpin||this.stancePending&&this.stanceTurns===2)input={...input,push:false,turn:0,aimHeading:undefined,steerLeft:false,steerRight:false,steerAxis:0,steerVertical:0};
    this.takeoffGrace=(this.grounded||this.grind)? .12:Math.max(0,(this.takeoffGrace||0)-dt);
    if(this.grounded||this.grind){
      this.straightPushTime=(input.absolute?(input.transfer||(input.roll&&Number.isFinite(input.aimHeading))):(input.transfer??input.push))?(this.straightPushTime||0)+dt:0;
      this.airTransfer=this.straightPushTime>=5/60;
      if(input.crouch||input.jump||this.jumpBuffer>0||this.ollieIntentTime>0){this.straightPushTime=0;this.airTransfer=false;}
    }
    this.jumpLock=Math.max(0,this.jumpLock-dt);
    if(input.jump&&!this.lastJump){this.jumpBuffer=.18;this.pendingJumpStrength=Number.isFinite(input.jumpStrength)?input.jumpStrength:1;}this.lastJump=!!input.jump;
    if(this.jumpBuffer>0){if((this.grounded||this.grind||this.wallride||this.takeoffGrace>0)&&this.jumpLock<=0){this.jump(this.pendingJumpStrength);this.jumpBuffer=0;}else this.jumpBuffer-=dt;}
    const turn=input.turn||0;
    const initialAirLean=this.steering.lean;
    if(this.grounded||this.grind||this.wallride||input.absolute||!input.nativeAir)this.airSteering.reset();
    if(!this.grounded||this.grind||this.wallride||input.absolute){this.steering.reset();this.leanPose.reset();}
    if(this.grind){this.stepGrind(dt,input);this.updateJumpHeightReferences();return;}
    if(this.wallride){this.stepWallRide(dt,input);this.updateJumpHeightReferences();return;}
    const old=this.position.clone(),oldBody=skaterCollisionPosition(this);
    if(this.grounded){
      const previousVelocity=this.velocity.lengthSq()>.001?this.velocity.clone():new Vector3(Math.sin(this.heading),0,Math.cos(this.heading)).multiplyScalar(this.speed);
      const turnStart=this.heading;
      const steer=input.absolute?0:this.steering.step(dt,groundSteeringInput(input))*(1-.4*this.surfaceWetness);
      // In720 the stick points travel. A fakie board keeps its reverse pose,
      // so its facing target is opposite that travel bearing.
      if(input.absolute&&Number.isFinite(input.aimHeading)){const target=input.aimHeading+(this.speed<0?Math.PI:0),delta=Math.atan2(Math.sin(target-this.heading),Math.cos(target-this.heading));this.heading+=Math.max(-24*dt*(1-.4*this.surfaceWetness),Math.min(24*dt*(1-.4*this.surfaceWetness),delta));}else this.heading-=steer;
      const ticTacGain=this.ticTac.step(dt,Math.atan2(Math.sin(this.heading-turnStart),Math.cos(this.heading-turnStart)),ticTacEligible);
      const dir=new Vector3(Math.sin(this.heading),0,Math.cos(this.heading));
      // 720 points in the surface frame; lifting X/Z by dividing by normal.Y
      // magnifies tiny inward inputs into an uphill snap close to vert.
      if(input.absolute)dir.applyQuaternion(new Quaternion().setFromUnitVectors(UP,this.normal));
      if(!input.absolute){const uphill=-(this.normal.x*dir.x+this.normal.z*dir.z);
        if(this.normal.y>.001)dir.y=uphill/this.normal.y;
        else dir.set(0,Math.sign(uphill)||1,0);
      }
      dir.normalize();
      // Keep the supported travel frame even when the turn rate reaches zero.
      // A stale world yaw after a bank/fakie transition can reverse coasting.
      if(!input.absolute&&(Math.abs(steer)>1e-10||flippedToVelocity||this.normal.y<.13)){dir.copy(groundForward(this.normal,this.heading+steer,previousVelocity,this.speed)).applyAxisAngle(this.normal,-steer).normalize();if(Math.hypot(dir.x,dir.z)>1e-6)this.heading+=Math.atan2(Math.sin(Math.atan2(dir.x,dir.z)-this.heading),Math.cos(Math.atan2(dir.x,dir.z)-this.heading));}
      this.vertSlip.projectOnPlane(this.normal);
      const slipAlong=this.vertSlip.dot(dir);this.speed+=slipAlong;this.vertSlip.addScaledVector(dir,-slipAlong);
      const rawSpeed=Math.abs(this.speed)*4096*80/30;
      // Below FlipToVelocity's speed gate, a native kick brakes the slow
      // reverse roll and accelerates forward. Only transition locks suppress it.
      const kick=this.kick.step(dt,{state:0,eligible:this.normal.y>=.5,push:!!input.push,crouched:!!input.crouch,manual:!!input.manual,braking:!!input.brake||this.fakieCooldown>0,backwards:this.speed<0&&(!!input.flipAfter||!!input.rotateAfter||input.animationClip===34),special:this.special.active,speedStat:this.stats.speed,speed:rawSpeed,fallDot:Math.floor(-6500*dir.y*this.speed*80/30),front:[-dir.x*4096,dir.y*4096,-dir.z*4096]});
      if(!input.absolute){
        const steeringInput=groundSteeringInput(input),unit=4096*80/30;
        // Source yaw is negated in this world frame. Reverse travel also reverses the turn centre.
        const cues=this.leanPose.step(dt,{lean:this.speed<0?this.steering.lean:-this.steering.lean,mirrored:this.stanceMirrored,crouched:!!input.crouch,brake:steeringInput.brake,vertical:steeringInput.vertical,clearSqueak:!steeringInput.left&&!steeringInput.right,clip:this.kick.playback?this.kick.clip:input.animationClip??this.kick.clip,frame:input.animationFrame??0,vx:Math.round(this.velocity.x*unit),vz:Math.round(this.velocity.z*unit),disabled:!!input.manual||this.fakieCooldown>0});
        for(const cue of cues)this.events.push('truck-squeak');
      }
      if(input.brake)this.speed=Math.sign(this.speed)*Math.max(0,Math.abs(this.speed)-26*dt);
      else this.speed+=kick.acceleration*dt;
      this.speed+=Math.sign(this.speed||1)*ticTacGain;
      for(let i=0;i<kick.footsteps;i++)this.events.push('push');
      const steep=Math.min(1,Math.max(0,(.6-this.normal.y)/.3)),contour=Math.max(0,1-Math.abs(dir.y)/.2),fast=Math.min(1,Math.max(0,(Math.abs(this.speed)-6)/4));
      this.speed*=Math.exp(-.10*(1-Math.min(1,Math.max(0,(.75-this.normal.y)/.25))*contour*fast)*dt);this.speed=Math.max(-MAX_SKATE_SPEED,Math.min(MAX_SKATE_SPEED,this.speed));
      // Requested arcade pump: smooth extra downhill work, without a launch
      // impulse, a kick input, or extra uphill acceleration.
      const downhill=this.speed*dir.y<0&&!input.brake?Math.min(1,Math.max(0,(Math.abs(dir.y)-.08)/.22)):0;
      const gravity=GROUND_GRAVITY*(1+DOWNHILL_PUMP_GAIN*downhill);
      this.speed=Math.max(-MAX_SKATE_SPEED,Math.min(MAX_SKATE_SPEED,this.speed-gravity*dir.y*dt));
      this.velocity.copy(dir).multiplyScalar(this.speed);
      // Ground gravity also has a component across the board. The native
      // owner removes last tick's side velocity before adding full projected
      // gravity again; preserving only its forward dot made sideways vert stick.
      const sideGravity=new Vector3(0,-GROUND_GRAVITY,0).projectOnPlane(this.normal);
      sideGravity.addScaledVector(dir,-sideGravity.dot(dir));
      // Low-speed sideways vert cannot keep discarding its downhill velocity.
      // Carry that slip until the board turns down the fall line or regains grip.
      const unsupported=steep*Math.max(Math.min(1,Math.max(0,(6-Math.abs(this.speed))/4)),this.surfaceWetness*.4);
      // Damp carried slip before adding this tick's full gravity projection.
      this.vertSlip.multiplyScalar(Math.exp(-(4*(1-steep)+8*fast*contour)*dt)).addScaledVector(sideGravity,dt*unsupported);
      this.velocity.add(this.vertSlip).addScaledVector(sideGravity,dt*(1-unsupported));
      this.position.addScaledVector(this.velocity,dt);
      const allowance=Math.max(.9,Math.abs(this.velocity.y*dt)+.45);
      const sourceNormal=this.groundFace?.normal?.clone()||this.normal.clone();if(sourceNormal.dot(this.normal)<0)sourceNormal.negate();
      const rollIntent=!!(input.roll??input.push)&&!input.crouch&&!input.jump&&this.jumpBuffer<=0&&this.ollieIntentTime<=0;
      const curvedInterior=this.groundFace?.curveParent!==undefined&&(this.groundFace.surface&32)&&sourceNormal.y<.85;
      const rollPath=rollIntent||curvedInterior?rollContactPath(this.world,this.groundFace,old,this.position,this.normal,{coping:rollIntent}):null;
      if(rollPath){
        this.position.copy(rollPath.point).addScaledVector(rollPath.normal,.06);this.velocity.applyQuaternion(rollPath.rotation);this.vertSlip.applyQuaternion(rollPath.rotation);this.normal.copy(rollPath.normal);this.groundFace=rollPath.face;if(input.absolute)alignHeading(this,dir.clone().applyQuaternion(rollPath.rotation),true);
      }else{
        const support=sourceNormal.y<.75?this.world.transitionSupport(this.position,sourceNormal):null;
        const reach=rollIntent?Math.max(allowance+1,this.velocity.length()*dt*8+.2):allowance+1;
        let floor=this.world.ground(this.position.x,this.position.z,old.y+allowance,old.y-reach),rollFloor=floor;
        if(rollIntent&&this.groundFace){const foot=this.position.clone().addScaledVector(this.normal,-.06);if(!this.groundFace.triangle.containsPoint(foot))rollFloor=this.world.ground(foot.x,foot.z,old.y+allowance,old.y-reach)||floor;}
        const entering=rollFloor&&rollFloor.normal.y>=.13&&rollFloor.normal.y<sourceNormal.y&&rollFloor.y<=old.y+.001;
        const exiting=rollFloor&&rollFloor.normal.y>sourceNormal.y+.12&&rideOutApproach(this.velocity,sourceNormal);
        const rollContact=rollIntent&&(entering||exiting)?this.world.rollContact(this.groundFace,rollFloor.face,old,this.position,this.normal):null;
        if(!floor){
          const body=old.clone().addScaledVector(this.normal,30/80-.06),move=this.position.clone().sub(old),length=move.length();
          const swept=length>1e-8?this.world.castRay(body,move.divideScalar(length),length,f=>this.world.enabled(f)&&movementCollisionFace(f)&&!(f.surface&256)&&Math.abs(f.normal.y)>=.13&&Math.abs(f.normal.dot(sourceNormal))<.9999):null;
          if(swept&&swept.point.y>=old.y-.1){const n=swept.face.normal.clone();if(n.y<0)n.negate();if(n.y<sourceNormal.y&&this.velocity.dot(n)<0){floor={...swept,normal:n,y:swept.point.y,seated:true};this.position.copy(swept.point).addScaledVector(n,.06);}}
        }
        if(rollContact)floor=rollFloor;
        if(support&&support.normal.y<.5&&!rollContact){
          this.position.copy(support.point).addScaledVector(support.normal,.06);this.alignGroundNormal(support.normal,Math.abs(steer)>1e-10);this.groundFace=support.face;
        }else if(floor&&(floor.y>this.position.y-1.35||rollContact)){
          const dn=floor.normal;
          // Carry momentum off abrupt lips instead of gluing the board to a falling surface.
          const leavingLip=copingRelease(dir,this.velocity,sourceNormal,dn)||(this.velocity.y>4&&this.velocity.dot(dn)>2&&dn.y>sourceNormal.y+.12);
          const rollOver=rollIntent&&sourceNormal.y>.5&&dn.y>.5||!!rollContact;
          if(!rollOver&&(leavingLip||this.velocity.y>4&&floor.y<this.position.y-.22)){this.grounded=false;this.airtime=0;}
          else {
            if(rollContact){
              // Carry tangent momentum around a connected edge; a vertical-only
              // seat leaves wheels inside a steep face and jolts the next probe.
              this.velocity.applyQuaternion(rollContact.rotation);this.vertSlip.applyQuaternion(rollContact.rotation);
              this.position.copy(rollContact.point).addScaledVector(dn,.06);
              this.normal.copy(dn);
              if(input.absolute)alignHeading(this,dir.clone().applyQuaternion(rollContact.rotation),true);else if(Math.hypot(this.velocity.x,this.velocity.z)>1e-6){const heading=Math.atan2(this.velocity.x*Math.sign(this.speed),this.velocity.z*Math.sign(this.speed));this.heading+=Math.atan2(Math.sin(heading-this.heading),Math.cos(heading-this.heading));}
            }else{if(!floor.seated)this.position.y=floor.y+.06;this.alignGroundNormal(dn,Math.abs(steer)>1e-10);}
            this.groundFace=floor.face;
          }
        }else {this.grounded=false;this.airtime=0;}
      }
    }else{
      this.kick.interrupt();
      const spinRate=Number.isFinite(input.spinRate)?Math.max(-24,Math.min(24,input.spinRate)):turn*5.2,headingBefore=this.heading;
      this.airtime+=dt;
      if(input.absolute&&Number.isFinite(input.aimHeading))this.heading+=Math.max(-24*dt,Math.min(24*dt,input.aimHeading-this.heading));else if(input.nativeAir)this.heading-=this.airSteering.step(dt,groundSteeringInput(input),{stat:this.stats.values[4],spins:input.spinRun??0},initialAirLean);else this.heading-=spinRate*dt;
      this.inputSpinDelta=this.heading-headingBefore;
      if(this.vertGuide){this.velocity.y-=this.stats.vertGravity*dt;this.position.addScaledVector(this.velocity,dt);}else advanceFreeAir(this.position,this.velocity,dt,AIR_GRAVITY);
      if(!this.vertGuide){this.position.add(this.airFrame.advance(dt,input,this.inputSpinDelta));this.normal.copy(this.airFrame.up);}
      if(this.velocity.y>0){
        const ceiling=this.world.ground(this.position.x,this.position.z,this.position.y+2.5,old.y+2.5);
        if(ceiling){this.position.y=ceiling.y-2.5;this.velocity.y=0;}
      }
      const floor=this.world.landing(old,this.position);
      if(floor){
        const guidedLanding=!!this.vertGuide;
        const landingFront=this.vertGuide?new Vector3(0,0,-1).applyQuaternion(skaterOrientation(this.vertGuide.normal,this.heading,this.vertGuide.heading)):new Vector3(0,0,-1).applyQuaternion(this.airFrame.quaternion);
        if(Math.hypot(landingFront.x,landingFront.z)>1e-6){const heading=Math.atan2(landingFront.x,landingFront.z);this.heading+=Math.atan2(Math.sin(heading-this.heading),Math.cos(heading-this.heading));}
        this.vertGuide=null;
        if(this.grindExitSafe){landingFront.copy(this.velocity).projectOnPlane(floor.normal).normalize();if(landingFront.lengthSq()>1e-8)this.heading=Math.atan2(landingFront.x,landingFront.z);}
        this.lastLandingQuality=landingQuality(this.velocity,landingFront,floor.normal);
        this.landingAim=input.absolute&&Number.isFinite(input.aimHeading)?input.aimHeading:null;
        if(this.grindExitSafe){this.lastLandingQuality.bail=false;this.lastLandingQuality.sloppy=false;}
        this.position.copy(floor.point).addScaledVector(UP,.06);this.normal.copy(floor.normal);this.grounded=true;this.groundFace=floor.face;
        const tangentVelocity=this.velocity.clone().projectOnPlane(this.normal);
        this.speed=Math.min(MAX_SKATE_SPEED,tangentVelocity.length());
        if(this.lastLandingQuality.bail||!this.grindExitSafe&&Math.abs(this.lastLandingQuality.signedAlignment)<.4&&tangentVelocity.length()>.5){
          const right=new Vector3().crossVectors(floor.normal,landingFront).normalize();this.skid={side:Math.sign(tangentVelocity.dot(right))||1,travelHeading:Math.atan2(tangentVelocity.x,tangentVelocity.z)};this.lastLandingQuality={...this.lastLandingQuality,bail:false,sloppy:true,skid:true};this.events.push('skid-start','sketchy');
        }
        else if(this.lastLandingQuality.sloppy)this.events.push('sketchy');
        else this.events.push('land');
        if(this.lastLandingQuality.signedAlignment<0)this.speed=-this.speed;
        // A clean wheel landing follows the incoming horizontal line over
        // the ramp. Do not turn vertical impact energy into a sideways kick
        // on a cross-slope. Guided vert returns and actual slides retain the
        // full plane projection, including their downhill return momentum.
        const rollingVelocity=tangentVelocity.clone(),horizontal=Math.hypot(this.velocity.x,this.velocity.z);
        if(!guidedLanding&&!this.skid&&this.normal.y>=.13&&horizontal>.5){
          rollingVelocity.set(this.velocity.x,-(this.normal.x*this.velocity.x+this.normal.z*this.velocity.z)/this.normal.y,this.velocity.z).setLength(tangentVelocity.length());
        }
        this.velocity.copy(rollingVelocity);if(this.velocity.length()>MAX_SKATE_SPEED)this.velocity.setLength(MAX_SKATE_SPEED);
        alignHeading(this,rollingVelocity.lengthSq()>1e-10?rollingVelocity.clone().multiplyScalar(Math.sign(this.speed)||1):landingFront,!!input.absolute);
        this.steering.reset();this.leanPose.reset();
        this.airtime=0;
      }
    }
    if(!this.grounded){
      const guide=this.world.airGuide(old,this.position);let enteredGuide=false;
      if(guide&&this.guideEligible&&this.velocity.y>0&&!this.vertGuide){
       if(this.airTransfer&&rideOutApproach(this.velocity,this.normal)){
        // A requested roll-out must not add the native transfer-hop impulse.
        // Connected ramp/deck contact is handled above. Across a real gap,
        // retain ordinary momentum instead of snapping to an air curtain.
        this.guideEligible=false;
       }else{
        const front=new Vector3(0,0,-1).applyQuaternion(this.airFrame.mode==='air'?this.airFrame.quaternion:skaterOrientation(this.normal,this.heading,null,!!input.absolute,true));
        guide.heading=guideFacingHeading(guide.normal,this.heading,front);
        const entrySpeed=this.velocity.length(),entering=!this.vertGuide;
        this.vertGuide=guide;enteredGuide=true;this.position.copy(guide.point).addScaledVector(guide.normal,.04);this.velocity.projectOnPlane(guide.normal);
        // Rotate travel onto the vert guide without discarding the approach energy.
        if(entering&&this.velocity.lengthSq()>1e-8)this.velocity.normalize().multiplyScalar(entrySpeed);
        this.limitRampAir(this.stats.vertGravity);
       }
      }
      if(this.vertGuide){
        const g=this.vertGuide,support=this.world.airGuideSupport(this.position,g);
        if(support){
          const speed=this.velocity.length();g.face=support.face;g.normal.copy(support.normal);g.point.copy(support.point);g.extended=!!support.extended;
          this.position.addScaledVector(g.normal,-this.position.clone().sub(g.point).dot(g.normal)+.04);
          const snap=enteredGuide?{total:this.airSnapTotal,release:false}:guideAirSnap(this.airSnapTotal,this.velocity,g.normal,support.face.nativeGuideNormal);this.airSnapTotal=snap.total;
          // The original owner exits before rotating velocity onto a guide
          // that has bent an air too far. Keep the incoming flight momentum.
          if(snap.release)this.vertGuide=null;
          else{this.velocity.projectOnPlane(g.normal);if(this.velocity.lengthSq()>1e-8)this.velocity.normalize().multiplyScalar(speed);}
        }else this.vertGuide=null;
      }
    }
    if(!this.grounded&&!this.vertGuide&&this.wallrideCooldown<=0&&(this.wallrideEntry.held||this.wallrideEntry.released<20)&&this.wallrideEntry.sinceRide>40){
      const contact=this.world.wallRideContact(old.clone().addScaledVector(UP,34.32/80),this.position.clone().addScaledVector(UP,34.32/80),this.velocity,{upY:Math.round(-this.normal.y*4096)});
      if(contact){this.beginWallRide(contact);this.updateJumpHeightReferences();return;}
    }
    const beforeWall=this.position.clone();
    if(this.world.walls(this.position,.43,this.grounded,this.normal.y<.75?this.normal:null)){
      const outward=this.position.clone().sub(beforeWall).setY(0),length=outward.length(),speed=this.velocity.length();
      // Depenetration beside coping is not a brake when travel is parallel.
      if(length>1e-8&&speed>1e-8){outward.divideScalar(length);const inward=Math.max(0,-this.velocity.dot(outward)/speed);this.speed*=Math.exp(-1.206*dt*inward*inward);}
    }
    if(input.grind)this.tryGrind({absolute:!!input.absolute,lipOnly:!!input.lipOnly,from:oldBody});
    this.updateJumpHeightReferences();
    if(this.grounded&&input.manual&&Math.abs(this.speed)>2)this.events.push('manual');
    if(!Number.isFinite(this.position.x+this.position.y+this.position.z))throw Error('Non-finite physics position');
  }
  beginWallRide(contact){
    const front=this.airFrame.matrix?new Vector3(0,0,1).applyQuaternion(this.airFrame.quaternion):this.velocity.clone().negate();this.wallrideSteering.begin(front,contact.normal,this.velocity);
    this.wallrideEntry.markRide();this.wallrideCooldown=40/60;this.vertGuide=null;this.guideEligible=false;this.grounded=false;this.kick.interrupt();this.normal.copy(contact.normal);this.position.copy(contact.point).addScaledVector(this.normal,30/80);this.velocity.projectOnPlane(this.normal);
    // Recovered poses face opposite travel; select the side that keeps the torso above the deck.
    const wallRight=new Vector3().crossVectors(UP,this.normal),positive=wallRight.dot(this.velocity)>=0;this.wallride={face:contact.face,time:0,clip:positive!==this.stanceMirrored?'wallride-left':'wallride-right'};this.heading=Math.atan2(this.velocity.x,this.velocity.z);this.speed=this.velocity.length();this.events.push('wallride-start');
  }
  endWallRide(award=true,air=true){
    if(!this.wallride)return;this.wallrideExitNormal=this.normal.clone();if(air){this.airFrame.adopt(retailWallrideExit({matrix:this.wallrideSteering.matrix,animation:this.wallride.clip==='wallride-left'?35:36,flags:this.stanceMirrored?2:0}));this.position.addScaledVector(this.airFrame.up,-34.32/80);this.normal.copy(this.airFrame.up);}else{this.position.addScaledVector(UP,-34.32/80);this.normal.copy(UP);}this.wallride=null;this.grounded=false;this.jumpLock=.1;this.airtime=0;this.wallrideCooldown=Math.max(.2,this.wallrideCooldown);if(award)this.events.push('wallride-end');
  }
  stepWallRide(dt,input={}){
    const ride=this.wallride,old=this.position.clone();ride.time+=dt;this.airtime+=dt;advanceWallride(this.position,this.velocity,this.normal,dt,()=>this.wallrideSteering.step(dt,this.velocity,this.normal,this.stats.speed,this.wallrideEntry.frame));
    // Retail's global rail owner also runs in wallride state5. Query the
    // browser substep's body sweep before support loss can release the wall.
    if(input.grind){this.tryGrind({absolute:!!input.absolute,from:old});if(this.grind)return;}
    const front=this.world.wallrideFrontContact(old,this.position);
    if(front){
      if(!(front.face.surface&256)){this.landWallride(front);return;}
      this.normal.copy(front.normal);this.position.copy(front.point).addScaledVector(this.wallrideSteering.up,30/80);this.wallrideSteering.contact(front.normal);
    }
    const floor=this.world.landing(old.clone().addScaledVector(UP,-34.32/80),this.position.clone().addScaledVector(UP,-34.32/80),wallrideCollisionFace);
    if(floor&&this.velocity.y<=0){this.landWallride(floor);return;}
    const support=this.world.wallrideSupport(this.position,this.wallrideSteering.up),decision=wallrideSupportDecision(!!support,support&&!(support.face.surface&128),(support?.distance??Infinity)*80);
    if(decision==='exit'){this.endWallRide();this.velocity.addScaledVector(this.wallrideExitNormal,1);return;}
    if(decision==='seat'){
      const kind=wallrideSurfaceKind(!(support.face.surface&256),Math.round(-support.normal.y*4096));
      if(kind==='ground'){this.landWallride(support);return;}
      if(kind==='bounce'){this.position.copy(old);this.endWallRide();this.velocity.addScaledVector(this.wallrideExitNormal,1);return;}
      ride.face=support.face;this.normal.copy(support.normal);this.position.copy(support.point).addScaledVector(this.wallrideSteering.up,30/80);
    }
    transportWallrideVelocity(this.velocity,support.normal);this.wallrideSteering.support(support.normal);this.speed=this.velocity.length();if(Math.hypot(this.velocity.x,this.velocity.z)>.1)this.heading=Math.atan2(this.velocity.x,this.velocity.z);
  }
  landWallride(contact){
    this.endWallRide(true,false);this.lastLandingQuality=landingQuality(this.velocity,new Vector3(Math.sin(this.heading),0,Math.cos(this.heading)),contact.normal);this.position.copy(contact.point).addScaledVector(UP,.06);this.normal.copy(contact.normal);this.groundFace=contact.face;this.grounded=true;this.velocity.projectOnPlane(this.normal);this.speed=this.velocity.length()*(this.lastLandingQuality.signedAlignment<0?-1:1);this.events.push(this.lastLandingQuality.bail?'bail':this.lastLandingQuality.sloppy?'sketchy':'land');
  }
  tryGrind({absolute=false,lipOnly=false,from=null}={}){
    let nearest=null;const facingNormal=this.vertGuide?.normal??(this.wallride?this.wallrideSteering.up:this.normal),front=new Vector3(0,0,-1).applyQuaternion(this.wallride?this.wallrideSteering.orientation():!this.vertGuide&&this.airFrame.mode==='air'?this.airFrame.quaternion:skaterOrientation(facingNormal,this.heading,this.vertGuide?.heading??null,absolute,lipOnly||!!this.grounded));
    // Snapshot callers lack a previous body position. Their point query and
    // the requested head-on lip assist remain separate from swept skating.
    if(!from||lipOnly){
    for(const rail of this.rails){
      if(this.railCatch.querySame>0&&this.railCatch.chain===railChainKey(rail))continue;
      const ab=rail.b.clone().sub(rail.a),length=ab.length();if(length<.1)continue;
      const t=Math.max(0,Math.min(1,this.position.clone().sub(rail.a).dot(ab)/(length*length)));
      const p=rail.a.clone().addScaledVector(ab,t),distance=p.distanceTo(this.position);
      if(distance<1.25&&(!nearest||distance<nearest.distance))nearest={rail,t,p,length,distance,ab};
    }
    }
    if(from&&(!lipOnly||!nearest||!headOnCoping(this.velocity,nearest.rail))){
      const result=findRailContact(this.rails,{from,to:skaterCollisionPosition(this),velocity:this.velocity,front,state:this.grounded?0:this.vertGuide?2:this.wallride?5:1,dontStick:this.railCatch.queryDont,sameRail:this.railCatch.querySame,chain:this.railCatch.chain});nearest=result.contact;this.railQueries=result.queries;if(result.dontStick===0)this.railCatch.queryDont=this.railCatch.dontStick=0;
    }
    const state=this.grounded?0:this.vertGuide?2:this.wallride?5:1;
    if(!retailRailTimer({onRail:Number(!!this.grind),bail:Number(!!this.nativeBail),pending:Number(!!nearest),dontStick:this.railCatch.queryDont,state,velocityY:Math.round(-this.velocity.y*80*4096/30)}).allowed)return;
    if(nearest){
      const dir=nearest.ab.normalize(),facing=this.velocity.x*Math.sin(this.heading)+this.velocity.z*Math.cos(this.heading)<0?-1:1;let sign=nearest.nativeSign??(this.velocity.dot(dir)>=0?1:-1);
      const entry={front:front.toArray(),pointControl:absolute,heading:this.heading,mirrored:!!this.stanceMirrored,position:nearest.p.toArray(),ground:this.lastGroundPosition.toArray(),normal:facingNormal.toArray(),groundNormal:this.vertGuide?.normal.toArray()??this.groundFace?.rampNativeNormal??(this.groundFace?.normal??UP).toArray(),velocity:this.velocity.toArray(),...(this.vertGuide?{guideHeading:this.vertGuide.heading}:lipOnly?{guideHeading:guideFacingHeading(facingNormal,this.heading,front)}:{})};
      entry.lipHeadOn=headOnCoping(this.velocity,nearest.rail);
      if(lipOnly&&entry.lipHeadOn&&!lipEntryEligible(entry))return;
      if(this.wallride)this.endWallRide(true,false);
      this.grind={...nearest,sign,facing,entry,speed:this.velocity.length()*.75};this.grounded=false;this.position.copy(nearest.p).addScaledVector(UP,.12);this.velocity.copy(dir).multiplyScalar(sign*this.grind.speed);
      this.vertGuide=null;this.speed=this.grind.speed*facing;this.alignGrindFrame(dir.clone().multiplyScalar(sign),facing);
      this.events.push('grind');
    }
  }
  tryGrindDropIn(lean,axis,{absolute=false}={}){
    return this.seatGrindExit(grindDropInContact(this,lean,axis),absolute);
  }
  tryGrindRollOut(side,{absolute=false}={}){return this.seatGrindExit(grindRollOutContact(this,side),absolute);}
  seatGrindExit(contact,absolute){
    if(!contact)return false;this.grindExitSafe=true;
    this.railCatch.leave(this.grind.rail);
    this.grind=null;this.vertGuide=null;this.lip=null;this.grounded=true;this.airtime=0;this.jumpLock=.2;this.ollieIntentTime=0;
    this.guideEligible=false;this.airTransfer=false;this.straightPushTime=0;
    this.position.copy(contact.point).addScaledVector(contact.normal,.06);this.normal.copy(contact.normal);this.groundFace=contact.face;
    this.velocity.copy(contact.velocity);this.speed=this.velocity.length()*contact.facing;
    const front=this.velocity.clone().normalize().multiplyScalar(contact.facing);if(absolute)front.applyQuaternion(new Quaternion().setFromUnitVectors(UP,this.normal).invert());
    this.heading=Math.atan2(front.x,front.z);this.kick.interrupt();return true;
  }
  alignGrindFrame(direction,facing=1){
    // AlignHeadingOnRail rebuilds Up from the rail Front and world Up.
    this.normal.copy(UP).projectOnPlane(direction);if(this.normal.lengthSq()<1e-8)this.normal.copy(UP);else this.normal.normalize();
    this.heading=Math.atan2(direction.x,direction.z)+(facing<0?Math.PI:0);
  }
  beginLip(){
    const g=this.grind;if(!g)return;
    this.lip={entry:g.entry};this.grind=null;this.vertGuide=null;this.grounded=false;this.airtime=0;this.jumpLock=.2;this.guideEligible=false;this.kick.interrupt();
    this.normal.fromArray(g.entry.normal);this.heading=g.entry.heading;
    this.position.fromArray(g.entry.position).addScaledVector(this.normal,30/80);
    this.velocity.set(0,-g.entry.velocity[1],0);this.speed=0;
  }
  endLip({grounded,downSpeed}){
    this.railCatch.delay();
    // Convert the native lip root back to wheel-contact physics without a render pop.
    this.position.addScaledVector(this.normal,-34.32/80);
    // The browser solver tracks wheels; keep their return on the bowl side
    // of the coping when converting the native body-root coordinates.
    const entry=this.lip?.entry;if(entry){const gap=this.position.clone().sub(new Vector3(...entry.position)).dot(this.normal);if(gap<.06)this.position.addScaledVector(this.normal,.06-gap);}
    this.lip=null;this.grounded=false;this.airtime=0;this.jumpLock=.2;this.velocity.set(0,-downSpeed,0);
    const floor=grounded&&this.world.ground(this.position.x,this.position.z,this.position.y+.8,this.position.y-3);
    if(floor){this.position.y=floor.y+.06;this.normal.copy(floor.normal);this.groundFace=floor.face;this.grounded=true;this.velocity.projectOnPlane(this.normal);}
    this.speed=this.velocity.x*Math.sin(this.heading)+this.velocity.z*Math.cos(this.heading);
  }
  stepGrind(dt,input){
    let g=this.grind;
    let inward=input.balance??input.turn??0;
    if(input.absolute&&Number.isFinite(input.aimHeading)){
      const side=g.rail.b.clone().sub(g.rail.a).normalize().multiplyScalar(g.sign).cross(UP).normalize(),aim=new Vector3(Math.sin(input.aimHeading),0,Math.cos(input.aimHeading)),amount=aim.dot(side);
      const changed=g.exitAim===null||g.exitAim!==undefined&&Math.abs(Math.atan2(Math.sin(input.aimHeading-g.exitAim),Math.cos(input.aimHeading-g.exitAim)))>.2;
      inward=changed&&Math.abs(amount)>.45?Math.sign(amount)*(g.facing??1):0;
      if(g.exitAim===undefined||Math.abs(amount)<=.45)g.exitAim=input.aimHeading;
    }
    if(input.absolute&&!Number.isFinite(input.aimHeading))g.exitAim=null;
    if(Math.abs(inward)>.45&&(this.tryGrindDropIn(Math.sign(inward)*(g.facing??1)*5000,inward,{absolute:!!input.absolute})||this.tryGrindRollOut(Math.sign(inward)*(g.facing??1),{absolute:!!input.absolute}))){this.events.push('grind-drop-in');return;}
    const direction=()=>g.rail.b.clone().sub(g.rail.a).normalize().multiplyScalar(g.sign);
    // Coulomb friction opposes rail travel; gravity acts along the actual rail.
    // No minimum speed: a level grind can settle, and an uphill grind can roll back.
    const friction=(g.sliding?4.35:3)*(1-.3*this.surfaceWetness),v=g.speed-9.81*direction().y*dt;
    const speed=Math.min(MAX_SKATE_SPEED,Math.max(0,Math.abs(v)-friction*dt));
    if(v<0&&speed>0){g.sign=-g.sign;g.facing=-(g.facing??1);}
    g.speed=speed;let travel=dt*speed;
    const release=()=>{this.railCatch.leave(g.rail);this.grind=null;this.grounded=false;this.airtime=0;this.jumpLock=.2;this.velocity.y=Math.min(0,this.velocity.y);this.grindExitSafe=true;};
    this.velocity.copy(direction()).multiplyScalar(speed);this.speed=speed*(g.facing??1);
    if(Math.abs(inward)>.45){const side=direction().cross(UP).normalize().multiplyScalar(Math.sign(inward)*(g.facing??1));this.velocity.copy(direction()).multiplyScalar(.65).addScaledVector(side,.76).normalize().multiplyScalar(speed);release();return;}
    if(!input.grind){
      const lip=g.rail.a.clone().lerp(g.rail.b,g.t),side=direction().cross(UP),source=g.entry?.ground,preferred=source&&new Vector3(...source).sub(lip).dot(side)<0?-1:1;
      for(const sign of [preferred,-preferred])if(this.tryGrindDropIn(sign*5000,sign*(g.facing??1),{absolute:!!input.absolute})||this.tryGrindRollOut(sign,{absolute:!!input.absolute})){this.events.push('grind-drop-in');return;}
      release();return;
    }
    for(let crossing=0;crossing<128;crossing++){
      const available=(g.sign>0?1-g.t:g.t)*g.length;
      if(travel<=available){g.t+=travel*g.sign/g.length;g.speed=speed;break;}
      travel-=Math.max(0,available);
      const end=g.sign>0?g.rail.b:g.rail.a,forward=direction();let next=null;
      for(const rail of this.rails){
        if(rail===g.rail)continue;
        if(g.rail.chain!==undefined&&rail.chain!==g.rail.chain)continue;
        const sign=rail.a.distanceTo(end)<.08?1:rail.b.distanceTo(end)<.08?-1:0;
        if(!sign)continue;
        const length=rail.a.distanceTo(rail.b);if(length<.001)continue;
        const dir=rail.b.clone().sub(rail.a).normalize().multiplyScalar(sign),alignment=dir.dot(forward);
        if(alignment<-.15||next&&alignment<=next.alignment)continue;
        next={rail,sign,t:sign>0?0:1,speed,length,alignment,facing:g.facing??1,entry:g.entry,sliding:!!g.sliding,...(g.exitAim===undefined?{}:{exitAim:g.exitAim})};
      }
      if(!next){
        this.position.copy(end).addScaledVector(UP,.12).addScaledVector(forward,travel);
        this.velocity.copy(forward).multiplyScalar(speed);release();return;
      }
      g=next;this.grind=g;this.velocity.copy(direction()).multiplyScalar(speed);
    }
    this.position.lerpVectors(g.rail.a,g.rail.b,g.t).addScaledVector(UP,.12);
    this.alignGrindFrame(direction(),g.facing??1);
  }
}
