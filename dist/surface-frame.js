import {wallrideUnit} from './wallride-entry.js?v=0.2.152';
const short=v=>(v<<16)>>16;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]].map(v=>Math.floor(v/4096)|0);
// Retail OrientToNormal8001e27c. Inputs are native Y-down fixed-point values.
export function retailOrientToNormal({matrix,normal,oldNormal,sameNormal=0,front=[matrix[2],matrix[5],matrix[8]],right=[matrix[0],matrix[3],matrix[6]],up=[matrix[1],matrix[4],matrix[7]]}){
 if(sameNormal>=25)return {matrix:matrix.slice(),front:front.slice(),right:right.slice(),up:up.slice(),oldNormal:oldNormal.slice(),sameNormal};
 const target=normal.map(short),next=wallrideUnit(sameNormal===24?target:oldNormal.map((v,i)=>(v+((target[i]-v)>>2))|0)),x=wallrideUnit(cross([matrix[2],matrix[5],matrix[8]].map(short),next.map(short))),z=cross(next.map(short),x.map(short)),m=[];
 for(let row=0;row<3;row++)m.push(short(x[row]),short(next[row]),short(z[row]));
 return {matrix:m,front:[m[2],m[5],m[8]],right:[m[0],m[3],m[6]],up:[m[1],m[4],m[7]],oldNormal:next,sameNormal};
}
export function retailSurfaceContact(input){const normal=input.normal.map(short),previous=input.previousNormal.map(short),sameNormal=normal.every((v,i)=>v===previous[i])?((input.sameNormal??0)+1)|0:0;return {...retailOrientToNormal({...input,normal,sameNormal}),normal};}
