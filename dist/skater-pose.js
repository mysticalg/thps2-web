import {SCALE} from './physics.js?v=0.2.150';
import {Matrix4,Quaternion} from './vendor/three.module.js';
const rotation=new Matrix4(),qa=new Quaternion(),qb=new Quaternion();
function readRotation(a,q){
  rotation.set(a[0],a[1],a[2],0,a[3],a[4],a[5],0,a[6],a[7],a[8],0,0,0,0,1);
  return q.setFromRotationMatrix(rotation).normalize();
}
export function blendPose(from,to,t){
  t=Math.max(0,Math.min(1,t));
  if(t===0||t===1)return (t===0?from:to).map(a=>a.slice());
  return from.map((a,b)=>{
    const next=to[b];readRotation(a,qa);readRotation(next,qb);qa.slerp(qb,t);
    rotation.makeRotationFromQuaternion(qa);const e=rotation.elements;
    return [e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10],
      a[9]+(next[9]-a[9])*t,a[10]+(next[10]-a[10])*t,a[11]+(next[11]-a[11])*t];
  });
}
export function animationFrame(clip,time,loop=true){
  const frames=Math.max(0,time)*clip.fps,p=loop&&clip.playback;
  if(p){
    const entry=p.entryEnd-p.start;
    if(frames<entry)return p.start+frames;
    const width=Math.abs(p.holdTo-p.holdFrom);
    if(!width)return p.holdFrom;
    const phase=((frames-entry)*p.holdRate)%(2*width);
    return p.holdFrom+Math.sign(p.holdTo-p.holdFrom)*(phase<=width?phase:2*width-phase);
  }
  return loop?frames%clip.frames.length:Math.min(frames,clip.frames.length-1);
}
export function samplePose(clip,time,loop=true){
  const frame=animationFrame(clip,time,loop);
  const i=Math.floor(frame)%clip.frames.length,j=loop?(i+1)%clip.frames.length:Math.min(i+1,clip.frames.length-1),t=frame-Math.floor(frame);
  return blendPose(clip.frames[i],clip.frames[j],t);
}
export function skinSkater(meshes,rigData,pose){
  for(let m=0;m<meshes.length;m++){
    const rig=rigData.meshes[m],attribute=meshes[m].geometry.attributes.position,out=attribute.array;
    for(let v=0;v<rig.joints.length;v++){
      const q=v*3;
      if(rig.skinData){const data=rig.skinData;out[q]=out[q+1]=out[q+2]=0;for(let i=rig.skinOffsets[v];i<rig.skinOffsets[v+1];i+=5){const a=pose[data[i]],w=data[i+1],x=data[i+2],y=data[i+3],z=data[i+4];out[q]+=(a[0]*x+a[1]*y+a[2]*z+a[9]*w)*SCALE;out[q+1]+=(a[3]*x+a[4]*y+a[5]*z+a[10]*w)*SCALE;out[q+2]+=(a[6]*x+a[7]*y+a[8]*z+a[11]*w)*SCALE;}continue;}
      const a=pose[rig.joints[v]],x=rig.localPositions[q],y=rig.localPositions[q+1],z=rig.localPositions[q+2];
      out[q]=(a[0]*x+a[1]*y+a[2]*z+a[9])*SCALE;
      out[q+1]=(a[3]*x+a[4]*y+a[5]*z+a[10])*SCALE;
      out[q+2]=(a[6]*x+a[7]*y+a[8]*z+a[11])*SCALE;
    }
    attribute.needsUpdate=true;if(meshes[m].material?.userData?.skaterSelfShadow)meshes[m].geometry.computeVertexNormals();
  }
  if(rigData.smoothNormalCount){
    const sums=new Float64Array(rigData.smoothNormalCount*3);
    for(let m=0;m<meshes.length;m++){const ids=rigData.meshes[m].smoothIds,n=meshes[m].geometry.attributes.normal;if(!ids||!n)continue;for(let v=0;v<ids.length;v++){const j=ids[v]*3,q=v*3;sums[j]+=n.array[q];sums[j+1]+=n.array[q+1];sums[j+2]+=n.array[q+2];}}
    for(let i=0;i<sums.length;i+=3){const length=Math.hypot(sums[i],sums[i+1],sums[i+2])||1;sums[i]/=length;sums[i+1]/=length;sums[i+2]/=length;}
    for(let m=0;m<meshes.length;m++){const ids=rigData.meshes[m].smoothIds,n=meshes[m].geometry.attributes.normal;if(!ids||!n)continue;for(let v=0;v<ids.length;v++){const j=ids[v]*3,q=v*3;n.array[q]=sums[j];n.array[q+1]=sums[j+1];n.array[q+2]=sums[j+2];}n.needsUpdate=true;}
  }
}
