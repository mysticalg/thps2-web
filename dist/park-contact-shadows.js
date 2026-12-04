import * as THREE from './vendor/three.module.js';
export const PARK_SHADOW_FLOOR=.12;
// This zero-energy light is created before every other shadow-casting
// directional light, so its terrain-only map is slot zero in the pinned
// renderer's stable shadow-first light ordering.
const visibilityGLSL=`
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
 material.onBeforeCompile=shader=>{compile(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+visibilityGLSL).replace('#include <opaque_fragment>',projected?`float groundShade = mix(0.12, 1.0, parkContactVisibility());
  float matchedAlpha = max(0.0, 1.0 - (1.0 - opacity) / groundShade);
  diffuseColor.a *= matchedAlpha / max(opacity, 0.000001);
  outgoingLight = vec3(0.0);
  #include <opaque_fragment>`:`float groundShade = mix(0.12, 1.0, parkContactVisibility());
  #include <opaque_fragment>`).replace('#include <colorspace_fragment>',projected?'#include <colorspace_fragment>':'#include <colorspace_fragment>\n gl_FragColor.rgb *= groundShade;');};
 material.customProgramCacheKey=()=>key()+'|park-contact-'+(projected?'projected':'receiver')+'-v1';
}
export const configureParkContactReceiver=material=>hook(material,false);
export const configureProjectedContactShadow=material=>hook(material,true);
export function matchedShadowAlpha(opacity,visibility){const shade=PARK_SHADOW_FLOOR+(1-PARK_SHADOW_FLOOR)*visibility;return Math.max(0,1-(1-opacity)/shade);}
export class ParkContactShadows {
 constructor(scene){
  this.light=new THREE.DirectionalLight(0xffffff,0);this.light.name='park-contact-shadow-light';this.light.castShadow=true;
  const s=this.light.shadow;s.mapSize.set(1024,1024);Object.assign(s.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:180});s.camera.layers.set(0);s.camera.updateProjectionMatrix();s.bias=-.00012;s.normalBias=0;s.autoUpdate=false;
  scene.add(this.light,this.light.target);this.center=new THREE.Vector3();this.direction=new THREE.Vector3();this.lastCenter=new THREE.Vector3(Infinity,Infinity,Infinity);this.lastDirection=new THREE.Vector3();
 }
 quality(mode){const size=mode==='high'?2048:mode==='performance'?512:1024;if(this.light.shadow.mapSize.x===size)return;this.light.shadow.map?.dispose();this.light.shadow.map=null;this.light.shadow.mapSize.set(size,size);this.light.shadow.needsUpdate=true;}
 update(anchor,lighting,mode){
  this.light.castShadow=mode!=='off';const d=this.direction.copy(lighting?.direction||new THREE.Vector3(.45,-1,.3)).normalize();if(d.y>-.05)d.set(0,-1,0);
  const right=new THREE.Vector3().crossVectors(d,new THREE.Vector3(0,1,0));if(right.lengthSq()<1e-8)right.set(1,0,0);right.normalize();const up=new THREE.Vector3().crossVectors(right,d).normalize(),step=48/this.light.shadow.mapSize.x,c=this.center.copy(anchor);for(const axis of [right,up])c.addScaledVector(axis,Math.round(c.dot(axis)/step)*step-c.dot(axis));
  if(c.distanceToSquared(this.lastCenter)>1e-8||d.distanceToSquared(this.lastDirection)>1e-8||!this.light.shadow.map)this.light.shadow.needsUpdate=true;
  this.lastCenter.copy(c);this.lastDirection.copy(d);this.light.target.position.copy(c);this.light.position.copy(c).addScaledVector(d,-80);
 }
}
