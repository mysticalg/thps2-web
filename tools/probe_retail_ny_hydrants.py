"""Execute NY hydrant AI words, retail goal-counter and radial audio envelope.

Node/voice dispatch, career query/award and HUD text are output boundaries.
Spatial execution stops before camera GTE/stereo work; only the native radial
volume (and its complete near/far returns) is compared. No GPU/game emulation.
"""
from probe_retail_school_environment import *
DATA=json.loads((REPO/'dist/assets/ny-hydrants.json').read_text());PLAYER=0x80170000

def actor(spec,frames):
 u=machine();calls=[]
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def hook(u,a,size,unused):
  if a==0x80047cc0:u.emu_stop()
  elif a==0x800526b4:calls.append(dict(type='sound',alias=u.reg_read(UC_MIPS_REG_A0),volume=u.reg_read(UC_MIPS_REG_A1),pitch=u.reg_read(UC_MIPS_REG_A2)));ret()
  elif a==0x80052a5c:calls.append(dict(type='loop',alias=u.reg_read(UC_MIPS_REG_A0),pitch=u.reg_read(UC_MIPS_REG_A2),position=list(struct.unpack('<3i',u.mem_read((u.reg_read(UC_MIPS_REG_A1))&0x1fffffff,12)))));ret(1)
  elif a==0x8004bb90:calls.append(dict(type='pulse',node=u.reg_read(UC_MIPS_REG_A0)));ret()
  elif a==0x80065534:calls.append(dict(type='counter',kind=4));ret()
  elif a in [0x8002461c,0x8006198c]:ret()
 u.hook_add(UC_HOOK_CODE,hook);u.mem_write(BASE&0x1fffffff,struct.pack('<'+'H'*len(spec['words']),*spec['words']));w(u,ACTOR+0x48,VTABLE);w(u,VTABLE+0x24,0x80047f1c);w(u,VTABLE+0x10,0x800463a0);w(u,ACTOR+0x178,BASE);u.mem_write((ACTOR+0x168)&0x1fffffff,b'\1');h(u,ACTOR+0xb0,spec['node']);w(u,0x800d626c,1);w(u,0x800d71cc,100)
 pos=spec['position'];u.mem_write((ACTOR+4)&0x1fffffff,struct.pack('<3i',pos[0]*4096,-pos[1]*4096,pos[2]*4096));w(u,0x800d706c,0x80164000);w(u,0x80164000+spec['node']*4,0x80166000);u.mem_write(0x166006,struct.pack('<'+'H'*(len(spec['links'])+1),len(spec['links']),*spec['links']));rows=[]
 for frame in range(frames):
  calls.clear();registers(u,S3=ACTOR);u.emu_start(0x80047c3c,0,count=15000);assert u.reg_read(UC_MIPS_REG_PC)==0x80047cc0
  rows.append(dict(frame=frame,cursor=(r(u,ACTOR+0x178)-BASE)//2,wait=struct.unpack('<H',u.mem_read((ACTOR+0x1bc)&0x1fffffff,2))[0],active=bool(u.mem_read((ACTOR+0x168)&0x1fffffff,1)[0]),interval=r(u,ACTOR+0x1e8),calls=calls.copy()))
 return dict(node=spec['node'],words=spec['words'],frames=rows)

def counter(count,game=1,got=0,playback=0,slot=4):
 u=machine();calls=[]
 def ret(value=0):u.reg_write(UC_MIPS_REG_V0,value&0xffffffff);u.reg_write(UC_MIPS_REG_PC,u.reg_read(UC_MIPS_REG_RA))
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x8002461c:assert u.reg_read(UC_MIPS_REG_A0)==4;ret(got)
  elif a==0x8006198c:ret(playback)
  elif a==0x800244c4:assert u.reg_read(UC_MIPS_REG_A0)==4;ret(slot)
  elif a==0x80024524:calls.append(u.reg_read(UC_MIPS_REG_A0));ret()
  elif a in [0x8009b8cc,0x80034e58,0x80034ea8]:ret()
 u.hook_add(UC_HOOK_CODE,hook);w(u,0x800d626c,game);w(u,0x800d6270,3);w(u,0x800d67e0,PLAYER);w(u,PLAYER+0x1240,count);words=[0x42c0,0,0x4100];u.mem_write(BASE&0x1fffffff,struct.pack('<3H',*words));w(u,ACTOR+0x178,BASE);registers(u,A0=ACTOR,A1=0x42c0);w(u,ACTOR+0x178,BASE+2);u.emu_start(0x80046560,0,count=15000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
 return dict(count=count,game=game,got=got,playback=playback,slot=slot,result=r(u,PLAYER+0x1240),awards=calls)

def envelope(source,listener,far):
 u=machine();end=[0]
 def hook(u,a,size,unused):
  if a in [STOP,0x8004f990]:end[0]=a;u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook);u.mem_write(ITEM&0x1fffffff,struct.pack('<3i',*[round(v*4096) for v in source]));w(u,0x800d7ca0,0);u.mem_write(0xc1af0,struct.pack('<3i',*listener));registers(u,A0=ITEM,A1=far>>3,A2=far);u.emu_start(0x8004f8b8,0,count=15000);assert end[0]
 level=u.reg_read(UC_MIPS_REG_S0) if end[0]==0x8004f990 else u.reg_read(UC_MIPS_REG_V0)&4095
 return dict(source=source,listener=listener,far=far,level=level)

if __name__=='__main__':
 actors=[actor(s,14) for s in DATA['scripts']];counters=[counter(c,g,got,p,slot) for c in [0,1,2,3,98] for g,got,p,slot in [(1,0,0,4),(2,0,0,4),(1,1,0,4),(1,0,1,4),(1,0,0,-1)]]
 positions=[[0,0,0],[512,0,0],[513,0,0],[1000,0,0],[4095,0,0],[4096,0,0],[10000,0,0],[300,400,500],[-400,-300,-200],[123.25,45.5,-24.75]];levels=[envelope(p,c,4096) for p in positions for c in [[0,0,0],[10,-20,30]]]
 out=dict(method=__doc__,sourceSha256=DATA['sourceSha256'],retailExeSha256=hashlib.sha256(d).hexdigest(),routines=['0x80047c3c..0x80047cc0','0x80047f1c','0x80046560','0x80065534','0x8004f8b8..0x8004f990','0x8004ebc4'],actors=actors,counters=counters,envelopes=levels)
 (REPO/'tests/retail-ny-hydrants-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print('Executed',sum(len(s['frames']) for s in actors),'AI ticks;',len(counters),'counter cases;',len(levels),'audio envelopes')
