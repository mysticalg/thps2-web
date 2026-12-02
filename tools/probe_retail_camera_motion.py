"""Execute retail camera motion against supplied native-game trajectory inputs.
No executable or emulator is loaded by the browser game.
"""
import sys,pathlib,struct,json,math,collections,argparse,hashlib
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next((p for p in REPO.parents if (p/'work/SLUS_010.66').exists()),REPO)
parser=argparse.ArgumentParser()
parser.add_argument('--executable',type=pathlib.Path,default=ROOT/'work/SLUS_010.66')
parser.add_argument('--runtime',type=pathlib.Path,default=ROOT/'work/mips-runtime')
parser.add_argument('--trace',type=pathlib.Path,default=REPO/'tests/retail-camera-motion-evidence.json')
parser.add_argument('--source',type=pathlib.Path,default=REPO/'dist/assets/marseille.json')
args=parser.parse_args();sys.path.insert(0,str(args.runtime))
import numpy as np
import probe_retail_camera as base
base.configure(args.executable)
from probe_retail_camera import Probe,CAM,ACTOR,GP
from unicorn import UcError
from unicorn.mips_const import *
REGS=[globals()['UC_MIPS_REG_'+str(i)] for i in range(32)]
def signed(v,bits=32):return (int(v)+(1<<(bits-1)))%(1<<bits)-(1<<(bits-1))
class Motion(Probe):
 def __init__(self):
  self.gdata=[0]*32;self.gcontrol=[0]*32;self.history=collections.deque(maxlen=20);super().__init__([])
  self.w(CAM+0x52c,30);self.w(GP+0x5464,0);self.w(GP+0x549c,386);self.sh(GP+0x5498,118)
  self.vec(GP+0x54a0,[0,-140,0]);self.w(CAM+0x5ec,386);self.w(CAM+0x570,0)
  self.vec(ACTOR+0x19b0,[0,-1,0]);self.vec(CAM+0x5d4,[0,0,-4096]);self.vec(CAM+0x5e0,[0,0,-4096]);self.vec(CAM+0x62c,[0,0,-4096])
  self.vec(CAM+0x3d0,[0,0,0]);self.vec(CAM+0x3c0,[0,0,1]);self.vec(CAM+4,[0,0,386]);self.vec(ACTOR+0x4c,[0,0,-40])
  for q in [0x458,0x46c,0x480]:self.u.mem_write((CAM+q)&0x1fffffff,struct.pack('<5i',0,0,4096,0,0))
 def hook(self,u,address,size,unused):
  self.history.append(hex(address));word=struct.unpack('<I',u.mem_read(address&0x1fffffff,4))[0];opcode=word>>26
  if address==0x8006cc10:
   a,b=[u.reg_read(r) for r in [UC_MIPS_REG_A0,UC_MIPS_REG_A1]];self.ret(sum(x*y for x,y in zip(self.rv(a),self.rv(b)))>>12);return
  if opcode in [0x12,0x32,0x3a]:
   rt=(word>>16)&31;rs=(word>>21)&31;rd=(word>>11)&31
   if opcode in [0x32,0x3a]:
    a=(u.reg_read(REGS[rs])+signed(word&65535,16))&0x1fffffff
    if opcode==0x32:self.gdata[rt]=self.r(a)
    else:self.w(a,self.gdata[rt])
   elif rs==6:self.gcontrol[rd]=u.reg_read(REGS[rt])
   elif rs==4:
    self.gdata[rd]=signed(u.reg_read(REGS[rt]))
    if rd==30:
     v=self.gdata[30];v=v if v>=0 else (~v)&0xffffffff;self.gdata[31]=32-v.bit_length()
   elif rs==0:u.reg_write(REGS[rt],self.gdata[rd]&0xffffffff)
   elif rs==2:u.reg_write(REGS[rt],self.gcontrol[rd]&0xffffffff)
   elif rs>=16 and word&63==12:
    x,y,z=[signed(self.gcontrol[i]&65535,16) for i in [0,2,4]];a,b,c=self.gdata[9:12]
    cross=[y*c-z*b,z*a-x*c,x*b-y*a]
    for i,v in enumerate(cross):
     v>>=12 if word&(1<<19) else 0;self.gdata[25+i]=signed(v);self.gdata[9+i]=min(32767,max(-32768,v))
   elif rs>=16 and word&63==0x28:
    for i,v in enumerate(self.gdata[9:12]):
     v=v*v;v>>=12 if word&(1<<19) else 0;self.gdata[25+i]=signed(v);self.gdata[9+i]=min(32767,max(-32768,v))
   else:raise RuntimeError('Unhandled GTE '+hex(word)+' at '+hex(address))
   u.reg_write(UC_MIPS_REG_PC,address+4);return
  super().hook(u,address,size,unused)
 def call(self,address,a0=CAM,a1=311):
  u=self.u;u.reg_write(UC_MIPS_REG_SP,0x801ff000);u.reg_write(UC_MIPS_REG_GP,GP);u.reg_write(UC_MIPS_REG_A0,a0);u.reg_write(UC_MIPS_REG_A1,a1);u.reg_write(UC_MIPS_REG_RA,0x8000f000)
  try:u.emu_start(address,0x8000f000,count=1000000)
  except (UcError,RuntimeError) as e:raise RuntimeError(str(e)+' PC '+hex(u.reg_read(UC_MIPS_REG_PC))+' history '+str(self.history)) from e
  assert u.reg_read(UC_MIPS_REG_PC)==0x8000f000
 def state(self):
  return dict(position=self.rv(CAM+4),offset=self.rv(CAM+0x658),front=self.rv(CAM+0x5d4),desired=struct.unpack('<4i',self.u.mem_read((CAM+0x470)&0x1fffffff,16)),orientation=struct.unpack('<4i',self.u.mem_read((CAM+0x45c)&0x1fffffff,16)),speed=self.r(CAM+0x638),bigAir=self.r(CAM+0x5f0),turnDelay=self.r(CAM+0x628),bigAirTimer=self.r(CAM+0x5f4))
