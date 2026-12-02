export const HD_TEXTURES={
 'assets/marseille-df84dd24.png':'assets/hd/grass.png',
 'assets/marseille-517d83e8.png':'assets/hd/concrete.png',
 'assets/marseille-1f197343.png':'assets/hd/wall.png',
 'assets/marseille-c2e75c9b.png':'assets/hd/bowl.png',
 'assets/marseille-0b5b5d3a.png':'assets/hd/bowl.png'
};
export const SKY_TEXTURES={clear:'assets/hd/sky.png',overcast:'assets/hd/overcast.png',night:'assets/hd/night.png'};
export function parkTexture(path,hd=true){return hd?(HD_TEXTURES[path]||path):path;}
