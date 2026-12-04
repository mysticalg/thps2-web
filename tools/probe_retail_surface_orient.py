"""Execute retail OrientToNormal8001e27c..8001e4a8.

The original 24/25 same-normal gates, quarter-difference shifts, SDK
normalization and FRU/matrix stores run. AirFrameProbe models the used GTE
outer products/register transfers. Matrices, collision normals and counters
are controlled inputs; native scene collision and the whole owner scheduler
are not emulated.
"""
from probe_retail_air_frame import *
class OrientProbe(AirFrameProbe):
 def seed(self,c):
  self.terminals=[];m=c['matrix'];self.put_matrix(ACTOR+0x16fc,m);self.w(ACTOR+0x19d4,c.get('sameNormal',0))
  self.u.mem_write((ACTOR+0x80)&0x1fffffff,struct.pack('<4h',*c['normal'],0))
  for base,values in [(0x19d8,c['oldNormal']),(0x1998,c.get('front',[m[2],m[5],m[8]])),(0x19a4,c.get('right',[m[0],m[3],m[6]])),(0x19b0,c.get('up',[m[1],m[4],m[7]]))]:
   for i,v in enumerate(values):self.w(ACTOR+base+4*i,v)
 def result_row(self):
  return dict(matrix=self.matrix(ACTOR+0x16fc),front=[self.r(ACTOR+0x1998+4*i) for i in range(3)],right=[self.r(ACTOR+0x19a4+4*i) for i in range(3)],up=[self.r(ACTOR+0x19b0+4*i) for i in range(3)],oldNormal=[self.r(ACTOR+0x19d8+4*i) for i in range(3)],sameNormal=self.r(ACTOR+0x19d4))
 def orient(self,c):
  self.seed(c);self.run(0x8001e27c,A0=ACTOR);return self.result_row()
 def contact(self,c):
  self.seed(c);self.u.mem_write((ACTOR+0x80)&0x1fffffff,struct.pack('<4h',*c['previousNormal'],0));self.u.mem_write(0x1f00a8,struct.pack('<4h',*c['normal'],0));self.run(0x8001b6c4,0x8001b724,S6=ACTOR)
  return dict(**self.result_row(),normal=list(struct.unpack('<3h',self.u.mem_read((ACTOR+0x80)&0x1fffffff,6))))
def main():
 p=OrientProbe();cases=[];traces=[];matrices=[]
 for angles in [[0,0,0],[0,256,0],[400,500,600],[-500,1200,-50],[1024,0,0],[0,1024,1024]]:
  m=p.rotation(angles);m=[-v if 3<=i<6 else v for i,v in enumerate(m)];matrices.append(m)
 normals=[[0,-4096,0],[4096,0,0],[-4096,0,0],[0,0,4096],[0,0,-4096],[2896,-2896,0],[0,-3547,2048],[2365,-2365,2365]]
 for m in matrices:
  for n in normals:
   for old in [[m[1],m[4],m[7]],[0,-4096,0],[4096,0,0],[123,-3456,987]]:
    for count in [-1,0,1,23,24,25,26]:
     c=dict(matrix=m,normal=n,oldNormal=old,sameNormal=count);cases.append(dict(input=c,after=p.orient(c)))
 for count in [24,25,26]:
  c=dict(matrix=matrices[0],normal=[4096,0,0],oldNormal=[0,-4096,0],sameNormal=count,front=[123,456,789],up=[-123,222,333],right=[1234,-1111,456]);cases.append(dict(input=c,after=p.orient(c)))
 for m in matrices[:4]:
  for n in normals:
   current=dict(matrix=m,normal=n,oldNormal=[m[1],m[4],m[7]],sameNormal=0);rows=[]
   for count in range(30):
    current['sameNormal']=count;after=p.orient(current);rows.append(after);current=dict(after,normal=n)
   traces.append(dict(matrix=m,normal=n,oldNormal=[m[1],m[4],m[7]],rows=rows))
 contacts=[]
 for m in matrices:
  for previous in [[0,-4096,0],[4096,0,0],[2896,-2896,0]]:
   for n in normals:
    for count in [0,23,24,25]:
     c=dict(matrix=m,normal=n,previousNormal=previous,oldNormal=[m[1],m[4],m[7]],sameNormal=count);contacts.append(dict(input=c,after=p.contact(c)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x8001e27c..0x8001e4a8',contactRoutine='0x8001b6c4..0x8001b724',cases=cases,traces=traces,contacts=contacts)
 (REPO/'tests/retail-surface-orient-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
 print(json.dumps(dict(cases=len(cases),traces=len(traces),traceSteps=sum(len(t['rows']) for t in traces),example=cases[0])))
if __name__=='__main__':main()
