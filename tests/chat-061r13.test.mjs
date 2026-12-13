import test from 'node:test';import assert from 'node:assert/strict';
import {calendarOrDiscount} from '../apps/portal/chat-calculator.mjs';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
import {mathRequest,safeMathArgs} from '../apps/portal/chat-math.mjs';
import {parseSearchRss,relevantSearchRows} from '../apps/portal/chat-public-search-server.mjs';
import {readFile} from 'node:fs/promises';import vm from 'node:vm';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
test('date day and offset are separate with or without spaces',()=>{for(const q of ['2026/11/10 10天前日期','2026/11/1010天前日期','2026年11月10日10天前日期'])assert.match(calendarOrDiscount(q,0),/10天前是 2026年10月31日/);assert.match(calendarOrDiscount('2026/11/10 20天前日期',0),/2026年10月21日/);});
test('positive accomplishment follows happy message without search',async()=>{const a=createAssistant({fetcher:()=>{throw Error('network');}});await a.reply([{role:'user',content:'我好開心呀'}]);const r=await a.reply([{role:'user',content:'考試前5名'}]);assert.match(r.content,/成果|恭喜/);});
test('CAS validates input, solves actual derivative, integral and limit in isolated worker',async()=>{
 assert.equal(safeMathArgs('process.exit()'),false);assert.equal(safeMathArgs('sin(x),x'),true);
 let result;const code=await readFile('apps/portal/chat-math-worker.js','utf8');const ctx={importScripts(){},nerdamer:require('nerdamer/all'),postMessage:r=>{result=r;}};vm.createContext(ctx);vm.runInContext(code,ctx);
 for(const [q,re] of [['微分 x^3',/3\*x\^2/],['積分 x^2 dx',/x\^3.*C/],['limit(sin(x)/x,x,0)',/極限：1/],['integrate(x^2,x,0,1)',/1\/3/]]){ctx.event={data:mathRequest(q)};vm.runInContext('onmessage(event)',ctx);assert.match(result.result,re,q);}
});
test('search RSS preserves real results and rejects empty/unsafe sources',()=>{const xml='<rss><channel><item><title>Python 官方教學</title><link>https://docs.python.org/3/tutorial/</link><description>官方的 Python 入門教學，包含流程控制、資料結構與函式說明。</description></item></channel></rss>';assert.equal(parseSearchRss(xml)[0].url,'https://docs.python.org/3/tutorial/');assert.throws(()=>parseSearchRss(xml.replace('https://docs.python.org/3/tutorial/','javascript:alert(1)')));});

test('search relevance rejects subject-only matches',()=>{const rows=[{title:'Intel 12代',summary:'新產品消息'},{title:'Intel 浪費沙子評論',summary:'第11代評測'}];assert.equal(relevantSearchRows(rows,'intel浪費沙子 第幾代').length,1);});
