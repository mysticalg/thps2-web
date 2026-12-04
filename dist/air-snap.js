import {wallrideUnit} from './wallride-entry.js?v=0.2.119';
// Retail Utils_ArcCos: binary search over the original rounded cosine table.
// Its ties differ from Math.acos (notably acos(0)=1023, acos(4096)=8).
const cosine=Int16Array.from({length:1024},(_,i)=>Math.floor(4096*Math.cos(i*Math.PI/2048)+.5));
export function retailArcCos(dot){
 const negative=dot<0,a=Math.abs(dot|0);let step=256,index=512;
 while(true){const c=cosine[index];if(a<c)index+=step;else if(a===c)break;else index-=step;step>>=1;if(!step)break;}
 return negative?2048-index:index;
}
export function retailAirSnapAngle(total,angle){
 const next=Math.abs(angle)>=3&&(angle<0)!==(total<0)?angle:(total+angle)|0;return {total:next,release:next< -1024};
}
export const retailAirSnapDot=(total,dot)=>retailAirSnapAngle(total,retailArcCos(dot)-1023);
export function retailAirSnap(total,velocity,normal){
 const v=wallrideUnit(velocity),n=wallrideUnit(normal),dot=Math.floor(v.reduce((s,x,i)=>s+x*n[i],0)/4096);return retailAirSnapDot(total,dot);
}
const fixed=(v,scale)=>v.toArray().map((x,i)=>Math.round(x*scale*(i===1?-1:1)));
export const guideAirSnap=(total,velocity,normal,nativeNormal=null)=>retailAirSnap(total,fixed(velocity,4096*80/30),nativeNormal??fixed(normal,4096));
