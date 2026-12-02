"""Corroborate decompiled presets with retail bytes; emit analytic camera fixtures."""
import hashlib,json,math,pathlib,struct
from convert_hangar_assets import ROOT

exe=ROOT/'work/SLUS_010.66';data=exe.read_bytes();load=struct.unpack_from('<I',data,0x18)[0]
label=data.index(b'Default\0');pointer=struct.pack('<I',load+label-0x800)
default=next(i-8 for i in range(len(data)) if data[i:i+4]==pointer and data[i-8:i-2]==struct.pack('<3h',-140,118,386))
presets=[]
for index in range(5):
 offset=default+(index-2)*12;y,pitch,distance,name=struct.unpack_from('<hhh2xI',data,offset);name=name-load+0x800
 presets.append(dict(index=index,name=data[name:data.index(0,name)].decode(),offset=offset,yOffset=y,pitch=pitch,distance=distance))
assert [p['name'] for p in presets]==['Very Far','Far','Default','Close','Headshot']
source=ROOT/'work/thps2-demo-decomp-audio/src/CAMERA.cpp'
report=json.loads((source.parents[1]/'build/report.json').read_text())
camera=next(u for u in report['units'] if u['name']=='CAMERA')
required=['AI__7CCamera','CM_Normal__7CCamera','MoveToDesiredPos__7CCameraUi','LoadIntoMikeCamera__7CCamera']
matches=[dict(name=f['name'],match=f['fuzzy_match_percent']) for f in camera['functions'] if f['name'] in required]
assert len(matches)==4 and all(f['match']==100 for f in matches)
def fixture(name,distance,y_offset,pitch):
 angle=pitch*math.tau/4096;s,c=math.sin(angle),math.cos(angle)
 return dict(name=name,distance=distance,yOffset=y_offset,pitch=pitch,forward=[0,-s,c],offset=[0,(-y_offset*c+distance*s)/80,(-y_offset*s-distance*c)/80])
instruction=struct.unpack_from('<I',data,0x80077670-load+0x800)[0]
assert instruction==0x240372d8 # addiu v1,zero,29400: retail saturated pull-in
fixtures=[fixture('default-rest',386,-140,118),fixture('far-rest',946,-268,0),
 fixture('guided-no-trick',513,-140,1024-450+118),
 fixture('guided-trick',513-30*29400/4096,-140+49*30*8000/30/4096,1024-450)]
result=dict(retailExeSha256=hashlib.sha256(data).hexdigest(),decompileSha256=hashlib.sha256(source.read_bytes()).hexdigest(),decompileBuild='THPS2 competition demo',matchedFunctions=matches,presets=presets,fixtures=fixtures,
 retailPullInInstruction=dict(address='0x80077670',word=hex(instruction),perMph=29400),notes='Fixtures are independent analytic evaluation of the decompiled no-obstruction basis with the retail saturated pull-in instruction, not full retail runtime captures. Speed-lag513 is the integer fixed point at32MPH; big-air MPH caps at30.')
out=pathlib.Path(__file__).resolve().parents[1]/'tests/camera-source-evidence.json';out.write_text(json.dumps(result,indent=2)+'\n')
print('Verified retail presets at',hex(default),'and wrote',out.name)
