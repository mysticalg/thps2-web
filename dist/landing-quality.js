// Retail HandleBailPerpendicular: compare normalized vectors in the contact
// plane. speedRoot is the source square-root output before its <<6 restore.
export function retailLandingQuality({speedRoot,dot,suppress=0,debug=0}){
 const fast=speedRoot*64>0x1e000,alignment=Math.abs(dot);
 return {perfect:fast&&!suppress&&alignment>=0xfc2,sloppy:fast&&!suppress&&alignment<0xb50,bail:fast&&!debug&&alignment<0x666};
}
export function landingQuality(velocity,front,normal){
 const travel=velocity.clone().projectOnPlane(normal),facing=front.clone().projectOnPlane(normal),speed=travel.length();
 const signedAlignment=travel.normalize().dot(facing.normalize());
 return {...retailLandingQuality({speedRoot:Math.floor(speed*80/30*64),dot:Math.trunc(signedAlignment*4096)}),signedAlignment};
}
// Trick_Land uses the sum of all queue spin slots, including locked runs.
export function landingScoreQuality(entries,oldState,quality={}){
 const spins=entries.reduce((sum,entry)=>sum+entry.spins,0),eligible=spins!==0&&!(oldState===2&&spins===1);
 return {perfect:eligible&&!!quality.perfect,sloppy:eligible&&!!quality.sloppy};
}
export function landingQualitySounds({perfect,sloppy}){return [...(perfect?[{alias:188,volume:8192,pitch:0}]:[]),...(sloppy?[{alias:189,volume:8192,pitch:0}]:[])];}
