"""Recover Hangar TRG graph, actor placements, object keys, and gap metadata."""
import pathlib,struct,json,re,collections
ROOT=next(p for p in pathlib.Path(__file__).resolve().parents if (p/'outputs/thps2-research/extracted/assets').exists())
SRC=ROOT/'outputs/thps2-research/extracted/assets';OUT=ROOT/'outputs/thps2-hangar/dist/assets'
D=(SRC/'skhan_t.trg').read_bytes();T=(ROOT/'work/hangar-trg.txt').read_text();E=(ROOT/'work/SLUS_010.66').read_bytes()
blocks={int(m[1]):(int(m[2]),int(m[3]),m[4]) for m in re.finditer(r'# node (\d+) at (\d+) .*?: type (\d+)\n(.*?)(?=\n# node |\Z)',T,re.S)}
levels={key:json.loads((OUT/(key+'.json')).read_text()) for key in ['hangar','hangar-objects']}
lookup=collections.defaultdict(list)
for source,data in levels.items():
 for o in data['objects']:lookup[o['modelHash']].append(dict(source=source,object=o['index'],model=o['model'],position=o['position'],bounds=o['bounds']))
def u16(p):return struct.unpack_from('<H',D,p)[0]
def array(p):
 n=u16(p);return list(struct.unpack_from('<'+'H'*n,D,p+2)),p+2+2*n
def vec(p):
 x,y,z=struct.unpack_from('<iii',D,p);return [x,-y,z]
def align(p):return (p+3)&~3
actors=[];points=[];pickups=[];crates=[];trickobs=[];vis=[]
for node,(off,typ,text) in blocks.items():
 if typ==1:
  links,p=array(off+6);p+=4;p=align(p);pos=vec(p);angles=list(struct.unpack_from('<3H',D,p+12));p+=18
  model=re.search(r'V_MODEL_CHECKSUM\(0x([0-9A-F]+)\)',text);key=model[1].lower() if model else None
  prototype=next((x for x in lookup.get(key,[]) if x['source']=='hangar-objects'),None)
  script=[re.sub(r'^\d+\s+\d+\s+','',line.strip()) for line in text.splitlines() if re.match(r'^\d+\s+\d+\s+',line.strip())]
  actors.append(dict(node=node,actorType=u16(off+2),links=links,position=pos,angles=angles,modelHash=key,prototype=prototype,script=script))
 elif typ==6:
  links,p=array(off+2);p=align(p);key=f'{struct.unpack_from("<I",D,p)[0]:08x}';p+=4
  commands=[line.strip() for line in text.splitlines() if re.match(r'^\w+\(',line.strip())]
  points.append(dict(node=node,checksum=key,links=links,commands=commands,objects=lookup.get(key,[])))
  if 'SetVisibilityInBox' in text:
   # This command is first for all Hangar box command points.
   if u16(p)!=141:raise ValueError('Unexpected visibility command placement')
   on,inside=u16(p+2),u16(p+4);p+=6;boxes=[]
   while u16(p)!=255:
    p=align(p);v=list(struct.unpack_from('<6i',D,p));p+=24
    lo=[v[0],-v[4],v[2]];hi=[v[3],-v[1],v[5]]
    boxes.append(dict(min=lo,max=hi))
   selected=[]
   for o in levels['hangar']['objects']:
    for box in boxes:
     isin=all(box['min'][a]<=o['position'][a]<=box['max'][a] for a in range(3))
     if isin==bool(inside):selected.append(o['index']);break
   vis.append(dict(node=node,visible=bool(on),inside=bool(inside),boxes=boxes,selectedMainObjects=selected))
 elif typ==5:
  pickup=u16(off+2);p=align(off+6);pos=vec(p)
  pickups.append(dict(node=node,type=pickup,position=pos,name={4:'K',5:'S',6:'A',10:'E',15:'T',16:'secret-tape',25:'cash-50',26:'cash-100',33:'pilot-wings'}.get(pickup,str(pickup))))
 elif typ==2:
  p=align(off+4);key=f'{struct.unpack_from("<I",D,p)[0]:08x}';crates.append(dict(node=node,checksum=key,objects=lookup.get(key,[])))
 elif typ==12:
  m=re.search(r'TrickOb:.*?\[([^]]*)\] 0x([0-9A-F]+)',text)
  if m:links=[int(x) for x in m[1].split(',') if x.strip()];key=m[2].lower()
  else:
   links=[];m=re.search(r'TrickOb:.*?0x([0-9A-F]+)',text);key=m[1].lower() if m else None
  trickobs.append(dict(node=node,links=links,checksum=key,objects=lookup.get(key,[])))
