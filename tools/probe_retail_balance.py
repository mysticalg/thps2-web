"""Execute retail balance initializers, arithmetic/input kernels and RNG.

Actual GetCareerRecord/GetStat and SeedRnd/Rnd execute. Rail execution starts
after movement/heading work and stops before ledge-exit geometry/GTE; the bail
gate is captured there. Manual executes its full balance routine with hold,
end-manual, bail and animation bodies captured as output boundaries. This is
not native rail collision, VM scheduling, full scene RNG or a rendered run.
"""
from probe_retail_character_stats import *
PAD=0x80160000
FIELDS={'rail':dict(lean=0x1794,direction=0x1798,time=0x17a0,released=0x1790,cheese=0x179c),'manual':dict(lean=0x17b8,direction=0x17bc,time=0x17c4,released=0x17b4,cheese=0x17c8)}
class BalanceProbe(Probe):
 def __init__(self,key='hawk',special=False,switched=False,seed=0):
  super().__init__(key,special,switched);self.events=[];self.w(ACTOR+0x1570,PAD);self.run(0x8004e828,A0=seed)
 def ret(self,v=0):self.u.reg_write(UC_MIPS_REG_V0,v&0xffffffff);self.u.reg_write(UC_MIPS_REG_PC,self.u.reg_read(UC_MIPS_REG_RA))
 def hook(self,u,a,size,unused):
  if a==getattr(self,'end2',None):self.finished=True;u.emu_stop()
  elif a==0x80010a64:self.events.append(dict(type='hold',value=u.reg_read(UC_MIPS_REG_A1)));self.ret()
  elif a==0x800119f8:self.events.append(dict(type='bail',value=u.reg_read(UC_MIPS_REG_A1)));self.ret()
  elif a==0x80010b1c:self.events.append(dict(type='end-manual'));self.w(ACTOR+0x1678,0);self.ret()
  elif a==0x8001185c:self.events.append(dict(type='animation',value=u.reg_read(UC_MIPS_REG_A1)));self.ret()
  else:super().hook(u,a,size,unused)
 def random_state(self):return [self.r(GP+0x5f48+i*4) for i in range(3)]
 def state(self,kind):return {key:self.r(ACTOR+off) for key,off in FIELDS[kind].items()}
 def put(self,kind,state):
  for key,off in FIELDS[kind].items():self.w(ACTOR+off,state.get(key,0))
 def initial(self,kind,state,mode=1,same=False):
  self.put(kind,state);self.w(ACTOR+0x1678,mode)
  if kind=='manual':self.run(0x80019410,0x80019660,S1=ACTOR,V0=1)
  else:
   self.w(ACTOR+0x1740,1);self.w(ACTOR+0x173c,1 if same else 2);self.run(0x80012558,0x80055614,S3=ACTOR,A0=0xfffe7000)
  return self.state(kind)
 def tick(self,kind,cfg):
  self.events=[];self.w(0x800d6468,cfg.get('timeScale',256));self.w(0x800d63dc,cfg.get('frameDelta',4096));self.w(ACTOR+0x177c,cfg.get('flip',1));self.w(ACTOR+0x1678,cfg.get('mode',1));self.w(ACTOR+0x17a4,1);self.w(ACTOR+0x1274,0);self.w(ACTOR+0x17fc,0)
  for off,pressed in [(0x80,cfg.get('negative',False) if kind=='rail' else False),(0x90,cfg.get('positive',False) if kind=='rail' else False),(0xa0,cfg.get('negative',False) if kind=='manual' else False),(0xb0,cfg.get('positive',False) if kind=='manual' else False)]:self.u.mem_write((PAD+off)&0x1fffffff,bytes([int(pressed)]))
  self.u.mem_write((ACTOR+(0x1a45 if kind=='rail' else 0x1a46))&0x1fffffff,struct.pack('<b',cfg.get('axis',0)))
  if kind=='manual':self.run(0x8001700c,A0=ACTOR)
  else:
   # Actual state4 time increment, then the balance kernel after rail movement.
   self.run(0x8001ef48,0x8001ef70,S0=ACTOR,A1=0)
   self.end2=0x80016774;self.run(0x800160b8,0x80016430,S3=ACTOR);self.end2=None
   if self.u.reg_read(UC_MIPS_REG_PC)==0x80016430:self.events.append(dict(type='rail-overbalance'))
  return dict(state=self.state(kind),rng=self.random_state(),events=self.events.copy())

