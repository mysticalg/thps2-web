import {setParkShadowDaylight} from './park-contact-shadows.js?v=0.2.136';
import {configureSunShadow,configureParkShadowBounds,updateParkShadows} from './park-shadows.js?v=0.2.136';
import * as THREE from './vendor/three.module.js';
import {releaseAssetUrl} from './asset-url.js?v=0.2.136';
import {SKY_TEXTURES} from './hd-park.js?v=0.2.136';
import {ParkLamps,LAMP_RANGE} from './park-lamps.js?v=0.2.136';
export class ParkAtmosphere {
 constructor(scene,weather,{loader=new THREE.TextureLoader(),loadTexture=path=>loader.load(releaseAssetUrl(path))}={}){
  this.scene=scene;this.weather=weather;this.clock=0;this.lastUi='';
  this.ambient=new THREE.HemisphereLight(0xc8ddff,0x68604f,1.5);this.sun=new THREE.DirectionalLight(0xffe9cb,.8);scene.add(this.ambient,this.sun,this.sun.target);configureSunShadow(this.sun);
  const load=path=>{const texture=loadTexture(path);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.wrapS=THREE.RepeatWrapping;return texture;};
  const uniforms={clearSky:{value:load(SKY_TEXTURES.clear)},overcastSky:{value:load(SKY_TEXTURES.overcast)},nightSky:{value:load(SKY_TEXTURES.night)},daylight:{value:1},cloud:{value:0},warmth:{value:0},fogColour:{value:new THREE.Color(0xaac4d6)}};
  const material=new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,fog:false,
   vertexShader:'varying vec2 skyUV; void main(){skyUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:`uniform sampler2D clearSky;uniform sampler2D overcastSky;uniform sampler2D nightSky;uniform float daylight;uniform float cloud;uniform float warmth;uniform vec3 fogColour;varying vec2 skyUV;
    void main(){vec3 day=texture2D(clearSky,skyUV).rgb;vec3 clouds=texture2D(overcastSky,skyUV).rgb;vec3 night=texture2D(nightSky,skyUV).rgb;
    float cover=smoothstep(0.35,0.95,cloud);day=mix(day,clouds,cover);day=mix(day,day*vec3(1.35,0.8,0.56),warmth*(1.0-skyUV.y)*0.8);
    night=mix(night,clouds*vec3(0.017,0.025,0.045),cover);vec3 sky=mix(night,day,daylight);sky=mix(fogColour,sky,smoothstep(0.0,0.16,skyUV.y));gl_FragColor=vec4(sky,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(450,64,32,0,Math.PI*2,0,Math.PI/2),material);this.sky.frustumCulled=false;this.sky.renderOrder=-100;scene.add(this.sky);
  const count=1000,positions=new Float32Array(count*6);this.drops=Array.from({length:count},(_,i)=>({x:(Math.random()-.5)*65,y:Math.random()*45-12,z:(Math.random()-.5)*65,seed:i*.17}));
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setDrawRange(0,0);
  this.rain=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xb4cbdc,transparent:true,opacity:.5,depthWrite:false,fog:true}));this.rain.frustumCulled=false;scene.add(this.rain);
  this.snow=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xe4eef6,size:.11,transparent:true,opacity:.85,depthWrite:false,fog:true}));this.snow.frustumCulled=false;scene.add(this.snow);
 }
 shadowLight(position){
  const day=Math.max(0,Math.min(1,this.daylight??(this.sun.castShadow?1:0)));
  if(this.sun.castShadow||day>.5){const normal=Math.min(.5,.08+.85*this.sun.intensity/Math.max(.01,this.ambient.intensity+this.sun.intensity)),dark=Math.min(.88,.6+.6*this.sun.intensity/Math.max(.01,this.ambient.intensity+this.sun.intensity));return {direction:this.sun.target.position.clone().sub(this.sun.position).normalize(),opacity:dark+(normal-dark)*day,selfIntensity:1+(.58/.88-1)*day};}
  const source=new THREE.Vector3();let weight=0;
  for(const {light} of this.lamps?.entries||[]){if(!light.visible)continue;const d=light.position.distanceTo(position);if(d>=LAMP_RANGE)continue;const w=(1-(d/LAMP_RANGE)**4)**2/Math.max(4,d*d);source.addScaledVector(light.position,w);weight+=w;}
  const fill=this.lamps?.fillAt?.(position)??0,t=Math.min(1,fill/.45),influence=t*t*(3-2*t);
  if(weight>1e-9){source.multiplyScalar(1/weight);const blended=position.clone().add(new THREE.Vector3(0,12,0)).lerp(source,influence);return {position:blended,opacity:.5+.34*influence,selfIntensity:.7+.3*influence};}
  return {direction:new THREE.Vector3(0,-1,0),opacity:.5,ambient:true,selfIntensity:.7};
 }
 parkShadowLight(){
  const direction=this.sun.target.position.clone().sub(this.sun.position).normalize();
  return this.sun.intensity>.03&&direction.y<-.06?{sunDirection:direction}:null;
 }
 setPark(data){this.lamps=new ParkLamps(this.scene,data);configureParkShadowBounds(this.sun,data,this.lamps.entries.map(e=>e.light.position));}
 update(dt,camera,materials,skaterPosition=camera.position,shadowPosition=skaterPosition){
  const e=this.weather.snapshot();this.daylight=e.daylight;setParkShadowDaylight(e.daylight);this.clock+=dt;this.sky.position.copy(camera.position);
  const uniforms=this.sky.material.uniforms;uniforms.daylight.value=e.daylight;uniforms.cloud.value=e.cloud;uniforms.warmth.value=e.warmth;
  const fog=new THREE.Color(0x091020).lerp(new THREE.Color(0xb5c6d2).lerp(new THREE.Color(0x969ca1),e.cloud*.7),e.daylight);fog.lerp(new THREE.Color(0xb3987b),e.warmth*.35);
  this.scene.background.copy(fog);this.scene.fog.color.copy(fog);this.scene.fog.near=e.fogNear;this.scene.fog.far=e.fogFar;uniforms.fogColour.value.copy(fog);
  this.ambient.intensity=.24+e.daylight*.7;this.sun.intensity=Math.max(0,e.sun.direction[1])*(1-e.cloud*.9)*1.9;
  this.lamps?.update(e.daylight);
  this.sun.color.setHex(0xfff5e3).lerp(new THREE.Color(0xffb36b),e.warmth);updateParkShadows(this.sun,this.lamps,shadowPosition,e.sun.direction,dt);
  const tint=new THREE.Color(0x9baed4).lerp(new THREE.Color(0xffffff),e.daylight).multiplyScalar(e.brightness);tint.lerp(new THREE.Color(0xffdbb5).multiplyScalar(e.brightness),e.warmth*.25);
  if(this.lamps)tint.add(new THREE.Color(0xffdfaf).multiplyScalar(this.lamps.fillAt(skaterPosition)));
  for(const material of materials.values()){
   if((material.isMeshBasicMaterial||material.userData.skaterSelfShadow)&&!material.transparent)material.color.copy(tint);
   if(material.isMeshStandardMaterial){material.color.setScalar(1-e.wet*.18);material.roughness=.92-e.wet*.3;if(material.userData.parkLamp)material.emissiveIntensity=(this.lamps?.level??0)*2.8;}
  }
  const count=Math.floor(e.precipitation*this.drops.length),attribute=this.rain.geometry.attributes.position,a=attribute.array,wind=e.windDirection*Math.PI/180,wx=-Math.sin(wind)*e.windSpeed*.2,wz=-Math.cos(wind)*e.windSpeed*.2;
  this.rain.visible=e.rain;this.snow.visible=e.snow;this.rain.position.copy(camera.position);this.snow.position.copy(camera.position);
  if(e.rain||e.snow){
   for(let i=0;i<count;i++){const d=this.drops[i],speed=e.snow?2:22;d.y-=dt*speed;d.x+=dt*(wx+(e.snow?Math.sin(this.clock+d.seed):0));d.z+=dt*wz;if(d.y< -12)d.y+=45;if(d.x>32.5)d.x-=65;if(d.x< -32.5)d.x+=65;if(d.z>32.5)d.z-=65;if(d.z< -32.5)d.z+=65;
    const at=i*6;a[at]=d.x;a[at+1]=d.y;a[at+2]=d.z;a[at+3]=d.x-wx*.03;a[at+4]=d.y+(e.snow?0:.65);a[at+5]=d.z-wz*.03;
   }attribute.needsUpdate=true;this.rain.geometry.setDrawRange(0,count*2);
  }
  return e;
 }
}
