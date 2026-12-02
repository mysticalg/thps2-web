import {Vector3} from './vendor/three.module.js';
const enabled=(n,players)=>!((n.flags>>4)&3)||!!(((n.flags>>4)&3)&players);
// Retail Rail_NextNode chooses the LAST enabled rail link, not every link.
export function railNextNodes(rows,players=1){
 const nodes=new Map(rows.map(n=>[n.id,n])),next=new Map();
 for(const n of rows){
  let last=0;
  for(const id of n.links){const target=nodes.get(id);if(target&&enabled(target,players)&&!(target.flags&0x8000))last=id;}
  next.set(n.id,last);
 }
 return next;
}
export function buildRailSegments(rows,players=1){
 const sorted=[...rows].sort((a,b)=>a.id-b.id),nodes=new Map(sorted.map(n=>[n.id,n])),next=railNextNodes(sorted,players),prev=new Map(),processed=new Set(),rails=[];
 for(const n of sorted)if(enabled(n,players)&&next.get(n.id))prev.set(next.get(n.id),n.id);
 for(const n of sorted){
  if(!enabled(n,players)||processed.has(n.id))continue;
  let first=n.id;const backwards=new Set();
  while(!(nodes.get(first).flags&0x8000)&&prev.has(first)){
   const before=prev.get(first);if(before===n.id){first=n.id;break;}
   if(backwards.has(before))break;backwards.add(before);first=before;
  }
  const type=(nodes.get(first).flags||0)&15,visited=new Set();let id=first;
  while(id&&!visited.has(id)){
   visited.add(id);processed.add(id);const target=next.get(id);if(!target)break;
   const a=new Vector3(...nodes.get(id).position).multiplyScalar(1/80),b=new Vector3(...nodes.get(target).position).multiplyScalar(1/80);
   if(a.distanceTo(b)>=.2)rails.push({a,b,id:[id,target].sort((a,b)=>a-b).join(':'),chain:first,type});
   id=target;
  }
 }
 return rails;
}
