import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {instrumentName} from '../tools/piano/piano-instruments.mjs';
import * as mapping from '../tools/piano/piano-mapping.mjs';
import {physicalCode} from '../apps/portal/keyboard-core.mjs';
import * as midi from '../tools/piano/piano-midi.mjs';
const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
const script=(await readFile('tools/piano/piano.js','utf8')).replace(/^import .*\n/gm,'');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
async function mount(saved, fileBytes) {
  const {window:w}=new JSDOM(pages['/tools/piano/'],{runScripts:'outside-only',url:'https://piano.example/'});
  if(saved)w.localStorage.setItem('krate-piano-settings-v1',JSON.stringify(saved));
  Object.assign(w,mapping,midi,{physicalCode,instrumentName});
  let now=0,sequence=0;
  const frames=new Map(),ticks=new Map(),draws=[];
  Object.defineProperty(w.performance,'now',{value:()=>now});
  w.requestAnimationFrame=fn=>{const id=++sequence;frames.set(id,fn);return id;};
  w.cancelAnimationFrame=id=>frames.delete(id);
  w.setInterval=fn=>{const id=++sequence;ticks.set(id,fn);return id;};
  w.clearInterval=id=>ticks.delete(id);
  w.ResizeObserver=class {constructor(cb){this.cb=cb;}observe(){this.cb();}disconnect(){}};
  w.HTMLCanvasElement.prototype.getContext=()=>({clearRect(){draws.length=0;},setTransform(){},beginPath(){},roundRect(...values){assert(values[4]>0&&values[4]<=3);this.bar=values;},fill(){this.bar.color=this.fillStyle;draws.push(this.bar);}});
  w.HTMLElement.prototype.getBoundingClientRect=function(){return {left:0,top:0,width:1000,height:this.tagName==='CANVAS'?400:185,bottom:400,right:1000};};
  let instance;
  w.PianoAudio=class {constructor(){instance=this;this.samplesReady=true;}starts=[];start(note,id){this.starts.push({note,id});}stops=[];stop(id,fast,tail){this.stops.push({id,fast,tail});}stopAll(){}resetChannels(){}control(){}setVolume(value){this.volume=value;}resume(){return Promise.resolve();}loadSamples(){return Promise.resolve();}click(){}};
  w.eval(script);
  const frame=()=>{const pending=[...frames.values()];frames.clear();for(const fn of pending)fn(now);};
  const click=name=>w.document.querySelector('[data-piano-'+name+']').click();
  const notes=[{note:60,start:0,duration:1000},{note:64,start:1500,duration:500}];
  const bytes=fileBytes??midi.writePianoMidi(notes);
  const input=w.document.querySelector('[data-piano-import]');
  Object.defineProperty(input,'files',{value:[{name:'regression.mid',size:bytes.length,arrayBuffer:async()=>bytes.buffer}]});
  input.dispatchEvent(new w.Event('change'));await settle();frame();
  return {w,draws,frame,click,audio:instance,setTime(value){now=value;for(const fn of [...ticks.values()])fn();frame();}};
}
test('loaded and stopped MIDI stays blank, paused preview remains, completion clears notes and keys',async()=>{
  const app=await mount();const {w,click,draws,frame}=app;
  const playIcon=w.document.querySelector('[data-piano-play] svg');assert.ok(playIcon);
  assert.equal(draws.length,0,'loading a song must not leave idle falling blocks');
  click('play');frame();assert.ok(draws.length>0);
  click('play');frame();assert.ok(draws.length>0,'pause keeps its current preview');
  click('stop');frame();assert.equal(draws.length,0);
  click('play');app.setTime(2100);assert.equal(draws.length,0,'natural completion removes falling blocks');
  assert.equal(w.document.querySelectorAll('.is-playing').length,0);
  assert.equal(w.document.querySelector('[data-piano-play] svg'),playIcon,'transport refresh must preserve its SVG');
  const fall=w.document.querySelector('[data-setting=fall]');fall.checked=false;fall.dispatchEvent(new w.Event('change'));
  click('play');app.setTime(2200);click('stop');frame();assert.equal(draws.length,0,'stop also removes rising playback trails');
  w.close();
});
test('every fresh page ignores previous settings and starts at full volume',async()=>{
  for(const[saved,expected]of [[undefined,1],[{volume:.55},1],[{volume:.35},1],[{volume:.55,volumeDefaultRevision:1},1]]){
    const app=await mount(saved);assert.equal(app.audio.volume,expected);
    assert.equal(app.w.document.querySelector('[data-value-for=volume]').textContent,Math.round(expected*100)+'%');app.w.close();
  }
});
test('function windows remain outside the visualizer and keyboard',()=>{
  const {window:w}=new JSDOM(pages['/tools/piano/']);
  assert.equal(w.document.querySelector('.piano-stage .piano-panel-layer'),null);
  assert.ok(w.document.querySelector('.piano-panel-layer [data-piano-player]'));
  assert.ok(w.document.querySelector('.piano-stage [data-piano-viewport]'));
  w.close();
});

