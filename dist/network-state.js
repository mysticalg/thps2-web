import {PARK_IDS} from './parks.js?v=0.2.125';
import {grabHoldFrame} from './skater-animation.js?v=0.2.125';
import {CHARACTER_IDS} from './characters.js?v=0.2.125';
export const NETWORK_PROTOCOL=1;
export function cleanName(name){return typeof name==='string'?name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24)||'Skater':'Skater';}
export function validateSkateState(value,clipNames,{positionLimit=1000}={}){
  if(!value||value.v!==NETWORK_PROTOCOL||!Number.isSafeInteger(value.seq)||value.seq<0)return null;
  if(value.map!==undefined&&!PARK_IDS.has(value.map)||value.mode!==undefined&&!['free','session'].includes(value.mode))return null;
  const vector=(a,bound)=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=bound);
  if(!vector(value.p,Math.min(2048,positionLimit))||!vector(value.r,100000)||!clipNames.has(value.clip)||!Number.isFinite(value.phase)||value.phase<0||value.phase>1e8)return null;
  if(value.feet!==undefined&&!vector(value.feet,Math.min(2048,positionLimit)))return null;
  if(value.rate!==undefined&&(!Number.isFinite(value.rate)||Math.abs(value.rate)>4)||value.holdTime!==undefined&&(!Number.isFinite(value.holdTime)||value.holdTime<0||value.holdTime>1e8))return null;
  if(value.character!==undefined&&!CHARACTER_IDS.has(value.character)||value.mirrored!==undefined&&typeof value.mirrored!=='boolean')return null;
  if(value.boardHidden!==undefined&&typeof value.boardHidden!=='boolean')return null;
  if(value.range!==undefined&&(!Array.isArray(value.range)||value.range.length!==2||!value.range.every(n=>Number.isFinite(n)&&n>=0&&n<=1000)||value.range[1]<value.range[0]))return null;
  return {v:NETWORK_PROTOCOL,seq:value.seq,...(value.boardHidden===undefined?{}:{boardHidden:value.boardHidden}),...(value.feet===undefined?{}:{feet:[...value.feet]}),...(value.map===undefined?{}:{map:value.map}),...(value.mode===undefined?{}:{mode:value.mode}),p:[...value.p],r:[...value.r],clip:value.clip,phase:value.phase,loop:!!value.loop,paused:!!value.paused,...(value.rate===undefined?{}:{rate:value.rate}),...(value.holdTime===undefined?{}:{holdTime:value.holdTime}),...(value.character===undefined?{}:{character:value.character}),...(value.mirrored===undefined?{}:{mirrored:value.mirrored}),...(value.range===undefined?{}:{range:[...value.range]})};
}
export function remoteAnimationTime(state,clip,age){
 const dt=state.paused?0:Math.min(.2,Math.max(0,age));
 if(state.range){const [lo,hi]=state.range,width=hi-lo;if(!width)return lo;const offset=((state.phase+dt*(state.rate??1)-lo)%(2*width)+2*width)%(2*width);return lo+(offset<=width?offset:2*width-offset);}
 if(state.holdTime!==undefined&&clip.grab)return grabHoldFrame(clip,state.holdTime+dt)/clip.fps;
 return Math.max(0,state.phase+dt*(state.rate??1));
}
export function interpolateAngle(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}
