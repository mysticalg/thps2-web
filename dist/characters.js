export const DEFAULT_CHARACTER='hawk';
export const CHARACTER_IDS=new Set(['hawk','burnquist','campbell','glifberg','koston','lasek','mullen','muska','reynolds','rowley','steamer','thomas']);
export function characterId(value){return CHARACTER_IDS.has(value)?value:DEFAULT_CHARACTER;}
// One promise per character, shared by local selection and remote peers.
export class CharacterLibrary {
 constructor(roster,load){this.roster=roster;this.load=load;this.cache=new Map();}
 get(id){
  id=characterId(id);
  if(!this.cache.has(id)){
   const entry=this.roster.find(c=>c.id===id);
   const pending=Promise.all([this.load(entry.model),this.load(entry.rig)]).then(([model,rig])=>({id,entry,model,rig})).catch(error=>{this.cache.delete(id);throw error;});
   this.cache.set(id,pending);
  }
  return this.cache.get(id);
 }
}
