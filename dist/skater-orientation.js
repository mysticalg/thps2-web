import {Vector3,Matrix4,Quaternion} from './vendor/three.module.js';
export function skaterSupportUp(physics,fallback){if(physics.wallride)return physics.wallrideSteering.up;if(!physics.grounded&&!physics.grind&&!physics.lip&&!physics.vertGuide&&physics.airFrame?.mode==='air')return physics.airFrame.up;if(physics.grounded&&!physics.grind&&!physics.lip&&physics.groundFace&&physics.world?.supportNormalAt){const up=physics.world.supportNormalAt(physics.groundFace,physics.position);if(up.dot(physics.normal)<0)up.negate();return up;}return physics.grounded||physics.grind||physics.lip?physics.normal:physics.vertGuide?.normal||fallback;}
// Ordinary physics tracks wheel contact. Lip opcode73 already supplies the
// model root (rail +30*Up), as does wallride state5. Neither receives the
// wheel-to-root offset.
export function skaterRootPosition(position,up,lip=false){return position.clone().addScaledVector(up,lip?0:34.32/80);}
// Recovered skater meshes face opposite the gameplay heading.
// Default heading is an incoming native Front projection. Supported browser
// movement can explicitly supply its world X/Z travel bearing instead.
export function skaterOrientation(up,heading,guideHeading=null,pointControl=false,travelBearing=false){
  const forward=new Vector3();
  if(guideHeading!==null){
    forward.set(0,-1,0).projectOnPlane(up);
    forward.applyAxisAngle(up,heading-guideHeading);
  }else{forward.set(Math.sin(heading+Math.PI),0,Math.cos(heading+Math.PI));if(pointControl)forward.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),up));else if(travelBearing&&up.y>.001)forward.y=-(up.x*forward.x+up.z*forward.z)/up.y;else forward.projectOnPlane(up);}
  if(forward.lengthSq()<1e-8){
    const facing=Math.sin(heading+Math.PI)*up.x+Math.cos(heading+Math.PI)*up.z;
    forward.set(0,Math.abs(up.y)<.9?(facing>=0?-1:1):0,Math.abs(up.y)<.9?0:1).projectOnPlane(up).normalize();
  }
  forward.normalize();
  const right=new Vector3().crossVectors(up,forward).normalize();forward.crossVectors(right,up).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,up,forward));
}

// Source ground/lip seating uses body = contact +30*Up. The browser's
// ordinary solver instead seats wheels at contact +.06 (guide: +.04).
// Command-trigger rays require body coordinates, independently of render roots.
export function skaterCollisionPosition(physics){
 if(physics.lip||physics.wallride)return physics.position.clone();
 return physics.position.clone().addScaledVector(physics.vertGuide?.normal??physics.normal,30/80-(physics.vertGuide ? .04 : .06));
}

// The guide's yaw origin must retain the incoming Front, including a wide
// diagonal approach. Using heading itself as the origin forces every entry
// pose straight up the wall regardless of its along-coping component.
export function guideFacingHeading(normal,heading,front){
 const vertical=new Vector3(0,1,0).projectOnPlane(normal).normalize(),facing=front.clone().projectOnPlane(normal).normalize();
 if(vertical.lengthSq()<1e-8||facing.lengthSq()<1e-8)return heading;
 const angle=Math.atan2(new Vector3().crossVectors(vertical,facing).dot(normal),vertical.dot(facing));return heading-(Math.abs(angle)<1e-12?0:angle);
}

export function skaterPhysicsOrientation(physics,offset=0,pointControl=false){
 if(physics.wallride)return physics.wallrideSteering.orientation(physics.normal).multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),offset));
 if(!physics.grounded&&!physics.grind&&!physics.lip&&!physics.wallride&&!physics.vertGuide&&physics.airFrame?.mode==='air')return physics.airFrame.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),offset));
 return skaterOrientation(physics.normal,physics.heading+offset,physics.vertGuide?.heading??physics.lip?.entry.guideHeading??null,physics.lip?.entry.pointControl??pointControl,!!physics.grounded&&!physics.grind&&!physics.lip&&!physics.wallride);
}
