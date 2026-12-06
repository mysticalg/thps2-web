import {Scene,Mesh,PlaneGeometry,ShaderMaterial,OrthographicCamera,WebGLRenderTarget,DepthTexture,Matrix4,Vector2,Vector3,Quaternion,LinearSRGBColorSpace,HalfFloatType,UnsignedByteType,UnsignedInt248Type,DepthStencilFormat,LinearFilter} from './vendor/three.module.js';

export function graphicsEffects(value={}){
 const choice=(v,values)=>values.includes(v)?v:values[0];
 return {skater:choice(value?.skater,['original','smooth']),lighting:choice(value?.lighting,['original','natural']),occlusion:choice(value?.occlusion,['off','subtle']),lens:choice(value?.lens,['normal','fisheye']),motion:choice(value?.motion,['off','subtle','strong']),bloom:choice(value?.bloom,['off','subtle','strong']),colour:choice(value?.colour,['original','natural','film']),vignette:value?.vignette==='subtle'?'subtle':'off',flare:choice(value?.flare,['off','subtle','strong'])};
}
export const effectsEnabled=(s,outdoor=true)=>s.occlusion==='subtle'||s.lens==='fisheye'||s.motion!=='off'||s.bloom!=='off'||s.colour!=='original'||s.vignette!=='off'||outdoor&&s.flare!=='off';
const vertexShader=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;
const bloomFragment=`varying vec2 vUv;
uniform sampler2D tColor;
uniform vec2 stepUv;
uniform float extractBright;
vec3 readLight(vec2 uv){vec3 c=texture2D(tColor,clamp(uv,vec2(0.0),vec2(1.0))).rgb;
 float peak=max(c.r,max(c.g,c.b));return c*mix(1.0,smoothstep(0.75,1.25,peak),extractBright);}
void main(){vec3 c=readLight(vUv)*0.227027;
 c+=(readLight(vUv+stepUv*1.384615)+readLight(vUv-stepUv*1.384615))*0.316216;
 c+=(readLight(vUv+stepUv*3.230769)+readLight(vUv-stepUv*3.230769))*0.070270;
 gl_FragColor=vec4(c,1.0);}`;
const outputFragment=`varying vec2 vUv;
uniform sampler2D tColor,tDepth,tBloom;
uniform mat4 inverseViewProjection,previousViewProjection,inverseProjection;
uniform vec2 resolution;
uniform float shutter,bloom,colour,vignette,nearPlane,farPlane,occlusion,aoSamples,lens;
uniform vec2 sunUV;
uniform float sunAmount;
float viewDepth(float d){return 2.0*nearPlane*farPlane/(farPlane+nearPlane-(d*2.0-1.0)*(farPlane-nearPlane));}
vec2 lensUV(vec2 uv){vec2 p=uv*2.0-1.0;float aspect=resolution.x/resolution.y;float radius=dot(p*vec2(aspect,1.0),p*vec2(aspect,1.0))/(aspect*aspect+1.0);return (p*(1.0+lens*radius)/(1.0+lens))*0.5+0.5;}
vec3 viewPoint(vec2 uv,float depth){vec4 p=inverseProjection*vec4(uv*2.0-1.0,depth*2.0-1.0,1.0);return p.xyz/p.w;}
void main(){
 vec2 sampleUV=lensUV(vUv);
 vec3 c=texture2D(tColor,sampleUV).rgb;
 if(occlusion>0.0){float depth=texture2D(tDepth,sampleUV).r;if(depth<0.9999){
  vec3 p=viewPoint(sampleUV,depth),n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,-p)<0.0)n=-n;float radius=clamp(resolution.y*0.35/max(1.0,-p.z),2.0,22.0),sum=0.0;
  for(int i=0;i<8;i++){if(float(i)>=aoSamples)break;float a=float(i)*6.2831853/aoSamples;vec2 uv=sampleUV+vec2(cos(a),sin(a))*radius/resolution;
   if(uv.x>0.0&&uv.y>0.0&&uv.x<1.0&&uv.y<1.0){float d=texture2D(tDepth,uv).r;if(d<0.9999){vec3 delta=viewPoint(uv,d)-p;float distance=length(delta);sum+=(1.0-smoothstep(0.05,0.7,distance))*smoothstep(0.02,0.12,dot(n,delta));}}}
  float shade=min(0.14,sum/aoSamples*occlusion);c*=1.0-shade*smoothstep(0.02,0.25,dot(c,vec3(0.2126,0.7152,0.0722)));
 }}
 if(shutter>0.0){
  float depth=texture2D(tDepth,sampleUV).r;
  vec4 world=inverseViewProjection*vec4(sampleUV*2.0-1.0,depth*2.0-1.0,1.0);
  world/=max(abs(world.w),0.000001);
  vec4 prior=previousViewProjection*world;
  if(prior.w>0.000001){
   vec2 velocity=(sampleUV-(prior.xy/prior.w*0.5+0.5))*shutter;
   float pixels=length(velocity*resolution);velocity*=min(1.0,14.0/max(pixels,0.000001));
   if(pixels>0.25){float total=1.0,centerDepth=viewDepth(depth);
    for(int i=1;i<6;i++){vec2 uv=sampleUV-velocity*(float(i)/5.0);
     if(uv.x>=0.0&&uv.y>=0.0&&uv.x<=1.0&&uv.y<=1.0){
      float other=viewDepth(texture2D(tDepth,uv).r);
      float weight=1.0-smoothstep(max(0.35,centerDepth*0.04),max(0.7,centerDepth*0.08),abs(other-centerDepth));
      c+=texture2D(tColor,uv).rgb*weight;total+=weight;
     }
    }c/=total;
   }
  }
 }
 if(bloom>0.0)c+=texture2D(tBloom,sampleUV).rgb*bloom;
 if(sunAmount>0.0){
  float clear=smoothstep(0.9998,0.99998,texture2D(tDepth,sunUV).r);
  vec2 aspect=vec2(resolution.x/resolution.y,1.0),d=(sampleUV-sunUV)*aspect;
  float glow=exp(-length(d)*14.0)*0.10,streak=exp(-abs(d.y)*650.0)*exp(-abs(d.x)*9.0)*0.07;
  vec2 axis=vec2(0.5)-sunUV;
  vec2 g1=(sampleUV-(vec2(0.5)+axis*0.6))*aspect,g2=(sampleUV-(vec2(0.5)+axis*1.25))*aspect;
  float ghost=exp(-dot(g1,g1)*2400.0),ring=exp(-pow((length(g2)-0.045)*90.0,2.0));
  c+=sunAmount*clear*(vec3(1.0,0.82,0.57)*(glow+streak)+vec3(0.2,0.42,0.5)*ghost*0.025+vec3(0.55,0.28,0.12)*ring*0.025);
 }
 if(colour>0.5){
  // Soft highlight compression with lifted shadows, avoiding a dark night preset.
  if(colour>1.5){c=c/(1.0+c*0.12)*1.08;c*=vec3(1.025,1.0,0.975);}
  float luminance=dot(c,vec3(0.2126,0.7152,0.0722));
  c=mix(vec3(luminance),c,colour>1.5?0.94:1.025);
  c=max(vec3(0.0),(c-0.18)*(colour>1.5?1.045:1.02)+0.18+0.004);
 }
 if(vignette>0.0){vec2 d=vUv*2.0-1.0;c*=1.0-0.16*vignette*smoothstep(0.35,1.35,dot(d,d));}
 gl_FragColor=vec4(max(c,vec3(0.0)),1.0);
 #include <colorspace_fragment>
}`;

