import {retailSquareRoot} from './retail-kick.js?v=0.2.125';
import {wallrideUnit} from './wallride-entry.js?v=0.2.125';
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
 reset(){this.clock=0;this.turn=0;this.adjustment=0;this.lastDirection=0;this.lastFrame=-1000000;this.front=new Vector3(0,0,-1);this.fallLine=[0,0,0];this.polyNormal=[0,-4096,0];}
 begin(front,normal,velocity){this.reset();this.polyNormal=native(normal,4096);this.front.copy(front).projectOnPlane(normal);if(this.front.lengthSq()<1e-8)this.front.copy(velocity).negate().projectOnPlane(normal);if(this.front.lengthSq()<1e-8)this.front.set(0,Math.abs(normal.y)<.9?1:0,Math.abs(normal.y)<.9?0:1).projectOnPlane(normal);this.front.normalize();}
 support(normal){
  const before=this.front.clone(),oldNormal=new Vector3(this.polyNormal[0],-this.polyNormal[1],this.polyNormal[2]).normalize();this.front.projectOnPlane(normal);
  if(this.front.lengthSq()<1e-8)this.front.copy(before).applyQuaternion(new Quaternion().setFromUnitVectors(oldNormal,normal)).projectOnPlane(normal);this.front.normalize();
  this.polyNormal=native(normal,4096);this.fallLine=retailWallrideGravity(this.polyNormal);
 }
 step(dt,velocity,normal,speedStat,frame,{flip=false,tapTurn=false}={}){
  let remaining=Math.max(0,dt),total=0;
  while(remaining>1e-10){
   if(this.clock===0){const result=retailWallrideFallTurn({velocity:native(velocity,VELOCITY_UNIT),fallLine:this.fallLine,normal:this.polyNormal,front:native(this.front,4096),speedStat,frame,lastFrame:this.lastFrame,lastDirection:this.lastDirection,adjustment:this.adjustment,flip,tapTurn});this.adjustment=result.adjustment;this.lastFrame=result.lastFrame;this.lastDirection=result.lastDirection;this.turn=result.angle;}
   const span=Math.min(remaining,TICK-this.clock),angle=this.turn*TAU/4096*span/TICK;
   if(angle){velocity.applyAxisAngle(normal,angle);this.front.applyAxisAngle(normal,angle);}total+=angle;this.clock+=span;remaining-=span;if(this.clock+1e-10>=TICK)this.clock=0;
  }
  return total;
 }
 orientation(normal){const forward=this.front.clone().projectOnPlane(normal).normalize(),right=new Vector3().crossVectors(normal,forward).normalize();forward.crossVectors(right,normal).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,normal,forward));}
 snapshot(){return {clock:this.clock,turn:this.turn,adjustment:this.adjustment,lastDirection:this.lastDirection,lastFrame:this.lastFrame,front:this.front.toArray(),fallLine:this.fallLine.slice(),polyNormal:this.polyNormal.slice()};}
 restore(s){this.reset();if(!s)return;for(const key of ['clock','turn','adjustment','lastDirection','lastFrame'])this[key]=s[key];this.front.fromArray(s.front);this.fallLine=s.fallLine.slice();this.polyNormal=s.polyNormal.slice();}
}
