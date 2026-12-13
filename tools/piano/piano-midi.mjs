// Standard MIDI files use per-track delta ticks and a shared tempo map.
function readStandardMidi(buffer) {
  const bytes = new Uint8Array(buffer);
  let offset = 0;
  const fail = () => { throw new Error('MIDI 檔案不完整或格式不支援。'); };
  function byte() { if (offset >= bytes.length) fail(); return bytes[offset++]; }
  function word() { return byte() * 256 + byte(); }
  function length() { return word() * 65536 + word(); }
  function tag() { return String.fromCharCode(byte(), byte(), byte(), byte()); }
  function variable() {
    let value = 0;
    for (let count = 0; count < 4; count++) {
      const part = byte();
      value = value * 128 + (part & 127);
      if (!(part & 128)) return value;
    }
    fail();
  }
  if (tag() !== 'MThd') fail();
  const headerLength = length();
  const format = word(), tracks = word(), division = word();
  if (headerLength < 6 || format > 1 || !tracks || !division || division & 0x8000) fail();
  offset = 8 + headerLength;
  const events = [];
  const metadata = [];
  const decoder = new TextDecoder();
  for (let track = 0; track < tracks; track++) {
    if (tag() !== 'MTrk') fail();
    const size = length(), end = offset + size;
    if (end > bytes.length) fail();
    let tick = 0, running = 0;
    while (offset < end) {
      tick += variable();
      let command = byte();
      if (command < 128) { offset--; command = running; }
      if (!command) fail();
      if (command === 255) {
        const type = byte(), size = variable();
        if (offset + size > end) fail();
        if (type === 81 && size === 3) {
          const tempo = bytes[offset] * 65536 + bytes[offset + 1] * 256 + bytes[offset + 2];
          if (!tempo) fail();
          events.push({tick, tempo});
        }
        const labels = {1:'文字',2:'版權',3:'音軌名稱',4:'樂器',5:'歌詞',6:'標記'};
        if (labels[type] && size) metadata.push({name:labels[type],value:decoder.decode(bytes.slice(offset,offset+size))});
        if (type===88 && size>=2) metadata.push({name:'拍號',value:bytes[offset]+'/'+2**bytes[offset+1]});
        offset += size;
      } else if (command === 240 || command === 247) {
        const size = variable();
        offset += size;
        running = 0;
      } else {
        if (command < 128 || command > 239) fail();
        running = command;
        const first = byte(), type = command >> 4;
        const second = type === 12 || type === 13 ? 0 : byte();
        if (first > 127 || second > 127) fail();
        if (type === 12) events.push({tick, channel:command & 15, program:first});
        if (type === 11) events.push({tick, channel:command & 15, controller:first, value:second});
        if (type === 14) events.push({tick, channel:command & 15, bend:(second*128+first-8192)/8192});
        if (type === 8 || type === 9) events.push({tick, channel:command & 15, note:first, velocity:second/127, on:type === 9 && second > 0});
      }
      if (offset > end || events.length > 150000) fail();
    }
  }
  events.sort((a,b) => a.tick - b.tick);
  let tick = 0, time = 0, tempo = 500000;
  const held = new Map(), notes = [], controls = [], deferred = new Map();
  const pedals = Array(16).fill(false),programs=Array(16).fill(0);
  const keyUp = entry => {entry.keyDuration ??= Math.max(1,time-entry.start);};
  const finish = (entry, at) => notes.push({...entry, duration:Math.max(1,at-entry.start)});
  const lift = channel => {for(const entry of deferred.get(channel)||[])finish(entry,time);deferred.delete(channel);};
  for (const event of events) {
    time += (event.tick - tick) * tempo / division / 1000;
    tick = event.tick;
    if (event.tempo) { tempo = event.tempo; continue; }

    if (event.controller!==undefined || event.bend!==undefined || event.program!==undefined) {
      if(event.program!==undefined)programs[event.channel]=event.program;
      controls.push({...event,time});
      const channel=event.channel;
      if(event.controller===64){pedals[channel]=event.value>=64;if(!pedals[channel])lift(channel);}
      if(event.controller===121){pedals[channel]=false;lift(channel);}
      if(event.controller===120 || event.controller===123){
        for(const [key,queue] of held)if(key.startsWith(channel+':')){
          for(const entry of queue){keyUp(entry);if(event.controller===123&&pedals[channel]){const pending=deferred.get(channel)||[];pending.push(entry);deferred.set(channel,pending);}else finish(entry,time);}
          held.delete(key);
        }
        if(event.controller===120)lift(channel);
      }
      continue;
    }
    if (event.note < 21 || event.note > 108) continue;
    const key = event.channel + ':' + event.note;
    if (event.on) {
      const queue = held.get(key) || [];
      queue.push({note:event.note, channel:event.channel, program:programs[event.channel], percussion:event.channel===9, start:time, velocity:event.velocity});
      held.set(key, queue);
    } else {
      const entry = held.get(key)?.shift();
      if(entry){keyUp(entry);if(pedals[event.channel]){const pending=deferred.get(event.channel)||[];pending.push(entry);deferred.set(event.channel,pending);}else finish(entry,time);}
    }
  }
  for (const queue of held.values()) for (const entry of queue) finish(entry,Math.max(time,entry.start+100));
  for(const channel of deferred.keys())lift(channel);
  if (!notes.length) throw new Error('這個 MIDI 沒有可播放的鋼琴音符。');
  if (time > 3600000 || notes.length > 30000) throw new Error('請使用一小時以內、三萬個音符以內的 MIDI。');
  return {controls,notes:notes.sort((a,b) => a.start - b.start),metadata,duration:Math.max(time,...notes.map(n=>n.start+n.duration))};
}

