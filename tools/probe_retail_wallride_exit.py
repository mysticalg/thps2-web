"""Execute retail ChangePhysicsState80011504 wallride exits.
Controlled FRU, animation, flags and states; no scene or whole scheduler.
The supplied demo awards Wallride here; this retail routine does not.
"""
from probe_retail_air_frame import *
class ExitProbe(AirFrameProbe):
 def capture(self,c):
  self.w(ACTOR+0xd8,c['flags']);self.u.mem_write((ACTOR+0xf6)&0x1fffffff,struct.pack('<H',c['animation']))
  result=self.transition(c['matrix'],c['oldState'],c['newState'])
  return dict(**result,right=[self.r(ACTOR+0x19a4+4*i) for i in range(3)],previousState=self.r(ACTOR+0x1964))
def main():
 p=ExitProbe();rows=[]
 for angles in [[0,0,0],[400,500,600],[-500,1200,-50],[1024,0,0],[0,1024,1024],[1020,700,100]]:
  m=p.rotation(angles);m=[-v if 3<=i<6 else v for i,v in enumerate(m)]
  for animation in [0,14,34,35,36,130]:
   for flags in [0,1,2,3,6,128]:
    for old,new in [(5,1),(5,0),(5,2),(1,1)]:
     c=dict(matrix=m,animation=animation,flags=flags,oldState=old,newState=new);rows.append(dict(input=c,after=p.capture(c)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x80011504..0x8001174c',cases=rows)
 (REPO/'tests/retail-wallride-exit-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
 print(json.dumps(dict(cases=len(rows),example=rows[0])))
if __name__=='__main__':main()
