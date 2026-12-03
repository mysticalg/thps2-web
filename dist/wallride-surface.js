import {retailSquareRoot} from './retail-kick.js?v=0.2.96';
const dot=(a,b)=>Math.floor(a.reduce((s,v,i)=>s+v*b[i],0)/4096)|0;
const magnitude=v=>(retailSquareRoot(dot(v,v))<<6)>>8;
export function retailWallrideTransport(velocity,normal){
 const old=magnitude(velocity),d=dot(velocity,normal),projected=velocity.map((v,i)=>(v-Math.floor(d*normal[i]/4096))|0),next=magnitude(projected);
 return next>0?projected.map(v=>Math.trunc(Math.imul(v,old)/next)|0):projected;
}
export function retailWallrideSupportProbe(position,up){const start=position.map((v,i)=>(v+Math.imul(up[i],70))|0);return {start,end:start.map((v,i)=>(v-Math.imul(up[i],128))|0)};}
export function retailWallrideFrontProbe(first,last){
 const delta=last.map((v,i)=>(v-first[i])|0);if(!delta.some(Boolean))return null;
 const speed=retailSquareRoot(dot(delta,delta))<<6;
 return {start:first.slice(),end:speed<122880?first.map((v,i)=>(v+(Math.trunc(Math.imul(delta[i],30)/Math.max(2048,speed))<<12))|0):last.slice()};
}
export const wallrideSupportDecision=(hit,permission,distance)=>!hit||!permission?'exit':distance<=116?'seat':'keep-unseated';
export const wallrideSurfaceKind=(skateable,normalY)=>skateable?'ground':normalY>=3278?'bounce':'wallride';
// Normal movement queries have RecordTriggerZoneHits=0. Surface class1 is
// non-colliding, and classes2/3 are trigger-only, not solid support.
export const wallrideSolidFace=surface=>(surface&3)===0;
const fixed=(v,scale)=>v.map((x,i)=>Math.round(x*scale*(i===1?-1:1))|0),browser=v=>v.map((x,i)=>x/(80*4096)*(i===1?-1:1));
const probe=r=>r?{start:browser(r.start),end:browser(r.end)}:null;
export const wallrideSupportProbe=(position,up)=>probe(retailWallrideSupportProbe(fixed(position,80*4096),fixed(up,4096)));
export const wallrideFrontProbe=(first,last)=>probe(retailWallrideFrontProbe(fixed(first,80*4096),fixed(last,80*4096)));
export function transportWallrideVelocity(velocity,normal){
 const result=retailWallrideTransport(fixed(velocity.toArray(),4096*80/30),fixed(normal.toArray(),4096));
 velocity.fromArray(result.map((v,i)=>v*30/(80*4096)*(i===1?-1:1)));return velocity;
}
