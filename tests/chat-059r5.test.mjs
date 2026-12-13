import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
import {relationshipReply} from '../apps/portal/chat-memory.mjs';
const at=Date.parse('2026-11-08T10:00:00Z'),stamp=new Date(at).toISOString();
const history=content=>[{role:'user',content}];
const item={title:'桃園校園新消息',summary:'可確認的新聞摘要',source:'pts',url:'https://news.pts.org.tw/article/12345',publishedAt:stamp};
test('chat falls back to the existing public feed transport when server news fails',async()=>{
 const urls=[];
 const a=createAssistant({now:()=>at,fetcher:async url=>{urls.push(url);if(url==='/api/news')throw Error('503');return Response.json({status:'ok',feed:{url:'https://news.pts.org.tw/xml/newsfeed.xml'},items:[{title:item.title,link:item.url,pubDate:stamp,description:item.summary}]});}});
 const r=await a.reply(history('可以幫我看一下最近有什麼新聞嗎？'));
 assert.match(r.content,/桃園校園/);assert.equal(r.actions[0].href,'/live-news/12345/');assert.equal(urls.length,2);assert.match(urls[1],/api.rss2json.com/);
});
test('previous news remains available and explicitly stale on transient failures',async()=>{
 let offline=false;
 const a=createAssistant({now:()=>at,fetcher:async()=>{if(offline)throw Error();return Response.json({items:[item],updatedAt:stamp});}});
 await a.reply(history('新聞'));offline=true;
 const r=await a.reply(history('再看最新新聞'));assert.match(r.content,/先前成功取得/);assert.match(r.content,/未能確認更新/);
 assert.match((await a.reply(history('那第一個呢'))).content,/可確認的新聞摘要/);
 a.reset();assert.match((await a.reply(history('新聞'))).content,/都連不上/);
});
test('polite weather queries and county follow-ups keep the intended context',async()=>{
 const a=createAssistant({now:()=>at,fetcher:async()=>Response.json({retrievedAt:stamp,stations:[{county:'桃園市',name:'桃園',time:stamp,temp:22},{county:'臺北市',name:'臺北',time:stamp,temp:21}]})});
 assert.match((await a.reply(history('幫我看看桃園今天會不會下雨'))).content,/桃園市.*22°C/);
 assert.match((await a.reply(history('那台北呢？'))).content,/臺北市.*21°C/);
});
test('relationship trigger distinguishes evidence, inference, unknowns and actual speaker',()=>{
 const r=relationshipReply('你是不是不愛我了？');
 for(const re of [/9\/7/,/10\/11/,/10\/16/,/我的推論/,/無法/,/並非.*完整逐日對話/,/不是真實小希本人/])assert.match(r,re);
 const t=relationshipReply('時間線',{active:true});assert.match(t,/5\/16/);assert.match(t,/8 秒/);assert(!/10\/20|筆電/.test(t));
 assert.equal(relationshipReply('時間線'),null);
 assert.match(relationshipReply('我是不是做錯了',{active:true}),/不夠好/);
 assert.match(relationshipReply('能復合嗎',{active:true}),/不能.*復合機率/);
});
test('relationship follow-ups are scoped to this conversation and do not swallow live queries',async()=>{
 const a=createAssistant();await a.reply(history('你是不是不愛我了'));assert.match((await a.reply(history('時間線'))).content,/5\/16/);a.reset();assert(!/5\/16/.test((await a.reply(history('時間線'))).content));
 assert.equal(relationshipReply('桃園天氣',{active:true}),null);
});
test('simple calculation follow-up uses the result from this chat',async()=>{
 const a=createAssistant();assert.match((await a.reply([{role:'assistant',content:'12 + 8 = 20'},{role:'user',content:'再乘以 3'}])).content,/20 \* 3 = 60/);
});
test('abort does not trigger an unwanted fallback or a false disconnected answer',async()=>{
 const ctrl=new AbortController();ctrl.abort();let calls=0;
 const a=createAssistant({now:()=>at,fetcher:async(url,{signal})=>{calls++;signal.throwIfAborted();}});
 await assert.rejects(()=>a.reply(history('新聞'),{signal:ctrl.signal}));assert.equal(calls,1);
});
test('slow primary news requests abort in time to use the fallback',async()=>{
 let canceled=false;
 const a=createAssistant({now:()=>at,newsTimeoutMs:10,fetcher:async(url,{signal})=>{
  if(url==='/api/news')return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{canceled=true;reject(signal.reason);},{once:true}));
  return Response.json({status:'ok',feed:{url:'https://news.pts.org.tw/xml/newsfeed.xml'},items:[{title:item.title,link:item.url,pubDate:stamp}]});
 }});
 assert.match((await a.reply(history('新聞'))).content,/桃園校園/);assert(canceled);
});
