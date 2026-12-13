import{physicalCode,createKeyState,CHORDS,observeChord}from'./keyboard-core.mjs?v=065';
const root=document.querySelector('[data-keyboard-tool]');
if(root){
 const $=s=>root.querySelector(s),state=createKeyState(),keys=new Map(),area=$('[data-keyboard-capture]'),status=$('[data-keyboard-status]'),reset=$('[data-keyboard-clear]');let active=false,test=null,timer=null,last='尚無';
 const main=$('[data-keyboard-main]'),nav=$('[data-keyboard-nav]'),pad=$('[data-keyboard-pad]');
 function key(parent,code,label,units=1,position={}){const el=document.createElement('div');el.className='keyboard-key';el.dataset.key=code;el.textContent=label;el.style.setProperty('--units',units);for(const[k,v]of Object.entries(position))el.style[k]=v;el.setAttribute('aria-label',label);parent.append(el);keys.set(code,el);}
 function row(entries){const el=document.createElement('div');el.className='keyboard-row';main.append(el);for(const entry of entries){if(entry[0]===null){const gap=document.createElement('span');gap.style.flex=entry[2]||1;el.append(gap);}else key(el,...entry);}}
 const letters=s=>[...s].map(c=>['Key'+c,c]),digits=[...`1234567890`].map(c=>['Digit'+c,c]);
 row([['Escape','Esc'],[null,'',1],...Array.from({length:12},(_,i)=>['F'+(i+1),'F'+(i+1)]).flatMap((e,i)=>i===4||i===8?[[null,'',.5],e]:[e])]);
 row([['Backquote','`'],...digits,['Minus','−'],['Equal','='],['Backspace','Backspace',2]]);
 row([['Tab','Tab',1.5],...letters('QWERTYUIOP'),['BracketLeft','['],['BracketRight',']'],['Backslash','\\',1.5]]);
 row([['CapsLock','Caps Lock',1.75],...letters('ASDFGHJKL'),['Semicolon',';'],['Quote',"'"],['Enter','Enter',2.25]]);
 row([['ShiftLeft','左 Shift',2.25],...letters('ZXCVBNM'),['Comma',','],['Period','.'],['Slash','/'],['ShiftRight','右 Shift',2.75]]);
 row([['ControlLeft','左 Ctrl',1.25],['MetaLeft','左 Win',1.25],['AltLeft','左 Alt',1.25],['Space','空白鍵',6.25],['AltRight','右 Alt',1.25],['MetaRight','右 Win',1.25],['ContextMenu','Menu',1.25],['ControlRight','右 Ctrl',1.25]]);
 [['PrintScreen','PrtSc',1,1],['ScrollLock','Scroll',2,1],['Pause','Pause',3,1],['Insert','Ins',1,2],['Home','Home',2,2],['PageUp','PgUp',3,2],['Delete','Del',1,3],['End','End',2,3],['PageDown','PgDn',3,3],['ArrowUp','↑',2,5],['ArrowLeft','←',1,6],['ArrowDown','↓',2,6],['ArrowRight','→',3,6]].forEach(([c,l,x,y])=>key(nav,c,l,1,{gridColumn:String(x),gridRow:String(y)}));
 [['AudioVolumeDown','音量 −',1,1],['AudioVolumeUp','音量 +',2,1],['AudioVolumeMute','靜音',3,1],['NumLock','Num',1,2],['NumpadDivide','/',2,2],['NumpadMultiply','×',3,2],['NumpadSubtract','−',4,2],['Numpad7','7',1,3],['Numpad8','8',2,3],['Numpad9','9',3,3],['NumpadAdd','+',4,3,1,2],['Numpad4','4',1,4],['Numpad5','5',2,4],['Numpad6','6',3,4],['Numpad1','1',1,5],['Numpad2','2',2,5],['Numpad3','3',3,5],['NumpadEnter','Enter',4,5,1,2],['Numpad0','0',1,6,2],['NumpadDecimal','.',3,6]].forEach(([c,l,x,y,w=1,h=1])=>key(pad,c,l,1,{gridColumn:x+' / span '+w,gridRow:y+' / span '+h}));
 const label=code=>keys.get(code)?.textContent||code;
 function paint(){for(const[c,el]of keys){el.classList.toggle('is-held',state.held.has(c));el.classList.toggle('is-tested',state.seen.has(c));}const names=[...state.held.keys()].map(label);$('[data-keyboard-held]').textContent=names.length?names.join(' ＋ '):'沒有按住的按鍵';$('[data-keyboard-count]').textContent=String(state.held.size);$('[data-keyboard-peak]').textContent=String(state.peak);$('[data-keyboard-tested]').textContent=String(state.seen.size);}
 function stopTest(message){clearTimeout(timer);timer=null;test=null;$('[data-keyboard-test]').disabled=false;$('[data-keyboard-test-stop]').hidden=true;$('[data-keyboard-progress]').hidden=true;if(message)$('[data-keyboard-question]').textContent=message;}
 function pause(message){active=false;state.release();paint();if($('[data-keyboard-duration]').textContent==='按住中')$('[data-keyboard-duration]').textContent='已中斷';if(test)stopTest('本輪已中止，請回到測試區後重新開始。');if(message)status.textContent=message;}
 function activate(){active=true;status.textContent='按 Esc 暫停；右上角可清除紀錄。';area.focus({preventScroll:true});}
 area.addEventListener('pointerdown',()=>activate());
 area.addEventListener('focus',()=>{active=true;status.textContent='按 Esc 暫停；右上角可清除紀錄。';});
 $('[data-keyboard-clear]').addEventListener('click',()=>{pause();state.clear();paint();last='尚無';$('[data-keyboard-last]').textContent=last;$('[data-keyboard-duration]').textContent='尚無';$('[data-keyboard-results]').replaceChildren();$('[data-keyboard-question]').textContent='';activate();status.textContent='已清除，直接按鍵盤即可繼續。';});
 function finishRound(){
  if(!test)return;const current=test,definition=CHORDS[current.index],li=document.createElement('li');li.textContent=definition.name+'：'+(current.complete?'有收到全部 '+definition.codes.length+' 鍵同時按下。':'本輪最多同時收到 '+current.best+'／'+definition.codes.length+' 個指定鍵，可重新測試。')+(current.extra.size?'另收到：'+[...current.extra].map(label).join('、')+'。':'');$('[data-keyboard-results]').append(li);
  if(current.index===CHORDS.length-1){stopTest('三組測試完成。');return;}
  test={index:current.index+1,started:null,best:0,complete:false,extra:new Set(),awaitRelease:state.held.size>0};question();
 }
 function question(){const d=CHORDS[test.index];$('[data-keyboard-question]').textContent=(test.index+1)+'／'+CHORDS.length+'：請放開所有按鍵，再同時按住 '+d.name+'。';const progress=$('[data-keyboard-progress]');progress.hidden=false;progress.value=0;}
 function tick(){if(!test||test.started===null)return;const elapsed=performance.now()-test.started;$('[data-keyboard-progress]').value=Math.min(3,elapsed/1000);if(elapsed>=3000)finishRound();else timer=setTimeout(tick,50);}
 $('[data-keyboard-test]').addEventListener('click',()=>{state.release();paint();$('[data-keyboard-results]').replaceChildren();test={index:0,started:null,best:0,complete:false,extra:new Set()};$('[data-keyboard-test]').disabled=true;$('[data-keyboard-test-stop]').hidden=false;activate();question();});
 $('[data-keyboard-test-stop]').addEventListener('click',()=>{stopTest('已停止組合鍵測試，可重新開始。');pause('已暫停。');});
 function handleKeyDown(event){
  if(!active)return;const code=physicalCode(event),fresh=state.down(code,performance.now());last=code;$('[data-keyboard-last]').textContent=label(code);$('[data-keyboard-duration]').textContent='按住中';paint();
  if(test&&fresh&&!event.repeat&&!test.awaitRelease){if(test.started===null){test.started=performance.now();tick();}const observed=observeChord(CHORDS[test.index].codes,state.held.keys());test.best=Math.max(test.best,observed.matched);test.complete ||= observed.complete;observed.extra.forEach(c=>test.extra.add(c));}
  if(event.cancelable)event.preventDefault();if(code==='Escape'){pause('已暫停，點一下鍵盤區可繼續。');reset.focus({preventScroll:true});}
 }
 area.addEventListener('keydown',handleKeyDown);
 window.addEventListener('keyup',event=>{if(!active)return;const code=physicalCode(event),duration=state.up(code,performance.now());if(!state.seen.has(code)){state.seen.add(code);$('[data-keyboard-last]').textContent=label(code);$('[data-keyboard-duration]').textContent='僅收到放開事件';}if(duration!==null){$('[data-keyboard-last]').textContent=label(code);$('[data-keyboard-duration]').textContent=Math.round(duration)+' ms';}if(test&&test.awaitRelease&&state.held.size===0)test.awaitRelease=false;paint();if(area===document.activeElement&&event.cancelable)event.preventDefault();});
 area.addEventListener('contextmenu',event=>{if(active)event.preventDefault();});
 area.addEventListener('focusout',event=>{if(active&&!area.contains(event.relatedTarget))pause('點一下鍵盤區即可繼續測試。');});
 window.addEventListener('blur',()=>{if(active)pause('已暫停，點一下鍵盤區可繼續。');});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause('頁面已切換，測試已暫停。');});
 document.addEventListener('keydown',event=>{if(!active&&(event.target===document.body||event.target===document.documentElement)){activate();handleKeyDown(event);}});
 window.addEventListener('pagehide',()=>pause());paint();
}
