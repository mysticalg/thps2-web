"""Execute the retail coping-release branches with controlled dot/velocity inputs.

80018abc..80018ae4 runs; stops at SkateOffGround or the keep-ground branch.
The two dot products, contact query and full ground owner are outside this
scalar boundary capture. No native scene trajectory is claimed.
"""
from probe_retail_wallride import *
class CopingProbe(WallProbe):
 def capture(self,front_dot,velocity_y,up_dot):
  self.terminals=[0x80016980,0x80018b90];self.w(ACTOR+0x50,velocity_y);self.run(0x80018abc,V0=front_dot,S0=up_dot,S6=ACTOR)
  return self.result==0x80016980
if __name__=='__main__':
 p=CopingProbe();rows=[]
 for front in [-4096,-2048,-1,0,1,4096]:
  for vy in [-100000,-1,0,1,100000]:
   for up in [-4096,0,1,2999,3000,4096]:rows.append(dict(input=dict(frontDot=front,velocityY=vy,upDot=up),release=p.capture(front,vy,up)))
 (REPO/'tests/retail-coping-air-evidence.json').write_text(json.dumps(dict(method=__doc__,retailExeSha256=DIGEST,routine='0x80018abc..0x80018ae4',cases=rows),indent=2)+'\n',encoding='utf-8',newline='\n');print(dict(cases=len(rows)))
