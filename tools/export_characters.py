"""Export the original playable skater assemblies and their own skinning rigs."""
import json
from convert_hangar_assets import PSX,SRC,OUT,convert
from decode_hangar_animations import export_rig

ROSTER=[('hawk','Tony Hawk','hawk2b'),('burnquist','Bob Burnquist','burnq2b'),
 ('campbell','Kareem Campbell','campb2b'),('glifberg','Rune Glifberg','glif2b'),
 ('koston','Eric Koston','koston2b'),('lasek','Bucky Lasek','lasek2b'),
 ('mullen','Rodney Mullen','mullen2b'),('muska','Chad Muska','muska2b'),
 ('reynolds','Andrew Reynolds','rynld2b'),('rowley','Geoff Rowley','rowley2b'),
 ('steamer','Elissa Steamer','steam2b'),('thomas','Jamie Thomas','thomas2b')]
roster=[]
for id,name,source in ROSTER:
 if id=='hawk':model='skater.json';rig='skater-animation-rig.json'
 else:
  prefix='skater-'+id;model=prefix+'.json';rig=prefix+'-rig.json'
  s=PSX(SRC/(source+'.psx'));assert s.nm==s.no==19
  textures=s.export_textures(prefix);result=convert(s,textures,prefix,parts=True)
  assert not result['missingTextures'],(id,result['missingTextures'])
  export_rig(source+'.psx',prefix,rig)
 roster.append(dict(id=id,name=name,model='assets/'+model,rig='assets/'+rig,source=source+'.psx'))
(OUT/'characters.json').write_text(json.dumps(roster,indent=2)+'\n')
