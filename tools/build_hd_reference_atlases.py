"""Rebuild the inspection/reference sheets; never edits generated final assets."""
import argparse,json,pathlib
from PIL import Image
parser=argparse.ArgumentParser();parser.add_argument('--output',type=pathlib.Path,required=True);args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
root=pathlib.Path(__file__).resolve().parents[1];layout=json.loads((root/'tools/hd-skater-park-layout.json').read_text());groups={}
for row in layout:groups.setdefault(row['atlas'],[]).append(row)
for name,rows in groups.items():
 sheet=Image.new('RGBA',(1024,1024),(100,100,100,255))
 for row in rows:
  im=Image.open(root/'dist'/row['source']).convert('RGBA').resize((256,256),Image.Resampling.NEAREST)
  sheet.paste(im,(row['column']*256,row['row']*256))
 sheet.save(args.output/(name+'-reference.png'))
print('Wrote',len(groups),'registered 4x4 references to',args.output)
