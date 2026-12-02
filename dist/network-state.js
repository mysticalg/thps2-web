export const NETWORK_PROTOCOL=1;
export function cleanName(name){return typeof name==='string'?name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24)||'Skater':'Skater';}
export function validateSkateState(value,clipNames){
  if(!value||value.v!==NETWORK_PROTOCOL||!Number.isSafeInteger(value.seq)||value.seq<0)return null;
  const vector=(a,bound)=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=bound);
  if(!vector(value.p,1000)||!vector(value.r,100000)||!clipNames.has(value.clip)||!Number.isFinite(value.phase)||value.phase<0||value.phase>1e8)return null;
  return {v:NETWORK_PROTOCOL,seq:value.seq,p:[...value.p],r:[...value.r],clip:value.clip,phase:value.phase,loop:!!value.loop,paused:!!value.paused};
}
export function interpolateAngle(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}
