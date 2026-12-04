import {SCALE} from './physics.js?v=0.2.129';
import {Vector3,Triangle,Ray} from './vendor/three.module.js';
import {CareerGapProgress} from './career-gaps.js?v=0.2.129';

// Swept board/body contact with the original script object's bounds. Inputs are world units.
export function crossesBox(from,to,bounds,radius=.35,height=1.5){
  let lo=0,hi=1;
  for(let axis=0;axis<3;axis++){
    const min=bounds[0][axis]*SCALE-radius-(axis===1?height:0),max=bounds[1][axis]*SCALE+radius;
    const delta=to[axis]-from[axis];
    if(Math.abs(delta)<1e-8){if(from[axis]<min||from[axis]>max)return false;continue;}
    let a=(min-from[axis])/delta,b=(max-from[axis])/delta;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return false;
  }
  return true;
}

export class HangarRules {
  constructor(data,faces,options={}){
    this.data=data;this.polygons=new Map();
    for(const face of faces){if(!this.polygons.has(face.object))this.polygons.set(face.object,[]);this.polygons.get(face.object).push(new Triangle(...['a','b','c'].map(k=>new Vector3(...face[k]).multiplyScalar(SCALE))));}
    this.reset();
    if(data.gapDefinitions){this.career=new CareerGapProgress(data.gapDefinitions.map(d=>({...d,flags:d.metadata})),{requiredTrick:data.mechanisms.goalConditions.nosegrindTrickName,...options});this.landedGaps=new Set(this.career.generic);}
  }
  gapContact(objects,from,to,oneSided=false){
    if(!objects.some(object=>crossesBox(from,to,object.bounds,.2,.2)))return false;
    const start=new Vector3(...from),end=new Vector3(...to),direction=end.clone().sub(start),distance=direction.length();
    const ray=new Ray(start,direction.clone().normalize()),hit=new Vector3(),nearest=new Vector3();
    for(const object of objects){
      if(!crossesBox(from,to,object.bounds,.2,.2))continue;
      for(const triangle of this.polygons.get(object.object)||[]){
        if(distance>1e-8&&ray.intersectTriangle(triangle.a,triangle.b,triangle.c,oneSided,hit)&&hit.distanceTo(start)<=distance+.001)return true;
        // Board volume can touch a trigger while moving parallel to its plane.
        if(!oneSided){triangle.closestPointToPoint(end,nearest);if(nearest.distanceTo(end)<.2)return true;}
      }
    }
    return false;
  }
  reset(){this.time=0;this.barrels=new Set();this.mechanisms=new Map();this.activeGaps=new Map();this.pendingGaps=new Set();this.landedGaps=new Set();this.cooldowns=new Map();this.events=[];if(this.career){this.career.resetRun();this.landedGaps=new Set(this.career.generic);}}
  clearAttempt(){this.activeGaps.clear();this.pendingGaps.clear();this.career?.abandon();}
  careerEvents(){for(const kind of this.career.events.splice(0))this.events.push({type:'goal',id:kind===2?'hangtime':'nosegrind'});}
  bank(names=[]){this.pendingGaps.clear();this.career.bank(names);this.careerEvents();}
  step(dt,state){
    this.time+=dt;const {from,to,speed,grounded,grinding,grindName,input}=state;
    for(const cluster of this.data.barrelClusters){
      if(this.barrels.has(cluster.triggerNode)||Math.abs(speed)<1.5)continue;
      if(cluster.objects.some(o=>crossesBox(from,to,o.bounds,.7,2.1))){
        this.barrels.add(cluster.triggerNode);this.events.push({type:'barrel',cluster,count:this.barrels.size});
        if(this.barrels.size===5)this.events.push({type:'goal',id:'barrels'});
      }
    }
    for(const name of ['helicopter','windTunnel']){
      const mechanism=this.data.mechanisms[name];
      if(this.mechanisms.has(name))continue;
      if(grinding&&mechanism.triggerObjects.some(o=>crossesBox(from,to,o.bounds,.7,.25))){
        this.mechanisms.set(name,this.time);this.events.push({type:'mechanism',name,mechanism});
      }
    }
    for(const gap of this.data.gaps){
      const isGrind=gap.gapId===this.data.mechanisms.goalConditions.nosegrindGapId;
      if(isGrind?!grinding:grounded||grinding)continue;
      if((this.cooldowns.get(gap.gapId)||0)>this.time)continue;
      if(!this.gapContact(gap.sourceObjects,from,to))continue;
      const active=this.activeGaps.get(gap.gapId);
      if(active&&active.sourceHash===gap.targetHash){
        this.activeGaps.delete(gap.gapId);this.cooldowns.set(gap.gapId,this.time+1);
        this.pendingGaps.add(gap.gapId);
        const before=this.career.generic.size;this.career.record(gap.gapId);this.landedGaps=new Set(this.career.generic);this.careerEvents();if(this.career.generic.size!==before)this.events.push({type:'career-progress'});
        this.events.push({type:'gap',gap,lock:isGrind?2:0},{type:'sound',alias:161,volume:8192,pitch:0});
      }else if(!active||active.sourceHash!==gap.sourceHash){
        this.activeGaps.set(gap.gapId,{sourceHash:gap.sourceHash,time:this.time,grindName});
      }
    }
    for(const [id,active] of this.activeGaps)if(this.time-active.time>8)this.activeGaps.delete(id);
    if(grounded&&!grinding)this.activeGaps.clear();
  }
}

export class FreeSkateRules {
  constructor(){this.reset();}
  reset(){this.time=0;this.events=[];this.barrels=new Set();this.landedGaps=new Set();this.mechanisms=new Map();}
  step(dt){this.time+=dt;}
  bank(){}
  clearAttempt(){}
}
