"""Recover NY hydrant contact polygons, counter, water scripts and visibility."""
from export_ny_subway import *

def visibility(node):
 off,typ,body=blocks[node];ordered=list(blocks);i=ordered.index(node);end=blocks[ordered[i+1]][0] if i+1<len(ordered) else len(raw);ops=[]
 for start in range(off,end-6,2):
  if struct.unpack_from('<H',raw,start)[0]!=141:continue
  mode,inside=struct.unpack_from('<2H',raw,start+2)
  if mode>3 or inside>1:continue
  p=(start+9)&~3;boxes=[]
  while p+24<=end:
   v=list(struct.unpack_from('<6i',raw,p))
   if any(abs(x)>200000 for x in v) or any(v[a]>v[a+3] for a in range(3)):break
   lo,hi=v[:3],v[3:];boxes.append([[lo[0],-hi[1],lo[2]],[hi[0],-lo[1],hi[2]]]);p+=24
   if struct.unpack_from('<H',raw,p)[0]==255:
    objects=[o['index'] for o in world['objects'] if any(all(lo[a]<=o['position'][a]<=hi[a] for a in range(3)) if inside else all(o['position'][a]<lo[a] or o['position'][a]>hi[a] for a in range(3)) for lo,hi in boxes)]
    ops.append(dict(node=node,offset=start,mode=mode,inside=bool(inside),boxes=boxes,objects=objects));break
 assert len(ops)==1,(node,ops)
 return ops[0]

def script(node):
 off,typ,body=blocks[node];assert typ==1;n=struct.unpack_from('<H',raw,off+6)[0];links=list(struct.unpack_from('<'+'H'*n,raw,off+8));p=off+8+2*n;flags=[]
 while raw[p]!=255:flags.append(raw[p]);p+=1
 p=(p+4)&~3;pos=list(struct.unpack_from('<3i',raw,p));pos[1]=-pos[1];start=p+18;instructions=[dict(endOffset=int(m[1]),text=m[2]) for m in re.finditer(r'^\d+\s+(\d+) (.+)$',body,re.M)]
 return dict(node=node,links=links,flags=flags,position=pos,startOffset=start,instructions=instructions,words=list(struct.unpack_from('<'+'H'*((instructions[-1]['endOffset']-start)//2),raw,start)))

nodes=[162,782,783];vis=[784,785,786,788,790,791,792,793,794];scripts=[script(n) for n in [781,895,896,897,898,899,900]];commands=[points[n] for n in nodes+vis];contacts=[]
for node in nodes:
 point=points[node];objects=[dict(object=o['index'],position=o['position'],bounds=o['bounds'],source='ny-city') for o in world['objects'] if o['modelHash']==point['checksum']];assert len(objects)==1
 contacts.append(dict(point,objects=objects))
goal=next(g for g in json.loads((OUT/'level-career.json').read_text())['maps']['ny-city']['goals'] if g['kind']==4)
assert all(n in points[330]['links'] for n in [786,788,792])
result=dict(source=path.name,sourceSha256=hashlib.sha256(raw).hexdigest(),contacts=contacts,points=commands,scripts=scripts,visibility=[visibility(n) for n in vis],goal=goal,startupNodes=[786,788,792],startupSource=points[330])
(OUT/'ny-hydrants.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print('Hydrant visibility',[(v['node'],v['mode'],v['objects']) for v in result['visibility']]);print('Scripts',[(s['node'],s['words']) for s in scripts])
