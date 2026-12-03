export function cashValue(type){return {MoneyPickup250:250,MoneyPickup50:50,MoneyPickup100:100}[type]||0;}
export function bonusValue(type){return {BonusPickup100:100,BonusPickup200:200,BonusPickup500:500}[type]||0;}
export function careerGoals(profile,hangar=false){
 return (profile?.goals||[]).map(g=>[g.kind===0?'score'+g.value:({1:'skate',2:hangar?'hangtime':'gaps',3:hangar?'wings':'items',4:hangar?'barrels':'objects',5:hangar?'nosegrind':'trick',6:'tape',7:'cash'})[g.kind],g.label]);
}
// Swept body-center contact: no per-item temporary vectors on the game loop.
export function pickupContact(from,to,base,radius=2.5,height=1.4){
 const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],length=dx*dx+dy*dy+dz*dz;
 const x=base.x-from[0],y=base.y-from[1]-height,z=base.z-from[2];
 const t=length>1e-12?Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/length)):0;
 return (x-t*dx)**2+(y-t*dy)**2+(z-t*dz)**2<radius*radius;
}
