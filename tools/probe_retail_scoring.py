"""Execute retail TotalTrickScore/TotalScore; spin grouping is a controlled boundary."""
from probe_retail_air_scripts import *
PANEL=0x80160000
def capture(count,spin,perfect,sloppy):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);base=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x80064850:u.reg_write(UC_MIPS_REG_V0,spin);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
  elif a==0x80064b74:base.append(u.reg_read(UC_MIPS_REG_V0))
 u.hook_add(UC_HOOK_CODE,hook);w(PANEL,ACTOR);w(PANEL+0xf8c,count);w(ACTOR+0x1910,1);w(ACTOR+0x191c,perfect);w(ACTOR+0x1920,sloppy);entries=[]
 for i in range(count):
  entry=dict(points=101+i*37,spins=spin,count=1+i%7,depreciate=i%3!=0);entries.append(entry);at=PANEL+0x7c0+40*i;w(at,entry['points']);w(at+16,int(entry['depreciate']));w(at+20,entry['count'])
 for name,value in dict(A0=PANEL,SP=0x801f0000,RA=STOP,GP=GP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x80064b60,0,count=100000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 return dict(input=dict(entries=entries,perfect=bool(perfect),sloppy=bool(sloppy)),base=base[0],total=u.reg_read(UC_MIPS_REG_V0))
if __name__=='__main__':
 rows=[capture(n,s,p,l) for n in [1,2,14,15,19] for s in range(10) for p,l in [(0,0),(1,0),(0,1),(1,1)]]
 (REPO/'tests/retail-scoring-evidence.json').write_text(json.dumps(dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routine='0x8006491c / 0x80064b60',method=__doc__,cases=rows),indent=2)+'\n');print('Executed',len(rows),'retail scoring cases')
