import {instrumentName} from './piano-instruments.mjs';
import {PianoAudio} from './piano-audio.mjs?v=072r10';
import {BLACK_MAPPING,renderPhysicalKeyboard,keyLabel,noteName,preferredKeyLabel,instrumentColor} from './piano-mapping.mjs';
import {physicalCode} from './keyboard-core.mjs';
import {readPianoFile,validateNotes,writePianoMidi,writePianoXmid} from './piano-midi.mjs?v=072r7';

const root=document.querySelector('[data-piano]');
const q=name=>root.querySelector('[data-piano-'+name+']');
const recordsKey='krate-piano-records-v1';
const defaults={engine:'sample',instrumentMode:'auto',program:0,volume:1,release:.5,velocity:.8,brightness:1,shift:true,caps:true,sustain:false,pedalMode:'off',labels:'keys',center:true,numbers:false,hideNav:false,size:1,position:.5,transpose:0,loop:false,fall:true,metro:false,bpm:100,signature:'4/4',countIn:true};
const config={...defaults};
const status=q('status'),keyboard=q('keys'),viewport=q('viewport'),canvas=q('canvas'),ctx=canvas.getContext('2d');
const audio=new PianoAudio(text=>{q('audio-status').textContent=text;});
let voiceSerial=0;
const keys=new Map(),held=new Map(),deferred=new Set(),recordHeld=new Map(),trails=[],trailHeld=new Map();
const mapping=BLACK_MAPPING,physicalKeys=new Map(),physicalHeld=new Map(),physicalSeen=new Set();
let recordSaves=[];
let song={notes:[],metadata:[],duration:0,name:'演奏'},take=[],recordStart=null,countTimer=null;
let takeConfig={bpm:100,signature:'4/4'};
let playbackVisible=false,playRequest=0,playLoading=false,scheduledAudio=false;
let layoutFrame=0,geometryDirty=true;
const keyGeometry=new Map();
let playing=false,playOffset=0,playStart=0,playCursor=0,playTimer=null,playSerial=0,controlCursor=0;
const playHeld=new Map();
let animation=0,width=0,height=0,metroTimer=null,nextBeat=0,beat=0,midiAccess=null,disposed=false;
let loadingController=new AbortController();
const noteColor=item=>instrumentColor(config.instrumentMode==='piano'?0:config.instrumentMode==='manual'?config.program:item.percussion||item.channel===9?128:item.program??0);
const timeText=ms=>Math.floor(Math.max(0,ms)/60000)+':'+String(Math.floor(Math.max(0,ms)/1000)%60).padStart(2,'0');
const notice=text=>{status.textContent=text;};
function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}}
function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{notice('瀏覽器無法儲存，請先匯出檔案保存。');return false;}}
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function songTime(){return playing?Math.min(song.duration,scheduledAudio?(audio.timelineTime()??playOffset):playOffset+performance.now()-playStart):playOffset;}
function clearPlaybackNotes(keepTail=false){for(const id of playHeld.keys())release(id,true);playHeld.clear();if(keepTail&&audio.finishSequence)audio.finishSequence();else{audio.stopSequence?.();audio.resetChannels();}scheduledAudio=false;}
function pauseSong(keepTail=false){playRequest++;playLoading=false;if(playing)playOffset=songTime();playing=false;clearInterval(playTimer);playTimer=null;clearPlaybackNotes(keepTail===true);refreshTransport();drawSoon();}
function clearPlaybackVisuals(){
  playbackVisible=false;
  for(let index=trails.length-1;index>=0;index--)if(trails[index].playback)trails.splice(index,1);
  drawSoon();
}
function stopSong(){pauseSong();playOffset=0;clearPlaybackVisuals();refreshTransport();}
function seekSong(position){const resume=playing;pauseSong();playOffset=Math.max(0,Math.min(song.duration,position));playbackVisible=playOffset<song.duration;if(resume)playSong();else refreshTransport();}
async function playSong(){
  if(!song.notes.length){notice('請先開啟 MIDI 或錄製一段演奏。');return;}
  if(recordStart!==null||countTimer){notice('請先停止錄製。');return;}
  if(playing||playLoading)return;
  const request=++playRequest;
  if(audio.prepareSong){
    playLoading=true;refreshTransport();
    try{await audio.resume();await audio.prepareSong(song,config.instrumentMode,config.program,loadingController.signal);}
    catch(error){if(error.name!=='AbortError')notice(error.message);if(request===playRequest){playLoading=false;refreshTransport();}return;}
    if(request!==playRequest)return;
    playLoading=false;
  }else audio.resume().catch(()=>notice('請按一下琴鍵以啟用聲音。'));
  if(playOffset>=song.duration)playOffset=0;
  if(audio.scheduleSong){audio.scheduleSong(song,playOffset,config.instrumentMode,config.program);scheduledAudio=true;}
  playStart=performance.now();playing=true;playbackVisible=true;playCursor=0;controlCursor=0;
  while(!scheduledAudio&&controlCursor<(song.controls?.length||0)&&song.controls[controlCursor].time<=playOffset)audio.control(song.controls[controlCursor++]);
  while(playCursor<song.notes.length&&song.notes[playCursor].start<playOffset){
    const item=song.notes[playCursor++];
    if(item.start+(item.keyDuration??item.duration)>playOffset)startPlaybackNote(item);
  }
  playTimer=setInterval(tickPlayer,16);tickPlayer();drawSoon();refreshTransport();
}
function startPlaybackNote(item){const id='play-'+(++playSerial);press(item.note,id,item.velocity??.8,false,item.channel??0,scheduledAudio,item);playHeld.set(id,item.start+(item.keyDuration??item.duration));}
function tickPlayer(){
  const now=songTime();
  while(!scheduledAudio&&controlCursor<(song.controls?.length||0)&&song.controls[controlCursor].time<=now)audio.control(song.controls[controlCursor++]);
  for(const [id,end]of playHeld)if(end<=now){release(id,true);playHeld.delete(id);}
  while(playCursor<song.notes.length&&song.notes[playCursor].start<=now){const item=song.notes[playCursor++];if(item.start+(item.keyDuration??item.duration)>now)startPlaybackNote(item);}
  refreshTransport();
  if(now>=song.duration){if(config.loop){stopSong();playSong();}else{pauseSong(true);playOffset=song.duration;clearPlaybackVisuals();refreshTransport();}}
}
function refreshTransport(){q('seek').max=String(Math.max(1,song.duration));q('seek').value=String(songTime());q('time').textContent=timeText(songTime())+' / '+timeText(song.duration);q('play').setAttribute('aria-busy',String(playLoading));q('play').title=playLoading?'準備音色…':playing?'暫停':'播放';q('play').setAttribute('aria-label',playing?'暫停':'播放');q('play').querySelector('path').setAttribute('d',playing?'M8 5v14M16 5v14':'m8 5 11 7-11 7Z');q('play').disabled=playLoading||!song.notes.length;q('stop').disabled=!song.notes.length;}
function loadSong(next){stopSong();notice('');song=next;refreshTransport();renderMetadata();drawSoon();}
function renderMetadata(){q('file-name').textContent=song.name;const list=q('metadata');list.replaceChildren();for(const item of [{name:'檔名',value:song.name},{name:'音符',value:String(song.notes.length)},...song.metadata]){const term=document.createElement('dt'),value=document.createElement('dd');term.textContent=item.name;value.textContent=item.value;list.append(term,value);}}

