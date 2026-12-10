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
 const center=bounds.getCenter(new THREE.Vector3()),radius=bounds.getSize(new THREE.Vector3()).length()/2+8;center.y=Math.min(0,center.y);sun.userData.parkShadowCenter=center;sun.userData.parkShadowDistance=radius+40;Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:Math.max(240,radius*2+120)});sun.shadow.camera.updateProjectionMatrix();
}
// Snap in light space, independently of camera orbits, to prevent shadow crawl.
export function sunShadowCenter(position,direction,mapSize=MAP_SIZE){
 const center=new THREE.Vector3().copy(position),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction);
 if(right.lengthSq()<1e-8)right.set(1,0,0);else right.normalize();
 const up=new THREE.Vector3().crossVectors(direction,right).normalize(),step=SPAN/mapSize;
 for(const axis of [right,up]){const along=center.dot(axis);center.addScaledVector(axis,Math.round(along/step)*step-along);}
 return center;
}
function invalidateMovedShadow(light){
 const old=light.userData.staticShadowPose,target=light.target?.position;
 if(!old||!light.shadow.map||old.position.distanceToSquared(light.position)>1e-6||target&&old.target.distanceToSquared(target)>1e-6){light.shadow.needsUpdate=true;light.userData.staticShadowPose={position:light.position.clone(),target:target?.clone()};}
}
export function updateParkShadows(sun,lamps,position,direction){
 const dir=new THREE.Vector3(...direction).normalize();sun.userData.parkShadowAnchor??=position.clone();
 const center=sun.userData.parkShadowCenter||sunShadowCenter(sun.userData.parkShadowAnchor,dir,sun.shadow.mapSize.x);
 sun.position.copy(center).addScaledVector(dir,sun.userData.parkShadowDistance??100);sun.target.position.copy(center);sun.castShadow=sun.intensity>.03&&dir.y>.06;invalidateMovedShadow(sun);
 if(!lamps)return;
 if(!lamps.fixedShadowLamp){const focus=center.clone();focus.y=0;lamps.fixedShadowLamp=lamps.entries.reduce((best,entry)=>!best||entry.light.position.distanceToSquared(focus)<best.light.position.distanceToSquared(focus)?entry:best,null);}
 lamps.shadowLamp=lamps.level>.04?lamps.fixedShadowLamp:null;
 for(const entry of lamps.entries){entry.light.shadow.intensity=lamps.level*.6;entry.light.castShadow=entry===lamps.shadowLamp;invalidateMovedShadow(entry.light);}
}
