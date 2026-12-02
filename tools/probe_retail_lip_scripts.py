"""Execute retail lip entries and releases with controlled animation frames.

The original VM, MaybeFlipAnimationTransition and Trick_HoldTrick execute.
Model starts, vector/rail callbacks, source stat8, scoring and SFX are output
boundaries. This checks script behavior, not a rendered skating trajectory.
"""
from probe_retail_air_scripts import *
ANIM_RETURN=0x80000fe0
def capture_lip(root,mirrored=False,ledge=0,material=0,lip_balance=50):
 context={'mirrored':mirrored,'ledge':ledge}
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);u.mem_write(BASE&0x1fffffff,script)
 w=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 r=lambda a:struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 h=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<H',v&65535))
 byte=lambda a,v:u.mem_write(a&0x1fffffff,bytes([v&255]))
 reg=lambda name:u.reg_read(globals()['UC_MIPS_REG_'+name])
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 calls=[];pending=[];held=True
 def anim(index):
  h(ACTOR+0xf6,index);h(ACTOR+0xf4,0);h(ACTOR+0x112,0);byte(ACTOR+0x101,clips[index]['frameCount']-1);byte(ACTOR+0x106,clips[index]['frameCount']);byte(ACTOR+0x100,1);byte(ACTOR+0xf8,0);byte(ACTOR+0x107,0);w(ACTOR+0x108,65536)
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop();return
  if a==0x8001185c:
   pending.append((reg('A1'),reg('RA')));u.reg_write(UC_MIPS_REG_RA,ANIM_RETURN);u.reg_write(UC_MIPS_REG_PC,0x80011750);return
  if a==ANIM_RETURN:
   index,ra=pending.pop();anim(index);calls.append(dict(type='animation',index=index));u.reg_write(UC_MIPS_REG_RA,ra);u.reg_write(UC_MIPS_REG_PC,ra);return
  if a==0x8001398c:ret(int(held));return
  if a==0x800105ac:ret(lip_balance);return
  if a==0x80011504:w(ACTOR+0x195c,reg('A1'));ret();return
  if a==0x800653f0:calls.append(dict(type='hold',points=reg('A1')));ret();return
  if a==0x800119f8:calls.append(dict(type='bail',number=reg('A1')));w(ACTOR+0x1808,1);ret();return
  if 0x80010a64<=a<0x80010b1c:return
  if a==0x8004e84c:ret(0);return
  if a==0x800526b4:
   calls.append(dict(type='sound',alias=reg('A0'),volume=(reg('A1')+2**31)%2**32-2**31,pitch=(reg('A2')+2**31)%2**32-2**31));ret();return
  if 0x800211ec<=reg('RA')<0x8002204c and not 0x80021110<=a<0x8002204c:
   calls.append(dict(type='output',address=hex(a),args=[reg('A'+str(i)) for i in range(4)]));ret()
 u.hook_add(UC_HOOK_CODE,hook);w(0x800d6268,BASE);w(ACTOR+0x195c,4);w(ACTOR+0x1734,1);w(ACTOR+0x1730,material)
 for key,offset in dict(parallel=0x148c,railBackwards=0x1490,rightOfRail=0x1494,frontSide=0x1498,railMirrored=0x149c,ledge=0x14a0,badLedge=0x14a8).items():w(ACTOR+offset,int(context.get(key,False)))
 w(ACTOR+0xd8,2*int(context.get('mirrored',False)));anim(14)
 def invoke(address,**args):
  for name,value in dict(GP=GP,A0=ACTOR,SP=0x801f0000,RA=STOP,**args).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  
  try:u.emu_start(address,0,count=30000)
  except Exception as error:raise RuntimeError((root,hex(reg('PC')),calls[-5:])) from error
  assert reg('PC')==STOP,(root,hex(reg('PC')))
 invoke(0x800132e8,A1=BASE+root);rows=[]
 def step(frame,stage):
  calls.clear();h(ACTOR+0xf4,frame);invoke(0x800211ec)
  pointer=lambda field:r(ACTOR+field)-BASE if r(ACTOR+field) else None
  rows.append(dict(stage=stage,frame=frame,held=held,tweakTicks=r(ACTOR+0x17f8),lipLimit=r(ACTOR+0x17fc),state=r(ACTOR+0x195c),onRail=bool(r(ACTOR+0x1734)),cursor=pointer(0x1270),clip=struct.unpack('<H',u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0],doing=bool(r(ACTOR+0x150c)),active=bool(r(ACTOR+0x126c)),off=pointer(0x1274),jump=pointer(0x1278),holdRate=r(ACTOR+0x17a4),sparks=bool(r(ACTOR+0x14b0)),mirrored=bool(r(ACTOR+0xd8)&2),badLedge=bool(r(ACTOR+0x14a8)),calls=calls.copy()))
 for frame in [0,0,4,10,20,30,35,40,45,50,60,60]:
  step(frame,'entry')
  if not r(ACTOR+0x126c):break
 held=False
 for frame in [0,10,20,30,40,50,60,60,60,60]:
  if not r(ACTOR+0x126c):break
  step(frame,'release')
 assert not r(ACTOR+0x126c),(root,'release did not end')
 return dict(root=root,mirrored=mirrored,ledge=ledge,material=material,lipBalance=lip_balance,steps=rows)

