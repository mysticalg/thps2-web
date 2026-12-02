"""Convert THPS2 PS1 PSX meshes and palette textures to browser JSON/PNG.
Format reference: https://gist.github.com/iamgreaser/b54531e41d77b69d7d13391deb0ac6a5
Coordinates retain integer mesh units, translations /4096; Y flipped to up.
"""
import pathlib,struct,json,collections
from PIL import Image
ROOT=next((p for p in pathlib.Path(__file__).resolve().parents if (p/'outputs/thps2-research/extracted/assets').exists()),pathlib.Path(__file__).resolve().parents[1])
SRC=ROOT/'outputs/thps2-research/extracted/assets'
OUT=ROOT/'outputs/thps2-hangar/dist/assets'
OUT.mkdir(parents=True,exist_ok=True)

class PSX:
 def __init__(self,path):
  self.path=path;self.d=path.read_bytes();d=self.d
  if d[:4]!=b'\x04\x00\x02\x00':raise ValueError('Unsupported version')
  self.no=self.u(8);self.objects=[struct.unpack_from('<IiiiIHHhhII',d,12+36*i) for i in range(self.no)]
  p=12+36*self.no;self.nm=self.u(p);self.model_offsets=[self.u(p+4+4*i) for i in range(self.nm)]
  p=self.u(4);self.tags={}
  while self.u(p)!=0xffffffff:
   t,n=self.u(p),self.u(p+4);self.tags[t]=(p+8,n);p+=8+n
  p+=4;self.names=[self.u(p+4*i) for i in range(self.nm)];p+=4*self.nm
  nt=self.u(p);p+=4;self.texture_names=[self.u(p+4*i) for i in range(nt)];p+=4*nt
  self.palettes={}
  for count in [16,256]:
   n=self.u(p);p+=4
   for i in range(n):
    key=self.u(p);p+=4;self.palettes[key]=struct.unpack_from('<'+'H'*count,d,p);p+=2*count
  n=self.u(p);p+=4;self.texture_offsets=[self.u(p+4*i) for i in range(n)]
 def u(self,p):return struct.unpack_from('<I',self.d,p)[0]
 def export_textures(self,prefix):
  textures={}
  for off in self.texture_offsets:
   flags,ncolors,palette_id,nameindex,w,h=struct.unpack_from('<4I2H',self.d,off)
   align=4 if ncolors==16 else 2 if ncolors==256 else 1
   aw=(w+align-1)//align*align;ah=(h+align-1)//align*align
   size=aw*ah*(.5 if ncolors==16 else 1 if ncolors==256 else 2)
   raw=self.d[off+20:off+20+int(size)];palette=self.palettes.get(palette_id)
   if len(raw)!=int(size):raise ValueError('Truncated texture')
   rgba=bytearray()
   for y in range(h):
    for x in range(w):
     i=y*aw+x
     if ncolors==16:color=palette[(raw[i//2]>>(4*(i%2)))&15]
     elif ncolors==256:color=palette[raw[i]]
     elif ncolors==65536:color=struct.unpack_from('<H',raw,2*i)[0]
     else:raise ValueError('Unknown palette depth')
     rgba.extend((((color&31)*255+15)//31,(((color>>5)&31)*255+15)//31,(((color>>10)&31)*255+15)//31,0 if (color&0x7fff)==0 or ((color&31)>=30 and ((color>>10)&31)>=30 and ((color>>5)&31)<=1) else 255))
   key=self.texture_names[nameindex];filename=f'{prefix}-{key:08x}.png'
   # Transparent color-key RGB must not contaminate generated mipmaps.
   # Bleed nearest opaque RGB into alpha0 texels while preserving alpha0.
   from collections import deque
   q=deque(i for i in range(w*h) if rgba[4*i+3]);seen=bytearray(1 if rgba[4*i+3] else 0 for i in range(w*h))
   while q:
    i=q.popleft();x=i%w;y=i//w
    for ni in ([i-1] if x else [])+([i+1] if x+1<w else [])+([i-w] if y else [])+([i+w] if y+1<h else []):
     if not seen[ni]:
      seen[ni]=1;rgba[4*ni:4*ni+3]=rgba[4*i:4*i+3];q.append(ni)
   Image.frombytes('RGBA',(w,h),bytes(rgba)).save(OUT/filename)
   textures[key]=dict(path='assets/'+filename,width=w,height=h,flags=flags,colors=ncolors)
  return textures
 def models(self):
  models=[]
  for off in self.model_offsets:
   flags,nv,np,nf=struct.unpack_from('<4H',self.d,off)
   verts=[struct.unpack_from('<hhhh',self.d,off+28+8*i) for i in range(nv)]
   p=off+28+8*(nv+np);faces=[]
   for _ in range(nf):
    base,n=struct.unpack_from('<HH',self.d,p)
    if n<16 or p+n>self.u(4):raise ValueError('Invalid face size')
    ids=list(self.d[p+4:p+8]);count=3 if base&16 else 4
    if max(ids[:count])>=nv:raise ValueError('Invalid vertex index')
    rgb=list(self.d[p+8:p+12]);plane,surface=struct.unpack_from('<HH',self.d,p+12)
    q=p+16;texture=None
    if base&2:texture=self.u(q);q+=4
    uv=[(0,0)]*4
    if base&1:uv=[tuple(self.d[q+2*i:q+2*i+2]) for i in range(4)]
    faces.append(dict(indices=ids,count=count,flags=base,surface=surface,texture=texture,uv=uv,rgb=rgb))
    p+=n
   models.append(dict(vertices=verts,faces=faces,flags=flags))
  return models

def convert(psx,textures,name,parts=False,level_collision=False):
 models=psx.models();groups={};collision=[];skaterVerts=None;skaterPivots=None
 if name=='skater' or name.startswith('skater-'):
  tagp,tagn=psx.tags[0x2a];framep=tagp+psx.u(tagp+4)
  poses=[struct.unpack_from('<12h',psx.d,framep+24*i) for i in range(psx.nm)]
  skaterPivots=[[v[9]/16,-v[10]/16,v[11]/16] for v in poses]
  skaterVerts=[];anchors=[]
  for mi,m in enumerate(models):
   mat=poses[mi];vs=[]
   for v in m['vertices']:
    xyz=[(sum(mat[3*ax+k]*v[k]/4096 for k in range(3))+mat[9+ax])/16 for ax in range(3)];xyz[1]=-xyz[1];vs.append(xyz)
    if v[3]==1:anchors.append(xyz)
   skaterVerts.append(vs)
  for mi,m in enumerate(models):
   for vi,v in enumerate(m['vertices']):
    if v[3]==2:skaterVerts[mi][vi]=anchors[v[1]]
 bounds=[[float('inf')]*3,[float('-inf')]*3];objects=[];missing=set()
 for oi,o in enumerate(psx.objects):
  mi=o[6];m=models[mi];translation=[o[1]/4096,-o[2]/4096,o[3]/4096]
  if skaterPivots:translation=skaterPivots[mi]
  rgbptr=o[-1]
  if not rgbptr and 0x73424752 in psx.tags:rgbptr=psx.tags[0x73424752][0]
  objects.append(dict(index=oi,model=mi,name=f'{name}_object_{oi}_model_{mi}',position=translation,modelHash=f'{psx.names[mi]:08x}'))
  verts=skaterVerts[mi] if skaterVerts else [[v[0]+translation[0],-v[1]+translation[1],v[2]+translation[2]] for v in m['vertices']]
  objects[-1]['bounds']=[[min(v[ax] for v in verts) for ax in range(3)],[max(v[ax] for v in verts) for ax in range(3)]] if verts else [translation,translation]
  for v in verts:
   for ax in range(3):bounds[0][ax]=min(bounds[0][ax],v[ax]);bounds[1][ax]=max(bounds[1][ax],v[ax])
  for face in m['faces']:
   f=face['flags'];ids=face['indices'];triangles=[[0,1,2]] if face['count']==3 else [[0,1,2],[2,1,3]]
   texkey=psx.texture_names[face['texture']] if face['texture'] is not None else None
   tex=textures.get(texkey)
   if texkey is not None and not tex:missing.add(f'{texkey:08x}')
   texture=tex['path'] if tex else None
   if f&0x800 and rgbptr:
    colors=[list(psx.d[rgbptr+4*i:rgbptr+4*i+3]) for i in face['rgb']]
   elif f&0x800:colors=[[128,128,128]]*4
   else:colors=[face['rgb'][:3]]*4
   for tri in triangles:
    a,b,c=[verts[ids[k]] for k in tri]
    if level_collision or name in ('hangar','marseille'):collision.append(dict(a=a,b=b,c=c,flags=f,surface=face['surface'],object=oi))
    # Opaque disc faces toggle draw-enable on load; semi-transparent faces
    # keep bit7 as part of their ABR blend rate (M3dInit_ParsePSX).
    if f&0x80 and not f&0x40:continue
    key=(oi if parts else -1,texture)
    if key not in groups:groups[key]=dict(name=f'{name}_part_{oi}' if parts else name,object=oi if parts else None,model=mi if parts else None,texture=texture,positions=[],uvs=[],colors=[],objectIds=[],faceFlags=[],surfaceFlags=[])
    g=groups[key];g['objectIds'].append(oi);g['faceFlags'].append(f);g['surfaceFlags'].append(face['surface'])
    for k in tri:
     g['positions'].extend(verts[ids[k]])
     u,v=face['uv'][k]
     g['uvs'].extend([u/tex['width'],1-v/tex['height']] if tex else [0,0])
     # PS1 modulation uses 128 as neutral, retaining baked shading.
     g['colors'].extend([x/128 for x in colors[k]])
 result=dict(name=name,source=psx.path.name,meshes=list(groups.values()),collision=collision,bounds=bounds,objects=objects,missingTextures=sorted(missing),units='PSX integer mesh units; translation /4096; Y up',uvConvention='Three Texture.flipY=true; U=u/width,V=1-v/height; source PNG rows top down')
 if 0x52454948 in psx.tags:
  p,n=psx.tags[0x52454948];result['hierarchy']=list(struct.unpack_from('<'+'H'*(n//2),psx.d,p))
 (OUT/(name+'.json')).write_text(json.dumps(result,separators=(',',':')))
 print(name,'meshes',len(groups),'triangles',sum(len(g['positions'])//9 for g in groups.values()),'collision',len(collision),'missing',sorted(missing),'bounds',bounds)
 return result

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser();parser.add_argument('--source',type=pathlib.Path,default=SRC);parser.add_argument('--output',type=pathlib.Path,default=OUT);args=parser.parse_args();SRC=args.source;OUT=args.output;OUT.mkdir(parents=True,exist_ok=True)
 level=PSX(SRC/'skhan.psx');tex=PSX(SRC/'skhan_l.psx').export_textures('hangar');convert(level,tex,'hangar')
 objects=PSX(SRC/'skhan_o.psx');tex2=objects.export_textures('hangar-object');convert(objects,{**tex,**tex2},'hangar-objects',parts=True)
 skater=PSX(SRC/'hawk2b.psx');tex3=skater.export_textures('hawk');convert(skater,tex3,'skater',parts=True)
