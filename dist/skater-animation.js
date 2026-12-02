// Playback selection shared by the renderer and deterministic transition checks.
export class PushAnimation {
 constructor(){this.reset();}
 reset(){this.active=false;this.time=0;}
 update(active,dt){
  if(!active){this.reset();return false;}
  if(!this.active){this.active=true;this.time=0;return false;}
  const old=this.time;this.time+=Math.max(0,dt);
  // Ten frames of push, then foot sound on recovery frame 11 (>10 in HandleKick).
  return Math.floor((this.time-21/30)/(41/30))>Math.floor((old-21/30)/(41/30));
 }
}
export function grabTrickName(input){return input.push?'Nosegrab':input.brake?'Tailgrab':input.turn<-.3?'Melon':input.turn>.3?'Nosegrab':'Indy';}
export function landingPlayback(clips,crouching=false){
 const name=crouching?'landing-crouched':'landing',clip=clips.find(c=>c.name===name),startFrame=crouching?3:0;
 return {name,start:startFrame/clip.fps,duration:(clip.frameCount-startFrame)/clip.fps};
}
export function bailPlayback(clips,reason){
 const name=reason==='SIDEWAYS LANDING'?'bail-side':reason==='TRICK NOT LANDED'?'bail-forward':'bail';
 const clip=clips.find(c=>c.name===name)||clips.find(c=>c.name==='bail');
 return {name:clip.name,duration:clip.frameCount/clip.fps};
}
export function selectSkaterAnimation(s){
  let name='ride',time=s.clock,loop=true;
  const entering=(entry,ride,elapsed,duration)=>{
    name=elapsed<duration?entry:ride;time=elapsed<duration?elapsed:elapsed-duration;loop=elapsed>=duration;
  };
  if(s.bail>0){name=s.bailClip||'bail';time=Math.max(0,(s.bailDuration||1.1)-s.bail);loop=false;}
  else if(s.trick&&!s.grounded&&!s.grind){name=s.trick.name;time=s.trickTime;loop=false;}
  else if(s.grind){
    if(s.grindName==='50-50')entering('fifty-fifty-enter','fifty-fifty',s.grindTime,4/30);
    else if(s.grindName==='Nosegrind')entering('nose-manual-enter','nosegrind',s.grindTime,4/30);
    else if(s.grindName==='5-0')entering('manual-enter','five-oh',s.grindTime,4/30);
    else{name=s.grindName==='Boardslide'?'backside-boardslide':s.grindName==='Tailslide'?'backside-tailslide':'fifty-fifty';time=s.grindTime;}
  }
  else if(s.manual){
    const nose=s.manualClip==='nose-manual';entering(nose?'nose-manual-enter':'manual-enter',nose?'nose-manual':'manual',s.manualTime,(nose?11:9)/30);
  }
  else if(s.grounded&&s.landing>0&&(!(s.push&&Math.abs(s.speed)<22&&!s.crouching)||s.landingClip==='landing-crouched')){name=s.landingClip||'landing';time=(s.landingStart||0)+(s.landingDuration||.35)-s.landing;loop=false;}
  else if(s.crouching&&s.grounded){name='crouch';time=Math.min(19/30,s.holdTime*19/9);loop=false;}
  else if(!s.grounded&&s.ollie>0){name='ollie';time=.7-s.ollie;loop=false;}
  else if(!s.grounded){name=s.grab>0||s.holdCrouch?'air-crouched':'air';}
  else if(s.push&&Math.abs(s.speed)<22){
    const phase=(s.pushTime??s.clock)%(41/30);name=phase<10/30?'push':'push-recover';time=phase<10/30?phase:phase-10/30;loop=false;
  }
  return {name,time,loop};
}
