"""Execute the retail CPlatform AI, script setters and angular integration.

Original School II words start after prototype selection. Sound, camera shake
and trigger pulses are output boundaries. Position/angle integration and all
script cursor, signal and wait transitions run in the actual retail code.
Native model setup, scene scheduling and collision/GTE are not executed.
"""
from probe_retail_school_environment import *
SPEC=MECHANISMS['gonz']

def capture(signalFrames,frames=180):
 u=machine();calls=[]
 def ret():u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x800526b4:calls.append(dict(type='sound',alias=u.reg_read(UC_MIPS_REG_A0),volume=u.reg_read(UC_MIPS_REG_A1),pitch=u.reg_read(UC_MIPS_REG_A2)));ret()
  elif a==0x8004bb90:calls.append(dict(type='pulse',node=u.reg_read(UC_MIPS_REG_A0)));ret()
  elif a==0x80075190:calls.append(dict(type='camera-shake',magnitude=u.reg_read(UC_MIPS_REG_A2)));ret()
 u.hook_add(UC_HOOK_CODE,hook);u.mem_write(BASE&0x1fffffff,struct.pack('<'+'H'*len(SPEC['words']),*SPEC['words']))
 w(u,ACTOR+0x48,VTABLE);w(u,VTABLE+0x24,0x8004560c);w(u,VTABLE+0x28,0x80045de0);w(u,ACTOR+0x178,BASE);w(u,ACTOR+0x1fc,-1);u.mem_write((ACTOR+0x168)&0x1fffffff,b'\1')
 w(u,0x800d7c9c,1);w(u,0x800d64ec,ACTOR+0x1000);rows=[]
 for frame in range(frames):
  calls.clear();h(u,ACTOR+0x68,int(frame in signalFrames));registers(u,A0=ACTOR);u.emu_start(0x80044d74,0,count=20000);assert u.reg_read(UC_MIPS_REG_PC)==STOP,(frame,hex(u.reg_read(UC_MIPS_REG_PC)))
  short=lambda a:list(struct.unpack('<3h',u.mem_read((ACTOR+a)&0x1fffffff,6)))
  rows.append(dict(frame=frame,signal=frame in signalFrames,cursor=(r(u,ACTOR+0x178)-BASE)//2,wait=struct.unpack('<H',u.mem_read((ACTOR+0x1bc)&0x1fffffff,2))[0],active=bool(u.mem_read((ACTOR+0x168)&0x1fffffff,1)[0]),angles=short(0x10),angularVelocity=short(0x70),angularAcceleration=short(0x76),calls=calls.copy()))
 return dict(signalFrames=signalFrames,frames=rows)

def rail_activation():
 u=machine();u.hook_add(UC_HOOK_CODE,lambda u,a,s,x:u.emu_stop() if a==STOP else None);w(u,GP+0x4b14,ITEM);h(u,ITEM+6,212);rows=[]
 for enabled in [0,1,0,1]:
  registers(u,A0=212,A1=enabled);u.emu_start(0x80057304,0,count=1000);assert u.reg_read(UC_MIPS_REG_PC)==STOP;rows.append(dict(enabled=enabled,result=u.mem_read((ITEM+4)&0x1fffffff,1)[0]))
 return rows

def camera_setup(magnitude):
 u=machine();u.hook_add(UC_HOOK_CODE,lambda u,a,s,x:u.emu_stop() if a in [0x8007a5bc,0x8007527c] else None)
 # These globals live in BSS and are populated by the static initializer,
 # rather than stored as initialized vectors in the executable image.
 registers(u,A0=ITEM);u.emu_start(0x8007a53c,0,count=1000);assert u.reg_read(UC_MIPS_REG_PC)==0x8007a5bc
 registers(u,A0=ITEM,A1=ACTOR,A2=magnitude);u.emu_start(0x80075190,0,count=1000);assert u.reg_read(UC_MIPS_REG_PC)==0x8007527c
 return dict(magnitude=magnitude,amplitude=list(struct.unpack('<3h',u.mem_read((ITEM+0x50e)&0x1fffffff,6))),decay=list(struct.unpack('<3b',u.mem_read((ITEM+0x514)&0x1fffffff,3))),speed=list(struct.unpack('<3h',u.mem_read((ITEM+0x518)&0x1fffffff,6))))

if __name__=='__main__':
 cases=[capture(frames) for frames in [[],[0],[7],[0,30,65,120]]]
 out=dict(method=__doc__,sourceSha256=MECHANISMS['sourceSha256'],retailExeSha256=hashlib.sha256(d).hexdigest(),words=SPEC['words'],routines=['0x80044d74','0x8004539c','0x8004560c','0x80045de0','0x800464a0'],railActivation=rail_activation(),cameraSetup=[camera_setup(i) for i in range(3)],cases=cases)
 (REPO/'tests/retail-gonz-platform-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8');print('Executed',sum(len(c['frames']) for c in cases),'retail platform AI ticks')
 print([(r['frame'],r['angles'],r['calls']) for r in cases[1]['frames'] if r['calls']])