data=json.loads(args.source.read_text())
faces=[f for f in data['collision'] if f['surface']&16 and f['surface']&3!=1]
tri=np.array([[f[k] for k in ['a','b','c']] for f in faces],dtype=float);tri[:,:,1]*=-1
v0=tri[:,0];e1=tri[:,1]-v0;e2=tri[:,2]-v0
class WorldMotion(Motion):
 def hook(self,u,address,size,unused):
  if address==0x8008fb2c:
   a=u.reg_read(UC_MIPS_REG_A0);start=np.array(self.rv(a),dtype=float)/4096;end=np.array(self.rv(a+12),dtype=float)/4096;d=end-start
   cross=np.cross(np.broadcast_to(d,e2.shape),e2);det=np.einsum('ij,ij->i',e1,cross);safe=np.abs(det)>1e-8;inv=np.divide(1,det,out=np.zeros_like(det),where=safe)
   s=start-v0;bary1=np.einsum('ij,ij->i',s,cross)*inv;q=np.cross(s,e1);bary2=np.einsum('j,ij->i',d,q)*inv;t=np.einsum('ij,ij->i',e2,q)*inv
   valid=safe&(bary1>=-1e-8)&(bary2>=-1e-8)&(bary1+bary2<=1+1e-8)&(t>=0)&(t<=1)
   hit=float(t[valid].min()) if valid.any() else None
   if hit is not None:self.w(a+104,1);self.w(a+64,int(self.r(a+68)*hit))
   self.queries.append(dict(start=start.tolist(),end=end.tolist(),hit=hit));self.ret(int(hit is not None));return
  super().hook(u,address,size,unused)
trace=json.loads(args.trace.read_text());p=WorldMotion();init=trace['initial'];out=[]
def vector(address,v,scale=80):p.vec(address,[v[0]*scale,-v[1]*scale,v[2]*scale])
vector(CAM+4,init['boom']);vector(CAM+0x3d0,init['tripod']);vector(CAM+0x3c0,init['tripod'])
for offset in [0x458,0x46c,0x480]:p.u.mem_write((CAM+offset)&0x1fffffff,struct.pack('<5i',0,*(round(x*4096) for x in init['orientation'])))
vector(CAM+0x5d4,init['front'],4096);vector(CAM+0x5e0,init['front'],4096);p.w(CAM+0x5ec,init['distance'])
for n,f in enumerate(trace['frames']):
 vector(CAM+0x3d0,f['tripod']);vector(CAM+0x3c0,f['oldTripod']);vector(ACTOR+0x19b0,f['up'],1);vector(ACTOR+0x4c,f['velocity'],80/30)
 p.w(ACTOR+0x195c,f['state']);p.w(ACTOR+0x1968,int(f['tagged']));p.w(ACTOR+0x150c,int(f['doingTrick']));p.w(ACTOR+0x1680,int(f['state']!=0));p.w(CAM+0x52c,13+n)
 p.vec(GP+0x54a0,[0,-140,0]);p.call(0x80078f5c);p.call(0x80076c84);state=p.state()
 actual=[(state['position'][i]+state['offset'][i])/4096/80*(1 if i!=1 else -1) for i in range(3)]
 row={key:f[key] for key in ['step','root','oldTripod','tripod','up','velocity','state','tagged','doingTrick']}
 row['reference']=dict(camera=actual,orientation=list(state['orientation']),speed=state['speed'],bigAir=state['bigAir'],bigAirTimer=state['bigAirTimer'],turnDelay=state['turnDelay'])
 out.append(row)
result=dict(executableSha256=hashlib.sha256(base.D).hexdigest(),sceneSha256=hashlib.sha256(args.source.read_bytes()).hexdigest(),routines=['80078f5c','80076c84'],method='Original retail CM_Normal and MoveToDesiredPos executed for native-game trajectory inputs. Original quaternion/trigonometric code runs; hooks supply triangle intersections, dot/matrix/unit-vector operations and GTE OP/SQR/register semantics. This is a camera contract capture, not original physics or a GPU render.',initial=init,frames=out)
path=REPO/'tests/retail-camera-motion-evidence.json';path.write_text(json.dumps(result,indent=2)+'\n');print('Captured',len(out),'retail camera motion ticks')
