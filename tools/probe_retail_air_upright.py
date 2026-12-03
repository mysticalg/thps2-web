"""Execute retail UprightSideways8001da08 with controlled matrix/FRU and source-initialized WorldUp. Original SDK matrix helpers, dot and FRU extraction execute; GTE OP/register operations are modeled. Not a whole air-frame or scene emulation."""
from probe_retail_air_frame import *
def main():
 p=AirFrameProbe();cases=[];traces=[]
 def matrix(angles):return [-v if i<6 else v for i,v in enumerate(p.rotation(angles))]
 for pitch in [-1024,-600,0,600,1024]:
  for yaw in [-900,0,1100]:
   for roll in [-1024,-800,-512,-100,-11,-1,0,1,11,100,512,800,1024]:
    c=dict(matrix=matrix([pitch,yaw,roll]));cases.append(dict(input=c,after=p.upright(**c)))
 for dot in [-43,-42,-41,-40,0,40,41,42,43]:
  c=dict(matrix=matrix([0,0,0]),front=[0,0,4096],up=[dot,-4096,0]);cases.append(dict(input=c,after=p.upright(**c)))
 for angles in [[0,0,200],[400,500,600],[-500,1200,-50],[1000,256,0]]:
  old=matrix(angles);current=p.pitch(old,20,[0,0,0])['matrix'];c=dict(matrix=current,front=[old[i] for i in [2,5,8]],up=[old[i] for i in [1,4,7]]);cases.append(dict(input=c,after=p.upright(**c)))
 for row in cases[:]:
  c={**row['input']};c['matrix']=[-v if i%3==0 else v for i,v in enumerate(c['matrix'])];cases.append(dict(input=c,after=p.upright(**c)))
 for angles in [[0,0,200],[0,0,-200],[0,0,1000],[0,0,-1000],[400,500,600],[-500,1200,-50],[1024,0,0],[-1024,0,0]]:
  initial=matrix(angles);current=initial[:];rows=[]
  for frame in range(120):
   after=p.upright(current);rows.append(after);current=after['matrix']
  traces.append(dict(matrix=initial,rows=rows))
 for trace in traces[:]:
  initial=[-v if i%3==0 else v for i,v in enumerate(trace['matrix'])];current=initial[:];rows=[]
  for frame in range(120):
   after=p.upright(current);rows.append(after);current=after['matrix']
  traces.append(dict(matrix=initial,rows=rows))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routine='0x8001da08',worldUp=[0,-4096,0],worldUpScope='Controlled seed matches Physics.cpp initialization; this is not a captured live frame.',cases=cases,traces=traces)
 (REPO/'tests/retail-air-upright-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(cases=len(cases),traces=len(traces),frames=sum(len(t['rows']) for t in traces)))
if __name__=='__main__':main()
