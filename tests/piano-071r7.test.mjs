import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {PianoAudio} from '../tools/piano/piano-audio.mjs';
import {readPianoFile} from '../tools/piano/piano-midi.mjs';
test('MIDI retains program changes at each note and distinguishes the drum channel',()=>{
  const track=[0,0xc0,40,0,0x90,60,100,0x78,0x80,60,0,0,0xc0,73,0,0x90,62,90,0,0x99,36,110,0x78,0x80,62,0,0,0x89,36,0,0,0xff,47,0];
  const data=new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,0,0,0,track.length,...track]);
  const song=readPianoFile(data.buffer);
  assert.deepEqual(song.notes.map(n=>[n.note,n.program,n.percussion]),[[60,40,false],[62,73,false],[36,0,true]]);
});
test('sampled MIDI is scheduled on the audio clock before animation timers run',()=>{
  const param=()=>({value:0,events:[],setValueAtTime(v,t){this.value=v;this.events.push([v,t]);},setTargetAtTime(v,t){this.value=v;this.events.push([v,t]);},cancelAndHoldAtTime(){}});
  const sources=[];
  const node=()=>({gain:param(),pan:param(),detune:param(),playbackRate:param(),connect(next){return next;},disconnect(){},start(...args){this.started=args;},stop(t){this.stopped=t;}});
  const prior=globalThis.window;let context;
  globalThis.window={AudioContext:class {constructor(){context=this;}currentTime=10;destination={};createGain(){return node();}createStereoPanner(){return node();}createPeriodicWave(){return{};}createBufferSource(){const n=node();sources.push(n);return n;}}};
  try{
    const audio=new PianoAudio(()=>{});audio.samplesReady=true;const piano={duration:8},violin={duration:3},flute={duration:3};audio.buffers.set(60,piano);
    audio.presets.set(40,{buffers:new Map([[60,violin]]),loop:true,loopStart:.6,loopEnd:2.4});audio.presets.set(73,{buffers:new Map([[60,flute]]),loop:true,loopStart:.6,loopEnd:2.4});
    const song={notes:[{note:60,start:0,duration:1000,program:40,channel:0},{note:60,start:1500,duration:500,program:73,channel:1}],controls:[{channel:0,controller:7,value:64,time:0}]};
    audio.scheduleSong(song,0,'auto',0);
    assert.equal(sources[0].buffer,violin);assert.equal(sources[1].buffer,flute);
    assert.ok(Math.abs(sources[0].started[0]-10.03)<1e-8);assert.ok(Math.abs(sources[1].started[0]-11.53)<1e-8);
    context.currentTime=11.03;assert.ok(Math.abs(audio.timelineTime()-1000)<1e-8);
    audio.stopSequence();assert.equal(audio.timelineTime(),null);assert.equal(audio.sequenceIds.size,0);
    audio.resetChannels();audio.scheduleSong(song,0,'piano',0);assert.equal(sources.at(-1).buffer,piano);
    audio.stopSequence();audio.resetChannels();audio.scheduleSong(song,1700,'manual',40);assert.equal(sources.at(-1).buffer,violin);assert.ok(sources.at(-1).started[1]>.19);
  }finally{globalThis.window=prior;}
});
test('GM catalog covers all programs and files, and all samples share the provided piano SoundFont',async()=>{
  const gm=JSON.parse(await readFile('public/audio/gm-sgm/manifest.json','utf8')),piano=JSON.parse(await readFile('public/audio/piano-sgm/manifest.json','utf8'));
  assert.equal(gm.sourceSha256,piano.sourceSha256);assert.equal(gm.presets.length,129);
  assert.deepEqual(gm.presets.map(p=>p.program),Array.from({length:129},(_,i)=>i));
  for(const item of gm.presets){if(item.piano)continue;for(const note of item.notes)assert.ok((await stat('public/audio/gm-sgm/'+item.program+'/'+note+'.'+gm.format)).size>100);}
});

test('preset loading fetches only pitches used by a song and can fill a partially cached preset',async()=>{
 const prior=globalThis.fetch,urls=[];globalThis.fetch=async url=>{urls.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};};
 try{
  const audio=new PianoAudio(()=>{});audio.sampleFormat='ogg';audio.catalog=[{program:40,name:'Strings',notes:[48,60,72]}];audio.loadCatalog=async()=>audio.catalog;audio.ready=()=>({decodeAudioData:async()=>({duration:3})});
  await audio.loadPreset(40,null,[60,61]);assert.equal(urls.length,1);assert.match(urls[0],/\/60.ogg$/);
  await audio.loadPreset(40,null,[72]);assert.equal(urls.length,2);
  await audio.loadPreset(40,null);assert.equal(urls.length,3);assert.equal(audio.pendingSamples.size,0);assert.equal(audio.presets.get(40).buffers.size,3);
 }finally{globalThis.fetch=prior;}
});
test('mix output has gain headroom and a final limiter before the speakers',()=>{
 const prior=globalThis.window;const param=()=>({value:0});const node=()=>({gain:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),connect(n){this.next=n;return n;}});
 globalThis.window={AudioContext:class{destination={};createGain(){return node();}createDynamicsCompressor(){return node();}createPeriodicWave(){return{};}}};
 try{const audio=new PianoAudio(()=>{});audio.ready();assert.equal(audio.headroom.gain.value,.65);assert.equal(audio.output.next,audio.headroom);assert.equal(audio.headroom.next,audio.limiter);assert.equal(audio.limiter.ratio.value,20);assert.equal(audio.limiter.next,audio.context.destination);}finally{globalThis.window=prior;}
});

