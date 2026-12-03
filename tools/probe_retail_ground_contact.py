"""Execute native ground contact-history selection plus OrientToNormal.

80018454..800184b4 and80018be0..80018c40 use controlled incoming/old
contact normals, matrix and previous smoothed normal. Actual equality gates,
counter writes, normal stores and the entire orientation owner execute.
No collision-query, scene traversal, position integration or renderer runs.
"""
from probe_retail_ground_frame import *
class ContactProbe(GroundFrameProbe):
 def contact(self,oldNormal,routine=0,**c):
  self.seed(**c)
  self.u.mem_write((ACTOR+0x80)&0x1fffffff,struct.pack('<3h',*oldNormal))
  self.u.mem_write((0x801f0000+0xa8)&0x1fffffff,struct.pack('<4h',*c['normal'],0))
  self.run([0x80018454,0x80018be0][routine],[0x800184b4,0x80018c40][routine],S6=ACTOR)
  return dict(**self.state(),normal=list(struct.unpack('<3h',self.u.mem_read((ACTOR+0x80)&0x1fffffff,6))))
 def normalize(self,vector):
  ptr=0x80160000
  for i,v in enumerate(vector):self.w(ptr+4*i,v)
  self.run(0x8008f1c4,A0=ptr);return [self.r(ptr+4*i) for i in range(3)]
def main():
 p=ContactProbe();cases=[];normalizations=[];traces=[]
 matrix=[4096,0,0,0,-4096,0,0,0,4096]
 for routine in [0,1]:
  for counter in [0,1,22,23,24,25,100]:
   for normal in [[0,-4096,0],[1,-4096,0],[0,-4095,0],[0,-4096,1],[0,-3547,2048],[0,0,4096]]:
    c=dict(matrix=matrix,oldNormal=[0,-4096,0],normal=normal,previous=[0,-4096,0],counter=counter,routine=routine);cases.append(dict(input=c,after=p.contact(**c)))
 for routine in [0,1]:
  current=matrix;previous=[0,-4096,0];old=[0,-4096,0];counter=0;cached=None;rows=[]
  for tick in range(160):
   phase=tick//40;angle=[0,60,80,0][phase];a=math.radians(angle);normal=[0,round(-4096*math.cos(a)),round(4096*math.sin(a))]
   c=dict(matrix=current,normal=normal,oldNormal=old,previous=previous,counter=counter,routine=routine,cached=cached);after=p.contact(**c);rows.append(dict(input=c,after=after));current=after['matrix'];previous=after['previous'];old=after['normal'];counter=after['counter'];cached={k:after[k] for k in ['front','right','up']}
  traces.append(rows)
 for vector in [[0,0,0],[1,0,0],[-1,1,-1],[4096,0,0],[0,-4096,0],[26754,26754,-26754],[26755,-26755,1],[100000,-200000,300000],[2147483647,-2147483648,0]]:
  normalizations.append(dict(input=vector,after=p.normalize(vector)))
 for i in range(512):
  vector=[((i*7919+j*3571)%65537)-32768 for j in range(3)];normalizations.append(dict(input=vector,after=p.normalize(vector)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,cases=cases,traces=traces,normalizations=normalizations)
 (REPO/'tests/retail-ground-contact-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(cases=len(cases),frames=sum(map(len,traces)),normalizations=len(normalizations)))
if __name__=='__main__':main()
