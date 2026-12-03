import {CHARACTER_STAT_DATA as DATA} from './character-stat-data.js?v=0.2.115';
import {retailAirGravity} from './skating-constants.js?v=0.2.115';
// Retail GetStat800105ac, one local skater, without cheats or replay overrides.
// Online peers are independent local skaters, not native split-screen players.
export function retailStat(index,abilities,{modifiers=[],special=false,switched=false}={}){
 let value=abilities[index]*10+(modifiers[index]??0);
 if(special)value+=Math.trunc(DATA.specialBonus[index]*30/100);
 value=Math.min(value,DATA.caps[index]);
 if(index===6)return Math.min(value,100);
 if(switched){
  const switchStat=retailStat(6,abilities,{modifiers,special});
  const scaled=Math.trunc(value*(switchStat*50+5000)/10000);
  value+=Math.trunc((scaled-value)*DATA.switchWeights[index]/100);
 }
 return value||0;
}
export function normalizeStatAbilities(character,values){
 const defaults=(Object.hasOwn(DATA.skaters,character)?DATA.skaters[character]:DATA.skaters.hawk).abilities;
 return Array.from({length:10},(_,i)=>Number.isFinite(values?.[i])?Math.max(1,Math.min(10,Math.round(values[i]))):defaults[i]);
}
export class CharacterStats {
 constructor(character='hawk',{abilities=null}={}){
  this.character=Object.hasOwn(DATA.skaters,character)?character:'hawk';this.profile=DATA.skaters[this.character];
  this.abilities=Object.freeze([...normalizeStatAbilities(this.character,abilities),...this.profile.abilities.slice(10)]);
  // Four fixed contexts avoid allocating/looking up all stats at120Hz.
  this.contexts=Array.from({length:4},(_,i)=>{
   const options={special:!!(i&2),switched:!!(i&1)},values=Array.from({length:10},(_,index)=>retailStat(index,this.abilities,options));
   return Object.freeze({values:Object.freeze(values),air:values[0],ollie:values[2],speed:values[3],hangTime:values[1],lipBalance:values[8],vertGravity:retailAirGravity(100,2,values[1])/4096*30*30/80});
  });
 }
 get(special=false,mirrored=this.profile.naturalMirrored){return this.contexts[(special?2:0)+(!!mirrored!==this.profile.naturalMirrored?1:0)];}
}
