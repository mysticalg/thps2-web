"""Decode local THPS2 PS1 VAB + compact SFX aliases into browser WAV assets.
Usage: python decode_hangar_audio.py <extracted-assets-dir> <browser-assets-dir>
No third-party Python packages. ADPCM follows standard PlayStation SPU codec.
"""
import argparse,pathlib,struct,json,wave,math,hashlib
COEFFICIENTS=[(0,0),(60,0),(115,-52),(98,-55),(122,-60)]
BANKS={'skate2': '8cb4b956.bin','skate2g':'ece7e226.bin','skate2p':'68be6e2e.bin','hangar':'bb1c956d.bin','mar':'6753d07d.bin','school2':'c85df761.bin','ny':'00559db5.bin','venice':'4ffdcd89.bin','ss':'59bff7dd.bin','philly':'2a4bd834.bin','bullring':'5728c790.bin','b1':'dfe5c5af.bin','heaven':'07db97ac.bin','ware':'a4906e06.bin'}
VAB_FILES={'mar':'c33ee58e.bin','ny':'a438a846.bin','ss':'fdd2c22e.bin','b1':'7b88f05c.bin','ware':'00fd5bf5.bin'}
NAMES={0:'rolling-default',1:'rolling-terrain2',0x37:'rolling-terrain12',0x38:'rolling-terrain4',5:'land-default',6:'grind-off',0xb:'grind-metal',0xc:'grind-rail1',0xce:'grind-metal-sparks',0xcf:'grind-rail2',0xd1:'grind-rail1-nosparks',0xd3:'grind-rail2-nosparks',0xf:'wallride-loop',0x14:'letter-pickup',0x12:'bonus-pickup',0x22:'foot-push',0x1c:'bail-grunt-a',0x1d:'bail-grunt-b',0x1e:'bail-grunt-c',0x131:'helicopter-start',0x132:'helicopter-end',0x168:'helicopter-loop',0x17:'board-pop-candidate',2:'board-pop-high-candidate'}
NAMES[6]='board-pop-and-grind-off'
NAMES[199]='board-pop-terrain12'
NAMES[200]='land-terrain2'
NAMES[203]='land-terrain10-12'
NAMES[174]='stance-switch-a'
NAMES[175]='stance-switch-b'

def decode_adpcm(data):
 out=[];s1=s2=0;loop_start=0;loop_end=None;bad=0
 for off in range(0,len(data)-15,16):
  head,flag=data[off:off+2];shift=head&15;filt=head>>4
  if filt>4:bad+=1;filt=0
  if shift>12:shift=9
  if flag&4:loop_start=len(out)
  a,b=COEFFICIENTS[filt]
  for byte in data[off+2:off+16]:
   for n in [byte&15,byte>>4]:
    if n>=8:n-=16
    sample=((n<<12)>>shift)+((s1*a+s2*b+32)>>6)
    sample=max(-32768,min(32767,sample));out.append(sample);s2=s1;s1=sample
  if flag&1:
   loop_end=len(out)
   break
 return out,loop_start,loop_end,bad

