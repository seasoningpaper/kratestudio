import test from 'node:test';import assert from 'node:assert/strict';
import {practicalReply,followupQuery,organizeResults} from '../apps/portal/chat-context.mjs';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
const now=Date.parse('2026-11-09T09:00:00Z'),messages=content=>[{role:'user',content}];
test('natural arithmetic, discounts, averages and time units stay local',async()=>{
 const a=createAssistant({now:()=>now,fetcher:()=>{throw Error('must stay local');}});
 for(const[input,output]of [['幫我算15乘以3是多少','45'],['120打八折','96'],['平均 10、20、30 是多少','20'],['一小時幾分鐘','60'],['2天換成小時','48']])assert.ok((await a.reply(messages(input))).content.includes(output));
 assert.match(practicalReply('算1除以0',now),/不能除以/);
});
test('date counting uses online Taiwan calendar dates and rejects nonexistent dates',()=>{
 assert.match(practicalReply('距離12月25日還有幾天',now),/46 天/);
 assert.match(practicalReply('距離2月30日還有幾天',now),/不存在/);
 assert.match(practicalReply('距離12月25日還有幾天',null),/無法確認線上日期/);
});
test('follow-up carries only the preceding public search subject and never emotional context',()=>{
 assert.equal(followupQuery('他的地址呢','查查看鼎泰豐'),'鼎泰豐 地址');
 assert.equal(followupQuery('她是不是不愛我','鼎泰豐'),null);
 assert.equal(followupQuery('心理學',null),null);
});
test('organizing and comparing use fetched snippets without another network request',async()=>{
 let calls=0;const rows=[{title:'甲介紹',summary:'甲有明確的公開說明。甲的第二個特點。',url:'https://example.org/a'},{title:'乙介紹',summary:'乙有另一項公開特色。',url:'https://example.org/b'}];
 const a=createAssistant({fetcher:async()=>{calls++;return Response.json({mode:'web-summary',content:'已查到結果',results:rows,references:[{...rows[0],checkedAt:new Date(now).toISOString()}]});}});
 await a.reply(messages('心理學'));const loadedCalls=calls;const result=await a.reply(messages('比較前兩個'));assert.match(result.content,/甲有明確/);assert.match(result.content,/乙有另一項/);assert.equal(calls,loadedCalls);
 const short=await a.reply(messages('整理重點'));assert.match(short.content,/甲有明確/);assert.doesNotMatch(short.content,/甲的第二個特點/);assert.equal(calls,loadedCalls);
 assert.equal(organizeResults('比較電腦記憶體',rows),null);
 assert.equal(organizeResults('第二則簡短一點',rows),null);
});
test('pronoun refinement uses previous question; a new topic resets it',async()=>{
 const queries=[],a=createAssistant({fetcher:async(_,options)=>{queries.push(JSON.parse(options.body).query);return Response.json({mode:'web-summary',content:'實際查詢回覆',results:[],references:[{title:'資料',url:'https://example.org',checkedAt:new Date(now).toISOString()}]});}});
 await a.reply(messages('鼎泰豐'));await a.reply(messages('他的地址呢'));assert.equal(queries[1],'鼎泰豐 地址');
 a.reset();await a.reply(messages('心理學'));assert.equal(queries[2],'心理學');
});
