"""Measure each preset as a whole and store headroom-preserving playback gains."""
import pathlib,json,re,subprocess,tempfile,math
root=pathlib.Path(__file__).resolve().parent.parent/'public/audio'
def gain(files):
 with tempfile.NamedTemporaryFile('w',suffix='.ffconcat') as listing:
  for path in files:listing.write("file '"+str(path.resolve())+"'\n")
  listing.flush()
  result=subprocess.run(['ffmpeg','-hide_banner','-f','concat','-safe','0','-i',listing.name,'-af','volumedetect','-f','null','-'],capture_output=True,text=True,check=True)
 db=float(re.search(r'max_volume:\s*(-?[\d.]+) dB',result.stderr)[1]);peak=10**(db/20)
 return round(min(12,.7/max(peak,.0001)),5)
p=root/'piano-sgm/manifest.json';piano=json.loads(p.read_text());piano['gain']=gain([p.parent/f'{n}.mp3' for n in piano['notes']]);p.write_text(json.dumps(piano,indent=2)+'\n')
p=root/'gm-sgm/manifest.json';gm=json.loads(p.read_text())
for item in gm['presets']:
 if item.get('piano'):continue
 item['gain']=gain([p.parent/str(item['program'])/f'{n}.{gm["format"]}' for n in item['notes']])
p.write_text(json.dumps(gm,ensure_ascii=False,indent=2)+'\n');print('Calibrated piano and 128 GM presets',flush=True)
