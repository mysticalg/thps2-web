import {retailSquareRoot} from './retail-kick.js?v=0.2.128';
const short=n=>(n<<16)>>16,sub=(a,b)=>a.map((v,i)=>(v-b[i])|0),shift=(a,n)=>a.map(v=>v>>n),dot=(a,b)=>Math.floor(a.reduce((n,v,i)=>n+v*b[i],0)/4096)|0;
const cross=(a,b)=>[Math.imul(short(a[1]),short(b[2]))-Math.imul(short(a[2]),short(b[1])),Math.imul(short(a[2]),short(b[0]))-Math.imul(short(a[0]),short(b[2])),Math.imul(short(a[0]),short(b[1]))-Math.imul(short(a[1]),short(b[0]))].map(v=>v|0);
const squared=a=>a.reduce((n,v)=>(n+Math.imul(short(v),short(v)))|0,0),safe=a=>a.every(v=>Math.abs(v)<=0x6882);
export function retailNormalize(vector){let v=vector.slice();while(!safe(v))v=shift(v,1);const length=retailSquareRoot(squared(v));return length?v.map(x=>Math.trunc((x<<12)/length)|0):[4096,0,0];}
// Retail8008ea18: parameters refer to the two infinite lines, then clamp
// independently. Its integer/parallel behavior differs from a float segment solver.
export function retailSegmentClosest(a,b,c,d){
 const u=shift(sub(b,a),12),v=shift(sub(d,c),12),delta=shift(sub(a,c),12);let n=cross(u,v),scale=0;
 while(!safe(n)){n=shift(n,1);scale++;}const norm=squared(n);
 const point=(start,end,direction,other)=>{let q=shift(cross(other,delta),scale),extra=0;while(!safe(q)){q=shift(q,1);extra++;}const axis=shift(n,extra),den=norm>>(extra*2),num=axis.reduce((sum,x,i)=>(sum+Math.imul(short(x),short(q[i])))|0,0);
  if(num<0)return {p:start.slice(),t:0};if(num>=den)return {p:end.slice(),t:4096};
  const t=Math.trunc(den>0xfffff?num/(den>>12):(num<<12)/den)|0,p=start.map((x,i)=>(((x>>12)+Math.floor(short(direction[i])*short(t)/4096))<<12)|0);return {p,t};
 };
 const first=point(a,b,u,v),second=point(c,d,v,u);return {distance:retailSquareRoot(squared(shift(sub(first.p,second.p),12))),p:first.p,q:second.p,s:first.t,t:second.t};
}
export function retailRailAdmission({distance,velocity,front=[0,0,-4096],a=[-819200,0,0],b=[819200,0,0],point=[0,0,0],position=[0,-4096,0],state=1,dontStick=0,best=100000000,connected=false}){
 const angle=dot(retailNormalize([velocity[0],0,velocity[2]]),retailNormalize([b[0]-a[0],0,b[2]-a[2]])),alignment=Math.abs(angle),cost=Math.imul(distance,4146-alignment),reach=Math.trunc(Math.imul(distance,8192-alignment)/4096),out={accepted:false,angle,catchDistance:null,rank:null,best,stick:0,dontStick,direction:0};
 if(cost>=best)return out;out.catchDistance=reach;out.rank=cost;if((state===0||state===2)&&position[1]>=point[1])return out;
 if(reach>=101){out.best=cost;return out;}if(alignment>=3501&&dontStick===1)out.dontStick=0;
 const direction=retailNormalize(sub(b,a));let travel=dot(direction,velocity);if(Math.abs(travel)<4096)travel=-dot(direction,front);out.direction=travel>0?-1:1;
 const end=travel>0?b:a;if(point.every((x,i)=>x===end[i])&&!connected)return out;
 out.accepted=true;out.stick=1;out.best=cost;return out;
}
export function retailRailInitial({held=true,onRail=false,bail=false,inhibit=false}){return {allowed:!!held&&!onRail&&!bail&&!inhibit,inhibit:held?Number(inhibit):0};}
export function retailRailTimer({held=true,onRail=0,bail=0,inhibit=0,dontStick=0,sameRail=0,pending=1,state=1,velocityY=0}){
 const out={allowed:false,dontStick,sameRail:sameRail?sameRail-1:0,onRail,pending};
 if(dontStick>0){out.dontStick--;out.onRail=0;out.pending=0;return out;}
 if(!held||bail||inhibit||state===2&&velocityY>0||!pending||onRail){out.pending=0;return out;}out.allowed=true;out.dontStick=0;return out;
}
export const railChainKey=r=>r.chain??r.id??[...r.a.toArray(),...r.b.toArray()].join(',');
export class RailCatchClock {
 constructor(){this.reset();}
 reset(){this.clock=.5;this.dontStick=0;this.sameRail=0;this.chain=null;this.queryDont=0;this.querySame=0;}
 step(dt){this.clock+=dt*60;let ticks=Math.floor(this.clock+1e-9);this.clock-=ticks;while(ticks--){this.queryDont=this.dontStick;this.querySame=this.sameRail;this.dontStick=Math.max(0,this.dontStick-1);this.sameRail=Math.max(0,this.sameRail-1);}}
 leave(rail,sameFrames=15){this.delay();this.sameRail=this.querySame=sameFrames;this.chain=railChainKey(rail);}
 delay(){this.dontStick=this.queryDont=5;}
}
const fixed=v=>v.map((x,i)=>Math.round(x*80*4096*(i===1?-1:1))|0),geometry=new WeakMap(),indices=new WeakMap();
function railGeometry(rail){
 let row=geometry.get(rail);if(row&&rail.a.x===row.values[0]&&rail.a.y===row.values[1]&&rail.a.z===row.values[2]&&rail.b.x===row.values[3]&&rail.b.y===row.values[4]&&rail.b.z===row.values[5])return row;const values=[...rail.a.toArray(),...rail.b.toArray()];
 const a=fixed(values.slice(0,3)),b=fixed(values.slice(3)),length=rail.a.distanceTo(rail.b);row={rail,values,a,b,length,aKey:a.join(','),bKey:b.join(','),min:a.map((v,i)=>Math.min(v,b[i])),max:a.map((v,i)=>Math.max(v,b[i]))};geometry.set(rail,row);return row;
}
function railIndex(rails){
 const cached=indices.get(rails);if(cached&&rails.length===cached.rows.length&&rails.every((r,i)=>r===cached.rows[i].rail&&railGeometry(r)===cached.rows[i]&&railChainKey(r)===cached.keys[i]))return cached;const rows=rails.map(railGeometry),keys=rails.map(railChainKey);
 const links=new Map(),chains=new Map();for(let i=0;i<rows.length;i++){const key=keys[i];if(!chains.has(key))chains.set(key,[]);chains.get(key).push(rows[i]);links.set(rows[i].rail,{});}
 for(const chain of chains.values())for(let i=0;i<chain.length;i++){const row=chain[i],next=chain[(i+1)%chain.length];if(row!==next&&row.bKey===next.aKey){links.get(row.rail).next=true;links.get(next.rail).previous=true;}}
 const index={rows,keys,links};indices.set(rails,index);return index;
}
function boundedRailContact(from,to,rail){
 const u=to.clone().sub(from),v=rail.b.clone().sub(rail.a),w=from.clone().sub(rail.a),a=u.lengthSq(),b=u.dot(v),c=v.lengthSq(),d=u.dot(w),e=v.dot(w),den=a*c-b*b,clamp=x=>Math.max(0,Math.min(1,x));let s=0,t=0;
 if(a<1e-16)t=c?clamp(e/c):0;else if(c<1e-16)s=clamp(-d/a);else{s=den>1e-16?clamp((b*e-c*d)/den):0;t=(b*s+e)/c;if(t<0){t=0;s=clamp(-d/a);}else if(t>1){t=1;s=clamp((b-d)/a);}}
 const p=from.clone().addScaledVector(u,s),q=rail.a.clone().addScaledVector(v,t);return {p:fixed(p.toArray()),q:fixed(q.toArray()),s:Math.round(s*4096),t:Math.round(t*4096),browserT:t,distance:retailSquareRoot(Math.floor(p.distanceToSquared(q)*6400))};
}
// Browser adapter: source query coordinates are the body, not the wheel seat.
// Geometry/index caches are shared, but no per-skater timers or choices are cached.
export function findRailContact(rails,{from,to,velocity,front,state=1,dontStick=0,sameRail=0,chain=null}){
 const first=fixed(from.toArray()),last=fixed(to.toArray()),vel=fixed(velocity.toArray().map(x=>x/30)),facing=fixed(front.toArray().map(x=>-x/80)),min=first.map((x,i)=>Math.min(x,last[i])-409600),max=first.map((x,i)=>Math.max(x,last[i])+409600),index=railIndex(rails);let best=100000000,contact=null,queries=0,timer=dontStick;
 for(const row of index.rows){
  if(row.length<1e-6||sameRail>0&&chain===railChainKey(row.rail)||row.min.some((x,i)=>x>max[i]||row.max[i]<min[i]))continue;
  // The native infinite-line parameters clamp independently. A short120Hz
  // path can therefore pair its endpoint with a distant extrapolated rail
  // point. Resolve these bounded/parallel cases on the actual two segments;
  // preserve native ranking, reach, height, endpoint and timer rules.
  queries++;const native=retailSegmentClosest(first,last,row.a,row.b),boundary=from.distanceToSquared(to)>1e-16&&(native.s===0||native.s===4096||native.t===0||native.t===4096),closest=boundary?boundedRailContact(from,to,row.rail):native,links=index.links.get(row.rail),atA=closest.q.every((x,i)=>x===row.a[i]),atB=closest.q.every((x,i)=>x===row.b[i]),decision=retailRailAdmission({distance:closest.distance,velocity:vel,front:facing,a:row.a,b:row.b,point:closest.q,position:last,state,dontStick:timer,best,connected:atA?!!links.previous:atB?!!links.next:false});
  timer=decision.dontStick;if(decision.best!==best&&!decision.accepted)contact=null;best=decision.best;
  if(decision.accepted){const t=closest.browserT??closest.t/4096;contact={rail:row.rail,t,p:row.rail.a.clone().lerp(row.rail.b,t),ab:row.rail.b.clone().sub(row.rail.a),length:row.length,distance:closest.distance/80,nativeSign:-decision.direction};}
 }
 return {contact,queries,dontStick:timer};
}
