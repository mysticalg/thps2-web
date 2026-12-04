import * as THREE from './vendor/three.module.js';
const SPAN=48,MAP_SIZE=2048;
export function configureSunShadow(sun){
 sun.shadow.mapSize.set(MAP_SIZE,MAP_SIZE);Object.assign(sun.shadow.camera,{left:-SPAN/2,right:SPAN/2,top:SPAN/2,bottom:-SPAN/2,near:1,far:240});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00012;sun.shadow.normalBias=.04;
}
export function configureLampShadow(light){
 light.shadow.mapSize.set(512,512);light.shadow.camera.near=.15;light.shadow.camera.far=56;light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.00005;light.shadow.normalBias=.025;
}
// Cover the whole authored park instead of moving a small shadow window
// beneath the rider, whose edge could cross visible ramps during long shots.
export function configureParkShadowBounds(sun,data,emitters=[]){
 const bounds=new THREE.Box3();if(emitters.length){for(const p of emitters)bounds.expandByPoint(p);bounds.expandByScalar(32);}else for(const f of data.collision||[])for(const p of [f.a,f.b,f.c])bounds.expandByPoint(new THREE.Vector3(...p).multiplyScalar(1/80));if(bounds.isEmpty())return;
 const center=bounds.getCenter(new THREE.Vector3()),radius=bounds.getSize(new THREE.Vector3()).length()/2+8;sun.userData.parkShadowCenter=center;sun.userData.parkShadowDistance=radius+40;Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:Math.max(240,radius*2+120)});sun.shadow.camera.updateProjectionMatrix();
}
// Snap in light space, independently of camera orbits, to prevent shadow crawl.
export function sunShadowCenter(position,direction,mapSize=MAP_SIZE){
 const center=new THREE.Vector3().copy(position),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction);
 if(right.lengthSq()<1e-8)right.set(1,0,0);else right.normalize();
 const up=new THREE.Vector3().crossVectors(direction,right).normalize(),step=SPAN/mapSize;
 for(const axis of [right,up]){const along=center.dot(axis);center.addScaledVector(axis,Math.round(along/step)*step-along);}
 return center;
}
export function updateParkShadows(sun,lamps,position,direction,dt=1){
 const dir=new THREE.Vector3(...direction).normalize(),center=sun.userData.parkShadowCenter||sunShadowCenter(position,dir,sun.shadow.mapSize.x);
 sun.position.copy(center).addScaledVector(dir,sun.userData.parkShadowDistance??100);sun.target.position.copy(center);sun.castShadow=sun.intensity>.03&&dir.y>.06;
 if(!lamps)return;
 let nearest=null,distance=50;
 if(lamps.level>.04)for(const entry of lamps.entries){const d=entry.light.position.distanceTo(position);if(d<distance){distance=d;nearest=entry;}}
 let current=lamps.shadowLamp;const currentDistance=current?.light.position.distanceTo(position)??Infinity;
 if(nearest&&current&&currentDistance<50&&currentDistance-distance<2)nearest=current;
 const alpha=1-Math.exp(-10*Math.max(0,dt));let mix=lamps.shadowMix??(current?1:0);
 if(!current){current=nearest;mix=0;}
 mix+=((nearest===current&&current?1:0)-mix)*alpha;
 if(current!==nearest&&mix<.02){current=nearest;mix=current?alpha:0;}
 lamps.shadowLamp=current;lamps.shadowMix=mix;
 for(const entry of lamps.entries){const d=entry.light.position.distanceTo(position),x=Math.max(0,Math.min(1,(52-d)/12)),fade=x*x*(3-2*x);entry.light.shadow.intensity=entry===current?mix*fade:0;entry.light.castShadow=entry===current;}
}
