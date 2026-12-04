import {normalizeStatAbilities} from './character-stats.js?v=0.2.123';
import {CHARACTER_STAT_DATA} from './character-stat-data.js?v=0.2.123';
export const FREE_STAT_NAMES=['Air','Hang time','Ollie','Speed','Spin','Landing','Switch','Rail balance','Lip balance','Manual balance'];
export class FreeSkateStats {
 constructor(storage,key='thps2-free-skate-stats'){
  this.storage=storage;this.key=key;this.edits={};
  try{const saved=JSON.parse(storage?.getItem(key)||'{}');for(const [character,values] of Object.entries(saved??{}))if(Object.hasOwn(CHARACTER_STAT_DATA.skaters,character)&&Array.isArray(values))this.edits[character]=normalizeStatAbilities(character,values);}catch{}
 }
 get(character){return normalizeStatAbilities(character,this.edits[character]);}
 set(character,values){if(!Object.hasOwn(CHARACTER_STAT_DATA.skaters,character))return;this.edits[character]=normalizeStatAbilities(character,values);this.save();}
 reset(character){delete this.edits[character];this.save();}
 save(){try{this.storage?.setItem(this.key,JSON.stringify(this.edits));}catch{}}
}
