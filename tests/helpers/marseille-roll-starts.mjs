import {World} from '../../dist/physics.js';
export function marseilleRollStarts(data,curve=null){
 const world=new World(data.collision),edges=new Map(),key=p=>p.toArray().map(v=>Math.round(v*1e5)).join(',');
 for(const face of world.faces)if(face.surface&32&&!(face.flags&192)&&face.maxY> -10&&face.maxY<12)for(const [a,b] of [[face.a,face.b],[face.b,face.c],[face.c,face.a]]){if(Math.abs(a.y-b.y)>.05||Math.min(a.y,b.y)<face.maxY-.03)continue;const k=[key(a),key(b)].sort().join('|');if(!edges.has(k))edges.set(k,[]);edges.get(k).push({face,a,b});}
 const starts=[];for(const entries of edges.values()){if(entries.length!==1)continue;const {face,a,b}=entries[0],inward=face.supportNormal.clone().setY(0).normalize(),mid=a.clone().lerp(b,.5);if(inward.lengthSq()<.9||a.distanceTo(b)<1)continue;const start=mid.clone().addScaledVector(inward,-.7),floor=world.ground(start.x,start.z,mid.y+.25,mid.y-.25);if(!floor||floor.normal.y<.95)continue;start.y=floor.y+.06;starts.push({object:face.object,mid,start,inward});}
 if(curve)for(const row of starts){row.start.fromArray(curve.map(row.start.clone().multiplyScalar(80).toArray())).multiplyScalar(1/80);row.mid.fromArray(curve.map(row.mid.clone().multiplyScalar(80).toArray())).multiplyScalar(1/80);row.inward.copy(row.mid).sub(row.start).setY(0).normalize();}
 return starts;
}
