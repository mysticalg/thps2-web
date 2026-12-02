// Character meshes share cached materials and atlases with local/remote bodies.
// Keep in-flight builds alive too; release only after their last mesh is gone.
function textureReferences(material){
 const refs=new Set(Object.values(material).filter(value=>value?.isTexture));
 if(material.userData?.sourceMap)refs.add(material.userData.sourceMap);
 return refs;
}
export class CharacterResources {
 constructor(materials,textures,loads){this.materials=materials;this.textures=textures;this.loads=loads;this.users=new Map();this.released=new WeakSet();}
 retain(material){this.users.set(material,(this.users.get(material)||0)+1);}
 release(meshes){
  const candidates=new Set();
  for(const mesh of meshes){
   if(this.released.has(mesh))continue;this.released.add(mesh);mesh.geometry.dispose();
   const material=mesh.material,count=(this.users.get(material)||0)-1;
   if(count>0)this.users.set(material,count);
   else{
    this.users.delete(material);
    for(const [key,cached] of this.materials)if(cached===material)this.materials.delete(key);
    for(const texture of textureReferences(material))candidates.add(texture);
    material.userData?.depthMaterial?.dispose();material.userData?.distanceMaterial?.dispose();material.dispose();
   }
  }
  if(!candidates.size)return;
  for(const material of this.materials.values())for(const texture of textureReferences(material))candidates.delete(texture);
  for(const texture of candidates){
   texture.dispose();
   for(const [path,cached] of this.textures)if(cached===texture){this.textures.delete(path);this.loads.delete(path);}
  }
 }
}
