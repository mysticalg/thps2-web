// Recovered Hangar helicopter body script: wait 95, then seven ascent stages.
export function helicopterAscent(age,delayFrames=95,fps=30,scale=1/80){
 const stages=[[25,4],[30,8],[30,12],[30,16],[30,24],[30,32],[30,48]];
 let remaining=Math.max(0,age*fps-delayFrames),height=0;
 for(const [frames,speed] of stages){const elapsed=Math.min(frames,remaining);height+=elapsed*speed*scale;remaining=Math.max(0,remaining-frames);}
 return {height,visible:age*fps<delayFrames+205,started:age*fps>delayFrames};
}
