"""Execute retail FlipToVelocity, including its extra retail transition guards."""
from probe_retail_air_scripts import *
def capture(dot,clip=0,flip=False,rotate=False,mirrored=False):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
 front=[0,0,-4096];right=[4096,0,0];velocity=[1200,-300,4200]
 w=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  if a==0x8006cc10:u.reg_write(UC_MIPS_REG_V0,dot&0xffffffff);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 u.hook_add(UC_HOOK_CODE,hook)
 for base,vec in [(0x1998,front),(0x19a4,right),(0x4c,velocity)]:
  for i,v in enumerate(vec):w(ACTOR+base+4*i,v)
 for offset,v in [(0xd8,2*int(mirrored)),(0x151c,int(flip)),(0x1520,int(rotate))]:w(ACTOR+offset,v)
 u.mem_write((ACTOR+0xf6)&0x1fffffff,struct.pack('<H',clip))
 for name,value in dict(A0=ACTOR,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x80049414,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 vector=lambda offset:list(struct.unpack('<iii',u.mem_read((ACTOR+offset)&0x1fffffff,12)))
 return dict(input=dict(dot=dot,clip=clip,flipAfter=flip,rotateAfter=rotate,mirrored=mirrored,front=front,right=right,velocity=velocity),output=dict(flipped=bool(u.reg_read(UC_MIPS_REG_V0)),front=vector(0x1998),right=vector(0x19a4),velocity=vector(0x4c),mirrored=bool(struct.unpack('<I',u.mem_read((ACTOR+0xd8)&0x1fffffff,4))[0]&2)))
if __name__=='__main__':
 cases=[capture(dot,mirrored=mirrored) for dot in [-100000,0,20479,20480,20481,100000] for mirrored in [False,True]]
 cases += [capture(100000,clip=clip,flip=flip,rotate=rotate,mirrored=mirrored) for clip in [0,34,130] for flip,rotate in [(True,False),(False,True),(True,True)] for mirrored in [False,True]]
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routine='0x80049414',method=__doc__,cases=cases)
 (REPO/'tests/retail-fakie-motion-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Captured',len(cases),'retail fakie-motion cases')
