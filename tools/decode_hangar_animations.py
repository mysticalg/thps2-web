"""THPS2 PS1 compressed animation extractor.
Channel decoder adapted from MIT neversoft-multitool PsxAnimDecompressor.cs.
See THIRD-PARTY-ANIMATION-LICENSE.txt. Data/PSH mapping read from supplied disc.
Outputs model-indexed absolute part matrices, Y up, in level mesh units.
"""
import pathlib,struct,json,math,sys,hashlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from convert_hangar_assets import PSX,SRC,OUT

def s16(x):return (x+32768)%65536-32768

def stream(d,p,frames):
 header=d[p];p+=1;interval=(header>>4)+1;mode=header&15
 if mode==15:return [0]*frames,p
 val=struct.unpack_from('<h',d,p)[0];p+=2
 if mode==14:return [val]*frames,p
 samples=[val];n=(frames-1)//interval;remainder=(frames-1)%interval;bit=0
 for span in [interval]*n+([remainder] if remainder else []):
  if mode==0:endpoint=struct.unpack_from('<h',d,p)[0];p+=2;delta=endpoint-val
  else:
   width=mode+1;window=int.from_bytes(d[p:p+3],'big');delta=(window>>(24-bit-width))&((1<<width)-1)
   if delta&(1<<(width-1)):delta-=1<<width
   bit+=width;p+=bit//8;bit%=8;endpoint=s16(val+delta)
  inc=int(delta/span)
  for _ in range(span-1):val=s16(val+inc);samples.append(val)
  val=endpoint;samples.append(val)
 if bit:p+=1
 if len(samples)!=frames:raise ValueError('Incorrect decoded sample count')
 return samples,p

