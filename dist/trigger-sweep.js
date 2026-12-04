import {retailSquareRoot} from './retail-kick.js?v=0.2.124';
// Retail CheckForTriggers8001e9f4. CalcUnit squares the signed16 integer
// source components in GTE, then divides the original fixed-point vector by
// the retail integer square root. Extending by a normalized float changes
// short/negative movements and misses the original16-unit backward probe.
export function retailTriggerSweep(first,last){
 const delta=last.map((v,i)=>(v-first[i])|0);if(!delta.some(Boolean))return null;
 const ir=delta.map(v=>(v>>12)<<16>>16),squared=ir.reduce((n,v)=>n+v*v,0)>>>0,length=retailSquareRoot(squared),unit=delta.map(v=>length?Math.trunc(v/length):0);
 return {start:first.map((v,i)=>(v-Math.imul(unit[i],16))|0),end:last.slice(),unit};
}
const fixed=(point)=>point.map((v,i)=>Math.round(v*80*4096*(i===1?-1:1))|0);
const browser=(point)=>point.map((v,i)=>v/(80*4096)*(i===1?-1:1));
export function triggerSweep(from,to){const probe=retailTriggerSweep(fixed(from),fixed(to));return probe?{from:browser(probe.start),to:browser(probe.end)}:null;}
