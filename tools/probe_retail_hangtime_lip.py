"""Execute retail gravity construction and lip holding with actual GetStat.

Single local player, base character abilities, natural/switch and Special.
Gravity stops before cheat modifiers. Lip runs the full HoldTrick routine;
banking and bail-body execution are captured call boundaries. No collision,
guide movement, animation, full scheduler, renderer or SPU is emulated.
"""
from probe_retail_character_stats import *
class LipProbe(Probe):
 def hook(self,u,a,size,unused):
  if a in [0x800653f0,0x800119f8]:
   self.events.append(dict(type='hold' if a==0x800653f0 else 'bail',value=u.reg_read(UC_MIPS_REG_A1)))
   u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
  else:super().hook(u,a,size,unused)
 def hold(self,limit,ticks):
  self.events=[]
  for field,value in [(0x17fc,limit),(0x17f8,ticks),(0x1294,19),(0x50,1234)]:self.w(ACTOR+field,value)
  self.run(0x80010a64,A0=ACTOR,A1=123)
  return dict(limit=limit,ticks=ticks,afterTicks=self.r(ACTOR+0x17f8),velocityY=self.r(ACTOR+0x50),events=self.events)
cases=[]
for key in profiles:
 for special in [False,True]:
  for switched in [False,True]:
   p=LipProbe(key,special,switched);stats=p.stats();gravity=[];holds=[]
   for state in [0,1,2,4,5,8]:
    for multiplier in [0,50,100,150]:
     p.u.mem_write((ACTOR+0x1298)&0x1fffffff,struct.pack('<h',multiplier));p.w(ACTOR+0x195c,state)
     p.run(0x8001fba8,0x8001fc20,S3=ACTOR)
     gravity.append(dict(state=state,multiplier=multiplier,vector=[p.r(ACTOR+0x164c+i*4) for i in range(3)]))
   for limit in [0,15,20]:
    boundary=limit*(2000+113*stats[8])//10000
    for ticks in sorted({0,max(0,boundary-1),boundary,boundary+1}):holds.append(p.hold(limit,ticks))
   cases.append(dict(character=key,special=special,switched=switched,hangtime=stats[1],lipBalance=stats[8],gravity=gravity,holds=holds))
out=dict(method=__doc__,retailExeSha256=DIGEST,routines=['0x8001fba8..0x8001fc20','0x80010a64','0x800105ac','0x8002600c'],cases=cases)
(REPO/'tests/retail-hangtime-lip-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
print(json.dumps(dict(contexts=len(cases),gravityKernels=sum(len(c['gravity']) for c in cases),holds=sum(len(c['holds']) for c in cases))))