test('function windows close on Escape and keep the complete physical keyboard',async()=>{
  const {w}=await mount();
  const button=w.document.querySelector('[data-piano-panel=mapping]');
  button.click();const dialog=w.document.querySelector('[role=dialog]');
  assert.equal(dialog.hidden,false);assert.equal(button.getAttribute('aria-expanded'),'true');
  assert.equal(w.document.querySelectorAll('.piano-computer-key').length,107);
  for(const code of ['Escape','F12','ControlRight','ArrowUp','NumpadEnter','AudioVolumeMute'])assert.ok(dialog.querySelector('[data-code='+code+']'));
  dialog.scrollTop=180;
  w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert.equal(dialog.hidden,true);assert.equal(button.getAttribute('aria-expanded'),'false');
  w.document.querySelector('[data-piano-panel=settings]').click();assert.equal(dialog.scrollTop,0,'each function window starts at its heading');
  assert.equal(w.document.querySelector('[data-piano-status]').textContent,'');
  w.close();
});

 test('typing note keys after opening a function window still plays while text inputs remain editable',async()=>{
  const app=await mount();const {w}=app;
  w.document.querySelector('[data-piano-panel=recording]').click();
  const close=w.document.querySelector('[data-piano-panel-close]');
  close.dispatchEvent(new w.KeyboardEvent('keydown',{code:'KeyZ',key:'z',bubbles:true}));
  assert.equal(app.audio.starts.at(-1).note,48);
  close.dispatchEvent(new w.KeyboardEvent('keyup',{code:'KeyZ',key:'z',bubbles:true}));
  const count=app.audio.starts.length;
  w.document.querySelector('[data-piano-record-name]').dispatchEvent(new w.KeyboardEvent('keydown',{code:'KeyQ',key:'q',bubbles:true}));
  assert.equal(app.audio.starts.length,count);w.close();
 });

test('cancelled touch pointers release piano voices even with sustain and failed capture',async()=>{
  const app=await mount(),{w}=app,keyboard=w.document.querySelector('[data-piano-keys]'),key=keyboard.querySelector('[data-note="60"]');
  keyboard.setPointerCapture=()=>{throw new Error('capture cancelled');};
  const pointer=(target,type,id)=>{const event=new w.Event(type,{bubbles:true,cancelable:true});Object.assign(event,{pointerId:id,button:0});target.dispatchEvent(event);};
  w.document.querySelector('[data-piano-pedal]').click();
  pointer(key,'pointerdown',7);assert.equal(key.classList.contains('is-playing'),true);
  pointer(w,'pointercancel',7);assert.equal(key.classList.contains('is-playing'),false);assert.equal(app.audio.stops.at(-1).id,app.audio.starts.at(-1).id);assert.equal(app.audio.stops.at(-1).fast,true);
  pointer(key,'pointerdown',8);pointer(w,'pointerup',8);assert.equal(key.classList.contains('is-playing'),false);
  const touch=(type,touches)=>{const event=new w.Event(type,{bubbles:true,cancelable:true});Object.assign(event,{touches});keyboard.dispatchEvent(event);return event;};
  pointer(key,'pointerdown',9);assert.equal(touch('touchend',[]).defaultPrevented,true);assert.equal(key.classList.contains('is-playing'),false);
  pointer(key,'pointerdown',10);touch('touchcancel',[]);assert.equal(key.classList.contains('is-playing'),false);
  pointer(key,'pointerdown',11);pointer(w,'pointerup',11);assert.equal(app.audio.starts.at(-1).note,60);
  w.close();
});

