import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BLACK_MAPPING,preferredKeyLabel,instrumentColor} from '../tools/piano/piano-mapping.mjs';
import {readPianoFile,writePianoMidi,writePianoXmid,validateNotes} from '../tools/piano/piano-midi.mjs';
const notes=[{note:60,start:0,duration:500,velocity:.8},{note:64,start:1000,duration:250,velocity:.6}];
test('piano default mappings preserve reference pitch and physical key identity',()=>{
 assert.equal(BLACK_MAPPING.KeyZ,48);assert.equal(BLACK_MAPPING.KeyS,49);assert.equal(BLACK_MAPPING.Comma,60);assert.equal(BLACK_MAPPING.KeyQ,60);assert.equal(BLACK_MAPPING.ArrowLeft,64);assert.equal(BLACK_MAPPING.Numpad1,72);
 assert.equal(preferredKeyLabel(BLACK_MAPPING,60),'Q');assert.equal(preferredKeyLabel(BLACK_MAPPING,61),'2');assert.equal(preferredKeyLabel(BLACK_MAPPING,64),'E');
 assert.equal(new Set(Array.from({length:129},(_,p)=>instrumentColor(p))).size,129);

});
test('MIDI export and import retain milliseconds across selected tempi and signatures',()=>{
 for(const bpm of [30,100,120,300]){
  const result=readPianoFile(writePianoMidi(notes,{bpm,signature:'6/8'}).buffer);
  assert.equal(result.notes.length,2);assert.ok(Math.abs(result.notes[1].start-1000)<3);assert.ok(Math.abs(result.notes[1].duration-250)<3);
  assert.ok(result.metadata.some(item=>item.name==='拍號'&&item.value==='6/8'));
 }
});
test('XMID export uses the compatible event format and preserves recordings',()=>{
 const encoded=new TextEncoder().encode(writePianoXmid(notes));const result=readPianoFile(encoded.buffer);
 assert.equal(result.notes[0].note,60);assert.equal(result.notes[0].duration,500);assert.equal(result.duration,1250);
 assert.throws(()=>readPianoFile(new TextEncoder().encode('!xmid\nv:99\nb:').buffer));
 assert.throws(()=>validateNotes([{note:60,start:-1,duration:100}]));
});
test('malformed MIDI is rejected without manufacturing notes',()=>{
 const midi=writePianoMidi(notes);assert.throws(()=>readPianoFile(midi.slice(0,-2).buffer));assert.throws(()=>readPianoFile(new Uint8Array([1,2,3]).buffer));
});
test('SGM piano samples are complete and isolated from homepage resources',async()=>{
 const manifest=JSON.parse(await readFile('public/audio/piano-sgm/manifest.json','utf8'));
 assert.equal(manifest.preset,0);assert.equal(manifest.notes.length,45);
 for(const note of manifest.notes)assert.ok((await readFile('public/audio/piano-sgm/'+note+'.mp3')).byteLength>1000);
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
 assert.ok(!pages['/'].includes('/audio/piano-sgm'));assert.ok(!pages['/'].includes('piano.js'));
 assert.ok(!pages['/tools/piano/'].includes('<select'));
});

test('MIDI keeps channels, velocity and controllers and resolves sustain independently for each channel',()=>{
  const track=[0,0x90,60,32,0,0x91,64,110,0,0xb0,64,127,0,0xb0,7,70,0,0xb0,11,80,0x78,0x80,60,0,0,0x81,64,0,0x78,0xb0,64,0,0,0xff,47,0];
  const header=[77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,0,0,0,track.length];
  const song=readPianoFile(new Uint8Array([...header,...track]).buffer);
  const c=song.notes.find(n=>n.note===60),e=song.notes.find(n=>n.note===64);
  assert.equal(c.channel,0);assert.equal(e.channel,1);
  assert.equal(c.velocity,32/127);assert.equal(e.velocity,110/127);
  assert.equal(c.duration,250);assert.equal(e.duration,125);
  assert.deepEqual(song.controls.map(c=>c.controller),[64,7,11,64]);
});

test('channel audio applies volume, expression, soft pedal, pan and pitch bend independently',async()=>{
  const {PianoAudio}=await import('../tools/piano/piano-audio.mjs');
  const param=()=>({value:0,setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}});
  const node=()=>({gain:param(),pan:param(),detune:param(),playbackRate:param(),connect(next){return next;},disconnect(){this.disconnected=true;},start(){},stop(){}});
  const prior=globalThis.window;
  globalThis.window={AudioContext:class {currentTime=0;destination={};createGain(){return node();}createStereoPanner(){return node();}createPeriodicWave(){return{};}createBufferSource(){return node();}}};
  try{
    const audio=new PianoAudio(()=>{});audio.samplesReady=true;audio.buffers.set(60,{});
    audio.start(60,'c0',.25,0);audio.start(60,'c1',1,1);
    assert.equal(audio.voices.get('c0').gain.gain.value,.25*.7);
    audio.control({channel:0,controller:7,value:64});audio.control({channel:0,controller:11,value:32});
    assert.ok(Math.abs(audio.channel(0).gain.gain.value-64/127*32/127)<1e-12);
    assert.equal(audio.channel(1).gain.gain.value,100/127);
    audio.control({channel:0,controller:67,value:127});assert.equal(audio.channel(0).soft,.65);
    audio.control({channel:0,controller:10,value:0});assert.equal(audio.channel(0).pan.pan.value,-1);
    audio.control({channel:0,bend:.5});assert.equal(audio.voices.get('c0').source.detune.value,100);assert.equal(audio.voices.get('c1').source.detune.value,0);
    audio.control({channel:0,controller:121,value:0});assert.equal(audio.voices.get('c0').source.detune.value,0);assert.equal(audio.channel(0).expression,1);
    const bus=audio.channel(0);audio.resetChannels();assert.equal(bus.gain.disconnected,true);assert.equal(audio.channels.size,0);
  }finally{globalThis.window=prior;}
});
