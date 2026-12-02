import fs from 'node:fs';import {SkaterPhysics,World,SCALE} from '../dist/physics.js';import {Vector3} from '../dist/vendor/three.module.js';import {verifySkatingFrame} from '../dist/skating-replay.js';
const file=process.argv[2];if(!file)throw Error('Usage: node tools/verify_skating_replay.mjs replay.json');
const replay=JSON.parse(fs.readFileSync(file,'utf8'));
if(replay.format!=='thps2-skating-replay-v1'||!['hangar','marseille'].includes(replay.map)||!Array.isArray(replay.frames)||replay.frames.length>1800)throw Error('Unsupported skating replay');
const read=n=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+n+'.json',import.meta.url))),level=read(replay.map),triggers=read(replay.map==='hangar'?'triggers':'marseille-triggers'),nodes=new Map(triggers.rails.map(n=>[n.id,n])),seen=new Set(),rails=[];
for(const n of nodes.values())for(const id of n.links){
 if(!nodes.has(id))continue;const key=[n.id,id].sort((a,b)=>a-b).join(':');if(seen.has(key))continue;seen.add(key);
 const a=new Vector3(...n.position).multiplyScalar(SCALE),b=new Vector3(...nodes.get(id).position).multiplyScalar(SCALE);if(a.distanceTo(b)>=.2)rails.push({a,b,id:key});
}
const physics=new SkaterPhysics(new World(level.collision),rails),mismatches=[];let maxError=0;
for(let i=0;i<replay.frames.length;i++){const result=verifySkatingFrame(physics,replay.frames[i]);maxError=Math.max(maxError,result.maxError);if(!result.matches)mismatches.push({frame:i,...result});}
console.log(JSON.stringify({map:replay.map,capturedVersion:replay.version,frames:replay.frames.length,maxError,mismatchCount:mismatches.length,firstMismatches:mismatches.slice(0,10)},null,2));process.exitCode=mismatches.length?1:0;
