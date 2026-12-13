import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{JSDOM}from'jsdom';
import{createAssistant}from'../apps/portal/chat-assistant.mjs';import{classifyIntent,resolveReference}from'../apps/portal/chat-intents.mjs';import{extractSummary}from'../apps/portal/chat-summary.mjs';import{createPublicSearchService}from'../apps/portal/chat-public-search-server.mjs';import{searxEndpoint,parseSearxResults}from'../apps/portal/chat-searxng.mjs';import{publicSourceUrl}from'../apps/portal/chat-public-search-server.mjs';
const stamp='2026-11-09T07:00:00.000Z',clock=()=>Date.parse(stamp),history=content=>[{role:'user',content}];
const articles=[{title:'科學展覽本週開放參觀',summary:'科學展覽本週開放參觀，內容包含自然科學與校園研究成果。',url:'https://news.pts.org.tw/article/12341',publishedAt:stamp},{title:'黃仁勳談運算產業未來發展',summary:'黃仁勳談運算產業未來發展。報導提到企業投資與技術人才需求，也提醒讀者留意後續公布的正式資訊。',url:'https://news.pts.org.tw/article/12342',publishedAt:stamp},{title:'高雄港新碼頭啟用與交通調整',summary:'高雄港新碼頭啟用，周邊交通路線同步調整。報導整理港區營運規劃與地方交通措施。',url:'https://news.pts.org.tw/article/12343',publishedAt:stamp}];
const req=query=>new Request('https://site.test/api/chat/public-search',{method:'POST',headers:{Origin:'https://site.test','Content-Type':'application/json'},body:JSON.stringify({query})});
test('intent classification separates small talk, local tools and fresh-data requests',()=>{
 for(const text of ['算 12 * 3','計時 5 分鐘','現在幾點'])assert.equal(classifyIntent(text).type,'local');assert.equal(classifyIntent('晚安呀').type,'conversation');assert.equal(classifyIntent('台北會不會下雨').type,'weather');assert.equal(classifyIntent('最近有哪些新聞').type,'news');assert.equal(classifyIntent('黃仁勳那個').type,'reference');
});
test('the exact screenshot follow-ups select cached news rather than generic web search',async()=>{
 const calls=[];const a=createAssistant({now:clock,fetcher:async url=>{calls.push(url);if(url==='/api/news')return Response.json({items:articles,checkedAt:stamp});const id=url.split('/').at(-1),item=articles.find(n=>n.url.endsWith('/'+id));assert(item,'unexpected generic search call: '+url);return Response.json({...item,checkedAt:clock()});}});
 await a.reply(history('最新新聞'));
 const huang=await a.reply(history('告訴我黃仁勳那個'));assert.match(huang.content,/黃仁勳談運算/);assert.match(huang.content,/企業投資/);assert.equal(huang.action.href,'/live-news/12342/');
 const port=await a.reply(history('高雄港那個'));assert.match(port.content,/高雄港新碼頭/);assert.match(port.content,/交通/);assert.equal(port.action.href,'/live-news/12343/');assert(!calls.includes('/api/chat/public-search'));
 const before=calls.length;await a.reply(history('再詳細一點'));assert.equal(calls.length,before);
});
test('ambiguous article references ask a question and an ordinal selects the displayed candidate',async()=>{
 const items=[articles[2],{...articles[0],title:'高雄港環境整治新計畫',summary:'高雄港環境整治新計畫公布，相關單位說明後續規劃與時程。'}];
 const a=createAssistant({fetcher:async url=>url==='/api/news'?Response.json({items}):Promise.reject(Error())});await a.reply(history('新聞'));assert.match((await a.reply(history('高雄港那個'))).content,/有幾則都符合/);assert.match((await a.reply(history('第二個'))).content,/環境整治新計畫/);
 assert.equal(resolveReference('第四則',articles,{context:true}).kind,'out-of-range');
});
test('news pagination does not rotate back to already shown articles',async()=>{
 const items=Array.from({length:7},(_,i)=>({...articles[0],title:'測試新聞'+i,url:'https://news.pts.org.tw/article/'+(12340+i),publishedAt:new Date(clock()-i*1000).toISOString()}));const a=createAssistant({fetcher:async()=>Response.json({items})});
 const first=await a.reply(history('新聞')),second=await a.reply(history('還有其他的嗎')),third=await a.reply(history('再來幾則'));assert(first.content.includes('測試新聞0'));assert(second.content.includes('測試新聞3'));assert(third.content.includes('測試新聞6'));assert.match((await a.reply(history('其他新聞'))).content,/沒有其他新文章/);
});
test('summaries prefer relevant evidence, remove duplicate sentences and keep reference mapping',()=>{
 const rows=[{title:'宣傳',summary:'這篇文章歡迎你訂閱並且查看我們所有服務。心理學以研究心智與行為為核心。',url:'https://example.test/'},{title:'課程',summary:'心理學以研究心智與行為為核心。發展心理學則關注個體在不同生命階段的變化。',url:'https://example.edu/course'}];const points=extractSummary(rows,'心理學',{limit:3});assert(points.length>=1);assert(!points.some(p=>p.text.includes('歡迎你訂閱')));assert.equal(new Set(points.map(p=>p.text)).size,points.length);assert(points.every(p=>p.sourceIndex>=0&&p.sourceIndex<rows.length));
});
test('configured SearXNG is requested first through server-owned POST and credentials remain server-side',async()=>{
 let requested;const service=createPublicSearchService({clock,fetcher:async(url,options)=>{requested={url,options};return Response.json({results:[{title:'心理學課程',content:'心理學研究心智、情緒與行為，課程說明研究方法與實際應用。',url:'https://example.edu/psychology'}]});}});
 const r=await service(req('心理學'),{SEARXNG_URL:'https://search.example.test/',SEARXNG_ACCESS_TOKEN:'fixture-token'}),data=await r.json();assert.equal(r.status,200);assert.equal(data.provider,'searxng');assert.equal(requested.url,'https://search.example.test/search');assert.equal(requested.options.method,'POST');assert.equal(new URLSearchParams(requested.options.body).get('format'),'json');assert.equal(requested.options.headers['X-Krate-Search-Key'],'fixture-token');assert(!JSON.stringify(data).includes('fixture-token'));assert.equal(data.results[0].title,'心理學課程');
 for(const value of ['http://search.example.test','https://user:pass@search.example.test','https://127.0.0.1','https://search.example.test/?q=x'])assert.equal(searxEndpoint(value),null);
 assert.throws(()=>parseSearxResults({results:[]},publicSourceUrl));
});
test('SearXNG outage falls back independently without leaking its access token',async()=>{
 const calls=[];const html='<div class="result"><a class="result__a" href="https://example.edu/psychology">心理學</a><a class="result__snippet">心理學研究人類的認知、情緒與行為，並使用科學方法檢驗假設。</a></div>';
 const service=createPublicSearchService({clock,fetcher:async(url,options)=>{calls.push(url);if(url.startsWith('https://search.example.test'))throw Error('unavailable');assert(!options.headers['X-Krate-Search-Key']);return new Response(html);}});const r=await service(req('心理學'),{SEARXNG_URL:'https://search.example.test',SEARXNG_ACCESS_TOKEN:'fixture-token'});assert.equal(r.status,200);assert.equal((await r.json()).provider,'public-page');assert.equal(calls.length,3);
});
test('web-result follow-ups use the returned result set instead of re-searching deictic wording',async()=>{
 let calls=0;const rows=articles.map(n=>({title:n.title,summary:n.summary,url:n.url}));const a=createAssistant({fetcher:async()=>{calls++;return Response.json({mode:'web-summary',content:'測試的資料重點',results:rows,references:[{title:rows[0].title,url:rows[0].url,checkedAt:stamp}]});}});await a.reply(history('心理學'));const loadedCalls=calls;const r=await a.reply(history('第二個'));assert.match(r.content,/黃仁勳/);assert.equal(calls,loadedCalls);a.reset();await a.reply(history('心理學'));assert.equal(calls,loadedCalls*2);
});
test('privacy copy is data-only and sources are rendered as paragraphs without bullets',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),d=new JSDOM(pages['/privacy/']);const section=d.window.document.querySelector('#chat-search-data');assert(!/AI|人工智慧|生成式|金鑰/.test(section.textContent));assert.equal(section.querySelectorAll('ul,ol,li').length,0);d.window.close();assert(!String(await readFile('apps/portal/chat-privacy.js')).includes("createElement('li')"));
});
test('bare ordinal and explicit stop commands follow the current conversation state',async()=>{
 const a=createAssistant({fetcher:async url=>url==='/api/news'?Response.json({items:articles}):Promise.reject(Error())});await a.reply(history('新聞'));assert.match((await a.reply(history('2'))).content,/黃仁勳/);assert.match((await a.reply(history('停止搜尋'))).content,/有需要再叫我/);assert.equal(classifyIntent('台北天氣和新聞').type,'clarify');
});
test('topic introductions exclude enrollment notices and prefer explanatory sentences over catalog text',()=>{
 const rows=[{title:'學系公告',summary:'[公告] 國立大學心理學系碩士班甄試口試名單與徵才資訊。',url:'https://example.edu/notice'},{title:'普通心理學',summary:'第 1 週介紹心理學的定義及內涵。探討人的心智狀態與行為的科學研究方法。',url:'https://example.edu/course'},{title:'心理學概論',summary:'心理學是研究心智與行為的科學。心理學研究涉及認知、情緒、人格與人際關係。',url:'https://example.org/psychology'}];const points=extractSummary(rows,'心理學',{perSource:true});assert(points[0].text.includes('心理學是研究'));assert(!points.some(p=>/甄試|口試名單|第 1 週介紹/.test(p.text)));assert(points.some(p=>p.text.includes('探討人的心智')));
});