function repaintKey(note){keys.get(note)?.classList.toggle('is-playing',[...held.values()].some(item=>item.note===note));}
function press(note,id,velocity=config.velocity,capture=true,channel=null,visualOnly=false,visualItem=null){
  if(held.has(id)||!keys.has(note)||capture&&config.engine==='sample'&&(!audio.samplesReady||instrumentLoading))return;
  const voiceId='voice-'+(++voiceSerial);
  try{if(!visualOnly)audio.start(note,voiceId,velocity,channel);}catch(error){notice(error.message);return;}
  held.set(id,{note,capture,voiceId});keys.get(note).classList.add('is-playing');
  if(capture||!config.fall){const trail={note,start:performance.now(),end:null,playback:!capture,...(visualItem?{program:visualItem.program,percussion:visualItem.percussion,channel:visualItem.channel}:{})};trails.push(trail);trailHeld.set(id,trail);}
  if(recordStart!==null&&capture)recordHeld.set(voiceId,{note,start:Math.max(0,performance.now()-recordStart),velocity});
  drawSoon();
}
function finishRecordNote(id){const item=recordHeld.get(id);if(item&&recordStart!==null){take.push({...item,duration:Math.max(25,performance.now()-recordStart-item.start)});recordHeld.delete(id);}}
function release(id,immediate=false){
  const item=held.get(id);if(!item)return;
  held.delete(id);repaintKey(item.note);
  const trail=trailHeld.get(id);if(trail)trail.end=performance.now();trailHeld.delete(id);
  if((config.sustain||config.pedalMode==='on')&&!immediate&&item.capture)deferred.add(item.voiceId);
  else{audio.stop(item.voiceId,immediate,!immediate&&config.pedalMode==='half'?1.2:undefined);finishRecordNote(item.voiceId);}
}
function releasePedal(){for(const id of deferred){audio.stop(id,false,config.pedalMode==='half'?1.2:undefined);finishRecordNote(id);}deferred.clear();}
function releaseAll(manualOnly=false){for(const[id,item]of [...held])if(!manualOnly||item.capture)release(id,true);releasePedal();if(!manualOnly)audio.stopAll();}
function updateKeyLabels(){
  for(const[note,key]of keys){
    const labels=Object.entries(mapping).filter(([,mapped])=>mapped+config.transpose===note).map(([code])=>keyLabel(code));
    key.querySelector('small').textContent=preferredKeyLabel(mapping,note-config.transpose);
    key.title=noteName(note)+(labels.length?' '+labels.join(' / '):'');
    key.querySelector('.piano-key-number').textContent=String(note-20);
  }
  keyboard.dataset.labels=config.labels;keyboard.classList.toggle('show-numbers',config.numbers);keyboard.classList.toggle('show-center',config.center);
}
let white=0;
for(let note=21;note<=108;note++){
  const black=[1,3,6,8,10].includes(note%12),key=document.createElement('button');
  key.type='button';key.className='piano-key'+(black?' is-black':'');key.dataset.note=String(note);key.setAttribute('aria-label',noteName(note));
  const name=document.createElement('span'),label=document.createElement('small'),number=document.createElement('span');name.textContent=noteName(note);number.className='piano-key-number';key.append(name,label,number);
  if(note===60){const center=document.createElement('span');center.className='piano-center';center.textContent='中央 C';key.append(center);}
  if(black)key.style.setProperty('--white-index',white);else white++;
  keyboard.append(key);keys.set(note,key);
}
const pointers=new Set();
keyboard.addEventListener('pointerdown',event=>{
  const key=event.target.closest('[data-note]');if(!key||event.button!==0)return;
  event.preventDefault();
  audio.resume().catch(error=>notice(error.message));pointers.add(event.pointerId);press(Number(key.dataset.note),'pointer-'+event.pointerId);try{keyboard.setPointerCapture(event.pointerId);}catch{/* Release also listens on window if capture was cancelled by the browser. */}
});
keyboard.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId))return;
  const key=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-note]'),id='pointer-'+event.pointerId;
  const note=key&&keyboard.contains(key)?Number(key.dataset.note):null;
  if(held.get(id)?.note===note)return;
  release(id);if(note!==null)press(note,id);
});
function finishPointer(pointerId,cancelled=false){
  pointers.delete(pointerId);const id='pointer-'+pointerId;
  release(id,cancelled);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,event=>{
  if(pointers.has(event.pointerId))finishPointer(event.pointerId,type!=='pointerup');
});
function cancelPointers(){for(const id of [...pointers])finishPointer(id,true);}
// Suppress Safari's double-tap gesture only on the playing surface.
keyboard.addEventListener('touchstart',event=>{if(event.target.closest('[data-note]')&&event.cancelable)event.preventDefault();},{passive:false});
keyboard.addEventListener('touchend',event=>{
  if(event.cancelable)event.preventDefault();
  if(!event.touches.length)for(const id of [...pointers])finishPointer(id);
},{passive:false});
keyboard.addEventListener('touchcancel',cancelPointers,{passive:true});
window.visualViewport?.addEventListener('resize',cancelPointers);

