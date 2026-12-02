// Event choices corroborated by recovered PHYSICS.cpp and POWERUP.cpp calls.
export const rollingSoundNames=['rolling','rolling-terrain2','rolling-terrain12','rolling-terrain13'];
export function rollingSoundAlias(terrain){return ({2:'rolling-terrain2',12:'rolling-terrain12',13:'rolling-terrain13'})[terrain]||'rolling';}
export function skatingSoundAlias(kind,terrain=0){
 if(['bank','goal','trick'].includes(kind))return null;
 if(kind==='ollie')return terrain===12?'ollie-terrain12':'ollie';
 if(kind==='land')return terrain===6?null:terrain===2?'land-terrain2':[10,12].includes(terrain)?'land-terrain10-12':'land';
 if(kind==='grind')return 'grind-start';
 return kind;
}
