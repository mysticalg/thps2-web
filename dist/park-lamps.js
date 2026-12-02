import {configureLampShadow} from './park-shadows.js?v=0.2.60';
import * as THREE from './vendor/three.module.js';
export const LAMP_TEXTURE='assets/marseille-eacbaa2f.png';
export function parkLampLocations(data){
 const ids=new Set(data.meshes.filter(m=>m.texture===LAMP_TEXTURE).flatMap(m=>m.objectIds));
 return data.objects.filter(o=>ids.has(o.index)).map(o=>({object:o.index,position:o.bounds[0].map((v,i)=>(v+o.bounds[1][i])/160)}));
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
   const light=new THREE.PointLight(0xffdfaf,0,38,2);light.position.fromArray(lamp.position);light.castShadow=false;configureLampShadow(light);light.name='park-lamp-'+lamp.object;
   const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:0xffe2b5,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));glow.position.copy(light.position);glow.scale.set(2,2,1);glow.name=light.name+'-glow';scene.add(light,glow);this.entries.push({...lamp,light,glow});
  }
 }
 update(daylight){
  const t=Math.max(0,Math.min(1,(.75-daylight)/.65));this.level=t*t*(3-2*t);
  for(const {light,glow} of this.entries){light.intensity=70*this.level;light.visible=glow.visible=this.level>.001;glow.material.opacity=.65*this.level;}
 }
 fillAt(position){
  let amount=0;
  for(const {light} of this.entries){const distance=light.position.distanceTo(position);if(distance<38)amount+=this.level*70/Math.max(4,distance*distance)*(1-(distance/38)**4)**2;}
  return Math.min(1.2,amount*.55);
 }
}
