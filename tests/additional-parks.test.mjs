import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {PARKS,parkLimits} from '../dist/parks.js';import {World} from '../dist/physics.js';import {buildRailSegments} from '../dist/rails.js';
const root=new URL('../dist/',import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL('assets/'+p,root)));
test('all ten additional original parks have complete textures, collision, restarts and connected rail exports',()=>{
 const sources=read('park-sources.json');assert.equal(sources.length,10);
 for(const source of sources){assert(PARKS.some(p=>p.id===source.id));assert.match(source.geometrySha256,/^[a-f0-9]{64}$/);const level=read(source.id+'.json'),nodes=read(source.id+'-triggers.json');assert.deepEqual(level.missingTextures,[]);assert.equal(level.collision.length,source.faces);assert(level.collision.length>100);assert.equal(nodes.restarts.length,source.restarts);assert.equal(nodes.rails.length,source.rails);assert(nodes.restarts.length>0);assert(buildRailSegments(nodes.rails).length>0);
  for(const path of new Set(level.meshes.map(m=>m.texture).filter(Boolean))){const bytes=fs.readFileSync(new URL(path,root));assert.equal(bytes.toString('ascii',1,4),'PNG',path);assert(bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(20)>0);}
  const world=new World(level.collision),limits=parkLimits(level);assert(world.faces.length>100);assert(limits.positionLimit>=1000);assert(nodes.restarts.some(n=>!limits.outside({x:n.position[0]/80,y:n.position[1]/80,z:n.position[2]/80})),source.id+' restart within map bounds');
 }
});
