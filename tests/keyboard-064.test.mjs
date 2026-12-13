import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{JSDOM}from'jsdom';
import{physicalCode,createKeyState,observeChord,CHORDS}from'../apps/portal/keyboard-core.mjs';
const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
test('physical identity separates both sides and the two Enter keys, including location fallback',()=>{
 for(const [key,location,expected]of [['Control',1,'ControlLeft'],['Control',2,'ControlRight'],['Alt',2,'AltRight'],['Shift',1,'ShiftLeft'],['OS',2,'MetaRight'],['Enter',3,'NumpadEnter'],['Enter',0,'Enter'],['End',3,'Numpad1']])assert.equal(physicalCode({key,location}),expected);
 assert.equal(physicalCode({key:'1',code:'Numpad1',location:3}),'Numpad1');assert.equal(physicalCode({key:'Control',location:0}),'Control');
});
test('repeat and unmatched releases cannot corrupt held keys or manufacture timing',()=>{
 const s=createKeyState();assert.equal(s.down('ControlLeft',10),true);s.down('ControlRight',20);assert.equal(s.down('ControlLeft',100),false);assert.equal(s.peak,2);assert.equal(s.up('KeyZ',200),null);assert.equal(s.held.size,2);assert.equal(s.up('ControlLeft',250),240);assert.deepEqual([...s.held.keys()],['ControlRight']);s.release();assert.equal(s.held.size,0);assert.equal(s.seen.size,2);s.clear();assert.equal(s.peak,0);assert.equal(s.seen.size,0);
});
test('rollover requires simultaneous target keys, not the union of sequential input',()=>{
 const wanted=CHORDS[0].codes;for(const c of wanted)assert.equal(observeChord(wanted,[c]).complete,false);assert.equal(observeChord(wanted,wanted).complete,true);const eight=CHORDS[2].codes;assert.deepEqual(observeChord(eight,eight.slice(0,6)),{matched:6,complete:false,extra:[]});assert.deepEqual(observeChord(wanted,[...wanted,'KeyA']).extra,['KeyA']);
});
async function mounted(){const w=new JSDOM(pages['/tools/keyboard-test/'],{url:'https://site.test/tools/keyboard-test/',runScripts:'outside-only'}).window;Object.assign(w,{physicalCode,createKeyState,observeChord,CHORDS});w.eval((await readFile('apps/portal/keyboard.js','utf8')).replace(/^import.*\n/,''));return w;}
const key=(w,type,code,key,location=0,repeat=false)=>w.document.querySelector('[data-keyboard-capture]').dispatchEvent(new w.KeyboardEvent(type,{code,key,location,repeat,bubbles:true,cancelable:true}));
test('direct input starts testing; left and right keys, repeat, release-only and blur remain correct',async()=>{
 const w=await mounted(),d=w.document;key(w,'keydown','KeyA','a');assert.equal(d.querySelector('[data-keyboard-tested]').textContent,'0');d.querySelector('[data-keyboard-capture]').focus();
 key(w,'keydown','ShiftLeft','Shift',1);key(w,'keydown','ShiftRight','Shift',2);key(w,'keydown','ShiftRight','Shift',2,true);assert.equal(d.querySelector('[data-keyboard-count]').textContent,'2');assert.equal(d.querySelectorAll('.keyboard-key.is-held').length,2);
 key(w,'keyup','KeyX','x');assert.equal(d.querySelector('[data-keyboard-count]').textContent,'2');key(w,'keyup','ShiftLeft','Shift',1);assert.equal(d.querySelector('[data-keyboard-count]').textContent,'1');key(w,'keyup','PrintScreen','PrintScreen');assert.match(d.querySelector('[data-keyboard-duration]').textContent,/僅收到/);
 w.dispatchEvent(new w.Event('blur'));assert.equal(d.querySelectorAll('.is-held').length,0);assert.match(d.querySelector('[data-keyboard-status]').textContent,/已暫停/);w.close();
});
test('Escape restores normal navigation and clear resets histories and counters',async()=>{
 const w=await mounted(),d=w.document;d.querySelector('[data-keyboard-capture]').focus();const tab=new w.KeyboardEvent('keydown',{code:'Tab',key:'Tab',cancelable:true,bubbles:true});d.querySelector('[data-keyboard-capture]').dispatchEvent(tab);assert.equal(tab.defaultPrevented,true);key(w,'keydown','Escape','Escape');assert.equal(d.activeElement,d.querySelector('[data-keyboard-clear]'));d.querySelector('[data-keyboard-clear]').click();assert.equal(d.querySelector('[data-keyboard-tested]').textContent,'0');assert.equal(d.querySelector('[data-keyboard-peak]').textContent,'0');assert.equal(d.querySelectorAll('.is-tested,.is-held').length,0);w.close();
});
test('keyboard and mouse-rate tools each have a unique directory entry',()=>{
 const {window}=new JSDOM(pages['/tools/']);
 for(const path of ['/tools/keyboard-test/','/tools/mouse-rate/']){
  assert.ok(pages[path]);
  assert.equal(window.document.querySelectorAll('.tool-row[href="'+path+'"]').length,1);
 }
 window.close();
});
test('search finds both keyboard-capable tools and reset restores all twenty-one entries',async()=>{
 const w=new JSDOM(pages['/tools/'],{runScripts:'outside-only'}).window,d=w.document;w.eval((await readFile('apps/portal/tools.js','utf8')).replace(/^import.*\n/,''));const input=d.querySelector('#tool-search');input.value='鍵盤';input.dispatchEvent(new w.Event('input'));assert.equal(d.querySelector('[data-tool-count]').textContent,'2 個工具');assert.equal(d.querySelectorAll('.tool-row:not([hidden])').length,2);input.value='';input.dispatchEvent(new w.Event('input'));assert.equal(d.querySelector('[data-tool-count]').textContent,'21 個工具');w.close();
});
test('NKRO rounds wait for release and long-press repeats cannot start the next round',async()=>{
 const w=await mounted(),d=w.document;let now=0,callbacks=new Map(),next=0;Object.defineProperty(w.performance,'now',{value:()=>now});w.setTimeout=(fn,delay)=>{callbacks.set(++next,{fn,at:now+delay});return next;};w.clearTimeout=id=>callbacks.delete(id);
 const advance=ms=>{now+=ms;for(const[id,item]of [...callbacks])if(item.at<=now){callbacks.delete(id);item.fn();}};
 d.querySelector('[data-keyboard-test]').click();for(const c of CHORDS[0].codes)key(w,'keydown',c,c);advance(3000);assert.equal(d.querySelectorAll('[data-keyboard-results] li').length,1);assert.match(d.querySelector('[data-keyboard-results]').textContent,/全部 4 鍵/);assert.match(d.querySelector('[data-keyboard-question]').textContent,/2／3/);
 key(w,'keydown','ArrowUp','ArrowUp',0,true);advance(4000);assert.equal(d.querySelectorAll('[data-keyboard-results] li').length,1);
 for(const c of CHORDS[0].codes)key(w,'keyup',c,c);for(const c of CHORDS[1].codes)key(w,'keydown',c,c);advance(3000);assert.equal(d.querySelectorAll('[data-keyboard-results] li').length,2);w.dispatchEvent(new w.Event('blur'));advance(5000);assert.equal(d.querySelectorAll('[data-keyboard-results] li').length,2);assert.match(d.querySelector('[data-keyboard-question]').textContent,/中止/);w.close();
});

