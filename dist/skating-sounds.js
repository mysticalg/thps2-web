// Event choices corroborated by recovered PHYSICS.cpp and POWERUP.cpp calls.
export const rollingSoundNames=['rolling','rolling-terrain2','rolling-terrain12','rolling-terrain13'];
const railSounds={contact:[[5,5],[0xd6,0xd5],[0xc8,0xc8],[0xd6,0xd7]],loop:[[0xb,0xce],[0xd1,0xc],[0xd3,0xcf],[0xd4,0xd0]],exit:[[6,6],[null,0x10],[0xc6,0xc6],[0x10,0x10]]};
const availableRailAliases=new Set([5,6,0xb,0xc,0xce,0xcf,0xd1,0xd3,0xd5,0xd6,0xc8,0xc6,0x10]);
export function grindSoundId(event,type,sparks){return railSounds[event]?.[type]?.[sparks?1:0]??null;}
export function grindSoundAlias(event,type,sparks){const id=grindSoundId(event,type,sparks);return availableRailAliases.has(id)?'rail-'+id:null;}
export const grindLoopNames=[0xb,0xce,0xd1,0xc,0xd3,0xcf].map(id=>'rail-'+id);
// Moving contact fades with rail speed; high-speed catches retain one
// reference through seams so changing segments cannot reset the fade.
export function grindLoopVolume(speed,entrySpeed=12){
 const current=Number.isFinite(speed)?Math.abs(speed):0,reference=Number.isFinite(entrySpeed)?Math.max(12,Math.abs(entrySpeed)):12;
 return .5*Math.min(1,current/reference);
}
// Retail truck-grind script prefixes set opcode0x29 to1. The two slide paths
// retain StartGrind's zero default. Verified against tricks.bin during export.
export function grindHasSparks(name){return ['50-50','Nosegrind','5-0'].includes(name);}
export function rollingSoundAlias(terrain){return ({2:'rolling-terrain2',12:'rolling-terrain12',13:'rolling-terrain13'})[terrain]||'rolling';}
export function skatingSoundAlias(kind,terrain=0){
 if(['bank','goal','trick'].includes(kind))return null;
 if(kind==='ollie')return terrain===12?'ollie-terrain12':'ollie';
 if(kind==='land')return terrain===6?null:terrain===2?'land-terrain2':[3,5].includes(terrain)?'land-terrain3-5':[10,12].includes(terrain)?'land-terrain10-12':'land';
 if(kind==='grind')return 'grind-start';
 return kind;
}

// Retail HandleContinuousSounds8001dc3c. These are absolute SPU pitches,
// independent of the alias's startup note. A sample at44100Hz uses pitch4096.
const terrainAliases=[0,73,1,33,169,61,72,0,57,0,0,0,55,56,105,119];
export const surfaceSoundNames=[...new Set(terrainAliases)].map(id=>'surface-'+id);
export function surfaceRollingSound(terrain,speed,stat=60){
 const type=terrain&15,volumeScale=type===5?40:100,pitchScale=type===5?150:100;
 const nativeSpeed=Math.max(0,Math.trunc(speed/64)*64),base=(stat+500)*4096*45;
 const pitch=Math.max(700,Math.min(1023,Math.trunc((nativeSpeed<<11)/Math.trunc(base/280))));
 return {name:'surface-'+terrainAliases[type],pitch:Math.trunc(pitch*pitchScale/100),volume:Math.trunc(Math.trunc(nativeSpeed*2024/Math.trunc(base/4480))*volumeScale/100)};
}
export function comboSoundCues(score,{map='marseille',players=1}={}){
 // Retail Crowd_Cheer80027530: Marseille crowd, Free Skate (GGame3).
 if(map!=='marseille'||players>=2||score<=15000)return [];
 const volume=Math.min(16384,Math.trunc((score<<11)/6250));return [{alias:222,volume,pitch:0}];
}
