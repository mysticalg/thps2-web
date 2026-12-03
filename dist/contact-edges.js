import {Vector3} from './vendor/three.module.js';
// A subdivided ramp can share half of an unsplit deck edge. Vertex identity
// alone loses that real connection even though the surfaces still meet.
export function sharedContactEdge(a,b,tolerance=1e-4){
 const pa=[a.a,a.b,a.c],pb=[b.a,b.b,b.c],epsilon=tolerance*tolerance,exact=pa.filter(p=>pb.some(q=>p.distanceToSquared(q)<epsilon));if(exact.length>=2)return exact.slice(0,2);
 let best=null,length=0;
 for(let i=0;i<3;i++){const start=pa[i],direction=pa[(i+1)%3].clone().sub(start),size=direction.lengthSq();if(size<epsilon)continue;
  for(let j=0;j<3;j++){const x=pb[j].clone().sub(start),y=pb[(j+1)%3].clone().sub(start);if(new Vector3().crossVectors(x,direction).lengthSq()>epsilon*size||new Vector3().crossVectors(y,direction).lengthSq()>epsilon*size)continue;const tx=x.dot(direction)/size,ty=y.dot(direction)/size,lo=Math.max(0,Math.min(tx,ty)),hi=Math.min(1,Math.max(tx,ty)),span=(hi-lo)*Math.sqrt(size);if(span>tolerance&&span>length){length=span;best=[start.clone().addScaledVector(direction,lo),start.clone().addScaledVector(direction,hi)];}}
 }
 return best||[];
}
