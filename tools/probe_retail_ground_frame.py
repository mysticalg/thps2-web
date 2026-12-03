"""Execute full retail OrientToNormal8001e27c..8001e4a8.

Controlled matrix, contact normal, previous normal, same-normal counter and
stale cached FRU fields. Original normalization/SDK square root and scalar
instructions execute; inherited harness models GTE OP/register operations.
This is not a live scene trace or a whole native physics-frame emulation.
"""
from probe_retail_air_frame import *
import math

class GroundFrameProbe(AirFrameProbe):
 def seed(self,matrix,normal,previous,counter=0,cached=None):
  self.terminals=[];self.put_matrix(ACTOR+0x16fc,matrix)
  self.u.mem_write((ACTOR+0x80)&0x1fffffff,struct.pack('<3h',*normal))
  self.w(ACTOR+0x19d4,counter)
  for off,values in [(0x19d8,previous),(0x1998,(cached or {}).get('front',[123,456,789])),(0x19a4,(cached or {}).get('right',[987,654,321])),(0x19b0,(cached or {}).get('up',[-123,-456,-789]))]:
   for i,v in enumerate(values):self.w(ACTOR+off+4*i,v)
 def state(self):
  return dict(matrix=self.matrix(ACTOR+0x16fc),**{key:[self.r(ACTOR+off+4*i) for i in range(3)] for key,off in [('front',0x1998),('right',0x19a4),('up',0x19b0),('previous',0x19d8)]},counter=self.r(ACTOR+0x19d4))
 def capture(self,**c):
  self.seed(**c);self.run(0x8001e27c,A0=ACTOR);return self.state()

def main():
 p=GroundFrameProbe();cases=[];traces=[]
 for pitch in [0,300,-600]:
  for yaw in [0,256,1024,1700]:
   matrix=p.rotation([pitch,yaw,0]);matrix=[-v if i<6 else v for i,v in enumerate(matrix)]
   for slope in [0,30,60,80,89,90]:
    for azimuth in [0,1.3]:
     a=math.radians(slope);normal=[round(4096*math.sin(a)*math.sin(azimuth)),round(-4096*math.cos(a)),round(4096*math.sin(a)*math.cos(azimuth))]
     for counter in [0,23,24,25,100]:
      c=dict(matrix=matrix,normal=normal,previous=[0,-4096,0],counter=counter);cases.append(dict(input=c,after=p.capture(**c)))
 for sign in [-1,1]:
  matrix=[4096,0,0,0,-4096,0,0,0,4096];previous=[0,-4096,0];rows=[]
  for tick in range(96):
   a=math.radians(sign*(80 if tick<48 else 0));normal=[0,round(-4096*math.cos(a)),round(4096*math.sin(a))]
   c=dict(matrix=matrix,normal=normal,previous=previous,counter=min(tick%48,24));after=p.capture(**c);rows.append(dict(input=c,after=after));matrix=after['matrix'];previous=after['previous']
  traces.append(rows)
 c=dict(matrix=[4096,0,0,0,-4096,0,0,0,4096],normal=[0,-4096,0],previous=[0,-4096,0],counter=24)
 for cached in [dict(front=[4000,0,0],right=[0,0,4096],up=[0,0,0]),dict(front=[-4096,0,0],right=[1,2,3],up=[4,5,6])]:cases.append(dict(input={**c,'cached':cached},after=p.capture(**c,cached=cached)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x8001e27c..0x8001e4a8',cases=cases,traces=traces)
 (REPO/'tests/retail-ground-frame-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
 print(dict(cases=len(cases),traceFrames=sum(map(len,traces))))
if __name__=='__main__':main()
