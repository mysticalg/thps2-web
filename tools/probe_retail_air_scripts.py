"""Capture original UpdateScript waits, animation choices and sound requests.

Controlled frames/held input isolate bytecode decisions from scene integration.
Model starts, awards and SFX are output boundaries; this is not a game emulator.
"""
import hashlib,json,pathlib,struct,sys
REPO=pathlib.Path(__file__).resolve().parents[1];ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists());sys.path.insert(0,str(ROOT/'work/mips-runtime'))
from unicorn import Uc,UC_ARCH_MIPS,UC_MODE_MIPS32,UC_MODE_LITTLE_ENDIAN,UC_HOOK_CODE
from unicorn.mips_const import *
d=(ROOT/'work/SLUS_010.66').read_bytes();script=(ROOT/'outputs/thps2-research/extracted/assets/tricks.bin').read_bytes();load=struct.unpack_from('<I',d,24)[0]
clips={c['index']:c for c in json.loads((REPO/'dist/assets/animations-all.json').read_text())['clips']}
ACTOR=0x80180000;BASE=0x80160000;STOP=0x80000ff0;GP=0x800d27ec
def capture(root):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);u.mem_write(BASE&0x1fffffff,script)
 w=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 r=lambda a:struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 h=lambda a,v:u.mem_write(a&0x1fffffff,struct.pack('<H',v&65535))
 byte=lambda a,v:u.mem_write(a&0x1fffffff,bytes([v&255]))
 reg=lambda name:u.reg_read(globals()['UC_MIPS_REG_'+name])
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 calls=[];held=True
 def anim(index):
  h(ACTOR+0xf6,index);h(ACTOR+0xf4,0);h(ACTOR+0x112,0);byte(ACTOR+0x101,clips[index]['frameCount']-1);byte(ACTOR+0x106,clips[index]['frameCount']);byte(ACTOR+0x100,1);byte(ACTOR+0xf8,0);byte(ACTOR+0x107,0);w(ACTOR+0x108,65536)
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop();return
  if a==0x8001185c:anim(reg('A1'));calls.append(dict(type='animation',index=reg('A1')));ret();return
  if a==0x8001398c:ret(int(held));return
  if a==0x8004e84c:ret(0);return
  if a==0x800526b4:
   calls.append(dict(type='sound',alias=reg('A0'),volume=(reg('A1')+2**31)%2**32-2**31,pitch=(reg('A2')+2**31)%2**32-2**31));ret();return
  if 0x800211ec<=reg('RA')<0x8002204c and not 0x80021110<=a<0x8002204c:
   calls.append(dict(type='output',address=hex(a),args=[reg('A'+str(i)) for i in range(4)]));ret()
 u.hook_add(UC_HOOK_CODE,hook);w(0x800d6268,BASE);w(ACTOR+0x1270,BASE+root);w(ACTOR+0x195c,1);w(ACTOR+0x150c,1);w(ACTOR+0x126c,1);anim(14);rows=[]
 for frame,held in [(0,True),(4,True),(5,True),(13,True),(24,True),(24,False),(0,False)]:
  calls.clear();h(ACTOR+0xf4,frame)
  for name,value in dict(GP=GP,A0=ACTOR,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  u.emu_start(0x800211ec,0,count=30000);assert reg('PC')==STOP,(root,hex(reg('PC')))
  rows.append(dict(frame=frame,held=held,cursor=r(ACTOR+0x1270)-BASE,clip=struct.unpack('<H',u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0],doing=bool(r(ACTOR+0x150c)),active=bool(r(ACTOR+0x126c)),calls=calls.copy()))
  if not r(ACTOR+0x126c):break
 return dict(root=root,steps=rows)
if __name__=='__main__':
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),tricksSha256=hashlib.sha256(script).hexdigest(),routine='0x800211ec',method=__doc__,cases=[capture(i) for i in [21548,21604,21718,22047,24172,24791,27144]])
 (REPO/'tests/retail-air-script-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
