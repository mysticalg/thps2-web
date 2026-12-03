"""Execute retail wallride vector transport, support-ray and surface branches.

The original projection, magnitude/SDK root, vector multiply/divide and
branch instructions run. Used GTE register semantics come from WallProbe.
Support rays stop at line initialization; collision hits/flags/distances
are explicit inputs to branch kernels, not emulated scene collision.
"""
from probe_retail_wallride import *

class SurfaceProbe(WallProbe):
 def solid_face(self,surface):
  self.terminals=[];self.u.mem_write(0x160000,struct.pack('<6i',0,0,0,4096,0,0));self.u.mem_write(0x160088,bytes([255]));self.run(0x8008afac,A0=0x80160000);assert self.u.mem_read(0x160088,1)[0]==0
  self.terminals=[0x8008b6a8,0x8008d550];self.w(0x801f0364,0x80160000);self.run(0x8008b674,V1=surface<<16)
  return self.result==0x8008b6a8
 def rotate(self,velocity,normal,alias=False):
  self.terminals=[];a=0x80160000;n=a+32;o=a if alias else a+48
  self.u.mem_write(a&0x1fffffff,struct.pack('<3i',*velocity));self.u.mem_write(n&0x1fffffff,struct.pack('<4h',*normal,0));self.run(0x80011bac,A0=a,A1=n,A2=o)
  return [self.r(o+4*i) for i in range(3)]
 def support_ray(self,position,up):
  self.terminals=[]
  for base,values in [(4,position),(0x19b0,up)]:
   for i,v in enumerate(values):self.w(ACTOR+base+4*i,v)
  self.run(0x8001b564,0x8008afac,S6=ACTOR)
  return dict(start=[self.r(0x801f0030+4*i) for i in range(3)],end=[self.r(0x801f003c+4*i) for i in range(3)])
 def front_ray(self,first,last):
  self.terminals=[0x8008afac,0x8001b55c];self.w(ACTOR+0x1808,0)
  for base,values in [(0xbc,first),(4,last)]:
   for i,v in enumerate(values):self.w(ACTOR+base+4*i,v)
  self.run(0x8001b128,S6=ACTOR,S1=ACTOR+4,S2=ACTOR+0xbc)
  return None if self.result==0x8001b55c else dict(start=[self.r(0x801f0030+4*i) for i in range(3)],end=[self.r(0x801f003c+4*i) for i in range(3)])
 def support_gate(self,hit,permission,distance):
  self.terminals=[0x8001b648,0x8001b9d8,0x8001b918];self.w(0x801f0098,int(hit));self.w(GP+0xf0,int(permission));self.w(0x801f0070,distance);self.run(0x8001b614,S6=ACTOR)
  return {0x8001b648:'seat',0x8001b9d8:'exit',0x8001b918:'keep-unseated'}[self.result]
 def surface_gate(self,skateable,normal_y):
  self.terminals=[0x8001b734,0x8001b888,0x8001b918];self.w(GP+0xec,int(skateable));self.u.mem_write(0x1f00aa,struct.pack('<h',normal_y));self.run(0x8001b724,S6=ACTOR)
  return {0x8001b734:'ground',0x8001b888:'bounce',0x8001b918:'wallride'}[self.result]

def main():
 p=SurfaceProbe();transport=[];rays=[];support=[];surface=[];front=[]
 normals=[[4096,0,0],[-4096,0,0],[0,4096,0],[0,-4096,0],[0,0,4096],[2896,0,2896],[2896,2896,0],[0,-3547,2048],[2365,2365,2365]]
 velocities=[[0,0,0],[1,-1,1],[64,0,0],[4096,0,0],[0,-100000,80000],[40000,-60000,100000],[-100001,30001,-70001],[370000,-150000,-240000]]
 for n in normals:
  for v in velocities:
   for alias in [False,True]:transport.append(dict(velocity=v,normal=n,alias=alias,after=p.rotate(v,n,alias)))
 for pos in [[0,0,0],[120*4096,-80*4096,-350*4096]]:
  for up in normals:rays.append(dict(position=pos,up=up,after=p.support_ray(pos,up)))
 for hit in [False,True]:
  for permission in [False,True]:
   for distance in [0,70,100,115,116,117,127,128]:support.append(dict(hit=hit,permission=permission,distance=distance,after=p.support_gate(hit,permission,distance)))
 for skateable in [False,True]:
  for normal_y in [-4096,-3278,0,3277,3278,3279,4096]:surface.append(dict(skateable=skateable,normalY=normal_y,after=p.surface_gate(skateable,normal_y)))
 for first in [[0,0,0],[120*4096,-80*4096,-350*4096]]:
  for delta in [[0,0,0],[1,0,0],[1000,-1000,1000],[40000,-60000,100000],[-100001,30001,-70001],[370000,-150000,-240000],[0,0,122879],[0,0,122880],[0,0,122881]]:
   last=[first[i]+delta[i] for i in range(3)];front.append(dict(first=first,last=last,after=p.front_ray(first,last)))
 solid=[dict(surface=n,allowed=p.solid_face(n)) for n in [0,1,2,3,16,17,18,19,64,65,66,67,272,273,274,275,65532,65533,65534,65535]]
 out=dict(method=__doc__,retailExeSha256=DIGEST,routines=['0x80011bac','0x8001b128..0x8008afac','0x8001b564..0x8008afac','0x8001b614..0x8001b648','0x8001b724..0x8001b918','0x8008b674..0x8008b6a8'],transport=transport,rays=rays,front=front,support=support,surface=surface,solid=solid)
 (REPO/'tests/retail-wallride-surface-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(transport=len(transport),rays=len(rays),front=len(front),support=len(support),surface=len(surface)))
if __name__=='__main__':main()
