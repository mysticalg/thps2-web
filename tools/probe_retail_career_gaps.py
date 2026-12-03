"""Execute retail career gap bookkeeping and PANEL landing name matching.

Existing-goal queries/goal-award calls and UI message outputs are controlled
boundaries. Native map/type lookup, bitsets, replacement commits, substring
matching and pending-pointer clearing execute without replacement.
"""
from probe_retail_air_scripts import *
PANEL=ACTOR+0x164;NAMES=0x80170000;TABLE=0x800bc52c
definitions=json.loads((REPO/'dist/assets/school-ii-interactions.json').read_text())['definitions']
by_id={r['id']:int(r['address'],16) for r in definitions};by_ptr={v:k for k,v in by_id.items()}
def capture(requests,game=1,editor=0,goals=(),profile='school-ii'):
 definitions=json.loads((REPO/'dist/assets/school-ii-interactions.json').read_text())['definitions'] if profile=='school-ii' else json.loads((REPO/'dist/assets/interactions.json').read_text())['gapDefinitions'] if profile=='hangar' else json.loads((REPO/'dist/assets'/(profile+'-gaps.json')).read_text())['definitions']
 by_id={r['id']:int(r['address'],16) if 'address' in r else load+r['executableOffset']-2048 for r in definitions};by_ptr={v:k for k,v in by_id.items()};level=json.loads((REPO/'dist/assets/level-career.json').read_text())['maps'][profile]['retailIndex']
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);completed=set(goals);calls=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(a):return struct.unpack('<I',u.mem_read(a&0x1fffffff,4))[0]
 def reg(n):return u.reg_read(globals()['UC_MIPS_REG_'+n])
 def ret(v=0):u.reg_write(UC_MIPS_REG_V0,v);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 def hook(u,a,size,unused):
  if a in [STOP,0x80066328,0x800653d8]:u.emu_stop()
  elif a==0x8002461c:ret(int(reg('A0') in completed))
  elif a==0x80024524:calls.append(reg('A0'));completed.add(reg('A0'));ret()
  elif a==0x800244c4:ret(7) # UI-only goal descriptor lookup
  elif a in [0x8009b8cc,0x80034ea8]:ret()
 u.hook_add(UC_HOOK_CODE,hook);w(0x800d70a8,TABLE);w(0x800d64ec,ACTOR);w(0x800d6270,level);w(0x800d626c,game);w(0x800d7490,editor);w(GP+0x424,sum(r.get('flags',r.get('metadata',0))>>16==1 for r in definitions));w(GP+0x428,sum(r.get('flags',r.get('metadata',0))>>16==2 for r in definitions));w(GP+0x43c,0);w(GP+0x440,0);w(PANEL,ACTOR)
 generic_base=0x800bbc1c+level*12;u.mem_write(generic_base&0x1fffffff,b'\0'*12)
 def call(address,**args):
  for name,value in dict(GP=GP,SP=0x801f0000,RA=STOP,**args).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  u.emu_start(address,0,count=500000);assert reg('PC') in [STOP,0x80066328,0x800653d8],hex(reg('PC'));return reg('V0')
 indices={gid:call(0x80024958,A0=ptr) for gid,ptr in by_id.items()};rows=[]
 for request in requests:
  calls.clear();kind=request['op']
  if kind=='record':call(0x80024c90,A0=by_id[request['gap']])
  elif kind=='bank':
   names=request.get('names',[]);w(PANEL+0xf8c,len(names))
   for i,name in enumerate(names):ptr=NAMES+i*128;u.mem_write(ptr&0x1fffffff,name.encode('latin1')+b'\0');w(PANEL+0x7bc+i*40,ptr)
   call(0x80066230,S3=PANEL)
  elif kind=='clear':w(ACTOR+0x195c,request.get('state',0));w(ACTOR+0x1678,request.get('manual',0));call(0x800653a4,A0=ACTOR)
  else:raise ValueError(request)
  generic=[gid for gid,index in indices.items() if r(generic_base+4*(index//32))&(1<<(index%32))]
  rows.append(dict(input=request,groupMask=r(GP+0x43c),trickMask=r(GP+0x440),pendingGroup=by_ptr.get(r(ACTOR+0x18cc)),pendingTrick=by_ptr.get(r(ACTOR+0x18c8)),generic=generic,goals=sorted(completed),awards=calls.copy()))
 return dict(profile=profile,game=game,editor=editor,initialGoals=list(goals),steps=rows)
if __name__=='__main__':
 cases=[]
 for game in [0,1,2,3,4]:
  for editor in [0,1]:cases.append(capture([dict(op='record',gap=3400),dict(op='record',gap=3409),dict(op='record',gap=3304),dict(op='bank',names=['Kickflip']),dict(op='record',gap=3412),dict(op='bank')],game,editor))
 for goals in [(),(2,),(5,),(2,5)]:cases.append(capture([dict(op='record',gap=3400),dict(op='record',gap=3409),dict(op='record',gap=3412),dict(op='record',gap=3304),dict(op='bank',names=['Kickflip']),dict(op='record',gap=3304),dict(op='bank',names=['Kickflip'])],goals=goals))
 for names in [[],['Heelflip'],['Kickflip'],['KICKFLIP'],['kickflip'],['Varial Kickflip'],['Kickflip To Indy'],['Kick Flip'],['Flipkick'],['Not a kickflip'],['x']*49+['Kickflip']]:cases.append(capture([dict(op='record',gap=3304),dict(op='bank',names=names)]))
 for state in range(9):
  for manual in [0,1]:cases.append(capture([dict(op='record',gap=3400),dict(op='record',gap=3409),dict(op='record',gap=3304),dict(op='clear',state=state,manual=manual),dict(op='bank',names=['Kickflip'])]))
 cases.append(capture([dict(op='record',gap=g) for g in [3400,3400,3409,3409,3412,3412]]+[dict(op='bank')]))
 for name in ['Nosegrind','BS Nosegrind','FS Fakie Nosegrind','Nose Grind','50-50','Nosegrind To Pivot']:
  cases.append(capture([dict(op='record',gap=2701),dict(op='bank'),dict(op='record',gap=2709),dict(op='bank'),dict(op='record',gap=2710),dict(op='bank'),dict(op='record',gap=2702),dict(op='bank',names=[name])],profile='hangar'))
 for state in [0,4,5]:
  for manual in [0,1]:cases.append(capture([dict(op='record',gap=2701),dict(op='record',gap=2709),dict(op='record',gap=2702),dict(op='clear',state=state,manual=manual),dict(op='bank',names=['Nosegrind'])],profile='hangar'))
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),method=__doc__,routines=['0x80024c90 / 0x80024bb8 / 0x80024d9c','0x80066230..0x80066328','0x800653a4..0x800653d8','0x8006e4bc'],cases=cases)
 (REPO/'tests/retail-career-gap-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Executed',sum(len(c['steps']) for c in cases),'retail career gap operations')
