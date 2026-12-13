"""Render compact GM presets from the same user-provided SoundFont as the piano.
Usage: python scripts/prepare-gm-samples.py soundfont.sf2
Only piano-page requests load these files. Sustained presets use a crossfaded loop.
"""
import argparse,ctypes as c,ctypes.util,pathlib,json,subprocess,hashlib,array
parser=argparse.ArgumentParser();parser.add_argument('soundfont');args=parser.parse_args()
lib=c.CDLL(ctypes.util.find_library('fluidsynth'))
def fn(name,types,ret=c.c_int):
 f=getattr(lib,name);f.argtypes=types;f.restype=ret;return f
P=c.c_void_p;I=c.c_int
settings=fn('new_fluid_settings',[],P)()
fn('fluid_settings_setnum',[P,c.c_char_p,c.c_double])(settings,b'synth.sample-rate',44100)
fn('fluid_settings_setnum',[P,c.c_char_p,c.c_double])(settings,b'synth.gain',.4)
for setting in [b'synth.reverb.active',b'synth.chorus.active']:fn('fluid_settings_setint',[P,c.c_char_p,I])(settings,setting,0)
synth=fn('new_fluid_synth',[P],P)(settings)
sfid=fn('fluid_synth_sfload',[P,c.c_char_p,I])(synth,args.soundfont.encode(),1);assert sfid>=0
font=fn('fluid_synth_get_sfont_by_id',[P,I],P)(synth,sfid)
preset=fn('fluid_sfont_get_preset',[P,I,I],P);name=fn('fluid_preset_get_name',[P],c.c_char_p)
select=fn('fluid_synth_program_select',[P,I,I,I,I]);on=fn('fluid_synth_noteon',[P,I,I,I]);clear=fn('fluid_synth_all_sounds_off',[P,I]);write=fn('fluid_synth_write_float',[P,I,P,I,I,P,I,I])
out=pathlib.Path(__file__).resolve().parent.parent/'public/audio/gm-sgm';out.mkdir(parents=True,exist_ok=True)
catalog=[]
for program in range(129):
 bank=128 if program==128 else 0;number=0 if program==128 else program
 definition=preset(font,bank,number);assert definition,(bank,number)
 label='Standard Drum Kit' if program==128 else name(definition).decode('utf8',errors='replace')
 if program==0:
  catalog.append({'program':0,'name':label,'piano':True});continue
 dense={1,4,5,24,25,32,33,40,42,48,49,56,65,73,80,88}
 notes=list(range(21,109)) if program==128 else list(range(24,109,6 if program in dense else 12))
 loop=(16<=program<=23 or 40<=program<=44 or 48<=program<=103)
 folder=out/str(program);folder.mkdir(exist_ok=True)
 assert select(synth,0,sfid,bank,number)==0
 for note in notes:
  dest=folder/f'{note}.ogg'
  if dest.exists():continue
  clear(synth,0);on(synth,0,note,96)
  frames=132300;buf=(c.c_float*(frames*2))();write(synth,frames,buf,0,2,buf,1,2)
  stereo=array.array('f',bytes(buf));peak=max(abs(v) for v in stereo);scale=min(1,.75/peak) if peak else 1
  if scale<1:stereo=array.array('f',(v*scale for v in stereo))
  if loop:
   end=int(2.4*44100);fade=int(.15*44100);start=int(.6*44100)
   for i in range(fade):
    mix=i/fade
    for ch in range(2):
     index=(end-fade+i)*2+ch;stereo[index]=stereo[index]*(1-mix)+stereo[(start-fade+i)*2+ch]*mix
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','2','-i','pipe:0','-codec:a','libvorbis','-q:a','2',str(dest)],input=stereo.tobytes(),check=True)
 item={'program':program,'name':label,'notes':notes,'loop':loop}
 if loop:item.update(loopStart=.6,loopEnd=2.4)
 catalog.append(item)
 if program%16==15:print('Rendered presets',program+1,flush=True)
manifest={'sourceSha256':hashlib.sha256(pathlib.Path(args.soundfont).read_bytes()).hexdigest(),'sampleRate':44100,'format':'ogg','channels':2,'quality':2,'presets':catalog}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
fn('delete_fluid_synth',[P],None)(synth);fn('delete_fluid_settings',[P],None)(settings)
for old in out.rglob('*.mp3'):old.unlink()
print('GM bank complete',len(catalog),flush=True)

import sys
subprocess.run([sys.executable,str(pathlib.Path(__file__).resolve().with_name('calibrate-piano-levels.py'))],check=True)
