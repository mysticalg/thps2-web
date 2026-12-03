"""Execute retail visibility selection and School II script-only AI ticks.

Visibility runs the full item-origin/flag kernel. Script AI executes its wait,
parser and command routines with native School II words; SFX, node pulses and
dead-body destruction are captured boundaries. No scene scheduling/GTE runs.
"""
from probe_retail_air_scripts import *
MECHANISMS=json.loads((REPO/'dist/assets/school-ii-mechanisms.json').read_text())
BOX=0x80161000;VTABLE=0x80162000;ITEM=0x80163000

def machine():
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
 return u
def w(u,a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
def h(u,a,v):u.mem_write(a&0x1fffffff,struct.pack('<H',v&65535))
def r(u,a):return struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
def registers(u,**values):
 for name,value in dict(GP=GP,SP=0x801f0000,RA=STOP,**values).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)

def visibility(position,inside,visible,flags=0,player=0,players=1,game=1,usable=1):
 u=machine();u.hook_add(UC_HOOK_CODE,lambda u,a,s,x:u.emu_stop() if a==STOP else None)
 lo=[-3,-4,-5];hi=[7,8,9]
 u.mem_write(BOX&0x1fffffff,struct.pack('<3i4x3i',*[v*4096 for v in lo+hi]))
 w(u,0x800d77c8,ITEM);w(u,0x800d67d4,player);w(u,0x800d67e0,ACTOR);w(u,0x800d6274,players);w(u,0x800d626c,game)
 u.mem_write((0x800bf434+10)&0x1fffffff,bytes([usable]));h(u,ITEM,flags)
 u.mem_write((ITEM+4)&0x1fffffff,struct.pack('<3i',*[v*4096 for v in position]))
 registers(u,A0=BOX,A1=BOX+16,A2=visible,A3=inside);u.emu_start(0x8004f358,0,count=15000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 return dict(position=position,inside=inside,visible=visible,flags=flags,player=player,players=players,game=game,usable=usable,result=struct.unpack('<H',u.mem_read(ITEM&0x1fffffff,2))[0])

def script(spec,frames):
 u=machine();calls=[]
 def ret():u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def hook(u,a,size,unused):
  if a==0x80047cc0:u.emu_stop()
  elif a==0x800526b4:calls.append(dict(type='sound',alias=u.reg_read(UC_MIPS_REG_A0),volume=u.reg_read(UC_MIPS_REG_A1),pitch=u.reg_read(UC_MIPS_REG_A2)));ret()
  elif a==0x8004bb90:calls.append(dict(type='pulse',node=u.reg_read(UC_MIPS_REG_A0)));ret()
  elif a==STOP+4:ret()
 u.hook_add(UC_HOOK_CODE,hook);u.mem_write(BASE&0x1fffffff,struct.pack('<'+'H'*len(spec['words']),*spec['words']))
 w(u,ACTOR+0x48,VTABLE);w(u,VTABLE+0x24,0x80046560);w(u,VTABLE+0x10,STOP+4);w(u,ACTOR+0x178,BASE);u.mem_write((ACTOR+0x168)&0x1fffffff,b'\1');rows=[]
 for frame in range(frames):
  calls.clear();registers(u,S3=ACTOR);u.emu_start(0x80047c3c,0,count=15000);assert u.reg_read(UC_MIPS_REG_PC)==0x80047cc0,(spec['node'],frame,hex(u.reg_read(UC_MIPS_REG_PC)))
  rows.append(dict(frame=frame,cursor=(r(u,ACTOR+0x178)-BASE)//2,wait=struct.unpack('<H',u.mem_read((ACTOR+0x1bc)&0x1fffffff,2))[0],active=bool(u.mem_read((ACTOR+0x168)&0x1fffffff,1)[0]),calls=calls.copy()))
 return dict(node=spec['node'],words=spec['words'],frames=rows)

def collision_eligible(flags):
 u=machine();w(u,ITEM,flags)
 u.hook_add(UC_HOOK_CODE,lambda u,a,s,x:u.emu_stop() if a in [0x80099e74,0x8009a0fc] else None)
 registers(u,A0=ITEM);u.emu_start(0x80099e54,0,count=50)
 pc=u.reg_read(UC_MIPS_REG_PC);assert pc in [0x80099e74,0x8009a0fc]
 return dict(flags=flags,eligible=pc==0x80099e74)

if __name__=='__main__':
 cases=[]
 for p in [[0,0,0],[-3,-4,-5],[7,8,9],[-4,0,0],[0,-5,0],[0,0,10],[-4,-5,10]]:
  for inside in [0,1]:
   for visible in [0,1]:
    for flags in [0,0x41,0x220]:cases.append(visibility(p,inside,visible,flags))
 for player,players,game in [(ACTOR,2,1),(ACTOR+4,2,1),(ACTOR,2,7)]:
  for visible in [0,1]:cases.append(visibility([0,0,0],1,visible,0x261,player,players,game))
 cases.append(visibility([0,0,0],1,0,usable=0))
 scripts=[script(s,1510) for s in MECHANISMS['startupScripts']]
 out=dict(method=__doc__,retailExeSha256=hashlib.sha256(d).hexdigest(),sourceSha256=MECHANISMS['sourceSha256'],visibilityRoutine='0x8004f358',aiKernel='0x80047c3c..0x80047cc0',collisionKernel='0x80099e54..0x80099e74',collision=[collision_eligible(f) for f in [0,1,0x40,0x41,0x20,0x21,0x60,0x61,0x200,0x201,0x240,0x241]],visibility=cases,scripts=scripts)
 (REPO/'tests/retail-school-environment-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8');print('Executed',len(cases),'visibility cases and',sum(len(s['frames']) for s in scripts),'script AI ticks')
