import test from 'node:test';import assert from 'node:assert/strict';
import {needsFresh,freshMatch,selectFresh,loadFresh,freshReply,freshFeedUrl,convertedRows} from '../apps/portal/chat-fresh.mjs';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
import {relevantPages,knowledgeQuery} from '../apps/portal/chat-knowledge.mjs';
const now=Date.parse('2026-11-10T00:00:00Z'),h=content=>[{role:'user',content}];
test('implicit current events cannot be mistaken for encyclopedia questions',()=>{
 for(const q of ['沈伯洋民調','黃仁勳出軌','最近記憶體漲價','今天的科技消息'])assert.equal(needsFresh(q),true,q);
 for(const q of ['解釋民調','什麼是匯率','心理學','想睡覺'])assert.equal(needsFresh(q),false,q);
});
test('subject and event must both match; old, future, duplicate and unsafe rows are excluded',()=>{
 const row=(title,days=1,url='https://news.test/'+encodeURIComponent(title))=>({title,url,publishedAt:new Date(now-days*86400000).toISOString(),summary:''});
 const items=[row('沈伯洋最新民調結果'),row('沈伯洋生平'),row('蔣萬安人物介紹'),row('沈伯洋民調過期',20),row('沈伯洋民調未來',-2),row('沈伯洋最新民調結果'),row('沈伯洋民調惡意',1,'http://localhost/x')];
 assert.deepEqual(selectFresh(items,'沈伯洋民調',now).map(r=>r.title),['沈伯洋最新民調結果']);
 assert.equal(freshMatch(row('黃仁勳婚外情相關報導'),'黃仁勳出軌'),true);assert.equal(freshMatch(row('太魯閣列車出軌事故'),'黃仁勳出軌'),false);
});
test('current reporting is fetched from fixed public feeds and keeps original publication time',async()=>{
 const urls=[],feed=freshFeedUrl('沈伯洋民調');const result=await loadFresh('沈伯洋民調',{now,fetcher:async u=>{urls.push(String(u));if(String(u).includes('rss2json'))return Response.json({status:'ok',feed:{url:feed},items:[{title:'沈伯洋民調最新發布',link:'https://news.test/poll',pubDate:'2026-11-09 12:00:00',description:'<a>只是一個標題並非內文</a>'}]});throw Error('pts down');}});
 assert.equal(result.rows.length,1);assert.equal(result.rows[0].publishedAt,'2026-11-09T12:00:00Z');assert.equal(result.rows[0].summary,'');assert.equal(result.partial,true);
 const r=freshReply(result,'沈伯洋民調');assert.match(r.content,/發布：2026\.11\.09 20:00/);assert.match(r.content,/最近 7 天/);assert.doesNotMatch(r.content,/百科|只是一個標題/);assert.equal(r.references[0].url,'https://news.test/poll');assert.ok(urls.every(u=>u.startsWith('https://news.pts.org.tw/')||u.startsWith('https://api.rss2json.com/')));
 assert.throws(()=>convertedRows({status:'ok',feed:{url:'https://wrong.test'},items:[]},feed));
});
test('empty and unavailable live sources never fall back to unrelated encyclopedia data',async()=>{
 const urls=[];const a=createAssistant({now:()=>now,fetcher:async u=>{urls.push(String(u));throw Error('offline');}});
 const r=await a.reply(h('黃仁勳出軌'));assert.match(r.content,/最新報導.*不能確認/);assert.ok(urls.every(u=>!u.includes('wikipedia')));assert.doesNotMatch(r.content,/太魯閣|鄰居冤家|麻醉風暴/);
 const empty=freshReply({rows:[],checkedAt:new Date(now).toISOString(),partial:true},'沈伯洋民調');assert.match(empty.content,/沒有找到同時符合/);assert.match(empty.content,/部分新聞來源/);
});
test('fresh result rows remain available for follow-up without a second search',async()=>{
 let calls=0;const a=createAssistant({now:()=>now,fetcher:async()=>{calls++;return Response.json({mode:'fresh-news',content:'最新報導內容',results:[{title:'沈伯洋民調結果',summary:'調查的實際簡介資料。',url:'https://news.test/a'}],references:[]});}});
 assert.equal((await a.reply(h('沈伯洋民調'))).mode,'fresh-news');assert.match((await a.reply(h('第一個'))).content,/調查的實際/);assert.equal(calls,1);
});
test('sleep is conversational; unrelated music and encyclopedia results are rejected',async()=>{
 const a=createAssistant({fetcher:()=>{throw Error('should not search');}});assert.match((await a.reply(h('想睡覺'))).content,/晚安/);
 assert.deepEqual(relevantPages([{title:'TripleS',extract:'韓國女子音樂團體。'}],'yuika sukidakara'),[]);
 assert.deepEqual(relevantPages([{title:'披荊斬棘的哥哥',extract:'其中一位成員想睡覺'}],'Yuika'),[]);
 assert.equal(knowledgeQuery('yuika sukidakara'),'ユイカ 好きだから');
});
test('converter URL normalization preserves query identity despite parameter reordering',()=>{
 const feed=freshFeedUrl('沈伯洋民調'),normalized=new URL(feed);normalized.searchParams.sort();
 const data={status:'ok',feed:{url:normalized.href},items:[{title:'沈伯洋民調',link:'https://news.test/a',pubDate:'2026-11-09 12:00:00'}]};assert.equal(convertedRows(data,feed).length,1);
 const wrong=new URL(feed);wrong.searchParams.set('q','不同人物');assert.throws(()=>convertedRows({...data,feed:{url:wrong.href}},feed));
});
test('partial server failure retries the public transport instead of accepting an empty result',async()=>{
 const feed=freshFeedUrl('沈伯洋民調'),urls=[];const a=createAssistant({now:()=>now,fetcher:async u=>{urls.push(String(u));if(u==='/api/chat/public-search')return Response.json(freshReply({rows:[],partial:true,checkedAt:new Date(now).toISOString()},'沈伯洋民調'));if(u==='/api/news')return Response.json({items:[]});if(String(u).includes('rss2json'))return Response.json({status:'ok',feed:{url:feed},items:[{title:'沈伯洋最新民調結果',link:'https://news.test/poll',pubDate:'2026-11-09 12:00:00'}]});throw Error('unexpected');}});
 const r=await a.reply(h('沈伯洋民調'));assert.match(r.content,/沈伯洋最新民調結果/);assert.match(r.content,/發布/);assert.ok(urls.some(u=>u.startsWith('https://api.rss2json.com/')));
});
