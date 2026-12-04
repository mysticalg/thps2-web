import {LAMP_TEXTURE} from './park-lamps.js?v=0.2.120';
// Batch only opaque, unmasked atlas art. Source cutouts and functional blend
// colours keep their individual materials and their original texture masks.
export function batchParkSurfaces(groups,regions){
 const batches=new Map(),out=[];
 for(const group of groups){
  const region=regions[group.texture];if(!region||region.sourceAlpha||region.sourceColor||group.state?.semi||group.texture===LAMP_TEXTURE){out.push(group);continue;}
  const key=[region.path,group.state?.doubleSided,group.layer??0,group.partition??''].join('|');let batch=batches.get(key);
  if(!batch){batch={...group,atlasBatch:true,positions:[],uvs:[],colors:[],atlasRects:[]};batches.set(key,batch);out.push(batch);}
  batch.positions.push(...group.positions);batch.uvs.push(...group.uvs);batch.colors.push(...group.colors);
  const columns=region.columns??5,rows=region.rows??5;for(let i=0;i<group.positions.length/3;i++)batch.atlasRects.push(region.column/columns,(rows-1-region.row)/rows,1/columns,1/rows);
 }
 return out;
}
