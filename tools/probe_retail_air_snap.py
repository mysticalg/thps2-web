"""Execute retail air-guide snap accumulation, native ArcCos, and ground reset gates.

Actual scalar owner800189b0..80018a38, table search and boundary branches run.
Capture stops before StateTransition or keep-ground continuation. Native scene
collision, velocity integration and full scheduling remain outside this probe.
"""
from probe_retail_wallride import *
class AirSnapProbe(WallProbe):
 def acos(self,dot):
  self.terminals=[];return self.run(0x8004efd4,A0=dot)
 def gate(self,total,dot=None,angle=None):
  self.w(ACTOR+0x1640,total);self.terminals=[0x80018a38,0x80018bd0]
  if angle is not None:self.run(0x800189bc,A0=angle,S6=ACTOR)
  else:self.run(0x800189b0,V0=dot,S6=ACTOR)
  return dict(total=self.r(ACTOR+0x1640),release=self.result==0x80018a38)
 def motion(self,total,velocity,normal):
  self.w(ACTOR+0x1640,total);self.terminals=[0x80018a38,0x80018bd0];stack=0x801f0000
  for i,v in enumerate(velocity):self.w(ACTOR+0x4c+4*i,v)
  self.u.mem_write((stack+0xa8)&0x1fffffff,struct.pack('<4h',*normal,0))
  self.run(0x80018960,S6=ACTOR,S1=stack+0x118)
  return dict(total=self.r(ACTOR+0x1640),release=self.result==0x80018a38,velocityNormal=[self.r(stack+0x128+4*i) for i in range(3)],normal=[self.r(stack+0x118+4*i) for i in range(3)])
 def reset(self,state,total):
  self.terminals=[];self.w(ACTOR+0x195c,state);self.w(ACTOR+0x1640,total);self.w(ACTOR+0x1530,17);self.run(0x80017bb0,0x80017bc8,S6=ACTOR)
  return dict(total=self.r(ACTOR+0x1640),flipAngle=self.r(ACTOR+0x1530))
if __name__=='__main__':
 p=AirSnapProbe();acos=[p.acos(d) for d in range(-4096,4097)];gates=[];angles=[];motions=[];resets=[]
 for total in [-4096,-1025,-1024,-1023,-3,-1,0,1,3,1024,4096]:
  for dot in [-4097,-4096,-4095,-3000,-64,-32,-16,-1,0,1,16,32,64,3000,4095,4096,4097]:gates.append(dict(total=total,dot=dot,after=p.gate(total,dot=dot)))
  for angle in [-1024,-1023,-4,-3,-2,-1,0,1,2,3,4,1024]:angles.append(dict(total=total,angle=angle,after=p.gate(total,angle=angle)))
 for state in range(9):
  for total in [-1025,1,4096]:resets.append(dict(state=state,total=total,after=p.reset(state,total)))
 for total in [-1024,-1,0,1,1024]:
  for velocity in [[100000,-30000,-70000],[0,0,100000],[100000,0,0],[1,-1,1],[0,0,0]]:
   for normal in [[4096,0,0],[0,0,4096],[2896,0,2896],[0,-1024,3966]]:motions.append(dict(total=total,velocity=velocity,normal=normal,after=p.motion(total,velocity,normal)))
 normal_asset=json.loads((REPO/'tools/marseille-guide-normals-302.json').read_text(encoding='utf-8'));unique=list(dict.fromkeys(tuple(row['normal']) for row in normal_asset['faces']))
 for normal in unique:
  for velocity in [[100000,-30000,-70000],[0,0,100000]]:motions.append(dict(total=-1000,velocity=velocity,normal=list(normal),after=p.motion(-1000,velocity,list(normal))))
 out=dict(method=__doc__,sourceNormalsSha256=normal_asset['sourceSha256'],sourceNormalReportSha256=hashlib.sha256((REPO/'tools/marseille-guide-normals-302.json').read_bytes()).hexdigest(),retailExeSha256=DIGEST,routines=['0x8004efd4..0x8004f048','0x80018960..0x80018a38','0x80017bb0..0x80017bc8'],arcCos=acos,gates=gates,angles=angles,motion=motions,resets=resets)
 (REPO/'tests/retail-air-snap-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(arcCos=len(acos),gates=len(gates),angles=len(angles),motion=len(motions),resets=len(resets),samples=[p.acos(d) for d in [-4097,-4096,-1,0,1,4096,4097]]))
