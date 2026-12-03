"""Execute retail air HandleSpin input and rotation-rate arithmetic.

Input runs15014..15464 with original control-option branches and captured
CalcAnimLeanFrame. Rotation runs17770..17940: actual GetStat executes;
TQ_SpinMultiplier returns the supplied run count. Stop before matrix rotation,
auto-turn is disabled. This does not emulate collision or the native scheduler.
"""
from probe_retail_ground_steering import *
class AirProbe(GroundProbe):
 def hook(self,u,a,size,unused):
  if a==0x80064850:
   u.reg_write(UC_MIPS_REG_V0,self.spins);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
  elif a==0x8001d180:
   self.angle=u.reg_read(UC_MIPS_REG_A1);self.rotateVelocity=u.reg_read(UC_MIPS_REG_A2)
   u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
  else:super().hook(u,a,size,unused)
 def tick(self,c):
  for off,key in [(0x80,'left'),(0x90,'right'),(0x40,'shoulderLeft'),(0x60,'shoulderRight')]:self.byte(PAD+off,int(c.get(key,False)))
  self.byte(0x800c08fc+0x40,int(c.get('fast',False)));self.byte(0x800c08fc+0x60,0)
  self.w(GP+4,int(c.get('option',True)));self.w(0x800d6464,c.get('frame',100));self.w(0x800d6468,c.get('timeScale',256));self.w(ACTOR+0x1524,int(c.get('noSpin',False)));self.w(ACTOR+0x1720,0);self.byte(ACTOR+0x1a45,c.get('axis',0))
  self.run(0x80015014,0x80015464,S2=ACTOR)
  return dict(lean=self.r(ACTOR+0x19e8),neutralFrame=self.r(ACTOR+0x1904),turning=bool(self.r(ACTOR+0x1720)))
def main():
 cases=[]
 for i in range(1536):
  c=dict(axis=[-128,-26,-25,-20,-19,0,19,20,25,26,64,127][i%12],left=bool(i&16),right=bool(i&32),fast=bool(i&64),option=bool(i&128),shoulderLeft=bool(i&256),shoulderRight=bool(i&512),noSpin=bool(i&1024),frame=100,timeScale=[128,256,512][i%3])
  before=dict(lean=[-655360,-2049,-1,0,1,2048,655360][i%7],neutralFrame=[0,92,93,99,100][i%5]);p=AirProbe();p.w(ACTOR+0x19e8,before['lean']);p.w(ACTOR+0x1904,before['neutralFrame']);cases.append(dict(input=c,before=before,after=p.tick(c)))
 rotations=[]
 for key in profiles:
  for special in [False,True]:
   for switched in [False,True]:
    p=AirProbe();Probe.__init__(p,key,special,switched)
    stat=p.stats()[4]
    for state,guide in [(1,0),(1,1),(2,0)]:
     for lean in [-655360,-4097,-1,0,4095,655360]:
      for spins in [0,1,4,10]:
       p.spins=spins;p.w(ACTOR+0x195c,state);p.w(ACTOR+0x1968,guide);p.w(ACTOR+0x19e8,lean);p.w(ACTOR+0x10f0,1);p.w(0x800d6468,256)
       p.run(0x80017770,0x80017940,A0=ACTOR)
       angle=p.angle if p.angle<0x80000000 else p.angle-0x100000000
       rotations.append(dict(stat=stat,state=state,guide=guide,lean=lean,spins=spins,angle=angle,rotateVelocity=p.rotateVelocity))
 traces=[]
 for pattern in ['analogue','digital','mixed']:
  for option in [False,True]:
   p=AirProbe();rows=[]
   for i in range(90):
    section=i//6;c=dict(frame=100+i*2,option=option,axis=([127,0,-128,19,20,25,26][section%7] if pattern!='digital' else 0),left=pattern!='analogue' and section%4==0,right=pattern!='analogue' and section%4==2,fast=section%3==0)
    rows.append(dict(input=c,after=p.tick(c)))
   traces.append(dict(pattern=pattern,rows=rows))
 queues=[]
 for i in range(64):
  p=Probe('hawk');entries=[dict(spins=(i+j)%5,lock=(i>>(j%6))%3) for j in range(1+i%6)];q=ACTOR+0x164;p.w(q+0xf8c,len(entries))
  for j,e in enumerate(entries):p.w(q+0x7c8+j*40,e['spins']);p.w(q+0x7cc+j*40,e['lock'])
  spins=p.run(0x80064850,A0=q,A1=len(entries)-1);queues.append(dict(entries=entries,spins=spins))
 out=dict(method=__doc__,retailExeSha256=DIGEST,cases=cases,rotations=rotations,traces=traces,queues=queues)
 (REPO/'tests/retail-air-steering-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(inputs=len(cases),rotations=len(rotations)))
if __name__=='__main__':main()
