import {SCALE} from './physics.js';
export function samplePose(clip,time,loop=true){
  const frame=loop?Math.max(0,time)*clip.fps:Math.min(Math.max(0,time)*clip.fps,clip.frames.length-1);
  const i=Math.floor(frame)%clip.frames.length,j=loop?(i+1)%clip.frames.length:Math.min(i+1,clip.frames.length-1),t=frame-Math.floor(frame);
  return clip.frames[i].map((a,b)=>a.map((v,k)=>v+(clip.frames[j][b][k]-v)*t));
}
export function skinSkater(meshes,rigData,pose){
  for(let m=0;m<meshes.length;m++){
    const rig=rigData.meshes[m],attribute=meshes[m].geometry.attributes.position,out=attribute.array;
    for(let v=0;v<rig.joints.length;v++){
      const a=pose[rig.joints[v]],q=v*3,x=rig.localPositions[q],y=rig.localPositions[q+1],z=rig.localPositions[q+2];
      out[q]=(a[0]*x+a[1]*y+a[2]*z+a[9])*SCALE;
      out[q+1]=(a[3]*x+a[4]*y+a[5]*z+a[10])*SCALE;
      out[q+2]=(a[6]*x+a[7]*y+a[8]*z+a[11])*SCALE;
    }
    attribute.needsUpdate=true;
  }
}
