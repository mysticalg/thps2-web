import sys,pathlib,struct,json,math,hashlib,argparse
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next((p for p in REPO.parents if (p/'outputs/thps2-research/extracted/assets').exists()),REPO)
parser=argparse.ArgumentParser(description='Capture retail camera collision response with controlled query results')
parser.add_argument('--executable',type=pathlib.Path,default=ROOT/'work/SLUS_010.66');parser.add_argument('--runtime',type=pathlib.Path,default=ROOT/'work/mips-runtime');args=parser.parse_args() if __name__=='__main__' else parser.parse_args([])
sys.path.insert(0,str(args.runtime))
from unicorn import Uc,UC_ARCH_MIPS,UC_MODE_MIPS32,UC_MODE_LITTLE_ENDIAN,UC_HOOK_CODE,UcError
from unicorn.mips_const import *
GP=0x800d27ec;CAM=0x80170000;ACTOR=0x80180000
def configure(executable):
 global D,LOAD
 D=executable.read_bytes();assert hashlib.sha256(D).hexdigest()==json.loads((REPO/'tests/camera-source-evidence.json').read_text())['retailExeSha256'];LOAD=struct.unpack_from('<I',D,0x18)[0]
class Probe:
 def __init__(self,scene,tagged=False,state=0,index=0):
  self.u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);self.u.mem_map(0,0x200000);self.u.mem_write(LOAD&0x1fffffff,D[0x800:]);self.scene=scene;self.queries=[]
  self.w(CAM+0x3b4,ACTOR);self.w(CAM+0x52c,30);self.w(CAM+0x638,20);self.w(CAM+0x570,1)
  self.u.mem_write((CAM+0x56c)&0x1fffffff,bytes([index]));self.vec(CAM+4,[0,-200,-386]);self.vec(CAM+0x4c,[0,0,1]);self.vec(CAM+0x3d0,[0,0,0]);self.vec(CAM+0x3c0,[0,0,-1])
  self.w(CAM+0x4f0,-1);self.w(CAM+0x4f4,-1);self.sh(CAM+0x4f8,0x200);self.sh(CAM+0x4fa,0x310);self.sh(CAM+0x4fc,0x568)
  self.w(ACTOR+0x195c,state);self.w(ACTOR+0x1968,int(tagged));self.w(ACTOR+0x1808,0)
  for q in [0x46c,0x458,0x4a8]:self.u.mem_write((CAM+q)&0x1fffffff,struct.pack('<5i',0,0,0,0,4096))
  for a in [0x800d5620,0x800d633c,0x800d61e0]:self.w(a,0)
  self.w(0x800d6468,256);self.w(GP+0x549c,386)
  self.u.hook_add(UC_HOOK_CODE,self.hook)
 def w(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<I',int(v)&0xffffffff))
 def sh(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<h',v))
 def r(self,a):return struct.unpack('<i',self.u.mem_read(a&0x1fffffff,4))[0]
 def rv(self,a):return struct.unpack('<3i',self.u.mem_read(a&0x1fffffff,12))
 def vec(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<3i',*(round(x*4096) for x in v)))
 def ret(self,value=0):self.u.reg_write(UC_MIPS_REG_V0,value&0xffffffff);self.u.reg_write(UC_MIPS_REG_PC,self.u.reg_read(UC_MIPS_REG_RA))
 def hook(self,u,address,size,unused):
  a,b,c=[u.reg_read(r) for r in [UC_MIPS_REG_A0,UC_MIPS_REG_A1,UC_MIPS_REG_A2]]
  if address==0x800a7028:
   self.lzc=a;u.reg_write(UC_MIPS_REG_PC,address+4)
  elif address==0x800a7034:
   value=self.lzc if self.lzc<0x80000000 else (~self.lzc)&0xffffffff
   u.reg_write(UC_MIPS_REG_V0,32-value.bit_length());u.reg_write(UC_MIPS_REG_PC,address+4)
  elif address==0x8009af98:
   m=struct.unpack('<9h',u.mem_read(a&0x1fffffff,18));v=self.rv(b);self.u.mem_write(c&0x1fffffff,struct.pack('<3i',*(sum(m[i*3+k]*v[k] for k in range(3))>>12 for i in range(3))));self.ret(c)
  elif address==0x8008afac:
   start,end=self.rv(a),self.rv(a+12);length=math.isqrt(sum((y-x)**2 for x,y in zip(start,end)))>>12;self.w(a+68,length);self.w(a+64,length);self.w(a+104,0);self.ret()
  elif address==0x8008fb2c:
   start,end=self.rv(a),self.rv(a+12);length=self.r(a+68);best=None
   for axis,value in self.scene:
    delta=end[axis]-start[axis]
    if delta:
     t=(value*4096-start[axis])/delta
     if 0<=t<=1 and (best is None or t<best):best=t
   self.queries.append(dict(start=[v/4096 for v in start],end=[v/4096 for v in end],length=length,hit=best,distance=None if best is None else int(length*best)))
   if best is not None:self.w(a+104,1);self.w(a+64,int(length*best))
   self.ret(int(best is not None))
  elif address==0x8004e934:
   v=self.rv(b);length=math.isqrt(sum(x*x for x in v)) or 1;self.u.mem_write(a&0x1fffffff,struct.pack('<3i',*(int(x*4096/length) for x in v)));self.ret(a)
  elif address==0x80055530:self.ret(int(self.rv(a)==self.rv(b)))
 def run(self):
  u=self.u;u.reg_write(UC_MIPS_REG_SP,0x801ff000);u.reg_write(UC_MIPS_REG_GP,GP);u.reg_write(UC_MIPS_REG_A0,CAM);u.reg_write(UC_MIPS_REG_RA,0x8000f000)
  try:u.emu_start(0x800756ec,0x8000f000,count=100000)
  except UcError as e:raise RuntimeError(str(e)+' at '+hex(u.reg_read(UC_MIPS_REG_PC))) from e
  assert u.reg_read(UC_MIPS_REG_PC)==0x8000f000,'routine did not return within the instruction bound'
  return dict(index=u.mem_read((CAM+0x56c)&0x1fffffff,1)[0],angles=struct.unpack('<4h',u.mem_read((CAM+0x54c)&0x1fffffff,8)),previous=struct.unpack('<4h',u.mem_read((CAM+0x55c)&0x1fffffff,8)),desired=struct.unpack('<4i',u.mem_read((CAM+0x470)&0x1fffffff,16)),down=self.r(CAM+0x574),stoppedValid=bool(self.r(CAM+0x4bc)),queries=self.queries)
if __name__=='__main__':
 configure(args.executable)
 cases=[
  dict(name='clear',scene=[],index=2),dict(name='left',scene=[(0,-150)],index=2),dict(name='right',scene=[(0,150)],index=0),dict(name='right-endpoint',scene=[(0,772)],index=0),
  dict(name='floor',scene=[(1,0)],index=1),dict(name='near-floor',scene=[(1,-120)],index=1),
  dict(name='no-floor-air',scene=[],index=1,state=1),dict(name='tagged-floor',scene=[(1,0)],index=1,tagged=True,state=2),
  dict(name='tagged-no-floor',scene=[],index=1,tagged=True,state=2),
  dict(name='rear',scene=[(2,-200)],index=1,angles=[256,0,0,0]),
  dict(name='rail-rear',scene=[(2,-200)],index=1,angles=[256,0,0,0],state=4),
  dict(name='big-air-rear',scene=[(2,-200)],index=1,angles=[256,0,0,0],bigAirTimer=1),
  dict(name='stopped-near-floor',scene=[(1,-120)],index=1,speed=0),
  dict(name='left-history',scene=[(0,-150)],index=2,frames=6),
  dict(name='left-pitch-inverted',scene=[(0,-150)],index=2,desired=[4096,0,0,0]),
  dict(name='left-roll-inverted',scene=[(0,-150)],index=2,desired=[0,0,4096,0])]
 for case in cases:
  p=Probe(case['scene'],case.get('tagged',False),case.get('state',0),case['index'])
  p.w(CAM+0x638,case.get('speed',20));p.w(CAM+0x5f4,case.get('bigAirTimer',0))
  for n,value in enumerate(case.get('angles',[0,0,0,0])):p.sh(CAM+0x54c+2*n,value);p.sh(CAM+0x55c+2*n,value)
  case['outputs']=[]
  for frame in range(case.get('frames',1)):
   p.u.mem_write((CAM+0x46c)&0x1fffffff,struct.pack('<5i',0,*case.get('desired',[0,0,0,4096])));begin=len(p.queries);result=p.run();result['queries']=result['queries'][begin:];case['outputs'].append(result)
 result=dict(executableSha256=hashlib.sha256(D).hexdigest(),functionAddress='0x800756ec',functionSha256=hashlib.sha256(D[0x756ec-0x10000+0x800:0x76c84-0x10000+0x800]).hexdigest(),
  method='Original retail MIPS routine, quaternion routines and integer square-root code executed by Unicorn. Hooks supply controlled scene intersections, line lengths, unit-vector/matrix operations, and GTE leading-zero semantics. These are routine-contract captures, not whole-game render captures.',cases=cases)
 out=REPO/'tests/retail-camera-collision-evidence.json';out.write_text(json.dumps(result,indent=2)+'\n');print('Captured',len(cases),'retail collision cases in',out.name)
