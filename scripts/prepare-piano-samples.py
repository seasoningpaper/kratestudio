import argparse
import ctypes as c, ctypes.util, wave, subprocess, pathlib, json, hashlib
lib=c.CDLL(ctypes.util.find_library('fluidsynth'))
def fn(name,args,ret=c.c_int):
 f=getattr(lib,name);f.argtypes=args;f.restype=ret;return f
ptr=c.c_void_p;I=c.c_int
settings=fn('new_fluid_settings',[],ptr)();fn('fluid_settings_setnum',[ptr,c.c_char_p,c.c_double])(settings,b'synth.sample-rate',44100)
fn('fluid_settings_setnum',[ptr,c.c_char_p,c.c_double])(settings,b'synth.gain',0.4)
fn('fluid_settings_setint',[ptr,c.c_char_p,I])(settings,b'synth.reverb.active',0)
fn('fluid_settings_setint',[ptr,c.c_char_p,I])(settings,b'synth.chorus.active',0)
synth=fn('new_fluid_synth',[ptr],ptr)(settings)
parser=argparse.ArgumentParser(description='Render the provided SF2 piano preset into web samples.')
parser.add_argument('soundfont')
args=parser.parse_args()
source=args.soundfont
assert fn('fluid_synth_sfload',[ptr,c.c_char_p,I])(synth,source.encode(),1)>=0
fn('fluid_synth_program_change',[ptr,I,I])(synth,0,0)
write=fn('fluid_synth_write_float',[ptr,I,ptr,I,I,ptr,I,I]);on=fn('fluid_synth_noteon',[ptr,I,I,I]);off=fn('fluid_synth_noteoff',[ptr,I,I]);clear=fn('fluid_synth_all_sounds_off',[ptr,I])
out=pathlib.Path(__file__).resolve().parent.parent/'public/audio/piano-sgm';out.mkdir(parents=True,exist_ok=True)
notes=list(range(21,109,2))+[108]
for note in notes:
 clear(synth,0);on(synth,0,note,96)
 audio=bytearray()
 for block in range(24):
  if block==18:off(synth,0,note)
  n=11025;buf=(c.c_float*(n*2))();write(synth,n,buf,0,2,buf,1,2);audio.extend(bytes(buf))
 import array
 pcm=array.array('f',audio);peak=max(abs(v) for v in pcm);scale=min(1,.75/peak) if peak else 1
 if scale<1:pcm=array.array('f',(v*scale for v in pcm))
 subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','2','-i','pipe:0','-codec:a','libmp3lame','-b:a','160k',str(out/f'{note}.mp3')],input=pcm.tobytes(),check=True)
print('rendered',len(notes),'piano samples',flush=True)
manifest={'name':'SGM-v2.01-HQ-v3.0','sourceSha256':hashlib.sha256(pathlib.Path(source).read_bytes()).hexdigest(),'preset':0,'bank':0,'velocity':96,'sampleRate':44100,'channels':2,'bitrate':160000,'notes':notes}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
fn('delete_fluid_synth',[ptr],None)(synth);fn('delete_fluid_settings',[ptr],None)(settings)

import sys
subprocess.run([sys.executable,str(pathlib.Path(__file__).resolve().with_name('calibrate-piano-levels.py'))],check=True)
