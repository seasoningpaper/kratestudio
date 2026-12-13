import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {renderSearchText} from '../apps/portal/chat-render.mjs';
import {watchChatKeyboard} from '../apps/portal/chat-keyboard.mjs';
test('source titles become safe links without introduction or result numbering; summaries stay text',()=>{
 const doc=new JSDOM('<span></span>').window.document,node=doc.querySelector('span');
 renderSearchText(node,'我把查到的資料整理成這些重點：\n\n1. 情緒價值是什麼？\n資料 <img src=x onerror=alert(1)>\n\n2. 不安全來源\n第一步 1. 保留內容',[{title:'情緒價值是什麼？',url:'https://example.com/article'},{title:'不安全來源',url:'javascript:alert(1)'}]);
 assert.equal(node.querySelectorAll('a').length,1);assert.equal(node.querySelector('a').textContent,'情緒價值是什麼？');assert.equal(node.querySelector('a').href,'https://example.com/article');assert.equal(node.querySelector('img'),null);assert.doesNotMatch(node.textContent,/我把查到|1\. 情緒/);assert.match(node.textContent,/第一步 1\. 保留內容/);
});
test('iPhone keyboard shrinks history and restores original scroll/height without touching desktop layout',()=>{
 const dom=new JSDOM('<textarea></textarea><div id="history"></div><div id="bottom"></div>'),doc=dom.window.document,input=doc.querySelector('textarea'),list=doc.querySelector('#history'),bottom=doc.querySelector('#bottom');
 const viewport=new dom.window.EventTarget();Object.assign(viewport,{height:800,scale:1});let mobile=true,scrolls=[];
 const win={visualViewport:viewport,scrollY:90,scrollX:0,matchMedia:()=>({matches:mobile}),requestAnimationFrame:fn=>{fn();return 1;},cancelAnimationFrame(){},setTimeout,clearTimeout,scrollTo:position=>scrolls.push(position.top)};
 list.getBoundingClientRect=()=>({top:180,height:460});bottom.getBoundingClientRect=()=>({height:80});const stop=watchChatKeyboard({input,list,bottom,win});input.focus();viewport.height=450;viewport.dispatchEvent(new dom.window.Event('resize'));
 assert.equal(list.style.height,'178px');assert.equal(scrolls.at(-1),90);viewport.height=800;viewport.dispatchEvent(new dom.window.Event('resize'));assert.equal(list.style.height,'');assert.equal(scrolls.at(-1),90);
 input.blur();mobile=false;input.focus();viewport.height=450;viewport.dispatchEvent(new dom.window.Event('resize'));assert.equal(list.style.height,'');stop();
});