export function validateNotes(notes) {
  if (!Array.isArray(notes) || !notes.length || notes.length>30000) throw new Error('錄音必須包含 1 到 30000 個音符。');
  return notes.map(item=>{
    const {note,start,duration}=item;
    if (!Number.isInteger(note)||note<21||note>108||!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<=0||start+duration>3600000) throw new Error('錄音包含無效的音符或時間。');
    return {note,start,duration,velocity:Number.isFinite(item.velocity)?Math.max(.01,Math.min(1,item.velocity)):.8};
  }).sort((a,b)=>a.start-b.start);
}
export function readPianoFile(buffer) {
  const bytes=new Uint8Array(buffer);
  if (bytes[0]===77 && bytes[1]===84) return readStandardMidi(buffer);
  const text=new TextDecoder().decode(bytes).replace(/^\uFEFF/,'');
  if (!text.startsWith('!xmid\n')) throw new Error('請選擇 MIDI 或 XMID 檔案。');
  if (!/^v:1$/m.test(text)) throw new Error('這個 XMID 版本無法讀取。');
  const line=text.split('\n').find(line=>line.startsWith('b:'));
  if (!line) throw new Error('XMID 沒有音符資料。');
  const events=line.slice(2).split('|').map(row=>{
    const [time,type,note,velocity]=row.split(',').map(Number);
    if (![time,type,note,velocity].every(Number.isFinite)||time<0||![0,1].includes(type)||!Number.isInteger(note)||note<21||note>108) throw new Error('XMID 音符資料錯誤。');
    return {time,type,note,velocity};
  }).sort((a,b)=>a.time-b.time);
  const held=new Map(),notes=[];
  for(const event of events){
    if(event.type===0)held.set(event.note,event);
    else {const start=held.get(event.note);if(start){notes.push({note:event.note,start:start.time,duration:Math.max(25,event.time-start.time),velocity:start.velocity/127});held.delete(event.note);}}
  }
  for(const event of held.values())notes.push({note:event.note,start:event.time,duration:100,velocity:event.velocity/127});
  return {notes:validateNotes(notes),metadata:[{name:'類型',value:'XMID 錄音'}],duration:Math.max(...notes.map(n=>n.start+n.duration))};
}
export function readPianoMidi(buffer) {return readPianoFile(buffer).notes;}
function variableBytes(value) {
  const result=[value&127];
  while((value=Math.floor(value/128))) result.unshift((value&127)|128);
  return result;
}
export function writePianoMidi(notes,{bpm=120,signature='4/4'}={}) {
  const tempo=Math.round(60000000/bpm),[beats,unit]=signature.split('/').map(Number);
  const events=notes.flatMap(n=>[
    {time:n.start,note:n.note,command:144,velocity:Math.round((n.velocity??.8)*127)},
    {time:n.start+n.duration,note:n.note,command:128,velocity:0}
  ]).sort((a,b)=>a.time-b.time||a.command-b.command);
  const track=[0,255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255,0,255,88,4,beats,Math.log2(unit),24,8,0,192,0];
  let previous=0;
  for(const event of events){const tick=Math.round(event.time*480000/tempo);track.push(...variableBytes(tick-previous),event.command,event.note,event.velocity);previous=tick;}
  track.push(0,255,47,0);
  const header=new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,0,0,0,0]);
  new DataView(header.buffer).setUint32(18,track.length);
  const result=new Uint8Array(header.length+track.length);result.set(header);result.set(track,header.length);return result;
}
export function writePianoXmid(notes) {
  const events=notes.flatMap(n=>[{time:n.start,type:0,note:n.note,velocity:Math.round((n.velocity??.8)*127)},{time:n.start+n.duration,type:1,note:n.note,velocity:0}]).sort((a,b)=>a.time-b.time||b.type-a.type);
  return '!xmid\nv:1\nm:'+Date.now()+'\nb:'+events.map(e=>[Math.round(e.time),e.type,e.note,e.velocity].join(',')).join('|');
}
