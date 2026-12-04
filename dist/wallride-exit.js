// Retail ChangePhysicsState800115dc..8001172c. Native Y-down FRU.
export function retailWallrideExit({matrix,animation,flags=0,oldState=5,newState=1}){
 let right=[matrix[0],matrix[3],matrix[6]],up=[matrix[1],matrix[4],matrix[7]];const front=[matrix[2],matrix[5],matrix[8]];
 if(oldState===5&&newState===1){if((animation===35)!==!!(flags&2))[right,up]=[up,right.map(v=>(-v)|0)];else [right,up]=[up.map(v=>(-v)|0),right];}
 return {matrix:right.flatMap((_,i)=>[right[i],up[i],front[i]]).map(v=>(v<<16)>>16),front,right,up};
}
