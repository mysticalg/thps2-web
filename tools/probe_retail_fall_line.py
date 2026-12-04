"""Execute retail AlignToFallLine8001d69c and wallride's gated call8001b0cc.

Runs original GetStat, dot, SDK square root, normalization, projection and
turn-direction hysteresis instructions. AirFrameProbe models the used GTE
OP/MVMVA operations; normals/Front/fall line and XFrames are controlled inputs.
No native scene collision, animation, renderer or whole scheduler runs.
"""
from probe_retail_air_frame import *
class FallProbe(AirFrameProbe):
 def hook(self,u,a,size,unused):
  if a==0x8001d868:self.computed_angle=s32(self.reg(21))
  if a==0x8001d990:self.align_dot=s32(self.reg(2))
  super().hook(u,a,size,unused)
 def seed(self,c):
  self.terminals=[];self.computed_angle=None;self.align_dot=None
  self.w(ACTOR+0x1808,int(c.get('bailing',False)))
  self.w(ACTOR+0x16c8,c.get('lastDirection',0));self.w(ACTOR+0x16cc,c.get('lastFrame',100));self.w(0x800d6464,c.get('frame',100))
  self.w(ACTOR+0x19c8,9876)
  for base,key,default in [(0x4c,'velocity',[0,0,100000]),(0x19bc,'fallLine',[0,9000,0]),(0x1998,'front',[0,0,-4096])]:
   for i,v in enumerate(c.get(key,default)):self.w(ACTOR+base+4*i,v)
  self.u.mem_write((ACTOR+0x19cc)&0x1fffffff,struct.pack('<4h',*c.get('normal',[4096,0,0]),0))
 def result_row(self):
  return dict(adjustment=self.r(ACTOR+0x19c8),lastDirection=self.r(ACTOR+0x16c8),lastFrame=self.r(ACTOR+0x16cc))
 def align(self,c):
  self.seed(c);self.run(0x8001d69c,A0=ACTOR,A1=c.get('amount',4));return self.result_row()
 def owner(self,c):
  self.seed(c);self.w(ACTOR+0x152c,c.get('flip',0));self.w(ACTOR+0x1724,c.get('tapTurn',0));self.w(0x800d6468,c.get('timeScale',256));self.w(0x801f0154,int(c.get('invisible',False)))
  self.run(0x8001b0cc,0x8001d180,S6=ACTOR)
  return dict(**self.result_row(),angle=s32(self.reg(5)),rotateVelocity=s32(self.reg(6)),slip=s32(self.reg(7)))
 def gravity(self,normal):
  self.terminals=[];ptr=0x80160000
  self.u.mem_write(ptr&0x1fffffff,struct.pack('<3i',0,9000,0));self.run(0x80011b10,A0=ptr,A1=(normal[0]&65535)|((normal[1]&65535)<<16),A2=normal[2]&65535)
  return [self.r(ptr+i*4) for i in range(3)]
def main():
 p=FallProbe();cases=[];owners=[]
 # Actual stat lookup, including natural/switch stance and Special.
 for key in ['hawk','muska','steamer']:
  for special in [False,True]:
   for switched in [False,True]:
    p=FallProbe()
    base=Probe(key,special,switched)
    # Preserve the complete native actor/career setup, while retaining GTE hooks.
    p.u.mem_write(0,bytes(base.u.mem_read(0,0x200000)))
    stat=base.stats()[3]
    for vel in [[0,0,0],[0,0,100000],[300000,-100000,200000],[1000000,0,0]]:
     for fall,n in [([0,9000,0],[4096,0,0]),([0,0,0],[0,-4096,0]),([0,6750,-3897],[0,-2048,-3547]),([4500,4500,0],[2896,-2896,0])]:
      for front in [[0,0,-4096],[0,0,4096],[0,-4096,0],[2896,0,-2896]]:
       c=dict(velocity=vel,fallLine=fall,normal=n,front=front,amount=4)
       cases.append(dict(context=dict(character=key,special=special,switched=switched,speedStat=stat),input=c,after=p.align(c)))
 p=FallProbe()
 for dot_front in [-4096,-43,-42,-41,-40,0,40,41,42,43,4096]:
  for direction in [0,1,2]:
   for gap in [0,10,11]:
    for bail in [False,True]:
     c=dict(front=[0,0,dot_front],lastDirection=direction,lastFrame=100,frame=100+gap,bailing=bail)
     cases.append(dict(context=dict(speedStat=p.stats()[3]),input=c,after=p.align(c)))
 for amount in [0,1,4,40]:
  for fall in [[0,1,0],[0,259,0],[0,260,0],[0,8999,0],[0,9000,0],[0,13000,0]]:
   c=dict(fallLine=fall,amount=amount);cases.append(dict(context=dict(speedStat=p.stats()[3]),input=c,after=p.align(c)))
 for flip in [0,1]:
  for tap in [0,1]:
   for invisible in [False,True]:
    for scale in [64,128,255,256,257,384,512]:
     c=dict(flip=flip,tapTurn=tap,invisible=invisible,timeScale=scale);owners.append(dict(input=c,after=p.owner(c)))
 gravity=[dict(normal=n,after=p.gravity(n)) for n in [[4096,0,0],[-4096,0,0],[0,0,4096],[0,-4096,0],[0,4096,0],[2896,-2896,0],[-2896,2896,0],[2365,-2365,2365],[0,-3547,2048],[0,-3548,2048]]]
 out=dict(method=__doc__,retailExeSha256=DIGEST,routines=['0x8001d69c..0x8001da04','0x8001b0cc..0x8001d180','0x80011b10'],cases=cases,owner=owners,gravity=gravity)
 (REPO/'tests/retail-fall-line-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
 print(json.dumps(dict(cases=len(cases),owner=len(owners),sample=cases[0],ownerSample=owners[3])))
if __name__=='__main__':main()
