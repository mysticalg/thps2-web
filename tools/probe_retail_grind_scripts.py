"""Execute the retail grind classifier/table lookup and grind bytecodes.

The classifier kernel starts with controlled fixed-point dot products and input
direction, before the original flag decisions and table lookup. Model animation
starts are output boundaries; their original MaybeFlipAnimationTransition still
executes. No browser physics or image rendering is emulated.
"""
from probe_retail_air_scripts import *
bank=json.loads((REPO/'dist/assets/trick-table.json').read_text())
ANIM_RETURN=0x80000fe0

def classify(front,right,side,mirrored,direction,ledge=0,rail_direction=1):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);u.mem_write(BASE&0x1fffffff,script)
 w=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 r=lambda a:struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 index=[]
 def hook(u,a,size,unused):
  if a==0x80012900:u.emu_stop()
  if a==0x8001348c:ret(direction)
  if a==0x80013344:index.append(u.reg_read(UC_MIPS_REG_A1))
 u.hook_add(UC_HOOK_CODE,hook)
 for field,value in [(0xd8,2*int(mirrored)),(0x1740,1),(0x14a0,ledge),(0x14a4,rail_direction)]:w(ACTOR+field,value)
 w(0x800d6268,BASE);w(0x800d64c4,BASE+struct.unpack_from('<H',script,2)[0])
 for name,value in dict(GP=GP,SP=0x801f0000,S3=ACTOR,S2=front,S0=right,V0=side,S1=1,S5=0).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value&0xffffffff)
 u.emu_start(0x80012750,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==0x80012900 and len(index)==1
 result={key:bool(r(ACTOR+offset)) for key,offset in dict(parallel=0x148c,railBackwards=0x1490,rightOfRail=0x1494,frontSide=0x1498,railMirrored=0x149c,badLedge=0x14a8).items()};result['ledge']=ledge
 return dict(input=dict(frontDot=front,rightDot=right,sideDot=side,mirrored=mirrored,ledge=ledge,railDirection=rail_direction),direction=direction,context=result,index=index[0],script=r(ACTOR+0x1270)-BASE)

def capture_grind(root,context,exit='off'):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);u.mem_write(BASE&0x1fffffff,script)
 w=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 r=lambda a:struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 h=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<H',v&65535))
 byte=lambda a,v:u.mem_write(a&0x1fffffff,bytes([v&255]))
 reg=lambda name:u.reg_read(globals()['UC_MIPS_REG_'+name])
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 calls=[];pending=[]
 def anim(index):
  h(ACTOR+0xf6,index);h(ACTOR+0xf4,0);h(ACTOR+0x112,0);byte(ACTOR+0x101,clips[index]['frameCount']-1);byte(ACTOR+0x106,clips[index]['frameCount']);byte(ACTOR+0x100,1);byte(ACTOR+0xf8,0);byte(ACTOR+0x107,0);w(ACTOR+0x108,65536)
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop();return
  if a==0x8001185c:
   pending.append((reg('A1'),reg('RA')));u.reg_write(UC_MIPS_REG_RA,ANIM_RETURN);u.reg_write(UC_MIPS_REG_PC,0x80011750);return
  if a==ANIM_RETURN:
   index,ra=pending.pop();anim(index);calls.append(dict(type='animation',index=index));u.reg_write(UC_MIPS_REG_RA,ra);u.reg_write(UC_MIPS_REG_PC,ra);return
  if a==0x8001398c:ret(1);return
  if a==0x8004e84c:ret(0);return
  if a==0x800526b4:
   calls.append(dict(type='sound',alias=reg('A0'),volume=(reg('A1')+2**31)%2**32-2**31,pitch=(reg('A2')+2**31)%2**32-2**31));ret();return
  if 0x800211ec<=reg('RA')<0x8002204c and not 0x80021110<=a<0x8002204c:
   calls.append(dict(type='output',address=hex(a),args=[reg('A'+str(i)) for i in range(4)]));ret()
 u.hook_add(UC_HOOK_CODE,hook);w(0x800d6268,BASE);w(ACTOR+0x195c,4);w(ACTOR+0x1734,1)
 for key,offset in dict(parallel=0x148c,railBackwards=0x1490,rightOfRail=0x1494,frontSide=0x1498,railMirrored=0x149c,ledge=0x14a0,badLedge=0x14a8).items():w(ACTOR+offset,int(context.get(key,False)))
 w(ACTOR+0xd8,2*int(context.get('mirrored',False)));anim(14)
 def invoke(address,**args):
  for name,value in dict(GP=GP,A0=ACTOR,SP=0x801f0000,RA=STOP,**args).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  u.emu_start(address,0,count=30000);assert reg('PC')==STOP,(root,hex(reg('PC')))
 invoke(0x800132e8,A1=BASE+root);rows=[]
 def step(frame,stage):
  calls.clear();h(ACTOR+0xf4,frame);invoke(0x800211ec)
  pointer=lambda field:r(ACTOR+field)-BASE if r(ACTOR+field) else None
  rows.append(dict(stage=stage,frame=frame,cursor=pointer(0x1270),clip=struct.unpack('<H',u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0],doing=bool(r(ACTOR+0x150c)),active=bool(r(ACTOR+0x126c)),off=pointer(0x1274),jump=pointer(0x1278),holdRate=r(ACTOR+0x17a4),sparks=bool(r(ACTOR+0x14b0)),mirrored=bool(r(ACTOR+0xd8)&2),badLedge=bool(r(ACTOR+0x14a8)),calls=calls.copy()))
 for frame in [0,4,5,10,16,20,24,32,48,60,60,60,60]:
  if bytes(u.mem_read((ACTOR+0x100)&0x1fffffff,1))==b'\xff':frame=0
  step(frame,'entry')
  if not r(ACTOR+0x126c):break
 callback=r(ACTOR+(0x1278 if exit=='jump' else 0x1274));w(ACTOR+0x1734,0);w(ACTOR+0x195c,1)
 if callback:
  invoke(0x800132e8,A1=callback)
  for frame in [0,4,5,10,16,20,24,32,48,60,60,60,60]:
   if bytes(u.mem_read((ACTOR+0x100)&0x1fffffff,1))==b'\xff':frame=0
   step(frame,exit)
   if not r(ACTOR+0x126c):break
  assert not r(ACTOR+0x126c),(root,exit,'callback failed to end')
 return dict(root=root,context=context,exit=exit,steps=rows)

