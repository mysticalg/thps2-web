"""Execute retail Crowd_Cheer for the shipped Marseille/Hangar Free Skate modes."""
from probe_retail_air_scripts import *
def capture(score,level,players):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);calls=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def reg(n):return u.reg_read(globals()['UC_MIPS_REG_'+n])
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x800526b4:
   calls.append(dict(alias=reg('A0'),volume=(reg('A1')+2**31)%2**32-2**31,pitch=reg('A2')));u.reg_write(UC_MIPS_REG_V0,1);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 for a,v in [(0x800d6270,level),(0x800d6274,players),(0x800d626c,3)]:w(a,v)
 u.hook_add(UC_HOOK_CODE,hook)
 for name,v in dict(A0=score,GP=GP,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],v)
 u.emu_start(0x80027530,0,count=10000);assert reg('PC')==STOP
 return dict(input=dict(score=score,map='marseille' if level==2 else 'hangar',players=players),calls=calls)
if __name__=='__main__':
 cases=[capture(s,l,p) for s in [0,125,400,1000,8000,15000,15001,20000,50000,100000] for l in [0,2] for p in [1,2]]
 (REPO/'tests/retail-combo-audio-evidence.json').write_text(json.dumps(dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routine='0x80027530',method=__doc__,cases=cases),indent=2)+'\n');print('Captured',len(cases),'landed combo cues')
