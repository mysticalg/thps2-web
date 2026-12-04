import {Vector3} from './vendor/three.module.js';
import {approachFrame} from './lip-tricks.js?v=0.2.125';
import {AirTrickScript} from './trick-script.js?v=0.2.125';
export function classifyGrind({frontDot=0,rightDot=0,sideDot=0,mirrored=false,ledge=0,railDirection=1}){
 const parallel=Math.abs(rightDot)<2867,railBackwards=parallel?frontDot>0:(mirrored?-rightDot:rightDot)<0,rightOfRail=sideDot>0;
 return {parallel,railBackwards,rightOfRail,railMirrored:!!mirrored,frontSide:rightOfRail!==!!mirrored,ledge,badLedge:!!ledge&&!!((ledge>>1)^Number(rightOfRail)^((-railDirection+1)>>1))};
}
export function grindTableIndex(context,direction=0){return Number(context.rightOfRail)+2*Number(context.parallel)+4*Number(context.railBackwards)+8*Number(context.railMirrored)+16*direction;}
export function tableContext(index){const bits=index&15;return {rightOfRail:!!(bits&1),parallel:!!(bits&2),railBackwards:!!(bits&4),railMirrored:!!(bits&8),mirrored:!!(bits&8),frontSide:!!(bits&1)!==!!(bits&8),ledge:0,badLedge:false,onRail:true,state:4};}
export function railGrindContext(physics,world){
 const g=physics.grind,entry=g.entry??{heading:physics.heading,position:physics.position.toArray(),ground:physics.position.toArray(),mirrored:physics.stanceMirrored};
 const raw=g.rail.b.clone().sub(g.rail.a).normalize(),direction=raw.clone().multiplyScalar(g.sign),{front:forward,right}=approachFrame({...entry,normal:entry.normal??[0,1,0]});
 const approach=new Vector3(...entry.ground),delta=new Vector3(...entry.position).sub(approach),side=new Vector3(delta.z,0,-delta.x);
 const sideVector=new Vector3(raw.z,0,-raw.x),mid=g.rail.a.clone().lerp(g.rail.b,.25);let ledge=0;
 const hit=(offset,height)=>{const p=mid.clone().addScaledVector(sideVector,offset),from=p.y+10/80;return !!world.ground(p.x,p.z,from,from-height);};
 const left=hit(-20/80,30/80),rightHit=hit(20/80,30/80);
 if(left||rightHit)ledge=left?1:2;else{const a=hit(-5/80,15/80),b=hit(5/80,15/80);if(a!==b)ledge=a?1:2;}
 return {...classifyGrind({frontDot:Math.round(-direction.dot(forward)*4096),rightDot:Math.round(direction.dot(right)*4096),sideDot:direction.dot(side),mirrored:entry.mirrored,ledge,railDirection:g.sign}),onRail:true,state:4,mirrored:!!physics.stanceMirrored};
}
export function standardGrindCatalog(bank,clips){
 const rows=[],seen=new Set();
 for(let index=0;index<bank.grindTable.length;index++){
  const vm=new AirTrickScript(bank,clips,{random:()=>0});vm.start({kind:'grind',script:bank.grindTable[index],action:'grind'},tableContext(index));
  for(let i=0;!vm.name&&vm.active&&i<120;i++)vm.advance(1/30);
  if(!vm.name)throw Error('Unnamed original grind entry '+index);
  if(seen.has(vm.name))continue;seen.add(vm.name);
  rows.push({name:vm.name,kind:'grind',script:bank.grindTable[index],tableIndex:index,buttons:index>=144?[Math.floor(index/16)-8,Math.floor(index/16)-8,12]:[],flags:0,special:false,automatic:true});
 }
 return rows;
}
