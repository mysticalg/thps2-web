import {retailSquareRoot} from './retail-kick.js?v=0.2.107';

// Actual retail NormaliseVector8008f1c4: halve large components before
// signed16 SQR, table square root and signed integer division.
export function wallrideUnit(vector){
 const v=vector.map(x=>x|0);while(v.some(x=>x>26754||x< -26754))for(let i=0;i<3;i++)v[i]>>=1;
 const length=retailSquareRoot(v.reduce((sum,x)=>sum+x*x,0));
 return length?v.map(x=>Math.trunc((x<<12)/length)):[4096,0,0];
}
export function retailWallrideEntry({skateable=false,air=false,visible=false,wallride=true,bailing=false,held=true,released=0,sinceRide=100,upY=-4096,normal=[4096,0,0],velocity=[40000,-60000,100000]}={}){
 if(skateable&&!(air&&visible)||!wallride||bailing||!held&&released>=20||sinceRide<=40)return false;
 const n=wallrideUnit([normal[0],0,normal[2]]),v=wallrideUnit([velocity[0],0,velocity[2]]),dot=Math.floor(n.reduce((sum,x,i)=>sum+x*v[i],0)/4096);
 return normal[1]<3278&&Math.abs(dot)<3547&&upY< -1500;
}

// XFrames is60Hz, independently of the browser's fixed physics substeps.
// Keep an integer clock so exactly40 cooldown frames and20 released frames
// retain their strict original comparisons at30,60 and120Hz.
export class WallrideEntryClock {
 constructor(){this.reset();}
 reset(){this.clock=0;this.frame=0;this.lastRide=-1000000;this.lastHeld=-1000000;this.held=false;}
 step(dt,held){this.clock+=dt*60;this.frame=Math.floor(this.clock+1e-8);this.held=!!held;if(held)this.lastHeld=this.frame;}
 markRide(){this.lastRide=this.frame;}
 get sinceRide(){return this.frame-this.lastRide;}
 get released(){return this.frame-this.lastHeld;}
 allows(context){return retailWallrideEntry({...context,held:this.held,released:this.released,sinceRide:this.sinceRide});}
}
