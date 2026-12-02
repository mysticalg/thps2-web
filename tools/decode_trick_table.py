"""Decode supplied retail trick inputs and scripts using executed Trick_Skip sizes."""
import collections,hashlib,json,pathlib,re,struct
from convert_hangar_assets import SRC,OUT
REPO=pathlib.Path(__file__).resolve().parents[1]
D=(SRC/'tricks.bin').read_bytes()
WIDTHS={row['opcode']:row['advance'] for row in json.loads((REPO/'tests/retail-trick-widths.json').read_text())['cases']}
def word(p):return struct.unpack_from('<H',D,p)[0]
def record(p):
 op=D[p];size=WIDTHS.get(op,1);r=dict(at=p,op=op,args=[])
 if op in [11,80]:
  start=p+1;end=D.index(0,start);r['text']=D[start:end].decode('ascii');size=end+1-p
 elif op==79:
  # Retail UpdateScript reads four terrain sound aliases and no string.
  # Trick_Skip has a different/debug-string layout for this opcode.
  size=9;r['args']=list(struct.unpack_from('<4H',D,p+1))
 elif op==57:
  count=word(p+1);size=3+2*count;r['args']=list(struct.unpack_from('<'+'H'*(count+1),D,p+1))
 else:
  # Sizes2/4 carry a byte operand in the retail-only instructions.
  if size in [2,4]:r['args']=[D[p+1]]+([word(p+2)] if size==4 else [])
  elif size>1:r['args']=list(struct.unpack_from('<'+'H'*((size-1)//2),D,p+1))
 assert 0<size and p+size<=len(D),(p,op,size)
 r['next']=p+size;return r

def keys(index):
 table=word(0);p=word(table+2*index);rows=[]
 for _ in range(200):
  count=word(p)
  if not count:return rows
  assert 1<count<10,(index,p,count)
  buttons=list(struct.unpack_from('<'+'H'*count,D,p+2));offset=word(p+2+2*count);flags=word(p+4+2*count)
  rows.append(dict(at=p,buttons=buttons,script=offset,flags=flags,window=flags&1023,special=bool(flags&32768)));p+=6+2*count
 raise ValueError('unterminated key table')

if __name__=='__main__':
 tables=[keys(i) for i in range(20)];roots={k['script'] for table in tables for k in table}
 grind_table=list(struct.unpack_from('<208H',D,word(2)));roots.update(grind_table)
 # Complete authored manual script immediately following One Foot Nose Manual.
 # It has no assignment in the retail key tables; expose it as an equipped
 # manual-button slot without inventing a source direction combination.
 extra_manual=30426;assert D[extra_manual-1]==7 and D[extra_manual:extra_manual+5]==bytes([54,162,0,82,1]);roots.add(extra_manual)
 extra_lip=12279;assert D[extra_lip]==81;roots.add(extra_lip)
 roots.update(m.start() for m in re.finditer(rb'\x0b[ -~]{2,40}\x00',D))
 records={};todo=list(roots)
 branches={0x12,0x15,0x19,0x24,0x25,0x26,0x27,0x28,0x2a,0x2f,0x34,0x3a,0x3d,0x41,0x43,0x4b,0x4e,0x53}
 while todo:
  p=todo.pop()
  if p in records:continue
  r=record(p);records[p]=r
  if r['op'] in branches:todo.append(r['args'][0])
  if r['op'] in [0x47,0x48,0x4c]:todo.append(r['args'][1])
  if r['op']==0x39:todo.extend(r['args'][1:])
  if r['op'] not in [7,0x3e]:todo.append(r['next'])
 # Keep original addresses: branch targets are offsets into this same image.
 air_keys=[k for table in tables for k in table if k['buttons'][-1] in [9,10] and not k['flags']&(0x2000|0x4000|0x800)]
 air_roots=sorted({k['script'] for k in air_keys}|{21548,24172});seen=set();todo=list(air_roots)
 while todo:
  p=todo.pop()
  if p in seen:continue
  seen.add(p);r=records[p]
  if r['op'] in branches:todo.append(r['args'][0])
  if r['op'] in [0x47,0x48,0x4c]:todo.append(r['args'][1])
  if r['op']==0x39:todo.extend(r['args'][1:])
  if r['op'] not in [7,0x3e]:todo.append(r['next'])
 air_indices=sorted({records[p]['args'][0] for p in seen if records[p]['op']==1})
 manual_roots=sorted({k['script'] for table in tables for k in table if k['flags']&0x2000}|{extra_manual})
 manual_seen=set();todo=list(manual_roots)
 while todo:
  p=todo.pop()
  if p in manual_seen:continue
  manual_seen.add(p);r=records[p]
  if r['op'] in branches:todo.append(r['args'][0])
  if r['op'] in [0x47,0x48,0x4c]:todo.append(r['args'][1])
  if r['op']==0x39:todo.extend(r['args'][1:])
  if r['op'] not in [7,0x3e]:todo.append(r['next'])
 manual_indices=sorted({records[p]['args'][0] for p in manual_seen if records[p]['op']==1})
 grind_roots=sorted(set(grind_table)|{k['script'] for table in tables for k in table if k['buttons'][-1]==12 and not k['flags']&0x4000})
 grind_seen=set();todo=list(grind_roots)
 while todo:
  p=todo.pop()
  if p in grind_seen:continue
  grind_seen.add(p);r=records[p]
  if r['op'] in branches:todo.append(r['args'][0])
  if r['op'] in [0x47,0x48,0x4c]:todo.append(r['args'][1])
  if r['op']==0x39:todo.extend(r['args'][1:])
  if r['op'] not in [7,0x3e]:todo.append(r['next'])
 grind_indices=sorted({records[p]['args'][0] for p in grind_seen if records[p]['op']==1})
 lip_roots=sorted({k['script'] for table in tables for k in table if k['flags']&0x4000}|{extra_lip})
 lip_seen=set();todo=list(lip_roots)
 while todo:
  p=todo.pop()
  if p in lip_seen:continue
  lip_seen.add(p);r=records[p]
  if r['op'] in branches:todo.append(r['args'][0])
  if r['op'] in [0x47,0x48,0x4c]:todo.append(r['args'][1])
  if r['op']==0x39:todo.extend(r['args'][1:])
  if r['op'] not in [7,0x3e]:todo.append(r['next'])
 lip_indices=sorted({records[p]['args'][0] for p in lip_seen if records[p]['op']==1})
 # Retail Stats records are340 bytes apart, with the name pointer at+0x54
 # and Ability[11] at+0x167. Verify the row assignment against the executable.
 root=next(p for p in SRC.parents if (p/'work/SLUS_010.66').exists());exe=(root/'work/SLUS_010.66').read_bytes();load=struct.unpack_from('<I',exe,24)[0]
 ids=['hawk','burnquist','caballero','campbell','glifberg','koston','lasek','mullen','muska','reynolds','rowley','steamer','thomas'];skaters={}
 for i,id in enumerate(ids):
  pointer=struct.unpack_from('<I',exe,0xa7054+340*i)[0];offset=pointer-load+2048;name=exe[offset:exe.index(0,offset)].decode('ascii')
  assert name in ['Tony Hawk','Bob Burnquist','Steve Caballero','Kareem Campbell','Rune Glifberg','Eric Koston','Bucky Lasek','Rodney Mullen','Chad Muska','Andrew Reynolds','Geoff Rowley','Elissa Steamer','Jamie Thomas']
  skaters[id]=dict(index=i,name=name,naturalMirrored=exe[0xa715c+340*i+11]==0,namePointerAddress=hex(0xa7054+340*i-2048+load))
 catalog=[]
 for offset in sorted({k['script'] for table in tables for k in table}):
  p=offset;label=None
  for _ in range(100):
   r=records[p]
   if r['op']==11:label=r['text'].strip('{}');break
   if r['op']==7:break
   p=r['next']
  if label:
   row=next(k for table in tables for k in table if k['script']==offset)
   kind='manual' if row['flags']&0x2000 else 'lip' if row['flags']&0x4000 else 'grind' if row['buttons'][-1]==12 else 'air'
   catalog.append(dict(name=label,kind=kind,**row))
 catalog.append(dict(name='One Foot 5-0 Manual',kind='manual',at=extra_manual,script=extra_manual,buttons=[],flags=0x2000,window=0,special=True,binding='manual-button',nativeInput=None))
 catalog.append(dict(name='One Foot Invert',kind='lip',at=extra_lip,script=extra_lip,buttons=[],flags=0x4000,window=0,special=False,binding='lip-button',nativeInput=None))
 out=dict(source='tricks.bin',sha256=hashlib.sha256(D).hexdigest(),size=len(D),skaters=skaters,keyTables=tables,catalog=catalog,airScripts=air_roots,airAnimationIndices=air_indices,manualScripts=manual_roots,manualAnimationIndices=manual_indices,grindTable=grind_table,grindScripts=grind_roots,grindAnimationIndices=grind_indices,lipScripts=lip_roots,lipAnimationIndices=lip_indices,defaults=dict(flip=21548,grab=24172,manual=30021,noseManual=29917),records={str(p):r for p,r in sorted(records.items())})
 (OUT/'trick-table.json').write_text(json.dumps(out,separators=(',',':')))
 for index,table in enumerate(tables):
  print('SKATER',index,'keys',len(table))
  for row in table:
   if row['special'] or index==0:
    p=row['script'];names=[]
    for _ in range(80):
     r=records.get(p)
     if not r:break
     if r['op']==11:names.append(r['text'])
     if r['op']==7:break
     p=r['next']
    print(row['buttons'],hex(row['flags']),row['script'],names[:3])
 print('Decoded',len(records),'records; opcodes',collections.Counter(r['op'] for r in records.values()))
