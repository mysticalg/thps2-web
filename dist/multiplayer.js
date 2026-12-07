import {setSkaterBoard} from './skater-board.js?v=0.2.151';
import {PosedSkaterShadow} from './posed-shadows.js?v=0.2.151';
import {parkId,parkRoom} from './parks.js?v=0.2.151';
import * as THREE from './vendor/three.module.js';
import {samplePose,skinSkater} from './skater-pose.js?v=0.2.151';
import {cleanName,validateSkateState,interpolateAngle,remoteAnimationTime,NETWORK_PROTOCOL} from './network-state.js?v=0.2.151';
import {characterId} from './characters.js?v=0.2.151';

function releaseBody(data){if(data?.dispose)data.dispose();else for(const mesh of data?.meshes||[])mesh.geometry.dispose();}

export class SharedFreeSkate {
  constructor({scene,avatar,rig,animations,buildCharacter,onStatus,onRoster,world=null,shadowLight=()=>null,map='marseille',positionLimit=1000,loadTransport=()=>import('./vendor/trystero.mjs')}){
    this.world=world;this.shadowLight=shadowLight;this.map=parkId(map);this.positionLimit=positionLimit;this.loadTransport=loadTransport;
    Object.assign(this,{scene,avatar,rig,animations,buildCharacter,onStatus,onRoster});this.peers=new Map();this.profiles=new Map();this.clipNames=new Set(animations.clips.map(c=>c.name));this.seq=0;this.lastSent=0;this.status='Offline';this.received=0;this.sent=0;
  }
  async connect(name){
    if(this.room)return;
    this.name=cleanName(name);this.onStatus('Connecting to public session…');
    try{
      const transport=await this.loadTransport();
      this.transport=transport;
      this.room=transport.joinRoom({appId:'mysticalg/thps2-web',identity:'none',relayConfig:{redundancy:6,warnOnRelayFailure:false}},parkRoom(this.map));
      this.profile=this.room.makeUserState('profile',{name:this.name});this.profile.set({name:this.name});
      this.profile.onChange(()=>{for(const [id,p] of Object.entries(this.profile.getAll()))this.setProfile(id,p);this.roster();});
      this.action=this.room.makeAction('skate-v1');
      this.action.onMessage((value,{userId})=>this.receive(userId,value));
      this.room.onUserJoin(({userId})=>{this.setProfile(userId,this.profile.getAll()[userId]);if(this.latest)this.send(userId);});
      this.room.onUserLeave(({userId})=>this.remove(userId));
      this.room.onError(error=>{if(error.code==='relay-failed')this.onStatus('Public connection unavailable · still skating locally');});
      const self=await this.room.getSelf();this.selfId=self.userId;
      this.timer=setInterval(()=>{if(this.latest)this.send();this.connectionStatus();},1000);
      this.connectionStatus();this.roster();
    }catch(error){console.error('Shared free skate:',error);this.onStatus('Could not join public session · retry from the pause menu');this.room=null;}
  }
  connectionStatus(){
    const sockets=Object.values(this.transport?.getRelaySockets()||{}),open=sockets.some(s=>s.readyState===WebSocket.OPEN);
    this.status=this.peers.size?'Connected to public session':open?'Public session · waiting for skaters':'Connecting to public session…';this.onStatus(this.status);
  }
  setProfile(id,profile){if(id===this.selfId)return;const name=cleanName(profile?.name);if(this.profiles.get(id)!==name){this.profiles.set(id,name);const peer=this.peers.get(id);if(peer)this.updateLabel(peer,name);}}
  updateLabel(peer,name){
    if(peer.label){peer.group.remove(peer.label);peer.label.material.map.dispose();peer.label.material.dispose();}
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const c=canvas.getContext('2d');c.fillStyle='#07131cdd';c.fillRect(0,0,512,96);c.fillStyle=peer.color;c.fillRect(0,0,8,96);c.fillStyle='#fff';c.font='700 32px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(name,256,48,470);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;peer.label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:true,sizeAttenuation:false}));peer.label.position.y=3.3;peer.label.scale.set(.22,.042,1);peer.group.add(peer.label);peer.name=name;
  }
  receive(id,value){
    if(id===this.selfId)return;const state=validateSkateState(value,this.clipNames,{positionLimit:this.positionLimit});if(!state||state.map!==undefined&&state.map!==this.map||state.map===undefined&&this.map!=='marseille')return;
    let peer=this.peers.get(id);
    if(!peer){
      const group=new THREE.Group(),meshes=[];
      let hash=0;for(const ch of id)hash=(hash*31+ch.charCodeAt(0))|0;
      peer={group,meshes,color:new THREE.Color().setHSL(Math.abs(hash%360)/360,.8,.65).getStyle(),samples:[],seq:-1,lastSeen:performance.now()};
      if(this.world){peer.shadow=new PosedSkaterShadow({interval:.1,contactShadows:this.map==='marseille'});this.scene.add(peer.shadow);}
      this.scene.add(group);this.peers.set(id,peer);this.updateLabel(peer,this.profiles.get(id)||'Skater');this.roster();
    }
    if(state.seq<=peer.seq)return;peer.seq=state.seq;peer.lastSeen=performance.now();peer.samples.push({...state,at:peer.lastSeen});if(peer.samples.length>8)peer.samples.shift();this.received++;
    const character=characterId(state.character);if(peer.requestedCharacter!==character)this.loadCharacter(id,peer,character);
    this.connectionStatus();
  }
  async loadCharacter(id,peer,character){
    peer.requestedCharacter=character;
    try{
      const data=await this.buildCharacter(character);
      if(this.peers.get(id)!==peer||peer.requestedCharacter!==character){releaseBody(data);return;}
      releaseBody(peer.bodyResource);if(peer.body)peer.group.remove(peer.body);
      peer.bodyResource=data;peer.body=data.group;peer.rig=data.rig;peer.meshes=data.meshes;peer.lastSkin=null;peer.group.add(data.group);
    }catch(error){console.error('Could not load remote skater:',error);if(peer.requestedCharacter===character)peer.requestedCharacter=null;}
  }
  update(state){
    this.latest={v:NETWORK_PROTOCOL,map:this.map,mode:state.mode==='session'?'session':'free',seq:this.seq,p:state.p,r:state.r,clip:state.clip,phase:state.phase,...(state.feet?{feet:[...state.feet]}:{}),loop:state.loop,paused:state.paused,rate:state.rate??1,character:characterId(state.character),mirrored:!!state.mirrored,boardHidden:!!state.boardHidden,...(state.holdTime===undefined?{}:{holdTime:state.holdTime}),...(state.range===undefined?{}:{range:state.range})};
    if(this.room&&performance.now()-this.lastSent>66)this.send();
  }
  send(target){
    if(!this.action||!this.latest)return;
    this.lastSent=performance.now();this.latest.seq=++this.seq;this.sent++;
    this.action.send({...this.latest},target?{target}:undefined).catch(()=>{});
  }
  render(dt=1/60){
    const now=performance.now(),at=now-100;
    for(const [id,peer] of this.peers){
      if(now-peer.lastSeen>15000){this.remove(id);continue;}
      const samples=peer.samples;if(!samples.length)continue;
      let a=samples[0],b=samples[samples.length-1];for(let i=1;i<samples.length;i++)if(samples[i].at>=at){a=samples[i-1];b=samples[i];break;}
      const t=a===b?1:THREE.MathUtils.clamp((at-a.at)/(b.at-a.at),0,1);
      peer.group.position.set(...a.p.map((v,i)=>v+(b.p[i]-v)*t));
      peer.group.rotation.set(...a.r.map((v,i)=>interpolateAngle(v,b.r[i],t)));
      const clip=this.animations.clips.find(c=>c.name===b.clip);
      if(peer.body){
        if(setSkaterBoard(peer.body,!b.boardHidden)&&peer.shadow)peer.shadow.elapsed=peer.shadow.interval;peer.body.scale.x=b.mirrored?-1:1;
        const phase=remoteAnimationTime(b,clip,(at-b.at)/1000),last=peer.lastSkin;
        if(!(b.rate===0&&last?.clip===clip&&last.phase===phase&&last.loop===b.loop&&last.meshes===peer.meshes)){skinSkater(peer.meshes,peer.rig,samplePose(clip,phase,b.loop));peer.lastSkin={clip,phase,loop:b.loop,meshes:peer.meshes};}
        if(peer.shadow){const distance=peer.group.position.distanceTo(this.avatar.position);peer.shadow.interval=distance<15?.1:distance<35?.2:.5;if(distance<65&&this.shadows!=='off')peer.shadow.update(this.world,peer.meshes,this.shadowLight(peer.group.position),dt);else peer.shadow.visible=false;}
      }
    }
  }
  remove(id){const peer=this.peers.get(id);if(!peer)return;this.scene.remove(peer.group);if(peer.shadow){this.scene.remove(peer.shadow);peer.shadow.dispose();}releaseBody(peer.bodyResource);if(peer.label){peer.label.material.map.dispose();peer.label.material.dispose();}this.peers.delete(id);this.profiles.delete(id);this.roster();this.connectionStatus();}
  roster(){this.onRoster([{name:this.name||'You',self:true},...[...this.peers.values()].map(p=>({name:p.name,self:false}))]);}
  async leave(){clearInterval(this.timer);if(this.room)await this.room.leave();this.room=null;for(const id of [...this.peers.keys()])this.remove(id);this.onStatus('Offline');this.onRoster([]);}
  diagnostics(){return {map:this.map,room:parkRoom(this.map),status:this.status,selfId:this.selfId,peers:this.peers.size,sent:this.sent,received:this.received,relayConnections:Object.values(this.transport?.getRelaySockets()||{}).filter(s=>s.readyState===WebSocket.OPEN).length};}
}
