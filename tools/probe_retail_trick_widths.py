"""Execute retail Trick_Skip for all90 dispatch cases; no inferred record sizes."""
import hashlib,json,pathlib,struct,sys
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists())
sys.path.insert(0,str(ROOT/'work/mips-runtime'))
from unicorn import Uc,UC_ARCH_MIPS,UC_MODE_MIPS32,UC_MODE_LITTLE_ENDIAN,UC_HOOK_CODE
from unicorn.mips_const import *
d=(ROOT/'work/SLUS_010.66').read_bytes();digest=hashlib.sha256(d).hexdigest()
assert digest==json.loads((REPO/'tests/camera-source-evidence.json').read_text())['retailExeSha256']
load=struct.unpack_from('<I',d,0x18)[0];pointer=0x80180000;stop=0x80000ff0;rows=[]
for opcode in range(90):
 u=Uc(UC_ARCH_MIPS,UC_MODE_MIPS32|UC_MODE_LITTLE_ENDIAN);u.mem_map(0,0x200000);u.mem_write(load&0x1fffffff,d[0x800:])
 payload=bytes([opcode])+bytes(32)
 if opcode in [0xb,0x50]:payload=bytes([opcode])+b'test\0'+bytes(32)
 if opcode==0x4f:payload=bytes([opcode])+bytes(8)+b'test\0'+bytes(32)
 if opcode==0x39:payload=bytes([opcode])+struct.pack('<H3H',3,0,0,0)
 u.mem_write(pointer&0x1fffffff,payload)
 u.hook_add(UC_HOOK_CODE,lambda u,a,s,d:u.emu_stop() if a==stop else None)
 for reg,value in [(UC_MIPS_REG_A0,pointer),(UC_MIPS_REG_RA,stop),(UC_MIPS_REG_SP,0x801f0000)]:u.reg_write(reg,value)
 u.emu_start(0x8002204c,0,count=10000);assert u.reg_read(UC_MIPS_REG_PC)==stop
 rows.append(dict(opcode=opcode,bytes=payload.hex(),advance=u.reg_read(UC_MIPS_REG_V0)-pointer))
out=dict(retailExeSha256=digest,routine='0x8002204c',cases=rows)
(REPO/'tests/retail-trick-widths.json').write_text(json.dumps(out,indent=2)+'\n')
print([(r['opcode'],r['advance']) for r in rows])
