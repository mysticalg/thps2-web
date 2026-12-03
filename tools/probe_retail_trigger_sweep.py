"""Execute retail CheckForTriggers and its integer normalization/vector code.

GTE register, SQR and leading-zero arithmetic is supplied explicitly. Scene
line initialization/query and command collision/execute resets are captured
boundaries. No original geometry/frame scheduler or GPU executes here.
"""
from probe_retail_school_environment import *
REGS=[globals()['UC_MIPS_REG_'+str(i)] for i in range(32)]
signed=lambda v:(v+2**31)%2**32-2**31

def capture(first,last,index=0):
 u=machine();calls=[];g=[0]*32
 def ret():u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def vector(a):return list(struct.unpack('<3i',u.mem_read(a&0x1fffffff,12)))
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop();return
  if a==0x8008afac:calls.append(dict(type='line-init',start=vector(u.reg_read(UC_MIPS_REG_A0)),end=vector(u.reg_read(UC_MIPS_REG_A0)+12)));ret();return
  if a in [0x8004b1b8,0x8004b1f0]:calls.append(dict(type='reset-collision' if a==0x8004b1b8 else 'reset-executed',player=u.reg_read(UC_MIPS_REG_A0)));ret();return
  if a==0x8008fb4c:
   p=u.reg_read(UC_MIPS_REG_A0);calls.append(dict(type='query',start=vector(p),end=vector(p+12),record=u.mem_read((p+0x88)&0x1fffffff,1)[0],mask=u.reg_read(UC_MIPS_REG_A1),player=r(u,0x800d67d4)));ret();return
  word=struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0];op=word>>26;rt=word>>16&31;rs=word>>21&31;rd=word>>11&31
  if op not in [0x12,0x32,0x3a]:return
  if op in [0x32,0x3a]:
   address=(u.reg_read(REGS[rs])+((word&65535)^32768)-32768)&0x1fffffff
   if op==0x32:
    g[rt]=struct.unpack('<i',u.mem_read(address,4))[0]
    if 9<=rt<=11:g[rt]=(g[rt]+32768)%65536-32768
   else:w(u,address,g[rt])
  elif rs==4:
   g[rd]=signed(u.reg_read(REGS[rt]))
   if rd==30:
    v=g[rd] if g[rd]>=0 else (~g[rd])&0xffffffff;g[31]=32-v.bit_length()
  elif rs==0:u.reg_write(REGS[rt],g[rd]&0xffffffff)
  elif rs>=16 and word&63==0x28:
   for i,v in enumerate(g[9:12]):g[25+i]=signed(v*v);g[9+i]=min(32767,max(-32768,v*v))
  else:raise RuntimeError('Unhandled GTE '+hex(word)+' at '+hex(a))
  u.reg_write(UC_MIPS_REG_PC,a+4)
 u.hook_add(UC_HOOK_CODE,hook);u.mem_write((ACTOR+0xbc)&0x1fffffff,struct.pack('<3i',*first));u.mem_write((ACTOR+4)&0x1fffffff,struct.pack('<3i',*last));w(u,ACTOR+0x1568,index);registers(u,A0=ACTOR);u.emu_start(0x8001e9f4,0,count=20000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 for c in calls:
  if 'player' in c and c['type']=='query':assert c['player']==ACTOR;c['player']='actor'
 return dict(first=first,last=last,index=index,calls=calls,currentPlayer=r(u,0x800d67d4))

if __name__=='__main__':
 starts=[[0,0,0],[120*4096,-80*4096,-350*4096]];deltas=[[0,0,0],[1,0,0],[-1,0,0],[2048,0,0],[-2048,0,0],[4096,0,0],[0,4096,0],[0,-4096,0],[0,0,4096],[3*4096,4*4096,0],[-3*4096,-4*4096,0],[8*4096,4*4096,-13*4096],[17001,-4921,18791],[200*4096,12*4096,-77*4096],[32767*4096,0,0],[32768*4096,0,0]]
 cases=[capture(p,[p[i]+d[i] for i in range(3)],index) for p in starts for d in deltas for index in [0,1]]
 out=dict(method=__doc__,retailExeSha256=hashlib.sha256(d).hexdigest(),routines=['0x8001e9f4','0x8004e934','0x80055614','0x8005566c'],cases=cases)
 (REPO/'tests/retail-trigger-sweep-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print('Executed',len(cases),'retail trigger movement probes')