test('dragging volume never reallocates the piano canvas or clears falling notes',async()=>{
  const app=await mount(),{w}=app,canvas=w.document.querySelector('canvas'),slider=w.document.querySelector('[data-setting="volume"]');
  const descriptor=Object.getOwnPropertyDescriptor(w.HTMLCanvasElement.prototype,'width');let writes=0;
  Object.defineProperty(canvas,'width',{get(){return descriptor.get.call(this);},set(v){writes++;descriptor.set.call(this,v);}});
  app.click('play');app.frame();
  for(let i=1;i<=20;i++){slider.value=String(i/20);slider.dispatchEvent(new w.Event('input'));app.frame();assert.ok(app.draws.length>0);}
  assert.equal(writes,0);assert.equal(app.audio.volume,1);w.close();
});
test('losing browser focus preserves MIDI notes and releases only manual notes',async()=>{
  const app=await mount(),{w}=app;app.click('play');app.frame();
  const key=w.document.querySelector('[data-note="48"]');key.dispatchEvent(new w.KeyboardEvent('keydown',{key:'z',code:'KeyZ',bubbles:true}));
  assert.equal(key.classList.contains('is-playing'),true);
  w.dispatchEvent(new w.Event('blur'));
  assert.equal(key.classList.contains('is-playing'),false);
  assert.equal(w.document.querySelector('[data-note="60"]').classList.contains('is-playing'),true);
  assert.equal(w.document.querySelector('[data-piano-play]').getAttribute('aria-label'),'暫停');w.close();
});

test('first playback activates audio before asynchronous instrument loading and stop cancels pending playback',async()=>{
  const app=await mount(),{w}=app,order=[];let finish;
  app.audio.resume=()=>{order.push('resume');return Promise.resolve();};
  app.audio.prepareSong=()=>{order.push('load');return new Promise(resolve=>{finish=resolve;});};
  app.audio.scheduleSong=()=>{order.push('schedule');};
  app.click('play');assert.deepEqual(order,['resume']);await settle();assert.deepEqual(order,['resume','load']);
  app.click('stop');finish();await settle();assert.deepEqual(order,['resume','load']);assert.equal(w.document.querySelector('[data-piano-play]').disabled,false);w.close();
});

