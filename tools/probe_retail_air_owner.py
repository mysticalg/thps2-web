"""Execute the actual retail ordinary-air spin owner80019e40..8001a01c.

GetStat, SDK matrix generation/multiplication and spin tally/count execute.
RotationProbe models only used GTE transfers/MVMVA. Cheat10 is disabled;
TQ_SpinMultiplier supplies controlled run counts, TQ_refresh is captured.
Position integration/collision/whole-actor scheduling are outside this probe.
"""
from probe_retail_rotation import *
class OwnerProbe(RotationProbe):
 def __init__(self,key='hawk',special=False,switched=False):
  super().__init__();Probe.__init__(self,key,special,switched);self.spins=0;self.angles=[];self.refreshes=0
 def hook(self,u,a,size,unused):
  if a==0x800267a8 and self.reg(4)==10:
   u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,self.reg(31))
  elif a==0x80064850:
   u.reg_write(UC_MIPS_REG_V0,self.spins);u.reg_write(UC_MIPS_REG_PC,self.reg(31))
  elif a==0x80065928:
   self.refreshes+=1;u.reg_write(UC_MIPS_REG_PC,self.reg(31))
  else:
   if a==0x8009b508:
    raw=struct.unpack('<h',u.mem_read((self.reg(4)+2)&0x1fffffff,2))[0];self.angles.append((raw+2048)%4096-2048)
   super().hook(u,a,size,unused)
 def tick(self,c):
  self.w(ACTOR+0x195c,1);self.w(ACTOR+0x1968,0);self.w(ACTOR+0x19e8,c['lean']);self.w(0x800d6468,c.get('timeScale',256));self.w(ACTOR+0x10f0,int(c.get('queued',True)));self.w(ACTOR+0x1910,c.get('counter',0));self.w(ACTOR+0x190c,c.get('tally',0));self.w(ACTOR+0x1528,int(c.get('noScore',False)));self.spins=c.get('spins',0)
  matrix=c.get('matrix',[4096,0,0,0,4096,0,0,0,4096]);self.put_matrix(ACTOR+0x16fc,matrix)
  velocity=c.get('velocity',[100000,-30000,-70000])
  for i,v in enumerate(velocity):self.w(ACTOR+0x4c+i*4,v)
  self.angles=[];self.refreshes=0;self.run(0x80019e40,0x8001a01c,S4=ACTOR)
  return dict(angle=self.angles[-1] if self.angles else 0,matrix=self.matrix(ACTOR+0x16fc),velocity=[self.r(ACTOR+0x4c+i*4) for i in range(3)],tally=self.r(ACTOR+0x190c),counter=self.r(ACTOR+0x1910),refreshes=self.refreshes)
def main():
 cases=[]
 for key in profiles:
  for special in [False,True]:
   for switched in [False,True]:
    p=OwnerProbe(key,special,switched);stat=p.stats()[4]
    for i in range(60):
     c=dict(lean=[-655360,-4097,-1,0,4095,655360][i%6],timeScale=[128,256,512][i//6%3],spins=[0,1,4,10][i//3%4],tally=[-2047,-1900,0,1900,2047][i%5],counter=i%4,queued=bool(i&1),noScore=bool(i&2))
     cases.append(dict(character=key,special=special,switched=switched,stat=stat,input=c,after=p.tick(c)))
 trig=list(struct.iter_unpack('<hh',D[0x800cb57c-LOAD+2048:0x800cb57c-LOAD+2048+16384]))
 assert all(row==(math.floor(4096*math.sin(i*math.pi/2048)+.5),math.floor(4096*math.cos(i*math.pi/2048)+.5)) for i,row in enumerate(trig))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x80019e40..0x8001a01c',cases=cases,trigTable=dict(address='0x800cb57c',cells=len(trig),formula='round(4096*sin/cos(2*pi*angle/4096))'))
 (REPO/'tests/retail-air-owner-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(cases=len(cases),trigCells=len(trig)))
if __name__=='__main__':main()
