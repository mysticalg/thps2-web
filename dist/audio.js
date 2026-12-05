// The WAVs are decoded from the user's PlayStation VAB banks, not synthesized replacements.
export class OriginalAudio {
  constructor(manifest,{map}={}){
    const bindings={...(map&&manifest.maps?.[map]?manifest.maps[map].bindings:manifest.bindings)};
    if(manifest.effects?.['skate2:176'])bindings['wheel-skid']={...manifest.effects['skate2:176']};
    // User-selected B replaces the port's kick timbre. Keep the original
    // alias records intact, preserve kick mix level and fade in output time.
    if(bindings.push&&manifest.effects?.['skate2:7'])bindings.push={...manifest.effects['skate2:7'],volumeScale:bindings.push.volumeScale??1,fadeSeconds:.0001,userSelectedKick:'B',nativeKickAlias:34};
    this.manifest={...manifest,bindings};this.buffers=new Map();this.loops=new Map();this.enabled=true;this.ready=false;
  }
  async start(){
    if(!this.context){this.context=new AudioContext();this.master=this.context.createGain();this.master.gain.value=this.enabled ? .45 : 0;this.master.connect(this.context.destination);}
    await this.context.resume();
    if(this.ready)return;
    if(this.loading)return this.loading;
    this.loading=(async()=>{
      const paths=new Set(Object.values(this.manifest.bindings).map(b=>b.path));
      const results=await Promise.allSettled([...paths].filter(path=>!this.buffers.has(path)).map(async path=>{
        const r=await fetch(path);if(!r.ok)throw Error('Sound asset missing: '+path);
        this.buffers.set(path,await this.context.decodeAudioData(await r.arrayBuffer()));
      }));
      const failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;
      this.ready=true;
    })();
    try{await this.loading;}finally{this.loading=null;}
  }
  play(name,volume=.5,pitch=0,{spuPitch}={}){
    const binding=this.manifest.bindings[name],buffer=binding&&this.buffers.get(binding.path);
    if(!this.ready||!buffer||!this.enabled)return;
    const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=buffer;
    const note=binding.note??60,effective=(note+Math.trunc(pitch))&255;
    const nativePitch=this.manifest.pitchTables?.[binding.center]?.[effective];
    source.playbackRate.value=binding.sampleRate?Math.min(16383,nativePitch??Math.round(4096*binding.rate/44100*2**((effective-note)/12)))/4096:Math.min(44100*16383/4096/(binding.rate||44100),2**((effective-note)/12));
    if(Number.isFinite(spuPitch))source.playbackRate.value=Math.max(0,Math.min(16383,Math.trunc(spuPitch)))/4096;
    const level=Math.min(1,Math.max(0,volume*(binding.volumeScale??1))),duration=buffer.duration/Math.max(1e-9,source.playbackRate.value),fade=Number.isFinite(duration)?Math.min(binding.fadeSeconds||0,duration/2):0;
    source.connect(gain).connect(this.master);
    if(fade>0){const now=this.context.currentTime;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(level,now+fade);gain.gain.setValueAtTime(level,now+duration-fade);gain.gain.linearRampToValueAtTime(0,now+duration);source.start(now);}
    else{gain.gain.value=level;source.start();}
    source.onended=()=>{source.disconnect();gain.disconnect();};
  }
  loop(name,volume,rate=1,{spuPitch}={}){
    if(!this.ready)return;
    const binding=this.manifest.bindings[name];if(!binding)return;
    const base=this.manifest.pitchTables?.[binding.center]?.[binding.note]??Math.round((binding.rate||44100)/44100*4096);
    const playback=spuPitch!==undefined?Math.min(16383,Math.max(0,spuPitch))/4096:binding.sampleRate?Math.min(16383,base)/4096*rate:rate;
    let loop=this.loops.get(name);
    if(!loop&&volume>0){
      const buffer=this.buffers.get(binding.path);if(!buffer)return;
      const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=buffer;source.loop=true;source.loopStart=binding.loopStart||0;source.loopEnd=binding.loopEnd||buffer.duration;source.playbackRate.value=playback;gain.gain.value=0;source.connect(gain).connect(this.master);source.start();
      loop={source,gain};this.loops.set(name,loop);
    }
    if(loop){loop.gain.gain.setTargetAtTime(this.enabled?Math.min(1,Math.max(0,volume*(binding.volumeScale??1))):0,this.context.currentTime,.015);loop.source.playbackRate.setTargetAtTime(playback,this.context.currentTime,.025);}
  }
  mute(value){this.enabled=!value;if(this.master)this.master.gain.setTargetAtTime(value?0:.45,this.context.currentTime,.05);}
  stop(name){const loop=this.loops.get(name);if(!loop)return;loop.source.stop();loop.source.disconnect();loop.gain.disconnect();this.loops.delete(name);}
  pause(){for(const {gain} of this.loops.values())gain.gain.setTargetAtTime(0,this.context.currentTime,.04);}
}
