"""Convert provided park meshes, textures, restarts and rails for browser skating.

Geometry/collision comes from the same PSX face records. TRG positions are
aligned after the variable link array. Rail types10/11 retain native flags.
Does not claim to implement each level's career scripts or dynamic actors.
"""
import argparse,importlib.util,json,pathlib,struct,hashlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('assets',ROOT/'tools/convert_hangar_assets.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
PARKS=[('school-ii','School II','sksl2'),('ny-city','NY City','skny'),('venice-beach','Venice Beach','skven'),('skatestreet','SkateStreet','skss'),('philadelphia','Philadelphia','skph'),('bullring','The Bullring','skbul'),('chopper-drop','Chopper Drop','skb1'),('skate-heaven','Skate Heaven','skhvn'),('warehouse','Warehouse','skware'),('roswell','Roswell','skros')]
def triggers(path):
 d=path.read_bytes();count=struct.unpack_from('<I',d,8)[0];offsets=struct.unpack_from('<'+'I'*count,d,12);out=dict(restarts=[],rails=[],pickups=[])
 for i,off in enumerate(offsets):
  if off==0xffffffff or off+2==len(d) and d[off:]==b'\xff\x00':continue
  if off+4>len(d):raise ValueError('Trigger header extent')
  kind,n=struct.unpack_from('<HH',d,off)
  if kind not in (8,10,11):continue
  at=(off+4+n*2+3)&~3
  if at+14>len(d):raise ValueError('Trigger vector extent')
  links=list(struct.unpack_from('<'+'H'*n,d,off+4));x,y,z=struct.unpack_from('<iii',d,at)
  if kind==8:
   angles=list(struct.unpack_from('<3H',d,at+12));name=d[at+18:].split(b'\0')[0].decode('ascii','replace');out['restarts'].append(dict(id=i,name=name,position=[x,-y,z],angles=angles))
  else:
   flags=struct.unpack_from('<H',d,at+12)[0];out['rails'].append(dict(id=i,links=links,position=[x,-y,z],flags=0 if flags==65535 else flags))
 return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--source',type=pathlib.Path,default=m.SRC);p.add_argument('--output',type=pathlib.Path,default=m.OUT);args=p.parse_args();m.OUT=args.output;m.OUT.mkdir(parents=True,exist_ok=True);rows=[]
 for ident,name,stem in PARKS:
  geo=args.source/(stem+'.psx');tex=m.PSX(args.source/(stem+'_l.psx')).export_textures(ident);geometry=m.PSX(geo);tex.update(geometry.export_textures(ident));level=m.convert(geometry,tex,ident,level_collision=True)
  obj=m.PSX(args.source/(stem+'_o.psx'));objtex=obj.export_textures(ident+'-object');m.convert(obj,{**tex,**objtex},ident+'-objects',parts=True)
  nodes=triggers(args.source/(stem+'_t.trg'));assert nodes['restarts'],ident
  (m.OUT/(ident+'-triggers.json')).write_text(json.dumps(nodes,separators=(',',':')))
  row=dict(id=ident,name=name,source=stem,geometrySha256=hashlib.sha256(geo.read_bytes()).hexdigest(),triggersSha256=hashlib.sha256((args.source/(stem+'_t.trg')).read_bytes()).hexdigest(),bounds=level['bounds'],faces=len(level['collision']),missingTextures=level['missingTextures'],restarts=len(nodes['restarts']),rails=len(nodes['rails']));rows.append(row);print(name,'restarts',row['restarts'],'rails',row['rails'])
 (m.OUT/'park-sources.json').write_text(json.dumps(rows,indent=2)+'\n')