def convert(src,dest):
 audio=dest/'audio';audio.mkdir(parents=True,exist_ok=True);manifest={'format':'PCM16 mono WAV decoded from original local VAB banks; aliases and nominal pitch from original SFX+tone records','effects':{},'banks':[],'bindings':{}}
 for bank,sfxname in BANKS.items():
  v=(src/VAB_FILES.get(bank,bank+'.vab')).read_bytes();sfx=(src/sfxname).read_bytes();magic,version,ident,size,reserved,programs,tones,samples=struct.unpack_from('<4sIIIHHHH',v)
  assert magic==b'pBAV' and size==len(v)
  table=2080+programs*512;lengths=struct.unpack_from('<256H',v,table);body=table+512;decoded={};offset=body
  for index in range(1,samples+1):
   length=lengths[index]*8;d=v[offset:offset+length];assert len(d)==length;offset+=length
   decoded[index]=decode_adpcm(d)
  assert offset==len(v),(bank,offset,len(v))
  records=[];unresolved=[]
  for pos in range(0,len(sfx)-4,16):
   value,vol,alias,unknown=struct.unpack_from('<4I',sfx,pos)
   if value==0xffffffff:break
   program=(value>>8)&255;tone=(value>>16)&255;note=value>>24;loop=(value&255)==254
   toneoff=2080+(program*16+tone)*32;center=v[toneoff+4];shift=v[toneoff+5];sample=struct.unpack_from('<H',v,toneoff+22)[0]
   if sample not in decoded:
    unresolved.append(dict(alias=alias,program=program,tone=tone,sample=sample,reason='sample outside supplied VAB sample table'));continue
   pcm,loopstart,loopend,bad=decoded[sample]
   rate=round(44100*2**((note-center+shift/128)/12))
   filename=f'{bank}-{alias:03x}-raw.wav';path=audio/filename
   with wave.open(str(path),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(44100);f.writeframes(struct.pack('<'+'h'*len(pcm),*pcm))
   if bank in ['skate2','skate2g','skate2p','hangar']:
    with wave.open(str(audio/f'{bank}-{alias:03x}.wav'),'wb') as legacy:legacy.setnchannels(1);legacy.setsampwidth(2);legacy.setframerate(rate);legacy.writeframes(struct.pack('<'+'h'*len(pcm),*pcm))
   label=NAMES.get(alias,'unmapped-'+str(alias))
   entry=dict(bank=bank,alias=alias,aliasHex=f'{alias:03x}',name=label,path='assets/audio/'+filename,sample=sample,program=program,tone=tone,note=note,center=center,rate=rate,sampleRate=44100,duration=round(len(pcm)/44100,6),nominalDuration=round(len(pcm)/rate,6),loop=loop,loopStart=round(loopstart/44100,9),loopEnd=round((loopend or len(pcm))/44100,9),invalidPredictors=bad,peak=max(map(abs,pcm),default=0),samples=len(pcm),sha256=hashlib.sha256(path.read_bytes()).hexdigest(),mappingConfidence='candidate' if 'candidate' in label else 'demo-code-correlated' if alias in NAMES else 'unmapped')
   entry['volumeModifier']=vol>>16;entry['volumeScale']=(vol>>16)/4096
   if bank=='ny' and alias in [362,363]:entry['falloff']=vol&65535;entry['mappingConfidence']='retail-NY-hydrant-script'
   records.append(entry)
   if bank in ['skate2','skate2g','hangar','mar']:manifest['effects'][f'{bank}:{alias}']=entry
  manifest['banks'].append(dict(name=bank,sampleCount=samples,aliasCount=len(records),entries=records,unresolvedRecords=unresolved))
 bindings={'rolling':('hangar',0),'rolling-metal':('hangar',1),'land':('hangar',5),'grind':('hangar',0xb),'grind-start':('hangar',5),'grind-end':('hangar',6),'wallride':('skate2g',0xf),'letter':('skate2g',0x14),'pickup':('skate2g',0x12),'push':('skate2g',0x22),'bail':('skate2g',0x1c),'ollie':('skate2g',0x17),'helicopter-start':('hangar',0x131),'helicopter-loop':('hangar',0x168),'helicopter-end':('hangar',0x132)}
 bindings['wallride-start']=('skate2g',179)
 bindings['ollie']=('hangar',6)
 bindings['ollie-terrain12']=('hangar',199)
 bindings['land-terrain2']=('hangar',200)
 bindings['land-terrain10-12']=('hangar',203)
 bindings['stance-switch-a']=('skate2g',174)
 bindings['stance-switch-b']=('skate2g',175)
 bindings.update({'rolling-terrain2':('hangar',1),'rolling-terrain12':('hangar',0x37),'rolling-terrain13':('hangar',0x38)})
 for alias in [5,6,0xb,0xc,0xce,0xcf,0xd1,0xd3,0xd5,0xd6,0xc8,0xc6,0x10]:bindings['rail-'+str(alias)]=('hangar',alias)
 # Original airborne script cues; preserve the per-command volume/pitch in
 # the runtime rather than replacing every flip/special with a generic pop.
 for alias in [5,6,28,29,30,162,176,178,185,186,187,198,199,200,213,231]:bindings['trick-'+str(alias)]=('hangar' if alias in [5,6,198,199,200,213] else 'skate2g',alias)
 for name,(bank,alias) in bindings.items():manifest['bindings'][name]=manifest['effects'][f'{bank}:{alias}']
 manifest['pitchTables']=json.loads((pathlib.Path(__file__).resolve().parents[1]/'tests/retail-audio-pitch-evidence.json').read_text())['tables']
 manifest['maps']={}
 for map_id,level_bank in [('hangar','hangar'),('marseille','mar'),('school-ii','school2'),('ny-city','ny'),('venice-beach','venice'),('skatestreet','ss'),('philadelphia','philly'),('bullring','bullring'),('chopper-drop','b1'),('skate-heaven','heaven'),('warehouse','ware'),('roswell','skate2')]:
  lookup={e['alias']:e for b in manifest['banks'] if b['name']==level_bank for e in b['entries']}
  lookup.update({e['alias']:e for b in manifest['banks'] if b['name']=='skate2' for e in b['entries']})
  mapped={name:lookup[e['alias']] for name,e in manifest['bindings'].items() if e['alias'] in lookup}
  # Continuous terrain voices and script/landed-combo cues use the same native lookup.
  for alias in [0,1,33,55,56,57,61,72,73,105,119,169]:
   if alias in lookup:mapped['surface-'+str(alias)]=lookup[alias]
  for alias in [232,16,181,182,183,184,191,192,193,194,195,196,197,229,230,381,5,6,28,29,30,162,176,178,185,186,187,188,189,198,199,200,202,203,213,222,231,40,46,48,49,161,266,267,268,285]:
   if alias in lookup:mapped['trick-'+str(alias)]=lookup[alias]
  if 202 in lookup:mapped['land-terrain3-5']=lookup[202]
  if map_id=='ny-city':
   for alias in [362,363]:mapped['trick-'+str(alias)]=lookup[alias]
   for node in [898,899,900]:mapped['hydrant-'+str(node)]=lookup[363]
  manifest['maps'][map_id]=dict(globalBank='skate2',levelBank=level_bank,bindings=mapped)
 # Keep pre0.2.56 clients compatible; current gameplay uses maps[map].bindings.
 for name,raw in list(manifest['bindings'].items()):
  legacy=dict(raw,path=f"assets/audio/{raw['bank']}-{raw['alias']:03x}.wav",duration=raw['nominalDuration'],loopStart=round(raw['loopStart']*44100/raw['rate'],6),loopEnd=round(raw['loopEnd']*44100/raw['rate'],6))
  legacy.pop('sampleRate');legacy.pop('nominalDuration');legacy['sha256']=hashlib.sha256((audio/pathlib.Path(legacy['path']).name).read_bytes()).hexdigest();manifest['bindings'][name]=legacy
 manifest['format']='Map bindings use PCM16 mono WAV at raw44100Hz with native SPU pitch tables; top-level bindings retain legacy baked-note WAVs'
 (dest/'audio.json').write_text(json.dumps(manifest,separators=(',',':')))
 print(json.dumps({'banks':len(manifest['banks']),'aliases':sum(b['aliasCount'] for b in manifest['banks']),'bytes':sum(p.stat().st_size for p in audio.glob('*.wav')),'invalidPredictors':sum(e['invalidPredictors'] for b in manifest['banks'] for e in b['entries'])}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('destination',type=pathlib.Path);a=p.parse_args();convert(a.source,a.destination)
