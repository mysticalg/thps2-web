"""Execute retail wallride entry gates and position-integration kernels.

Actual MIPS normalization, dot, SDK square root, vector math and scalar
branches run. GTE register transfers/LZ, SQR and MVMVA are modeled explicitly.
Stops before trick/bail dispatch and collision queries. Not a full native
wallride, scene, animation, scheduler or GPU emulation.
"""
from probe_retail_rotation import *

class WallProbe(RotationProbe):
 def hook(self,u,a,size,unused):
  if a in getattr(self,'terminals',[]):
   self.result=a;self.finished=True;u.emu_stop();return
  word=struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0];op=word>>26;rs=word>>21&31;rt=word>>16&31
  if op==50:
   value=self.r(self.reg(rs)+s16(word&65535));self.gte[rt]=s16(value) if 9<=rt<=11 else value;u.reg_write(UC_MIPS_REG_PC,a+4)
  elif word==0x4aa00428:
   values=self.gte[9:12]
   for i,v in enumerate(values):self.gte[25+i]=s32(v*v);self.gte[9+i]=max(-32768,min(32767,v*v))
   u.reg_write(UC_MIPS_REG_PC,a+4)
  else:super().hook(u,a,size,unused)
 def entry(self,c):
  self.terminals=[0x8001a25c,0x8001a5ac,0x8001a57c]
  for off,key in [(0xec,'skateable'),(0xe8,'air'),(0xf4,'visible'),(0xf0,'wallride')]:self.w(GP+off,int(c.get(key,False if key!='wallride' else True)))
  self.w(ACTOR+0x1808,int(c.get('bailing',False)));self.w(ACTOR+0x1570,0x80160000);self.w(0x80160000,int(c.get('held',True)));self.w(0x80160008,c.get('released',0));self.w(0x800d6464,1000);self.w(ACTOR+0x17f4,1000-c.get('sinceRide',100));self.w(ACTOR+0x19b4,c.get('upY',-4096))
  for i,v in enumerate(c.get('normal',[4096,0,0])):self.u.mem_write((0x801f0000+0xc8+2*i)&0x1fffffff,struct.pack('<h',v))
  for i,v in enumerate(c.get('velocity',[40000,-60000,100000])):self.w(ACTOR+0x4c+4*i,v)
  self.run(0x8001a134,S4=ACTOR)
  return dict(allowed=self.result==0x8001a25c,exit=hex(self.result))
 def motion(self,c):
  self.terminals=[];self.w(0x800d6468,c['timeScale']);self.w(0x800d646c,c['timeSquared'])
  for base,key in [(4,'position'),(0x4c,'velocity'),(0x58,'acceleration')]:
   for i,v in enumerate(c[key]):self.w(ACTOR+base+4*i,v)
  self.run(0x8001af84,0x8001b030,S6=ACTOR)
  return [self.r(ACTOR+4+4*i) for i in range(3)]
 def trajectory(self,velocity):
  initial=[100*4096,-200*4096,300*4096];position=initial[:];rows=[]
  for frame in range(45):
   position=self.motion(dict(position=position,velocity=velocity,acceleration=[0,0,0],timeScale=256,timeSquared=256))
   for i,v in enumerate([0,9000,0]):self.w(ACTOR+0x58+4*i,v)
   self.run(0x800207ec,0x80020834,S3=ACTOR)
   velocity=[self.r(ACTOR+0x4c+4*i) for i in range(3)];rows.append(dict(position=position,velocity=velocity))
  return dict(initial=initial,frames=rows)

def main():
 p=WallProbe();cases=[]
 groups=[
  [dict(held=held,released=released) for held in [False,True] for released in [0,1,18,19,20,21,39,40]],
  [dict(sinceRide=n) for n in [-1,0,1,20,39,40,41,42,60,80,100]],
  [dict(upY=n) for n in [-4096,-1502,-1501,-1500,-1499,0,4096]],
  [dict(normal=[x,y,z]) for x,z in [(4096,0),(-4096,0),(0,4096),(2896,2896)] for y in [-4096,-3278,-3277,0,3277,3278,4096]],
  [dict(velocity=[x,y,z]) for x,z in [(0,100000),(100000,0),(86500,50000),(86600,50000),(86700,50000),(-86500,50000)] for y in [-100000,0,100000]],
  [dict(skateable=s,air=a,visible=v,wallride=w,bailing=b) for s in [False,True] for a in [False,True] for v in [False,True] for w in [False,True] for b in [False,True]],
 ]
 for group in groups:
  for c in group:cases.append(dict(input=c,after=p.entry(c)))
 motions=[]
 for scale in [64,128,192,256,384,512]:
  for pos in [[0,0,0],[120*4096,-80*4096,-350*4096]]:
   for vel in [[40000,-60000,100000],[-1,1,-1],[0,0,0]]:
    for acc in [[0,9000,0],[2001,-3001,4001],[0,0,0]]:
     c=dict(position=pos,velocity=vel,acceleration=acc,timeScale=scale,timeSquared=scale*scale//256);motions.append(dict(input=c,after=p.motion(c)))
 trajectories=[]
 for velocity in [[0,-100000,80000],[0,0,100000],[0,45000,-65000]]:
  trajectories.append(dict(velocity=velocity,**p.trajectory(velocity)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routines=['0x8001a134..0x8001a25c','0x8001af84..0x8001b030','0x800207ec..0x80020834'],entry=cases,motion=motions,trajectories=trajectories,trajectoryScope='Clear acceleration at entry, position kernel, controlled vertical-wall gravity9000, actual velocity-update kernel. Fall-line rotation, collision and final speed limit excluded.')
 (REPO/'tests/retail-wallride-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(entry=len(cases),motion=len(motions)))
if __name__=='__main__':main()