pointmap={p['node']:p for p in points};actormap={a['node']:a for a in actors};cratemap={c['node']:c for c in crates}
gapnames={}
for p in range(0,len(E)-12,4):
 meta,packed,ptr=struct.unpack_from('<III',E,p);gid=packed&65535;score=packed>>16;off=ptr-0x80010000+2048
 if 2700<=gid<=2721 and 0<=off<len(E) and E[off:off+1]==b'[':
  name=E[off:].split(b'\0')[0].decode('ascii','replace')
  if 'JUST ABOUT' not in name:gapnames[gid]=dict(name=name,points=score,metadata=meta,executableOffset=p)
gaps=[]
for p in points:
 for command in p['commands']:
  m=re.match(r'GapPolyHit\(0x([0-9A-F]+), (\d+)\)',command)
  if m:
   key=m[1].lower();gid=int(m[2]);gaps.append(dict(node=p['node'],sourceHash=p['checksum'],targetHash=key,gapId=gid,sourceObjects=p['objects'],targetObjects=lookup.get(key,[]),**gapnames.get(gid,{})))
clusters=[]
for trigger in [257,258,259,260,410]:
 p=pointmap[trigger];kill=next(n for n in p['links'] if n in [337,338,339,340,341]);spawn=pointmap[kill]['links']
 clusters.append(dict(triggerNode=trigger,modelHash=p['checksum'],objects=p['objects'],killNode=kill,spawnNodes=spawn,actors=[actormap[n] for n in spawn],goalCounterNode=336))
# Preserve graph and exact script values; high-level names are inferred from geometry and wiring.
mechanisms={
 'helicopter':dict(triggerNode=129,triggerHash='bb62e280',triggerObjects=lookup['bb62e280'],signalNode=108,actorNodes=[7,399,400],takeoffDelayFrames=95,bodyNode=7,rotorNodes=[399,400],removedStaticObjects=[173,397],removedCrateNodes=[425,631],spawnNodes=pointmap[129]['links'],railNodes=[8,9,10,11,12,401,403,404],removedRailNodes=[12,9,404,10,403,401],unlock='Grind/contact trigger geometry 25 -> one-shot pulse129 -> signal108; remove door173 and helicopter collision397 via261; staged Y-up ascent after95frames'),
 'windTunnel':dict(triggerNode=104,triggerHash='538139a1',triggerObjects=lookup['538139a1'],signalNode=107,propellerActorNodes=[96,105],doorActorNodes=[96,105],removedStaticObjects=[172],removedCrateNodes=[424],spawnNodes=pointmap[104]['links'],unlock='Propeller trigger geometry24 -> one-shot pulse104 -> signal107; propeller blades96/105 rotate X48 for96frames, X24 for62frames, then stop; remove static door172 via106',notes='Actor/world rotations preserve original PSX angle units 4096/revolution. Y is flipped only in exported positions.'),
 'pilotWings':dict(pickupType=33,prototype=lookup['d0c4f2da'],count=5),
 'goalConditions':dict(hangtimeGapIds=[2701,2709,2710],nosegrindGapId=2702,nosegrindTrickName='NOSEGRIND',nosegrindEvidence='Retail goal type5 points to NOSEGRIND; gap2702 is a type2 career gap. Native PANEL banking checks raw queue names with case-insensitive substring matching. Executed evidence: probe_retail_career_gaps.py.')}
result=dict(source='skhan_t.trg + SLUS_010.66',units='original integer level mesh units; Y up; angles raw PSX4096/revolution',actors=actors,commandPoints=points,crates=crates,trickObjects=trickobs,barrelClusters=clusters,pickups=pickups,gaps=gaps,gapDefinitions=[dict(id=k,**v) for k,v in sorted(gapnames.items())],visibilityBoxes=vis,mechanisms=mechanisms)
(OUT/'interactions.json').write_text(json.dumps(result,separators=(',',':')))
print('actors',len(actors),'points',len(points),'gaps',len(gaps),'pickups',len(pickups),'boxes',len(vis),'barrelclusters',len(clusters))
print('pickup nodes',[(p['node'],p['name'],p['position']) for p in pickups])
print('gap2702',[(g['node'],g['sourceHash'],g['targetHash'],[o['object'] for o in g['sourceObjects']],[o['object'] for o in g['targetObjects']]) for g in gaps if g['gapId']==2702])