def main():
 rng=[]
 for seed in [0,1,12345,0x80000000,0xffffffff]:
  p=BalanceProbe(seed=seed);rows=[]
  for limit in [0,1,4,20,63,80]*4:rows.append(dict(limit=limit,value=p.run(0x8004e84c,A0=limit),state=p.random_state()))
  rng.append(dict(seed=seed,rows=rows))
 clocks=[]
 for delta in [0,1,2,4]:
  p=BalanceProbe();p.w(0x800d70cc,100+delta);p.w(GP+0x3d84,100);p.run(0x8003adb8,0x8003ade4);clocks.append(dict(vblankDelta=delta,frameDelta=p.r(0x800d63dc)))
 contexts=[]
 for character in profiles:
  for special in [False,True]:
   for switched in [False,True]:
    p=BalanceProbe(character,special,switched);stats=p.stats();initial=[];single=[]
    for kind,mode,same,state in [('manual',1,False,{}),('manual',2,False,{}),('manual',1,False,dict(lean=-1200,direction=-30,time=4096*70,cheese=2000)),('rail',1,False,dict(lean=300,direction=-40,time=4096*60)),('rail',1,True,dict(lean=-300,direction=40,time=4096*60))]:
     initial.append(dict(kind=kind,mode=mode,same=same,before=state,after=p.initial(kind,state,mode,same)))
    for kind in ['rail','manual']:
     configs=[{},dict(negative=True),dict(positive=True),dict(axis=-41),dict(axis=-40),dict(axis=40),dict(axis=41),dict(negative=True,positive=True),dict(timeScale=128,frameDelta=2048),dict(flip=-1,positive=True)]
     for i,cfg in enumerate(configs):
      state=dict(lean=(-1 if i%2 else 1)*300,direction=(-1 if i%3 else 1)*12,time=4096*10,released=int(i!=1),cheese=100)
      p=BalanceProbe(character,special,switched,seed=12345);p.put(kind,state);single.append(dict(kind=kind,before=state,input=cfg,after=p.tick(kind,cfg)))
     for mode in [1,2]:
      for lean in [-4001,-4000,4000,4001]:
       state=dict(lean=lean,direction=0,time=0,released=1,cheese=0);p=BalanceProbe(character,special,switched,seed=1);p.put(kind,state);cfg=dict(mode=mode);single.append(dict(kind=kind,before=state,input=cfg,after=p.tick(kind,cfg)))
    contexts.append(dict(character=character,special=special,switched=switched,railStat=stats[7],manualStat=stats[9],initial=initial,single=single))
 traces=[]
 for character in ['hawk','mullen','rowley']:
  for special in [False,True]:
   for switched in [False,True]:
    for kind,mode in [('rail',1),('manual',1),('manual',2)]:
     p=BalanceProbe(character,special,switched,seed=987654);initial=p.initial(kind,{},mode);rows=[]
     for frame in range(120):
      cfg=dict(mode=mode,axis=[0,-70,0,70][(frame//6)%4]);after=p.tick(kind,cfg);rows.append(dict(input=cfg,**after))
      if any(e['type'] in ['bail','end-manual','rail-overbalance'] for e in after['events']):break
     traces.append(dict(character=character,special=special,switched=switched,kind=kind,mode=mode,seed=987654,initial=initial,rows=rows))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routines=dict(randomSeed='0x8004e828',random='0x8004e84c',manualInitial='0x80019410..0x80019660',railInitial='0x80012558..0x80055614',manual='0x8001700c',rail='0x800160b8..0x80016430',clock='0x8003adb8..0x8003ade4'),clocks=clocks,rng=rng,contexts=contexts,traces=traces)
 (REPO/'tests/retail-balance-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
 print(json.dumps(dict(contexts=len(contexts),initializers=sum(len(c['initial']) for c in contexts),singleTicks=sum(len(c['single']) for c in contexts),traceTicks=sum(len(t['rows']) for t in traces))))
if __name__=='__main__':main()
