"""Export original shared power-up meshes, mapped by recovered POWERUP.cpp hashes."""
import argparse,hashlib,json,pathlib
import convert_hangar_assets as converter

MAPPING={
 'SPickup':('311d55d4',100),'KPickup':('2328a71c',100),
 'APickup':('2ebf22ca',100),'TPickup':('34524351',100),
 'EPickup':('29b68a16',100),'TapePickup':('7c1b2c4a',150),
 'MoneyPickup50':('260f4f80',200),'MoneyPickup100':('cc4e141f',200),
 'MoneyPickup250':('694ed947',200),'BonusPickup100':('6f0f6b9f',200),
 'BonusPickup200':('f6063a25',200),'BonusPickup500':('81010ab3',200),
}
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--source',type=pathlib.Path,default=converter.SRC);parser.add_argument('--output',type=pathlib.Path,default=converter.OUT);args=parser.parse_args()
 converter.OUT=args.output;args.output.mkdir(parents=True,exist_ok=True)
 source=args.source/'7da01b56.psx';psx=converter.PSX(source)
 textures=psx.export_textures('pickup');data=converter.convert(psx,textures,'pickup-models',parts=True)
 objects={o['modelHash']:o for o in data['objects']};data['pickupTypes']={}
 for kind,(checksum,spin) in MAPPING.items():
  obj=objects[checksum]
  data['pickupTypes'][kind]={'modelHash':checksum,'object':obj['index'],'offset':obj['position'],'spinPerFrame':spin}
 data['sourceSha256']=hashlib.sha256(source.read_bytes()).hexdigest()
 data['mappingSource']='Recovered demo POWERUP.cpp CPowerUp constructor; matching retail PSX model checksums'
 (args.output/'pickup-models.json').write_text(json.dumps(data,separators=(',',':')))
if __name__=='__main__':main()
