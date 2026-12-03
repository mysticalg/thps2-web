"""Recover original polygon gap command graphs for parks without custom rules.

Native definitions come from the supplied retail executable. The source TRG
commands/links and original level object origins/bounds are retained. Dynamic
actors, non-gap command effects and zero-checksum activation stay unresolved.
"""
import hashlib,json,pathlib,re,struct,subprocess,sys
REPO=pathlib.Path(__file__).resolve().parents[1];ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists());SRC=ROOT/'outputs/thps2-research/extracted/assets';OUT=REPO/'dist/assets'
MAPS=[('marseille','skmar',2),('ny-city','skny',3),('venice-beach','skven',4),('skatestreet','skss',5),('philadelphia','skph',6),('bullring','skbul',7),('chopper-drop','skb1',8),('skate-heaven','skhvn',9),('warehouse','skware',None),('roswell','skros',None)]
exe=(ROOT/'work/SLUS_010.66').read_bytes();load=struct.unpack_from('<I',exe,24)[0];definitions=[]
for index,a in enumerate(range(0x800bc52c,0x800be000,12)):
 flags,packed,ptr=struct.unpack_from('<3I',exe,a-load+2048);gid=packed&65535
 if gid==65535:break
 name=exe[ptr-load+2048:].split(b'\0')[0].decode('ascii');definitions.append(dict(id=gid,flags=flags,points=packed>>16,name=name,index=index,address=hex(a)))
career=json.loads((OUT/'level-career.json').read_text())['maps'];maps={}
for name,base,level in MAPS:
 path=SRC/(base+'_t.trg');raw=path.read_bytes();world=json.loads((OUT/(name+'.json')).read_text());lookup={}
 for o in world['objects']:lookup.setdefault(o['modelHash'],[]).append(dict(source=name,object=o['index'],position=o['position'],bounds=o['bounds']))
 text=subprocess.check_output([sys.executable,str(ROOT/'work/thps2-tools/disassemble-trg.py'),str(path)],text=True);points=[];gaps=[]
 for m in re.finditer(r'# node (\d+) at (\d+) .*?: type (\d+)\n(.*?)(?=\n# node |\Z)',text,re.S):
  node,off,typ=int(m[1]),int(m[2]),int(m[3])
  if typ!=6:continue
  n=struct.unpack_from('<H',raw,off+2)[0];links=list(struct.unpack_from('<'+'H'*n,raw,off+4));p=(off+4+2*n+3)&~3;checksum=f'{struct.unpack_from("<I",raw,p)[0]:08x}';commands=[line.strip() for line in m[4].splitlines() if re.match(r'^\w+\(',line.strip())];points.append(dict(node=node,checksum=checksum,links=links,commands=commands))
  for command in commands:
   g=re.match(r'GapPolyHit\(0x([0-9A-F]+), (\d+)\)',command)
   if g:gaps.append(dict(node=node,checksum=checksum,target=g[1].lower(),gap=int(g[2]),objects=lookup.get(checksum,[])))
 ids={g['gap'] for g in gaps if g['gap']};profile=career[name];nativeRange=None
 if profile['career']:
  lo,hi=struct.unpack_from('<2I',exe,0x800b8440+level*0x174+0x7c-load+2048);nativeRange=[lo,hi];ids.update(d['id'] for d in definitions if lo<=d['id']<=hi)
 used=[d for d in definitions if d['id'] in ids];unknown=sorted(ids-{d['id'] for d in used})
 maps[name]=dict(source=path.name,sourceSha256=hashlib.sha256(raw).hexdigest(),nativeProfileVerified=level is not None,points=points,gaps=gaps,definitions=used,unknownGapIds=unknown,requiredTrick=next((g['parameter'] for g in profile['goals'] if g['kind']==5),''),nativeCareerRange=nativeRange)
 print(name,len(gaps),'gap commands;',len(used),'definitions;',sum(bool(g['objects']) for g in gaps),'physical commands; unknown IDs',unknown)
reports=[]
for name,data in maps.items():
 path=OUT/(name+'-gaps.json');path.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');reports.append(dict(map=name,path='assets/'+path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),source=data['source'],sourceSha256=data['sourceSha256'],commands=len(data['gaps']),definitions=len(data['definitions']),physical=sum(bool(g['objects']) for g in data['gaps']),unknownGapIds=data['unknownGapIds']))
(REPO/'tools/park-gap-evidence.json').write_text(json.dumps(dict(method=__doc__,retailExeSha256=hashlib.sha256(exe).hexdigest(),maps=reports),indent=2)+'\n',encoding='utf-8')
