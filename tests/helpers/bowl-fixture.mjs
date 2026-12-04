import {Vector3,Triangle} from '../../dist/vendor/three.module.js';
export function bowlFixture(){
 const collision=[],positions=[],uvs=[],colors=[],faceFlags=[],surfaceFlags=[],objectIds=[],rails=[];
 const point=(i,y,r=8)=>[Math.cos(i*Math.PI/8)*r*80,y*80,Math.sin(i*Math.PI/8)*r*80];
 const triangle=(p,surface,object,visible=true)=>{const f={a:p[0],b:p[1],c:p[2],surface,flags:visible?0:128,object};if(!visible){const n=new Triangle(...p.map(v=>new Vector3(...v))).getNormal(new Vector3());f.nativeGuideNormal=[Math.round(n.x*4096),Math.round(-n.y*4096),Math.round(n.z*4096)];}collision.push(f);if(visible){positions.push(...p.flat());uvs.push(0,0,1,0,1,1);colors.push(1,1,1,1,1,1,1,1,1);faceFlags.push(0);surfaceFlags.push(surface);objectIds.push(object);}};
 for(let i=0;i<16;i++){
  const a=point(i,0),b=point(i+1,0),c=point(i+1,4),d=point(i,4),outerA=point(i,4,12),outerB=point(i+1,4,12),topA=point(i,18),topB=point(i+1,18);
  triangle([a,b,c],32,1);triangle([a,c,d],32,1);triangle([d,c,outerB],0,2);triangle([d,outerB,outerA],0,2);triangle([d,c,topB],64,0,false);triangle([d,topB,topA],64,0,false);
  rails.push({id:i+1,links:[(i+1)%16+1],position:d,flags:0});
 }
 return {collision,meshes:[{name:'bowl',texture:'test.png',positions,uvs,colors,faceFlags,surfaceFlags,objectIds}],rails};
}
