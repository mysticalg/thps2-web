"""Execute retail ordinary airborne position/acceleration/velocity kernels.

The supplied path has no air steering, speed boost, collision, platform or
orientation effects. Execution stops at those boundaries; this is a chain of
actual arithmetic kernels, not a whole native physics frame/game emulator.
"""
from probe_retail_school_environment import *
EVIDENCE=json.loads((REPO/'tests/retail-jump-evidence.json').read_text())

class Air:
 def __init__(self,position,velocity):
  self.u=machine();self.u.hook_add(UC_HOOK_CODE,lambda u,a,s,x:u.emu_stop() if a==self.end else None);self.end=STOP
  self.vec(ACTOR+4,position);self.vec(ACTOR+0x4c,velocity);w(self.u,0x800d6468,256);w(self.u,0x800d646c,256);self.u.mem_write((ACTOR+0x1298)&0x1fffffff,struct.pack('<h',100))
 def vec(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<3i',*v))
 def read(self,a):return list(struct.unpack('<3i',self.u.mem_read(a&0x1fffffff,12)))
 def call(self,start,end):
  self.end=end;registers(self.u,S3=ACTOR,S4=ACTOR);self.u.reg_write(UC_MIPS_REG_SP,0x801ef000);self.u.emu_start(start,0,count=15000);assert self.u.reg_read(UC_MIPS_REG_PC)==end
 def step(self):
  # All three accumulator clears, including the jal delay slot, execute.
  self.call(0x8001fe6c,0x8001caac);assert self.read(ACTOR+0x58)==[0,0,0]
  self.call(0x8001fba8,0x8001fbc8)
  # Ordinary airborne position before bounce/orientation/collision effects.
  self.call(0x80019b34,0x80019c20);position=self.read(ACTOR+4)
  self.call(0x8001a9f0,0x8001a9fc);acceleration=self.read(ACTOR+0x58)
  self.call(0x800207ec,0x80020834)
  return dict(position=position,velocity=self.read(ACTOR+0x4c),acceleration=acceleration)

def trajectory(kind,velocity,frames=45):
 initial=[100*4096,-200*4096,300*4096];p=Air(initial,velocity);return dict(kind=kind,initial=initial,velocity=velocity,frames=[dict(frame=i+1,**p.step()) for i in range(frames)])

if __name__=='__main__':
 base=next(r['verticalVelocity'] for r in EVIDENCE['jumps'] if r['upY']==4096 and r['chargeFrames']==11);special=next(r['verticalVelocity'] for r in EVIDENCE['specialJumps'] if r['upY']==4096 and r['chargeFrames']==9)
 short=next(r['verticalVelocity'] for r in EVIDENCE['jumps'] if r['upY']==4096 and r['chargeFrames']==1)
 cases=[trajectory('baseline', [0,base,65536]),trajectory('short-charge',[0,short,65536]),trajectory('special',[0,special,65536]),trajectory('fall',[32768,0,-65536]),trajectory('descending',[-32768,45000,65536])]
 out=dict(method=__doc__,retailExeSha256=hashlib.sha256(d).hexdigest(),routines=['0x8001fe6c..0x8001caac','0x8001fba8..0x8001fbc8','0x80019b34..0x80019c20','0x8001a9f0..0x8001a9fc','0x800207ec..0x80020834'],timeScale=256,timeScaleSquared=256,hz=30,cases=cases)
 (REPO/'tests/retail-free-air-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print('Executed',sum(len(c['frames']) for c in cases),'ordinary airborne arithmetic frames');print('Launches',base,special)
