import {configureLampShadow} from './park-shadows.js?v=0.2.150';
import * as THREE from './vendor/three.module.js';
export const LAMP_TEXTURE='assets/marseille-eacbaa2f.png';
export const LAMP_POWER=250,LAMP_RANGE=52;
export function parkLampLocations(data){
 const ids=new Set(data.meshes.filter(m=>m.texture===LAMP_TEXTURE).flatMap(m=>m.objectIds));
 return data.objects.filter(o=>ids.has(o.index)).map(o=>{const position=o.bounds[0].map((v,i)=>(v+o.bounds[1][i])/160);return {object:o.index,position,emitterPosition:[position[0],o.bounds[0][1]/80-.15,position[2]]};});
}
function glowTexture(){
 const width=32,bytes=new Uint8Array(width*width*4);
 for(let y=0;y<width;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4,r=Math.hypot((x+.5)/width*2-1,(y+.5)/width*2-1);bytes[p]=bytes[p+1]=bytes[p+2]=255;bytes[p+3]=Math.round(Math.max(0,1-r)**3*255);}
 const texture=new THREE.DataTexture(bytes,width,width);texture.needsUpdate=true;return texture;
}
export class ParkLamps {
 constructor(scene,data){
  this.level=0;this.entries=[];const texture=glowTexture();
  for(const lamp of parkLampLocations(data)){
   const light=new THREE.PointLight(0xffdfaf,0,LAMP_RANGE,2);light.position.fromArray(lamp.emitterPosition);light.castShadow=false;configureLampShadow(light);light.name='park-lamp-'+lamp.object;
   const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:0xffe2b5,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));glow.position.fromArray(lamp.position);glow.scale.set(3.4,3.4,1);glow.name=light.name+'-glow';const halo=glow.clone();halo.material=glow.material.clone();halo.scale.set(7,7,1);halo.name=light.name+'-halo';scene.add(light,glow,halo);this.entries.push({...lamp,light,glow,halo});
  }
 }
 update(daylight){
  const t=Math.max(0,Math.min(1,(.75-daylight)/.65));this.level=t*t*(3-2*t);
  // Keep physical emitters stationary and active across the park. Selecting
  // nearest lights made distant surfaces change illumination as the rider moved.
  for(const {light,glow,halo} of this.entries){light.intensity=LAMP_POWER*this.level;light.visible=this.level>.001;glow.visible=halo.visible=this.level>.001;glow.material.opacity=this.level;halo.material.opacity=.32*this.level;}
 }
 fillAt(position){
  let amount=0;
  for(const {light} of this.entries){const distance=light.position.distanceTo(position);if(distance<LAMP_RANGE)amount+=this.level*LAMP_POWER/Math.max(4,distance*distance)*(1-(distance/LAMP_RANGE)**4)**2;}
  return Math.min(1.8,amount*.65);
 }
}
