import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const root=new URL('../dist/',import.meta.url),data=JSON.parse(fs.readFileSync(new URL('assets/pickup-models.json',root)));
test('every shared Hangar pickup resolves to its recovered original model and palette texture',()=>{
 const expected={SPickup:'311d55d4',KPickup:'2328a71c',APickup:'2ebf22ca',TPickup:'34524351',EPickup:'29b68a16',TapePickup:'7c1b2c4a',MoneyPickup50:'260f4f80',MoneyPickup100:'cc4e141f',MoneyPickup250:'694ed947',BonusPickup100:'6f0f6b9f',BonusPickup200:'f6063a25',BonusPickup500:'81010ab3'};
 assert.equal(data.source,'7da01b56.psx');assert.deepEqual(data.missingTextures,[]);
 for(const [kind,hash] of Object.entries(expected)){
  const p=data.pickupTypes[kind];assert.equal(p.modelHash,hash);assert.equal(data.objects[p.object].modelHash,hash);
  const meshes=data.meshes.filter(m=>m.object===p.object);assert(meshes.length);assert(meshes.some(m=>m.texture));let vertices=0;
  for(const m of meshes){
   assert.equal(m.positions.length,m.colors.length);assert.equal(m.positions.length/3,m.uvs.length/2);assert(m.positions.every(Number.isFinite));
   if(m.texture)assert(fs.existsSync(new URL(m.texture,root)),'original palette texture must exist');
   for(let i=0;i<m.positions.length;i++){const local=(m.positions[i]-p.offset[i%3])/80;assert(Math.abs(local)<5,'remove editor placement before positioning the original pickup');}
   vertices+=m.positions.length/3;
  }
  assert(vertices>0);if(!kind.startsWith('Money'))assert(vertices>12,'letters and tape must retain recovered solid geometry');
 }
});