keyboard.addEventListener('click',event=>{
  const key=event.target.closest('[data-note]');if(!key||event.detail!==0)return;
  if(editing){assignNote(Number(key.dataset.note));return;}
  const id='activate-'+key.dataset.note;audio.resume().catch(error=>notice(error.message));press(Number(key.dataset.note),id);setTimeout(()=>release(id),180);
});
function setPhysical(code,id,down){
 const sources=physicalHeld.get(code)||new Set();if(down){sources.add(id);physicalSeen.add(code);}else sources.delete(id);
 if(sources.size)physicalHeld.set(code,sources);else physicalHeld.delete(code);
 const key=physicalKeys.get(code);key?.classList.toggle('is-held',sources.size>0);key?.classList.toggle('is-tested',physicalSeen.has(code));key?.setAttribute('aria-pressed',String(sources.size>0));
}
function clearPhysical(){for(const[code,sources]of physicalHeld)for(const id of [...sources])setPhysical(code,id,false);}
function startPhysical(code,id,shift=false){
 setPhysical(code,id,true);if(code==='CapsLock'&&config.caps){config.sustain=true;syncSettings();return;}
 const note=mapping[code];if(note!==undefined){audio.resume().catch(error=>notice(error.message));press(note+config.transpose+(config.shift&&shift?1:0),id);}
}
function stopPhysical(code,id,cancelled=false){
 setPhysical(code,id,false);release(id,cancelled);if(code==='CapsLock'&&config.caps&&!physicalHeld.has(code)){config.sustain=false;if(config.pedalMode!=='on')releasePedal();syncSettings();}
}
window.addEventListener('keydown',event=>{
 const transposeSlider=event.target.matches?.('input[type=range][data-setting=transpose]');
 if(event.isComposing||(!transposeSlider&&event.target.closest?.('input,textarea,select,[contenteditable]')))return;
 const code=physicalCode(event);
 if(transposeSlider&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(code))return;
 setPhysical(code,'key-'+code,true);
 if(event.ctrlKey||event.metaKey||event.altKey||event.repeat||(event.target.closest?.('button:not(.piano-key):not(.piano-computer-key)')&&['Space','Enter'].includes(code)))return;
 if(mapping[code]!==undefined||code==='CapsLock'&&config.caps)event.preventDefault();startPhysical(code,'key-'+code,event.shiftKey);
});
window.addEventListener('keyup',event=>stopPhysical(physicalCode(event),'key-'+physicalCode(event)));
window.addEventListener('blur',()=>{releaseAll(true);pointers.clear();clearPhysical();});

