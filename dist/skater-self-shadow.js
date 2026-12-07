import {materialLightStrength} from './material-lighting.js?v=0.2.147';
import * as THREE from './vendor/three.module.js';
export const SKATER_SHADOW_LAYER=1;
// Keep the original albedo/vertex colours and weather tint. Only actual
// shadow-map visibility darkens them; conventional relighting would double
// the lighting already present in the source character artwork.
export function configureSkaterSelfShadow(material){
 const compile=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey.bind(material);
 material.userData.skaterSelfShadow=true;
 material.onBeforeCompile=shader=>{compile(shader);shader.uniforms.materialLightStrength=materialLightStrength;shader.fragmentShader='uniform float materialLightStrength;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <opaque_fragment>','float sheenMask = smoothstep(0.12, 0.65, dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))); outgoingLight = (diffuseColor.rgb + 0.04 * reflectedLight.directDiffuse + 0.25 * sheenMask * reflectedLight.directSpecular) * mix(1.0, getShadowMask(), 0.88); vec3 materialIrradiance=clamp((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(0.08)),vec3(0.3),vec3(1.5)); vec3 materialNatural=(diffuseColor.rgb*(0.75+0.25*materialIrradiance)+0.12*reflectedLight.directSpecular)*mix(1.0,getShadowMask(),0.88); outgoingLight=mix(outgoingLight,materialNatural,materialLightStrength);\n#include <opaque_fragment>');};
 material.customProgramCacheKey=()=>key()+'|skater-self-shadow-v3';
}
// The pinned renderer filters shadow casters with the view camera's layers.
// Split its existing pass by light and restore the view filter even on error.
export function isolateSkaterShadowPass(renderer,selfLight){
 const maps=renderer.shadowMap;if(typeof maps.render!=='function')return;
 const render=maps.render.bind(maps);
 maps.render=(lights,scene,camera)=>{
  if(!maps.enabled||!maps.autoUpdate&&!maps.needsUpdate)return;
  const mask=camera.layers.mask,park=lights.filter(l=>l!==selfLight),skaters=lights.filter(l=>l===selfLight);
  try{for(const [group,layers] of [[park,mask&~(1<<SKATER_SHADOW_LAYER)],[skaters,1<<SKATER_SHADOW_LAYER]]){if(!group.length)continue;camera.layers.mask=layers;maps.needsUpdate=true;render(group,scene,camera);}}
  finally{camera.layers.mask=mask;}
 };
}
export class SkaterSelfShadow {
 constructor(scene,renderer=null){
  // A zero-energy light provides a depth map without adding any illumination
  // or a second ground shadow. Only skaters occupy this shadow-camera layer.
  this.light=new THREE.DirectionalLight(0xffffff,0);this.light.name='skater-self-shadow-light';this.light.castShadow=true;
  const s=this.light.shadow;s.mapSize.set(1024,1024);Object.assign(s.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:32});s.camera.layers.set(SKATER_SHADOW_LAYER);s.camera.updateProjectionMatrix();s.bias=-.00025;s.normalBias=0;
  scene.add(this.light,this.light.target);if(renderer)isolateSkaterShadowPass(renderer,this.light);this.direction=new THREE.Vector3();this.lighting=null;
 }
 update(position,lighting,mode,atmosphere,dt=1/60){
  this.light.castShadow=mode!=='off';const alpha=1-Math.exp(-8*Math.max(0,dt)),desired=lighting?.position?position.clone().sub(lighting.position).normalize():lighting?.direction?.clone().normalize()||new THREE.Vector3(.45,-1,.3).normalize(),opacity=lighting?.opacity??.88,intensity=lighting?.selfIntensity??(lighting?.ambient ? .7 : 1);
  if(!this.initialized){this.direction.copy(desired);this.opacity=opacity;this.intensity=intensity;this.initialized=true;}else{this.direction.lerp(desired,alpha).normalize();this.opacity+=(opacity-this.opacity)*alpha;this.intensity+=(intensity-this.intensity)*alpha;}
  this.lighting={direction:this.direction,opacity:this.opacity,ambient:!!lighting?.ambient};this.light.position.copy(position).addScaledVector(this.direction,-12);this.light.target.position.copy(position);this.light.shadow.intensity=this.intensity;
  // Fixed park maps are cached until their world light changes. The animated map
  // updates each rendered frame, including in the default Skaters mode.
  const lights=atmosphere?[atmosphere.sun,...(atmosphere.lamps?.entries||[]).map(e=>e.light)]:[];
  for(const light of lights){light.shadow.autoUpdate=false;if(mode!=='full')light.castShadow=false;}
 }
}
