// The WAVs are decoded from the user's PlayStation VAB banks, not synthesized replacements.
export class OriginalAudio {
  constructor(manifest){this.manifest=manifest;this.buffers=new Map();this.loops=new Map();this.enabled=true;this.ready=false;}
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
  play(name,volume=.5,pitch=0){
    const binding=this.manifest.bindings[name],buffer=binding&&this.buffers.get(binding.path);
    if(!this.ready||!buffer||!this.enabled)return;
    const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=buffer;
    const note=binding.note??60,effective=(note+Math.trunc(pitch))&255;
    source.playbackRate.value=Math.min(44100*16383/4096/(binding.rate||44100),2**((effective-note)/12));
    gain.gain.value=Math.min(1,Math.max(0,volume*(binding.volumeScale??1)));source.connect(gain).connect(this.master);source.start();
    source.onended=()=>{source.disconnect();gain.disconnect();};
  }
  loop(name,volume,rate=1){
    if(!this.ready)return;
    const binding=this.manifest.bindings[name];if(!binding)return;
    let loop=this.loops.get(name);
    if(!loop&&volume>0){
      const buffer=this.buffers.get(binding.path);if(!buffer)return;
      const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=buffer;source.loop=true;source.loopStart=binding.loopStart||0;source.loopEnd=binding.loopEnd||buffer.duration;gain.gain.value=0;source.connect(gain).connect(this.master);source.start();
      loop={source,gain};this.loops.set(name,loop);
    }
    if(loop){loop.gain.gain.setTargetAtTime(this.enabled?Math.min(1,Math.max(0,volume*(binding.volumeScale??1))):0,this.context.currentTime,.08);loop.source.playbackRate.setTargetAtTime(rate,this.context.currentTime,.1);}
  }
  mute(value){this.enabled=!value;if(this.master)this.master.gain.setTargetAtTime(value?0:.45,this.context.currentTime,.05);}
  stop(name){const loop=this.loops.get(name);if(!loop)return;loop.source.stop();loop.source.disconnect();loop.gain.disconnect();this.loops.delete(name);}
  pause(){for(const {gain} of this.loops.values())gain.gain.setTargetAtTime(0,this.context.currentTime,.04);}
}
