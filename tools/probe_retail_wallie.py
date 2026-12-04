"""Execute retail wallride jump prefix8001c284..8001c364.
Original GetStat, forced charge and vector acceleration/velocity writes run.
Only the score-queue boundary is intercepted to record its actual arguments;
scene collision, later jump boost, sounds and the frame scheduler are excluded.
"""
from probe_retail_air_frame import *
class WallieProbe(AirFrameProbe):
 def hook(self,u,a,size,unused):
  if a==0x800109cc:
   ptr=u.reg_read(UC_MIPS_REG_A1)&0x1fffffff;name=bytes(u.mem_read(ptr,40)).split(b'\0')[0].decode('ascii')
   self.awards.append(dict(name=name,points=u.reg_read(UC_MIPS_REG_A2),lock=u.reg_read(UC_MIPS_REG_A3)))
   u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA));return
  super().hook(u,a,size,unused)
 def capture(self,c):
  self.awards=[];self.terminals=[];self.w(ACTOR+0x195c,c['state']);self.w(ACTOR+0x168c,c['charge']);self.w(ACTOR+0x1658,0)
  for offset,key in [(0x4c,'velocity'),(0x58,'acceleration')]:
   for i,v in enumerate(c[key]):self.w(ACTOR+offset+i*4,v)
  self.u.mem_write((ACTOR+0x19cc)&0x1fffffff,struct.pack('<4h',*c['normal'],0))
  self.run(0x8001c284,0x8001c364,S4=ACTOR)
  return dict(velocity=[self.r(ACTOR+0x4c+i*4) for i in range(3)],acceleration=[self.r(ACTOR+0x58+i*4) for i in range(3)],charge=self.r(ACTOR+0x168c),wallie=self.r(ACTOR+0x1698),awards=self.awards)
def main():
 p=WallieProbe();rows=[]
 for key in ['hawk','mullen','steamer']:
  for special in [False,True]:
   for switched in [False,True]:
    Probe.__init__(p,key,special,switched);stats=p.stats()
    for state in [0,1,4,5]:
     for n in [[4096,0,0],[-4096,0,0],[0,0,4096],[2896,-2896,0]]:
      for charge in [0,3,15]:
       for velocity in [[0,0,0],[12345,-23456,34567],[-12345,23456,-34567]]:
        c=dict(state=state,normal=n,charge=charge,velocity=velocity,acceleration=[111,-222,333]);rows.append(dict(character=key,special=special,switched=switched,stats=stats,input=c,after=p.capture(c)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x8001c284..0x8001c364',cases=rows)
 (REPO/'tests/retail-wallie-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
 print(json.dumps(dict(cases=len(rows),example=next(r for r in rows if r['input']['state']==5))))
if __name__=='__main__':main()
