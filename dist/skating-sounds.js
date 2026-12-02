// Event choices corroborated by recovered PHYSICS.cpp and POWERUP.cpp calls.
export const rollingSoundNames=['rolling','rolling-terrain2','rolling-terrain12','rolling-terrain13'];
const railSounds={contact:[[5,5],[0xd6,0xd5],[0xc8,0xc8],[0xd6,0xd7]],loop:[[0xb,0xce],[0xd1,0xc],[0xd3,0xcf],[0xd4,0xd0]],exit:[[6,6],[null,0x10],[0xc6,0xc6],[0x10,0x10]]};
const availableRailAliases=new Set([5,6,0xb,0xc,0xce,0xcf,0xd1,0xd3,0xd5,0xd6,0xc8,0xc6,0x10]);
export function grindSoundId(event,type,sparks){return railSounds[event]?.[type]?.[sparks?1:0]??null;}
export function grindSoundAlias(event,type,sparks){const id=grindSoundId(event,type,sparks);return availableRailAliases.has(id)?'rail-'+id:null;}
export const grindLoopNames=[0xb,0xce,0xd1,0xc,0xd3,0xcf].map(id=>'rail-'+id);
// Retail truck-grind script prefixes set opcode0x29 to1. The two slide paths
// retain StartGrind's zero default. Verified against tricks.bin during export.
export function grindHasSparks(name){return ['50-50','Nosegrind','5-0'].includes(name);}
export function rollingSoundAlias(terrain){return ({2:'rolling-terrain2',12:'rolling-terrain12',13:'rolling-terrain13'})[terrain]||'rolling';}
export function skatingSoundAlias(kind,terrain=0){
 if(['bank','goal','trick'].includes(kind))return null;
 if(kind==='ollie')return terrain===12?'ollie-terrain12':'ollie';
 if(kind==='land')return terrain===6?null:terrain===2?'land-terrain2':[10,12].includes(terrain)?'land-terrain10-12':'land';
 if(kind==='grind')return 'grind-start';
 return kind;
}
