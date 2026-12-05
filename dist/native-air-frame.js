import {Vector3,Matrix4,Quaternion} from './vendor/three.module.js';
import {retailAirPitchInput,retailAirPitch,retailAirUpright,retailMatrixMultiply,retailRotationY} from './air-frame-kernel.js?v=0.2.139';
const SCALE=4096,TAU=Math.PI*2,TICK=1/30,BODY_OFFSET=30/80-.06;
const up=m=>new Vector3(m[1],-m[4],m[7]).multiplyScalar(1/SCALE);
function quaternion(m){const b=m.map((v,i)=>v*(i>=3&&i<6?-1:1)/SCALE),matrix=new Matrix4().set(b[0],b[1],b[2],0,b[3],b[4],b[5],0,b[6],b[7],b[8],0,0,0,0,1);return new Quaternion().setFromRotationMatrix(matrix).normalize();}
function frameFromQuaternion(q){const b=new Matrix4().makeRotationFromQuaternion(q).elements;return [b[0],b[4],b[8],-b[1],-b[5],-b[9],b[2],b[6],b[10]].map(v=>Math.round(v*SCALE));}
export {quaternion as nativeMatrixQuaternion,frameFromQuaternion as quaternionNativeMatrix};
// Committed integer native frames at30Hz, with quaternion/position preview
// between them. Preview never feeds normalized floats back into native math.
export class NativeAirFrame {
 constructor(){this.yawRemainder=0;this.mode='attached';this.matrix=null;this.clock=0;this.quaternion=new Quaternion();this.up=new Vector3(0,1,0);this.target=null;}
 seed(q){this.yawRemainder=0;this.mode='attached';this.clock=0;this.target=null;this.matrix=frameFromQuaternion(q);this.front=[this.matrix[2],this.matrix[5],this.matrix[8]];this.cachedUp=[this.matrix[1],this.matrix[4],this.matrix[7]];this.quaternion.copy(q);this.up.set(0,1,0).applyQuaternion(q);}
 begin(){this.mode='air';}
 adopt(frame){this.yawRemainder=0;this.mode='air';this.clock=0;this.target=null;this.matrix=frame.matrix.slice();this.front=frame.front.slice();this.cachedUp=frame.up.slice();this.quaternion.copy(quaternion(this.matrix));this.up.set(0,1,0).applyQuaternion(this.quaternion);}
 rotateYaw(angle){
  if(!this.matrix)return;const units=angle*SCALE/TAU+this.yawRemainder,integer=Math.round(units);this.yawRemainder=units-integer;const rotation=retailRotationY(integer),q=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),angle);
  this.matrix=retailMatrixMultiply(this.matrix,rotation);this.front=[this.matrix[2],this.matrix[5],this.matrix[8]];this.cachedUp=[this.matrix[1],this.matrix[4],this.matrix[7]];this.quaternion.multiply(q);
  if(this.target){const t=this.target;t.matrix=retailMatrixMultiply(t.matrix,rotation);t.front=[t.matrix[2],t.matrix[5],t.matrix[8]];t.up=[t.matrix[1],t.matrix[4],t.matrix[7]];t.from.multiply(q);t.to.multiply(q);}
 }
 advance(dt,input,yaw){
  if(!this.matrix||dt<=0)return new Vector3();this.begin();let remaining=dt;const delta=new Vector3();
  while(remaining>1e-10){
   if(this.clock===0){
    const before=up(this.matrix),pitch=retailAirPitchInput({state:1,axis:input.absolute?0:input.steerVertical??0,up:!input.absolute&&[1,5,6].includes(input.direction),down:!input.absolute&&[2,7,8].includes(input.direction),flip:!!input.flip||!input.nativeAir,grab:!!input.grab});
    const pitched=retailAirPitch({matrix:this.matrix,angle:pitch,position:[0,0,0]}),angle=input.nativeAir&&!input.absolute?Math.round(yaw/dt*TICK*SCALE/TAU):0,turned=angle?retailMatrixMultiply(pitched.matrix,retailRotationY(angle)):pitched.matrix;
    const result=retailAirUpright({matrix:turned,front:this.front,up:this.cachedUp}),bodyDelta=new Vector3(pitched.position[0],-pitched.position[1],pitched.position[2]).multiplyScalar(1/SCALE/80);
    this.target={matrix:result.matrix,front:result.front,up:result.up,from:this.quaternion.clone(),to:quaternion(result.matrix),delta:bodyDelta.addScaledVector(before,BODY_OFFSET).addScaledVector(up(result.matrix),-BODY_OFFSET)};
   }
   const span=Math.min(remaining,TICK-this.clock);delta.addScaledVector(this.target.delta,span/TICK);this.clock+=span;remaining-=span;
   this.quaternion.copy(this.target.from).slerp(this.target.to,Math.min(1,this.clock/TICK));this.up.set(0,1,0).applyQuaternion(this.quaternion);
   if(this.clock+1e-10>=TICK){this.matrix=this.target.matrix;this.front=this.target.front;this.cachedUp=this.target.up;this.target=null;this.clock=0;}
  }
  //720 owns continuous pointing. Do not extrapolate a short aim correction
  //into an entire native tick after the pointer has already been reached.
  if((input.absolute||!input.nativeAir)&&yaw)this.rotateYaw(yaw);
  return delta;
 }
 snapshot(){return {yawRemainder:this.yawRemainder,mode:this.mode,matrix:this.matrix?.slice()??null,clock:this.clock,front:this.front?.slice()??null,cachedUp:this.cachedUp?.slice()??null,quaternion:this.quaternion.toArray(),up:this.up.toArray(),target:this.target?{...this.target,matrix:this.target.matrix.slice(),front:this.target.front.slice(),up:this.target.up.slice(),from:this.target.from.toArray(),to:this.target.to.toArray(),delta:this.target.delta.toArray()}:null};}
 restore(s){this.yawRemainder=s.yawRemainder??0;this.mode=s.mode;this.matrix=s.matrix?.slice()??null;this.clock=s.clock;this.front=s.front?.slice()??null;this.cachedUp=s.cachedUp?.slice()??null;this.quaternion.fromArray(s.quaternion);this.up.fromArray(s.up);this.target=s.target?{...s.target,matrix:s.target.matrix.slice(),front:s.target.front.slice(),up:s.target.up.slice(),from:new Quaternion().fromArray(s.target.from),to:new Quaternion().fromArray(s.target.to),delta:new Vector3().fromArray(s.target.delta)}:null;}
}
