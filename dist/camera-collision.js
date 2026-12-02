import {Vector3,Quaternion} from './vendor/three.module.js';
const UNIT=1/80,ANGLE=2*Math.PI/4096,X=new Vector3(1,0,0),Y=new Vector3(0,1,0);
const turn=(q,axis,angle)=>q.multiply(new Quaternion().setFromAxisAngle(axis,-angle*ANGLE));
export class CameraCollision {
 constructor(){this.reset();}
 reset(){this.index=0;this.cycle=0;this.angles=[0,0,0,0];this.previous=[0,0,0,0];this.down=0;this.stopped=null;}
 react(desired,{boom,tripod,oldTripod,orientation,distance,mph=0,airborne=false,tagged=false,grinding=false,bailing=false,bigAirTimer=0,recovering=false,cast=()=>Infinity}){
  const q=desired.clone(),base=desired.clone(),d=distance*UNIT;
  const probe=(from,to)=>{
   const extent=from.distanceTo(to),length=Math.max(1,Math.floor(extent/UNIT+1e-7)),hit=cast(from,to);
   return {length,distance:Number.isFinite(hit)&&hit<=extent?Math.max(0,Math.floor(hit/UNIT+1e-7)):null};
  };
  const ratio=hit=>Math.floor((hit.length-hit.distance)*4096/hit.length),square=hit=>Math.floor(ratio(hit)**2/4096),average=i=>(this.previous[i]+this.angles[i])>>1;
  this.index++;if(this.index>2){this.index=0;this.cycle++;}
  if(this.index===2){
   this.previous[2]=this.angles[2];
   const hit=probe(boom,boom.clone().add(new Vector3(0,-3000*UNIT,0)));
   if(hit.distance!==null){this.down=hit.distance;this.angles[2]=hit.distance<120?Math.floor(Math.floor((120-hit.distance)*4096/120)**2/32768):0;}
   else{this.angles[2]=airborne&&!tagged?512:this.previous[2];this.down=-1;}
   if(tagged){
    const down=new Vector3(0,-2*d,0).applyQuaternion(base),hit=probe(boom,boom.clone().add(down));this.angles[2]=0;
    if(hit.distance!==null){this.angles[2]=Math.floor(300*square(hit)/4096);this.down=hit.distance;}else this.down=distance;
   }
  }
  const left=new Vector3(2*d,0,0).applyQuaternion(base),right=left.clone().negate();
  if(this.index<2){
   const side=this.index,offset=side===0?left:right;this.previous[side]=this.angles[side];
   const from=(this.cycle&1)?boom.clone():tripod.clone(),to=(this.cycle&1)?boom.clone().add(offset):boom.clone().add(tripod).multiplyScalar(.5).add(offset),hit=probe(from,to);
   this.angles[side]=hit.distance===null?0:((side===0?1:-1)*Math.floor(512*square(hit)/4096))|0;
  }
  if(bigAirTimer<1&&!tagged){
   this.previous[3]=this.angles[3];
   const back=new Vector3(0,0,d).applyQuaternion(base),offset=new Vector3(-100*UNIT,0,0).applyQuaternion(base);
   const l=probe(tripod.clone().addScaledVector(offset,.5),tripod.clone().sub(offset).addScaledVector(back,2));
   const r=probe(tripod.clone().addScaledVector(offset,-.5),tripod.clone().add(offset).addScaledVector(back,2));
   const lr=grinding||l.distance===null?0:square(l),rr=grinding||r.distance===null?0:square(r);
   this.angles[3]=0;
   if(lr||rr){if(average(1)!==0&&average(0)<-average(1))this.angles[3]=-Math.floor(0x568*rr/4096);if(average(0)!==0&&-average(1)<average(0))this.angles[3]=Math.floor(0x568*lr/4096);}
  }
  if(bigAirTimer>0||tagged){this.angles[3]=0;this.previous[3]=0;}
  turn(q,X,average(2));turn(q,Y,average(0));turn(q,Y,average(1));turn(q,Y,average(3));
  if(this.stopped){
   const down=new Vector3(0,-1,0).applyQuaternion(base),front=new Vector3(0,0,-1).applyQuaternion(this.stopped);
   if(this.down<0||Math.abs(down.dot(front))>0x76c/4096)this.stopped=null;
  }
  if(!recovering&&(mph<4||tripod.distanceToSquared(oldTripod)<1e-12||bailing)){
   if(!this.stopped&&this.down>=0)this.stopped=orientation.clone().slerp(q,0x600/4096);
   if(this.stopped){
    if(average(0)===0&&average(1)===0&&average(3)===0)this.stopped=orientation.clone().slerp(q,0x5e7/4096);
    q.copy(this.stopped);
    if(average(1)!==0&&average(0)===0&&average(3)===0)turn(q,Y,average(1));
    else if(average(1)===0&&average(0)!==0&&average(3)===0)turn(q,Y,average(0));
   }
  }else this.stopped=null;
  return q.normalize();
 }
}
