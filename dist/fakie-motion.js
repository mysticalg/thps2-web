// Retail FlipToVelocity80049414. Actor Front is opposite board travel;
// both Front/Right and the render mirror change, while velocity is untouched.
const negate16=value=>(((-value)&65535)<<16)>>16;
export function retailFlipToVelocity({front=[0,0,-4096],right=[4096,0,0],velocity=[0,0,0],mirrored=false,clip=0,flipAfter=false,rotateAfter=false,dot}={}){
 const product=dot??Math.floor(front.reduce((sum,v,i)=>sum+v*velocity[i],0)/4096);
 const flipped=clip!==34&&!flipAfter&&!rotateAfter&&product>20480;
 return {flipped,front:front.map(v=>flipped?negate16(v):v),right:right.map(v=>flipped?negate16(v):v),velocity:[...velocity],mirrored:flipped?!mirrored:!!mirrored};
}