let activePanel=null,returnFocus=null;
function openPanel(name){
  const layer=root.querySelector('.piano-panel-layer');
  if(name&&!activePanel)returnFocus=document.activeElement;
  activePanel=name;layer.hidden=!name;if(name)layer.scrollTop=0;
  if(name){if(!layer.open){if(layer.showModal)layer.showModal();else layer.setAttribute('open','');}}else if(layer.open){if(layer.close)layer.close();else layer.removeAttribute('open');}
  for(const button of root.querySelectorAll('[data-piano-panel]'))button.setAttribute('aria-expanded',String(button.dataset.pianoPanel===name));
  for(const section of layer.querySelectorAll('[data-piano-section]'))section.hidden=section.dataset.pianoSection!==name;
  if(name){layer.setAttribute('aria-label',({instruments:'選擇樂器',settings:'設定',mapping:'鍵盤對照',player:'MIDI 播放',recording:'錄製',help:'使用說明',notebook:'記事本',metronome:'節拍器'})[name]);q('panel-title').textContent=layer.getAttribute('aria-label');q('panel-close').focus({preventScroll:true});}
  else {releaseMappingPointers();returnFocus?.focus({preventScroll:true});}
}
for(const button of root.querySelectorAll('[data-piano-panel]'))button.addEventListener('click',()=>openPanel(button.getAttribute('aria-expanded')==='true'?null:button.dataset.pianoPanel));
q('panel-close').addEventListener('click',()=>openPanel(null));
root.querySelector('.piano-panel-layer').addEventListener('cancel',event=>{event.preventDefault();openPanel(null);});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&activePanel){event.preventDefault();event.stopImmediatePropagation();openPanel(null);}},true);
root.querySelector('.piano-panel-layer').addEventListener('click',event=>{const layer=event.currentTarget,b=layer.getBoundingClientRect();if(event.target===layer&&(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom))openPanel(null);});
function setPedal(mode){config.pedalMode=mode;if(mode!=='on'&&!config.sustain)releasePedal();applySettings('pedalMode');}
q('pedal').addEventListener('click',()=>setPedal(({off:'on',on:'half',half:'off'})[config.pedalMode]));
const notebook=q('notebook-text');notebook.value=readLocal('krate-piano-notebook','');notebook.addEventListener('input',()=>writeLocal('krate-piano-notebook',notebook.value));
function syncSettings(){
  q('pedal').setAttribute('aria-pressed',String(config.pedalMode!=='off'||config.sustain));
  q('pedal').querySelector('span').textContent=config.sustain?'延音踏板':({off:'關閉',half:'半踏板',on:'延音踏板'})[config.pedalMode];
  q('pedal').setAttribute('aria-label','延音踏板：'+({off:'關閉',half:'半踏板',on:'開啟'})[config.pedalMode]);
  for(const control of root.querySelectorAll('[data-setting]')){
    const value=config[control.dataset.setting];
    if(control.tagName==='BUTTON')control.setAttribute('aria-pressed',String(String(value)===control.dataset.value));
    else if(control.type==='checkbox')control.checked=Boolean(value);else control.value=String(value);
  }
  for(const output of root.querySelectorAll('[data-value-for]'))output.textContent=output.dataset.valueFor==='volume'?Math.round(config.volume*100)+'%':String(config[output.dataset.valueFor]);
}
function applySettings(changed='all'){
  audio.engine=config.engine;audio.release=config.release;audio.velocity=config.velocity;audio.brightness=config.brightness;audio.setVolume(config.volume);
  if(['all','labels','center','numbers','transpose'].includes(changed))updateKeyLabels();
  if(['all','size','position','hideNav'].includes(changed)){
    root.style.setProperty('--piano-scale',config.size);if(viewport.clientWidth)root.style.setProperty('--piano-width',viewport.clientWidth+'px');document.body.classList.toggle('piano-hide-nav',config.hideNav);
    cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;viewport.scrollLeft=(keyboard.scrollWidth-viewport.clientWidth)*config.position;geometryDirty=true;resizeCanvas();});
  }
  syncSettings();
}
for(const control of root.querySelectorAll('[data-setting]')){
  const change=()=>{
    const name=control.dataset.setting,previous=config[name];
    if(control.tagName==='BUTTON')config[name]=control.dataset.value;
    else if(control.type==='checkbox')config[name]=control.checked;
    else {const value=control.value.trim()===''?NaN:Number(control.value);config[name]=Math.max(Number(control.min),Math.min(Number(control.max),Number.isFinite(value)?value:previous));}
    if(name==='sustain'&&!config.sustain&&config.pedalMode!=='on')releasePedal();
    if(name==='pedalMode'&&config.pedalMode!=='on'&&!config.sustain)releasePedal();
    if(name==='engine'||name==='transpose')releaseAll(true);
    if(['engine','instrumentMode'].includes(name))updateInstrument();
    if(name==='signature'||name==='bpm'){if(recordStart!==null||countTimer){config[name]=previous;notice('錄音期間會保留開始錄音時的速度與拍號。');}beat=0;nextBeat=performance.now();}
    applySettings(name);
  };
  control.addEventListener(control.tagName==='BUTTON'?'click':control.type==='range'?'input':'change',change);
}
q('reset-settings').addEventListener('click',resetSettings);
function resetSettings(){
 releaseAll();stopMetronome();Object.assign(config,defaults);audio.manualProgram=0;instrumentRequest++;instrumentLoading=false;
 clearPhysical();physicalSeen.clear();for(const key of physicalKeys.values())key.classList.remove('is-tested');
 q('toolbar-instrument').setAttribute('aria-busy','false');q('instrument-status').textContent='';syncInstrumentLabels();applySettings();renderInstruments();
}

