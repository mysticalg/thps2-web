const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const controlMode=value=>value==='720'?'720':'traditional';
export class PointSteering {
 reset(){this.angle=null;this.reference=null;this.target=null;}
 constructor(){this.reset();}
 rebase(heading){if(this.target!==null)this.target=heading+Math.atan2(Math.sin(this.target-heading),Math.cos(this.target-heading));}
 update(x,y,heading,reference=0,enabled=true){
  if(!enabled||!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.22){this.reset();return undefined;}
  // Keep a held gesture in its original world frame as the chase view turns.
  if(this.reference===null)this.reference=reference;
  const angle=this.reference-Math.atan2(x,-y);
  if(this.angle===null)this.target=heading+Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
  else this.target+=Math.atan2(Math.sin(angle-this.angle),Math.cos(angle-this.angle));
  this.angle=angle;return this.target;
 }
}
export class ControlProfile {
 constructor(mode='traditional'){this.point=new PointSteering();this.setMode(mode);}
 setMode(mode){this.mode=controlMode(mode);this.reset();}
 reset(){this.point.reset();}
 read({pressed=()=>false,pad=null,heading=0,reference=0,enabled=true,grounded=false,attached=grounded}={}){
  const b=i=>!!pad?.buttons?.[i]?.pressed,axis=i=>Number.isFinite(pad?.axes?.[i])?clamp(pad.axes[i],-1,1):0;
  let x=(pressed('right')?1:0)-(pressed('left')?1:0)+(b(15)?1:0)-(b(14)?1:0),y=(pressed('brake')?1:0)-(pressed('push')?1:0)+(b(13)?1:0)-(b(12)?1:0);
  if(Math.abs(axis(0))>.18)x+=axis(0);if(Math.abs(axis(1))>.18)y+=axis(1);x=clamp(x,-1,1);y=clamp(y,-1,1);
  const arcade=this.mode==='720',transfer=arcade&&(pressed('transfer')||b(6)&&b(7));
  const input={steerVertical:clamp(Math.round(axis(1)*128),-128,127),steerAxis:clamp(Math.round(axis(0)*128),-128,127),steerLeft:!!(pressed('left')||b(14)),steerRight:!!(pressed('right')||b(15)),turn:arcade?0:x,push:arcade?pressed('kick')||b(2):y<-.25||b(7)||pressed('kick'),brake:arcade?(pressed('hardBrake')||b(6))&&!transfer:y>.4||b(6)||pressed('hardBrake'),
   manualExit:pressed('hardBrake')||b(6),crouch:pressed('jump')||b(0),flip:pressed('flip')||(arcade?b(7)&&!transfer:b(2)),grab:pressed('grab')||b(1),grind:pressed('grind')||b(3),manual:pressed('manual')||b(10)&&b(11),fakie:b(4)||b(5),nollie:pressed('nollie')||b(10)&&!b(11),
   nativeAir:!arcade,spinRate:arcade?0:undefined,absolute:arcade,balance:x,balanceY:y,roll:arcade?Math.hypot(x,y)>.22:y<-.25,transfer:arcade?transfer:y<-.25};
  const bits=(y<-.25?1:0)|(y>.25?2:0)|(x<-.3?4:0)|(x>.3?8:0);input.direction=[0,1,2,2,3,5,7,7,4,6,8,8,4,6,8,8][bits];
  if(arcade){if(attached)this.point.rebase(heading);const aim=this.point.update(x,y,heading,reference,enabled);if(aim!==undefined)input.aimHeading=aim;}else this.point.reset();
  return input;
 }
}
