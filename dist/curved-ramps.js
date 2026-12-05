import {BOWL_GEOMETRY_BUILD} from './bowl-geometry-build.js?v=0.2.139';
import {refineRampPanels} from './ramp-panels.js?v=0.2.139';
import {curveBowlGeometry,BowlCurveField} from './bowl-curves.js?v=0.2.139';
export function roundRampGeometry(data,{maxOffset=.12,...options}={}){
 const source={...data,collision:data.collision.map((f,index)=>({...f,geometrySource:index}))},panels=refineRampPanels(source,{maxOffset,profileOnly:true}),rounded=curveBowlGeometry({...data,meshes:panels.meshes,collision:panels.collision},{...options,fieldSource:data});
 rounded.stats={...rounded.stats,sourceRenderTriangles:data.meshes.reduce((n,m)=>n+m.positions.length/9,0),sourceCollisionTriangles:data.collision.length,profileRenderTriangles:panels.stats.renderTriangles,profileCollisionTriangles:panels.stats.collisionTriangles,profileMaxOffset:panels.stats.maxOffset,precompiled:false};return rounded;
}

export function cachedRampGeometry(data,cached){
 if(!cached||cached.build?.schema!==1||cached.build.sourceSha256!==BOWL_GEOMETRY_BUILD.sourceSha256||cached.build.recipeSha256!==BOWL_GEOMETRY_BUILD.recipeSha256||cached.stats?.invertedTriangles!==0||cached.stats.sourceCollisionTriangles!==data.collision.length||cached.stats.sourceRenderTriangles!==data.meshes.reduce((n,m)=>n+m.positions.length/9,0))return null;
 return {meshes:cached.meshes,collision:cached.collision,objects:cached.objects,stats:{...cached.stats,precompiled:true},curve:new BowlCurveField(data)};
}
