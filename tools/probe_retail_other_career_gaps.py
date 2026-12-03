"""Execute the existing career-gap kernels for NY, Venice and Philadelphia.

The required group/trick counts are supplied from recovered definition flags.
Map/type lookup, bitsets, bank name matching and candidate clearing execute.
Goal-query/award and UI calls remain controlled boundaries, as in the earlier
School II/Hangar fixture. This does not run the full native level scheduler.
"""
from probe_retail_career_gaps import *
cases=[]
for profile in ['ny-city','venice-beach','philadelphia']:
 data=json.loads((REPO/'dist/assets'/(profile+'-gaps.json')).read_text());groups=[r['id'] for r in data['definitions'] if r['flags']>>16==1];tricks=[r['id'] for r in data['definitions'] if r['flags']>>16==2]
 requests=[]
 for gid in groups:requests.extend([dict(op='record',gap=gid),dict(op='bank')])
 for gid in tricks:requests.extend([dict(op='record',gap=gid),dict(op='bank',names=['Wrong Trick']),dict(op='record',gap=gid),dict(op='bank',names=['FS '+data['requiredTrick']])])
 cases.append(capture(requests,profile=profile))
 for gid in groups+tricks:cases.append(capture([dict(op='record',gap=gid),dict(op='clear',state=0),dict(op='bank',names=[data['requiredTrick']])],profile=profile))
out=dict(method=__doc__,retailExeSha256=hashlib.sha256(d).hexdigest(),cases=cases)
(REPO/'tests/retail-other-career-gap-evidence.json').write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8');print('Executed',sum(len(c['steps']) for c in cases),'career operations across three more parks')
