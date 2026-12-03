// Original School II platform bytecode plus retail mode0 angular integration.
// Angles wrap at4096; velocity is signed16 and loses values -1/0/1 AFTER
// adding acceleration. Angles use the previous velocity in that same tick.
const signed=value=>(value<<16)>>16;
export class GonzPlatform {
 constructor(words,angles=[0,0,0]){this.words=words;this.cursor=0;this.wait=0;this.active=true;this.started=false;this.pendingSignal=false;this.angles=angles.slice();this.previous=angles.slice();this.angularVelocity=[0,0,0];this.angularAcceleration=[0,0,0];}
 signal(){this.pendingSignal=true;}
 tick(signal=this.pendingSignal){
  this.pendingSignal=false;const events=[];this.previous=this.angles.slice();
  if(this.active){if(this.wait)this.wait--;else for(let budget=0;budget<64;budget++){
   const command=this.words[this.cursor++],value=this.words[this.cursor];
   if(command===0x4100){this.active=false;this.cursor--;break;}
   if(command===0x4281){if(!signal){this.cursor--;break;}this.started=true;}
   else if(command===0x4280){this.cursor++;this.wait=value;break;}
   else if(command===0x2127||command===0x2128){const target=command===0x2127?this.angularVelocity:this.angularAcceleration;for(let i=0;i<3;i++)target[i]=signed(this.words[this.cursor++]);}
   else if(command===0x4290){this.cursor++;events.push({type:'sound',alias:value,volume:8192,pitch:0});}
   else if(command===0x42b4){this.cursor++;events.push({type:'pulse',node:value});}
   else if(command===0x4298){this.cursor++;events.push({type:'camera-shake',magnitude:value===0?2:value===1?1:0});}
   else throw Error('Unsupported Gonz platform opcode '+command?.toString(16));
   if(budget===63)throw Error('Gonz platform exceeded its instruction budget');
  }}
  for(let i=0;i<3;i++){this.angles[i]=(this.angles[i]+this.angularVelocity[i])&4095;const v=signed(this.angularVelocity[i]+this.angularAcceleration[i]);this.angularVelocity[i]=Math.abs(v)<2?0:v;}
  return events;
 }
 interpolatedAngles(fraction){return this.angles.map((angle,i)=>this.previous[i]+(((angle-this.previous[i]+2048)&4095)-2048)*fraction);}
}

// Recovered camera amplitude/decay/speed; browser sine/quaternion arithmetic
// remains floating point. The impulse never changes the base camera cache.
export class ScriptCameraShake {
 constructor(data){this.data=data;this.active=false;this.amplitude=[0,0,0];this.previous=[0,0,0];this.current=[0,0,0];}
 trigger(magnitude){if(this.data.amplitudes[magnitude]){this.amplitude=this.data.amplitudes[magnitude].slice();this.active=true;}}
 tick(frame){if(!this.active)return;this.previous=this.current.slice();for(let i=0;i<3;i++){const old=this.amplitude[i];this.current[i]=Math.trunc(old*Math.round(4096*Math.sin((this.data.speed[i]*frame&4095)*Math.PI/2048))/4096)*Math.PI/2048;const next=old+(old<0?this.data.decay[i]:-this.data.decay[i]);this.amplitude[i]=(old^next)&0x8000?0:next;}this.active=this.amplitude.some(Boolean)||this.current.some(Boolean)||this.previous.some(Boolean);}
 angles(fraction){return this.current.map((v,i)=>this.previous[i]+(v-this.previous[i])*fraction);}
}
