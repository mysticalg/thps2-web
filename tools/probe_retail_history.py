"""Execute retail history routines and bail rollback; score/highlight are isolated boundaries."""
from probe_retail_air_scripts import *
NAME=0x80170000
PANEL=0x80150000
def scenario(requests):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
 def hook(u,a,s,x):
  if a==STOP:u.emu_stop()
  elif a in [0x80064b60,0x8005f240]:u.reg_write(UC_MIPS_REG_V0,0);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA)) # score/highlight boundaries; history path executes
 u.hook_add(UC_HOOK_CODE,hook)
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def call(address,a0,a1=0,a2=0):
  for name,value in dict(A0=a0,A1=a1,A2=a2,SP=0x801f0000,RA=STOP,GP=GP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  u.emu_start(address,0,count=100000);assert u.reg_read(UC_MIPS_REG_PC)==STOP;return u.reg_read(UC_MIPS_REG_V0)
 rows=[]
 for request in requests:
  if request.get('reset'):call(0x800487d4,ACTOR);rows.append(dict(input=request));continue
  if 'bail' in request:
   w(PANEL,ACTOR);w(PANEL+0xf8c,len(request['bail']));w(0x800d626c,request.get('game',3))
   for i,entry in enumerate(request['bail']):
    pointer=NAME+256*i;u.mem_write(pointer&0x1fffffff,entry['name'].encode('latin1')+b'\0');at=PANEL+0x7bc+40*i;w(at,pointer);w(at+12,entry.get('seed',0)//2);w(at+28,entry.get('seed',0)&1)
   call(0x800663a4,PANEL);rows.append(dict(input=request,queueAfter=struct.unpack('<I',u.mem_read((PANEL+0xf8c)&0x1fffffff,4))[0]));continue
  name=request['name'];seed=request.get('seed',0);u.mem_write(NAME&0x1fffffff,name.encode('latin1')+b'\0');checksum=call(0x80048720,NAME,seed)
  count=call(0x800487dc,ACTOR,NAME,seed);used=struct.unpack('<I',u.mem_read((ACTOR+0x1ab8)&0x1fffffff,4))[0];rows.append(dict(input=request,checksum=checksum,count=count,used=used))
 used=struct.unpack('<I',u.mem_read((ACTOR+0x1ab8)&0x1fffffff,4))[0];entries=[]
 for i in range(used):
  raw=u.mem_read((ACTOR+0x1abc+8*i)&0x1fffffff,8);entries.append(dict(checksum=struct.unpack_from('<I',raw)[0],count=struct.unpack_from('<H',raw,4)[0]))
 return dict(rows=rows,entries=entries)
if __name__=='__main__':
 basic=[dict(name='Kickflip',seed=s) for s in [0,0,2,4,1,3,1]]+[dict(name='kickflip'),dict(reset=True),dict(name='Kickflip')]
 # Single-byte names guarantee distinct checksums before filling the table.
 capacity=[dict(name=chr(i)) for i in range(1,103)]+[dict(name=chr(1)),dict(name=chr(2)),dict(name=chr(103))]
 cases=[scenario(basic),scenario(capacity)]+[scenario([dict(name='Kickflip'),dict(name='Kickflip'),dict(bail=[dict(name='Kickflip')],game=g),dict(name='Kickflip')]) for g in [1,2,3,4]]
 (REPO/'tests/retail-history-evidence.json').write_text(json.dumps(dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routines=dict(checksum='0x80048720',add='0x800487dc',reset='0x800487d4',remove='0x8004888c',bail='0x800663a4'),method=__doc__,cases=cases),indent=2)+'\n');print('Executed',sum(len(c['rows']) for c in cases),'history requests')
