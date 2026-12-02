"""Offline captures of retail stat lookup, jump charging and launch arithmetic."""
import argparse, hashlib, json, pathlib, struct, sys
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next((p for p in REPO.parents if (p/'work/SLUS_010.66').exists()),REPO)
parser=argparse.ArgumentParser()
parser.add_argument('--executable',type=pathlib.Path,default=ROOT/'work/SLUS_010.66')
parser.add_argument('--runtime',type=pathlib.Path,default=ROOT/'work/mips-runtime')
args=parser.parse_args();sys.path.insert(0,str(args.runtime))
from unicorn import Uc,UC_ARCH_MIPS,UC_MODE_MIPS32,UC_MODE_LITTLE_ENDIAN,UC_HOOK_CODE
from unicorn.mips_const import *
D=args.executable.read_bytes();digest=hashlib.sha256(D).hexdigest()
assert digest==json.loads((REPO/'tests/camera-source-evidence.json').read_text())['retailExeSha256']
LOAD=struct.unpack_from('<I',D,0x18)[0];GP=0x800d27ec;ACTOR=0x80180000;CAREER=0x80170000;STOP=0x80000ff0
baseline=list(D[0xa7034+0x128:0xa7034+0x128+12])
assert baseline==[7,5,2,6,8,5,3,3,6,5,0,1]
class Probe:
 def __init__(self):
  self.u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);self.u.mem_map(0,0x200000);self.u.mem_write(LOAD&0x1fffffff,D[0x800:]);self.u.hook_add(UC_HOOK_CODE,self.hook)
  self.w(0x800d6274,1);self.w(GP+8,0);self.u.mem_write((CAREER+0x30)&0x1fffffff,bytes(baseline))
 def w(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(self,a):return struct.unpack('<i',self.u.mem_read(a&0x1fffffff,4))[0]
 def hook(self,u,address,size,unused):
  if address==self.end:self.finished=True;u.emu_stop()
  elif address==0x8002600c: # Supply the baseline career record, not a stat result.
   u.reg_write(UC_MIPS_REG_V0,CAREER);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def run(self,start,end=STOP,**regs):
  self.end=end;self.finished=False
  for name,value in dict(GP=GP,SP=0x801f0000,RA=STOP,**regs).items():self.u.reg_write(globals()['UC_MIPS_REG_'+name],value&0xffffffff)
  self.u.emu_start(start,0,count=100000);assert self.finished,f'Routine did not return: {start:x}'
  return self.u.reg_read(UC_MIPS_REG_V0)
p=Probe();stats=[p.run(0x800105ac,A0=ACTOR,A1=i) for i in range(10)]
charge=[]
for old in range(16):
 p=Probe();p.w(ACTOR+0x168c,old);p.run(0x8001bf68,0x8001c014,S4=ACTOR);charge.append(p.r(ACTOR+0x168c))
cases=[]
for up in [4096,2500,2499,0,-4096]:
 for frames in [0,1,3,7,11]:
  p=Probe();p.w(ACTOR+0x19b4,up);p.w(ACTOR+0x168c,frames);p.run(0x8001c3d4,0x8001c700,S4=ACTOR)
  cases.append(dict(upY=up,chargeFrames=frames,verticalVelocity=p.r(ACTOR+0x50)))
# Execute the actual per-frame construction of the air-gravity vector.
gravity=[]
for multiplier in [0,50,100,150]:
 p=Probe();p.u.mem_write((ACTOR+0x1298)&0x1fffffff,struct.pack('<h',multiplier));p.run(0x8001fba8,0x8001fbc8,S3=ACTOR)
 gravity.append(dict(multiplier=multiplier,vector=[p.r(ACTOR+0x164c+i*4) for i in range(3)]))
assert struct.unpack_from('<I',D,0x80017b0c-LOAD+0x800)[0]==0x24021964
out=dict(retailExeSha256=digest,baselineRecordOffset='0xa7034',baselineStatOffset='0xa715c',baselineStats=baseline,effectiveStats=stats,charge=charge,jumps=cases,airGravity=gravity,groundGravity=6500,notes='Original GetStat executes against the retail baseline stat bytes in a supplied career record. Jump captures stop immediately after the vertical velocity write; collision, animation and scoring are not simulated.')
(REPO/'tests/retail-jump-evidence.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(dict(effectiveStats=stats,charge=charge,jumps=cases,airGravity=gravity)))
