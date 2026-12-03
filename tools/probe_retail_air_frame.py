"""Execute retail free-air pitch inputs, guarded matrix/pivot kernel, and state2->1 FRU transfer.

Original instructions and SDK matrix helpers run. RotationProbe/WallProbe
model only the GTE commands they use; scene collision and full scheduler are
excluded. The retail inverted-up rejection is present although demo source
omits it. Position/velocity are controlled raw fixed-point inputs.
"""
from probe_retail_wallride import *
class AirFrameProbe(WallProbe):
 def hook(self,u,a,size,unused):
  word=struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
  if a==0x8001da8c:self.uprightDot=s32(u.reg_read(UC_MIPS_REG_V0))
  if word==0x4b78000c:
   d=[s16(self.control[i]) for i in [0,2,4]];v=[s16(x) for x in self.gte[9:12]]
   values=[d[1]*v[2]-d[2]*v[1],d[2]*v[0]-d[0]*v[2],d[0]*v[1]-d[1]*v[0]]
   for i,value in enumerate(values):
    value>>=12;self.gte[25+i]=s32(value);self.gte[9+i]=max(-32768,min(32767,value))
   u.reg_write(UC_MIPS_REG_PC,a+4)
  elif word>>26==18 and (word>>21&31)>=16 and word&63==0x12 and (word>>17&3)==0 and (word>>13&3)==3:
   select=word>>15&3
   if select==0:v=[s16(self.gte[0]),s16(self.gte[0]>>16),s16(self.gte[1])]
   elif select==3:v=[s16(x) for x in self.gte[9:12]]
   else:raise RuntimeError(('unsupported MVMVA vector',hex(word)))
   matrix=[s16(self.control[i//2]>>(16*(i%2))) for i in range(9)];shift=12 if word&(1<<19) else 0
   for row in range(3):
    value=sum(matrix[row*3+j]*v[j] for j in range(3))>>shift;self.gte[25+row]=s32(value);self.gte[9+row]=max(0 if word&1024 else -32768,min(32767,value))
   u.reg_write(UC_MIPS_REG_PC,a+4)
  else:super().hook(u,a,size,unused)
 def pitch_input(self,c):
  self.terminals=[0x80015570];pad=0x80160000;self.w(ACTOR+0x1570,pad);self.w(ACTOR+0x195c,c.get('state',1));self.w(0x800d6468,c.get('timeScale',256));self.w(ACTOR+0x1728,9876)
  for off,key in [(0x10,'flip'),(0x20,'grab'),(0xa0,'up'),(0xb0,'down')]:self.u.mem_write((pad+off)&0x1fffffff,bytes([bool(c.get(key,False))]))
  self.u.mem_write((ACTOR+0x1a46)&0x1fffffff,bytes([c.get('axis',0)&255]));self.run(0x80015464,0x80015528,S2=ACTOR);return self.r(ACTOR+0x1728)
 def pitch(self,matrix,angle,position):
  self.terminals=[0x80019da8];sp=0x801f0000;self.put_matrix(ACTOR+0x16fc,matrix);self.w(ACTOR+0x1728,angle)
  for i,v in enumerate(position):self.w(ACTOR+4+4*i,v)
  velocity=[12345,-23456,34567]
  for i,v in enumerate(velocity):self.w(ACTOR+0x4c+4*i,v)
  self.run(0x80019c28,0x80019da4,S4=ACTOR,S5=sp+0x108,S6=sp+0x128,S7=sp+0x138)
  return dict(matrix=self.matrix(ACTOR+0x16fc),position=[self.r(ACTOR+4+4*i) for i in range(3)],velocity=[self.r(ACTOR+0x4c+4*i) for i in range(3)])
 def upright(self,matrix,front=None,up=None):
  self.terminals=[];self.put_matrix(ACTOR+0x16fc,matrix);self.uprightDot=None
  for offset,values in [(0x1998,front or [matrix[i] for i in [2,5,8]]),(0x19b0,up or [matrix[i] for i in [1,4,7]])]:
   for row,value in enumerate(values):self.w(ACTOR+offset+row*4,value)
  for i,v in enumerate([0,-4096,0]):self.w(GP+12+i*4,v)
  self.run(0x8001da08,A0=ACTOR)
  return dict(matrix=self.matrix(ACTOR+0x16fc),front=[self.r(ACTOR+0x1998+4*i) for i in range(3)],up=[self.r(ACTOR+0x19b0+4*i) for i in range(3)],dot=self.uprightDot)
 def transition(self,matrix,old_state=2,new_state=1):
  self.terminals=[];self.w(ACTOR+0x195c,old_state);self.w(ACTOR+0x18e8,10);self.put_matrix(ACTOR+0x16fc,[0]*9)
  for offset,col in [(0x19a4,0),(0x19b0,1),(0x1998,2)]:
   for row in range(3):self.w(ACTOR+offset+row*4,matrix[row*3+col])
  self.run(0x80011504,A0=ACTOR,A1=new_state,A2=0)
  return dict(matrix=self.matrix(ACTOR+0x16fc),state=self.r(ACTOR+0x195c),airs=self.r(ACTOR+0x18e8),front=[self.r(ACTOR+0x1998+4*i) for i in range(3)],up=[self.r(ACTOR+0x19b0+4*i) for i in range(3)])
def main():
 p=AirFrameProbe();inputs=[];pitches=[];transitions=[];rotations=[];traces=[]
 for state in [0,1,2,4,5,8]:
  for axis in [-128,-41,-40,-39,0,40,41,42,127]:
   for up,down,flip,grab in [(False,False,False,False),(True,False,False,False),(False,True,False,False),(True,True,False,False),(True,False,True,False),(False,True,False,True)]:
    for timeScale in [64,127,128,129,255,256,257,384,512]:
     c=dict(state=state,axis=axis,up=up,down=down,flip=flip,grab=grab,timeScale=timeScale);inputs.append(dict(input=c,angle=p.pitch_input(c)))
 print('input cases',len(inputs),flush=True)
 for angle in range(4096):rotations.append(dict(angle=angle,matrix=p.rotation([angle,0,0])))
 print('SDK X rotations',len(rotations),flush=True)
 matrices=[]
 for angles in [[0,0,0],[400,500,600],[-500,1200,-50],[1000,256,0],[1024,0,0],[1020,700,100],[1028,700,100],[-1020,700,-100]]:
  m=p.rotation(angles);m=[-v if i<6 else v for i,v in enumerate(m)];matrices.append(m)
  for old_state in [0,2]:transitions.append(dict(input=dict(matrix=m,old_state=old_state,new_state=1),after=p.transition(m,old_state,1)))
  for angle in [-1024,-40,-20,-10,-1,0,1,10,20,40,1024]:
   for position in [[0,0,0],[123456,-234567,345678]]:
    c=dict(matrix=m,angle=angle,position=position);pitches.append(dict(input=c,after=p.pitch(**c)))
 for matrix in matrices[:4]:
  for angle in [-20,20]:
   current=matrix[:];position=[123456,-234567,345678];rows=[]
   for frame in range(80):
    after=p.pitch(current,angle,position);rows.append(after);current=after['matrix'];position=after['position']
   traces.append(dict(matrix=matrix,position=[123456,-234567,345678],angle=angle,rows=rows))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routines=['0x80015464..0x80015528','0x80019c28..0x80019da4','0x80011504','0x8009b508'],inputs=inputs,rotations=rotations,pitches=pitches,transitions=transitions,traces=traces)
 (REPO/'tests/retail-air-frame-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(inputs=len(inputs),rotations=len(rotations),pitches=len(pitches),transitions=len(transitions),traces=len(traces)),flush=True)
if __name__=='__main__':main()
