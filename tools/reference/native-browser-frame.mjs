// S=diag(1,-1,1): source world/model coordinates to exported browser data.
// Retail precomputed render transform T=N*diag(1,-1,1), so S*T*S=S*N.
export const nativeRenderMatrix=matrix=>matrix.map((v,i)=>i%3===1?-v||0:v);
export const nativeBrowserMatrix=matrix=>matrix.map((v,i)=>(i>=3&&i<6?-v:v)/4096||0);
export const nativeVectorToBrowser=(vector,scale=1)=>vector.map((v,i)=>(i===1?-v:v)*scale||0);
// Browser wheel-seat point + body offset = native body origin in world units.
// The existing visible model root has an additional9.12-unit clearance.
export const bodyFromWheel=(point,up,skin=.06)=>point.map((v,i)=>v+up[i]*(30/80-skin));
export const wheelFromBody=(point,up,skin=.06)=>point.map((v,i)=>v-up[i]*(30/80-skin));
