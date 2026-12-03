"""Execute retail RotateHeadingAndVelocity8001d180 including matrix helpers.

Only the used GTE operations (rotation-matrix MVMVA, register transfers and
LZCS/LZCR) are modeled. Integer SDK rotation/transpose, FRU extraction, dot,
table square root and multiply/divide execute from the retail image. This is
a controlled routine capture, not a whole-machine/GTE/collision emulation.
"""
from probe_retail_character_stats import *
import math
def s16(v):return (v+32768)%65536-32768
def s32(v):return (v+2**31)%2**32-2**31
class RotationProbe(Probe):
 def __init__(self):
  super().__init__('hawk');self.gte=[0]*32;self.control=[0]*32;self.commands=0
 def reg(self,n):return self.u.reg_read(UC_MIPS_REG_0+n)
 def hook(self,u,a,size,unused):
  if a==self.end:return super().hook(u,a,size,unused)
  word=struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0];op=word>>26;rs=word>>21&31;rt=word>>16&31;rd=word>>11&31
  if op==18:
   if rs==6:self.control[rd]=self.reg(rt)
   elif rs==4:
    self.gte[rd]=self.reg(rt)
    if rd==30:
     v=self.gte[30];v=(~v)&0xffffffff if v&0x80000000 else v;self.gte[31]=32-v.bit_length()
   elif rs==0:u.reg_write(UC_MIPS_REG_0+rt,self.gte[rd]&0xffffffff)
   elif word==0x4a486012:
    self.commands+=1;m=[s16(self.control[i//2]>>(16*(i%2))) for i in range(9)];v=[s16(self.gte[0]),s16(self.gte[0]>>16),s16(self.gte[1])]
    for i in range(3):
     value=sum(m[i*3+j]*v[j] for j in range(3))>>12;self.gte[25+i]=s32(value);self.gte[9+i]=max(-32768,min(32767,value))
   else:raise RuntimeError(('Unsupported GTE',hex(a),hex(word)))
   u.reg_write(UC_MIPS_REG_PC,a+4)
  elif op==58:
   self.w(self.reg(rs)+s16(word&65535),self.gte[rt]);u.reg_write(UC_MIPS_REG_PC,a+4)
  else:super().hook(u,a,size,unused)
 def matrix(self,a):return list(struct.unpack('<9h',self.u.mem_read(a&0x1fffffff,18)))
 def put_matrix(self,a,m):self.u.mem_write(a&0x1fffffff,struct.pack('<9h',*m)+bytes(14))
 def rotation(self,angles):
  ptr=0x80160000;out=ptr+32;self.u.mem_write(ptr&0x1fffffff,struct.pack('<4h',*angles,0));self.run(0x8009b508,A0=ptr,A1=out);return self.matrix(out)
 def rotate(self,velocity,angle,matrix=None,old=None,rotate=True,slip=0,bailing=False):
  matrix=matrix or [4096,0,0,0,4096,0,0,0,4096];old=old or matrix
  self.put_matrix(ACTOR+0x16fc,matrix);self.put_matrix(ACTOR+0x16dc,old);self.w(ACTOR+0x1808,int(bailing))
  self.run(0x8001db0c,A0=ACTOR)
  for i,v in enumerate(velocity):self.w(ACTOR+0x4c+i*4,v)
  self.run(0x8001d180,A0=ACTOR,A1=angle,A2=int(rotate),A3=slip)
  return dict(matrix=self.matrix(ACTOR+0x16fc),velocity=[self.r(ACTOR+0x4c+i*4) for i in range(3)],front=[self.r(ACTOR+0x1998+i*4) for i in range(3)])
def main():
 p=RotationProbe();cases=[];rotations=[]
 for angles in [[0,0,0],[0,1024,0],[0,234,0],[400,500,600],[-500,1200,-50],[1000,256,0]]:
  matrix=p.rotation(angles);rotations.append(dict(angles=angles,matrix=matrix))
  for angle in [-2048,-160,-25,-1,0,1,25,160,1024,2048]:
   for velocity in [[0,0,0],[0,0,100000],[100000,-30000,-70000],[-1,1,-1],[370000,150000,-240000]]:
    for rotate in [False,True]:
     c=dict(velocity=velocity,angle=angle,matrix=matrix,rotate=rotate);cases.append(dict(input=c,after=p.rotate(**c)))
 for slip in [-160,1,160]:
  for bailing in [False,True]:
   c=dict(velocity=[100000,-30000,-70000],angle=160,matrix=p.rotation([400,500,600]),old=p.rotation([-500,1200,-50]),slip=slip,bailing=bailing);cases.append(dict(input=c,after=p.rotate(**c)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,rotations=rotations,cases=cases,gteCommands=p.commands)
 (REPO/'tests/retail-rotation-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(dict(cases=len(cases),gteCommands=p.commands,rotations=rotations[:3],sample=cases[47]))
if __name__=='__main__':main()
