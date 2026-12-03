"""Recover retail roster abilities and execute GetStat/charge/launch kernels.

Runs actual GetCareerRecord and GetStat (including recursive switch lookup).
Seeds original base career bytes. Jump execution stops after velocity write;
kick-cap kernels stop on RunAnim entry before animation code executes.
no collision, animation, scheduler or career purchasing is simulated.
"""
import hashlib,json,pathlib,struct,sys
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists())
sys.path.insert(0,str(ROOT/'work/mips-runtime'))
from unicorn import Uc,UC_ARCH_MIPS,UC_MODE_MIPS32,UC_MODE_LITTLE_ENDIAN,UC_HOOK_CODE
from unicorn.mips_const import *
D=(ROOT/'work/SLUS_010.66').read_bytes();LOAD=struct.unpack_from('<I',D,24)[0]
DIGEST=hashlib.sha256(D).hexdigest();assert DIGEST==json.loads((REPO/'tests/retail-jump-evidence.json').read_text(encoding='utf-8'))['retailExeSha256']
ACTOR=0x80180000;GP=0x800d27ec;STOP=0x80000ff0
def words(address):return list(struct.unpack_from('<10i',D,address-LOAD+2048))
tables=dict(switchWeights=words(0x800b5b44),specialBonus=words(0x800b5b6c),caps=words(0x800b5b94))
roster=json.loads((REPO/'dist/assets/trick-table.json').read_text(encoding='utf-8'))['skaters']
profiles={}
for key,row in roster.items():
 index=row['index'];offset=0xa7034+340*index;pointer=struct.unpack_from('<I',D,offset+32)[0];nameOffset=pointer-LOAD+2048;name=D[nameOffset:D.index(0,nameOffset)].decode('ascii');assert name==row['name']
 abilities=list(D[offset+0x128:offset+0x134]);assert row['naturalMirrored']==(abilities[11]==0)
 profiles[key]=dict(index=index,name=name,abilities=abilities,naturalMirrored=row['naturalMirrored'])
class Probe:
 def __init__(self,key,special=False,switched=False,abilities=None,modifiers=None):
  self.u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);self.u.mem_map(0,0x200000);self.u.mem_write(LOAD&0x1fffffff,D[2048:]);self.u.hook_add(UC_HOOK_CODE,self.hook)
  profile=profiles[key];index=profile['index'];self.w(ACTOR+0x1564,index);self.w(ACTOR+0x1814,750 if special else 0);self.w(0x800d6274,1);self.w(0x800d626c,3);self.w(0x800d6264,0);self.w(GP+8,0)
  natural=profile['naturalMirrored'];self.w(ACTOR+0x160,int(natural));self.w(ACTOR+0xd8,int(natural!=switched)*2)
  self.u.mem_write((0x800ba78c+228*index+0x30)&0x1fffffff,bytes(abilities or profile['abilities']))
  self.u.mem_write((ACTOR+0x129c)&0x1fffffff,struct.pack('<10h',*(modifiers or [0]*10)))
 def w(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(self,a):return struct.unpack('<i',self.u.mem_read(a&0x1fffffff,4))[0]
 def hook(self,u,a,size,unused):
  if a==self.end:self.finished=True;u.emu_stop()
 def run(self,start,end=STOP,**regs):
  self.end=end;self.finished=False
  for name,value in dict(GP=GP,SP=0x801f0000,RA=STOP,**regs).items():self.u.reg_write(globals()['UC_MIPS_REG_'+name],value&0xffffffff)
  self.u.emu_start(start,0,count=100000);assert self.finished,hex(self.u.reg_read(UC_MIPS_REG_PC))
  return self.u.reg_read(UC_MIPS_REG_V0)
 def stats(self):
  values=[self.run(0x800105ac,A0=ACTOR,A1=i) for i in range(10)]
  return [v if v<0x80000000 else v-0x100000000 for v in values]
 def charge(self,old):
  self.w(ACTOR+0x168c,old);self.run(0x8001bf68,0x8001c014,S4=ACTOR);return self.r(ACTOR+0x168c)
 def jump(self,frames,up,speed=0,height=0):
  self.w(ACTOR+0x50,0);self.w(ACTOR+0x168c,frames);self.w(ACTOR+0x19b4,up);self.w(ACTOR+0x17d4,speed);self.w(ACTOR+0x17ec,height*4096);self.w(ACTOR+0x17f0,0);self.run(0x8001c3d4,0x8001c700,S4=ACTOR);return self.r(ACTOR+0x50)
 def kick_cap(self,base):
  self.run(0x8001cd48 if base==170 else 0x8001d018,0x800118b0,A0=ACTOR,S1=ACTOR)
  return self.r(ACTOR+0x166c)
def main():
 cases=[]
 for key in profiles:
  for special in [False,True]:
   for switched in [False,True]:
    p=Probe(key,special,switched);stats=p.stats();charge=[p.charge(i) for i in range(16)];limit=max(charge)
    jumps=[dict(frames=f,upY=up,verticalVelocity=p.jump(f,up)) for up in [4096,2500,2499,0] for f in sorted({0,1,3,limit-1,limit})]
    cases.append(dict(character=key,special=special,switched=switched,stats=stats,charge=charge,jumps=jumps,rampJump=dict(speed=163840,height=600,verticalVelocity=p.jump(limit,0,163840,600)),kickCaps=[dict(base=b,value=p.kick_cap(b)) for b in [170,220]]))
 custom=[]
 for raw,modifier,special,switched in [(0,-4,False,False),(1,0,False,False),(10,0,True,False),(10,20,True,True),(2,-19,True,True),(9,7,False,True)]:
  abilities=[raw]*10+[0,1];modifiers=[modifier]*10;p=Probe('hawk',special,switched,abilities,modifiers)
  custom.append(dict(abilities=abilities,modifiers=modifiers,special=special,switched=switched,stats=p.stats()))
 asset=dict(source='SLUS_010.66',retailExeSha256=DIGEST,tableAddress='0x800b6834',recordStride=340,abilityOffset=296,**tables,skaters=profiles)
 (REPO/'dist/assets/character-stats.json').write_text(json.dumps(asset,indent=2)+'\n',encoding='utf-8',newline='\n')
 (REPO/'dist/character-stat-data.js').write_text('// Recovered retail data; regenerate with tools/probe_retail_character_stats.py.\nexport const CHARACTER_STAT_DATA='+json.dumps(asset,separators=(',',':'))+';\n',encoding='utf-8',newline='\n')
 report=dict(method=__doc__,retailExeSha256=DIGEST,routines=['0x8002600c','0x800105ac','0x8001bf68..0x8001c014','0x8001c3d4..0x8001c700','0x8001cd48..0x800118b0','0x8001d018..0x800118b0'],players=1,cheats=False,cases=cases,custom=custom)
 (REPO/'tests/retail-character-stats-evidence.json').write_text(json.dumps(report,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
 print(json.dumps(dict(profiles=len(profiles),cases=len(cases),statLookups=10*(len(cases)+len(custom)),chargeTicks=sum(len(c['charge']) for c in cases),launches=sum(len(c['jumps']) for c in cases),tables=tables)))

if __name__=='__main__':main()
