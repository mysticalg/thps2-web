"""Execute retail lean-frame selection, interpolation and truck-squeak gates.

Actual14490/144f4/17674 code executes. RunAnim/RunAnim2/RunAnimRange model
callbacks supply clip/frame writes and record held/range requests; SFX calls
are recorded. No model loading, native animation clock, SPU voice allocator,
collision, matrices or whole-actor scheduler is emulated.
"""
from probe_retail_character_stats import *
PAD=0x80150000
CLIPS={c['index']:c for c in json.loads((REPO/'dist/assets/animations-all.json').read_text(encoding='utf-8'))['clips']}
class LeanProbe(Probe):
 def __init__(self):super().__init__('hawk');self.w(ACTOR+0x1570,PAD);self.calls=[]
 def reg(self,n):return self.u.reg_read(globals()['UC_MIPS_REG_'+n])
 def ret(self):self.u.reg_write(UC_MIPS_REG_PC,self.reg('RA'))
 def h(self,a,v):self.u.mem_write(a&0x1fffffff,struct.pack('<H',v&65535))
 def byte(self,a,v):self.u.mem_write(a&0x1fffffff,bytes([v&255]))
 def hook(self,u,a,size,unused):
  if a in [0x8001185c,0x80011910,0x8001197c]:
   clip=self.reg('A1');frame=0 if a==0x8001185c else (self.reg('A2')+2**31)%2**32-2**31;self.h(ACTOR+0xf6,clip);self.h(ACTOR+0xf4,frame)
   row=dict(type={0x8001185c:'start',0x80011910:'hold',0x8001197c:'range'}[a],clip=clip,frame=frame)
   if a!=0x8001185c:row['end']=(self.reg('A3')+2**31)%2**32-2**31
   if a==0x8001197c:row['loopFrom']=self.r(self.reg('SP')+16)
   self.calls.append(row);self.ret()
  elif a==0x800526b4:self.calls.append(dict(type='sound',alias=self.reg('A0'),volume=self.reg('A1'),pitch=self.reg('A2')));self.ret()
  else:super().hook(u,a,size,unused)
 def snapshot(self):return dict(clip=struct.unpack('<H',self.u.mem_read((ACTOR+0xf6)&0x1fffffff,2))[0],frame=struct.unpack('<h',self.u.mem_read((ACTOR+0xf4)&0x1fffffff,2))[0],squeaked=bool(self.r(ACTOR+0x1948)),calls=self.calls.copy())
 def tick(self,cfg):
  self.h(ACTOR+0xf6,cfg.get('clip',0));self.h(ACTOR+0xf4,cfg.get('frame',0));self.w(ACTOR+0x19ec,cfg.get('lean',0));self.w(ACTOR+0x167c,int(cfg.get('crouched',False)));self.w(ACTOR+0xd8,2*int(cfg.get('mirrored',False)));self.w(ACTOR+0x1948,int(cfg.get('squeaked',False)));self.byte(ACTOR+0x1a46,cfg.get('vertical',0));self.byte(PAD+0xb0,int(cfg.get('brake',False)))
  self.w(ACTOR+0x4c,cfg.get('vx',20000));self.w(ACTOR+0x54,cfg.get('vz',0));self.calls=[];self.run(0x800144f4,A0=ACTOR);return self.snapshot()
def main():
 helper=[];p=LeanProbe()
 for frame in [-20,0,1,3,4,12,13,21,22,25]:
  for target in [-1,0,1,3,4,12,13,22,30]:
   v=p.run(0x80014490,A0=frame,A1=target);helper.append(dict(frame=frame,target=target,result=v if v<2**31 else v-2**32))
 sounds=[]
 for vx in [-8192,-4097,-4096,-1,0,4095,4096,8191,8192]:
  for vz in [-8192,-4097,-4096,-1,0,4095,4096,8191,8192]:
   for squeaked in [False,True]:
    p.w(ACTOR+0x4c,vx);p.w(ACTOR+0x54,vz);p.w(ACTOR+0x1948,int(squeaked));p.calls=[];p.run(0x80017674,A0=ACTOR);sounds.append(dict(vx=vx,vz=vz,squeaked=squeaked,after=bool(p.r(ACTOR+0x1948)),calls=p.calls.copy()))
 cases=[];i=0
 for lean in [-368640,-184320,-184319,-4096,-1,0,1,4096,184319,184320,368640]:
  for mirrored in [False,True]:
   for crouched in [False,True]:
    for brake in [False,True]:
     for clip in [0,1,3,4,5,6,7,8,9,10,14,34,160]:
      for frame in sorted({0,5,CLIPS[clip]['frameCount']-1}):
       cfg=dict(lean=lean,mirrored=mirrored,crouched=crouched,brake=brake,clip=clip,frame=frame,vertical=[30,31][i%2],squeaked=i%3==0,vx=[-4097,0,8192][i%3],vz=0);cases.append(dict(input=cfg,after=p.tick(cfg)));i+=1
 traces=[];steering=json.loads((REPO/'tests/retail-ground-steering-evidence.json').read_text(encoding='utf-8'))
 for t in steering['traces']:
  for mirrored in [False,True]:
   p=LeanProbe();previous=dict(clip=0,frame=0,squeaked=False);rows=[]
   for n,row in enumerate(t['rows']):
    controls=row['input'];cfg=dict(clip=previous['clip'],frame=previous['frame'],squeaked=previous['squeaked'] if controls['left'] or controls['right'] else False,clearSqueak=not(controls['left'] or controls['right']),lean=row['after']['lean'],mirrored=mirrored,crouched=n//18 in [1,2,4],brake=controls['brake'],vx=20000,vz=0);previous=p.tick(cfg);rows.append(dict(input=cfg,after=previous))
   traces.append(dict(setting=t['setting'],pattern=t['pattern'],mirrored=mirrored,rows=rows))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routines=dict(interpolate='0x80014490',lean='0x800144f4',squeak='0x80017674'),helper=helper,sounds=sounds,cases=cases,traces=traces)
 (REPO/'tests/retail-lean-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print(json.dumps(dict(helper=len(helper),sounds=len(sounds),cases=len(cases),traceTicks=sum(len(t['rows']) for t in traces))))
if __name__=='__main__':main()
