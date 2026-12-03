import test from 'node:test';import assert from 'node:assert/strict';
import {GraphicsEffects,graphicsEffects} from '../dist/graphics-effects.js';
import {Scene,PerspectiveCamera,HalfFloatType,UnsignedByteType,DepthStencilFormat} from '../dist/vendor/three.module.js';
function fixture(hdr=true){const calls=[],renderer={capabilities:{maxSamples:4},extensions:{has:()=>hdr},target:null,getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},render(scene,camera){calls.push({target:this.target,scene,camera});}},scene=new Scene(),camera=new PerspectiveCamera(66,16/9,.12,600),effects=new GraphicsEffects(),draw=(dt=1/60,extra={})=>effects.render(renderer,scene,camera,dt,{width:1280,height:720,...extra});return {calls,renderer,scene,camera,effects,draw};}
test('effects default to a direct draw without render targets, and validate saved settings',()=>{
 const f=fixture();f.draw();assert.equal(f.calls.length,1);assert.equal(f.calls[0].scene,f.scene);assert.equal(f.effects.resources,null);assert.deepEqual(graphicsEffects({motion:'bad',bloom:99,colour:null,vignette:true}),graphicsEffects());assert.deepEqual(graphicsEffects(null),graphicsEffects());
});
test('lens flare shares the output pass outdoors and costs no pass indoors when used alone',()=>{
 const f=fixture();f.effects.configure({flare:'subtle'});f.draw(1/60,{sun:{outdoor:false,uv:{x:.5,y:.5},amount:0}});assert.equal(f.calls.length,1);assert.equal(f.effects.resources,null);f.calls.length=0;f.draw(1/60,{sun:{outdoor:true,uv:{x:.4,y:.6},amount:.8}});assert.equal(f.calls.length,2);assert.equal(f.effects.resources.output.uniforms.sunAmount.value,.8*.7);f.draw(1/60,{sun:{outdoor:true,uv:{x:.4,y:.6},amount:0}});assert.equal(f.effects.resources.output.uniforms.sunAmount.value,0);
});
test('colour and motion share one output pass, bloom adds only two quarter-resolution passes, and buffers are reused',()=>{
 const f=fixture();f.effects.configure({motion:'subtle',colour:'natural'});f.draw();let r=f.effects.resources;assert.equal(f.calls.length,2);assert.equal(r.target.texture.type,HalfFloatType);assert.equal(r.target.samples,2);assert(r.target.stencilBuffer,'projected skater shadows keep their overlap stencil');assert.equal(r.target.depthTexture.format,DepthStencilFormat);assert.equal(r.output.uniforms.shutter.value,0);f.camera.position.x=.2;f.draw();assert(r.output.uniforms.shutter.value>0);assert.equal(f.effects.resources,r);assert.equal(f.renderer.target,null);
 f.effects.configure({bloom:'subtle'});f.calls.length=0;f.draw();assert.equal(f.calls.length,4);assert.equal(r.glowA.width,320);assert.equal(r.glowA.height,180);assert.equal(f.calls.filter(c=>c.scene===f.scene).length,1,'the park and its shadows draw once');assert.equal(f.calls.at(-1).target,null);
 f.draw(1/60,{width:640,height:480});assert.equal(r.target.width,640);assert.equal(r.glowA.width,160);assert.equal(r.output.uniforms.shutter.value,0);let disposed=false;r.target.addEventListener('dispose',()=>disposed=true);f.effects.configure({});assert(disposed);assert.equal(f.effects.resources,null);f.calls.length=0;f.draw();assert.equal(f.calls.length,1);
});
test('blur history resets on camera cuts, pause/resume, long frames, resizing and effect changes; byte targets cover non-HDR devices',()=>{
 const f=fixture(false);f.effects.configure({motion:'strong'});f.draw();assert.equal(f.effects.resources.target.texture.type,UnsignedByteType);const shutter=()=>f.effects.resources.output.uniforms.shutter.value;
 f.camera.position.x+=.1;f.draw();assert(shutter()>0);
 f.camera.position.x+=50;f.draw();assert.equal(shutter(),0);f.camera.rotateY(Math.PI/2);f.draw();assert.equal(shutter(),0);f.draw(.3);assert.equal(shutter(),0);f.draw(1/60,{active:false});assert.equal(shutter(),0);f.draw();assert.equal(shutter(),0);f.draw();assert(shutter()>0);f.effects.reset();f.draw();assert.equal(shutter(),0);
});
test('an interrupted post-processing draw restores the caller’s render target',()=>{
 const f=fixture();f.effects.configure({bloom:'subtle'});const original={};f.renderer.target=original;f.renderer.render=()=>{throw Error('draw failed');};assert.throws(()=>f.draw(),/draw failed/);assert.equal(f.renderer.target,original);
});