test('all signed and zero-capable settings accept zero; transpose has an explicit reset',async()=>{
 const app=await mount(),{w}=app;
 const change=(name,value)=>{const input=w.document.querySelector('[data-setting="'+name+'"]');input.value=String(value);input.dispatchEvent(new w.Event(input.type==='range'?'input':'change'));};
 for(const name of ['volume','release','position','transpose']){change(name,1);change(name,0);assert.equal(w.document.querySelector('[data-setting='+name+']').value,'0',name);}
 change('transpose',-12);app.click('transpose-zero');assert.equal(w.document.querySelector('[data-setting=transpose]').value,'0');
 change('size',3);app.click('fit');assert.equal(w.document.querySelector('[data-setting=size]').value,'1');
 w.close();
});
test('successive mouse chord notes all sustain, half pedal releases every voice, and off damps normally',async()=>{
 const app=await mount(),{w}=app;
 const pointer=(note,type)=>{const target=type==='pointerdown'?w.document.querySelector('[data-note="'+note+'"]'):w;const e=new w.Event(type,{bubbles:true,cancelable:true});Object.assign(e,{pointerId:1,button:0});target.dispatchEvent(e);};
 app.click('pedal');
 for(const note of [60,64,67]){pointer(note,'pointerdown');pointer(note,'pointerup');}
 assert.equal(new Set(app.audio.starts.map(s=>s.id)).size,3);assert.equal(app.audio.stops.length,0,'all three chord voices remain alive');
 app.click('pedal');assert.equal(app.audio.stops.length,3);assert.ok(app.audio.stops.every(s=>s.tail===1.2));
 pointer(72,'pointerdown');pointer(72,'pointerup');assert.equal(app.audio.stops.at(-1).tail,1.2);
 app.click('pedal');pointer(76,'pointerdown');pointer(76,'pointerup');assert.equal(app.audio.stops.at(-1).tail,undefined);
 assert.equal(w.document.querySelector('[data-piano-pedal]').getAttribute('aria-label'),'延音踏板：關閉');w.close();
});
test('reference keyboard plays on pointerdown, tracks physical keys and has no editor',async()=>{
 const app=await mount(),{w}=app,d=w.document;d.querySelector('[data-piano-panel=mapping]').click();
 assert.equal(d.querySelector('[data-piano-map-edit]'),null);assert.equal(d.querySelector('[data-piano-map-save]'),null);
 assert.equal(d.querySelector('[data-note="60"] small').textContent,'Q');assert.equal(d.querySelector('[data-note="62"] small').textContent,'W');assert.equal(d.querySelector('[data-note="61"] small').textContent,'2');
 const cap=d.querySelector('[data-code=KeyQ]');const e=new w.Event('pointerdown',{bubbles:true,cancelable:true});Object.assign(e,{pointerId:18,button:0});cap.dispatchEvent(e);
 assert.equal(app.audio.starts.at(-1).note,60);assert.equal(cap.classList.contains('is-held'),true);
 const up=new w.Event('pointerup');Object.assign(up,{pointerId:18});w.dispatchEvent(up);assert.equal(cap.classList.contains('is-held'),false);assert.equal(cap.classList.contains('is-tested'),true);
 cap.dispatchEvent(new w.KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true}));assert.equal(d.querySelector('[data-code=KeyW]').classList.contains('is-held'),true);assert.equal(d.querySelector('[data-note="62"]').classList.contains('is-playing'),true);
 cap.dispatchEvent(new w.KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}));assert.equal(d.querySelector('[data-code=KeyW]').classList.contains('is-held'),false);w.close();
});
test('settings survive browser tab switches but reset after leaving and returning',async()=>{
 const app=await mount(),{w}=app,d=w.document,v=d.querySelector('[data-setting=volume]');v.value='.3';v.dispatchEvent(new w.Event('input'));app.click('pedal');
 w.dispatchEvent(new w.Event('blur'));d.dispatchEvent(new w.Event('visibilitychange'));assert.equal(app.audio.volume,.3);assert.equal(d.querySelector('[data-setting=volume]').value,'0.3');
 assert.equal(w.localStorage.getItem('krate-piano-settings-v1'),null);w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(app.audio.volume,1);assert.equal(d.querySelector('[data-setting=transpose]').value,'0');assert.equal(d.querySelector('[data-piano-pedal]').getAttribute('aria-label'),'延音踏板：關閉');w.close();
});
test('recording, saved playback and both downloads preserve an actual recorded performance',async()=>{
 const app=await mount(),{w}=app,downloads=[];w.Blob=Blob;w.URL.createObjectURL=blob=>{downloads.push(blob);return 'blob:test';};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{};
 app.click('record');const key=w.document.querySelector('[data-note="60"]');key.dispatchEvent(new w.KeyboardEvent('keydown',{code:'KeyQ',key:'q',bubbles:true}));app.setTime(600);key.dispatchEvent(new w.KeyboardEvent('keyup',{code:'KeyQ',key:'q',bubbles:true}));app.click('record-stop');
 app.click('download-midi');app.click('download-xmid');assert.equal(downloads.length,2);
 for(const blob of downloads){const data=midi.readPianoFile(await blob.arrayBuffer());assert.equal(data.notes[0].note,60);assert.equal(Math.round(data.notes[0].duration),600);}
 app.click('record-save');assert.equal(JSON.parse(w.localStorage.getItem('krate-piano-records-v1'))[0].notes[0].duration,600);
 app.click('record-play');app.frame();assert.equal(w.document.querySelector('[data-piano-play]').getAttribute('aria-label'),'暫停');app.click('stop');assert.equal(w.document.querySelectorAll('.is-playing').length,0);w.close();
});
test('metronome, fullscreen fallback, view controls and reset stay usable',async()=>{
 const app=await mount(),{w}=app;let beats=0;app.audio.click=()=>{beats++;};
 app.click('metronome');app.setTime(1000);assert.ok(beats>=2);app.click('metronome');assert.equal(w.document.querySelector('[data-piano-metronome]').getAttribute('aria-pressed'),'false');
 app.click('fullscreen');await settle();assert.equal(w.document.querySelector('[data-piano]').classList.contains('is-expanded'),true);
 w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));assert.equal(w.document.querySelector('[data-piano]').classList.contains('is-expanded'),false);
 const nav=w.document.querySelector('[data-setting=hideNav]');nav.checked=true;nav.dispatchEvent(new w.Event('change'));assert.equal(w.document.body.classList.contains('piano-hide-nav'),true);
 app.click('reset-settings');assert.equal(w.document.body.classList.contains('piano-hide-nav'),false);assert.equal(app.audio.volume,1);assert.equal(w.document.querySelector('[data-setting=transpose]').value,'0');
 app.click('connect');await settle();assert.match(w.document.querySelector('[data-piano-midi-status]').textContent,/不支援/);w.close();
});

