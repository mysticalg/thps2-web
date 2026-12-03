import {HD_TEXTURES,HD_ATLAS_REGIONS} from './hd-park.js?v=0.2.115';
// Region shaders use original masks/opaque alpha. Direct images own their alpha.
const direct=new Set(Object.values(HD_TEXTURES));
export const OPAQUE_ALBEDOS=new Set(Object.values(HD_ATLAS_REGIONS).map(r=>r.path).filter(p=>!direct.has(p)));
