// Retail bytecode UpdateScript800211ec. Addresses refer to the exported
// tricks.bin image; no PlayStation emulation runs in the browser.
const signed=n=>(n<<16)>>16,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const LIP_HOLD_SCORE_CAP=1000,LIP_HOLD_TICKS_CAP=90;
export class AirTrickScript {
 constructor(bank,clips,{random=Math.random,randomInt=null,unlimitedLipHolds=false,balancePlaybackRate=1}={}){this.bank=bank;this.clips=new Map(clips.map(c=>[c.index,c]));this.random=random;this.randomInt=randomInt;this.unlimitedLipHolds=unlimitedLipHolds;this.balancePlaybackRate=balancePlaybackRate;this.reset();}
 reset(){this.lipHoldPoints=0;this.frozen=0;this.heavyFriction=0;this.gravityMultiplier=100;this.recovered=false;this.boardVisible=true;this.railBail=0;this.lipBail=0;this.lip=false;this.lipLimit=0;this.tweakTicks=0;this.waitingRail=false;this.railTicks=0;this.railFlip=1;this.sparks=false;this.manual=0;this.kind='air';this.offCursor=this.jumpCursor=null;this.holdRate=1;this.active=false;this.doingTrick=false;this.clip=null;this.frame=0;this.rate=1;this.dir=1;this.pingDirection=1;this.usedNollie=false;this.startFrame=0;this.target=0;this.mode=0;this.name='';this.points=0;this.cursor=0;this.returnCursor=null;this.accumulator=0;this.events=[];this.noSpin=false;this.rotateAfter=false;this.flipAfter=false;this.rotation=[0,0,0];this.rotations=Array.from({length:3},()=>({remaining:0,speed:0}));this.released=false;this.action=null;}
 start(request,context={}){this.reset();this.kind=request.kind??'air';this.manual=0;this.offCursor=this.jumpCursor=null;this.holdRate=context.holdRate??(this.kind==='grind'?0:1);this.active=this.doingTrick=true;this.cursor=request.script;this.action=request.action;this.released=!!request.released;this.context={state:2,mirrored:false,naturalMirrored:false,backwards:false,nollie:false,...context};this.railTicks=context.railTicks??0;this.animation=context.initialClip??14;this.beginClip();this.frame=clamp(context.initialFrame??0,0,this.target);this.run();}
 get playing(){return this.active||!!this.manual;}
 leaveGrind(jump=false){
  this.context.onRail=false;this.context.state=1;this.waitingRail=false;const cursor=jump?this.jumpCursor:this.offCursor;this.offCursor=this.jumpCursor=null;
  if(cursor===null){this.active=this.doingTrick=false;this.clip=null;return;}
  this.cursor=cursor;this.active=this.doingTrick=true;this.rate=1;this.returnCursor=null;this.points=123;this.name='Trick';this.released=true;this.run();
 }
 exitManual(jump=false){
  if(!this.manual)return;const cursor=jump?this.jumpCursor:this.offCursor;this.manual=0;this.events.push({type:'manual',mode:0});
  this.offCursor=this.jumpCursor=null;
  if(cursor===null){this.active=this.doingTrick=false;this.clip=null;return;}
  this.cursor=cursor;this.active=this.doingTrick=true;this.rate=1;this.returnCursor=null;this.points=123;this.name='Trick';this.context.state=jump?1:0;this.released=true;this.run();
 }
 get canLand(){return !this.doingTrick&&!this.rotations.some(r=>r.remaining);}
 get visualRate(){return this.rate*((this.mode>=2&&(this.lip||this.manual||this.context?.onRail))?this.balancePlaybackRate:1);}
 get playback(){if(!this.clip)return null;const ping=this.mode===3||this.mode===4;let frame=this.frame+this.accumulator*30*this.visualRate*this.dir;if(ping)frame=this.frame;return {name:this.clip.name,time:clamp(frame,Math.min(this.startFrame,this.target),Math.max(this.startFrame,this.target))/this.clip.fps,loop:this.mode===2,rate:this.visualRate*(ping?this.pingDirection:this.dir),...(ping?{range:[Math.min(this.pingStart,this.pingEnd)/this.clip.fps,Math.max(this.pingStart,this.pingEnd)/this.clip.fps]}:{})};}
 scriptFrame(n){n=signed(n);if(n===10001)return this.target;if(n>=0)return Math.min(n,this.clip.frameCount-1);return clamp(this.target+(this.dir>0?n:-n),0,this.clip.frameCount-1);}
 commitTransition(){if(this.flipAfter){this.context.mirrored=!this.context.mirrored;this.events.push({type:'mirror'});}if(this.rotateAfter)this.events.push({type:'heading',angle:Math.PI});this.flipAfter=this.rotateAfter=false;}
 beginClip(){if(this.clip)this.commitTransition();this.clip=this.clips.get(this.animation);if(!this.clip)throw Error('Missing original animation '+this.animation);this.frame=this.startFrame=0;this.target=this.clip.frameCount-1;this.dir=1;this.mode=0;this.rate=1;}
 sound(alias,volume=8192,pitch=0){this.events.push({type:'sound',alias,volume:signed(volume),pitch:signed(pitch)});}
 run(){
  for(let guard=0;this.active&&guard<1024;guard++){
   const r=this.bank.records[this.cursor];if(!r)throw Error('Missing original trick record '+this.cursor);
   const a=r.args,op=r.op;this.cursor=r.next;
   const branch=condition=>{if(condition)this.cursor=a[0];};
   switch(op){
    case 0:break;
    case 1:this.animation=a[0];this.frame=0;break;
    case 2:this.beginClip();break;
    case 3:{const start=this.startFrame;this.dir=-this.dir;this.startFrame=this.target;this.target=start;break;}
    case 7:this.active=this.doingTrick=false;this.events.push({type:'end'});return;
    case 9:this.frame=clamp(this.frame+this.dir*signed(a[0]),Math.min(this.startFrame,this.target),Math.max(this.startFrame,this.target));break;
    case 10:this.points=a[0];break;
    case 11:this.name=r.text.replace(/[{}]/g,'');break;
    case 12:this.events.push({type:'award',name:(this.usedNollie?'Nollie ':'')+this.name,points:this.points,lock:this.context.state===4||this.manual?1:0});break;
    case 13:if(this.frame*this.dir+1e-8<this.scriptFrame(a[0])*this.dir){this.cursor=r.at;return;}break;
    case 14:this.frozen=a[0];this.events.push({type:'freeze',value:a[0]});break;
    case 15:this.context.velocity=a.map(n=>signed(n)*4096);this.events.push({type:'velocity',raw:this.context.velocity.slice()});break;
    case 16:if(!this.released&&this.frame*this.dir+1e-8<this.scriptFrame(a[0])*this.dir){this.cursor=r.at;return;}break;
    case 17:if(!this.released){this.hold(signed(a[0]));this.cursor=r.at;return;}break;
    case 18:branch(!this.released);break;
    case 19:this.mode=2;break;
    case 20:this.mode=0;break;
    case 21:this.cursor=a[0];break;
    case 22:return;
    case 23:this.hold(signed(a[0])+Math.trunc(signed(a[1]??0)*this.tweakTicks**2/1000));break;
    case 24:this.pingStart=this.frame;this.pingEnd=this.scriptFrame(a[0]);this.pingDirection=Math.sign(this.pingEnd-this.pingStart)||1;this.mode=3;break;
    case 25:this.offCursor=a[0];break;
    case 26:if(this.context.onRail){this.waitingRail=true;this.cursor=r.at;return;}this.waitingRail=false;break;
    case 27:this.railFlip=signed(a[0]);break;
    case 28:this.mode=4;this.pingStart=this.startFrame;this.pingEnd=this.target;this.pingDirection=this.dir;break;
    case 29:this.rate=Math.trunc(signed(a[0])*65536/30)/65536;break;
    case 32:this.doingTrick=false;break;
    case 33:this.events.push({type:'heading',angle:signed(a[0])*Math.PI/2048});break;
    case 34:this.context.mirrored=!this.context.mirrored;this.events.push({type:'mirror'});break;
    case 35:this.holdRate=signed(a[0]);break;
    case 36:branch(!!this.context.parallel);break;
    case 37:branch(!!this.context.railBackwards);break;
    case 38:branch(!!this.context.rightOfRail);break;
    case 39:branch(!!this.context.frontSide);break;
    case 40:branch(!!this.context.railMirrored);break;
    case 41:this.sparks=!!a[0];break;
    case 42:this.jumpCursor=a[0];break;
    case 43:{const axis=a[0];if(axis>2)throw Error('Invalid rotation axis');this.rotations[axis]={remaining:a[1],speed:signed(a[2])};this.rotation[axis]=0;break;}
    case 44:if(this.rotations.some(r=>r.remaining)){this.cursor=r.at;return;}break;
    case 45:case 81:case 88:break; // slack, bail selection and unused retail point fields
    case 46:this.heavyFriction=signed(a[0]);this.events.push({type:'friction',value:this.heavyFriction});break;
    case 47:branch(this.context.state===1||this.context.state===2);break;
    case 48:this.events.push({type:'blood'});break;
    case 49:this.recovered=true;this.context.bailing=false;this.heavyFriction=0;this.context.velocity=[0,0,0];this.boardVisible=true;this.animation=this.context.crouched&&this.context.push?8:0;this.beginClip();this.events.push({type:'recover',crouched:!!(this.context.crouched&&this.context.push)},{type:'board',visible:true});break;
    case 50:this.boardVisible=true;this.events.push({type:'board',visible:true});break;
    case 51:this.boardVisible=false;this.events.push({type:'board',visible:false});break;
    case 52:branch(!!this.context.badLedge);this.context.badLedge=false;break;
    case 53:this.flipAfter=true;break;
    case 54:this.sound(a[0]);break;
    case 55:this.sound(a[0],a[1]);break;
    case 56:this.sound(a[0],a[1],a[2]);break;
    case 57:{const n=a[0];if(this.randomInt)this.cursor=a[1+this.randomInt(n)];else{this.random();this.cursor=a[1+Math.min(n-1,Math.floor(this.random()*n))];}break;}
    case 58:branch(this.context.mirrored!==this.context.naturalMirrored);break;
    case 59:this.noSpin=true;break;
    case 60:this.noSpin=false;break;
    case 61:this.returnCursor=r.next;this.cursor=a[0];break;
    case 62:if(this.returnCursor===null)throw Error('Trick return without call');this.cursor=this.returnCursor;this.returnCursor=null;break;
    case 63:this.railBail=signed(a[0]);break;
    case 64:this.lipBail=signed(a[0]);break;
    case 65:branch(!!this.context.ledge);break;
    case 66:{const side=signed(a[0]);if(this.context.position&&this.context.right){const right=this.context.right,length=Math.hypot(right[0],right[2]);if(length)for(let i=0;i<3;i++)this.context.position[i]+=Math.trunc((i===1?0:right[i])/length*4096)*side;}this.events.push({type:'side-step',value:side});break;}
    case 67:branch(this.context.mirrored);break;
    case 68:this.bailLimit=this.gravityMultiplier=signed(a[0]);this.events.push({type:'gravity',value:this.gravityMultiplier});break;
    case 69:this.events.push({type:'vibration',args:[Math.abs(signed(a[0])),signed(a[1]),signed(a[2])]});break;
    case 70:this.events.push({type:'dust'});break;
    case 71:if((this.context.speedUnits??0)>signed(a[0]))this.cursor=a[1];break;
    case 72:if(this.frame*this.dir>=this.scriptFrame(a[0])*this.dir||this.mode===0&&this.frame*this.dir>=this.target*this.dir)this.cursor=a[1];break;
    case 73:this.lip=true;this.lipLimit=signed(a[0]);this.tweakTicks=0;this.lipHoldPoints=0;this.context.onRail=false;this.context.state=8;this.events.push({type:'lip-start'});this.doingTrick=false;break;
    case 74:this.lip=false;this.context.state=this.context.ledge?0:1;this.events.push({type:'lip-end',grounded:!!this.context.ledge,downSpeed:(40+Math.trunc(this.tweakTicks*3/2))*30/80});break;
    case 75:branch(this.context.backwards);break;
    case 76:if(this.context.state===a[0])this.cursor=a[1];break;
    case 77:this.rotateAfter=true;break;
    case 78:if(this.context.nollie)this.usedNollie=true;branch(this.context.nollie);this.context.nollie=false;break;
    case 79:this.sound(a[this.context.railType??0]);break;
    case 80:break; // embedded display hint, not an award
    case 82:this.manual=a[0];this.events.push({type:'manual',mode:this.manual});break;
    case 83:branch(!!this.context.fromGround);break;
    case 84:this.manualLimit=signed(a[0]);break;
    case 85:this.context.nollie=!!a[0];break;
    case 86:this.animation=this.context.crouched?8:0;this.beginClip();if(this.context.crouched){this.startFrame=this.frame=19;this.target=26;this.mode=2;}break;
    case 87:break; // native landing-adjust flag; does not end the trick
    case 89:this.tweak=!!a[0];break;
    default:throw Error('Unported air-trick opcode '+op+' at '+r.at);
   }
  }
  if(this.active)throw Error('Original trick script failed to yield');
 }
 hold(points){
  // Requested gameplay policy. Keep the default VM's native timeout for
  // executable evidence; the game explicitly enables unlimited coping holds.
  if(this.lip&&this.unlimitedLipHolds){
   this.tweakTicks=Math.min(LIP_HOLD_TICKS_CAP,this.tweakTicks+1);
   points=clamp(points,0,LIP_HOLD_SCORE_CAP-this.lipHoldPoints);
   this.lipHoldPoints+=points;if(points)this.events.push({type:'hold',points});return;
  }
  this.tweakTicks++;const limit=this.lipLimit?Math.trunc(this.lipLimit*(2000+113*(this.context.lipBalance??50))/10000):0;
  if(this.lipLimit&&this.tweakTicks>limit){this.events.push({type:'bail',number:this.lipBail});return;}
  this.events.push({type:'hold',points});
 }
 advance(dt,held=true){
  if(!this.playing)return;
  if(!held)this.released=true;
  this.accumulator+=Math.max(0,dt);
  while(this.playing&&this.accumulator+1e-9>=1/30){
   this.accumulator=Math.max(0,this.accumulator-1/30);
   for(let axis=0;axis<3;axis++){
    const r=this.rotations[axis];if(!r.remaining)continue;const delta=Math.min(r.remaining,Math.abs(r.speed))*Math.sign(r.speed);r.remaining-=Math.abs(delta);
    this.rotation[axis]+=delta*Math.PI/2048;if(axis===1)this.events.push({type:'heading',angle:delta*Math.PI/2048});
   }
   if(this.clip){
    let next=this.frame+this.visualRate*((this.mode===3||this.mode===4)?this.pingDirection:this.dir);
    if(this.mode===3||this.mode===4){
     const low=Math.min(this.pingStart,this.pingEnd),high=Math.max(this.pingStart,this.pingEnd);
     if(high>low){while(next>high||next<low){if(next>high){next=2*high-next;this.pingDirection=-1;}if(next<low){next=2*low-next;this.pingDirection=1;}}}else next=low;
    }else if(this.mode===2){const size=this.clip.frameCount;next=(next%size+size)%size;}
    else next=clamp(next,Math.min(this.startFrame,this.target),Math.max(this.startFrame,this.target));
    this.frame=next;
   }
   if(this.manual||this.context.onRail&&++this.railTicks>30)this.events.push({type:'hold',points:this.holdRate});
   if(this.active)this.run();
  }
 }
 drain(){return this.events.splice(0);}
}
