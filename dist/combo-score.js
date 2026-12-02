// PANEL.cpp::TotalScore, corroborated by the retail Num_Mult_Values table.
// Queue/history, spin grouping and depreciation are separate pending work.
export function chainMultiplier(count){count=Math.max(0,Math.trunc(count));return count<15?count:(count+14)/2;}
export function chainScore(points,count){return Math.trunc(points*chainMultiplier(count));}
const DEPRECIATION=[100,75,50,25,10],SPIN=[0,1,2,4,6,10];
// Entries supply the native history count and grouped half-turn count. Their
// production from gameplay is pending; do not infer either from display text.
export function queuedTrickScore(entries,{perfect=false,sloppy=false}={}){
 let total=0;for(const entry of entries){const spin=Math.max(0,Math.trunc(entry.spins??0)),factor=spin<6?SPIN[spin]+2:spin*4+SPIN[5]-18,percent=DEPRECIATION[entry.depreciate===false?0:Math.min(4,Math.max(0,(entry.count??1)-1))];total+=Math.trunc(Math.trunc(entry.points*factor/2)*percent/100);}
 if(perfect)total=Math.trunc(total*150/100);if(sloppy)total=Math.trunc(total*75/100);return total;
}