def capture_admission(velocity_y,up_y,front_y,normal_y,right_y):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def hook(u,a,size,unused):
  if a==0x80012d38:u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for offset,value in [(0x50,velocity_y),(0x19b4,up_y),(0x199c,front_y),(0x19a8,right_y)]:w(ACTOR+offset,value)
 u.mem_write((ACTOR+0x82)&0x1fffffff,struct.pack('<h',normal_y));u.reg_write(UC_MIPS_REG_S0,ACTOR)
 u.emu_start(0x80012cb4,0,count=1000);assert u.reg_read(UC_MIPS_REG_PC)==0x80012d38
 return dict(input=dict(velocityY=velocity_y,upY=up_y,frontY=front_y,normalY=normal_y,rightY=right_y),eligible=bool(u.reg_read(UC_MIPS_REG_S1)))

def capture_hold(balance,limit,ticks):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);events=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def ret(v=0):u.reg_write(UC_MIPS_REG_V0,v);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x800105ac:ret(balance)
  elif a==0x800653f0:events.append(dict(type='hold',points=u.reg_read(UC_MIPS_REG_A1)));ret()
  elif a==0x800119f8:events.append(dict(type='bail',number=u.reg_read(UC_MIPS_REG_A1)));ret()
 u.hook_add(UC_HOOK_CODE,hook)
 for field,v in [(0x17fc,limit),(0x17f8,ticks),(0x1294,19)]:w(ACTOR+field,v)
 for name,value in dict(A0=ACTOR,A1=123,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x80010a64,0,count=1000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 return dict(input=dict(balance=balance,limit=limit,ticks=ticks),events=events)

if __name__=='__main__':
 bank=json.loads((REPO/'dist/assets/trick-table.json').read_text())
 roots=sorted({r['script'] for r in bank['catalog'] if r['kind']=='lip'}|{12279})
 cases=[capture_lip(root,mirror,ledge,material) for root in roots for mirror in [False,True] for ledge,material in [(0,0),(1,1),(2,2),(0,3)]]
 admission=[capture_admission(v,u,f,n,r) for v in [-1,0,1] for u in [-3000,-2999,0,2999,3000] for f in [2048,2049] for n in [-1500,-1499,0,1499,1500] for r in [-2048,-2047,0,2047,2048]]
 holds=[capture_hold(b,l,t) for b in [0,30,60,90,100] for l in [0,15,20] for t in sorted({0,max(0,int(l*(2000+113*b)/10000)-1),int(l*(2000+113*b)/10000),int(l*(2000+113*b)/10000)+1})]
 out=dict(admission=admission,holds=holds,retailExeSha256=hashlib.sha256(d).hexdigest(),tricksSha256=hashlib.sha256(script).hexdigest(),routines=dict(script='0x800211ec',transition='0x80011750',hold='0x80010a64'),method=__doc__,cases=cases)
 (REPO/'tests/retail-lip-script-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Captured',len(cases),'lip entries/releases')