// Camera reprojection blur uses the current colour/depth only: no frame trails,
// extra shadow renders or HUD blur. Bloom uses two quarter-resolution passes.
export class GraphicsEffects {
 constructor(){this.settings=graphicsEffects();this.resources=null;this.currentVP=new Matrix4();this.previousVP=new Matrix4();this.lastPosition=new Vector3();this.lastQuaternion=new Quaternion();this.lastProjection=new Matrix4();this.reset();}
 reset(){this.history=false;}
 configure(settings){this.settings=graphicsEffects(settings);this.reset();if(!effectsEnabled(this.settings))this.dispose();}
 dispose(){if(this.resources){const r=this.resources;r.target.depthTexture.dispose();for(const target of [r.target,r.glowA,r.glowB])target.dispose();r.output.dispose();r.blur.dispose();r.quad.geometry.dispose();this.resources=null;}this.reset();}
 allocate(renderer,width,height){
  if(!this.resources){
   const type=renderer.extensions.has('EXT_color_buffer_float')?HalfFloatType:UnsignedByteType;
   const target=new WebGLRenderTarget(width,height,{type,minFilter:LinearFilter,magFilter:LinearFilter,depthBuffer:true,stencilBuffer:true});target.texture.colorSpace=LinearSRGBColorSpace;target.samples=Math.min(2,renderer.capabilities.maxSamples||0);target.depthTexture=new DepthTexture(width,height,UnsignedInt248Type);target.depthTexture.format=DepthStencilFormat;
   const glowA=new WebGLRenderTarget(1,1,{type,minFilter:LinearFilter,magFilter:LinearFilter,depthBuffer:false}),glowB=glowA.clone();
   const output=new ShaderMaterial({vertexShader,fragmentShader:outputFragment,toneMapped:false,depthTest:false,depthWrite:false,uniforms:{tColor:{value:target.texture},tDepth:{value:target.depthTexture},tBloom:{value:glowB.texture},inverseProjection:{value:new Matrix4()},occlusion:{value:0},aoSamples:{value:8},lens:{value:0},inverseViewProjection:{value:new Matrix4()},previousViewProjection:{value:this.previousVP},resolution:{value:new Vector2()},shutter:{value:0},bloom:{value:0},colour:{value:0},vignette:{value:0},nearPlane:{value:.12},farPlane:{value:600},sunUV:{value:new Vector2(.5,.5)},sunAmount:{value:0}}});
   const blur=new ShaderMaterial({vertexShader,fragmentShader:bloomFragment,toneMapped:false,depthTest:false,depthWrite:false,uniforms:{tColor:{value:null},stepUv:{value:new Vector2()},extractBright:{value:0}}});
   const pass=new Scene(),quad=new Mesh(new PlaneGeometry(2,2),output);quad.frustumCulled=false;pass.add(quad);this.resources={target,glowA,glowB,output,blur,pass,quad,camera:new OrthographicCamera(-1,1,1,-1,0,1),width:0,height:0};
  }
  const r=this.resources;if(r.width!==width||r.height!==height){r.width=width;r.height=height;r.target.setSize(width,height);r.glowA.setSize(Math.max(1,Math.ceil(width/4)),Math.max(1,Math.ceil(height/4)));r.glowB.setSize(r.glowA.width,r.glowA.height);r.output.uniforms.resolution.value.set(width,height);this.reset();}return r;
 }
 render(renderer,scene,camera,dt,{width,height,active=true,sun=null,quality='auto'}={}){
  if(!effectsEnabled(this.settings,!!sun?.outdoor)){this.reset();renderer.render(scene,camera);return;}
  width=Math.max(1,Math.floor(width));height=Math.max(1,Math.floor(height));
  const r=this.allocate(renderer,width,height),s=this.settings,u=r.output.uniforms,previousTarget=renderer.getRenderTarget();
  const originalFov=camera.fov;if(s.lens==='fisheye'){camera.fov=Math.min(105,originalFov+24);camera.updateProjectionMatrix();}
  camera.updateMatrixWorld();u.inverseProjection.value.copy(camera.projectionMatrix).invert();u.occlusion.value=s.occlusion==='subtle'?.45:0;u.aoSamples.value=quality==='performance'?4:8;u.lens.value=s.lens==='fisheye'?.28:0;this.currentVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const projectionCut=camera.projectionMatrix.elements.some((v,i)=>Math.abs(v-this.lastProjection.elements[i])>.1);
  const continuous=this.history&&active&&dt>0&&dt<.1&&!projectionCut&&camera.position.distanceToSquared(this.lastPosition)<144&&camera.quaternion.angleTo(this.lastQuaternion)<Math.PI/4;
  u.inverseViewProjection.value.copy(this.currentVP).invert();u.shutter.value=continuous&&s.motion!=='off'?(s.motion==='strong'?.85:.4)*Math.min(2,1/(60*dt)):0;
  u.bloom.value=s.bloom==='off'?0:s.bloom==='strong'?.28:.12;u.colour.value=s.colour==='film'?2:s.colour==='natural'?1:0;u.vignette.value=s.vignette==='subtle'?1:0;u.nearPlane.value=camera.near;u.farPlane.value=camera.far;
  u.sunAmount.value=s.flare!=='off'&&sun?sun.amount*(s.flare==='strong'?1.5:.7):0;if(sun){u.sunUV.value.copy(sun.uv);if(s.lens==='fisheye'){const scale=Math.tan(originalFov*Math.PI/360)/Math.tan(camera.fov*Math.PI/360);u.sunUV.value.subScalar(.5).multiplyScalar(scale).addScalar(.5);}}
  const info=renderer.info,autoReset=info?.autoReset;if(info){info.autoReset=false;info.reset();}
  try{
   renderer.setRenderTarget(r.target);renderer.render(scene,camera);
   if(u.bloom.value){r.quad.material=r.blur;r.blur.uniforms.tColor.value=r.target.texture;r.blur.uniforms.stepUv.value.set(1/r.glowA.width,0);r.blur.uniforms.extractBright.value=1;renderer.setRenderTarget(r.glowA);renderer.render(r.pass,r.camera);r.blur.uniforms.tColor.value=r.glowA.texture;r.blur.uniforms.stepUv.value.set(0,1/r.glowA.height);r.blur.uniforms.extractBright.value=0;renderer.setRenderTarget(r.glowB);renderer.render(r.pass,r.camera);}
   r.quad.material=r.output;renderer.setRenderTarget(previousTarget);renderer.render(r.pass,r.camera);
  }finally{renderer.setRenderTarget(previousTarget);if(info)info.autoReset=autoReset;if(camera.fov!==originalFov){camera.fov=originalFov;camera.updateProjectionMatrix();}}
  this.previousVP.copy(this.currentVP);this.lastPosition.copy(camera.position);this.lastQuaternion.copy(camera.quaternion);this.lastProjection.copy(u.inverseProjection.value).invert();this.history=active;
 }
}

export function fisheyeUV(x,y,aspect=1,strength=.28){const px=x*2-1,py=y*2-1,r=(px*px*aspect*aspect+py*py)/(aspect*aspect+1),scale=(1+strength*r)/(1+strength);return [(px*scale+1)/2,(py*scale+1)/2];}
