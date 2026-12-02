// Event choices corroborated by recovered PHYSICS.cpp and POWERUP.cpp calls.
export function skatingSoundAlias(kind,terrain=0){
 if(['bank','goal','trick'].includes(kind))return null;
 if(kind==='ollie')return terrain===12?'ollie-terrain12':'ollie';
 if(kind==='grind')return 'grind-start';
 return kind;
}
