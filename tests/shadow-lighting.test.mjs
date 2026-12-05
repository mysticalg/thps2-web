import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../dist/vendor/three.module.js';import {ParkAtmosphere} from '../dist/park-atmosphere.js';import {sunShadowCenter} from '../dist/park-shadows.js';
test('skater shadow strength follows direct versus ambient lighting and blends nearby park lamps',()=>{
 const a={sun:{castShadow:true,intensity:1.6,position:new T.Vector3(0,100,0),target:{position:new T.Vector3()}},ambient:{intensity:1.5}};const sunny=ParkAtmosphere.prototype.shadowLight.call(a,new T.Vector3());a.sun.intensity=.08;const cloudy=ParkAtmosphere.prototype.shadowLight.call(a,new T.Vector3());assert(sunny.opacity>cloudy.opacity);assert(sunny.opacity<=.5&&sunny.opacity>.4&&cloudy.opacity>.08&&cloudy.opacity<sunny.opacity);
 a.sun.castShadow=false;const lamps=[0,2].map(x=>{const light=new T.PointLight();light.position.set(x,10,0);return {light};});a.lamps={entries:lamps,shadowLamp:lamps[0],fillAt:()=>.3};const blend=ParkAtmosphere.prototype.shadowLight.call(a,new T.Vector3(2,0,0));assert(blend.position.x>0&&blend.position.x<2);assert(blend.position.y>10&&blend.position.y<12);a.lamps=null;const ambient=ParkAtmosphere.prototype.shadowLight.call(a,new T.Vector3());assert(ambient.ambient);assert.equal(ambient.direction.y,-1);assert.equal(ambient.opacity,.5);
});
test('a high air does not lift the park shadow volume away from the ground anchor',()=>{
 const scene=new T.Scene();scene.background=new T.Color();scene.fog=new T.Fog(0,10,200);const e={sun:{direction:[0,.3,.95]},daylight:1,cloud:0,warmth:0,wet:0,brightness:1,precipitation:0,windDirection:0,windSpeed:0,rain:false,snow:false,fogNear:10,fogFar:200},a=new ParkAtmosphere(scene,{snapshot:()=>e},{loadTexture:()=>new T.Texture()}),anchor=new T.Vector3(5,0,5),camera=new T.PerspectiveCamera();a.update(1/60,camera,new Map(),new T.Vector3(5,30,5),anchor);const expected=sunShadowCenter(anchor,new T.Vector3(...e.sun.direction).normalize());assert(a.sun.target.position.distanceTo(expected)<1e-9);const before=a.sun.target.position.clone();a.update(1/60,camera,new Map(),new T.Vector3(5,60,5),anchor);assert(a.sun.target.position.distanceTo(before)<1e-9);
});

test('lamp shadow direction varies continuously across closest-light boundaries and the range cutoff',()=>{
 const lamps=[-12,12].map(x=>{const light=new T.PointLight();light.position.set(x,11,0);return {light};}),a={sun:{castShadow:false},lamps:{entries:lamps,fillAt:p=>Math.max(0,.5-Math.abs(p.x)/120)}};let last;for(let x=-70;x<=70;x+=.1){const p=new T.Vector3(x,2,0),l=ParkAtmosphere.prototype.shadowLight.call(a,p),d=l.position?p.clone().sub(l.position).normalize():l.direction;if(last)assert(d.distanceTo(last)<.035);last=d;}
});

test('daytime skater cast and body shadows restore their earlier strength independent of Full mode',()=>{
 const a={daylight:1,sun:{castShadow:false,intensity:1.6,position:new T.Vector3(0,100,0),target:{position:new T.Vector3()}},ambient:{intensity:1.5}};
 const l=ParkAtmosphere.prototype.shadowLight.call(a,new T.Vector3());assert.equal(l.opacity,.5);assert(Math.abs(l.selfIntensity*.88-.58)<1e-12);
 a.daylight=.5;a.sun.castShadow=true;const dusk=ParkAtmosphere.prototype.shadowLight.call(a,new T.Vector3());assert(dusk.opacity>.5&&dusk.opacity<.88);
});