let instrumentRequest=0,instrumentCatalog=[],instrumentLoading=false;
function renderInstruments(){
  const list=q('instruments'),filter=q('instrument-search').value.trim().toLowerCase();list.replaceChildren();
  for(const item of instrumentCatalog){if(item.program===128||!((item.program+1)+' '+item.name+' '+instrumentName(item.program)).toLowerCase().includes(filter))continue;
    const button=document.createElement('button');button.type='button';button.dataset.program=item.program;button.setAttribute('role','option');button.setAttribute('aria-selected',String(item.program===config.program));button.textContent=String(item.program+1).padStart(3,'0')+' '+instrumentName(item.program);button.onclick=()=>{config.program=item.program;applySettings('program');updateInstrument();renderInstruments();};list.append(button);
  }
}
function syncInstrumentLabels(){
 const label=config.instrumentMode==='auto'?'自動辨識樂器':config.instrumentMode==='piano'?'鋼琴':instrumentName(config.program);
 q('instrument-summary').textContent=label;if(!instrumentLoading)q('toolbar-instrument-name').textContent=label;q('instrument-manual').hidden=config.instrumentMode!=='manual';return label;
}
async function updateInstrument(){
  const resume=playing||playLoading;if(resume)pauseSong();
  q('instrument-manual').hidden=config.instrumentMode!=='manual';
  const request=++instrumentRequest;instrumentLoading=false;
  const label=syncInstrumentLabels();
  if(config.instrumentMode==='manual'&&audio.loadPreset){instrumentLoading=true;q('toolbar-instrument').setAttribute('aria-busy','true');q('toolbar-instrument-name').textContent='載入音色…';q('instrument-status').textContent='正在載入音色…';try{await audio.loadPreset(config.program,loadingController.signal);if(request!==instrumentRequest)return;audio.manualProgram=config.program;instrumentLoading=false;q('toolbar-instrument').setAttribute('aria-busy','false');q('toolbar-instrument-name').textContent=label;q('instrument-status').textContent='';}catch(error){if(request!==instrumentRequest)return;if(error.name!=='AbortError'){q('instrument-status').textContent=error.message;q('toolbar-instrument').setAttribute('aria-busy','false');q('toolbar-instrument-name').textContent='重試載入音色';}return;}}
  else {audio.manualProgram=0;instrumentLoading=false;q('toolbar-instrument').setAttribute('aria-busy','false');}
  if(resume&&request===instrumentRequest)playSong();
}
q('instrument-search').addEventListener('input',renderInstruments);
q('choose-instrument').addEventListener('click',()=>openPanel('instruments'));
q('toolbar-instrument').addEventListener('click',()=>openPanel('instruments'));
q('transpose-zero').addEventListener('click',()=>{releaseAll(true);config.transpose=0;applySettings('transpose');});
q('fit').addEventListener('click',()=>{config.size=1;config.position=.5;applySettings('size');});
async function loadInstruments(){if(!audio.loadCatalog)return;try{instrumentCatalog=await audio.loadCatalog(loadingController.signal);renderInstruments();syncInstrumentLabels();if(config.instrumentMode==='manual'&&!playing&&!playLoading)updateInstrument();}catch(error){if(error.name!=='AbortError')q('instrument-status').textContent=error.message;}}
const mappingPointers=new Map();
function releaseMappingPointers(cancelled=true){for(const [pointer,{code,id}]of mappingPointers){stopPhysical(code,id,cancelled);mappingPointers.delete(pointer);}}
function renderMapping(){
 const grid=q('map-grid');grid.replaceChildren();physicalKeys.clear();
 const main=document.createElement('div'),nav=document.createElement('div'),pad=document.createElement('div');main.className='piano-computer-main';nav.className='piano-computer-nav';pad.className='piano-computer-pad';grid.className='piano-computer-layout';grid.append(main,nav,pad);
 function key(parent,code,title,units=1,position={}){
  const button=document.createElement('button'),label=document.createElement('span'),note=document.createElement('small');button.type='button';button.className='piano-computer-key';button.dataset.code=code;button.style.flex=units+' 1 0';Object.assign(button.style,position);button.setAttribute('aria-label',title);button.setAttribute('aria-pressed','false');label.textContent=title;if(code.startsWith('Arrow')){label.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" style="transform:rotate('+({ArrowUp:0,ArrowRight:90,ArrowDown:180,ArrowLeft:270})[code]+'deg)"><path d="M12 20V4m-6 6 6-6 6 6"/></svg>';}note.textContent=mapping[code]!==undefined?noteName(mapping[code]):'';button.append(label,note);parent.append(button);physicalKeys.set(code,button);
 }
 function row(entries){const line=document.createElement('div');line.className='piano-computer-row';main.append(line);for(const entry of entries){if(entry[0]===null){const gap=document.createElement('span');gap.style.flex=entry[2]||1;line.append(gap);}else key(line,...entry);}}
 renderPhysicalKeyboard(row,key,nav,pad);
 grid.addEventListener('pointerdown',event=>{const key=event.target.closest('[data-code]');if(!key||event.button!==0)return;event.preventDefault();const code=key.dataset.code,id='map-pointer-'+event.pointerId;mappingPointers.set(event.pointerId,{code,id});startPhysical(code,id,event.shiftKey);try{key.setPointerCapture(event.pointerId);}catch{}});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,event=>{const item=mappingPointers.get(event.pointerId);if(item){mappingPointers.delete(event.pointerId);stopPhysical(item.code,item.id,type!=='pointerup');}});
 grid.addEventListener('click',event=>{if(event.detail!==0)return;const key=event.target.closest('[data-code]');if(!key)return;const code=key.dataset.code,id='map-activate-'+code;startPhysical(code,id);setTimeout(()=>stopPhysical(code,id),180);});
 grid.addEventListener('touchstart',event=>{if(event.target.closest('[data-code]')&&event.cancelable)event.preventDefault();},{passive:false});
}

