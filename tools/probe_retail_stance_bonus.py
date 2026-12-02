"""Execute retail DisplaySwitchness, including its scoring latch.

The panel-visibility query is controlled. Sprite Draw virtual calls are output
boundaries recording their selected sprite. All bonus/stance decisions execute.
"""
from probe_retail_air_scripts import *
DRAW=0x80000fe0

def capture(request):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);draws=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 sprites={}
 for i,name in enumerate(['Switch','Nollie','Fakie']):
  sprite=0x80160000+64*i;table=0x80161000+64*i;w(GP+0x4e88+4*i,sprite);w(sprite,table);w(table+0x14,DRAW);sprites[sprite]=name
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x8006198c:ret(request.get('hidden',0))
  elif a==DRAW:draws.append(sprites[u.reg_read(UC_MIPS_REG_A0)]);ret()
 u.hook_add(UC_HOOK_CODE,hook)
 for offset,value in [(0xd8,2*request['mirrored']),(0x160,request['naturalMirrored']),(0x195c,request['state']),(0x163c,100),(0x19f0,request['initial']),(0x1a98,request['nollie'])]:w(ACTOR+offset,value)
 w(0x800d6464,100+request['framesSinceLanding'])
 for name,value in dict(A0=ACTOR,A1=430,A2=30,SP=0x801f0000,RA=STOP,GP=GP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x80063c04,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 return dict(input=request,value=struct.unpack('<I',u.mem_read((ACTOR+0x19f0)&0x1fffffff,4))[0],label=draws[0] if draws else None)


def initial_stance(natural,flags):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);u.mem_write((ACTOR+0xd8)&0x1fffffff,struct.pack('<I',flags))
 def hook(u,a,size,unused):
  if a==0x8003b530:u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_MIPS_REG_S0,ACTOR);u.reg_write(UC_MIPS_REG_V0,natural);u.emu_start(0x8003b518,0,count=100)
 return dict(naturalMirrored=natural,flags=flags,resultFlags=struct.unpack('<I',u.mem_read((ACTOR+0xd8)&0x1fffffff,4))[0])


def source_clock(scale,steps):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v))
 def r(a):return struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 def hook(u,a,size,unused):
  if a==0x8003af84:u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook);w(GP+0x3c7c,scale);w(GP+0x3a80,0);w(GP+0x3d74,0);w(GP+0x3c78,0);u.reg_write(UC_MIPS_REG_GP,GP)
 for step in range(steps):u.emu_start(0x8003af18,0,count=1000);assert u.reg_read(UC_MIPS_REG_PC)==0x8003af84
 return dict(scale=scale,steps=steps,frames=r(GP+0x3c78),shifted=r(GP+0x3d74))

if __name__=='__main__':
 rows=[capture(dict(initial=initial,state=state,mirrored=mirror,naturalMirrored=natural,nollie=nollie,framesSinceLanding=frames)) for initial in [0,1,2] for state in [0,1,2,4,5,8] for mirror in [0,1] for natural in [0,1] for nollie in [0,1] for frames in [0,15,16,17]]
 rows += [capture(dict(initial=initial,state=0,mirrored=1,naturalMirrored=0,nollie=1,framesSinceLanding=17,hidden=1)) for initial in [0,1,2]]
 (REPO/'tests/retail-stance-bonus-evidence.json').write_text(json.dumps(dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routine='0x80063c04',method=__doc__,cases=rows,initialization=[initial_stance(n,f) for n in [0,1] for f in [0,4]],clock=[source_clock(scale,steps) for scale in [64,128,256,384,512] for steps in [1,2,15,16,30,60]]),indent=2)+'\n');print('Executed',len(rows),'retail stance bonus cases')
