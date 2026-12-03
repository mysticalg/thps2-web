"""Recover School II gap polygons and the five one-shot bell pulse graphs."""
import hashlib,json,pathlib,re,struct,subprocess,sys
REPO=pathlib.Path(__file__).resolve().parents[1];ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists());SRC=ROOT/'outputs/thps2-research/extracted/assets';OUT=REPO/'dist/assets'
raw=(SRC/'sksl2_t.trg').read_bytes();exe=(ROOT/'work/SLUS_010.66').read_bytes();load=struct.unpack_from('<I',exe,24)[0]
text=subprocess.check_output([sys.executable,str(ROOT/'work/thps2-tools/disassemble-trg.py'),str(SRC/'sksl2_t.trg')],text=True)
blocks={int(m[1]):(int(m[2]),int(m[3]),m[4]) for m in re.finditer(r'# node (\d+) at (\d+) .*?: type (\d+)\n(.*?)(?=\n# node |\Z)',text,re.S)}
u16=lambda p:struct.unpack_from('<H',raw,p)[0]
def array(p):n=u16(p);return list(struct.unpack_from('<'+'H'*n,raw,p+2)),p+2+2*n
lookup={}
for source in ['school-ii','school-ii-objects']:
 for o in json.loads((OUT/(source+'.json')).read_text())['objects']:lookup.setdefault(o['modelHash'],[]).append(dict(source=source,object=o['index'],position=o['position'],bounds=o['bounds']))
points=[];actors=[];gaps=[]
for node,(off,typ,body) in blocks.items():
 if typ==6:
  links,p=array(off+2);p=(p+3)&~3;key=f'{struct.unpack_from("<I",raw,p)[0]:08x}';commands=[line.strip() for line in body.splitlines() if re.match(r'^\w+\(',line.strip())]
  points.append(dict(node=node,links=links,checksum=key,commands=commands))
  for command in commands:
   m=re.match(r'GapPolyHit\(0x([0-9A-F]+), (\d+)\)',command)
   if m:gaps.append(dict(node=node,checksum=key,target=m[1].lower(),gap=int(m[2]),objects=lookup.get(key,[])))
 elif typ==1 and ('C_GOALCOUNTER(0)' in body or 'C_SHATTER()' in body and 'V_MODEL_CHECKSUM(0x9DB64BF3)' in body):
  links,p=array(off+6);p=(p+4+3)&~3;x,y,z=struct.unpack_from('<3i',raw,p);angles=list(struct.unpack_from('<3H',raw,p+12));m=re.search(r'V_MODEL_CHECKSUM\(0x([0-9A-F]+)\)',body);key=m[1].lower() if m else None
  actors.append(dict(node=node,links=links,position=[x,-y,z],angles=angles,prototype=next((o for o in lookup.get(key,[]) if o['source']=='school-ii-objects'),None),counter='C_GOALCOUNTER(0)' in body,sound=267 if 'C_PLAY_SFX(267)' in body else None))
ids={g['gap'] for g in gaps if g['gap']};definitions=[]
for index,a in enumerate(range(0x800bc52c,0x800be000,12)):
 flags,packed,ptr=struct.unpack_from('<3I',exe,a-load+2048);gid=packed&65535
 if gid==65535:break
 if gid not in ids:continue
 p=ptr-load+2048;name=exe[p:].split(b'\0')[0].decode('ascii');definitions.append(dict(id=gid,flags=flags,points=packed>>16,name=name,index=index,address=hex(a)))
assert ids=={d['id'] for d in definitions}, (ids-{d['id'] for d in definitions});assert len([a for a in actors if a['prototype']])==5
career=json.loads((OUT/'level-career.json').read_text())['maps']['school-ii'];required=next(g['parameter'] for g in career['goals'] if g['kind']==5)
result=dict(source='sksl2_t.trg + SLUS_010.66',sourceSha256=hashlib.sha256(raw).hexdigest(),retailExeSha256=hashlib.sha256(exe).hexdigest(),requiredTrick=required,points=points,gaps=gaps,definitions=definitions,actors=actors)
if __name__=='__main__':
 (OUT/'school-ii-interactions.json').write_text(json.dumps(result,separators=(',',':'))+'\n');print('School II:',len(gaps),'gap commands,',len(definitions),'definitions, five bell actors')