def mul(a,b):return [[sum(a[i][k]*b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
def rotate(r,v):return [sum(r[i][k]*v[k] for k in range(3)) for i in range(3)]
def rotation(x,y,z):
 x,y,z=[v*math.tau/4096 for v in [x,y,z]];sx,cx=math.sin(x),math.cos(x);sy,cy=math.sin(y),math.cos(y);sz,cz=math.sin(z),math.cos(z)
 rx=[[1,0,0],[0,cx,-sx],[0,sx,cx]];ry=[[cy,0,sy],[0,1,0],[-sy,0,cy]];rz=[[cz,-sz,0],[sz,cz,0],[0,0,1]]
 return mul(mul(ry,rx),rz)

def decode(index,a):
 base,size=a.tags[44];off,n=struct.unpack_from('<II',a.d,base+4+8*index);p=base+off;channels=[]
 for bone in range(a.nm):
  bc=[]
  for c in range(6):samples,p=stream(a.d,p,n);bc.append(samples)
  channels.append(bc)
 nextoff=struct.unpack_from('<I',a.d,base+4+8*(index+1))[0] if index+1<a.u(base) else size
 if p!=base+nextoff and not (index+1==a.u(base) and base+nextoff-p<=3 and not any(a.d[p:base+nextoff])):raise ValueError(f'Animation {index} extent mismatch {p-base} != {nextoff}')
 return channels,n,p-base-off

def matrices(channels,n,parents):
 frames=[]
 model_to_anim=[0,2,3,1,5,6,4,7,8,9,10,11,12,13,14,15,16,17,18]
 for frame in range(n):
  rots=[rotation(*(channels[b][c][frame] for c in range(3))) for b in range(19)];ts=[None]*19
  def world(b):
   if ts[b] is not None:return ts[b]
   t=[channels[b][c][frame] for c in range(3,6)];parent=parents[b]
   if parent!=b:
    pt=world(parent);rt=rotate(rots[parent],t);t=[rt[i]+pt[i] for i in range(3)]
   ts[b]=t;return t
  pose=[]
  for model,anim in enumerate(model_to_anim):
   r=rots[anim];t=world(anim);flip=[1,-1,1]
   pose.append([round(r[i][j]*flip[i]*flip[j],6) for i in range(3) for j in range(3)]+[round(t[i]/16*flip[i],6) for i in range(3)])
  frames.append(pose)
 return frames

def export_rig(source='hawk2b.psx',prefix='hawk',filename='skater-animation-rig.json'):
 s=PSX(SRC/source);models=s.models();anchors=[]
 for mi,m in enumerate(models):
  for vi,v in enumerate(m['vertices']):
   if v[3]==1:anchors.append((mi,v))
 groups={}
 for oi,o in enumerate(s.objects):
  mi=o[6];m=models[mi]
  for face in m['faces']:
   if face['flags']&0x80 and not face['flags']&0x40:continue
   key=s.texture_names[face['texture']] if face['texture'] is not None else None
   texture=f'assets/{prefix}-{key:08x}.png' if key is not None else None
   groupkey=(oi,texture)
   if groupkey not in groups:groups[groupkey]=dict(object=oi,model=mi,texture=texture,localPositions=[],joints=[])
   group=groups[groupkey]
   for tri in ([[0,1,2]] if face['count']==3 else [[0,1,2],[2,1,3]]):
    for k in tri:
     v=m['vertices'][face['indices'][k]];joint=mi
     if v[3]==2:joint,v=anchors[v[1]]
     group['localPositions'].extend([v[0]/16,-v[1]/16,v[2]/16]);group['joints'].append(joint)
 rig=dict(source=source,units='level integer mesh units; Y up',meshes=list(groups.values()))
 (OUT/filename).write_text(json.dumps(rig,separators=(',',':')))

if __name__=='__main__':
 a=PSX(SRC/'sk2anim.psx');p,n=a.tags[0x52454948];parents=list(struct.unpack_from('<19H',a.d,p));clips=[];allclips=[];audit=[]
 names={35:'wallride-left',36:'wallride-right',0:'ride',1:'push',3:'push-recover',4:'ollie',5:'landing',8:'crouch',14:'air',26:'air-crouched',27:'air-upright',20:'kickflip',21:'heelflip',108:'shoveit',107:'frontside-shoveit',53:'360-shoveit',15:'indy',112:'melon',114:'mute',115:'nosegrab',118:'tailgrab',40:'manual',41:'nose-manual',42:'fifty-fifty',65:'manual-enter',66:'nose-manual-enter',68:'fifty-fifty-enter',54:'bail',46:'bail-side',56:'bail-forward',99:'backside-noseslide',128:'backside-boardslide'}
 names[25]='landing-crouched'
 names[130]='stance-switch'
 for i in range(a.u(a.tags[44][0])):
  ch,n,consumed=decode(i,a);audit.append(dict(index=i,frames=n,compressedBytes=consumed))
  clip=dict(index=i,name=names.get(i,f'clip-{i}'),frameCount=n,fps=30,frames=matrices(ch,n,parents));allclips.append(clip)
  if i in (35,36):clip['playback']=dict(start=0,entryEnd=n-1,holdFrom=7,holdTo=9,holdRate=1)
  if i in names:clips.append(dict(clip))
 # Retail on-rail scripts use their own entry and held pose. Validate these
 # direct animation-set records rather than inferring the pose from its name.
 tricks=(SRC/'tricks.bin').read_bytes()
 grind_evidence=[
  dict(name='five-oh',label='FS 5-0',labelOffset=19535,entryOffset=19552,entryIndex=65,poseOffset=19569,poseIndex=40),
  dict(name='nosegrind',label='FS NoseGrind',labelOffset=19849,entryOffset=19872,entryIndex=66,poseOffset=19889,poseIndex=41),
  dict(name='backside-tailslide',label='BS Tailslide',labelOffset=16896,poseOffset=16922,poseIndex=100),
  dict(name='backside-boardslide',label='BS Boardslide',labelOffset=17159,poseOffset=17189,poseIndex=128),
  dict(name='fifty-fifty',label='FS 50-50',labelOffset=20183,entryOffset=20202,entryIndex=68,poseOffset=20219,poseIndex=42)]
 for evidence in grind_evidence:
  assert tricks[evidence['labelOffset']+1:].startswith(evidence['label'].encode()+b'\0')
  for role in ['entry','pose']:
   if role+'Offset' in evidence:
    offset=evidence[role+'Offset'];assert tricks[offset]==1 and struct.unpack_from('<H',tricks,offset+1)[0]==evidence[role+'Index']
  if not any(c['name']==evidence['name'] for c in clips):
   clips.append(dict(allclips[evidence['poseIndex']],name=evidence['name']))
 profiles={
  'five-oh':dict(start=5,entryEnd=5,holdFrom=5,holdTo=12,holdRate=.5),
  'nosegrind':dict(start=5,entryEnd=5,holdFrom=5,holdTo=14,holdRate=.5),
  'backside-tailslide':dict(start=0,entryEnd=24,holdFrom=24,holdTo=20,holdRate=1/3),
  'backside-boardslide':dict(start=6,entryEnd=26,holdFrom=26,holdTo=19,holdRate=1),
  'fifty-fifty':dict(start=0,entryEnd=0,holdFrom=0,holdTo=13,holdRate=.5)}
 for clip in clips:
  if clip['name'] in profiles:
   clip['playback']=profiles[clip['name']]
   # Full-bank frame counts are authoritative for the held range.
   if clip['name']=='fifty-fifty':clip['playback']['holdTo']=clip['frameCount']-1
 (OUT/'grind-animation-evidence.json').write_text(json.dumps(dict(source='tricks.bin',sha256=hashlib.sha256(tricks).hexdigest(),scripts=grind_evidence),indent=2)+'\n')
 grab_evidence=[
  dict(name='indy',index=15,labelOffset=24181,entryOffset=24190,gateOffset=24194,gate=10,holdOffset=24223,holdTo=21,releaseOffset=24253),
  dict(name='tailgrab',index=118,labelOffset=24281,entryOffset=24294,gateOffset=24298,gate=13,holdOffset=24327,holdTo=23,releaseOffset=24361),
  dict(name='melon',index=112,labelOffset=24499,entryOffset=24509,gateOffset=24513,gate=13,holdOffset=24542,holdTo=22,releaseOffset=24573),
  dict(name='nosegrab',index=115,labelOffset=24800,entryOffset=24813,gateOffset=24817,gate=12,holdOffset=24846,holdTo=19,releaseOffset=24880)]
 for evidence in grab_evidence:
  offset=evidence['labelOffset'];assert tricks[offset]==0x0b and tricks[offset+1:tricks.index(0,offset+1)].decode().lower()==evidence['name']
  offset=evidence['entryOffset'];assert tricks[offset]==1 and struct.unpack_from('<H',tricks,offset+1)[0]==evidence['index']
  for role,opcode,value in [('gate',0x0d,evidence['gate']),('hold',0x18,evidence['holdTo']),('release',0x1d,20)]:
   offset=evidence[role+'Offset'];assert tricks[offset]==opcode and struct.unpack_from('<H',tricks,offset+1)[0]==value
  assert tricks[evidence['releaseOffset']+3]==3 # reverse playback
  clip=next(c for c in clips if c['name']==evidence['name'])
  assert clip['index']==evidence['index'] and 0<=evidence['gate']<clip['frameCount'] and 0<=evidence['holdTo']<clip['frameCount']-1
  clip['grab']=dict(gate=evidence['gate'],holdTo=evidence['holdTo'],releaseRate=20/30)
 (OUT/'grab-animation-evidence.json').write_text(json.dumps(dict(source='tricks.bin',sha256=hashlib.sha256(tricks).hexdigest(),scripts=grab_evidence),indent=2)+'\n')
 evidence_file=OUT/'animation-name-evidence.json'
 if evidence_file.exists():
  names_evidence=json.loads(evidence_file.read_text())
  if not any(r['name']=='landing-crouched' for r in names_evidence):
   names_evidence.append(dict(index=25,name='landing-crouched',originalScriptLabel=None,tricksByteOffset=None,evidence='demo HandleJump selects slot25 from frame3 when crouched on landing',isOriginalEnumName=False))
  if not any(r['name']=='stance-switch' for r in names_evidence):
   names_evidence.append(dict(index=130,name='stance-switch',originalScriptLabel=None,tricksByteOffset=None,evidence='retail stance trigger8001ee0c requests130; demo HandlePhysicsStates selects0x82 for RightTwo.Triggered',isOriginalEnumName=False))
  for evidence in grind_evidence:
   record=next((r for r in names_evidence if r['name']==evidence['name']),None)
   if record is None:record={};names_evidence.append(record)
   record.update(index=evidence['poseIndex'],name=evidence['name'],originalScriptLabel=evidence['label'],tricksByteOffset=evidence['labelOffset']+1,poseOpcodeOffset=evidence['poseOffset'],evidence='retail tricks.bin original label and validated animation-set opcode',isOriginalEnumName=False)
  evidence_file.write_text(json.dumps(names_evidence,indent=2)+'\n')
 out=dict(source='sk2anim.psx',format='Each frame has 19 model-indexed matrices; each [9 row-major rotation cells,3 absolute translations], all Y up and translation /16',modelToAnimationBone=[0,2,3,1,5,6,4,7,8,9,10,11,12,13,14,15,16,17,18],clips=clips)
 table=OUT/'trick-table.json'
 if table.exists():
  bank=json.loads(table.read_text());indices=(set(bank['airAnimationIndices'])|set(bank.get('manualAnimationIndices',[]))|set(bank.get('grindAnimationIndices',[]))|set(bank.get('lipAnimationIndices',[])))-{c['index'] for c in clips}
  clips.extend(dict(allclips[i]) for i in sorted(indices))
 (OUT/'animations.json').write_text(json.dumps(out,separators=(',',':')))
 (OUT/'animations-all.json').write_text(json.dumps(dict(out,clips=allclips),separators=(',',':')))
 (OUT/'animation-audit.json').write_text(json.dumps(audit,indent=2));export_rig()
 print('Decoded',len(audit),'slots;',sum(x['frames'] for x in audit),'frames; exported',[(x['index'],x['name'],x['frameCount']) for x in clips])