async function importSong(file){
  if(!file)return;
  try{if(file.size>5*1024*1024)throw new Error('請選擇 5 MB 以內的 MIDI 或 XMID。');const parsed=readPianoFile(await file.arrayBuffer());stopRecording();loadSong({...parsed,name:file.name,metadata:[{name:'大小',value:file.size+' bytes'},...parsed.metadata]});openPanel('player');}
  catch(error){notice(error.message);}
}
q('import').addEventListener('change',event=>{importSong(event.target.files[0]);event.target.value='';});
for(const type of ['dragenter','dragover'])q('drop').addEventListener(type,event=>{event.preventDefault();q('drop').classList.add('is-dragging');});
q('drop').addEventListener('dragleave',()=>q('drop').classList.remove('is-dragging'));
q('drop').addEventListener('drop',event=>{event.preventDefault();q('drop').classList.remove('is-dragging');importSong(event.dataTransfer.files[0]);});
q('play').addEventListener('click',()=>{if(playing)pauseSong();else playSong();});q('stop').addEventListener('click',stopSong);
q('seek').addEventListener('input',event=>seekSong(Number(event.target.value)));
function startMetronome(){
  stopMetronome();audio.resume().catch(error=>notice(error.message));beat=0;nextBeat=performance.now();
  const tick=()=>{const now=performance.now();if(now<nextBeat)return;const [beats,unit]=config.signature.split('/').map(Number);audio.click(beat%beats===0||(unit===8&&beat%beats===3));beat++;nextBeat+=60000/config.bpm*(4/unit);if(nextBeat<now)nextBeat=now+60000/config.bpm*(4/unit);};
  tick();metroTimer=setInterval(tick,15);q('metronome').textContent='停止節拍器';q('metronome').setAttribute('aria-pressed','true');
}
function stopMetronome(){clearInterval(metroTimer);metroTimer=null;q('metronome').textContent='試聽節拍器';q('metronome').setAttribute('aria-pressed','false');}
q('metronome').addEventListener('click',()=>{if(metroTimer)stopMetronome();else startMetronome();});
function startRecording(){
  if(recordStart!==null||countTimer)return;
  stopSong();releaseAll();take=[];recordHeld.clear();takeConfig={bpm:config.bpm,signature:config.signature};
  audio.resume().catch(error=>notice(error.message));q('record').disabled=true;q('record-stop').disabled=false;
  if(config.metro)startMetronome();
  const begin=()=>{countTimer=null;recordStart=performance.now();drawSoon();};
  if(config.metro&&config.countIn){const[beats,unit]=config.signature.split('/').map(Number);q('record-time').textContent='預備拍';countTimer=setTimeout(begin,60000/config.bpm*beats*(4/unit));}else begin();
}
function stopRecording(){
  clearTimeout(countTimer);countTimer=null;
  if(recordStart!==null){releaseAll();for(const id of recordHeld.keys())finishRecordNote(id);recordStart=null;take.sort((a,b)=>a.start-b.start);}
  q('record').disabled=false;q('record-stop').disabled=true;stopMetronome();
}
q('record').addEventListener('click',startRecording);q('record-stop').addEventListener('click',stopRecording);
function recordingSong(notes,name){return {notes,metadata:[{name:'速度',value:String(takeConfig.bpm)},{name:'拍號',value:takeConfig.signature}],duration:Math.max(...notes.map(item=>item.start+item.duration)),name};}
function readyTake(){if(recordStart!==null||countTimer)stopRecording();if(!take.length){notice('請先錄製一段演奏。');return false;}return true;}
q('record-play').addEventListener('click',()=>{if(readyTake()){loadSong(recordingSong(take,q('record-name').value));openPanel('player');playSong();}});
q('download-midi').addEventListener('click',()=>{if(readyTake())download(writePianoMidi(take,takeConfig),'krate-piano.mid','audio/midi');});
q('download-xmid').addEventListener('click',()=>{if(readyTake())download(writePianoXmid(take),'krate-piano.xmid','text/plain');});
function renderRecordSaves(){const list=q('record-list');list.replaceChildren();for(const item of recordSaves){const row=document.createElement('div'),label=document.createElement('span');row.className='piano-saved-row';label.textContent=item.name+' '+timeText(item.duration);row.append(label);for(const [action,title]of [['play','播放'],['midi','下載 MIDI'],['remove','刪除']]){const button=document.createElement('button');button.type='button';button.textContent=title;button.setAttribute('aria-label',title+' '+item.name);button.onclick=()=>{if(action==='play'){loadSong(item);openPanel('player');playSong();}else if(action==='midi')download(writePianoMidi(item.notes,{bpm:item.bpm,signature:item.signature}),'krate-recording.mid','audio/midi');else{const next=recordSaves.filter(value=>value!==item);if(writeLocal(recordsKey,next)){recordSaves=next;renderRecordSaves();}}};row.append(button);}list.append(row);}}
q('record-save').addEventListener('click',()=>{if(!readyTake())return;const item={...recordingSong(take.map(note=>({...note})),q('record-name').value.trim()||'我的演奏'),bpm:takeConfig.bpm,signature:takeConfig.signature},next=[item,...recordSaves].slice(0,20);if(writeLocal(recordsKey,next)){recordSaves=next;renderRecordSaves();}});

