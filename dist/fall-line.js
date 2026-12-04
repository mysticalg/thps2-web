import {retailSurfaceContact} from './surface-frame.js?v=0.2.134';
import {nativeMatrixQuaternion,quaternionNativeMatrix} from './native-air-frame.js?v=0.2.134';
import {retailMatrixMultiply,retailRotationY} from './air-frame-kernel.js?v=0.2.134';
import {retailSquareRoot} from './retail-kick.js?v=0.2.134';
import {wallrideUnit} from './wallride-entry.js?v=0.2.134';
import {Vector3,Matrix4,Quaternion} from './vendor/three.module.js';
const short=v=>(v<<16)>>16,dot=(a,b)=>Math.floor(a.reduce((n,v,i)=>n+v*b[i],0)/4096)|0;
const magnitude=v=>retailSquareRoot(dot(v,v))<<6;
// Retail AlignToFallLine8001d69c. Native Y-down vectors and XFrames (60Hz).
export function retailFallLine({velocity=[0,0,100000],fallLine=[0,9000,0],normal=[4096,0,0],front=[0,0,-4096],amount=4,speedStat=60,bailing=false,lastDirection=0,lastFrame=100,frame=100}={}){
 let adjustment=0;
 if(bailing)return {adjustment,lastDirection,lastFrame};
 const length=magnitude(fallLine),tilt=Math.trunc(Math.imul(Math.trunc(length/260),length)/13000),maxSpeed=Math.trunc((speedStat+390)*4096*45/280),speed=Math.min(magnitude(velocity),maxSpeed),angle=Math.trunc(Math.imul(tilt,((amount<<12)+maxSpeed-speed)|0)/maxSpeed);
 if(!angle)return {adjustment,lastDirection,lastFrame};
 if(((lastFrame+10)|0)<frame)lastDirection=0;lastFrame=frame;
 const n=normal.map(short),f=wallrideUnit(fallLine).map(short),perp=[n[1]*f[2]-n[2]*f[1],n[2]*f[0]-n[0]*f[2],n[0]*f[1]-n[1]*f[0]].map(v=>Math.floor(v/4096)|0),d=dot(front,perp);
 if(d>=42){if(lastDirection!==2){adjustment=-angle;lastDirection=1;}}
 else if(d< -41){if(lastDirection!==1){adjustment=angle;lastDirection=2;}}
 else lastDirection=0;
 return {adjustment,lastDirection,lastFrame};
}
export function retailWallrideFallTurn(input={}){
 const state=input.flip||input.tapTurn?{adjustment:input.adjustment??0,lastDirection:input.lastDirection??0,lastFrame:input.lastFrame??100}:retailFallLine({...input,amount:4});
 return {...state,angle:input.flip||input.tapTurn?0:Math.imul(state.adjustment,input.timeScale??256)>>8,rotateVelocity:Number(!input.invisible),slip:0};
}
export function retailWallrideGravity(normal){const d=Math.floor(9000*normal[1]/4096);return normal.map((v,i)=>((i===1?9000:0)-Math.floor(d*v/4096))|0);}

