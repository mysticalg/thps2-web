// Static KTX alpha/role inventory; not GPU allocation or FPS measurement.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
import {GPU_TEXTURES} from '../dist/gpu-textures.js';import {HD_TEXTURES,HD_ATLAS_REGIONS} from '../dist/hd-park.js';
const require=createRequire(import.meta.url),encoder=path.resolve('../../work/basis-2.50/basis_encoder.cjs'),m=await require(encoder)();m.initializeBasis();const direct=new Set(Object.values(HD_TEXTURES)),regions=new Set(Object.values(HD_ATLAS_REGIONS).map(r=>r.path)),rows=[];
for(const [source,entry] of Object.entries(GPU_TEXTURES)){
 const file=new m.KTX2File(fs.readFileSync('dist/'+entry.path));if(!file.isValid())throw Error(source);const hasAlpha=file.getHasAlpha(),atlasOnly=regions.has(source)&&!direct.has(source),bc7MipBytes=entry.bc7MipBytes;
 rows.push({source,path:entry.path,hasAlpha,atlasOnly,ktx2Bytes:entry.bytes,bc7MipBytes,etc2MipBytes:hasAlpha?bc7MipBytes:bc7MipBytes/2});file.close();file.delete();
}
const report={method:'Metadata inventory of encoded KTX2 files and renderer mapping roles. ETC2 estimates8-byte opaque blocks or16-byte alpha blocks using BC7 mip/block counts. No GPU upload, scene residency, filtering or FPS measurement.',rows};fs.writeFileSync(process.argv[2]||'../../work/gpu-alpha-before292.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({images:rows.length,withAlpha:rows.filter(r=>r.hasAlpha).length,unusedAlpha:rows.filter(r=>r.hasAlpha&&r.atlasOnly).map(r=>r.source),directAlpha:rows.filter(r=>r.hasAlpha&&!r.atlasOnly).map(r=>r.source)}));
