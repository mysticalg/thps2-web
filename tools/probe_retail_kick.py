"""Execute the supplied retail HandleKick; expose animation/audio boundaries."""
import argparse,hashlib,json,math,pathlib,struct,sys
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next((p for p in REPO.parents if (p/'work/SLUS_010.66').exists()),REPO)
parser=argparse.ArgumentParser();parser.add_argument('--executable',type=pathlib.Path,default=ROOT/'work/SLUS_010.66');parser.add_argument('--runtime',type=pathlib.Path,default=ROOT/'work/mips-runtime');args=parser.parse_args();sys.path.insert(0,str(args.runtime))
from unicorn import Uc,UC_ARCH_MIPS,UC_MODE_MIPS32,UC_MODE_LITTLE_ENDIAN,UC_HOOK_CODE
from unicorn.mips_const import *
D=args.executable.read_bytes();digest=hashlib.sha256(D).hexdigest();assert digest==json.loads((REPO/'tests/camera-source-evidence.json').read_text())['retailExeSha256']
LOAD=struct.unpack_from('<I',D,0x18)[0];GP=0x800d27ec;ACTOR=0x80180000;CAREER=0x80170000;PAD=0x80160000;STOP=0x80000ff0
baseline=D[0xa715c:0xa715c+12]
class Probe:
 def __init__(self):
  self.u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);self.u.mem_map(0,0x200000);self.u.mem_write(LOAD&0x1fffffff,D[0x800:]);self.u.hook_add(UC_HOOK_CODE,self.hook)
  self.w(0x800d6274,1);self.w(GP+8,0);self.u.mem_write((CAREER+0x30)&0x1fffffff,baseline);self.w(ACTOR+0x1570,PAD)
  self.u.mem_write((ACTOR+0x19cc)&0x1fffffff,struct.pack('<4h',0,-4096,0,0));self.w(ACTOR+0x19a0,-4096)
  self.calls=[];self.sounds=[];self.trace=[];self.measuredSpeed=None
 def w(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(self,a):return struct.unpack('<i',self.u.mem_read(a&0x1fffffff,4))[0]
 def h(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<h',v))
 def byte(self,a,v):self.u.mem_write(a&0x1fffffff,bytes([v]))
 def reg(self,name):return self.u.reg_read(globals()['UC_MIPS_REG_'+name])
 def ret(self,value=0):self.u.reg_write(UC_MIPS_REG_V0,value&0xffffffff);self.u.reg_write(UC_MIPS_REG_PC,self.reg('RA'))
 def hook(self,u,address,size,unused):
  self.trace=(self.trace+[hex(address)])[-12:]
  if address in [0x8001cbf8,0x8001cdd0,0x8001d0a4]:self.measuredSpeed=self.reg('V0')<<6
  if address==STOP:self.finished=True;u.emu_stop()
  elif address==0x8009adc8:self.lzc=self.reg('A0');u.reg_write(UC_MIPS_REG_PC,address+4)
  elif address==0x8009add4:
   value=self.lzc if self.lzc<0x80000000 else (~self.lzc)&0xffffffff
   u.reg_write(UC_MIPS_REG_T0,32-value.bit_length());u.reg_write(UC_MIPS_REG_PC,address+4)
  elif address==0x8002600c:self.ret(CAREER)
  elif address==0x8006cc10:
   a,b=self.reg('A0'),self.reg('A1');self.ret(sum(self.r(a+i*4)*self.r(b+i*4) for i in range(3))>>12)
  elif address in [0x8001185c,0x800118b0]:
   # The original caller chooses the clip/rate. Supply RunAnim's documented
   # clip/start/finished writes without entering model/pose loading.
   clip=self.reg('A1');frame=self.reg('A2') if address==0x800118b0 else 0
   self.calls.append(dict(clip=clip,frame=frame));self.h(ACTOR+0xf6,clip);self.h(ACTOR+0xf4,frame);self.byte(ACTOR+0x107,0);self.w(ACTOR+0x108,65536);self.ret()
  elif address==0x800526b4:self.sounds.append(dict(alias=self.reg('A0'),volume=self.reg('A1')));self.ret()
 def run(self,**params):
  defaults=dict(push=True,auto=False,state=0,manual=False,brakeMode=0,bailing=False,crouched=False,special=False,sharpTurn=False,turning=False,clip=0,frame=0,finished=False,lockout=0,speed=0,maxSpeed=200000,fallDot=0,front=[0,0,-4096],normal=[0,-4096,0])
  cfg=defaults|params
  self.byte(PAD+0x10,int(cfg['push']));self.w(0x800bbd94,int(cfg['auto']));self.w(ACTOR+0x195c,cfg['state']);self.w(ACTOR+0x169c,int(cfg['brakeMode']));self.w(ACTOR+0x167c,int(cfg['crouched']));self.w(ACTOR+0x1814,750 if cfg['special'] else 0)
  self.h(ACTOR+0xf6,cfg['clip']);self.h(ACTOR+0xf4,cfg['frame']);self.byte(ACTOR+0x107,int(cfg['finished']));self.w(ACTOR+0x17d0,cfg['lockout']);self.w(ACTOR+0x54,cfg['speed']);self.w(ACTOR+0x166c,cfg['maxSpeed']);self.w(ACTOR+0x194c,1)
  self.w(ACTOR+0x1678,int(cfg['manual']));self.w(ACTOR+0x1808,int(cfg['bailing']));self.w(ACTOR+0x171c,int(cfg['sharpTurn']));self.w(ACTOR+0x1720,int(cfg['turning']))
  self.u.mem_write((ACTOR+0x19cc)&0x1fffffff,struct.pack('<4h',*cfg['normal'],0))
  for i,v in enumerate(cfg['front']):self.w(ACTOR+0x1998+i*4,v)
  # On these flat fixtures the projected velocity is +Z. Set a controlled
  # fall-line magnitude to supply the desired fixed-point dot when nonzero.
  if cfg['fallDot'] and cfg['speed']:self.w(ACTOR+0x19c4,math.trunc(cfg['fallDot']*4096/cfg['speed']))
  self.finished=False
  for name,value in dict(GP=GP,SP=0x801f0000,RA=STOP,A0=ACTOR).items():self.u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  try:self.u.emu_start(0x8001caac,0,count=100000)
  except Exception as error:raise RuntimeError(f'HandleKick stopped at {self.reg("PC"):08x}: {self.trace}') from error
  assert self.finished
  return dict(input=cfg,acceleration=[self.r(ACTOR+0x58+i*4) for i in range(3)],maxSpeed=self.r(ACTOR+0x166c),lockout=self.r(ACTOR+0x17d0),clip=struct.unpack('<h',self.u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0],frame=struct.unpack('<h',self.u.mem_read((ACTOR+0xf4)&0x1fffffff,2))[0],rate=self.r(ACTOR+0x108),calls=self.calls,sounds=self.sounds,footSound=self.r(ACTOR+0x194c))
cases=[]
for special in [False,True]:
 for auto in [False,True]:cases.append(Probe().run(special=special,auto=auto))
for clip in [1,2,3,94]:
 for frame in [0,10,11,15,16,19,20]:
  for push in [False,True]:cases.append(Probe().run(clip=clip,frame=frame,push=push,lockout=10))
for speed in [0,20000,20001,100000,199999,200000,210000]:
 for push in [False,True]:cases.append(Probe().run(speed=speed,push=push,lockout=10))
for params in [dict(clip=1,finished=True),dict(clip=3,finished=True),dict(state=1),dict(state=2),dict(state=4),dict(manual=True),dict(crouched=True),dict(push=False,auto=True),dict(clip=3,frame=11,speed=200000),dict(clip=3,frame=11,front=[-4096,0,0]),dict(clip=3,frame=11,front=[0,4096,0])]:cases.append(Probe().run(**params))
for params in [dict(bailing=True),dict(sharpTurn=True,turning=True),dict(sharpTurn=True,turning=False),dict(crouched=True,clip=3,frame=11),dict(clip=94,finished=True),dict(clip=1,finished=True,state=1)]:cases.append(Probe().run(**params))
for fall in [-1229,-1228,-1227]:cases.append(Probe().run(speed=4096,fallDot=fall,lockout=10))
for params in [dict(brakeMode=1),dict(brakeMode=4),dict(speed=-100000,clip=3,frame=11),dict(speed=-100000,clip=0)]:cases.append(Probe().run(**params))
table=struct.unpack_from('<4096H',D,0x800c8bbc-LOAD+0x800)
assert all(table[i]==int(math.sqrt(i+.5)*1024) for i in range(1024,4096))
speed_samples=[]
for speed in [0,1,20000,20001,100000,151405,163840,199999,200000,210000,300000]:
 p=Probe();p.run(speed=speed,lockout=10);speed_samples.append(dict(speed=speed,magnitude=p.measuredSpeed))
out=dict(retailExeSha256=digest,routine='0x8001caac',notes='The original retail HandleKick/stat/plane-projection/square-root/integer code executes. Hooks supply fixed-point dot products, GTE leading-zero semantics and RunAnim clip/start/finished writes, and record sound requests. These are controlled routine-contract cases, not original full-game trajectories.',squareRootTable=dict(address='0x800c8bbc',verifiedFormula='floor(sqrt(i+0.5)*1024)',firstReachableCell=1024,verifiedCells=3072),speedSamples=speed_samples,cases=cases)
(REPO/'tests/retail-kick-evidence.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(dict(cases=len(cases),starts=cases[:4],finished=cases[-11:-9])))
