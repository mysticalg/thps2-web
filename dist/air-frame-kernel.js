// Retail HandleSpin80015464 and DoInAirPhysics80019c28.
// These kernels use native Y-down,4096-unit row-major matrices and raw positions.
export function retailAirPitchInput({state=1,axis=0,up=false,down=false,flip=false,grab=false,timeScale=256}={}){
 if(state!==1||flip||grab)return 0;
 axis=(axis<<24)>>24;const angle=Math.imul(timeScale,20)>>8;
 return down||axis>=41?angle:up||axis< -40?-angle:0;
}
const sine=angle=>{const value=4096*Math.sin((angle&4095)*Math.PI/2048);return (Math.sign(value)*Math.floor(Math.abs(value)+.5))||0;};
export function retailRotationX(angle){const s=sine(angle),c=sine(angle+1024);return [4096,0,0,0,c,-s||0,0,s,c];}
const short=value=>(value<<16)>>16;
export function retailMatrixMultiply(a,b){
 const out=Array(9);
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const v=Math.floor((a[row*3]*b[col]+a[row*3+1]*b[3+col]+a[row*3+2]*b[6+col])/4096);
  out[row*3+col]=short(Math.max(-32768,Math.min(32767,v)));
 }
 return out;
}
export function retailAirPitch({matrix,angle,position}){
 if(!angle)return {matrix:matrix.slice(),position:position.slice()};
 const next=retailMatrixMultiply(matrix,retailRotationX(angle));
 if(next[4]>0)return {matrix:matrix.slice(),position:position.slice()};
 return {matrix:next,position:position.map((v,i)=>(v+70*(matrix[i*3+1]-next[i*3+1]))|0)};
}

export function retailRotationZ(angle){const s=sine(angle),c=sine(angle+1024);return [c,-s||0,0,s,c,0,0,0,4096];}
export function retailAirUpright({matrix,front=[matrix[2],matrix[5],matrix[8]],up=[matrix[1],matrix[4],matrix[7]]}){
 const dot=Math.floor((up[0]*short(front[2])-up[2]*short(front[0]))/4096)|0,angle=dot>=42?11:dot< -41?-11:0;
 const next=angle?retailMatrixMultiply(matrix,retailRotationZ(angle)):matrix.slice();
 return {matrix:next,front:[next[2],next[5],next[8]],up:[next[1],next[4],next[7]],dot};
}

export function retailRotationY(angle){const s=sine(angle),c=sine(angle+1024);return [c,0,s,0,4096,0,-s||0,0,c];}
