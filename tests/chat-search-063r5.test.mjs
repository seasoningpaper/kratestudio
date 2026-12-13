import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{JSDOM}from'jsdom';
import{createPublicSearchService,searchQueryVariants,relevantSearchRows,parseYahooSearch}from'../apps/portal/chat-public-search-server.mjs';
import{extractSummary}from'../apps/portal/chat-summary.mjs';
const request=query=>new Request('https://site.test/api/chat/public-search',{method:'POST',headers:{Origin:'https://site.test','Content-Type':'application/json'},body:JSON.stringify({query})});
const result=(title,body)=>`<div class="result"><a class="result__a" href="https://travel.example.org/a">${title}</a><div class="result__snippet">${body}</div></div>`;
test('search fallback simplifies intent without losing the destination or accepting unrelated results',async()=>{
 assert.deepEqual(searchQueryVariants('宜蘭旅遊推薦'),['宜蘭 景點 site:gov.tw','宜蘭 景點']);
 const terms=[];const service=createPublicSearchService({fetcher:async url=>{const u=new URL(url),q=u.searchParams.get('q');terms.push(q);if(u.hostname==='html.duckduckgo.com'&&q==='宜蘭 景點')return new Response(result('宜蘭景點','宜蘭有山林步道與海岸景點，出發前可依路線安排停留時間。'));return new Response('unavailable',{status:503});}});
 const r=await service(request('宜蘭旅遊推薦')),data=await r.json();assert.equal(r.status,200);assert.match(data.content,/山林步道/);assert(data.references.length);assert(terms.includes('宜蘭 景點'));assert.equal(relevantSearchRows([{title:'桃園景點',summary:'桃園有步道。'}],'宜蘭旅遊推薦').length,0);
});
test('a failed HTML provider does not discard a useful RSS response',async()=>{
 const service=createPublicSearchService({fetcher:async url=>new URL(url).hostname==='www.bing.com'?new Response('<rss><channel><item><title>宜蘭旅行</title><link>https://travel.example.org/a</link><description>宜蘭的旅行路線涵蓋山區與海岸，可依交通方式安排行程。</description></item></channel></rss>'):new Response('down',{status:403})});
 const r=await service(request('宜蘭旅行')),data=await r.json();assert.equal(r.status,200);assert.equal(data.provider,'bing-rss');assert.match(data.content,/山區與海岸/);
});
test('boilerplate and title fragments do not become factual summaries',()=>{
 const rows=[{title:'RenPy',summary:'Share your videos with friends, family, and the world'},{title:'Python',summary:'Python is a programming language. It supports structured programming.'}];assert.equal(extractSummary(rows,'Python')[0].sourceIndex,1);assert.equal(extractSummary([{title:'歌詞',summary:'【歌詞中文翻譯】 すないぱー。'}],'歌曲介紹').length,0);
});
test('mascot follows the actual tool and keeps its last helpful reply over blank space',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),w=new JSDOM(pages['/tools/'],{url:'https://site.test/tools/',runScripts:'outside-only'}).window;w.matchMedia=()=>({matches:true});w.eval(await readFile('apps/portal/home-mascot.js','utf8'));
 const output=()=>w.document.querySelector('#krate-mascot-text').textContent;
 assert.match(output(),/四區|搜尋|20|順序/);
 const a=[...w.document.querySelectorAll('.tool-row')].find(e=>e.querySelector('h3').textContent==='文字比對');a.dispatchEvent(new w.Event('focusin',{bubbles:true}));await new Promise(r=>setTimeout(r,400));assert.match(output(),/差異|改稿/);const last=output();const event=new w.Event('pointerover',{bubbles:true});event.pointerType='mouse';w.document.querySelector('main').dispatchEvent(event);await new Promise(r=>setTimeout(r,400));assert.equal(output(),last);w.close();
});

test('Yahoo organic result parsing keeps the title, excerpt and original destination',()=>{
 const rows=parseYahooSearch('<div class="dd algo algo-sr"><div class="compTitle"><a href="https://travel.yilan.gov.tw/zh-tw/hotplace/"><span>travel.yilan.gov.tw</span><h3>宜蘭 TOP 10</h3></a></div><div class="compText aAbs"><p>宜蘭有湯泉、步道與歷史聚落，可以依交通安排旅行。</p></div></div>');assert.equal(rows[0].title,'宜蘭 TOP 10');assert.match(rows[0].summary,/湯泉、步道/);assert.equal(rows[0].url,'https://travel.yilan.gov.tw/zh-tw/hotplace/');assert.throws(()=>parseYahooSearch('<form>verify you are human</form>'));
});
