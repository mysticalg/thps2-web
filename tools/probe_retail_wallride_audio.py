"""Execute continuous wallride SFX start/retain/stop using controlled voice IDs."""
from probe_retail_surface_audio import *
if __name__=='__main__':
 rows=[capture(state=s,wallrideVoice=v) for s in [0,1,2,4,5,8] for v in [0,7]]
 out=dict(method=__doc__,retailExeSha256=hashlib.sha256(d).hexdigest(),routine='0x8001dc3c',cases=rows)
 (REPO/'tests/retail-wallride-audio-evidence.json').write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8');print('Captured',len(rows),'wallride voice lifecycles')
