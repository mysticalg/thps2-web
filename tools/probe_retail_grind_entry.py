"""Execute supplied retail swept-segment, rail admission and timer kernels.

Raw fixed-point inputs; original scalar/vector/normalization/SDK square-root
instructions execute. GTE OP/SQR/MVMVA/GPL and register transfers are modeled.
Admission begins after a controlled closest-segment result and stops before
ledge-side collision classification; graph endpoint queries are controlled.
No live level traversal, animation, scoring, scheduler or rendering executes.
"""
from probe_retail_air_frame import *
class GrindProbe(AirFrameProbe):
 def hook(self,u,a,size,unused):
  if a in [0x8005721c,0x80057168] and getattr(self,'graphQueries',False):
   u.reg_write(UC_MIPS_REG_V0,int(self.connected));u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA));return
  if a==0x800582b8:self.angle=s32(u.reg_read(UC_MIPS_REG_V0))
  if a==0x80058308:self.catchDistance=s32(u.reg_read(UC_MIPS_REG_A1));self.rank=s32(u.reg_read(UC_MIPS_REG_S5))
  word=struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
  if word>>26==18 and (word>>21&31)>=16 and word&63==12:
   d=[s16(self.control[i]) for i in [0,2,4]];v=[s16(x) for x in self.gte[9:12]];values=[d[1]*v[2]-d[2]*v[1],d[2]*v[0]-d[0]*v[2],d[0]*v[1]-d[1]*v[0]]
   for i,value in enumerate(values):
    value>>=12 if word&(1<<19) else 0;self.gte[25+i]=s32(value);self.gte[9+i]=max(0 if word&1024 else -32768,min(32767,value))
   u.reg_write(UC_MIPS_REG_PC,a+4)
  elif word>>26==18 and (word>>21&31)>=16 and word&63 in (61,62):
   shift=12 if word&(1<<19) else 0
   for i in range(3):
    value=(s32(self.gte[25+i])<<shift if word&63==62 else 0)+s16(self.gte[8])*s16(self.gte[9+i]);value>>=shift;self.gte[25+i]=s32(value);self.gte[9+i]=max(0 if word&1024 else -32768,min(32767,value))
   u.reg_write(UC_MIPS_REG_PC,a+4)
  else:super().hook(u,a,size,unused)
 def vec(self,p,v):
  for i,x in enumerate(v):self.w(p+4*i,x)
 def closest(self,a,b,c,d):
  ptr=0x80160000;sp=0x801f0000;self.terminals=[]
  for i,v in enumerate([a,b,c,d]):self.vec(ptr+i*32,v)
  for i,p in enumerate([ptr+128,ptr+192,ptr+160,ptr+196]):self.w(sp+16+4*i,p)
  result=s32(self.run(0x8008ea18,A0=ptr,A1=ptr+32,A2=ptr+64,A3=ptr+96))
  return dict(distance=result,p=[self.r(ptr+128+4*i) for i in range(3)],q=[self.r(ptr+160+4*i) for i in range(3)],s=self.r(ptr+192),t=self.r(ptr+196))
 def admission(self,c):
  sp=0x801f0000;rail=0x80150000;self.angle=None;self.catchDistance=None;self.rank=None;self.graphQueries=True;self.connected=c.get('connected',False);self.terminals=[0x80058510,0x80058804]
  for off,v in [(0x1748,c.get('best',100000000)),(0x1738,0),(0x1734,0),(0x1764,c.get('dontStick',0)),(0x195c,c.get('state',1)),(0x14a4,0)]:self.w(ACTOR+off,v)
  self.vec(ACTOR+4,c.get('position',[0,-4096,0]));self.vec(ACTOR+0x4c,c['velocity']);self.vec(ACTOR+0x1998,c.get('front',[0,0,-4096]));self.vec(sp+0x40,c.get('a',[-819200,0,0]));self.vec(sp+0x50,c.get('b',[819200,0,0]));self.vec(sp+0x70,c.get('point',[0,0,0]));self.w(sp+0x1ec,sp+0x80);self.w(sp+0x1e4,14);self.u.mem_write((rail+6)&0x1fffffff,struct.pack('<h',123))
  self.run(0x80058264,V0=c['distance'],S1=sp+0x50,S2=sp+0x40,S6=ACTOR,S7=rail,FP=13)
  return dict(accepted=self.result==0x80058510,angle=self.angle,catchDistance=self.catchDistance,rank=self.rank,best=self.r(ACTOR+0x1748),stick=self.r(ACTOR+0x1738),dontStick=self.r(ACTOR+0x1764),direction=self.r(ACTOR+0x14a4))
 def departure(self,c):
  self.graphQueries=False;self.terminals=[0x8001c284,0x8001c1ec,0x8001588c]
  for off,key,default in [(0x1734,'onRail',1),(0x1738,'pending',1),(0x1764,'dontStick',0),(0x1768,'sameRail',0)]:self.w(ACTOR+off,c.get(key,default))
  if c.get('jump',False):self.run(0x8001c1bc,S4=ACTOR,V0=123)
  else:self.run(0x80015870,S0=ACTOR)
  return dict(dontStick=self.r(ACTOR+0x1764),sameRail=self.r(ACTOR+0x1768),onRail=self.r(ACTOR+0x1734),pending=self.r(ACTOR+0x1738))
 def initial(self,c):
  pad=0x80160000;self.graphQueries=False;self.terminals=[0x80057ecc,0x80058844];self.w(ACTOR+0x1570,pad);self.w(pad,int(c.get('held',True)))
  for off,key in [(0x1734,'onRail'),(0x1808,'bail'),(0x16d8,'inhibit')]:self.w(ACTOR+off,int(c.get(key,False)))
  self.run(0x80057e4c,A0=ACTOR);return dict(allowed=self.result==0x80057ecc,inhibit=self.r(ACTOR+0x16d8))
 def timer(self,c):
  pad=0x80160000;self.graphQueries=False;self.terminals=[0x80012bb8,0x80012d58];self.w(ACTOR+0x1570,pad);self.w(pad,int(c.get('held',True)))
  for off,key,default in [(0x1734,'onRail',0),(0x1808,'bail',0),(0x16d8,'inhibit',0),(0x1764,'dontStick',0),(0x1768,'sameRail',0),(0x1738,'pending',1),(0x195c,'state',1),(0x50,'velocityY',0)]:self.w(ACTOR+off,c.get(key,default))
  self.run(0x80012ad0,S0=ACTOR);return dict(allowed=self.result==0x80012bb8,dontStick=self.r(ACTOR+0x1764),sameRail=self.r(ACTOR+0x1768),onRail=self.r(ACTOR+0x1734),pending=self.r(ACTOR+0x1738))

