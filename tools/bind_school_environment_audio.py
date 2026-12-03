"""Expose decoded School II timer and platform script aliases; no new PCM."""
import hashlib,json,pathlib
root=pathlib.Path(__file__).resolve().parents[1];path=root/'dist/assets/audio.json';data=json.loads(path.read_text())
lookup={e['alias']:e for b in data['banks'] if b['name']=='school2' for e in b['entries']};lookup.update({e['alias']:e for b in data['banks'] if b['name']=='skate2' for e in b['entries']})
for alias in [266,268,40]:
 entry=lookup[alias];assert entry['invalidPredictors']==0
 assert hashlib.sha256((root/'dist'/entry['path']).read_bytes()).hexdigest()==entry['sha256']
 data['maps']['school-ii']['bindings']['trick-'+str(alias)]=entry
path.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
print('Bound School II script aliases266/268/40')