test('MIDI falling notes follow instrument programs rather than black or white pitches',async()=>{
 const app=await mount(),{w}=app;
 w.loadSong({name:'Programs',metadata:[],duration:2000,notes:[{note:60,start:0,duration:500,program:0},{note:61,start:0,duration:500,program:0},{note:64,start:0,duration:500,program:40},{note:67,start:0,duration:500,program:73}]});app.click('play');app.frame();
 assert.equal(app.draws.length,4);assert.equal(app.draws[0].color,app.draws[1].color);assert.notEqual(app.draws[0].color,app.draws[2].color);assert.notEqual(app.draws[2].color,app.draws[3].color);
 app.click('stop');app.frame();assert.equal(app.draws.length,0);w.close();
});
test('switching instruments during loading cannot leave a stale loading label',async()=>{
 const app=await mount(),{w}=app;let finish;app.audio.loadPreset=()=>new Promise(resolve=>{finish=resolve;});
 w.document.querySelector('[data-setting=instrumentMode][data-value=manual]').click();assert.equal(w.document.querySelector('[data-piano-toolbar-instrument-name]').textContent,'載入音色…');
 w.document.querySelector('[data-setting=instrumentMode][data-value=auto]').click();assert.equal(w.document.querySelector('[data-piano-toolbar-instrument-name]').textContent,'自動辨識樂器');finish();await settle();assert.equal(w.document.querySelector('[data-piano-toolbar-instrument-name]').textContent,'自動辨識樂器');w.close();
});
test('instrument picker searches Chinese and English and displays the selected Chinese name',async()=>{
 const app=await mount(),{w}=app;app.audio.loadCatalog=async()=>[{program:0,name:'Grand Piano'},{program:11,name:'Vibraphone'},{program:73,name:'Flute'}];app.audio.loadPreset=async()=>{};await w.loadInstruments();
 const search=w.document.querySelector('[data-piano-instrument-search]');search.value='鐵琴';search.dispatchEvent(new w.Event('input'));let option=w.document.querySelector('[data-piano-instruments] button');assert.equal(option.textContent,'012 鐵琴');
 w.document.querySelector('[data-setting=instrumentMode][data-value=manual]').click();option.click();await settle();assert.equal(w.document.querySelector('[data-piano-toolbar-instrument-name]').textContent,'鐵琴');search.value='flute';search.dispatchEvent(new w.Event('input'));assert.equal(w.document.querySelector('[data-piano-instruments] button').textContent,'074 長笛');w.close();
});

