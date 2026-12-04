export const WALLIE_AWARD=Object.freeze({name:'Wallie',points:200,lock:1});
// Retail8001c284..8001c364 prefix; raw native Y-down fixed-point values.
// The movement result is evidence for the remaining full-frame integration.
export function retailWalliePrefix({state,normal,charge,velocity,acceleration,stats}){
 const wallie=state===5;
 return {velocity:velocity.map((v,i)=>(v-(wallie&&i===1?61440:0))|0),acceleration:acceleration.map((v,i)=>(v+(wallie?((normal[i]<<16)>>16)*2:0))|0),charge:wallie?15-Math.trunc((stats[0]+stats[2])/20):charge,wallie:+wallie,awards:wallie?[{name:'WALLIE',points:WALLIE_AWARD.points,lock:WALLIE_AWARD.lock}]:[]};
}
