// Retail history checksum uses only the stance bit of spin*2+switched.
export function historyChecksum(name,seed=0){let value=seed&1;for(let i=0;i<name.length&&name.charCodeAt(i)!==0;i++)value=(((value<<1)|(value>>>31))^(name.charCodeAt(i)&255))>>>0;return value>>>0;}
export class TrickHistory {
 constructor(){this.reset();}
 reset(){this.entries=[];}
 add(name,seed=0){const checksum=historyChecksum(name,seed);let entry=this.entries.find(e=>e.checksum===checksum);if(!entry){entry={checksum,count:0};if(this.entries.length<100)this.entries.push(entry);else this.entries[0]=entry;}entry.count=(entry.count+1)&65535;return entry.count;}
 remove(name,seed=0){const checksum=historyChecksum(name,seed),entry=this.entries.find(e=>e.checksum===checksum);if(entry)entry.count=(entry.count-1)&65535;}
}
export function depreciatedPoints(points,count,depreciate=true){return Math.trunc(points*[100,75,50,25,10][depreciate?Math.min(4,Math.max(0,count-1)):0]/100);}
export class TrickAward {
 constructor(points,count){this.raw=Math.abs(points);this.count=count;this.depreciate=points>=0;this.value=depreciatedPoints(this.raw,count,this.depreciate);}
 hold(points){this.raw+=points;const value=depreciatedPoints(this.raw,this.count,this.depreciate),delta=value-this.value;this.value=value;return delta;}
}