function midiMessage(event,input){const [command,note,velocity]=event.data,type=command>>4,channel=command&15,id='midi-'+input.id+'-'+channel+'-'+note;if(type===9&&velocity){audio.resume().catch(error=>notice(error.message));press(note,id,velocity/127);}else if(type===8||type===9)release(id);else if(type===11&&note===64){config.sustain=velocity>=64;if(!config.sustain&&config.pedalMode!=='on')releasePedal();syncSettings();}else if(type===11&&(note===120||note===123))releaseAll(true);}
function attachMidi(){if(!midiAccess)return;const names=[];for(const input of midiAccess.inputs.values()){input.onmidimessage=event=>midiMessage(event,input);names.push(input.name||'MIDI 鍵盤');}q('midi-status').textContent=names.length?'已連接 '+names.join('、'):'尚未偵測到 MIDI 輸入裝置。';}
q('connect').addEventListener('click',async()=>{try{if(!navigator.requestMIDIAccess)throw new Error('此瀏覽器不支援 Web MIDI，請使用支援 MIDI 的瀏覽器。');midiAccess=await navigator.requestMIDIAccess({sysex:false});midiAccess.onstatechange=()=>{releaseAll(true);attachMidi();};attachMidi();}catch(error){q('midi-status').textContent='無法連接 MIDI，'+error.message;}});

