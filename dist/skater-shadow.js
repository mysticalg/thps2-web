// Project a small tessellated footprint onto receivers. A single horizontal
// quad cuts through Marseille's curved transitions and cannot remain visible.
export function projectSkaterShadow(world,position,heading,{columns=6,rows=8,clearance=.025}={}){
 const anchor=world.ground(position.x,position.z,position.y+.2,-100);
 if(!anchor||position.y-anchor.y>3)return {positions:[],uvs:[],opacity:0};
 const vertices=[],positions=[],uvs=[],sin=Math.sin(heading),cos=Math.cos(heading);
 for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
  const dx=(x/columns-.5)*.95,dz=(y/rows-.5)*1.8,wx=position.x+dx*cos+dz*sin,wz=position.z-dx*sin+dz*cos;
  const floor=world.ground(wx,wz,position.y+.2,anchor.y-2);
  vertices.push(floor&&Math.abs(floor.y-anchor.y)<2?{p:[wx+floor.normal.x*clearance,floor.y+floor.normal.y*clearance,wz+floor.normal.z*clearance],uv:[x/columns,y/rows]}:null);
 }
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  const a=y*(columns+1)+x,b=a+1,c=a+columns+1,d=c+1;
  for(const ids of [[a,c,b],[b,c,d]])if(ids.every(i=>vertices[i]))for(const i of ids){positions.push(...vertices[i].p);uvs.push(...vertices[i].uv);}
 }
 return {positions,uvs,opacity:.4*Math.exp(-2*Math.max(0,position.y-anchor.y))};
}
