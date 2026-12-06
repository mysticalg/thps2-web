const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const controlMode=value=>value==='720'?'720':'traditional';
export class PointSteering {
 reset(){this.angle=null;this.reference=null;this.target=null;this.cameraOffset=null;}
 constructor(){this.reset();}
 rebase(heading){if(this.target!==null)this.target=heading+Math.atan2(Math.sin(this.target-heading),Math.cos(this.target-heading));}
 update(x,y,heading,reference=0,enabled=true,cameraOffset=0,cameraRelative=false){
  if(!enabled||!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.22){this.reset();return undefined;}
  // Automatic framing keeps a stable compass. Deliberate right-stick orbit
  // rotates a held direction with the camera without requiring a new gesture.
  if(this.reference===null){this.reference=reference;this.cameraOffset=cameraOffset;}
  else{const delta=Math.atan2(Math.sin(cameraRelative?reference-this.reference:cameraOffset-this.cameraOffset),Math.cos(cameraRelative?reference-this.reference:cameraOffset-this.cameraOffset));this.reference+=delta;this.angle+=delta;this.target+=delta;this.cameraOffset=cameraOffset;}
  const angle=this.reference-Math.atan2(x,-y);
  if(this.angle===null)this.target=heading+Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
  else this.target+=Math.atan2(Math.sin(angle-this.angle),Math.cos(angle-this.angle));
  this.angle=angle;return this.target;
 }
}
export class ControlProfile {
 constructor(mode='traditional'){this.point=new PointSteering();this.setMode(mode);}
 setMode(mode){this.mode=controlMode(mode);this.reset();}
 reset(){this.point.reset();this.shoulderChord=false;}
 read({pressed=()=>false,pad=null,heading=0,reference=0,cameraOffset=0,cameraRelative=false,enabled=true,grounded=false,attached=grounded}={}){
  const b=i=>!!pad?.buttons?.[i]?.pressed,trigger=i=>b(i)||Number.isFinite(pad?.buttons?.[i]?.value)&&pad.buttons[i].value>.25,axis=i=>Number.isFinite(pad?.axes?.[i])?clamp(pad.axes[i],-1,1):0;
  let x=(pressed('right')?1:0)-(pressed('left')?1:0)+(b(15)?1:0)-(b(14)?1:0),y=(pressed('brake')?1:0)-(pressed('push')?1:0)+(b(13)?1:0)-(b(12)?1:0);
  if(Math.abs(axis(0))>.18)x+=axis(0);if(Math.abs(axis(1))>.18)y+=axis(1);x=clamp(x,-1,1);y=clamp(y,-1,1);
  if(b(4)&&b(5))this.shoulderChord=true;const suppressFakie=this.shoulderChord;if(!b(4)&&!b(5))this.shoulderChord=false;
  const arcade=this.mode==='720',transfer=arcade&&pressed('transfer');
  const input={steerVertical:clamp(Math.round(axis(1)*128),-128,127),steerAxis:clamp(Math.round(axis(0)*128),-128,127),steerLeft:!!(pressed('left')||b(14)),steerRight:!!(pressed('right')||b(15)),turn:arcade?0:x,push:pressed('kick')||b(2)||!arcade&&y<-.25,brake:pressed('hardBrake')||b(1)||!arcade&&y>.4,
   manualExit:pressed('hardBrake')||b(1),crouch:pressed('jump')||b(0),flip:pressed('flip')||trigger(7),grab:pressed('grab')||trigger(6),grind:pressed('grind')||b(3),manual:pressed('manual')||b(10)&&b(11),skid:pressed('skid')||b(4)&&b(5),fakieLeft:!suppressFakie&&(pressed('fakie')||b(4)&&!b(5)),fakie:!suppressFakie&&(pressed('fakie')||b(4)!==b(5)),nollie:pressed('nollie')||b(10)&&!b(11),
   nativeAir:!arcade,spinRate:arcade?0:undefined,absolute:arcade,balance:x,balanceY:y,roll:arcade?Math.hypot(x,y)>.22:y<-.25,transfer:arcade?transfer:y<-.25};
  const bits=(y<-.25?1:0)|(y>.25?2:0)|(x<-.3?4:0)|(x>.3?8:0);input.direction=[0,1,2,2,3,5,7,7,4,6,8,8,4,6,8,8][bits];
  if(arcade){if(attached)this.point.rebase(heading);const aim=this.point.update(x,y,heading,reference,enabled,cameraOffset,cameraRelative);if(aim!==undefined)input.aimHeading=aim;}else this.point.reset();
  return input;
 }
}
