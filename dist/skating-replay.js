import {NativeAirFrame} from './native-air-frame.js?v=0.2.152';
import {Vector3,Triangle} from './vendor/three.module.js';
const inputKeys=['fakieLeft','skid','nativeAir','spinRun','steerVertical','steerAxis','steerLeft','steerRight','turn','spinRate','aimHeading','absolute','direction','transfer','roll','balance','balanceY','push','brake','crouch','jump','jumpStrength','flip','grab','grind','manual','fakie','nollie','animationClip','animationFrame','flipAfter','rotateAfter'];
const stateKeys=['stanceTurns','stanceLeft','lastSkid','surfaceWetness','grindExitSafe','rampAirTuned','nativeBail','bailFrozen','bailFriction','bailGravity','bailClock','heading','grounded','speed','airtime','jumpLock','ollieIntentTime','jumpBuffer','pendingJumpStrength','lastJump','lastFakie','fakieCooldown','stanceMirrored','stancePending','takeoffGrace','straightPushTime','airTransfer','jumpUprightY','jumpGroundY','inputSpinDelta','guideEligible','airSnapTotal','wallrideCooldown','grindReleaseTime'];
const copyEntry=e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,Array.isArray(v)?v.slice():v]));
export function skatingSnapshot(p){
 const state={};state.stanceOrigin=p.stanceOrigin?{...p.stanceOrigin}:null;state.landingAim=p.landingAim;state.skid=p.skid?{...p.skid}:null;state.airFrame=p.airFrame.snapshot();
 state.ticTac={...p.ticTac};state.wallrideEntry={...p.wallrideEntry};state.airSteering={...p.airSteering};
 state.railCatch={...p.railCatch};
 state.wallrideSteering=p.wallride?p.wallrideSteering.snapshot():null;
 state.character=p.characterStats.character;state.statAbilities=p.characterStats.abilities.slice(0,10);state.leanPose={};for(const key of ['clock','clip','frame','squeaked','active','controlled'])state.leanPose[key]=p.leanPose[key];state.steering={};for(const key of ['lean','clock','turning','sharp','setting'])state.steering[key]=p.steering[key];
 for(const key of stateKeys)state[key]=p[key]??0;
 state.groundFace=p.groundFace?{index:p.world.faces.indexOf(p.groundFace),a:p.groundFace.a.toArray(),b:p.groundFace.b.toArray(),c:p.groundFace.c.toArray()}:null;
 state.disabled=[...p.world.disabled];
 state.special={points:p.special.points,time:p.special.time,accumulator:p.special.accumulator};
 state.kick={};for(const key of ['clip','frame','finished','rate','lockout','maxSpeed','footSound','force','accumulator','initialized'])state.kick[key]=p.kick[key];
 for(const key of ['position','velocity','normal','lastGroundPosition','vertSlip'])state[key]=p[key].toArray();
 state.wallride=p.wallride?{time:p.wallride.time,clip:p.wallride.clip,faceIndex:p.world.faces.indexOf(p.wallride.face)}:null;
 state.lip=p.lip?{entry:copyEntry(p.lip.entry)}:null;
 state.grind=p.grind?{a:p.grind.rail.a.toArray(),b:p.grind.rail.b.toArray(),t:p.grind.t,sign:p.grind.sign,speed:p.grind.speed,sliding:!!p.grind.sliding,facing:p.grind.facing??1,...(p.grind.exitAim===undefined?{}:{exitAim:p.grind.exitAim}),...(p.grind.entry?{entry:copyEntry(p.grind.entry)}:{})}:null;
 const g=p.vertGuide;state.guide=g?{point:g.point.toArray(),normal:g.normal.toArray(),heading:g.heading,a:g.face.a.toArray(),b:g.face.b.toArray(),c:g.face.c.toArray(),...(g.face.object===undefined?{}:{object:g.face.object}),...(g.face.source===undefined?{}:{source:g.face.source})}:null;
 return state;
}
export function restoreSkatingSnapshot(p,state){
 p.stanceOrigin=state.stanceOrigin?{...state.stanceOrigin}:null;p.landingAim=state.landingAim??null;p.skid=state.skid?{...state.skid}:null;p.airFrame=new NativeAirFrame();if(state.airFrame)p.airFrame.restore(state.airFrame);
 p.ticTac.reset();if(state.ticTac)Object.assign(p.ticTac,state.ticTac);
 p.wallrideEntry.reset();if(state.wallrideEntry)Object.assign(p.wallrideEntry,state.wallrideEntry);
 p.railCatch.reset();if(state.railCatch)Object.assign(p.railCatch,state.railCatch);
 p.wallrideSteering.restore(state.wallrideSteering);
 p.setCharacter(state.character??'hawk');p.setStatAbilities(state.statAbilities??null);p.airSteering.reset();if(state.airSteering)Object.assign(p.airSteering,state.airSteering);p.leanPose.reset();if(state.leanPose)Object.assign(p.leanPose,state.leanPose);p.steering.reset();if(state.steering)Object.assign(p.steering,state.steering);
 for(const key of stateKeys)p[key]=state[key]??(key==='grindReleaseTime'?1e6:key==='stanceTurns'?1:0);
 p.special.reset();if(state.special)Object.assign(p.special,state.special);
 p.kick.reset();if(state.kick)Object.assign(p.kick,state.kick);
 for(const key of ['position','velocity','normal'])p[key].fromArray(state[key]);
 p.lastGroundPosition.fromArray(state.lastGroundPosition??state.position);p.vertSlip.fromArray(state.vertSlip??[0,0,0]);
 p.wallride=state.wallride?{time:state.wallride.time,clip:state.wallride.clip,face:p.world.faces[state.wallride.faceIndex]}:null;
 p.lip=state.lip?{entry:copyEntry(state.lip.entry)}:null;
 p.groundFace=null;if(state.groundFace){const g=state.groundFace,match=f=>f&&f.a.toArray().every((x,i)=>x===g.a[i])&&f.b.toArray().every((x,i)=>x===g.b[i])&&f.c.toArray().every((x,i)=>x===g.c[i]);p.groundFace=match(p.world.faces[g.index])?p.world.faces[g.index]:p.world.faces.find(match)||null;}else if(state.grounded)p.groundFace=p.world.ground(p.position.x,p.position.z,p.position.y+.1,p.position.y-1)?.face||null;
 p.world.disabled=new Set(state.disabled||[]);p.events.length=0;p.grind=null;p.vertGuide=null;
 if(state.grind){
  const g=state.grind,a=new Vector3(...g.a),b=new Vector3(...g.b);
  const rail=p.rails.find(r=>r.a.distanceTo(a)<1e-8&&r.b.distanceTo(b)<1e-8)||{a,b};
  p.grind={rail,t:g.t,sign:g.sign,speed:g.speed,sliding:!!g.sliding,facing:g.facing??1,length:a.distanceTo(b),...(g.exitAim===undefined?{}:{exitAim:g.exitAim}),...(g.entry?{entry:copyEntry(g.entry)}:{})};
 }
 if(state.guide){
  const g=state.guide,a=new Vector3(...g.a),b=new Vector3(...g.b),c=new Vector3(...g.c);
  const face=p.world.faces.find(f=>(g.object===undefined||f.object===g.object)&&(g.source===undefined||f.source===g.source)&&f.a.distanceTo(a)<1e-8&&f.b.distanceTo(b)<1e-8&&f.c.distanceTo(c)<1e-8)||{a,b,c,triangle:new Triangle(a,b,c)};
  p.vertGuide={point:new Vector3(...g.point),normal:new Vector3(...g.normal),heading:g.heading,face};
 }
}
export function verifySkatingFrame(p,frame,tolerance=1e-6){
 if(!Number.isFinite(frame.dt)||frame.dt<=0||frame.dt>.05)throw Error('Invalid replay time step');
 restoreSkatingSnapshot(p,frame.before);if(frame.kind==='bail')p.stepBail(frame.dt);else p.step(frame.dt,frame.input);
 const actual=skatingSnapshot(p),fields=[];let maxError=0;
 function compare(a,b,path){
  if(typeof b==='number'){const error=typeof a==='number'?Math.abs(a-b):Infinity;maxError=Math.max(maxError,error);if(!Number.isFinite(error)||error>tolerance)fields.push(path);}
  else if(b&&typeof b==='object'){
   if(!a||typeof a!=='object'){fields.push(path);return;}
   if(Array.isArray(b)&&a.length!==b.length)fields.push(path+'.length');
   for(const key of Object.keys(b))compare(a[key],b[key],path+'.'+key);
  }else if(a!==b)fields.push(path);
 }
 compare(actual,frame.after,'state');compare(p.events,frame.events,'events');
 return {matches:fields.length===0,maxError,fields};
}
export class SkatingReplay {
 constructor(capacity=1800){this.capacity=capacity;this.frames=new Array(capacity);this.count=0;this.cursor=0;}
 clear(){this.frames.fill(undefined);this.count=0;this.cursor=0;}
 record(input,before,physics,dt,kind='skate'){
  const controls={};for(const key of inputKeys)if(input[key]!==undefined)controls[key]=input[key];
  this.frames[this.cursor]={kind,dt,input:controls,before,after:skatingSnapshot(physics),events:physics.events.slice()};
  this.cursor=(this.cursor+1)%this.capacity;this.count=Math.min(this.count+1,this.capacity);
 }
 export(map,version){
  const frames=Array.from({length:this.count},(_,i)=>this.frames[(this.cursor-this.count+i+this.capacity)%this.capacity]);
  return {format:'thps2-skating-replay-v1',map,version,frames};
 }
}
