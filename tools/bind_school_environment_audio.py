"""Expose already decoded native School II timer bell alias266; no new PCM."""
import hashlib,json,pathlib
root=pathlib.Path(__file__).resolve().parents[1];path=root/'dist/assets/audio.json';data=json.loads(path.read_text())
entry=next(e for b in data['banks'] if b['name']=='school2' for e in b['entries'] if e['alias']==266)
assert entry['invalidPredictors']==0
assert hashlib.sha256((root/'dist'/entry['path']).read_bytes()).hexdigest()==entry['sha256']
data['maps']['school-ii']['bindings']['trick-266']=entry
path.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
print('Bound School II timer bell266:',entry['path'])
