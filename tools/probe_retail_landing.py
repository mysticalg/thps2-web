"""Execute retail landing-quality and Trick_Land score/sound gates.

Projection/normalization, square root and vector dot outputs are controlled
boundaries. All speed, dot, suppression, queue-spin and sound branches execute.
Stops before lateral bail animation and after quality sound dispatch; this is
not evidence for full native movement, bail poses or the banking scheduler.
"""
from probe_retail_air_scripts import *

def capture(speed_root,dot,suppress=0,debug=0):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(a):return struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 def ret(v=0):u.reg_write(UC_MIPS_REG_V0,v&0xffffffff);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 outcome='land';dots=0
 def hook(u,a,size,unused):
  nonlocal outcome,dots
  if a in [0x800131d0,0x800132cc]:u.emu_stop()
  elif a==0x80013010:outcome='bail';u.emu_stop()
  elif a in [0x80011b10,0x8008f1c4]:ret()
  elif a==0x8009adc8:ret(speed_root)
  elif a==0x8006cc10:dots+=1;ret(dot if dots==2 else 0)
 u.hook_add(UC_HOOK_CODE,hook);w(ACTOR+0x1918,suppress);w(ACTOR+0x191c,7);w(ACTOR+0x1920,9);w(0x800d6264,debug)
 for name,value in dict(A0=ACTOR,A1=0x10000000,A2=0,SP=0x801f0000,RA=STOP,GP=GP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x80012e54,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC) in [0x80013010,0x800131d0,0x800132cc]
 return dict(input=dict(speedRoot=speed_root,dot=dot,suppress=suppress,debug=debug),perfect=bool(r(ACTOR+0x191c)),sloppy=bool(r(ACTOR+0x1920)),bail=outcome=='bail')

def finish(spins,old_state,perfect,sloppy):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);calls=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(a):return struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 def ret(v=0):u.reg_write(UC_MIPS_REG_V0,v);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def hook(u,a,size,unused):
  if a==0x80010d00:u.emu_stop()
  elif a==0x80065928:ret() # queue spin slots are explicit inputs
  elif a==0x800526b4:calls.append(dict(alias=u.reg_read(UC_MIPS_REG_A0),volume=u.reg_read(UC_MIPS_REG_A1),pitch=u.reg_read(UC_MIPS_REG_A2)));ret()
 u.hook_add(UC_HOOK_CODE,hook);panel=ACTOR+0x164;w(panel+0xf8c,len(spins))
 for i,spin in enumerate(spins):w(panel+0x7c8+40*i,spin)
 w(ACTOR+0x1964,old_state);w(ACTOR+0x191c,perfect);w(ACTOR+0x1920,sloppy)
 for name,value in dict(S2=ACTOR,SP=0x801f0000,RA=STOP,GP=GP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x80010c74,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==0x80010d00
 return dict(input=dict(spins=spins,oldState=old_state,perfect=bool(perfect),sloppy=bool(sloppy)),perfect=bool(r(ACTOR+0x191c)),sloppy=bool(r(ACTOR+0x1920)),sounds=calls)

if __name__=='__main__':
 rows=[capture(speed,dot,suppress,debug) for speed in [0,1919,1920,1921,2200] for dot in [-4096,-4034,-4033,-2896,-2895,-1638,-1637,0,1637,1638,2895,2896,4033,4034,4096] for suppress in [0,1] for debug in [0,1]]
 gates=[finish(spins,state,p,s) for spins in [[],[0],[1],[2],[0,1],[1,1],[2,1]] for state in [0,1,2,4] for p,s in [(0,0),(1,0),(0,1),(1,1)]]
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),method=__doc__,routines=['0x80012e54..0x80013010','0x80010c74..0x80010d00','0x80064780'],classification=rows,finish=gates)
 (REPO/'tests/retail-landing-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Executed',len(rows),'landing classifications and',len(gates),'landing gates')
