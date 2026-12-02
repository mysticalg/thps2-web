"""Execute the retail SsPitchFromNote used by playSFX800534f4."""
from probe_retail_air_scripts import *
bank=json.loads((REPO/'dist/assets/audio.json').read_text());centers=sorted({e['center'] for b in bank['banks'] for e in b['entries']})
u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[2048:])
def hook(u,a,size,unused):
 if a==STOP:u.emu_stop()
u.hook_add(UC_HOOK_CODE,hook);tables={}
for center in centers:
 rows=[]
 for note in range(256):
  for name,value in dict(A0=note,A1=0,A2=center,A3=0,SP=0x801f0000,RA=STOP).items():u.reg_write(globals()['UC_MIPS_REG_'+name],value)
  u.emu_start(0x800a50b4,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==STOP
  rows.append(u.reg_read(UC_MIPS_REG_V0)&65535)
 tables[center]=rows
out=dict(retailExeSha256=hashlib.sha256(d).hexdigest(),routine='0x800a50b4',method=__doc__,tables=tables)
(REPO/'tests/retail-audio-pitch-evidence.json').write_text(json.dumps(out,indent=2)+'\n');print('Captured pitch tables for',centers)
