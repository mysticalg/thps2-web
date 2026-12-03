"""Execute retail M3d_BuildTransform8009408c with controlled precomputed
physics frames and positions. Actual matrix copy, Up-column sign correction
and integer translation writes execute. Item scale flag is disabled. This
does not emulate rendering, animation decode, or a live native scene.
"""
from probe_retail_ground_frame import *
class RenderFrameProbe(GroundFrameProbe):
 def render_frame(self,matrix,position):
  self.terminals=[];self.put_matrix(ACTOR+0x16fc,matrix);self.w(ACTOR+0xd8,1);self.w(ACTOR,0)
  for i,v in enumerate(position):self.w(ACTOR+4+4*i,v)
  self.run(0x8009408c,A0=ACTOR)
  return dict(matrix=self.matrix(ACTOR+0x114),translation=[self.r(ACTOR+0x128+4*i) for i in range(3)],physicsMatrix=self.matrix(ACTOR+0x16fc))
def main():
 p=RenderFrameProbe();ground=json.loads((REPO/'tests/retail-ground-frame-evidence.json').read_text(encoding='utf-8'));frames=[r['after']['matrix'] for r in ground['cases'] if r['input']['counter']<25];cases=[]
 for index,matrix in enumerate(frames):
  position=[[0,0,0],[123456,-234567,345678],[-1,4095,-4097]][index%3];cases.append(dict(input=dict(matrix=matrix,position=position),after=p.render_frame(matrix,position)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x8009408c',cases=cases)
 (REPO/'tests/retail-render-frame-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(cases=len(cases)))
if __name__=='__main__':main()
