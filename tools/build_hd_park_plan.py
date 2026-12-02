"""Plan registered imagegen reference sheets and admit unchanged generated PNGs.

Only reference sheets are resized/composed. Final generated PNGs are never
cropped or edited: the renderer addresses their registered4x4 cells.
"""
import argparse,collections,hashlib,json,math,pathlib,subprocess
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1];DIST=ROOT/'dist';PLAN=ROOT/'tools/hd-additional-parks-layout.json'
PARKS=['hangar','school-ii','ny-city','venice-beach','skatestreet','philadelphia','bullring','chopper-drop','skate-heaven','warehouse','roswell']
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def image_info(path):
 im=Image.open(path).convert('RGBA');return im,hashlib.sha256(str(im.size).encode()+im.tobytes()).hexdigest()
def initialize():
 registry=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {HD_TEXTURES,HD_ATLAS_REGIONS} from './dist/hd-park.js';console.log(JSON.stringify({textures:HD_TEXTURES,regions:HD_ATLAS_REGIONS}));"],cwd=ROOT,text=True))
 known={}
 for kind,records in registry.items():
  for source,value in records.items():
   if source.startswith('assets/marseille-') or any(source.startswith('assets/'+name+'-') for name in ['hawk','burnquist','campbell','glifberg','koston','lasek','mullen','muska','reynolds','rowley','steamer','thomas']):
    _,key=image_info(DIST/source);known.setdefault(key,dict(source=source,kind=kind,value=value))
 groups={};reuse=[];used=collections.defaultdict(set)
 for park in PARKS:
  usage=collections.defaultdict(lambda:dict(area=0,semi=0,opaque=0))
  for suffix in ['', '-objects']:
   for mesh in json.loads((DIST/'assets'/(park+suffix+'.json')).read_text())['meshes']:
    source=mesh['texture']
    if not source:continue
    used[park].add(source);entry=usage[source];p=mesh['positions']
    for i in range(len(p)//9):
     a,b,c=[p[i*9+j*3:i*9+j*3+3] for j in range(3)];u=[b[j]-a[j] for j in range(3)];v=[c[j]-a[j] for j in range(3)];cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
     entry['area']+=math.hypot(*cross)/12800
     entry['semi' if mesh.get('faceFlags',[0]*(len(p)//9))[i]&64 else 'opaque']+=1
  for source,usage_row in sorted(usage.items(),key=lambda kv:(-kv[1]['area'],kv[0])):
   im,key=image_info(DIST/source);record=dict(source=source,fileSha256=sha(DIST/source),pixelSha256=key,width=im.width,height=im.height,sourceAlpha=im.getextrema()[3][0]<255,area=round(usage_row['area'],3),semiFaces=usage_row['semi'],opaqueFaces=usage_row['opaque'])
   if key in known:reuse.append(dict(record,match=known[key]));continue
   if key not in groups:groups[key]=dict(park=park,source=source,aliases=[])
   groups[key]['aliases'].append(record)
 sheets=[];rows=[]
 for park in PARKS:
  unique=[g for g in groups.values() if g['park']==park]
  for start in range(0,len(unique),16):
   name=f"{park}-hd-{start//16+1:02d}";sheet=dict(name=name,park=park,columns=4,rows=4,reference=name+'-reference.png',output='assets/hd/'+name+'.png',sources=[])
   for slot,group in enumerate(unique[start:start+16]):
    sheet['sources'].append(group['source'])
    for alias in group['aliases']:rows.append(dict(alias,atlas=name,column=slot%4,row=slot//4))
   sheets.append(sheet)
 out=dict(version=1,method='Exact RGBA pixel and dimension matches only; registered4x4 imagegen edits for remaining artwork',maps={p:len(used[p]) for p in PARKS},reuse=reuse,sheets=sheets,regions=rows)
 PLAN.write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8');return out
def references(plan,directory,names):
 directory.mkdir(parents=True,exist_ok=True)
 for sheet in plan['sheets']:
  if names and sheet['name'] not in names:continue
  canvas=Image.new('RGBA',(1024,1024),(100,100,100,255))
  for slot,source in enumerate(sheet['sources']):canvas.paste(Image.open(DIST/source).convert('RGBA').resize((256,256),Image.Resampling.NEAREST),((slot%4)*256,(slot//4)*256))
  canvas.save(directory/sheet['reference'])
def register(plan):
 textures={};regions={};coverage=collections.Counter();generated=[]
 for row in plan['reuse']:
  target=textures if row['match']['kind']=='textures' else regions;target[row['source']]=row['match']['value'];coverage[row['source'].split('/')[1].rsplit('-',1)[0]]+=1
 for sheet in plan['sheets']:
  path=DIST/sheet['output']
  if not path.exists():continue
  im=Image.open(path);assert im.width==im.height and im.width>=1024,sheet['name']
  generated.append(dict(path=path.name,width=im.width,height=im.height,bytes=path.stat().st_size,sha256=sha(path)))
  for row in plan['regions']:
   if row['atlas']!=sheet['name']:continue
   # Shadow/blend-only data remains functional source colour. Opaque artwork
   # uses the restored albedo and keeps the source cutout separately.
   region=dict(path=sheet['output'],column=row['column'],row=row['row'],columns=4,rows=4,sourceAlpha=row['sourceAlpha'],atlasWidth=im.width)
   if row['semiFaces'] and not row['opaqueFaces']:region['sourceColor']=True
   regions[row['source']]=region;coverage[row['source'].split('/')[1].rsplit('-',1)[0]]+=1
 module='// Generated by tools/build_hd_park_plan.py; only admitted imagegen outputs.\nexport const SHARED_HD_TEXTURES='+json.dumps(textures,indent=1)+';\nexport const ADDITIONAL_HD_REGIONS='+json.dumps(regions,indent=1)+';\n'
 (DIST/'hd-additional-parks.js').write_text(module,encoding='utf-8')
 manifest=DIST/'assets/hd/manifest.json';data=json.loads(manifest.read_text());names={r['path'] for r in generated};data['assets']=[r for r in data['assets'] if r['path'] not in names]+generated;manifest.write_text(json.dumps(data,indent=2)+'\n',encoding='utf-8')
 print(json.dumps(dict(totalSheets=len(plan['sheets']),generatedSheets=len(generated),reusePaths=len(plan['reuse']),registeredPaths=len(textures)+len(regions),coverage=dict(coverage))))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--initialize',action='store_true');p.add_argument('--references',type=pathlib.Path);p.add_argument('--sheet',action='append',default=[]);p.add_argument('--register',action='store_true');args=p.parse_args()
 plan=initialize() if args.initialize else json.loads(PLAN.read_text())
 if args.references:references(plan,args.references,set(args.sheet))
 if args.register:register(plan)
 print('Plan:',len(plan['sheets']),'sheets,',len(plan['regions']),'source paths,',len(plan['reuse']),'exact existing matches')
