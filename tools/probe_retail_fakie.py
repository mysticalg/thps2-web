"""Capture the retail grounded stance-switch trigger and its exact requests."""
import argparse,hashlib,json,pathlib,struct,sys
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next((p for p in REPO.parents if (p/'work/SLUS_010.66').exists()),REPO)
p=argparse.ArgumentParser();p.add_argument('--executable',type=pathlib.Path,default=ROOT/'work/SLUS_010.66');p.add_argument('--runtime',type=pathlib.Path,default=ROOT/'work/mips-runtime');args=p.parse_args();sys.path.insert(0,str(args.runtime))
from unicorn import Uc,UC_ARCH_MIPS,UC_MODE_MIPS32,UC_MODE_LITTLE_ENDIAN,UC_HOOK_CODE
from unicorn.mips_const import *
D=args.executable.read_bytes();digest=hashlib.sha256(D).hexdigest();assert digest==json.loads((REPO/'tests/camera-source-evidence.json').read_text())['retailExeSha256']
LOAD=struct.unpack_from('<I',D,0x18)[0];ACTOR=0x80180000;PAD=0x80160000;STOP=0x80000ff0
def capture(**params):
 cfg=dict(brakeMode=0,bailing=False,manual=False,clip=0,triggered=True,random=0)|params;calls=[];sounds=[]
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(LOAD&0x1fffffff,D[0x800:])
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(a):return struct.unpack('<i',u.mem_read(a&0x1fffffff,4))[0]
 def reg(n):return u.reg_read(globals()['UC_MIPS_REG_'+n])
 def ret(v=0):u.reg_write(UC_MIPS_REG_V0,v);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 def hook(u,address,size,unused):
  if address==STOP:u.emu_stop()
  elif address==0x8004e84c:assert reg('A0')==128;ret(cfg['random'])
  elif address==0x800526b4:sounds.append(dict(alias=reg('A0'),volume=reg('A1'),pitch=reg('A2')));ret()
  elif address==0x8001185c:
   clip=reg('A1');calls.append(dict(clip=clip));u.mem_write((ACTOR+0xf6)&0x1fffffff,struct.pack('<H',clip));w(ACTOR+0x108,65536);ret()
 u.hook_add(UC_HOOK_CODE,hook)
 for offset,value in [(0x169c,cfg['brakeMode']),(0x1808,int(cfg['bailing'])),(0x1678,int(cfg['manual'])),(0x1570,PAD),(0x1a94,42)]:w(ACTOR+offset,value)
 u.mem_write((ACTOR+0xf6)&0x1fffffff,struct.pack('<H',cfg['clip']));u.mem_write((PAD+0x71)&0x1fffffff,bytes([int(cfg['triggered'])]))
 for name,value in dict(A0=ACTOR,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x8001ee0c,0,count=10000);assert reg('PC')==STOP
 return dict(input=cfg,calls=calls,sounds=sounds,triggered=u.mem_read((PAD+0x71)&0x1fffffff,1)[0],cess=r(ACTOR+0x1674),manual=r(ACTOR+0x1678),resetValue=r(ACTOR+0x1a94))
cases=[capture(random=n) for n in [0,63,64,127]]
cases += [capture(**x) for x in [dict(brakeMode=1),dict(brakeMode=4),dict(manual=True),dict(bailing=True),dict(clip=130),dict(triggered=False)]]
def transition(frame,flags):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(LOAD&0x1fffffff,D[0x800:])
 u.mem_write((ACTOR+0xf4)&0x1fffffff,struct.pack('<HH',frame,130))
 for offset,value in [(0xd8,flags),(0x1674,1)]:u.mem_write((ACTOR+offset)&0x1fffffff,struct.pack('<I',value))
 u.hook_add(UC_HOOK_CODE,lambda u,a,s,d:u.emu_stop() if a==STOP else None)
 for name,value in dict(A0=ACTOR,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x80011750,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 r=lambda o:struct.unpack('<I',u.mem_read((ACTOR+o)&0x1fffffff,4))[0]
 return dict(frame=frame,before=flags,after=r(0xd8),cess=r(0x1674))
out=dict(retailExeSha256=digest,routine='0x8001ee0c',method='Original stance-trigger MIPS executes. Hooks supply bounded random values, record SFX requests, and supply the documented animation-start boundary; scene physics and pose rendering are outside the capture.',cases=cases,transitionRoutine='0x80011750',transitions=[transition(frame,flags) for frame in [0,15,16,30] for flags in [1,3]])
(REPO/'tests/retail-fakie-evidence.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out))