function resizeCanvas(){
  const bounds=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2),nextWidth=Math.round(bounds.width*ratio),nextHeight=Math.round(bounds.height*ratio);
  geometryDirty=true;width=bounds.width;height=bounds.height;if(viewport.clientWidth)root.style.setProperty('--piano-width',viewport.clientWidth+'px');
  if(canvas.width!==nextWidth||canvas.height!==nextHeight){width=bounds.width;height=bounds.height;canvas.width=nextWidth;canvas.height=nextHeight;ctx.setTransform(ratio,0,0,ratio,0,0);}
  drawSoon();
}
function drawSoon(){if(!animation&&!disposed)animation=requestAnimationFrame(draw);}
function fillNoteBar(x,y,w,h){
  if(w<=0||h<=0)return;
  ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(3,w/2,h/2));ctx.fill();
}
function draw(now){
  animation=0;ctx.clearRect(0,0,width,height);
  if(geometryDirty){const bounds=canvas.getBoundingClientRect();for(const[note,key]of keys){const b=key.getBoundingClientRect();keyGeometry.set(note,{left:b.left-bounds.left,width:b.width});}geometryDirty=false;}
  for(let index=trails.length-1;index>=0;index--){const trail=trails[index],top=height-(now-trail.start)*.17,bottom=trail.end===null?height:height-(now-trail.end)*.17;if(bottom<0){trails.splice(index,1);continue;}const key=keyGeometry.get(trail.note);ctx.fillStyle=trail.playback?noteColor(trail):'#24a8c7';fillNoteBar(key.left+2,Math.max(0,top),Math.max(2,key.width-4),Math.max(3,bottom-Math.max(0,top)));}
  if(playbackVisible&&song.notes.length&&config.fall){const position=songTime();for(const item of song.notes){const bottom=height-(item.start-position)*.17,top=bottom-(item.keyDuration??item.duration)*.17;if(bottom<0||top>height)continue;const key=keyGeometry.get(item.note);ctx.fillStyle=noteColor(item);fillNoteBar(key.left+2,Math.max(0,top),Math.max(2,key.width-4),Math.max(0,Math.min(height,bottom)-Math.max(0,top)));}}
  if(recordStart!==null)q('record-time').textContent=timeText(now-recordStart);
  if((trails.length||playing||recordStart!==null)&&!document.hidden)drawSoon();
}
const resizeObserver=new ResizeObserver(resizeCanvas);resizeObserver.observe(q('stage'));viewport.addEventListener('scroll',()=>{geometryDirty=true;drawSoon();});
q('fullscreen').addEventListener('click',async()=>{if(root.classList.contains('is-expanded'))root.classList.remove('is-expanded');else if(document.fullscreenElement)await document.exitFullscreen();else try{await root.requestFullscreen();}catch{root.classList.add('is-expanded');}q('fullscreen').textContent=document.fullscreenElement||root.classList.contains('is-expanded')?'離開全螢幕':'全螢幕演奏';});
document.addEventListener('fullscreenchange',()=>{q('fullscreen').textContent=document.fullscreenElement?'離開全螢幕':'全螢幕演奏';});
window.addEventListener('keydown',event=>{if(event.key==='Escape'){root.classList.remove('is-expanded');q('fullscreen').textContent='全螢幕演奏';}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseMappingPointers();clearPhysical();cancelPointers();for(const[id,item]of [...held])if(item.capture)release(id,true);releasePedal();cancelAnimationFrame(animation);animation=0;}else{if(playing||metroTimer)audio.resume().catch(()=>{});geometryDirty=true;drawSoon();}});
window.addEventListener('pagehide',()=>{disposed=true;loadingController.abort();stopRecording();pauseSong();releaseAll();releaseMappingPointers();resetSettings();resizeObserver.disconnect();cancelAnimationFrame(animation);cancelAnimationFrame(layoutFrame);if(midiAccess){midiAccess.onstatechange=null;for(const input of midiAccess.inputs.values())input.onmidimessage=null;}});
window.addEventListener('pageshow',event=>{disposed=false;if(event.persisted)resetSettings();resizeObserver.observe(q('stage'));drawSoon();if(loadingController.signal.aborted){loadingController=new AbortController();if(!audio.samplesReady)loadSamples();loadInstruments();}});
async function loadSamples(){q('retry').hidden=true;try{await audio.loadSamples(loadingController.signal);}catch(error){if(error.name!=='AbortError'){q('audio-status').textContent=error.message;q('retry').hidden=false;}}}
q('retry').addEventListener('click',loadSamples);
try{localStorage.removeItem('krate-piano-settings-v1');localStorage.removeItem('krate-piano-maps-v1');}catch{}

const savedRecords=readLocal(recordsKey,[]);
if(Array.isArray(savedRecords))recordSaves=savedRecords.filter(item=>{try{return typeof item.name==='string'&&!!validateNotes(item.notes);}catch{return false;}}).slice(0,20);
renderMapping();renderRecordSaves();applySettings();refreshTransport();loadSamples();loadInstruments();
