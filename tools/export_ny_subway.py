"""Recover NY subway token signal script, barrier nodes and permanent access.

This exports the authored access chain, not the train/whole NY trigger VM.
"""
import hashlib,json,pathlib,re,struct,subprocess,sys
REPO=pathlib.Path(__file__).resolve().parents[1];ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists());OUT=REPO/'dist/assets';path=ROOT/'outputs/thps2-research/extracted/assets/skny_t.trg';raw=path.read_bytes()
text=subprocess.check_output([sys.executable,str(ROOT/'work/thps2-tools/disassemble-trg.py'),str(path)],text=True)
blocks={int(m[1]):(int(m[2]),int(m[3]),m[4]) for m in re.finditer(r'# node (\d+) at (\d+) .*?: type (\d+)\n(.*?)(?=\n# node |\Z)',text,re.S)}
world=json.loads((OUT/'ny-city.json').read_text());gap=json.loads((OUT/'ny-city-gaps.json').read_text());points={p['node']:p for p in gap['points']}
off,typ,body=blocks[333];n=struct.unpack_from('<H',raw,off+6)[0];links=list(struct.unpack_from('<'+'H'*n,raw,off+8));p=off+8+2*n;flags=[]
while raw[p]!=255:flags.append(raw[p]);p+=1
p=(p+4)&~3;position=list(struct.unpack_from('<3i',raw,p));position[1]=-position[1];start=p+18
instructions=[dict(endOffset=int(m[1]),text=m[2]) for m in re.finditer(r'^\d+\s+(\d+) (.+)$',body,re.M)]
script=dict(node=333,links=links,flags=flags,position=position,startOffset=start,words=list(struct.unpack_from('<'+'H'*((instructions[-1]['endOffset']-start)//2),raw,start)),instructions=instructions)
assert script['words']==[0x4104,0,0x4281,0x4113,0x212c,5,0x4102,0,0x4120,0x4100],script
crates=[]
for node in [527,730]:
 off,typ,body=blocks[node];assert typ==2
 checksum=re.search(r'0x([0-9A-F]{8})',body).group(1).lower();objects=[o['index'] for o in world['objects'] if o['modelHash']==checksum];assert objects
 crates.append(dict(node=node,checksum=checksum,objects=objects))
rows=json.loads((OUT/'ny-city-triggers.json').read_text());tokens=[p for p in rows['pickups'] if p['type']=='LevelPickup'];assert len(tokens)==5 and all(p['links']==[331] for p in tokens)
railNodes=[719,965];rails=[r for r in rows['rails'] if r['id'] in railNodes];assert all(r['flags']&64 for r in rails) and len(rails)==2
out=dict(source=path.name,sourceSha256=hashlib.sha256(raw).hexdigest(),script=script,tokens=tokens,points=[points[n] for n in [331,332,668,717,728]],crates=crates,rails=rails,restoreNode=728,flag=5,scope='Token access chain only. Other NY actors, portals, visibility, shortcut flag6 and train behavior remain unresolved.')
(OUT/'ny-subway.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print('Recovered NY five-token signal/access chain',script['words'])
