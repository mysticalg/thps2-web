"""Attach original PSX guide normals without changing browser geometry or materials.

M3dInit shifts each file face plane index by3; M3dColij addresses the normal
using that byte offset. Air-snap normalizes this authored short vector, not
a recomputed triangle cross product. This exporter does not regenerate art.
"""
import json,struct,hashlib,math,argparse
from convert_hangar_assets import PSX,SRC,OUT
from pathlib import Path
REPO=Path(__file__).resolve().parents[1]
def digest(value):return hashlib.sha256(json.dumps(value,separators=(',',':'),sort_keys=True).encode()).hexdigest()
def main(check=False):
 source=SRC/'skmar.psx';psx=PSX(source);normals={};polygons=0;dots=[]
 for oi,o in enumerate(psx.objects):
  off=psx.model_offsets[o[6]];_,nv,nn,nf=struct.unpack_from('<4H',psx.d,off);verts=[struct.unpack_from('<hhhh',psx.d,off+28+8*i) for i in range(nv)];nbase=off+28+nv*8;p=nbase+nn*8;translation=[o[1]/4096,-o[2]/4096,o[3]/4096]
  for fi in range(nf):
   flags,size=struct.unpack_from('<HH',psx.d,p);ids=list(psx.d[p+4:p+8]);plane,surface=struct.unpack_from('<HH',psx.d,p+12)
   if flags&128 and surface&64:
    assert plane<nn;normal=list(struct.unpack_from('<hhh',psx.d,nbase+plane*8));polygons+=1
    for tri in ([[0,1,2]] if flags&16 else [[0,1,2],[2,1,3]]):
     points=[[verts[ids[k]][0]+translation[0],-verts[ids[k]][1]+translation[1],verts[ids[k]][2]+translation[2]] for k in tri];key=(oi,*[tuple(v) for v in points]);assert key not in normals;normals[key]=normal
   p+=size
 path=OUT/'marseille.json';data=json.loads(path.read_text(encoding='utf-8'));geometry={k:v for k,v in data.items() if k!='collision'};positions=[{k:v for k,v in f.items() if k!='nativeGuideNormal'} for f in data['collision']];attached=[]
 for index,f in enumerate(data['collision']):
  if not(f['flags']&128 and f['surface']&64):continue
  key=(f['object'],tuple(f['a']),tuple(f['b']),tuple(f['c']));n=normals.pop(key);a=[f['b'][j]-f['a'][j] for j in range(3)];b=[f['c'][j]-f['a'][j] for j in range(3)];cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];length=math.sqrt(sum(x*x for x in cross));converted=[n[0],-n[1],n[2]];dots.append(sum(cross[j]*converted[j] for j in range(3))/max(1,length*4096))
  if check:assert f.get('nativeGuideNormal')==n
  else:f['nativeGuideNormal']=n
  attached.append(dict(collisionIndex=index,object=f['object'],normal=n))
 assert not normals;report=dict(method=__doc__,source=source.name,sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(),polygons=polygons,triangles=len(attached),unchangedSceneSha256=digest(geometry),unchangedCollisionGeometrySha256=digest(positions),minDerivedNormalDot=min(dots),maxDerivedNormalDot=max(dots),faces=attached)
 if not check:path.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');(REPO/'tools/marseille-guide-normals-302.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n')
 print({k:report[k] for k in ['polygons','triangles','minDerivedNormalDot','maxDerivedNormalDot']})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');main(p.parse_args().check)
