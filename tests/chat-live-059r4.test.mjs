import test from 'node:test';import assert from 'node:assert/strict';import {createAssistant} from '../apps/portal/chat-assistant.mjs';
const now=Date.parse('2026-11-09T04:00:00Z'),stamp=new Date(now).toISOString(),history=content=>[{role:'user',content}];
test('weather asks for a place, accepts a bare county, and uses recent source observations',async()=>{
 let calls=0;const assistant=createAssistant({now:()=>now,fetcher:async(url)=>{calls++;assert.equal(url,'/api/weather');return Response.json({retrievedAt:stamp,stations:[{county:'桃園市',name:'桃園',time:stamp,temp:23,humidity:70,weather:'多雲'}]});}});
 assert.match((await assistant.reply(history('天氣如何'))).content,/哪個縣市/);assert.equal(calls,0);
 const reply=await assistant.reply(history('桃園市'));assert.match(reply.content,/桃園市.*23°C/);assert.match(reply.content,/中央氣象署/);assert.equal(calls,1);
 assistant.reset();assert.match((await assistant.reply(history('天氣'))).content,/哪個縣市/);
});
test('weather does not present old observations as current',async()=>{
 const assistant=createAssistant({now:()=>now,fetcher:async()=>Response.json({retrievedAt:stamp,stations:[{county:'臺北市',name:'臺北',time:new Date(now-86400000).toISOString(),temp:35}]})});
 assert.match((await assistant.reply(history('台北市天氣'))).content,/沒有可用的新觀測/);
});
test('news lists real timestamps, filters unsafe links, and remembers a selected article',async()=>{
 const assistant=createAssistant({fetcher:async()=>Response.json({items:[{title:'校園新消息',summary:'確實提供的摘要',url:'https://news.pts.org.tw/article/12345',publishedAt:stamp},{title:'不安全',url:'https://evil.test/123',publishedAt:stamp}]})});
 const reply=await assistant.reply(history('最新新聞'));assert.match(reply.content,/校園新消息/);assert(!reply.content.includes('不安全'));assert.equal(reply.actions.length,1);
 const article=await assistant.reply(history('第一則'));assert.match(article.content,/確實提供的摘要/);assert.equal(article.action.href,'/live-news/12345/');
});
test('source failures are explained rather than invented',async()=>{
 const assistant=createAssistant({now:()=>now,fetcher:async()=>{throw Error('offline');}});
 assert.match((await assistant.reply(history('桃園市天氣'))).content,/連不上/);assert.match((await assistant.reply(history('新聞'))).content,/連不上/);
});
