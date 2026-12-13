import test from 'node:test';import assert from 'node:assert/strict';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
import {calculate} from '../apps/portal/chat-local.mjs';
import {createLiveService} from '../apps/portal/chat-live-server.mjs';
import {createPublicSearchService} from '../apps/portal/chat-public-search-server.mjs';
const at=Date.parse('2026-11-09T09:00:00Z'),h=content=>[{role:'user',content}];
test('screenshot factorial and date differences never reach search',async()=>{
 const a=createAssistant({now:()=>at,fetcher:()=>{throw Error('unexpected network');}});
 for(const [q,re]of [['3!',/= 6/],['3! * 3!',/= 36/],['0!',/= 1/],['5的階乘',/= 120/],['11月7日和今天相距幾天',/相差 2 天/],['11月7日和今天差幾天',/相差 2 天/],['2024年2月28日和2024年3月1日相差幾天',/相差 2 天/]])assert.match((await a.reply(h(q))).content,re,q);
 assert.throws(()=>calculate('171!'));assert.throws(()=>calculate('3!!'));assert.throws(()=>calculate('(-1)!'));assert.equal(calculate('-3!'),-6);
});
test('everyday calculations use actual numbers and invalid quantities are rejected',async()=>{
 const a=createAssistant({now:()=>at,fetcher:()=>{throw Error('unexpected');}});
 for(const[q,re]of [['1200元4人平分',/每人 300 元/],['1200元0人平分',/大於 0/],['100元加10%服務費',/合計 110 元/],['200的15%',/= 30/],['200增加10%',/220/],['200減少10%',/180/],['平均值 10,20,30',/20/],['10公里跑30分鐘的速度',/20 公里/]])assert.match((await a.reply(h(q))).content,re,q);
});
test('ordinary emotional chat never exposes private timeline, repeats vary, factual queries still work',async()=>{
 const a=createAssistant({now:()=>at,fetcher:()=>{throw Error('unexpected');}});
 await a.reply(h('你是不是不愛我了'));
 const one=await a.reply(h('啊啊啊啊 妳怎麼不回我訊息')),two=await a.reply(h('啊啊啊啊 妳怎麼不回我訊息'));
 assert.notEqual(one.content,two.content);assert.doesNotMatch(one.content+two.content,/10\/|19:56|8 秒/);
 assert.match((await a.reply(h('她一直已讀不回'))).content,/原因目前還不知道/);
 assert.match((await a.reply(h('我好累'))).content,/身體累/);
 assert.match((await a.reply(h('先聽我說'))).content,/我先聽/);
 assert.match((await a.reply(h('我是奶龍'))).content,/奶龍/);
 assert.doesNotMatch((await a.reply(h('6啊'))).content,/搜尋/);
 assert.match((await a.reply(h('3!'))).content,/6/);
 a.reset();assert.equal((await a.reply(h('妳怎麼不回我'))).content,one.content);
});
test('encyclopedia fallback is real lead text, with separate source metadata; not substituted for live prices',async()=>{
 const urls=[];const s=createPublicSearchService({clock:()=>at,fetcher:async u=>{urls.push(String(u));return String(u).includes('wikipedia.org')?Response.json({query:{pages:[{title:'心理學',extract:'心理學是研究心智與行為的科學，研究範圍包括認知、情緒與人際互動。',index:1}]}}):new Response('',{status:503});}});
 const req=q=>new Request('https://site.test/api/chat/public-search',{method:'POST',headers:{Origin:'https://site.test','Content-Type':'application/json'},body:JSON.stringify({query:q})});
 const data=await(await s(req('心理學'))).json();assert.match(data.content,/百科.*簡介/);assert.match(data.content,/心智與行為/);assert.equal(data.references[0].url,'https://zh.wikipedia.org/wiki/'+encodeURIComponent('心理學'));assert.doesNotMatch(data.content,/https:/);
 urls.length=0;assert.equal((await s(req('現在記憶體價格'))).status,502);assert.ok(urls.every(u=>!u.includes('wikipedia')));
});
test('earthquakes filter time and region; stale data cannot be presented as current',async()=>{
 let generated=at;const urls=[];const s=createLiveService({clock:()=>at,fetcher:async u=>{urls.push(String(u));return Response.json({metadata:{generated},features:[{properties:{mag:4.1,time:at-3600000,place:'Taiwan'},geometry:{coordinates:[121,24,10]}},{properties:{mag:5,time:at-1000,place:'elsewhere'},geometry:{coordinates:[80,20,10]}}]});}});
 const data=await(await s(new Request('https://site.test/api/chat/live?kind=earthquake&region=taiwan'))).json();assert.match(data.content,/4.1/);assert.doesNotMatch(data.content,/elsewhere/);assert.match(data.content,/7 天/);assert.equal(urls[0],'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson');
 generated=at-3600000;const stale=createLiveService({clock:()=>at,fetcher:async()=>Response.json({metadata:{generated},features:[]})});assert.equal((await stale(new Request('https://site.test/?kind=earthquake'))).status,502);
});
test('forecast validates date and coordinates, clearly distinguishes forecast from observation',async()=>{
 let requested;const s=createLiveService({clock:()=>at,fetcher:async u=>{requested=new URL(u);return Response.json({daily:{time:['2026-11-09','2026-11-10','2026-11-11'],temperature_2m_min:[20,21,22],temperature_2m_max:[25,26,27],weather_code:[0,3,61],precipitation_probability_max:[0,10,80]}});}});
 const data=await(await s(new Request('https://site.test/?kind=forecast&city='+encodeURIComponent('桃園市')))).json();assert.match(data.content,/模式預報/);assert.match(data.content,/20～25/);assert.match(data.content,/並非測站/);assert.equal(requested.hostname,'api.open-meteo.com');assert.equal(requested.searchParams.get('latitude'),'24.99');assert.equal((await s(new Request('https://site.test/?kind=forecast&city=http://localhost'))).status,400);
 const stale=createLiveService({clock:()=>at,fetcher:async()=>Response.json({daily:{time:['2025-01-01']}})});assert.equal((await stale(new Request('https://site.test/?kind=forecast&city='+encodeURIComponent('桃園市')))).status,502);
});
import {modelEndpoint,selfHostedSummary} from '../apps/portal/chat-selfhost.mjs';
test('optional self-hosted model stays inactive without a host and sends only supplied public evidence',async()=>{
 assert.equal(modelEndpoint('http://localhost:8081'),null);assert.equal(modelEndpoint('https://user:pass@model.test'),null);assert.equal(modelEndpoint('https://model.test'),'https://model.test/v1/chat/completions');
 let body,calls=0;const fetcher=async(u,o)=>{calls++;body=JSON.parse(o.body);assert.equal(o.headers.Authorization,undefined);return Response.json({choices:[{message:{content:'這是依照已取得的網頁簡介整理的回答。'}}]});};
 assert.equal(await selfHostedSummary('心理學',[],{fetcher}),null);assert.equal(calls,0);
 assert.match(await selfHostedSummary('心理學',[{title:'心理學',summary:'研究心智與行為的科學。'}],{env:{LOCAL_MODEL_URL:'https://model.test',LOCAL_MODEL_NAME:'qwen'},fetcher}),/網頁簡介/);
 assert.equal(body.messages.length,2);assert.equal(JSON.parse(body.messages[1].content).question,'心理學');assert.doesNotMatch(JSON.stringify(body),/10\/16|私密聊天/);
 const output=await selfHostedSummary('心理學',[],{env:{LOCAL_MODEL_URL:'https://model.test',LOCAL_MODEL_NAME:'qwen'},fetcher:async()=>Response.json({choices:[{message:{content:'<script>alert(1)</script>'}}]})});assert.equal(output,null);
});
test('browser encyclopedia fallback uses only the public query after server failure and retains follow-up evidence',async()=>{
 const urls=[];const a=createAssistant({now:()=>at,fetcher:async u=>{urls.push(String(u));if(String(u).startsWith('https://zh.wikipedia.org/'))return Response.json({query:{pages:[{title:'心理學',extract:'心理學研究心智與行為，包含認知、情緒與人際互動等領域。',index:1}]}});throw Error('server unavailable');}});
 const r=await a.reply([{role:'user',content:'我的私人感情紀錄'},...h('心理學')]);assert.match(r.content,/心智與行為/);assert.doesNotMatch(r.content,/我查到這個主題的網路簡介/);assert.equal(r.references.length,1);assert.ok(urls.every(u=>!u.includes('私人')));assert.equal(new URL(urls.at(-1)).searchParams.get('origin'),'*');assert.match((await a.reply(h('第一個'))).content,/心理學/);
});
test('browser forecast fallback reaches a fixed public source when site data transport fails',async()=>{
 const urls=[];const a=createAssistant({now:()=>at,fetcher:async u=>{urls.push(String(u));if(String(u).startsWith('https://api.open-meteo.com/'))return Response.json({daily:{time:['2026-11-09','2026-11-10','2026-11-11'],temperature_2m_min:[20,21,22],temperature_2m_max:[25,26,27],weather_code:[0,3,61],precipitation_probability_max:[0,10,80]}});throw Error('offline');}});
 const r=await a.reply(h('桃園明天天氣'));assert.match(r.content,/模式預報/);assert.match(r.content,/21～26/);assert.ok(urls.some(u=>u.startsWith('https://api.open-meteo.com/')));assert.equal(r.references.length,1);
});
import {knowledgeQuery,relevantPages} from '../apps/portal/chat-knowledge.mjs';
test('explanation requests strip instructions and prefer the actual term over unrelated search hits',()=>{
 assert.equal(knowledgeQuery('解釋斯德哥爾摩症候群'),'斯德哥爾摩症候群');assert.equal(knowledgeQuery('請幫我介紹一下 性單戀？'),'性單戀');
 assert.deepEqual(relevantPages([{title:'雙性戀'},{title:'性單戀'},{title:'異性戀本位'}],'性單戀'),[{title:'性單戀'}]);
});
test('screenshot explanations use normalized public queries and exact encyclopedia results',async()=>{
 let query;const a=createAssistant({now:()=>at,fetcher:async u=>{if(String(u).startsWith('https://zh.wikipedia.org/')){query=new URL(u).searchParams.get('gsrsearch');return Response.json({query:{pages:[{title:'症候群',extract:'這是其他條目的簡介，不應該當成這次要解釋的概念。'},{title:'斯德哥爾摩症候群',extract:'斯德哥爾摩症候群又稱人質情結，是一種被提出過的心理學理論。'}]}});}throw Error('offline');}});
 const r=await a.reply(h('解釋斯德哥爾摩症候群'));assert.equal(query,'斯德哥爾摩症候群');assert.match(r.content,/人質情結/);assert.doesNotMatch(r.content,/其他條目/);assert.equal(r.references.length,1);
 assert.deepEqual(relevantPages([{title:'反社會型人格障礙'},{title:'迴避型人格障礙'}],'迴避型人格'),[{title:'迴避型人格障礙'}]);assert.match((await a.reply(h('exit()'))).content,/Python/);
});
import {knowledgeBrief} from '../apps/portal/chat-knowledge.mjs';
test('definition summaries keep semicolons inside parentheses and explain the concept',()=>{
 const text='迴避型人格障礙症（Avoidant personality disorder；簡稱AvPD）屬於C型人格障礙症的一種，特徵包括社交抑制。這是第二句說明。其他延伸內容。';
 assert.match(knowledgeBrief(text),/特徵包括社交抑制/);assert.doesNotMatch(knowledgeBrief(text),/其他延伸/);assert.ok(knowledgeBrief('甲'.repeat(1000)).length<=360);
});