def main():
 import random,math,itertools,argparse
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output',type=pathlib.Path,default=REPO/'tests/retail-grind-entry-evidence.json');args=parser.parse_args()
 p=GrindProbe();closest=[];rng=random.Random(320)
 seeds=[([[-200,0,0],[200,0,0],[0,0,-200],[0,0,200]]),([[-200,20,0],[200,20,0],[0,0,-200],[0,0,200]]),([[-200,0,20],[200,0,20],[-200,0,0],[200,0,0]])]
 vectors=[[[v*4096 for v in row] for row in points] for points in seeds]
 for _ in range(384):
  origin=[rng.randrange(-10000,10000)*4096+rng.randrange(4096) for _ in range(3)];vectors.append([[v+rng.randrange(-400,401)*4096 for v in origin] for _ in range(4)])
 for points in vectors:closest.append(dict(input=points,after=p.closest(*points)))
 assert [r['after']['distance'] for r in closest[:3]]==[0,20,20]
 admissions=[]
 for angle,distance,state,height in itertools.product([0,15,30,45,60,75,90,120,180],[0,1,49,50,51,57,58,59,66,67,68,80,90,99,100,101],range(3),[-1,0,1]):
  a=math.radians(angle);c=dict(velocity=[round(100000*math.cos(a)),0,round(100000*math.sin(a))],distance=distance,state=state,position=[0,height,0]);admissions.append(dict(input=c,after=p.admission(c)))
 for velocity in [[0,0,0],[1,0,0],[-1,0,0],[0,-10000,0],[100000,0,0],[-100000,0,0]]:
  for front in [[4096,0,0],[-4096,0,0],[0,0,4096]]:
   for point in [[0,0,0],[-819200,0,0],[819200,0,0]]:
    for connected in [False,True]:
     c=dict(velocity=velocity,front=front,distance=1,point=point,connected=connected);admissions.append(dict(input=c,after=p.admission(c)))
 for dont in [0,1,2,5]:
  for velocity in [[100000,0,0],[50000,0,86500],[0,0,100000]]:
   c=dict(velocity=velocity,distance=10,dontStick=dont);admissions.append(dict(input=c,after=p.admission(c)))
 initial=[]
 for held,onRail,bail,inhibit in itertools.product([False,True],repeat=4):
  c=dict(held=held,onRail=onRail,bail=bail,inhibit=inhibit);initial.append(dict(input=c,after=p.initial(c)))
 timers=[]
 for dont,same,state,vy in itertools.product([-1,0,1,2,5],[0,1,15],range(3),[-1,0,1]):
  c=dict(dontStick=dont,sameRail=same,state=state,velocityY=vy);timers.append(dict(input=c,after=p.timer(c)))
 for key in ['held','bail','inhibit','pending','onRail']:
  for value in [0,1]:
   c={key:value};timers.append(dict(input=c,after=p.timer(c)))
 departures=[dict(input=c,after=p.departure(c)) for c in [dict(jump=j,onRail=r,dontStick=d,sameRail=s) for j in [False,True] for r in [0,1] for d,s in [(0,0),(9,3)]]]
 out=dict(departures=departures,method=__doc__,retailExeSha256=DIGEST,routines=['0x8008ea18','0x80058264..80058510','0x80057e4c..80057ecc','0x80012ad0..80012bb8','0x8001c1bc..8001c1ec','0x80015870..8001588c'],closest=closest,admission=admissions,initial=initial,timers=timers)
 args.output.write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print({k:len(out[k]) for k in ['closest','admission','initial','timers','departures']})
if __name__=='__main__':main()
