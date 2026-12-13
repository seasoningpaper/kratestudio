import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
const script=(await readFile('apps/portal/tools-extra.js','utf8')).replace(/^import.*\n/,'');
function mount(){const w=new JSDOM(pages['/tools/scoreboard/'],{url:'https://test.example/',runScripts:'outside-only'}).window;w.eval(script);return w;}
function touch(w,target,type,{x=20,y=20,multi=false,cancelable=true}={}){
  const point={identifier:1,clientX:x,clientY:y};
  const event=new w.Event(type,{bubbles:true,cancelable});
  Object.assign(event,{touches:type==='touchend'||type==='touchcancel'?[]:multi?[point,{...point,identifier:2}]:[point],changedTouches:[point]});
  target.dispatchEvent(event);return event;
}
test('rapid scoreboard taps each count once and cancel zoom default',()=>{
  const w=mount(),button=w.document.querySelector('[data-team="0"][data-score-delta="1"]'),score=w.document.querySelector('[data-score]');
  for(let i=0;i<4;i++){touch(w,button,'touchstart');assert.equal(touch(w,button,'touchend').defaultPrevented,true);}
  assert.equal(score.textContent,'4');
  button.click();assert.equal(score.textContent,'5','mouse and keyboard activation retain native click behavior');
  w.close();
});
test('scrolls, cancelled touches and multi-touch do not change the scoreboard',()=>{
  const w=mount(),button=w.document.querySelector('[data-team="0"][data-score-delta="1"]'),score=w.document.querySelector('[data-score]');
  touch(w,button,'touchstart');touch(w,button,'touchmove',{x:100});assert.equal(touch(w,button,'touchend',{x:100}).defaultPrevented,false);
  touch(w,button,'touchstart');touch(w,button,'touchcancel');touch(w,button,'touchend');
  touch(w,button,'touchstart',{multi:true});touch(w,button,'touchend');
  assert.equal(score.textContent,'0');w.close();
});
test('piano icons use vector shapes and touch policy stays scoped to the controls',async()=>{
  const w=new JSDOM(pages['/tools/']).window;
  assert.ok(w.document.querySelector('[href="/tools/piano/"] .tool-symbol svg'));
  const piano=new JSDOM(pages['/tools/piano/']).window;
  assert.equal(piano.document.querySelector('[data-piano-panel="help"] svg circle').getAttribute('cx'),'12');
  for(const html of [pages['/tools/piano/'],pages['/tools/scoreboard/']])assert.doesNotMatch(html,/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/);
  const css=await readFile('tools/piano/piano.css','utf8');assert.match(css,/\.piano-page \.piano-key\{[^}]*touch-action:none/);
  w.close();piano.close();
});
