// Original subtractive radial contact disks at the ten lamp bases.
// Filter their render faces only; the source model and physical collision stay intact.
export function bakedPoleShadow(mesh,index,state){
 if(mesh.texture!=='assets/marseille-56f5ca83.png'||!state.semi||state.blend!==2)return false;
 const p=mesh.positions.slice(index*9,index*9+9);return Math.max(p[1],p[4],p[7])-Math.min(p[1],p[4],p[7])<.1;
}
