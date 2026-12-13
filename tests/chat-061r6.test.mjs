import test from 'node:test';import assert from 'node:assert/strict';
import {calendarOrDiscount} from '../apps/portal/chat-calculator.mjs';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
const now=Date.parse('2026-11-09T13:00:00Z');
test('a date question waits for the server clock if the page clock is not ready',async()=>{
 const paths=[],a=createAssistant({now:()=>null,fetcher:async path=>{paths.push(path);assert.equal(path,'/api/time');return Response.json({serverNow:new Date(now).toISOString()});}});
 assert.match((await a.reply([{role:'user',content:'11月9日30天前是幾月幾號'}])).content,/2026年10月10日/);assert.deepEqual(paths,['/api/time']);
});
test('screenshot questions and common paraphrases never invoke web search',async()=>{
 const a=createAssistant({now:()=>now,fetcher:()=>{throw Error('local questions must not search');}});
 for(const text of ['11月9日30天前是幾月幾號','11/9的30天前是幾號','從11月9日往前30天是什麼日期','１１月９日三十天前是幾月幾號'])assert.match((await a.reply([{role:'user',content:text}])).content,/2026年10月10日/);
 for(const text of ['120元的8折是多少','120元打八折','120塊的八折多少錢','１２０元的８折是多少'])assert.match((await a.reply([{role:'user',content:text}])).content,/96 元/);
});
test('calendar arithmetic crosses months, leap days and years with validated dates',()=>{
 for(const[text,want]of [['2024年3月1日1天前是幾號','2024年2月29日'],['2026年1月1日1天前','2025年12月31日'],['2026年12月31日2天後','2027年1月2日'],['2026年11月9日2週後','2026年11月23日']])assert.ok(calendarOrDiscount(text,null).includes(want));
 assert.match(calendarOrDiscount('2026年2月30日1天前是幾號',now),/不存在/);
 assert.match(calendarOrDiscount('11月9日30天前是幾號',null),/無法確認線上日期/);
 assert.match(calendarOrDiscount('30天前是幾號',now),/2026年10月10日/);
 assert.equal(calendarOrDiscount('最近3天前的新聞',now),null);
});
test('discounts support decimal and colloquial rates without silently dropping another operation',()=>{
 assert.match(calendarOrDiscount('200元的八五折是多少',now),/170 元/);
 assert.match(calendarOrDiscount('200元的8.5折是多少',now),/170 元/);
 assert.match(calendarOrDiscount('120元的8折再減10元',now),/第二個計算條件/);
 assert.match(calendarOrDiscount('-120元打8折',now),/非負數/);
 assert.match(calendarOrDiscount('120元的0折',now),/折數/);
 assert.match(calendarOrDiscount('打8折是多少',now),/原價/);
});
