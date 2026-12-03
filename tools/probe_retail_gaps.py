"""Execute retail gap command,20-slot allocation and physics invalidation.

Awards, audio, landed bookkeeping and link pulse output are captured boundaries.
All gap lookup, state-mask, match, deferred selection and overflow branches run.
This does not execute native collision queries or the full trigger VM.
"""
from probe_retail_air_scripts import *
TABLE=0x80160000;ARGS=0x80161000;POINT=0x80162000;NAME=0x80163000
def capture(requests,flags=0x13):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);calls=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(a):return struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 def ret(v=0):u.reg_write(UC_MIPS_REG_V0,v);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def reg(name):return u.reg_read(globals()['UC_MIPS_REG_'+name])
 def hook(u,a,size,unused):
  if a in [0x8004da54,0x8001f0e8]:u.emu_stop()
  elif a==0x8006198c:ret(playback)
  elif a==0x800109cc:calls.append(dict(type='award',points=(reg('A2')+2**31)%2**32-2**31,lock=reg('A3')));ret()
  elif a==0x800526b4:calls.append(dict(type='sound',alias=reg('A0'),volume=reg('A1'),pitch=reg('A2')));ret()
  elif a==0x8004e0ec:ret(reg('A0'))
  elif a==0x8004bd5c:calls.append(dict(type='pulse',node=reg('A0')));ret()
  elif a in [0x80010924,0x80010c44,0x80024c90]:ret()
 u.hook_add(UC_HOOK_CODE,hook);w(0x800d70a8,TABLE);w(0x800d67d4,ACTOR)
 u.mem_write(TABLE&0x1fffffff,struct.pack('<IHHI',flags,3450,500,NAME)+struct.pack('<IHHI',0,65535,0,0));u.mem_write(NAME&0x1fffffff,b'[GAP]\0');rows=[];playback=0
 for request in requests:
  calls.clear();playback=request.get('playback',0);w(ACTOR+0x195c,request.get('state',1));w(ACTOR+0x1678,request.get('manual',0));w(ACTOR+0x1808,request.get('bail',0))
  for name,value in dict(GP=GP,SP=0x801f0000,RA=STOP,A0=ACTOR,S2=ARGS,S7=POINT,FP=request.get('node',9)).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  if request.get('step'):
   address=0x8001eed4
  else:
   w(ARGS,request.get('target',0));u.mem_write((ARGS+4)&0x1fffffff,struct.pack('<H',request.get('gap',3450)));w(POINT+12,request.get('checksum',0));address=0x8004cf6c
  u.emu_start(address,0,count=50000);assert reg('PC') in [0x8004da54,0x8001f0e8],hex(reg('PC'))
  slots=[dict(target=r(ACTOR+0x1818+i*4),index=r(ACTOR+0x1868+i*4)) for i in range(20)]
  rows.append(dict(input=request,slots=slots,grind=bool(r(ACTOR+0x18b8)),manual=bool(r(ACTOR+0x18bc)),calls=calls.copy()))
 return dict(flags=flags,steps=rows)
if __name__=='__main__':
 cases=[]
 for flags in [0x11,0x13,0x17,0x19,0x33,0x47]:
  for state in range(9):
   for manual in [0,1]:cases.append(capture([dict(target=123),dict(step=True,state=state,manual=manual),dict(checksum=123,state=state,manual=manual,node=7)],flags))
 for flags in [0x13,0x19,0x47,0x49]:
  cases.append(capture([dict(target=123),dict(checksum=123,node=7),dict(step=True,state=4),dict(step=True,state=0,manual=1)],flags))
 for guard in [dict(bail=1),dict(playback=1),dict(gap=65534)]:cases.append(capture([dict(target=123),dict(checksum=123,target=456,**guard)]))
 cases.append(capture([dict(target=i+1) for i in range(22)]+[dict(checksum=21)]))
 cases.append(capture([dict(target=123),dict(target=123),dict(checksum=123,target=456)]))
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),method=__doc__,routines=['0x8004cf6c..0x8004d1e8','0x8001eed4..0x8001f0e8'],cases=cases)
 (REPO/'tests/retail-gap-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Executed',sum(len(c['steps']) for c in cases),'retail gap operations')
