import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicSearchService,normalizeSearchQuery} from '../apps/portal/chat-public-search-server.mjs';
import {newsCategory} from '../apps/portal/news-core.mjs';
const html='<div class="result"><a class="result__a" href="https://example.org/topic">心理學介紹</a><a class="result__snippet">心理學是一門研究人的認知、情緒與行為的科學，包含理論與應用領域。</a></div>';
const request=(query='心理學')=>new Request('https://site.test/api/chat/public-search',{method:'POST',headers:{Origin:'https://site.test','Content-Type':'application/json'},body:JSON.stringify({query})});
const memoryCache=()=>{const rows=new Map();return {rows,async match(key){return rows.get(key)?.clone();},async put(key,response){rows.set(key,response.clone());}};};
test('polite search variants use the same actual subject without changing follow-up content',()=>{
 for(const text of ['查查看黃仁勳','查看看黃仁勳','幫我搜尋黃仁勳','請幫我查詢 黃仁勳？'])assert.equal(normalizeSearchQuery(text),'黃仁勳');
 assert.equal(normalizeSearchQuery('心理學 認知失調'),'心理學 認知失調');assert.equal(newsCategory({category:'生活文教'}),'生活資訊');
});
test('successful public results are shared across server instances and contain no raw query in cache keys',async()=>{
 const cache=memoryCache(),clock=()=>Date.parse('2026-11-09T09:00:00Z');let calls=0;
 const first=createPublicSearchService({cache,clock,fetcher:async()=>{calls++;return new Response(html);}});
 assert.equal((await first(request('查查看心理學'))).status,200);
 const second=createPublicSearchService({cache,clock,fetcher:async()=>{throw Error('must use cached result');}});
 assert.equal((await second(request('查看看心理學'))).status,200);assert.equal(calls,1);
 assert.equal(cache.rows.size,1);assert.ok([...cache.rows.keys()].every(k=>!k.includes('心理')));
});
test('temporary network and upstream errors retry once, but blocked or challenge pages are not retried',async()=>{
 for(const failure of [()=>{throw Error('network');},()=>new Response('',{status:503})]){let calls=0;const service=createPublicSearchService({fetcher:async()=>++calls===1?failure():new Response(html)});assert.equal((await service(request())).status,200);assert.equal(calls,2);}
 for(const response of [()=>new Response('',{status:403}),()=>new Response('<form id="challenge-form"></form>')]){let calls=0;const service=createPublicSearchService({fetcher:async()=>{calls++;return response();}});assert.equal((await service(request())).status,502);assert.equal(calls,3);}
});
test('an outage can use recent successful data with its original time, never expired data or fabricated content',async()=>{
 const cache=memoryCache();let clock=Date.parse('2026-11-09T09:00:00Z');
 const good=createPublicSearchService({cache,clock:()=>clock,fetcher:async()=>new Response(html)});const data=await(await good(request())).json();
 clock+=6*60000;const offline=()=>createPublicSearchService({cache,clock:()=>clock,fetcher:async()=>{throw Error('offline');}});
 const result=await(await offline()(request())).json();assert.equal(result.stale,true);assert.equal(result.checkedAt,data.checkedAt);assert.match(result.content,/2026\.11\.09 17:00/);assert.match(result.content,/認知、情緒與行為/);
 clock+=25*60000;assert.equal((await offline()(request())).status,502);
});
test('unavailable cache does not break a successful live query',async()=>{
 const cache={async match(){throw Error();},async put(){throw Error();}};
 const service=createPublicSearchService({cache,fetcher:async()=>new Response(html)});assert.equal((await service(request())).status,200);
});
