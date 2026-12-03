"""Bind recovered NY hydrant scripts to existing decoded PCM, no new audio."""
import hashlib,json,pathlib,struct
REPO=pathlib.Path(__file__).resolve().parents[1];ROOT=next(p for p in REPO.parents if (p/'work/SLUS_010.66').exists());path=REPO/'dist/assets/audio.json';data=json.loads(path.read_text());raw=(ROOT/'outputs/thps2-research/extracted/assets/00559db5.bin').read_bytes();records={struct.unpack_from('<I',raw,i+8)[0]:struct.unpack_from('<4I',raw,i) for i in range(0,len(raw)-16,16)};entries={e['alias']:e for b in data['banks'] if b['name']=='ny' for e in b['entries']};mapped=data['maps']['ny-city']['bindings']
for alias in [362,363]:
 entry=dict(entries[alias]);assert entry['invalidPredictors']==0;assert hashlib.sha256((REPO/'dist'/entry['path']).read_bytes()).hexdigest()==entry['sha256'];value,vol,_,unused=records[alias];assert entry['volumeModifier']==vol>>16;entry['falloff']=vol&65535;entry['mappingConfidence']='retail-NY-hydrant-script';mapped['trick-'+str(alias)]=entry
for node in [898,899,900]:mapped['hydrant-'+str(node)]=mapped['trick-363']
path.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8',newline='\n');print('Bound original NY burst362 and three spatial water363 emitters')
