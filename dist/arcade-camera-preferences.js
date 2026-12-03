const wrap=n=>Math.atan2(Math.sin(n),Math.cos(n)),round=n=>Math.round(n*1e6)/1e6;
export class ArcadeCameraPreferences {
 constructor(storage,key='thps2-camera-720'){
  this.storage=storage;this.key=key;this.value=null;this.elapsed=0;this.saved='';
  try{const v=JSON.parse(storage.getItem(key)||'null');if(v?.version===1&&Number.isFinite(v.heading)&&Number.isFinite(v.pitch)){this.value={version:1,heading:wrap(v.heading),pitch:Math.max(-1.2,Math.min(1.2,v.pitch)),high:!!v.high};this.saved=JSON.stringify(this.value);}}catch{}
 }
 remember(reference,orbit,high,dt=0,force=false){
  this.value={version:1,heading:round(wrap(reference+orbit.yaw*orbit.weight)),pitch:round(Math.max(-1.2,Math.min(1.2,orbit.pitch*orbit.weight))),high:!!high};
  this.elapsed+=Math.max(0,dt);const json=JSON.stringify(this.value);
  if(json!==this.saved&&(force||this.elapsed>=.5)){try{this.storage.setItem(this.key,json);this.saved=json;}catch{}this.elapsed=0;}
 }
 restore(camera,orbit){if(!this.value)return false;camera.reset(this.value.heading);orbit.reset();orbit.pitch=this.value.pitch;orbit.weight=this.value.pitch?1:0;return true;}
}
