"""Verify bundled playlist MP3 metadata, complete decoding and file hashes."""
import hashlib,json,pathlib,subprocess
REPO=pathlib.Path(__file__).resolve().parents[1]
manifest=json.loads((REPO/'dist/assets/music/playlist.json').read_text(encoding='utf-8'));rows=[]
for track in manifest['tracks']:
 path=REPO/'dist'/track['path'];info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_name,codec_type,sample_rate,channels','-of','json',str(path)],text=True))
 assert len(info['streams'])==1 and info['streams'][0]['codec_name']=='mp3',track['id']
 assert abs(float(info['format']['duration'])-track['duration'])<.2,track['id']
 result=subprocess.run(['ffmpeg','-hide_banner','-v','error','-i',str(path),'-map','0:a:0','-f','null','-'],capture_output=True,text=True);assert result.returncode==0 and not result.stderr.strip(),(track['id'],result.stderr)
 rows.append(dict(id=track['id'],path=track['path'],bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),duration=float(info['format']['duration']),stream=info['streams'][0],fullDecode=True))
report=dict(method='ffprobe verifies one MP3 stream and manifest duration; ffmpeg decodes every complete file to the null sink. This validates files, not browser/device audibility or autoplay.',ffmpeg=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0],tracks=rows)
(REPO/('tools/music-validation-'+json.loads((REPO/'package.json').read_text(encoding='utf-8'))['version'].removeprefix('0.').replace('.','')+'.json')).write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(dict(tracks=len(rows),bytes=sum(r['bytes'] for r in rows),fullDecode=all(r['fullDecode'] for r in rows))))
