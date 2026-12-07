// Source subtractive pole/rail shadow overlays duplicate real-time shadows.
// Keep additive uses, sloped detail, source geometry and all collision intact.
const bakedShadowTextures=new Set(['assets/marseille-56f5ca83.png','assets/marseille-2249c2aa.png','assets/marseille-85ef92f9.png']);
export function bakedPoleShadow(mesh,index,state){
 if(!bakedShadowTextures.has(mesh.texture)||!state.semi||state.blend!==2)return false;
 const p=mesh.positions.slice(index*9,index*9+9);return Math.max(p[1],p[4],p[7])-Math.min(p[1],p[4],p[7])<.1;
}
