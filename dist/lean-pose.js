// Retail CalcAnimLeanFrame144f4 and HandleTruckSqueakSound17674.
export function interpolateLeanFrame(frame,target){const difference=target-frame;if(!difference)return frame;return frame+Math.sign(difference)*(Math.abs(difference)>=13?5:Math.abs(difference)>=4?3:1);}
export function truckSqueak(vx,vz,squeaked){const x=vx>>12,z=vz>>12;if(squeaked||x>=-1&&x<=1&&z>=-1&&z<=1)return {squeaked:!!squeaked,calls:[]};return {squeaked:true,calls:[{type:'sound',alias:232,volume:8192,pitch:0}]};}
export function leanPoseTick({clip=0,frame=0,lean=0,crouched=false,mirrored=false,brake=false,vertical=0,squeaked=false,vx=20000,vz=0}={}){
 const calls=[],max=brake||vertical>=31?368640:184320,eligible=clip===0||clip>=6&&clip<11;
 if(lean&&eligible){
  const regular=(lean<0)!==!!mirrored?6:7,targetClip=crouched?(regular===6?9:10):regular,limit=crouched?(targetClip===9?15:12):22,target=Math.min(limit,Math.trunc(Math.abs(Math.imul(lean,limit))/max));
  if(crouched&&clip===regular){clip=targetClip;frame=target;}
  if(clip!==targetClip)frame=0;
  if(!crouched&&mirrored&&lean>0&&frame<target)frame++;
  frame=interpolateLeanFrame(frame,target);clip=targetClip;calls.push({type:'hold',clip,frame,end:frame});
  if(crouched&&frame===limit){const sound=truckSqueak(vx,vz,squeaked);squeaked=sound.squeaked;calls.push(...sound.calls);}
 }
 if(!lean){
  if(clip===6||clip===7){clip=0;frame=0;calls.push({type:'start',clip,frame});}
  else if(clip===9||clip===10){clip=8;frame=19;calls.push({type:'range',clip,frame,end:26,loopFrom:19});}
 }
 return {clip,frame,squeaked:!!squeaked,calls};
}

export class GroundLeanPose {
 constructor(){this.reset();}
 reset(){this.clock=0;this.clip=0;this.frame=0;this.squeaked=false;this.active=false;this.controlled=false;}
 step(dt,context){
  let remaining=Math.max(0,dt);const sounds=[];
  while(remaining>1e-10){
   if(this.clock===0){
    if(context.clearSqueak)this.squeaked=false;
    const base=context.clip??0,eligible=base===0||base>=6&&base<11;
    if(context.disabled||!eligible){this.clip=base;this.frame=context.frame??0;this.active=this.controlled=false;}
    else{
     const result=leanPoseTick({...context,clip:this.controlled?this.clip:base,frame:this.controlled?this.frame:context.frame??0,squeaked:this.squeaked});
     this.clip=result.clip;this.frame=result.frame;this.squeaked=result.squeaked;this.active=[6,7,9,10].includes(this.clip);this.controlled=true;sounds.push(...result.calls.filter(c=>c.type==='sound'));
    }
   }
   const span=Math.min(remaining,1/30-this.clock);this.clock+=span;remaining-=span;if(this.clock+1e-10>=1/30)this.clock=0;
  }
  return sounds;
 }
 get playback(){return this.active?{name:'clip-'+this.clip,time:this.frame/30,loop:false,rate:0}:null;}
}
