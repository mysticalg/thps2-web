"""Recover original type5 TRG pickups and retail level career table metadata.

Preserves existing rail/restart exports. Type5 links precede an aligned XYZ;
links are retained for future trigger execution, not silently treated as XYZ.
"""
import hashlib,json,pathlib,struct
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists())
SRC=ROOT/'outputs/thps2-research/extracted/assets';OUT=REPO/'dist/assets'
MAPS=[('hangar','skhan',0),('school-ii','sksl2',1),('marseille','skmar',2),('ny-city','skny',3),('venice-beach','skven',4),('skatestreet','skss',5),('philadelphia','skph',6),('bullring','skbul',7),('chopper-drop','skb1',8),('skate-heaven','skhvn',9),('warehouse','skware',None),('roswell','skros',None)]
TYPES={4:'KPickup',5:'SPickup',6:'APickup',10:'EPickup',15:'TPickup',16:'TapePickup',21:'BonusPickup100',22:'BonusPickup200',23:'BonusPickup500',24:'MoneyPickup250',25:'MoneyPickup50',26:'MoneyPickup100',33:'LevelPickup'}
exe=(ROOT/'work/SLUS_010.66').read_bytes();load=struct.unpack_from('<I',exe,24)[0]
def word(a):return struct.unpack_from('<I',exe,a-load+2048)[0]
def string(a):
 p=a-load+2048
 return exe[p:].split(b'\0')[0].decode('ascii') if 2048<=p<len(exe) else ''
profiles={};reports=[]
for name,base,index in MAPS:
 raw=(SRC/(base+'_t.trg')).read_bytes();count=struct.unpack_from('<I',raw,8)[0];offsets=struct.unpack_from('<'+'I'*count,raw,12);pickups=[]
 for node,off in enumerate(offsets):
  if off+6>len(raw):continue
  typ,kind,n=struct.unpack_from('<3H',raw,off)
  if typ!=5:continue
  links=list(struct.unpack_from('<'+'H'*n,raw,off+6));p=(off+6+2*n+3)&~3
  x,y,z=struct.unpack_from('<3i',raw,p)
  pickups.append(dict(node=node,type=TYPES.get(kind,'UnknownPickup'+str(kind)),nativeType=kind,links=links,position=[x,-y,z]))
 target=OUT/('triggers.json' if name=='hangar' else name+'-triggers.json');data=json.loads(target.read_text());data['pickups']=pickups;target.write_text(json.dumps(data,separators=(',',':'))+'\n')
 career=index in [0,1,3,4,6];goals=[];prototype=None
 if career:
  for slot in range(10):
   a=0x800b8440+index*0x174+0x84+slot*24;kind,value,param,reward,label,unused=[word(a+j*4) for j in range(6)]
   goal=dict(slot=slot,kind=kind,value=value,parameter=string(param),reward=reward,label=string(label),address=hex(a));goals.append(goal)
   if kind==3:
    objects=json.loads((OUT/(name+'-objects.json')).read_text())['objects'];obj=next(o for o in objects if o['modelHash']==f'{value:08x}');prototype=dict(object=obj['index'],offset=obj['position'],modelHash=obj['modelHash'],spinPerFrame=100)
 profiles[name]=dict(career=career,retailIndex=index,goals=goals,itemPrototype=prototype,itemLabel=next((g['parameter'] for g in goals if g['kind']==3),''),cashTotal=sum({24:250,25:50,26:100}.get(p['nativeType'],0) for p in pickups))
 reports.append(dict(map=name,source=base+'_t.trg',sha256=hashlib.sha256(raw).hexdigest(),pickups=pickups))
(OUT/'level-career.json').write_text(json.dumps(dict(retailExeSha256=hashlib.sha256(exe).hexdigest(),table='0x800b8440, stride0x174, ten24-byte goals at+0x84',maps=profiles),indent=2)+'\n')
(REPO/'tools/level-pickup-evidence.json').write_text(json.dumps(dict(method=__doc__,maps=reports),indent=2)+'\n')
print('Recovered',sum(len(r['pickups']) for r in reports),'pickups across',len(reports),'maps; five original career profiles')
