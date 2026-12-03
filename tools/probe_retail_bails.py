"""Execute retail bail selection and UpdateScript with controlled frame/physics inputs.

Original table lookup, bytecode, board masks and SeedRnd/Rnd execute. Model
starts, matrix/FRU updates, supplied unit-vector normalization, SFX, vibration,
dust and blood are captured boundaries. Supplied
animation frames, movement state and speed isolate script behavior; this is
not a native animation clock, collision/scene scheduler or rendered replay.
"""
from probe_retail_character_stats import *
BASE=0x80160000;PAD=0x80150000
SCRIPT=(ROOT/'outputs/thps2-research/extracted/assets/tricks.bin').read_bytes()
BANK=json.loads((REPO/'dist/assets/bail-scripts.json').read_text(encoding='utf-8'))
CLIPS={c['index']:c for c in json.loads((REPO/'dist/assets/animations-all.json').read_text(encoding='utf-8'))['clips']}
MAPPING=json.loads((REPO/'dist/assets/animations.json').read_text(encoding='utf-8'))['modelToAnimationBone']
class BailProbe(Probe):
 def __init__(self,mirrored=False,seed=0):
  super().__init__('hawk');self.calls=[];self.lzc=0;self.w(0x800d6268,BASE);self.w(0x800d64c8,BASE+BANK['tableOffset']);self.u.mem_write(BASE&0x1fffffff,SCRIPT)
  self.w(ACTOR+0x1570,PAD);self.w(ACTOR+0xd8,2*int(mirrored));self.w(ACTOR+0x1808,1);self.w(ACTOR+0x195c,1)
  self.u.mem_write((ACTOR+0x14c)&0x1fffffff,bytes(MAPPING));self.run(0x8003b274,0x800690d0,S4=ACTOR);self.run(0x8004e828,A0=seed);self.anim(14)
  for off,v in [(0x1998,0),(0x199c,0),(0x19a0,4096),(0x19a4,4096),(0x19a8,0),(0x19ac,0)]:self.w(ACTOR+off,v)
 def h(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<H',v&65535))
 def byte(self,a,v):self.u.mem_write(a&0x1fffffff,bytes([v&255]))
 def reg(self,n):return self.u.reg_read(globals()['UC_MIPS_REG_'+n])
 def ret(self,v=0):self.u.reg_write(UC_MIPS_REG_V0,v&0xffffffff);self.u.reg_write(UC_MIPS_REG_PC,self.reg('RA'))
 def anim(self,index,start=0,end=None):
  count=CLIPS[index]['frameCount'];self.h(ACTOR+0xf6,index);self.h(ACTOR+0xf4,start);self.h(ACTOR+0x112,start);self.byte(ACTOR+0x101,count-1 if end is None else end);self.byte(ACTOR+0x106,count);self.byte(ACTOR+0x100,1);self.byte(ACTOR+0xf8,0);self.byte(ACTOR+0x107,0);self.w(ACTOR+0x108,65536)
 def hook(self,u,a,size,unused):
  if a==0x8009adc8:self.lzc=self.reg('A0');u.reg_write(UC_MIPS_REG_PC,a+4)
  elif a==0x8009add4:
   value=self.lzc if self.lzc<0x80000000 else (~self.lzc)&0xffffffff;u.reg_write(UC_MIPS_REG_T0,32-value.bit_length());u.reg_write(UC_MIPS_REG_PC,a+4)
  elif a in [0x8001185c,0x8001197c]:
   index=self.reg('A1');self.anim(index,self.reg('A2') if a==0x8001197c else 0,self.reg('A3') if a==0x8001197c else None);self.calls.append(dict(type='animation',value=index));self.ret()
  elif a==0x800526b4:self.calls.append(dict(type='sound',alias=self.reg('A0'),volume=(self.reg('A1')+2**31)%2**32-2**31,pitch=(self.reg('A2')+2**31)%2**32-2**31));self.ret()
  elif a in [0x80011460,0x8006d170,0x800497b8]:
   self.calls.append(dict(type={0x80011460:'vibration',0x8006d170:'dust',0x800497b8:'blood'}[a],args=[self.reg('A'+str(i)) for i in range(1,4)]));self.ret()
  elif a in [0x8009b508,0x8009b168,0x8001db0c,0x8008f1c4]:self.ret()
  else:super().hook(u,a,size,unused)
 def snapshot(self):
  return dict(cursor=(self.r(ACTOR+0x1270)&0xffffffff)-BASE,clip=struct.unpack('<H',self.u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0],frame=struct.unpack('<h',self.u.mem_read((ACTOR+0xf4)&0x1fffffff,2))[0],active=bool(self.r(ACTOR+0x126c)),doing=bool(self.r(ACTOR+0x150c)),boardHidden=bool(self.r(ACTOR+0x144)&(1<<16)),frozen=struct.unpack('<H',self.u.mem_read((ACTOR+0x1508)&0x1fffffff,2))[0],friction=self.r(ACTOR+0x14b4),gravity=struct.unpack('<h',self.u.mem_read((ACTOR+0x1298)&0x1fffffff,2))[0],bailing=bool(self.r(ACTOR+0x1808)),mirrored=bool(self.r(ACTOR+0xd8)&2),velocity=[self.r(ACTOR+0x4c+i*4) for i in range(3)],position=[self.r(ACTOR+4+i*4) for i in range(3)],rng=[self.r(GP+0x5f48+i*4) for i in range(3)],rate=self.r(ACTOR+0x108),calls=self.calls.copy())
def main():
 recovery=[]
 for crouched in [False,True]:
  for push in [False,True]:
   p=BailProbe();p.w(ACTOR+0x167c,int(crouched));p.byte(PAD+0x10,int(push));p.u.mem_write((BASE+65536)&0x1fffffff,bytes([49,7]));p.run(0x800132e8,A0=ACTOR,A1=BASE+65536);p.calls=[];p.run(0x800211ec,A0=ACTOR)
   recovery.append(dict(crouched=crouched,push=push,clip=p.snapshot()['clip'],lockout=p.r(ACTOR+0x17d0),bailing=p.snapshot()['bailing'],velocity=p.snapshot()['velocity'],boardHidden=p.snapshot()['boardHidden']))
 friction=[]
 for state in [0,1,2]:
  for limit in [0,1]:
   for factor in [0,4,12,32]:
    for scale in [128,256]:
     for velocity in [[100003,-30001,-70003],[-100003,30001,70003],[1,-1,-1]]:
      p=BailProbe();p.w(ACTOR+0x195c,state);p.w(ACTOR+0x1804,limit);p.w(ACTOR+0x14b4,factor);p.w(0x800d6468,scale)
      for i,v in enumerate(velocity):p.w(ACTOR+0x4c+i*4,v)
      p.run(0x8001eb3c,0x8001ec28,A0=ACTOR);friction.append(dict(input=dict(state=state,limit=limit,friction=factor,timeScale=scale,velocity=velocity),velocity=[p.r(ACTOR+0x4c+i*4) for i in range(3)]))
 selectors=[]
 for requested in range(22):
  for velocity in [[0,0,v] for v in [0,65536,184256,184319,184320,184384,200000,-200000]]+[[120000,120000,120000]]:
   p=BailProbe()
   for i,v in enumerate(velocity):p.w(ACTOR+0x4c+i*4,v)
   p.run(0x80011a90,0x800132e8,S0=ACTOR,S1=requested);selectors.append(dict(requested=requested,velocity=velocity,index=p.reg('S1'),root=p.reg('A1')-BASE))
 cases=[]
 for root in BANK['roots']:
  for mirrored in [False,True]:
   for pattern in ['ground-slow','air-fast']:
    seed=12345 if mirrored else 0;p=BailProbe(mirrored,seed);p.w(ACTOR+0x1298,100);p.run(0x800132e8,A0=ACTOR,A1=BASE+root);rows=[]
    for tick in range(240):
     clip=struct.unpack('<H',p.u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0];oldFrame=struct.unpack('<h',p.u.mem_read((ACTOR+0xf4)&0x1fffffff,2))[0];frame=min(CLIPS[clip]['frameCount']-1,oldFrame+(tick>0));state=1 if pattern=='air-fast' and tick<12 else 0;speed=70 if pattern=='air-fast' and tick<80 else 20 if tick<80 else 0
     p.h(ACTOR+0xf4,frame);p.w(ACTOR+0x195c,state)
     for i,v in enumerate([0,0,speed*4096]):p.w(ACTOR+0x4c+i*4,v)
     p.calls=[]
     try:p.run(0x800211ec,A0=ACTOR)
     except Exception as error:raise RuntimeError((root,mirrored,pattern,tick,hex(p.reg('PC')))) from error
     rows.append(dict(input=dict(frame=frame,state=state,speed=speed),**p.snapshot()))
     if not p.r(ACTOR+0x126c):break
    assert not p.r(ACTOR+0x126c),(root,mirrored,pattern,rows[-1]);cases.append(dict(root=root,mirrored=mirrored,seed=seed,pattern=pattern,steps=rows))
 out=dict(method=__doc__,retailExeSha256=DIGEST,tricksSha256=BANK['sha256'],routines=dict(selector='0x80011a90..0x800132e8',script='0x800211ec',friction='0x8001eb3c..0x8001ec28',boardLookup='0x8003b274..0x800690d0',boardOff='0x80048154',boardOn='0x80048188'),selectors=selectors,cases=cases,friction=friction,recovery=recovery)
 (REPO/'tests/retail-bail-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(json.dumps(dict(selectors=len(selectors),cases=len(cases),steps=sum(len(c['steps']) for c in cases))))
if __name__=='__main__':main()