function sustainedMidi(){
 const track=[0,0xb0,64,127,0,0x90,60,100,120,0x80,60,0,0x83,0x60,0x90,64,100,120,0x80,64,0,0x83,0x60,0xff,47,0];
 return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,0,0,0,track.length,...track]);
}
test('held MIDI pedal retains sound duration without extending pressed keys or falling bars',async()=>{
 const bytes=sustainedMidi(),song=midi.readPianoFile(bytes);
 assert.equal(song.notes[0].keyDuration,125);assert.equal(song.notes[0].duration,750);
 const app=await mount(undefined,bytes);app.click('play');app.setTime(200);
 assert.equal(app.w.document.querySelectorAll('.is-playing').length,0,'released keys must not remain pressed under pedal');
 assert.equal(app.draws.length,1,'only the upcoming second note remains, not the sustained first bar');
 app.click('play');app.frame();assert.equal(app.draws.length,1);
 app.click('play');app.setTime(700);assert.equal(app.w.document.querySelectorAll('.is-playing').length,1);
 app.setTime(900);assert.equal(app.w.document.querySelectorAll('.is-playing').length,0);assert.equal(app.draws.length,0,'all released bars have left the canvas while pedal audio continues');
 app.click('stop');app.frame();assert.equal(app.draws.length,0);
 app.click('play');app.setTime(950);app.click('stop');app.frame();assert.equal(app.draws.length,0);assert.equal(app.w.document.querySelectorAll('.is-playing').length,0);
 app.w.close();
});

test('one persistent transport button toggles play and pause and resets after stop/completion',async()=>{
 const app=await mount(),d=app.w.document,button=d.querySelector('[data-piano-play]'),svg=button.querySelector('svg');
 assert.equal(d.querySelector('[data-piano-pause]'),null);assert.equal(button.getAttribute('aria-label'),'播放');
 app.click('play');assert.equal(button.getAttribute('aria-label'),'暫停');assert.equal(button.disabled,false);assert.equal(button.querySelector('path').getAttribute('d'),'M8 5v14M16 5v14');
 app.setTime(300);app.click('play');assert.equal(button.getAttribute('aria-label'),'播放');assert.equal(d.querySelector('[data-piano-time]').textContent,'0:00 / 0:02');
 app.click('play');app.setTime(800);assert.equal(button.getAttribute('aria-label'),'暫停');app.click('stop');assert.equal(button.getAttribute('aria-label'),'播放');
 app.click('play');app.setTime(3000);assert.equal(button.getAttribute('aria-label'),'播放');assert.equal(button.querySelector('svg'),svg);app.w.close();
});

test('transpose slider focus permits immediate note audition and preserves native slider keys',async()=>{
 const app=await mount(),{w}=app,d=w.document;d.querySelector('[data-piano-panel=settings]').click();
 const slider=d.querySelector('[data-setting=transpose]');slider.focus();
 const key=(type,code,key)=>{const event=new w.KeyboardEvent(type,{code,key,bubbles:true,cancelable:true});slider.dispatchEvent(event);return event;};
 for(const shift of [4,-7,0]){
  slider.value=String(shift);slider.dispatchEvent(new w.Event('input'));assert.equal(d.activeElement,slider);
  const count=app.audio.starts.length;const down=key('keydown','KeyQ','q');assert.equal(app.audio.starts.length,count+1);assert.equal(app.audio.starts.at(-1).note,60+shift);assert(down.defaultPrevented);
  assert(d.querySelector('[data-note="'+(60+shift)+'"]').classList.contains('is-playing'));key('keyup','KeyQ','q');assert.equal(d.querySelectorAll('.piano-key.is-playing').length,0);
  assert(d.querySelector('.piano-panel-layer').open,'settings must remain open');
 }
 const count=app.audio.starts.length;for(const [code,k]of [['ArrowLeft','ArrowLeft'],['ArrowRight','ArrowRight'],['ArrowUp','ArrowUp'],['ArrowDown','ArrowDown'],['Home','Home'],['End','End'],['PageUp','PageUp'],['PageDown','PageDown']])assert.equal(key('keydown',code,k).defaultPrevented,false);
 assert.equal(app.audio.starts.length,count);key('keydown','KeyQ','q');app.click('transpose-zero');key('keyup','KeyQ','q');assert.equal(d.querySelectorAll('.piano-key.is-playing').length,0);assert.equal(slider.value,'0');
 app.w.close();
});
