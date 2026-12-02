"""Execute retail lip opcode73 with real vector operations and controlled frames.

The rail callback is an output boundary. The original bytecode handler and
vector multiply/add execute. No renderer or full-game trajectory is emulated.
"""
from probe_retail_air_scripts import *

def capture(up,front,position,velocity):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);u.mem_write(BASE&0x1fffffff,bytes([73,20,0,7]))
 w=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def vector(offset,values):
  for i,v in enumerate(values):w(ACTOR+offset+4*i,v)
 def read(offset):return list(struct.unpack('<iii',u.mem_read((ACTOR+offset)&0x1fffffff,12)))
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  if a==0x80012268:u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 u.hook_add(UC_HOOK_CODE,hook);w(0x800d6268,BASE);w(ACTOR+0x1270,BASE);w(ACTOR+0x126c,1);w(ACTOR+0x1734,1)
 rail=[int(v*4096) for v in position];vel=[int(v*4096) for v in velocity]
 vector(0x174c,rail);vector(0x19b0,up);vector(0x1998,front);vector(0x4c,vel)
 for name,value in dict(A0=ACTOR,GP=GP,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x800211ec,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 return dict(input=dict(up=up,front=front,rail=rail,velocity=vel),output=dict(position=read(4),up=read(0x19b0),front=read(0x1998),velocity=read(0x4c)))

if __name__=='__main__':
 cases=[capture(up,front,[100,300,-500],[70,-320,120]) for up,front in [([0,0,4096],[0,-4096,0]),([0,0,-4096],[0,-4096,0]),([4096,0,0],[0,-4096,0]),([2458,-819,3172],[0,-3969,-1024])]]
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routine='UpdateScript 0x80021788..0x80021804',method=__doc__,cases=cases)
 (REPO/'tests/retail-lip-transform-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Captured',len(cases),'lip transforms')