const TICK=1/30,TAU=Math.PI*2,VELOCITY_UNIT=4096*80/30;
const native=(v,scale)=>[Math.round(v.x*scale),Math.round(-v.y*scale),Math.round(v.z*scale)];
// Browser adapter: commit the source steering decision at30Hz and interpolate
// its angle through physics substeps. Contact remains owned by World.
export class WallrideSteering {
 constructor(){this.reset();}
 reset(){
  this.clock=0;this.turn=0;this.adjustment=0;this.lastDirection=0;this.lastFrame=-1000000;this.front=new Vector3(0,0,-1);this.up=new Vector3(0,1,0);this.fallLine=[0,0,0];this.polyNormal=[0,-4096,0];
  this.matrix=null;this.oldNormal=[0,-4096,0];this.contactNormal=[0,-4096,0];this.sameNormal=0;this.target=null;this.from=null;this.turned=null;this.tickUp=new Vector3(0,1,0);this.frontContact=null;this.ready=false;
 }
 begin(front,normal,velocity){
  this.reset();this.polyNormal=native(normal,4096);this.front.copy(front).projectOnPlane(normal);if(this.front.lengthSq()<1e-8)this.front.copy(velocity).negate().projectOnPlane(normal);if(this.front.lengthSq()<1e-8)this.front.set(0,Math.abs(normal.y)<.9?1:0,Math.abs(normal.y)<.9?0:1).projectOnPlane(normal);this.front.normalize();this.up.copy(normal);
  this.matrix=quaternionNativeMatrix(this.orientation());this.oldNormal=this.polyNormal.slice();this.contactNormal=this.polyNormal.slice();
 }
 plan(normals){
  const key=normals.map(n=>n.join(',')).join(';');if(this.target?.key===key)return;
  let state={matrix:this.turned,oldNormal:this.oldNormal},last=this.contactNormal,count=this.sameNormal;
  for(const normal of normals){state=retailSurfaceContact({...state,normal,previousNormal:last,sameNormal:count});count=state.sameNormal;last=state.normal;}
  this.target={...state,contactNormal:last.slice(),key,to:nativeMatrixQuaternion(state.matrix)};this.preview();
 }
 preview(){
  if(!this.target)return;const q=this.from.clone().slerp(this.target.to,this.ready?1:Math.min(1,this.clock/TICK));this.front.set(0,0,1).applyQuaternion(q);this.up.set(0,1,0).applyQuaternion(q);
 }
 commit(){
  if(!this.target)return;this.matrix=this.target.matrix.slice();this.oldNormal=this.target.oldNormal.slice();this.contactNormal=this.target.contactNormal.slice();this.sameNormal=this.target.sameNormal;this.target=this.from=this.turned=null;this.ready=false;
 }
 contact(normal){this.frontContact=native(normal,4096);if(this.target)this.plan([this.frontContact]);}
 support(normal){
  this.polyNormal=native(normal,4096);this.fallLine=retailWallrideGravity(this.polyNormal);
  if(this.target){this.plan(this.frontContact?[this.frontContact,this.polyNormal]:[this.polyNormal]);if(this.ready)this.commit();}
 }
 step(dt,velocity,normal,speedStat,frame,{flip=false,tapTurn=false}={}){
  let remaining=Math.max(0,dt),total=0;if(this.ready)this.commit();
  while(remaining>1e-10){
   if(this.clock===0){
    if(!this.matrix)this.begin(this.front,normal,velocity);
    const result=retailWallrideFallTurn({velocity:native(velocity,VELOCITY_UNIT),fallLine:this.fallLine,normal:this.polyNormal,front:[this.matrix[2],this.matrix[5],this.matrix[8]],speedStat,frame,lastFrame:this.lastFrame,lastDirection:this.lastDirection,adjustment:this.adjustment,flip,tapTurn});
    this.adjustment=result.adjustment;this.lastFrame=result.lastFrame;this.lastDirection=result.lastDirection;this.turn=result.angle;this.from=this.orientation();this.turned=retailMatrixMultiply(this.matrix,retailRotationY(this.turn));this.tickUp.set(this.matrix[1],-this.matrix[4],this.matrix[7]).normalize();this.frontContact=null;this.plan([this.polyNormal]);
   }
   const span=Math.min(remaining,TICK-this.clock),angle=this.turn*TAU/4096*span/TICK;if(angle)velocity.applyAxisAngle(this.tickUp,angle);total+=angle;this.clock+=span;remaining-=span;
   if(this.clock+1e-10>=TICK){this.clock=0;this.ready=true;}this.preview();if(this.ready&&remaining>1e-10)this.commit();
  }
  return total;
 }
 orientation(){const forward=this.front.clone().projectOnPlane(this.up).normalize(),right=new Vector3().crossVectors(this.up,forward).normalize();forward.crossVectors(right,this.up).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,this.up,forward)).normalize();}
 snapshot(){
  return {clock:this.clock,turn:this.turn,adjustment:this.adjustment,lastDirection:this.lastDirection,lastFrame:this.lastFrame,front:this.front.toArray(),up:this.up.toArray(),fallLine:this.fallLine.slice(),polyNormal:this.polyNormal.slice(),matrix:this.matrix?.slice()??null,oldNormal:this.oldNormal.slice(),contactNormal:this.contactNormal.slice(),sameNormal:this.sameNormal,target:this.target?{...this.target,matrix:this.target.matrix.slice(),front:this.target.front.slice(),right:this.target.right.slice(),up:this.target.up.slice(),oldNormal:this.target.oldNormal.slice(),contactNormal:this.target.contactNormal.slice(),normal:this.target.normal.slice(),to:this.target.to.toArray()}:null,from:this.from?.toArray()??null,turned:this.turned?.slice()??null,tickUp:this.tickUp.toArray(),frontContact:this.frontContact?.slice()??null,ready:this.ready};
 }
 restore(s){
  this.reset();if(!s)return;for(const key of ['clock','turn','adjustment','lastDirection','lastFrame'])this[key]=s[key];this.front.fromArray(s.front);this.up.fromArray(s.up??[s.polyNormal[0]/4096,-s.polyNormal[1]/4096,s.polyNormal[2]/4096]);this.fallLine=s.fallLine.slice();this.polyNormal=s.polyNormal.slice();this.matrix=s.matrix?.slice()??quaternionNativeMatrix(this.orientation());this.oldNormal=s.oldNormal?.slice()??this.polyNormal.slice();this.contactNormal=s.contactNormal?.slice()??this.polyNormal.slice();this.sameNormal=s.sameNormal??0;this.target=s.target?{...s.target,matrix:s.target.matrix.slice(),front:s.target.front.slice(),right:s.target.right.slice(),up:s.target.up.slice(),oldNormal:s.target.oldNormal.slice(),contactNormal:s.target.contactNormal.slice(),normal:s.target.normal.slice(),to:new Quaternion().fromArray(s.target.to)}:null;this.from=s.from?new Quaternion().fromArray(s.from):null;this.turned=s.turned?.slice()??null;this.tickUp.fromArray(s.tickUp??this.up.toArray());this.frontContact=s.frontContact?.slice()??null;this.ready=!!s.ready;
 }
}
