"""Execute retail ground HandleSpin input/lean arithmetic with controlled pad state.

Runs80014eb0..80015464, before nose/tail pitch. CalcAnimLeanFrame is a captured
boundary. Velocity is zero, so sharp-turn braking's acceleration side effect
is deliberately excluded. No rotation matrix, collision or scene scheduler
is emulated. This isolates the original ground analogue/digital accumulator.
"""
from probe_retail_character_stats import *
PAD=0x80150000
class GroundProbe(Probe):
 def __init__(self):
  super().__init__('hawk');self.w(ACTOR+0x1570,PAD)
 def byte(self,a,v):self.u.mem_write(a&0x1fffffff,bytes([v&255]))
 def hook(self,u,a,size,unused):
  if a==0x800144f4:u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
  elif a==0x8006cc10:u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
  elif a==0x8009adc8:u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
  else:super().hook(u,a,size,unused)
 def tick(self,cfg):
  self.w(ACTOR+0x195c,cfg.get('state',0));self.w(0x800d6468,cfg.get('timeScale',256));self.byte(ACTOR+0x125b,cfg.get('setting',0));self.byte(ACTOR+0x1a45,cfg.get('axis',0));self.byte(ACTOR+0x1a46,cfg.get('vertical',0))
  for off,key in [(0x80,'left'),(0x90,'right'),(0xb0,'brake')]:self.byte(PAD+off,int(cfg.get(key,False)))
  self.run(0x80014eb0,0x80015464,S2=ACTOR)
  return dict(lean=self.r(ACTOR+0x19e8),animationLean=self.r(ACTOR+0x19ec),turning=bool(self.r(ACTOR+0x1720)),sharp=bool(self.r(ACTOR+0x171c)))
def main():
 cases=[];i=0;initial=[-400000,-2049,-2048,-1,0,1,2047,2048,400000]
 for setting in [0,1,2,3]:
  for timeScale in [128,256,512]:
   for axis in [-128,-127,-27,-26,-25,-20,-19,-1,0,1,19,20,25,26,27,64,127]:
    for left,right in [(False,False),(True,False),(False,True),(True,True)]:
     for brake in [False,True]:
      cfg=dict(setting=setting,timeScale=timeScale,axis=axis,vertical=[-128,30,31,127][i%4],left=left,right=right,brake=brake,state=7 if i%2 else 0);lean=initial[i%len(initial)];p=GroundProbe();p.w(ACTOR+0x19e8,lean);cases.append(dict(input=cfg,before=lean,after=p.tick(cfg)));i+=1
 traces=[]
 for setting in [0,1,3]:
  for pattern in ['analogue','digital','deadzone','sharp']:
   p=GroundProbe();rows=[]
   for frame in range(90):
    section=frame//18;axis=([127,0,-128,0,64][section] if pattern=='analogue' else [-27,-25,-20,19,26][section] if pattern=='deadzone' else 0)
    cfg=dict(setting=setting,timeScale=256,axis=axis,left=pattern in ['digital','sharp'] and section==0,right=pattern in ['digital','sharp'] and section in [2,4],brake=pattern=='sharp')
    rows.append(dict(input=cfg,after=p.tick(cfg)))
   traces.append(dict(setting=setting,pattern=pattern,rows=rows))
 initialSetting=D[0x800bbca0-LOAD+2048];assert initialSetting==0
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x80014eb0..0x80015464',initialSetting=initialSetting,cases=cases,traces=traces)
 (REPO/'tests/retail-ground-steering-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(json.dumps(dict(cases=len(cases),traceTicks=sum(len(t['rows']) for t in traces),initialSetting=initialSetting)))
if __name__=='__main__':main()