test('r2 keeps the page concise, has one SVG reset, FAQ and no technical event output',()=>{
 const d=new JSDOM(pages['/tools/keyboard-test/']).window.document;assert.equal(d.querySelectorAll('[data-keyboard-start]').length,0);assert.equal(d.querySelectorAll('[data-keyboard-clear] svg').length,1);assert.equal(d.querySelectorAll('[data-keyboard-code],[data-keyboard-event],.keyboard-hint,.keyboard-notes').length,0);assert.equal(d.querySelectorAll('.keyboard-help').length,1);assert.equal(d.querySelector('.keyboard-help').open,false);assert(d.querySelector('.keyboard-help summary svg'));assert.equal(d.querySelectorAll('.keyboard-faq').length,0);assert.equal(d.querySelectorAll('.keyboard-heading button').length,1);
});
test('body input starts without a button; FAQ and controls do not capture typing; reset allows immediate reuse',async()=>{
 const w=await mounted(),d=w.document;d.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'a',code:'KeyA',bubbles:true,cancelable:true}));assert.equal(d.querySelector('[data-keyboard-count]').textContent,'1');key(w,'keyup','KeyA','a');assert.equal(d.querySelector('[data-keyboard-count]').textContent,'0');
 const summary=d.querySelector('.keyboard-help summary');summary.focus();const tested=d.querySelector('[data-keyboard-tested]').textContent;summary.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));assert.equal(d.querySelector('[data-keyboard-tested]').textContent,tested);
 d.querySelector('[data-keyboard-clear]').click();assert.equal(d.activeElement,d.querySelector('[data-keyboard-capture]'));assert.equal(d.querySelector('[data-keyboard-tested]').textContent,'0');key(w,'keydown','NumpadEnter','Enter',3);assert.equal(d.querySelector('[data-key="NumpadEnter"]').classList.contains('is-held'),true);w.close();
});
test('keyboard layout and immediate feedback stay unchanged',async()=>{const css=await readFile('apps/portal/keyboard.css','utf8');assert.match(css,/max-width:1320px/);assert.doesNotMatch(css,/max-width:2880px|transition:background-color/);assert.match(css,/keyboard-capture \*\{animation:none;transition:none\}/);});
test('right Shift uses the reported side even with a generic or conflicting code',async()=>{for(const code of ['Shift','ShiftLeft','ShiftRight','Unidentified'])assert.equal(physicalCode({key:'Shift',code,location:2}),'ShiftRight');const w=await mounted(),d=w.document;d.querySelector('[data-keyboard-capture]').focus();key(w,'keydown','ShiftLeft','Shift',2);assert(d.querySelector('[data-key="ShiftRight"]').classList.contains('is-held'));assert(!d.querySelector('[data-key="ShiftLeft"]').classList.contains('is-held'));key(w,'keyup','ShiftLeft','Shift',2);assert.equal(d.querySelector('[data-keyboard-count]').textContent,'0');assert(d.querySelector('[data-key="ShiftRight"]').classList.contains('is-tested'));w.close();});
