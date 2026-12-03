// Research reference for retail1d180. Not loaded by the browser game.
import {retailSquareRoot} from '../dist/retail-kick.js';
const identity=[4096,0,0,0,4096,0,0,0,4096];
export function rotationY(angle){const a=(angle&4095)*Math.PI/2048,s=Math.round(4096*Math.sin(a)),c=Math.round(4096*Math.cos(a));return [c,0,s,0,4096,0,-s,0,c].map(v=>v||0);}
export function multiplyMatrix(a,b){const m=[];for(let row=0;row<3;row++)for(let col=0;col<3;col++)m.push(Math.max(-32768,Math.min(32767,Math.floor((a[row*3]*b[col]+a[row*3+1]*b[3+col]+a[row*3+2]*b[6+col])/4096))));return m;}
const dot=(a,b)=>Number(BigInt.asIntN(32,(BigInt(a[0])*BigInt(b[0])+BigInt(a[1])*BigInt(b[1])+BigInt(a[2])*BigInt(b[2]))>>12n));
export function rotateHeadingAndVelocity({velocity,angle,matrix=identity,old=matrix,rotate=true,slip=0,bailing=false}){
 let m=matrix.slice(),v=velocity.slice();
 if(angle!==0&&!bailing){
  m=multiplyMatrix(m,rotationY(angle));
  if(rotate){
   const oldMag=(retailSquareRoot(dot(v,v))<<6)>>8,transpose=[old[0],old[3],old[6],old[1],old[4],old[7],old[2],old[5],old[8]],r=multiplyMatrix(old,multiplyMatrix(transpose,rotationY(angle-slip)));
   v=[dot(r.slice(0,3),v),dot(r.slice(3,6),v),dot(r.slice(6,9),v)];const newMag=(retailSquareRoot(dot(v,v))<<6)>>8;
   if(newMag>0)v=v.map(n=>Math.trunc(Math.imul(n,oldMag)/newMag)||0);
  }
 }
 return {matrix:m,velocity:v,front:[m[2],m[5],m[8]]};
}
