import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,SkaterPhysics,SCALE} from '../dist/physics.js';import {HangarRules} from '../dist/level-rules.js';import {Vector3} from '../dist/vendor/three.module.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../dist/assets/'+n+'.json',import.meta.url)));
const d=read('hangar'),data=read('interactions'),triggers=read('triggers');
const evidence=JSON.parse(fs.readFileSync(new URL('./gap-route-evidence.json',import.meta.url)));
test('helicopter script removes original rail-node links and releases an attached grind',()=>{
 const nodes=new Map(triggers.rails.map(n=>[n.id,n])),rails=[];
 for(const n of nodes.values())for(const id of n.links)if(nodes.has(id))rails.push({a:new Vector3(...n.position).multiplyScalar(SCALE),b:new Vector3(...nodes.get(id).position).multiplyScalar(SCALE),id:[n.id,id].sort((a,b)=>a-b).join(':')});
 const removed=new Set(data.mechanisms.helicopter.removedRailNodes),affected=rails.find(r=>r.id.split(':').some(id=>removed.has(Number(id))));assert(affected);
 const p=new SkaterPhysics(new World(d.collision),rails.slice());p.grind={rail:affected,t:.5,sign:1,speed:15,length:affected.a.distanceTo(affected.b)};p.velocity.set(1,0,15);
 p.removeRailNodes([...removed]);assert.equal(p.grind,null);assert(!p.grounded);assert(p.rails.length<rails.length);
 assert(p.rails.every(r=>r.id.split(':').every(id=>!removed.has(Number(id)))));assert.deepEqual(p.velocity.toArray(),[1,0,15]);
 assert(rails.includes(affected),'the original library must remain available for restarting');
});
for(const route of evidence)test(`physics can clear and land original Hangtime gap ${route.gapId}`,()=>{
 assert(!route.failed);const w=new World(d.collision),rules=new HangarRules(data,d.collision),p=new SkaterPhysics(w);
 if(route.gapId===2710)for(const id of data.mechanisms.helicopter.removedStaticObjects)w.disable('hangar',id);
 const g=data.gaps.find(g=>g.gapId===route.gapId),a=(route.reverse?g.targetObjects:g.sourceObjects)[0].position,b=(route.reverse?g.sourceObjects:g.targetObjects)[0].position,heading=Math.atan2(b[0]-a[0],b[2]-a[2]);
 p.respawn(new Vector3(...route.start),heading);p.speed=34;p.jumpLock=0;let landed=false;
 for(let i=0;i<480;i++){const from=p.position.toArray(),t=i/120;p.step(1/120,{push:true,jump:t>=route.delay&&t<route.delay+.06});rules.step(1/120,{from,to:p.position.toArray(),speed:p.speed,grounded:p.grounded,grinding:false,input:{}});if(p.grounded&&rules.pendingGaps.has(route.gapId)){rules.bank();landed=true;break;}}
 assert(landed,'must cross both original polygons AND return to solid geometry');assert(rules.landedGaps.has(route.gapId));
});
test('Nosegrind follows linked original pipe rails and lands without tunneling',()=>{
 const nodes=new Map(triggers.rails.map(n=>[n.id,n])),rails=[];
 for(const n of nodes.values())for(const id of n.links)if(nodes.has(id))rails.push({a:new Vector3(...n.position).multiplyScalar(SCALE),b:new Vector3(...nodes.get(id).position).multiplyScalar(SCALE)});
 const w=new World(d.collision),rules=new HangarRules(data,d.collision),p=new SkaterPhysics(w,rails);
 p.position.set(-1501/80,441/80+.3,-4174/80-.2);p.velocity.set(0,0,18);p.heading=0;p.speed=18;p.grounded=false;p.airtime=.3;
 let landed=false;for(let i=0;i<360;i++){const from=p.position.toArray();p.step(1/120,{grind:i<180,push:true});rules.step(1/120,{from,to:p.position.toArray(),speed:p.speed,grounded:p.grounded,grinding:!!p.grind,grindName:'Nosegrind',input:{grind:true}});if(p.grounded&&rules.pendingGaps.has('nosegrind')){rules.bank();landed=true;break;}}
 assert(landed);assert(rules.events.some(e=>e.type==='goal'&&e.id==='nosegrind'));assert(p.position.y>0);
});
