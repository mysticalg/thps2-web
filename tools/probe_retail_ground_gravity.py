"""Run retail ground projected-gravity and side-velocity removal instructions.

The actual 80018c70..80018df4 owner, fixed vector helpers, integer square root
and rescaling execute. Contact normal/item and riding frame are controlled;
scene collision, integration, input, friction and whole-frame scheduling are
excluded. This captures acceleration, not a native scene trajectory.
"""
from probe_retail_wallride import *
import math
class GravityProbe(WallProbe):
 def capture(self,normal,velocity,right):
  self.terminals=[];stack=0x801f0000
  self.w(ACTOR+0x195c,0);self.w(ACTOR+0x1808,0);self.w(stack+0x98,1);self.w(stack+0x16c,ACTOR+0x58)
  self.u.mem_write((stack+0xa8)&0x1fffffff,struct.pack('<4h',*normal,0))
  for offset,values in [(0x4c,velocity),(0x58,[0,0,0]),(0x19a4,right)]:
   for i,v in enumerate(values):self.w(ACTOR+offset+4*i,v)
  self.run(0x80018c70,0x80018df4,S6=ACTOR,S7=ACTOR+0x4c)
  return dict(acceleration=[self.r(ACTOR+0x58+4*i) for i in range(3)],velocity=[self.r(ACTOR+0x4c+4*i) for i in range(3)],fallLine=[self.r(ACTOR+0x19bc+4*i) for i in range(3)])
if __name__=='__main__':
 p=GravityProbe();rows=[]
 for degrees in [0,30,60,70,80,85,89,90]:
  a=math.radians(degrees);normal=[0,round(-4096*math.cos(a)),round(4096*math.sin(a))]
  for velocity in [[0,0,0],[100000,0,0],[-100000,0,0],[0,0,100000],[70000,-12000,40000]]:
   for right in [[4096,0,0],[-4096,0,0]]:rows.append(dict(normal=normal,velocity=velocity,right=right,after=p.capture(normal,velocity,right)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x80018c70..0x80018df4',cases=rows)
 (REPO/'tests/retail-ground-gravity-evidence.json').write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8',newline='\n');print(dict(cases=len(rows)))
