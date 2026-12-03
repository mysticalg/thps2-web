// One streaming HTML media element, independent of decoded game sound effects.
export class MusicPlaylist {
 constructor({tracks,audio,storage=null,key='thps2-music',url=path=>path,onChange=()=>{},random=Math.random}){
  this.random=random;this.tracks=tracks;this.audio=audio;this.storage=storage;this.key=key;this.url=url;this.onChange=onChange;this.index=0;this.volume=.5;this.wanted=true;this.blocked=false;this.error=false;this.revision=0;
  try{const saved=JSON.parse(storage?.getItem(key)||'{}');this.lastOpening=saved.lastOpening??saved.track;if(Number.isFinite(saved.volume))this.volume=Math.max(0,Math.min(1,saved.volume));if(typeof saved.enabled==='boolean')this.wanted=saved.enabled;}catch{}
  this.shuffle(this.lastOpening);this.opened=false;
  audio.preload='none';audio.volume=this.volume;
  this.ended=()=>{if(this.wanted)this.next();};this.failed=()=>{this.error=true;this.changed();};
  audio.addEventListener('ended',this.ended);audio.addEventListener('error',this.failed);
 }
 shuffle(avoid){
  this.order=this.tracks.map((_,i)=>i);
  for(let i=this.order.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.order[i],this.order[j]]=[this.order[j],this.order[i]];}
  if(this.order.length>1&&this.tracks[this.order[0]].id===avoid){const j=1+Math.floor(this.random()*(this.order.length-1));[this.order[0],this.order[j]]=[this.order[j],this.order[0]];}
  this.cursor=0;this.index=this.order[0]??0;
 }
 get track(){return this.tracks[this.index];}
 get playing(){return this.wanted&&!this.audio.paused&&!this.error;}
 changed(){this.onChange(this);}
 save(){try{this.storage?.setItem(this.key,JSON.stringify({track:this.track?.id,lastOpening:this.lastOpening,volume:this.volume,enabled:this.wanted}));}catch{}}
 ensureSource(reload=false){if(!this.track)return false;const src=this.url(this.track.path);if(this.source!==src||reload){this.audio.src=src;this.source=src;this.audio.load();}return true;}
 async play(){
  if(!this.track)return false;if(!this.opened){this.lastOpening=this.track.id;this.opened=true;}const revision=++this.revision,reload=this.error;this.wanted=true;this.blocked=this.error=false;this.ensureSource(reload);this.save();this.changed();
  try{await this.audio.play();if(revision===this.revision)this.changed();return true;}catch{if(revision===this.revision){this.blocked=true;this.changed();}return false;}
 }
 start(){if(this.wanted)return this.play();return Promise.resolve(false);}
 pause(){this.revision++;this.wanted=false;this.audio.pause();this.save();this.changed();}
 toggle(){return this.playing?this.pause():this.play();}
 select(id){const index=typeof id==='number'?id:this.tracks.findIndex(t=>t.id===id);if(!Number.isInteger(index)||index<0||index>=this.tracks.length)return;this.cursor=this.order.indexOf(index);return this.switchTrack(index);}
 switchTrack(index){this.index=index;this.revision++;this.audio.pause();this.error=this.blocked=false;this.save();if(this.wanted)return this.play();this.changed();}
 next(){if(!this.tracks.length)return;if(this.cursor+1>=this.order.length)this.shuffle(this.track.id);else this.index=this.order[++this.cursor];return this.switchTrack(this.index);}
 previous(){if(!this.tracks.length)return;this.cursor=(this.cursor+this.order.length-1)%this.order.length;return this.switchTrack(this.order[this.cursor]);}
 setVolume(value){if(!Number.isFinite(value))return;this.volume=Math.max(0,Math.min(1,value));this.audio.volume=this.volume;this.save();this.changed();}
 dispose(){this.revision++;this.audio.pause();this.audio.removeEventListener('ended',this.ended);this.audio.removeEventListener('error',this.failed);this.audio.removeAttribute('src');this.audio.load();}
}
