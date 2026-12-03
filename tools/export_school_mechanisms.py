"""Recover School II visibility payloads discarded by the old text disassembler.

Boxes select object origins, not their triangle bounds. Source Y points down.
The native command reader aligns each six-word box to four bytes, then reads
the 0xff halfword terminator. Other commands retain their original text order.
"""
from export_school_interactions import *

def visibility(off,end):
 candidates=[]
 for start in range(off,end-6,2):
  if u16(start)!=141 or u16(start+2)>3 or u16(start+4)>1:continue
  p=(start+6+3)&~3;boxes=[]
  while p+24<=end:
   values=list(struct.unpack_from('<6i',raw,p))
   if any(abs(v)>200000 for v in values) or any(values[i]>values[i+3] for i in range(3)):break
   lo,hi=values[:3],values[3:];boxes.append([[lo[0],-hi[1],lo[2]],[hi[0],-lo[1],hi[2]]]);p+=24
   if u16(p)==255:
    candidates.append(dict(offset=start,mode=u16(start+2),inside=bool(u16(start+4)),boxes=boxes));break
 return candidates

world=json.loads((OUT/'school-ii.json').read_text());ordered=list(blocks);commands=[]
for i,node in enumerate(ordered):
 off,typ,body=blocks[node];end=blocks[ordered[i+1]][0] if i+1<len(ordered) else len(raw)
 if 'SetVisibilityInBox' not in body:continue
 ops=visibility(off,end);assert len(ops)==body.count('SetVisibilityInBox'),node
 assert len(ops)==1,node
 op=ops[0];op['node']=node
 op['objects']=[o['index'] for o in world['objects'] if any(all(lo[a]<=o['position'][a]<=hi[a] for a in range(3)) if op['inside'] else all(o['position'][a]<lo[a] or o['position'][a]>hi[a] for a in range(3)) for lo,hi in op['boxes'])]
 commands.append(op)

scripts=[]
for node in [191,192]:
 off,typ,body=blocks[node];links,p=array(off+6);flags=[]
 while raw[p]!=255:flags.append(raw[p]);p+=1
 p=(p+1+3)&~3;position=list(struct.unpack_from('<3i',raw,p));position[1]=-position[1];start=p+18
 instructions=[dict(endOffset=int(m[1]),text=m[2]) for m in re.finditer(r'^\d+\s+(\d+) (.+)$',body,re.M)]
 assert start<instructions[0]['endOffset'];assert 1 in flags and 2 in flags
 scripts.append(dict(node=node,position=position,flags=flags,startOffset=start,instructions=instructions,words=list(struct.unpack_from('<'+'H'*((instructions[-1]['endOffset']-start)//2),raw,start))))

contactNodes={c['node'] for c in commands if blocks[c['node']][1]==6}|{194}
contacts=[dict(p,objects=[o for o in lookup.get(p['checksum'],[]) if o['source']=='school-ii']) for p in points if p['node'] in contactNodes and p['checksum']!='00000000']
off,typ,body=blocks[270];links,p=array(off+6);p=(p+4+3)&~3;position=list(struct.unpack_from('<3i',raw,p));position[1]=-position[1];angles=list(struct.unpack_from('<3H',raw,p+12));instructions=[dict(endOffset=int(m[1]),text=m[2]) for m in re.finditer(r'^\d+\s+(\d+) (.+)$',body,re.M)]
# Model selection is performed by the browser's prototype loader. The native
# motion stream begins immediately after that original checksum instruction.
start=instructions[0]['endOffset'];prototype=next(o for o in lookup['43dbb7c8'] if o['source']=='school-ii-objects');trigger=next(p for p in points if p['node']==210)
gonz=dict(node=270,position=position,angles=angles,prototype=prototype,startOffset=start,words=list(struct.unpack_from('<'+'H'*((instructions[-1]['endOffset']-start)//2),raw,start)),instructions=instructions,trigger=dict(trigger,objects=[o for o in lookup[trigger['checksum']] if o['source']=='school-ii']),railNodes=[211,212],railActivateNode=212,railDeactivateNode=213)
library=json.loads((OUT/'school-ii-objects.json').read_text());gonz['collision']=[]
for mesh in library['meshes']:
 for i,oid in enumerate(mesh['objectIds']):
  if oid!=prototype['object']:continue
  vertices=mesh['positions'][i*9:i*9+9]
  gonz['collision'].append(dict(a=vertices[:3],b=vertices[3:6],c=vertices[6:],flags=mesh['faceFlags'][i],surface=mesh['surfaceFlags'][i]))
assert len(gonz['collision'])==36
shakeEvidence=json.loads((REPO/'tests/retail-gonz-platform-evidence.json').read_text())
assert shakeEvidence['sourceSha256']==hashlib.sha256(raw).hexdigest() and shakeEvidence['retailExeSha256']==hashlib.sha256(exe).hexdigest()
cameraSetup=shakeEvidence['cameraSetup'];cameraShake=dict(amplitudes=[c['amplitude'] for c in cameraSetup],speed=cameraSetup[0]['speed'],decay=cameraSetup[0]['decay'])
result=dict(source='sksl2_t.trg + SLUS_010.66',sourceSha256=hashlib.sha256(raw).hexdigest(),retailExeSha256=hashlib.sha256(exe).hexdigest(),visibility=commands,contacts=contacts,startupVisibilityNode=0,startupScripts=scripts,gonz=gonz,cameraShake=cameraShake,permanentAccess=dict(trigger=194,flag=4,restore=824,hideNode=377,hideObject=next(o['index'] for o in world['objects'] if o['modelHash']=='0be0ef1a')))
(OUT/'school-ii-mechanisms.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8')
print('School II visibility:',len(commands),'commands;',sum(len(c['boxes']) for c in commands),'boxes; scripts:',[s['node'] for s in scripts])
