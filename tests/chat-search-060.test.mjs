import {mathRequest,createMathClient} from '../apps/portal/chat-math.mjs';
import {renderSearchText} from '../apps/portal/chat-render.mjs';
import {watchChatKeyboard} from '../apps/portal/chat-keyboard.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';import{JSDOM}from'jsdom';
import{webSearchLinks}from'../apps/portal/chat-search.mjs';import{createAssistant}from'../apps/portal/chat-assistant.mjs';
const history=content=>[{role:'user',content}];
test('all four requested examples generate Google results links with a Google fallback when snippets are unavailable',async()=>{
 let calls=0;const a=createAssistant({fetcher:async()=>{calls++;throw Error();}});
 for(const text of ['臺中林酒店在哪裡','最近是不是有地震','記憶體是不是很貴','如何使用chat gpt']){const r=await a.reply(history(text));assert.equal(r.mode,'search-links');assert.equal(r.actions.length,1);const u=new URL(r.actions[0].href);assert.equal(u.origin,'https://www.google.com');assert.equal(u.pathname,'/search');assert.equal(u.searchParams.get('q'),text);assert.equal(u.searchParams.get('hl'),'zh-TW');assert(!/我查到|已查證|來源/.test(r.content));}assert.equal(calls,9);
});
test('query text cannot inject URL fields or destinations',()=>{
 const text='查一下 <script>alert(1)</script> &q=secret#x https://evil.test';const u=new URL(webSearchLinks(text).actions[0].href);assert.equal(u.origin,'https://www.google.com');assert.equal(u.hash,'');assert.deepEqual([...u.searchParams.keys()],['q','hl']);assert.equal(u.searchParams.get('q'),text);assert.equal(webSearchLinks('x'.repeat(601)).mode,'guide');
});
test('follow-up uses only the prior search question, and reset clears it',async()=>{
 const a=createAssistant();await a.reply([{role:'user',content:'私人過往，不要外傳'},...history('臺中林酒店在哪裡')]);const r=await a.reply(history('那怎麼去呢'));const q=new URL(r.actions[0].href).searchParams.get('q');assert.match(q,/林酒店/);assert.match(q,/怎麼去/);assert(!q.includes('私人過往'));a.reset();const n=await a.reply(history('記憶體是不是很貴'));assert(!new URL(n.actions[0].href).searchParams.get('q').includes('林酒店'));
});
test('unknown noun queries get links while tools and relationship records remain local',async()=>{
 const a=createAssistant({now:()=>Date.parse('2026-11-09T02:00:00Z'),fetcher:async()=>{throw Error();}});assert.equal((await a.reply(history('臺中林酒店'))).mode,'search-links');for(const text of ['現在幾點','算 12 * 3','計時 5 分鐘','你是不是不愛我了','時間線','謝謝'])assert.notEqual((await a.reply(history(text))).mode,'search-links');
});
test('news outage explains failure and still provides the Google results link',async()=>{
 const a=createAssistant({fetcher:async()=>{throw Error();}}),r=await a.reply(history('最新新聞'));assert.match(r.content,/連不上/);assert.equal(new URL(r.actions[0].href).hostname,'www.google.com');
});
test('chat shows one external search link, without source lists, API controls or an iframe',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),dom=new JSDOM(pages['/chat/'],{url:'https://site.test/chat/',runScripts:'outside-only'}),w=dom.window;
 w.renderSearchText=renderSearchText;w.watchChatKeyboard=watchChatKeyboard;w.createAssistant=()=>createAssistant({fetcher:async()=>{throw Error('no API');}});w.createNewsClock=()=>({now:()=>null,sync:async()=>{}});w.matchMedia=()=>({matches:true});w.clearChatSources=()=>{};w.rememberChatSources=()=>{};Object.assign(w,{mathRequest,createMathClient});w.eval((await readFile('apps/portal/chat.js','utf8')).replace(/^import[^\n]+\n/gm,''));w.document.querySelector('#chat-message').value='臺中林酒店在哪裡';w.document.querySelector('form').dispatchEvent(new w.Event('submit',{cancelable:true}));await new Promise(r=>setTimeout(r,20));const b=w.document.querySelector('.chat-row:last-child .chat-bubble'),links=b.querySelectorAll('a');assert.equal(links.length,1);assert.equal(links[0].textContent,'Google 搜尋結果');assert.equal(links[0].target,'_blank');assert.equal(links[0].rel,'noopener noreferrer');assert.equal(b.querySelectorAll('iframe,script,.chat-sources').length,0);assert.equal(w.localStorage.length,0);assert.match(pages['/privacy/'],/id="chat-search-data"/);dom.window.close();
});
