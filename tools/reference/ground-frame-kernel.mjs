import {retailSquareRoot} from '../../dist/retail-kick.js';
const short=v=>(v<<16)>>16,cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]].map(v=>Math.floor(v/4096));
export function retailNormalize(vector){
 let v=vector.map(n=>n|0);while(v.some(n=>n< -26754||n>26754))v=v.map(n=>n>>1);
 const length=retailSquareRoot(v.reduce((sum,n)=>sum+n*n,0));return length?v.map(n=>Math.trunc((n<<12)/length)||0):[4096,0,0];
}
export function retailGroundFrame({matrix,normal,previous,counter=0,cached={}}){
 if(counter>=25){if(!cached?.front||!cached?.right||!cached?.up)throw new TypeError('Skipped native orientation requires cached FRU');return {matrix:matrix.slice(),front:cached.front.slice(),right:cached.right.slice(),up:cached.up.slice(),previous:previous.slice(),counter};}
 const up=retailNormalize(counter===24?normal:normal.map((v,i)=>previous[i]+((v-previous[i])>>2))),right=retailNormalize(cross([matrix[2],matrix[5],matrix[8]],up)),front=cross(up,right).map(short);
 return {matrix:[right[0],up[0],front[0],right[1],up[1],front[1],right[2],up[2],front[2]],front,right,up,previous:up.slice(),counter};
}
export function retailGroundContact({oldNormal,normal,counter=0,...c}){
 const same=oldNormal.every((v,i)=>short(v)===short(normal[i])),next=same?(counter+1)|0:0,n=normal.map(short);
 return {...retailGroundFrame({...c,normal:n,counter:next}),normal:n};
}