test('long MIDI uses bounded audio-clock scheduling, recovers timer delays and cancels future work',()=>{
 const previous=globalThis.window,callbacks=new Map();let serial=0,context;const sources=[];
 const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},cancelAndHoldAtTime(){}}),node=()=>({gain:param(),pan:param(),detune:param(),playbackRate:{value:1},connect(n){return n;},disconnect(){},start(...args){this.started=args;},stop(t){this.stopped=t;}});
 globalThis.window={AudioContext:class{constructor(){context=this;}currentTime=0;destination={};createGain(){return node();}createStereoPanner(){return node();}createPeriodicWave(){return{};}createBufferSource(){const n=node();sources.push(n);return n;}}};
 try{
  const audio=new PianoAudio(()=>{},{setInterval:function(fn){assert.equal(this,globalThis);callbacks.set(++serial,fn);return serial;},clearInterval:function(id){assert.equal(this,globalThis);callbacks.delete(id);}});audio.samplesReady=true;audio.buffers.set(60,{duration:10});
  const notes=Array.from({length:5807},(_,i)=>({note:60,start:i*40,duration:250,velocity:.8,channel:0,program:0}));audio.scheduleSong({notes,controls:[]},0,'piano',0);
  assert(sources.length<60,'must not create all 5807 sources at once');assert.equal(callbacks.size,1);
  context.currentTime=10.03;for(const fn of callbacks.values())fn();assert(sources.length<120,'expired notes must not burst after a delayed timer');assert(sources.at(-1).started[0]>=10);
  const oldPump=[...callbacks.values()][0];const before=sources.length;audio.start(60,'manual',.8,null,{duration:1});assert.equal(sources.length,before+1);assert.equal(audio.voices.get('manual').channel,null);
  audio.stopSequence();assert.equal(callbacks.size,0);assert.equal(audio.timelineTime(),null);assert.equal(audio.sequenceIds.size,0);assert(audio.voices.has('manual'));
  audio.scheduleSong({notes:[{note:60,start:100000,duration:500,channel:0}],controls:[{channel:0,controller:11,value:0,time:90000}]},0,'piano',0);assert.equal(audio.channels.get(0)?.expression??1,1,'distant controller must not be applied early');const count=sources.length;oldPump();assert.equal(sources.length,count,'stale scheduler cannot append old notes after restart');audio.stopSequence();
  audio.control({channel:0,controller:11,value:0},context.currentTime);audio.scheduleSong({notes,controls:[]},100000,'piano',0);assert.equal(audio.channels.get(0).expression,1);assert(audio.sequenceIds.size<60);audio.finishSequence();assert.equal(callbacks.size,0);
 }finally{globalThis.window=previous;}
});

test('released piano entry and audio module both invalidate the old browser cache',async()=>{const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));assert(pages['/tools/piano/'].includes('/piano.js?v=072r10'));assert((await readFile('tools/piano/piano.js','utf8')).includes('./piano-audio.mjs?v=072r10'));});

test('MIDI dynamics preserve quiet notes with nonlinear gain while manual touch stays unchanged',()=>{
 const previous=globalThis.window;const nodes=[];const param=()=>({value:0,setValueAtTime(v){this.value=v;},setTargetAtTime(){},cancelAndHoldAtTime(){}});
 const node=()=>({gain:param(),pan:param(),detune:param(),playbackRate:{value:1},connect(n){return n;},disconnect(){},start(){},stop(){}});
 globalThis.window={AudioContext:class{currentTime=0;destination={};createGain(){const n=node();nodes.push(n);return n;}createStereoPanner(){return node();}createPeriodicWave(){return{};}createBufferSource(){return node();}}};
 try{
  const audio=new PianoAudio(()=>{});audio.samplesReady=true;audio.buffers.set(60,{duration:4});
  const gain=(velocity,midi=true)=>{const id=String(nodes.length);audio.start(60,id,velocity,null,{midi,duration:1});return audio.voices.get(id).gain.gain.value;};
  const soft=gain(20/127),medium=gain(80/127),loud=gain(1);assert(Math.abs(loud-.7)<1e-9);assert(Math.abs(medium/soft-16)<1e-9,'80 versus 20 should have 16x amplitude, not 4x');assert(gain(1/127)<.001,'very soft notes must not share a fixed loudness floor');assert(Math.abs(gain(.8,false)-.56)<1e-9);
  audio.scheduleSong({notes:[{note:60,start:0,duration:500,velocity:20/127,channel:0}],controls:[]},0,'piano',0);const voice=[...audio.voices].find(([id])=>id.startsWith('sequence-'))[1];assert(Math.abs(voice.gain.gain.value-soft)<1e-9);audio.stopSequence();
 }finally{globalThis.window=previous;}
});
