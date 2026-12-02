"""Execute retail rail queries and grind sound branches, without running a game.

The original executable and trigger data stay outside the repository. Unicorn
is used only for this offline evidence capture, never by the browser game.
"""
import argparse, hashlib, json, pathlib, struct, sys

REPO = pathlib.Path(__file__).resolve().parents[1]
ROOT = next((p for p in REPO.parents if (p/'work/SLUS_010.66').exists()), REPO)
parser = argparse.ArgumentParser()
parser.add_argument('--executable', type=pathlib.Path, default=ROOT/'work/SLUS_010.66')
parser.add_argument('--source', type=pathlib.Path, default=ROOT/'outputs/thps2-research/extracted/assets')
parser.add_argument('--runtime', type=pathlib.Path, default=ROOT/'work/mips-runtime')
args = parser.parse_args()
sys.path.insert(0, str(args.runtime))
from unicorn import Uc, UC_ARCH_MIPS, UC_MODE_MIPS32, UC_MODE_LITTLE_ENDIAN, UC_HOOK_CODE
from unicorn.mips_const import *

D = args.executable.read_bytes()
digest = hashlib.sha256(D).hexdigest()
assert digest == json.loads((REPO/'tests/camera-source-evidence.json').read_text())['retailExeSha256']
LOAD = struct.unpack_from('<I', D, 0x18)[0]
GP, ACTOR, DATA, TABLE, STOP = 0x800d27ec, 0x80180000, 0x80100000, 0x80140000, 0x80000ff0

class Probe:
    def __init__(self):
        self.u = Uc(UC_ARCH_MIPS, UC_MODE_MIPS32 | UC_MODE_LITTLE_ENDIAN)
        self.u.mem_map(0, 0x200000)
        self.u.mem_write(LOAD & 0x1fffffff, D[0x800:])
        self.calls = []
        self.u.hook_add(UC_HOOK_CODE, self.hook)
    def w(self, address, value):
        self.u.mem_write(address & 0x1fffffff, struct.pack('<I', value & 0xffffffff))
    def hook(self, u, address, size, unused):
        if address == self.end:
            self.finished = True
            u.emu_stop()
        elif address == 0x800526b4: # SFX_PlayX: capture the original arguments only.
            self.calls.append([u.reg_read(r) for r in [UC_MIPS_REG_A0, UC_MIPS_REG_A1, UC_MIPS_REG_A2]])
            u.reg_write(UC_MIPS_REG_V0, 1)
            u.reg_write(UC_MIPS_REG_PC, u.reg_read(UC_MIPS_REG_RA))
    def run(self, start, end=STOP, **regs):
        self.end, self.finished, self.calls = end, False, []
        values = dict(GP=GP, SP=0x801f0000, RA=STOP, **regs)
        for name, value in values.items():
            self.u.reg_write(globals()['UC_MIPS_REG_'+name], value)
        self.u.emu_start(start, 0, count=100000)
        assert self.finished, f'Routine did not return: {start:x}'
        return self.u.reg_read(UC_MIPS_REG_V0)

maps = {}
for name, filename in [('hangar', 'skhan_t.trg'), ('marseille', 'skmar_t.trg')]:
    data = (args.source/filename).read_bytes()
    count = struct.unpack_from('<I', data, 8)[0]
    offsets = struct.unpack_from('<'+'I'*count, data, 12)
    p = Probe()
    p.u.mem_write(DATA & 0x1fffffff, data)
    p.w(GP+0x4880, TABLE)
    p.w(0x800d6274, 1) # GNumberOfPlayers, local single-skater physics.
    for index, offset in enumerate(offsets):
        p.w(TABLE+index*4, DATA+offset)
    rows = []
    for index, offset in enumerate(offsets):
        if offset+4 > len(data):
            continue
        kind, links = struct.unpack_from('<HH', data, offset)
        if kind not in (10, 11):
            continue
        pos = (offset+4+links*2+3) & ~3
        raw_flags = struct.unpack_from('<H', data, pos+12)[0]
        flags = p.run(0x80056ff4, A0=index)
        assert flags == (0 if raw_flags == 0xffff else raw_flags)
        next_node = p.run(0x80057168, A0=index)
        rows.append(dict(id=index, flags=flags, next=next_node, flagOffset=pos+12))
    maps[name] = dict(source=filename, sha256=hashlib.sha256(data).hexdigest(), nodes=rows)
    # Admit flags only after executing the retail accessor for every rail node.
    path = REPO/'dist/assets'/('triggers.json' if name == 'hangar' else 'marseille-triggers.json')
    exported = json.loads(path.read_text())
    flags_by_id = {r['id']:r['flags'] for r in rows}
    assert set(flags_by_id) == {r['id'] for r in exported['rails']}
    for row in exported['rails']:
        row['flags'] = flags_by_id[row['id']]
    path.write_text(json.dumps(exported, separators=(',', ':'))+'\n', encoding='utf-8')

sound_cases = []
for kind, start, end, register in [('contact', 0x80012918, 0x800129bc, 'S3'), ('loop', 0x8001dcd0, 0x8001dda8, 'S2'), ('exit', 0x800157b0, STOP, 'A0')]:
    for rail_type in range(4):
        for sparks in [0, 1]:
            p = Probe()
            p.w(ACTOR+0x1730, rail_type)
            p.w(ACTOR+0x14b0, sparks)
            p.run(start, end, **{register:ACTOR, 'V0':1})
            assert len(p.calls) == 1
            alias, volume, pitch = p.calls[0]
            sound_cases.append(dict(event=kind, railType=rail_type, sparks=bool(sparks), alias=None if alias == 0xffffffff else alias, volume=volume, pitch=pitch))

tricks = (args.source/'tricks.bin').read_bytes()
scripts = []
for name, label, offset, sparks in [('5-0','FS 5-0',19535,True), ('Nosegrind','FS NoseGrind',19849,True), ('50-50','FS 50-50',20183,True), ('Tailslide','BS Tailslide',16896,False), ('Boardslide','BS Boardslide',17159,False)]:
    assert tricks[offset] == 0xb and tricks[offset+1:].startswith(label.encode()+b'\0')
    if sparks:
        assert tricks[offset-3:offset] == b'\x29\x01\0'
    else:
        assert tricks[offset-3:offset] == b'\x1d\x19\0'
    scripts.append(dict(name=name, label=label, labelOffset=offset, prefixOffset=offset-3, sparks=sparks))
evidence = dict(retailExeSha256=digest, routines=dict(flags='80056ff4', next='80057168', contactBranch='80012918', loopBranch='8001dcd0', exit='800157b0'), maps=maps, sounds=sound_cases, trickSourceSha256=hashlib.sha256(tricks).hexdigest(), scripts=scripts)
(REPO/'tests/retail-rail-evidence.json').write_text(json.dumps(evidence, indent=2)+'\n')
print('Executed', sum(len(v['nodes']) for v in maps.values()), 'retail flag/link queries and', len(sound_cases), 'grind sound cases')
