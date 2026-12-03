"""Execute retail manual entries and their stored off/jump callbacks.

Animation frames and owner flags are controlled inputs. Model starts, fixed-point
speed magnitude, RNG, awards and SFX are boundaries; bytecode readers and branches
execute from the supplied retail executable.
"""
from probe_retail_air_scripts import *

def capture_manual(root,from_ground=False,exit='jump',speed=0,crouched=False,push=False):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);u.mem_write(BASE&0x1fffffff,script)
 w=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 r=lambda a:struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 h=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<H',v&65535))
 byte=lambda a,v:u.mem_write(a&0x1fffffff,bytes([v&255]))
 reg=lambda name:u.reg_read(globals()['UC_MIPS_REG_'+name])
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 calls=[]
 def anim(index):
  h(ACTOR+0xf6,index);h(ACTOR+0xf4,0);h(ACTOR+0x112,0);byte(ACTOR+0x101,clips[index]['frameCount']-1);byte(ACTOR+0x106,clips[index]['frameCount']);byte(ACTOR+0x100,1);byte(ACTOR+0xf8,0);byte(ACTOR+0x107,0);w(ACTOR+0x108,65536)
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop();return
  if a==0x8001185c:anim(reg('A1'));calls.append(dict(type='animation',index=reg('A1')));ret();return
  if a==0x8001197c:
   anim(reg('A1'));h(ACTOR+0xf4,reg('A2'));h(ACTOR+0x112,reg('A2'));byte(ACTOR+0x101,reg('A3'));byte(ACTOR+0xf8,2);calls.append(dict(type='animation',index=reg('A1')));ret();return
  if a==0x8001398c:ret(1);return
  if a==0x8004e84c:ret(0);return
  if a==0x8006cc10:ret(0);return
  if a==0x8009adc8:ret(speed*64);return
  if a==0x800526b4:
   calls.append(dict(type='sound',alias=reg('A0'),volume=(reg('A1')+2**31)%2**32-2**31,pitch=(reg('A2')+2**31)%2**32-2**31));ret();return
  if 0x800211ec<=reg('RA')<0x8002204c and not 0x80021110<=a<0x8002204c:
   calls.append(dict(type='output',address=hex(a),args=[reg('A'+str(i)) for i in range(4)]));ret()
 u.hook_add(UC_HOOK_CODE,hook);w(0x800d6268,BASE);w(ACTOR+0x1270,BASE+root);w(ACTOR+0x195c,0);w(ACTOR+0x150c,1);w(ACTOR+0x126c,1);w(ACTOR+0x128c,int(from_ground));w(ACTOR+0x167c,int(crouched));anim(0)
 w(ACTOR+0x1570,0x80150000);byte(0x80150010,int(push))
 rows=[]
 def step(frame,stage):
  calls.clear();h(ACTOR+0xf4,frame)
  for name,value in dict(GP=GP,A0=ACTOR,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  u.emu_start(0x800211ec,0,count=30000);assert reg('PC')==STOP,(root,hex(reg('PC')))
  pointer=lambda field:r(ACTOR+field)-BASE if r(ACTOR+field) else None
  rows.append(dict(stage=stage,frame=frame,cursor=pointer(0x1270),clip=struct.unpack('<H',u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0],doing=bool(r(ACTOR+0x150c)),active=bool(r(ACTOR+0x126c)),manual=r(ACTOR+0x1678),off=pointer(0x1274),jump=pointer(0x1278),holdRate=r(ACTOR+0x17a4),manualLimit=r(ACTOR+0x16a0),calls=calls.copy()))
 for frame in [0,4,5,10,16,20,24,48,60,60,60]:
  step(frame,'entry')
  if not r(ACTOR+0x126c):break
 assert r(ACTOR+0x1678),(root,'entry failed to establish a manual')
 callback=r(ACTOR+(0x1278 if exit=='jump' else 0x1274))
 if callback:
  w(ACTOR+0x1678,0);w(ACTOR+0x195c,1 if exit=='jump' else 0);w(ACTOR+0x1270,callback);w(ACTOR+0x1274,0);w(ACTOR+0x1278,0);w(ACTOR+0x150c,1);w(ACTOR+0x126c,1);w(ACTOR+0x108,65536)
  for frame in [0,4,5,10,16,20,24,48,60,60,60]:
   if bytes(u.mem_read((ACTOR+0x100)&0x1fffffff,1))==b'\xff':frame=0
   step(frame,exit)
   if not r(ACTOR+0x126c):break
  assert not r(ACTOR+0x126c),(root,'callback failed to end')
 return dict(root=root,fromGround=from_ground,exit=exit,speed=speed,crouched=crouched,push=push,steps=rows)

if __name__=='__main__':
 roots=[29917,30021,30138,30276,30426,30550,30695]
 cases=[capture_manual(root,quick,exit,speed,crouched,push) for root in roots for quick in [False,True] for exit in ['off','jump'] for speed in ([0,21] if root==30695 else [0]) for crouched in [False,True] for push in [False,True]]
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),tricksSha256=hashlib.sha256(script).hexdigest(),routine='0x800211ec',method=__doc__,cases=cases)
 (REPO/'tests/retail-manual-script-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Captured',len(cases),'manual entry/exit cases')
