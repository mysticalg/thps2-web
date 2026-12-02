import importlib.util,pathlib,json,struct
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--source',type=pathlib.Path,required=True);parser.add_argument('--output',type=pathlib.Path,default=pathlib.Path('dist/assets'));args=parser.parse_args();
root=pathlib.Path(__file__).resolve().parents[1];spec=importlib.util.spec_from_file_location('assets',root/'tools/convert_hangar_assets.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
src=args.source;m.OUT=args.output;m.OUT.mkdir(parents=True,exist_ok=True);level=m.PSX(src/'skmar.psx');tex=m.PSX(src/'skmar_l.psx').export_textures('marseille');m.convert(level,tex,'marseille')
o=m.PSX(src/'skmar_o.psx');tex2=o.export_textures('marseille-object');m.convert(o,{**tex,**tex2},'marseille-objects',parts=True)
d=(src/'skmar_t.trg').read_bytes();count=struct.unpack_from('<I',d,8)[0];offsets=list(struct.unpack_from('<'+'I'*count,d,12));restarts=[];rails=[]
for i,off in enumerate(offsets):
 if off+4>len(d):continue
 t,n=struct.unpack_from('<HH',d,off)
 if t not in (8,10):continue
 p=(off+4+n*2+3)&~3
 if p+12>len(d):raise ValueError('Trigger vector extent')
 links=list(struct.unpack_from('<'+'H'*n,d,off+4));x,y,z=struct.unpack_from('<iii',d,p)
 if t==8:
  angles=list(struct.unpack_from('<3H',d,p+12));name=d[p+18:].split(b'\0')[0].decode('ascii');restarts.append(dict(id=i,name=name,position=[x,-y,z],angles=angles))
 else:rails.append(dict(id=i,links=links,position=[x,-y,z],flags=struct.unpack_from('<H',d,p+12)[0]))
(m.OUT/'marseille-triggers.json').write_text(json.dumps(dict(restarts=restarts,rails=rails,pickups=[]),separators=(',',':')),encoding='utf-8')
print('Marseille restarts',restarts[:6],'rails',len(rails))
