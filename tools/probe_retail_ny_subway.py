"""Execute NY token script AI and retail rail initial-active/enable kernels.

Scene scheduling and pulse dispatch into the remaining level are controlled boundaries.
Signals are bit inputs sampled once per native AI tick, not immediate calls.
"""
from probe_retail_school_environment import *
SPEC=json.loads((REPO/'dist/assets/ny-subway.json').read_text())

def capture(signals,frames,initial=0):
 u=machine();calls=[]
 def ret():u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def hook(u,a,size,unused):
  if a==0x80047cc0:u.emu_stop()
  elif a==0x8004bb90:calls.append(dict(type='pulse',node=u.reg_read(UC_MIPS_REG_A0)));ret()
 u.hook_add(UC_HOOK_CODE,hook);words=SPEC['script']['words'];u.mem_write(BASE&0x1fffffff,struct.pack('<'+'H'*len(words),*words));w(u,ACTOR+0x48,VTABLE);w(u,VTABLE+0x24,0x80046560);w(u,VTABLE+0x2c,0x800477ec);w(u,VTABLE+0x10,0x800463a0);w(u,ACTOR+0x178,BASE)
 w(u,0x800d706c,0x80164000);w(u,0x80164000+333*4,0x80165000);h(u,ACTOR+0xb0,333);u.mem_write(0x165006,struct.pack('<5H',4,*SPEC['script']['links']))
 # Execute GetVariable for V_INPUT_SIGNAL in the retail CBaddy vtable.
 u.mem_write((ACTOR+0x168)&0x1fffffff,b'\1');u.mem_write((ACTOR+0x16c)&0x1fffffff,bytes([initial]));rows=[]
 for frame in range(frames):
  calls.clear();h(u,ACTOR+0x68,int(frame in signals));registers(u,S3=ACTOR);u.emu_start(0x80047c3c,0,count=15000);assert u.reg_read(UC_MIPS_REG_PC)==0x80047cc0,(frame,hex(u.reg_read(UC_MIPS_REG_PC)))
  rows.append(dict(frame=frame,signal=frame in signals,cursor=(r(u,ACTOR+0x178)-BASE)//2,wait=struct.unpack('<H',u.mem_read((ACTOR+0x1bc)&0x1fffffff,2))[0],active=bool(u.mem_read((ACTOR+0x168)&0x1fffffff,1)[0]),count=u.mem_read((ACTOR+0x16c)&0x1fffffff,1)[0],calls=calls.copy()))
 return dict(signals=signals,initial=initial,frames=rows)

def rail_initial(flags):
 u=machine();u.hook_add(UC_HOOK_CODE,lambda u,a,s,x:u.emu_stop() if a==0x80057844 else None);registers(u,S1=ITEM,V0=flags);u.emu_start(0x80057810,0,count=30);assert u.reg_read(UC_MIPS_REG_PC)==0x80057844
 return dict(flags=flags,active=u.mem_read((ITEM+4)&0x1fffffff,1)[0])

def rail_enable(node,enabled):
 u=machine();u.hook_add(UC_HOOK_CODE,lambda u,a,s,x:u.emu_stop() if a==STOP else None);w(u,GP+0x4b14,ITEM);h(u,ITEM+6,node);registers(u,A0=node,A1=enabled);u.emu_start(0x80057304,0,count=1000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 return dict(node=node,enabled=enabled,active=u.mem_read((ITEM+4)&0x1fffffff,1)[0])

if __name__=='__main__':
 cases=[capture([],12),capture([1,4,7,10],15),capture([0,3,6,9,12],18),capture([0,1,2,3,4,5],10),capture([0,2],6,255)]
 out=dict(method=__doc__,retailExeSha256=hashlib.sha256(d).hexdigest(),sourceSha256=SPEC['sourceSha256'],routines=['0x80047c3c..0x80047cc0','0x800464a0','0x80046560','0x800477ec','0x800463a0','0x800463ec','0x8004bd5c','0x80057810..0x80057844','0x80057304'],railInitial=[rail_initial(f) for f in [0,1,2,64,65,66,0x8001,0x8041]],railEnable=[rail_enable(n,e) for n in [719,965] for e in [0,1]],cases=cases)
 (REPO/'tests/retail-ny-subway-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print('Executed',sum(len(c['frames']) for c in cases),'NY signal AI ticks')
