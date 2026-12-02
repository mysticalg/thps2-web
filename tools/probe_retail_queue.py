"""Execute retail trick insertion, history, spin runs, queue limit and score.

Actor spin counters/tallies are controlled inputs, not simulated movement.
Trick text/effect output is skipped after its real spin-slot refresh prefix.
No scoring, history, Get180s, queue insertion or grouping calls are replaced.
"""
from probe_retail_air_scripts import *
PANEL=ACTOR+0x164
NAME=0x80170000

def capture(requests):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(a):return struct.unpack('<i',u.mem_read(a&0x1fffffff,4))[0]
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x80065df8:u.reg_write(UC_MIPS_REG_PC,0x80065928) # bypass effects; execute spin-slot refresh
  elif a==0x80065ab0:u.reg_write(UC_MIPS_REG_PC,0x80065dc8) # text rendering begins here
 u.hook_add(UC_HOOK_CODE,hook);w(PANEL,ACTOR);w(ACTOR+0x1908,1);rows=[]
 def call(address,a0=PANEL,a1=0,a2=0,a3=0):
  for name,value in dict(A0=a0,A1=a1,A2=a2,A3=a3,SP=0x801f0000,RA=STOP,GP=GP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value&0xffffffff)
  w(0x801f0010,-1);u.emu_start(address,0,count=1000000);assert u.reg_read(UC_MIPS_REG_PC)==STOP,hex(u.reg_read(UC_MIPS_REG_PC));return u.reg_read(UC_MIPS_REG_V0)
 names={}
 for request in requests:
  for key,offset in dict(spins=0x1910,tally=0x190c,manual=0x1678,noSpin=0x1528,scoreBoost=0x19f0,state=0x195c,oldState=0x1964,perfect=0x191c,sloppy=0x1920).items():
   if key in request:w(ACTOR+offset,request[key])
  if 'name' in request:
   ptr=NAME+len(names)*128;names[ptr]=request['name'];u.mem_write(ptr&0x1fffffff,request['name'].encode('latin1')+b'\0');w(ACTOR+0xd8,2*request.get('switched',0));w(ACTOR+0x160,0)
   call(0x800109cc,ACTOR,ptr,request['points'],request.get('lock',0))
  elif request.get('refresh'):call(0x80065928)
  else:raise ValueError(request)
  entries=[]
  for i in range(r(PANEL+0xf8c)):
   at=PANEL+0x7bc+40*i;entries.append(dict(name=names[r(at)&0xffffffff],points=r(at+4),spins=r(at+12),lock=r(at+16),depreciate=bool(r(at+20)),count=r(at+24),switched=r(at+28)))
  groups=[call(0x80064850,PANEL,i) for i in range(len(entries))];display=[call(0x800647b8,PANEL,i) for i in range(len(entries))]
  rows.append(dict(input=request,entries=entries,groups=groups,display=display,base=call(0x8006491c),total=call(0x80064b60),spinCounter=r(ACTOR+0x1910),tally=r(ACTOR+0x190c)))
 return rows

if __name__=='__main__':
 cases=[]
 for lock in [0,1,2]:
  for previous in [0,1,2]:
   cases.append(capture([dict(name='Kickflip',points=101,lock=previous,spins=1),dict(name='Heelflip',points=137,lock=lock,spins=2,tally=1501),dict(refresh=True,spins=1),dict(name='Kickflip',points=-101,lock=0,spins=3,switched=1)]))
 for state in [0,1,2]:
  for spins in [0,1,2,5,7]:
   for tally in [-1501,-1500,0,1500,1501]:
    cases.append(capture([dict(name='Flip',points=151,spins=spins,state=state),dict(refresh=True,spins=spins),dict(name='Grind',points=123,lock=1,tally=tally),dict(name='Flip',points=151,spins=1,perfect=1,sloppy=1,scoreBoost=1)]))
 for manual in [0,1]:
  for no_spin in [0,1]:
   for tally in [-1501,1501]:
    for lock in [0,1]:
     cases.append(capture([dict(name='Flip',points=151),dict(name='Grind',points=123,lock=lock,spins=2,tally=tally,manual=manual,noSpin=no_spin)]))
 cases.append(capture([dict(name='Flip'+str(i%4),points=101+i,lock=i%3,spins=i%6,switched=i%2) for i in range(55)]))
 output=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),method=__doc__,routines=dict(trick='0x800109cc / 0x80065e54',spin='0x80010bf4',group='0x80064850',display='0x800647b8',refresh='0x80065928..0x80065ab0',score='0x8006491c / 0x80064b60'),cases=cases)
 (REPO/'tests/retail-queue-evidence.json').write_text(json.dumps(output,indent=2)+'\n');print('Executed',sum(len(c) for c in cases),'retail queue requests')
