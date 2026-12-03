import {Mesh,PlaneGeometry,ShaderMaterial,Vector2,Vector3,AdditiveBlending} from './vendor/three.module.js';
export const OUTDOOR_PARKS=new Set(['marseille','school-ii','ny-city','venice-beach','philadelphia','bullring','chopper-drop','skate-heaven']);
const defaultDirection=new Vector3(-.45,1,-.3).normalize();
const sunVertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w*0.999999;}`;
const sunFragment=`varying vec2 vUv;uniform float strength;uniform vec3 tint;
void main(){float r=length(vUv*2.0-1.0),disc=1.0-smoothstep(0.145,0.165,r),halo=exp(-r*8.0);
 gl_FragColor=vec4(tint*(disc*5.0+halo*0.04)*strength,clamp(disc+halo*0.15,0.0,1.0));
 #include <colorspace_fragment>
}`;
// A camera-centred celestial disc (~0.55deg diameter), not a lamp in the park.
// Non-Marseille direction matches the existing default skater shadow direction.
export class OutdoorSun {
 constructor(scene,map){
  this.outdoor=OUTDOOR_PARKS.has(map);this.direction=defaultDirection.clone();this.projected=new Vector3();this.rayEnd=new Vector3();this.uv=new Vector2(.5,.5);this.clock=1;this.visibility=0;this.clear=0;this.amount=0;
  this.mesh=new Mesh(new PlaneGeometry(24,24),new ShaderMaterial({vertexShader:sunVertex,fragmentShader:sunFragment,transparent:true,blending:AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false,fog:false,uniforms:{strength:{value:1},tint:{value:new Vector3(1,.96,.87)}}}));this.mesh.name='outdoor-sun-disc';this.mesh.renderOrder=-90;this.mesh.visible=false;if(this.outdoor)scene.add(this.mesh);
 }
 update(dt,camera,world,environment=null,flare=false){
  this.amount=0;if(!this.outdoor)return;
  const cloud=environment?.cloud??.2;this.direction.fromArray(environment?.sun?.direction??defaultDirection.toArray()).normalize();
  const strength=this.direction.y>0?Math.min(1,this.direction.y/.06)*(1-cloud)*(1-cloud)*(environment?.daylight??1):0;
  this.mesh.visible=strength>.005;this.mesh.material.uniforms.strength.value=strength;const warm=environment?.warmth??0;this.mesh.material.uniforms.tint.value.set(1,.96-warm*.18,.87-warm*.3);
  this.mesh.position.copy(camera.position).addScaledVector(this.direction,400);this.mesh.quaternion.copy(camera.quaternion);
  if(!flare||!this.mesh.visible){this.visibility=0;this.clear=0;this.clock=1;return;}
  camera.updateMatrixWorld();this.projected.copy(this.mesh.position).project(camera);const p=this.projected;
  if(p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1){this.visibility=0;this.clear=0;this.clock=1;return;}
  this.uv.set(p.x*.5+.5,p.y*.5+.5);this.clock+=Math.max(0,dt);
  if(this.clock>=1/12){this.clock=0;this.rayEnd.copy(camera.position).addScaledVector(this.direction,camera.far);this.clear=world?.cameraBlocker(camera.position,this.rayEnd)?0:1;}
  this.visibility+=(this.clear-this.visibility)*(1-Math.exp(-12*Math.max(0,dt)));
  const edge=Math.max(Math.abs(p.x),Math.abs(p.y)),fade=Math.min(1,(1-edge)*5);this.amount=strength*this.visibility*Math.max(0,fade);
 }
}
