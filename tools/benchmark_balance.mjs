// Bounded component timing; excludes physics/VM/rendering/audio/GPU.
import fs from 'node:fs';import os from 'node:os';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';import {BalanceController} from '../dist/retail-balance.js';import {CharacterStats} from '../dist/character-stats.js';
const rows=[];let ticks=0,exits=0;for(const character of ['hawk','mullen','rowley'])for(const special of [false,true])for(const kind of ['idle','rail','manual','nose-manual']){
 const stat=new CharacterStats(character).get(special).values[kind==='rail'?7:9],samples=[];
 for(let batch=0;batch<24;batch++){
  const b=new BalanceController(12345),began=performance.now();for(let step=0;step<600;step++){
   const events=b.step(1/120,{kind:kind==='idle'?null:kind==='rail'?'rail':'manual',mode:kind==='nose-manual'?2:1,stat,rail:'1:2',grounded:kind!=='rail',axis:[0,-70,0,70][Math.floor(step/24)%4]});ticks++;
   if(!Number.isFinite(b.value))throw Error('Non-finite balance');if(events.some(e=>e.type!=='hold')){exits++;b.reset();}
  }if(batch>=4)samples.push((performance.now()-began)/600);
 }samples.sort((a,b)=>a-b);rows.push({character,special,kind,stat,medianMsPer120HzCall:samples[samples.length>>1],p95BatchAverageMs:samples.at(-1)});
}
const source=fs.readFileSync(new URL('../dist/retail-balance.js',import.meta.url)),report={method:'CPU-only BalanceController at120Hz, four modes, three characters, normal/Special.24 batches of600 calls per context;four warm batches omitted. Native balance updates at30Hz. Terminal actions reset the controller to keep the workload bounded; all output stays finite. Excludes World physics, VM, score callbacks, camera, renderer, animation, audio, network, scene RNG scheduling and GPU. Batch averages are not peak latency or FPS.',sourceSha256:crypto.createHash('sha256').update(source).digest('hex'),cpu:os.cpus()[0].model,node:process.version,powerState:'uncontrolled',ticks,exits,rows};
fs.writeFileSync(new URL('balance-cpu-0.2.83.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({calls:ticks,exits,maxContextMedianMs:Math.max(...rows.map(r=>r.medianMsPer120HzCall)),worstBatchAverageMs:Math.max(...rows.map(r=>r.p95BatchAverageMs))}));
