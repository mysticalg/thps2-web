"""Export authored retail bail graph, missing poses, board masks and SFX aliases."""
import hashlib,json,struct,subprocess
from decode_trick_table import D,record,word,REPO,OUT
from probe_retail_character_stats import DIGEST
table=word(4);assert table==27596
roots=list(struct.unpack_from('<22H',D,table));assert D[table+44:table+46]==bytes([76,2])
todo=list(roots);records={};branches={18,21,25,36,37,38,39,40,42,47,52,58,61,65,67,75,78,83}
while todo:
 p=todo.pop()
 if p in records:continue
 r=record(p);records[p]=r
 if r['op'] in branches:todo.append(r['args'][0])
 if r['op'] in [71,72,76]:todo.append(r['args'][1])
 if r['op']==57:todo.extend(r['args'][1:])
 if r['op'] not in [7,21,62]:todo.append(r['next'])
indices=sorted({r['args'][0] for r in records.values() if r['op']==1})
allclips={c['index']:c for c in json.loads((OUT/'animations-all.json').read_text(encoding='utf-8'))['clips']};existing={c['index'] for c in json.loads((OUT/'animations.json').read_text(encoding='utf-8'))['clips']}
aliases=sorted({r['args'][0] for r in records.values() if r['op'] in [54,55,56]})
mapping=json.loads((OUT/'animations.json').read_text(encoding='utf-8'))['modelToAnimationBone']
board=[mapping.index(i) for i in [16,17,18]]
out=dict(source='tricks.bin',sha256=hashlib.sha256(D).hexdigest(),retailExeSha256=DIGEST,tableOffset=table,roots=roots,records={str(p):r for p,r in sorted(records.items())},animationIndices=indices,clips=[allclips[i] for i in indices if i not in existing],boardParts=board,soundAliases=aliases)
(OUT/'bail-scripts.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
# Only add bindings for already decoded original WAVs; do not regenerate PCM.
baseline='63a9385ec85862e5999ae742ca4f790c5ac844d1'
old=json.loads(subprocess.check_output(['git','show',baseline+':dist/assets/audio.json'],cwd=REPO))
audio=json.loads((OUT/'audio.json').read_text(encoding='utf-8'));added={}
for park,data in audio['maps'].items():
 lookup={e['alias']:e for bank in audio['banks'] if bank['name']==data['levelBank'] for e in bank['entries']};lookup.update({e['alias']:e for bank in audio['banks'] if bank['name']==data['globalBank'] for e in bank['entries']})
 for alias in aliases:
  if alias in lookup:data['bindings']['trick-'+str(alias)]=lookup[alias]
 paths={e['path'] for e in data['bindings'].values()}-{e['path'] for e in old['maps'][park]['bindings'].values()}
 entries={e['path']:e for e in data['bindings'].values()}
 added[park]=dict(paths=sorted(paths),transferBytes=sum((OUT.parent/p).stat().st_size for p in paths),decodedFloatBytes=sum(entries[p]['samples']*4 for p in paths))
(OUT/'audio.json').write_text(json.dumps(audio,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
report=dict(baselineCommit=baseline,scripts=len(roots),records=len(records),additionalClips=len(out['clips']),assetBytes=(OUT/'bail-scripts.json').stat().st_size,aliases=aliases,added=added)
(REPO/'tools/bail-assets-evidence.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(report))
