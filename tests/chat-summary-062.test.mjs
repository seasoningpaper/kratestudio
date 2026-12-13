import {mathRequest,createMathClient} from '../apps/portal/chat-math.mjs';
import {renderSearchText} from '../apps/portal/chat-render.mjs';
import {watchChatKeyboard} from '../apps/portal/chat-keyboard.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{JSDOM}from'jsdom';
import{createPublicSearchService,parsePublicSearch,publicSourceUrl}from'../apps/portal/chat-public-search-server.mjs';import{createAssistant}from'../apps/portal/chat-assistant.mjs';import{rememberChatSources,readChatSources,clearChatSources}from'../apps/portal/chat-sources.mjs';
const stamp='2026-11-09T07:00:00.000Z',clock=()=>Date.parse(stamp),history=content=>[{role:'user',content}];
const html='<div class="result results_links web-result"><h2><a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.edu%2Fpsychology">心理學概論</a></h2><a class="result__snippet" href="#">心理學透過科學研究探索人的認知、情緒與行為。這是一段可核對的測試簡介。</a></div><div class="result"><a href="javascript:alert(1)" class="result__a">不安全</a><a class="result__snippet">不應顯示的不安全來源與測試內容。</a></div>';
const request=(query='心理學',headers={})=>new Request('https://site.test/api/chat/public-search',{method:'POST',headers:{Origin:'https://site.test','Content-Type':'application/json',...headers},body:JSON.stringify({query})});
test('public search parses actual result markup and excludes unsafe destinations and challenges',()=>{
 const rows=parsePublicSearch(html);assert.equal(rows.length,1);assert.equal(rows[0].url,'https://example.edu/psychology');assert.match(rows[0].summary,/科學研究/);assert.equal(publicSourceUrl('https://user:pass@site.test/'),null);assert.equal(publicSourceUrl('https://127.0.0.1/'),null);assert.throws(()=>parsePublicSearch('<form id="challenge-form"></form>'));assert.throws(()=>parsePublicSearch('<html>No results</html>'));
});
test('server fetches an ordinary HTML search page without credentials and returns text plus separate source metadata',async()=>{
 let calls=0;const service=createPublicSearchService({clock,fetcher:async(url,options)=>{calls++;if(new URL(url).hostname==='www.bing.com'||new URL(url).hostname==='tw.search.yahoo.com')return new Response('<rss><channel></channel></rss>');assert.equal(new URL(url).origin,'https://html.duckduckgo.com');assert.equal(new URL(url).searchParams.get('q'),'心理學');assert(!options.headers.Authorization);return new Response(html);}});
 const r=await service(request()),data=await r.json();assert.equal(r.status,200);assert.equal(data.mode,'web-summary');assert.match(data.content,/心理學概論/);assert.match(data.content,/認知、情緒與行為/);assert(!data.content.includes('https://'));assert.equal(data.references[0].checkedAt,stamp);assert.equal((await service(request())).status,200);assert.equal(calls,3);
});
test('server rejects wrong origin, malformed queries and unavailable provider results without inventing summaries',async()=>{
 const service=createPublicSearchService({fetcher:async()=>new Response('<form id="challenge-form"></form>')});assert.equal((await service(request('心理學',{Origin:'https://other.test'}))).status,403);assert.equal((await service(request('x'.repeat(1201)))).status,400);assert.equal((await service(request('我的密碼是：private'))).status,400);const r=await service(request());assert.equal(r.status,502);assert.equal((await r.json()).error,'SEARCH_UNAVAILABLE');
});
test('assistant places fetched snippets in its reply, with no source list or Google link appended',async()=>{
 const service=createPublicSearchService({clock,fetcher:async()=>new Response(html)});let payload;
 const a=createAssistant({fetcher:async(url,options)=>{assert.equal(url,'/api/chat/public-search');payload=JSON.parse(options.body);return service(request(payload.query));}});
 const r=await a.reply([{role:'user',content:'私人歷史資料不要傳'},...history('心理學')]);assert.equal(payload.query,'心理學');assert.equal(r.mode,'web-summary');assert.match(r.content,/科學研究/);assert.equal(r.actions,undefined);assert.equal(r.references[0].url,'https://example.edu/psychology');
});
test('weather API failure uses the existing direct CWA transport and network clock',async()=>{
 const direct=[];const raw={cwaopendata:{dataset:{Station:[{StationId:'X',StationName:'桃園',ObsTime:{DateTime:stamp},GeoInfo:{CountyName:'桃園市',TownName:'桃園區',Coordinates:[{CoordinateName:'WGS84',StationLatitude:'25',StationLongitude:'121'}]},WeatherElement:{AirTemperature:'23.5',RelativeHumidity:'65',Weather:'晴'}}]}}};
 const a=createAssistant({now:clock,fetcher:async(url)=>{if(url==='/api/weather')throw Error('backend unavailable');direct.push(url);return new Response(JSON.stringify(raw));}});const r=await a.reply(history('桃園市天氣'));assert.match(r.content,/桃園市.*23.5°C/);assert.equal(direct.length,5);assert(direct.every(u=>u.startsWith('https://cwaopendata.s3.ap-northeast-1.amazonaws.com/')));
});
test('public sources appear only in privacy storage, deduplicate and clear on reset',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const row={title:'心理學概論',url:'https://example.edu/psychology',checkedAt:stamp};rememberChatSources([row,row,{...row,url:'javascript:alert(1)'}],storage);assert.equal(readChatSources(storage).length,1);assert(![...values.values()].join('').includes('私人訊息'));clearChatSources(storage);assert.equal(values.size,0);
});
test('chat renders snippet text safely, stores references for privacy, and does not add source links',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),dom=new JSDOM(pages['/chat/'],{url:'https://site.test/chat/',runScripts:'outside-only'}),w=dom.window;
 w.renderSearchText=renderSearchText;w.watchChatKeyboard=watchChatKeyboard;w.createAssistant=()=>({reset(){},reply:async()=>({content:'心理學研究認知與行為 <img src=x onerror=alert(1)>',references:[{title:'心理學概論',url:'https://example.edu/psychology',checkedAt:stamp}]})});w.createNewsClock=()=>({now:clock,sync:async()=>{}});w.matchMedia=()=>({matches:true});w.clearChatSources=()=>clearChatSources(w.sessionStorage);w.rememberChatSources=rows=>rememberChatSources(rows,w.sessionStorage);Object.assign(w,{mathRequest,createMathClient});w.eval((await readFile('apps/portal/chat.js','utf8')).replace(/^import[^\n]+\n/gm,''));w.document.querySelector('#chat-message').value='心理學';w.document.querySelector('form').dispatchEvent(new w.Event('submit',{cancelable:true}));await new Promise(r=>setTimeout(r,20));const bubble=w.document.querySelector('.chat-row:last-child .chat-bubble');assert.match(bubble.textContent,/認知與行為/);assert.equal(bubble.querySelectorAll('a,img,iframe').length,0);assert.equal(readChatSources(w.sessionStorage).length,1);w.document.querySelector('[data-chat-clear]').click();assert.equal(readChatSources(w.sessionStorage).length,0);dom.window.close();
});
test('summary requests use Cloudflare-compatible fetch options and never follow redirects',async()=>{
 const service=createPublicSearchService({fetcher:async(url,options)=>{if(options.redirect==='error'||options.cache==='default')throw new TypeError('Unsupported Worker fetch option');return new Response(html);}});assert.equal((await service(request())).status,200);
 const redirect=createPublicSearchService({fetcher:async()=>new Response(null,{status:302,headers:{Location:'https://other.test/'}})});assert.equal((await redirect(request())).status,502);
});
test('weather server works when the runtime rejects explicit browser cache defaults',async()=>{
 const {weatherResponse}=await import('../apps/portal/weather-server.mjs');const original=globalThis.fetch;
 const raw={cwaopendata:{dataset:{Station:[{StationId:'X',StationName:'桃園',ObsTime:{DateTime:stamp},GeoInfo:{CountyName:'桃園市',TownName:'桃園區',Coordinates:[{CoordinateName:'WGS84',StationLatitude:'25',StationLongitude:'121'}]},WeatherElement:{AirTemperature:'23.5',RelativeHumidity:'65',Weather:'晴'}}]}}};
 globalThis.fetch=async(url,options)=>{if(options.cache==='default')throw new TypeError('Unsupported cache mode: default');return new Response(JSON.stringify(raw));};
 try{const r=await weatherResponse(new Request('https://site.test/api/weather'));assert.equal(r.status,200);assert.equal((await r.json()).stations[0].temp,23.5);}finally{globalThis.fetch=original;}
});
