export class PianoAudio {
  constructor(onStatus,{setInterval:repeat=globalThis.setInterval,clearInterval:cancel=globalThis.clearInterval,lookAhead=2000}={}) {
    this.repeat=repeat.bind(globalThis);this.cancelRepeat=cancel.bind(globalThis);this.lookAhead=lookAhead;this.sequenceTimer=null;
    this.onStatus = onStatus;
    this.context = null;
    this.buffers = new Map();
    this.samplesReady = false;
    this.voices = new Map();
    this.channels = new Map();
    this.presets = new Map();
    this.pendingSamples = new Map();
    this.sequenceIds = new Set();
    this.sequenceSerial = 0;
    this.timeline = null;
    this.manualProgram = 0;
    this.engine = 'sample';
    this.volume = 1;
    this.release = .5;
    this.velocity = .8;
    this.brightness = 1;
  }
  ready() {
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw new Error('此瀏覽器不支援 Web Audio。');
      this.context = new Context({latencyHint:'interactive'});
      this.output = this.context.createGain();
      this.output.gain.value = this.volume;
      this.headroom=this.context.createGain();this.headroom.gain.value=.65;
      if(this.context.createDynamicsCompressor){
        this.limiter=this.context.createDynamicsCompressor();
        this.limiter.threshold.value=-3;this.limiter.knee.value=3;this.limiter.ratio.value=20;this.limiter.attack.value=.002;this.limiter.release.value=.12;
        this.output.connect(this.headroom).connect(this.limiter).connect(this.context.destination);
      }else this.output.connect(this.headroom).connect(this.context.destination);
      const harmonics = new Float32Array([0,1,.58,.29,.17,.09,.05,.03]);
      this.wave = this.context.createPeriodicWave(new Float32Array(harmonics.length),harmonics);
    }
    return this.context;
  }
  async loadSamples(signal) {
    if(this.samplesReady)return;
    if(this.samplePromise)return this.samplePromise;
    this.samplePromise=this.fetchPiano(signal).catch(error=>{this.samplePromise=null;throw error;});
    return this.samplePromise;
  }
  async fetchPiano(signal) {
    const response = await fetch('/audio/piano-sgm/manifest.json',{signal});
    if (!response.ok) throw new Error('無法讀取鋼琴音色。');
    const manifest = await response.json();
    this.pianoGain=manifest.gain||1;
    const context = this.ready();
    let index = 0, complete = 0;
    const worker = async () => {
      while (index < manifest.notes.length) {
        const note = manifest.notes[index++];
        const result = await fetch('/audio/piano-sgm/'+note+'.mp3',{signal});
        if (!result.ok) throw new Error('音色下載失敗，可切換即時合成音色或重試。');
        const buffer = await context.decodeAudioData(await result.arrayBuffer());
        this.buffers.set(note,buffer);
        this.onStatus('載入音色 '+Math.round(++complete/manifest.notes.length*100)+'%');
      }
    };
    await Promise.all([worker(),worker(),worker()]);
    this.samplesReady = true;
    this.onStatus('');
  }
  resume() { const context=this.ready(); return context.resume(); }
  async loadCatalog(signal) {
    if(!this.catalogPromise)this.catalogPromise=fetch('/audio/gm-sgm/manifest.json',{signal}).then(response=>{if(!response.ok)throw new Error('無法讀取樂器音色。');return response.json();}).then(data=>{this.catalog=data.presets;this.sampleFormat=data.format||'mp3';return this.catalog;}).catch(error=>{this.catalogPromise=null;throw error;});
    return this.catalogPromise;
  }
  async loadPreset(program,signal,requestedNotes=null) {
    if(program===0)return this.loadSamples(signal);
    await this.loadCatalog(signal);
    const definition=this.catalog.find(item=>item.program===program);
    if(!definition)throw new Error('這個樂器音色無法使用。');
    let preset=this.presets.get(program);
    if(!preset){preset={...definition,buffers:new Map()};this.presets.set(program,preset);}
    const nearest=note=>program===128?note:definition.notes.reduce((a,b)=>Math.abs(a-note)<=Math.abs(b-note)?a:b);
    const notes=requestedNotes?[...new Set(requestedNotes.map(nearest))]:definition.notes;
    let cursor=0;
    const worker=async()=>{while(cursor<notes.length){
      const note=notes[cursor++];if(preset.buffers.has(note)||!definition.notes.includes(note))continue;
      const key=program+':'+note;
      if(!this.pendingSamples.has(key)){
        const task=(async()=>{const response=await fetch('/audio/gm-sgm/'+program+'/'+note+'.'+this.sampleFormat,{signal});if(!response.ok)throw new Error('音色載入失敗，請重試。');preset.buffers.set(note,await this.ready().decodeAudioData(await response.arrayBuffer()));})().finally(()=>this.pendingSamples.delete(key));
        this.pendingSamples.set(key,task);
      }
      await this.pendingSamples.get(key);
    }};
    await Promise.all([worker(),worker(),worker()]);
    if(!this.preparing&&this.presets.size>8)for(const id of [...this.presets.keys()]){if(id!==program)this.presets.delete(id);if(this.presets.size<=8)break;}
  }
  programFor(item,mode,program){return mode==='piano'?0:mode==='manual'?program:item.percussion?128:item.program??0;}
  async prepareSong(song,mode,program,signal){
    await this.loadCatalog(signal);
    const needed=new Map(),samples=new Set();
    for(const item of song.notes){const id=this.programFor(item,mode,program);if(!needed.has(id))needed.set(id,new Set());needed.get(id).add(item.note);
      if(id){const definition=this.catalog.find(p=>p.program===id);if(definition){const closest=id===128?item.note:definition.notes.reduce((a,b)=>Math.abs(a-item.note)<=Math.abs(b-item.note)?a:b);samples.add(id+':'+closest);}}
    }
    if(samples.size>256)throw new Error('音色較多，請改用「全部使用鋼琴」。');
    for(const id of this.presets.keys())if(!needed.has(id))this.presets.delete(id);
    const queue=[...needed];let cursor=0;this.preparing=true;
    try{const worker=async()=>{while(cursor<queue.length){const[id,notes]=queue[cursor++];await this.loadPreset(id,signal,[...notes]);}};await Promise.all([worker(),worker()]);}finally{this.preparing=false;}
  }
  start(note,id,velocity=this.velocity,channel=null,options={}) {
    this.stop(id,true);
    const context=this.ready(),now=Math.max(context.currentTime,options.when??context.currentTime);
    // MIDI velocity controls amplitude quadratically; retain manual touch calibration.
    const level=options.midi?Math.max(0,Math.min(1,velocity))**2:Math.max(.005,velocity);
    const gain=context.createGain(),program=options.program??this.manualProgram;
    const preset=program===0?{buffers:this.buffers,gain:this.pianoGain||1}:this.presets.get(program);
    let source;
    if (this.engine==='sample' && (program===0?this.samplesReady:!!preset)) {
      const closest=program===128?note:[...preset.buffers.keys()].reduce((a,b)=>Math.abs(a-note)<=Math.abs(b-note)?a:b);
      const buffer=preset.buffers.get(closest);if(!buffer)return;
      source=context.createBufferSource();source.buffer=buffer;
      source.playbackRate.value=program===128?1:2**((note-closest)/12);
      if(preset.loop){source.loop=true;source.loopStart=preset.loopStart;source.loopEnd=preset.loopEnd;}
      gain.gain.setValueAtTime(level*.7*(preset.gain||1),now);source.connect(gain);
    } else {
      source=context.createOscillator();source.setPeriodicWave(this.wave);source.frequency.value=440*2**((note-69)/12);
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=Math.min(12000,source.frequency.value*6*this.brightness+1000);
      source.connect(filter).connect(gain);gain.gain.setValueAtTime(.0001,now);
      gain.gain.exponentialRampToValueAtTime(Math.max(.000001,level*.2),now+.008);
      gain.gain.exponentialRampToValueAtTime(.0001,now+6);source.onended=()=>filter.disconnect();
    }
    gain.connect(channel===null?this.output:this.channel(channel).gain);
    if(channel!==null)source.detune.value=this.channel(channel).bend*200;
    const cleanup=source.onended;
    source.onended=()=>{cleanup?.();source.disconnect();gain.disconnect();this.sequenceIds.delete(id);if(this.voices.get(id)?.source===source)this.voices.delete(id);};
    if(source.buffer){
      let offset=(options.offset??0)*source.playbackRate.value;
      if(source.loop&&offset>=source.loopEnd)offset=source.loopStart+(offset-source.loopStart)%(source.loopEnd-source.loopStart);
      if(!source.loop&&offset>=source.buffer.duration){source.disconnect();gain.disconnect();return;}
      source.start(now,offset);
    }else source.start(now);
    const end=Number.isFinite(options.duration)?now+options.duration:Infinity;
    this.voices.set(id,{source,gain,channel,end});
    if(Number.isFinite(end)){const tail=Math.max(.025,this.release);gain.gain.setTargetAtTime(.0001,end,tail/5);source.stop(end+tail);}
  }
  scheduleSong(song,offset,mode,program) {
    this.stopSequence();
    this.resetChannels();
    const start=this.ready().currentTime+.03;
    const timeline=this.timeline={start,offset};
    const controls=song.controls||[],events=[];
    for(const event of controls)if(event.time<=offset)this.control(event,start);else events.push({time:event.time,control:event});
    for(const item of song.notes)if(item.start+item.duration>offset)events.push({time:Math.max(offset,item.start),note:item});
    events.sort((a,b)=>a.time-b.time||Number(Boolean(b.control))-Number(Boolean(a.control)));
    let cursor=0;
    const pump=()=>{
      if(this.timeline!==timeline)return;
      const position=offset+Math.max(0,this.context.currentTime-start)*1000,horizon=position+this.lookAhead;
      while(cursor<events.length&&events[cursor].time<=horizon){
        const event=events[cursor++],when=start+(event.time-offset)/1000;
        if(event.control){this.control(event.control,when);continue;}
        const item=event.note,effective=Math.max(event.time,position);
        if(item.start+item.duration<=effective)continue;
        const id='sequence-'+(++this.sequenceSerial);
        this.start(item.note,id,item.velocity??.8,item.channel??0,{midi:true,when,offset:Math.max(0,effective-item.start)/1000,duration:(item.start+item.duration-effective)/1000,program:this.programFor(item,mode,program)});
        if(this.voices.has(id))this.sequenceIds.add(id);
      }
      if(cursor===events.length&&this.sequenceTimer!==null){this.cancelRepeat(this.sequenceTimer);this.sequenceTimer=null;}
    };
    this.sequenceTimer=this.repeat(pump,100);this.sequenceTimer?.unref?.();
    pump();
  }
  finishSequence(){if(this.sequenceTimer!==null)this.cancelRepeat(this.sequenceTimer);this.sequenceTimer=null;this.timeline=null;}
  timelineTime(){return this.timeline?this.timeline.offset+Math.max(0,this.context.currentTime-this.timeline.start)*1000:null;}
  stopSequence(){this.finishSequence();for(const id of this.sequenceIds)this.stop(id,true);this.sequenceIds.clear();this.timeline=null;}
  channel(index) {
    this.ready();
    if(!this.channels.has(index)){
      const gain=this.context.createGain(),pan=this.context.createStereoPanner();
      gain.gain.value=100/127;gain.connect(pan).connect(this.output);
      this.channels.set(index,{gain,pan,volume:100/127,expression:1,soft:1,bend:0});
    }
    return this.channels.get(index);
  }
  control(event,when=this.ready().currentTime) {
    if(event.bend===undefined&&![7,10,11,67,121].includes(event.controller))return;
    const state=this.channel(event.channel),now=when;
    if(event.bend!==undefined){state.bend=event.bend;for(const voice of this.voices.values())if(voice.channel===event.channel&&voice.end>now)voice.source.detune.setValueAtTime(state.bend*200,now);}
    if(event.controller===7)state.volume=event.value/127;
    if(event.controller===11)state.expression=event.value/127;
    if(event.controller===67)state.soft=1-event.value/127*.35;
    if(event.controller===10)state.pan.pan.setValueAtTime((event.value-64)/64,now);
    if(event.controller===121){state.expression=1;state.soft=1;state.bend=0;for(const voice of this.voices.values())if(voice.channel===event.channel&&voice.end>now)voice.source.detune.setValueAtTime(0,now);}
    state.gain.gain.setTargetAtTime(state.volume*state.expression*state.soft,now,.005);
  }
  resetChannels() {
    for(const state of this.channels.values()){state.gain.disconnect();state.pan.disconnect();}
    this.channels.clear();
  }
  stop(id,fast=false,releaseSeconds=this.release) {
    const voice=this.voices.get(id);
    if (!voice) return;
    this.voices.delete(id);
    const now=this.context.currentTime,tail=fast?.025:Math.max(.025,releaseSeconds);
    if (voice.gain.gain.cancelAndHoldAtTime) voice.gain.gain.cancelAndHoldAtTime(now);
    else voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(.0001,now,tail/5);
    voice.source.stop(now+tail);
  }
  stopAll() { for(const id of this.voices.keys())this.stop(id,true); }
  setVolume(value) { this.volume=value;if(this.context)this.output.gain.setTargetAtTime(value,this.context.currentTime,.02); }
  click(accent) {
    const context=this.ready(),now=context.currentTime,tone=context.createOscillator(),gain=context.createGain();
    tone.frequency.value=accent?1200:800;
    gain.gain.setValueAtTime(.12,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.045);
    tone.connect(gain).connect(this.output);tone.start();tone.stop(now+.05);
    tone.onended=()=>{tone.disconnect();gain.disconnect();};
  }
}
