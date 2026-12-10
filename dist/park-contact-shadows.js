import {configureParkShadowBounds} from './park-shadows.js?v=0.2.152';
import * as THREE from './vendor/three.module.js';
export const PARK_SHADOW_FLOOR=.12;
export const parkShadowFloor={value:.7};
export function setParkShadowDaylight(daylight){const t=Math.max(0,Math.min(1,daylight));parkShadowFloor.value=(t<.05?.32:PARK_SHADOW_FLOOR)+(.7-(t<.05?.32:PARK_SHADOW_FLOOR))*t;}
// This zero-energy light is created before every other shadow-casting
// directional light, so its terrain-only map is slot zero in the pinned
// renderer's stable shadow-first light ordering.
const visibilityGLSL=`
uniform float parkShadowFloor;
float parkContactVisibility() {
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vec4 coord = vDirectionalShadowCoord[0];
  vec2 uv = coord.xy / coord.w;
  float edge = smoothstep(0.0, 0.10, min(min(uv.x, 1.0-uv.x), min(uv.y, 1.0-uv.y)));
  DirectionalLightShadow contactLight = directionalLightShadows[0];
  float visibility = getShadow(directionalShadowMap[0], contactLight.shadowMapSize, contactLight.shadowIntensity, contactLight.shadowBias, contactLight.shadowRadius, coord);
  return mix(1.0, visibility, edge);
 #else
  return 1.0;
 #endif
}
`;
function hook(material,projected){
 const compile=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey.bind(material);
 material.userData.parkContactShadow=true;
 material.onBeforeCompile=shader=>{compile(shader);shader.uniforms.parkShadowFloor=parkShadowFloor;shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/receiveShadow/g,'false')).replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+visibilityGLSL).replace('#include <opaque_fragment>',projected?`float groundShade = mix(parkShadowFloor, 1.0, parkContactVisibility());
  float matchedAlpha = max(0.0, 1.0 - (1.0 - opacity) / groundShade);
  diffuseColor.a *= matchedAlpha / max(opacity, 0.000001);
  outgoingLight = vec3(0.0);
  #include <opaque_fragment>`:`float groundShade = mix(parkShadowFloor, 1.0, parkContactVisibility());
  #include <opaque_fragment>`).replace('#include <colorspace_fragment>',projected?'#include <colorspace_fragment>':'#include <colorspace_fragment>\n gl_FragColor.rgb *= groundShade;');};
 material.customProgramCacheKey=()=>key()+'|park-contact-'+(projected?'projected':'receiver')+'-v2';
}
export const configureParkContactReceiver=material=>hook(material,false);
export const configureProjectedContactShadow=material=>hook(material,true);
export function matchedShadowAlpha(opacity,visibility,floor=PARK_SHADOW_FLOOR){const shade=floor+(1-floor)*visibility;return Math.max(0,1-(1-opacity)/shade);}
export class ParkContactShadows {
 constructor(scene){
  this.light=new THREE.DirectionalLight(0xffffff,0);this.light.name='park-contact-shadow-light';this.light.castShadow=true;
  const s=this.light.shadow;s.mapSize.set(2048,2048);Object.assign(s.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:180});s.camera.layers.set(0);s.camera.updateProjectionMatrix();s.bias=-.00012;s.normalBias=0;s.autoUpdate=false;
  scene.add(this.light,this.light.target);this.center=new THREE.Vector3();this.nightDirection=new THREE.Vector3(.45,-1,.3).normalize();this.fixedCenter=new THREE.Vector3();this.direction=new THREE.Vector3();this.lastCenter=new THREE.Vector3(Infinity,Infinity,Infinity);this.lastDirection=new THREE.Vector3();
 }
 setPark(data,emitters=[]){
  configureParkShadowBounds(this.light,data,emitters);this.fixedCenter=this.light.userData.parkShadowCenter?.clone()||new THREE.Vector3();
  const nearest=emitters.reduce((best,p)=>!best||p.distanceToSquared(this.fixedCenter)<best.distanceToSquared(this.fixedCenter)?p:best,null);
  if(nearest){this.nightDirection.copy(this.fixedCenter).sub(nearest).normalize();if(this.nightDirection.lengthSq()<1e-8)this.nightDirection.set(.45,-1,.3).normalize();}
  this.lastCenter.set(Infinity,Infinity,Infinity);this.light.shadow.needsUpdate=true;
 }
 quality(mode){const size=mode==='performance'?1024:2048;if(this.light.shadow.mapSize.x===size)return;this.light.shadow.map?.dispose();this.light.shadow.map=null;this.light.shadow.mapSize.set(size,size);this.light.shadow.needsUpdate=true;}
 update(lighting,mode){
  this.light.castShadow=mode!=='off';
  // Scenery uses world-fixed lamp geometry, never the rider's lamp blend.
  const d=this.direction.copy(lighting?.sunDirection||this.nightDirection).normalize(),c=this.center.copy(this.fixedCenter);
  if(c.distanceToSquared(this.lastCenter)>1e-8||d.distanceToSquared(this.lastDirection)>1e-8||!this.light.shadow.map){this.light.shadow.needsUpdate=true;this.lastCenter.copy(c);this.lastDirection.copy(d);}
  this.light.target.position.copy(c);this.light.position.copy(c).addScaledVector(d,-(this.light.userData.parkShadowDistance??80));
 }
}