if __name__=='__main__':
 selection=[]
 for direction in range(13):
  for bits in range(16):
   mirrored=bool(bits&8);parallel=bool(bits&2);back=bool(bits&4);selection.append(classify(4096 if back else -4096,0 if parallel else (-4096 if back!=mirrored else 4096),1 if bits&1 else -1,mirrored,direction))
 for right in [-2867,-2866,0,2866,2867]:
  for front in [-1,0,1]:
   for side in [-1,0,1]:
    for mirrored in [False,True]:selection.append(classify(front,right,side,mirrored,0))
 for ledge in [1,2]:
  for direction in [-1,1]:
   for bits in range(16):selection.append(classify(4096 if bits&4 else -4096,0 if bits&2 else (-4096 if bool(bits&4)!=bool(bits&8) else 4096),1 if bits&1 else -1,bool(bits&8),0,ledge,direction))
 contexts={}
 for row in selection[:208]:contexts.setdefault(row['script'],dict(row['context'],mirrored=row['input']['mirrored']))
 cases=[]
 for root in bank['grindScripts']:
  context=contexts.get(root,dict(parallel=True,railBackwards=False,rightOfRail=False,railMirrored=False,frontSide=False,ledge=0,badLedge=False,mirrored=False))
  for exit in ['off','jump']:cases.append(capture_grind(root,context,exit))
  if root not in contexts:cases.append(capture_grind(root,dict(context,frontSide=True,ledge=2,badLedge=True),'off'))
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),tricksSha256=hashlib.sha256(script).hexdigest(),routines=dict(classifier='0x80012750..0x80012900',script='0x800211ec',transition='0x80011750'),method=__doc__,selection=selection,cases=cases)
 (REPO/'tests/retail-grind-script-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Captured',len(selection),'selector cases and',len(cases),'grind script cases')
