"""Execute retail HandleContinuousSounds with controlled speed/stat and SFX boundaries."""
from probe_retail_air_scripts import *
def capture(state=0,terrain=0,speed=0,stat=60,bailing=False,existing=0,previous=0,wallrideVoice=0):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:]);calls=[]
 def w(a,v):u.mem_write(a&0x1fffffff,struct.pack('<I',v&0xffffffff))
 def r(a):return struct.unpack('<i',u.mem_read(a&0x1fffffff,4))[0]
 def reg(n):return u.reg_read(globals()['UC_MIPS_REG_'+n])
 def ret(v=0):u.reg_write(UC_MIPS_REG_V0,v);u.reg_write(UC_MIPS_REG_PC,reg('RA'))
 def signed(v):return (v+2**31)%2**32-2**31
 def hook(u,a,size,unused):
  if a==STOP:u.emu_stop()
  elif a==0x8006cc10:ret(0)
  elif a==0x8009adc8:ret(speed//64)
  elif a==0x800105ac:ret(stat)
  elif a==0x800526b4:calls.append(dict(type='play',alias=reg('A0'),volume=signed(reg('A1')),pitch=signed(reg('A2'))));ret(1)
  elif a==0x80052c6c:calls.append(dict(type='pitch',voice=reg('A0'),value=reg('A1')));ret()
  elif a==0x80052ea0:calls.append(dict(type='volume',voice=reg('A0'),left=signed(reg('A1')),right=signed(reg('A2'))));ret()
  elif a==0x8005311c:calls.append(dict(type='stop',voice=reg('A0')));ret()
 u.hook_add(UC_HOOK_CODE,hook)
 for offset,v in [(0x1930,wallrideVoice),(0x195c,state),(0x1954,terrain),(0x1808,int(bailing)),(0x1938,existing),(0x1958,previous),(0x1928,100),(0x192c,100)]:w(ACTOR+offset,v)
 for name,value in dict(A0=ACTOR,GP=GP,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
 u.emu_start(0x8001dc3c,0,count=30000);assert reg('PC')==STOP,hex(reg('PC'))
 return dict(input=dict(state=state,terrain=terrain,speed=speed,stat=stat,bailing=bailing,existing=existing,previous=previous,wallrideVoice=wallrideVoice),wallrideVoice=r(ACTOR+0x1930),calls=calls,groundPitch=r(ACTOR+0x192c),groundVolume=r(ACTOR+0x1928))
if __name__=='__main__':
 cases=[capture(terrain=t,speed=s,stat=stat) for t in range(16) for s in [0,64,20480,65536,131072,262144,393216] for stat in [60,75]]
 cases += [capture(state=state,terrain=t,speed=131072,bailing=b,existing=1,previous=previous) for state in [0,1,2,4,7,8] for t,previous in [(0,0),(2,0),(12,12)] for b in [False,True]]
 out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routine='0x8001dc3c',method=__doc__,cases=cases)
 (REPO/'tests/retail-surface-audio-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Captured',len(cases),'surface audio cases');print(cases[4])
