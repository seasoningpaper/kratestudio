import {officialTravelRows} from './chat-search-official.mjs';
import {needsFresh,loadFresh,freshReply} from './chat-fresh.mjs';
import {knowledgeQuery,relevantPages,knowledgeBrief} from './chat-knowledge.mjs';
import {selfHostedSummary} from './chat-selfhost.mjs';
import {searxEndpoint,parseSearxResults} from './chat-searxng.mjs';
import {extractSummary} from './chat-summary.mjs';
import {newsText,newsDecode,newsUpdateStamp} from './news-core.mjs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=(value,status=200)=>Response.json(value,{status,headers});
const attr=(html,name)=>html.match(new RegExp('\\b'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')','i'))?.slice(1).find(x=>x!==undefined)||'';
export function publicSourceUrl(raw){
 try{let u=new URL(newsDecode(raw),'https://duckduckgo.com');if(u.hostname==='duckduckgo.com'&&u.pathname==='/l/')u=new URL(u.searchParams.get('uddg'));if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||/^(?:localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.)/i.test(u.hostname)||u.hostname.endsWith('.local'))return null;return u.href;}catch{return null;}
}
function anchor(block,cls){
 for(const m of block.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi))if(attr(m[1],'class').split(/\s+/).includes(cls))return {text:newsText(m[2]),href:attr(m[1],'href')};
 if(cls==='result__snippet'){const m=block.match(/<(?:div|span)\b[^>]*class=["'][^"']*\bresult__snippet\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|span)>/i);if(m)return {text:newsText(m[1])};}return null;
}
function brief(text){const clean=newsText(text).replace(/\[\d+(?:,\s*\d+)*\]/g,'').trim();const limited=clean.slice(0,700);return limited.length<clean.length?limited.replace(/[，、；：\s]+$/,'')+'…':limited;}
export function parsePublicSearch(html){
 if(typeof html!=='string'||html.length>600000||/challenge-form|anomaly\.js|Unfortunately, bots/i.test(html))throw Error('SEARCH_UNAVAILABLE');
 const blocks=[...html.matchAll(/<div\b[^>]*class=["'][^"']*\bresult\b[^"']*["'][^>]*>/gi)],rows=[],seen=new Set();
 for(let i=0;i<blocks.length;i++){
  const block=html.slice(blocks[i].index,blocks[i+1]?.index??html.length),title=anchor(block,'result__a'),snippet=anchor(block,'result__snippet'),url=publicSourceUrl(title?.href);
  if(!url||!title?.text||!snippet?.text||seen.has(url))continue;
  const summary=brief(snippet.text);if(summary.length<6)continue;seen.add(url);rows.push({title:title.text.slice(0,180),summary,url});
  if(rows.length===8)break;
 }
 if(!rows.length)throw Error('NO_RESULTS');return rows;
}
export function parseYahooSearch(html){
 if(typeof html!=='string'||html.length>600000||/captcha|challenge-form|verify you are human/i.test(html))throw Error('SEARCH_UNAVAILABLE');
 const starts=[...html.matchAll(/<div\b[^>]*class=["'][^"']*\balgo\b[^"']*["'][^>]*>/gi)],rows=[],seen=new Set();
 for(let i=0;i<starts.length;i++){
  const block=html.slice(starts[i].index,starts[i+1]?.index??html.length);
  const titleLink=[...block.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].find(m=>/<h3\b/i.test(m[2]));
  const title=newsText(titleLink?.[2].match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1]||''),url=publicSourceUrl(attr(titleLink?.[1]||'','href'));
  const summary=brief(block.match(/<div\b[^>]*class=["'][^"']*\bcompText\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]||'');
  if(title&&url&&summary.length>=6&&!seen.has(url)){seen.add(url);rows.push({title,summary,url});}if(rows.length>=8)break;
 }
 if(!rows.length)throw Error('NO_RESULTS');return rows;
}
export function searchQueryVariants(query){
 const compact=knowledgeQuery(query).replace(/(?:旅遊(?:景點)?推薦|旅遊景點|觀光推薦|旅遊)/g,' 景點 ').replace(/(?:教我|請教|教學一下|我想學|我想要|可以幫我|能不能|有哪些|有什麼|哪裡好玩|怎麼玩|介紹一下)/g,' ').replace(/如何使用|怎麼使用|如何|怎麼|製作/g,' ').replace(/\s+/g,' ').trim();
 return /旅遊|景點|觀光/.test(query)?[compact+' site:gov.tw',compact]:[...new Set([query,compact].filter(Boolean))].slice(0,2);
}
export function relevantSearchRows(rows,query){
 const cleaned=query.toLowerCase().replace(/(?:請問|請|幫我|查詢|搜尋|介紹|解釋|什麼是|是什麼|第幾代|幾代|推薦|旅遊景點|旅遊|觀光|景點|有哪些|有什麼|哪裡好玩|一日遊|行程|差別|區別|比較|教學|如何|怎麼|使用|製作|程式設計|為什麼|為何|請問|我想知道|可以|一下|怎樣)/g,' ');
 const words=cleaned.replace(/你知道|妳知道|我想知道|想知道|的|歌曲嗎|嗎|呢|[？?]/g,' ').match(/[a-z][a-z0-9+#.-]*|[\u3400-\u9fff]{2,}/g)||[];
 return rows.filter(r=>words.every(w=>{const value=(r.title+' '+r.summary).toLowerCase().replaceAll('臺','台'),word=w.replaceAll('臺','台');if(value.includes(word))return true;if(word.length<6||/[a-z]/.test(word))return false;const grams=Array.from({length:word.length-1},(_,i)=>word.slice(i,i+2));return grams.filter(g=>value.includes(g)).length/grams.length>=0.65;}));
}
export function parseSearchRss(xml){
 if(typeof xml!=='string'||xml.length>600000||!/<rss[\s>]/i.test(xml))throw Error('SEARCH_UNAVAILABLE');
 const rows=[],seen=new Set();
 for(const m of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)){
 const field=name=>newsText(((m[1].match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+name+'>','i'))||[])[1]||'').replace(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/,'$1'));
 const title=field('title'),summary=field('description'),url=publicSourceUrl(field('link'));
 if(title&&summary.length>=6&&url&&!seen.has(url)){rows.push({title,summary,url});seen.add(url);}if(rows.length===8)break;
 }if(!rows.length)throw Error('NO_RESULTS');return rows;
}
async function boundedText(response,limit){const reader=response.body?.getReader();if(!reader)throw Error();const decoder=new TextDecoder();let text='',bytes=0;try{while(true){const{done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>limit)throw Error('TOO_LARGE');text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}finally{await reader.cancel().catch(()=>{});}}
export const normalizeSearchQuery=knowledgeQuery;
export function createPublicSearchService({fetcher=fetch,clock=()=>Date.now(),timeoutMs=10000,cache=null}={}){
 const memo=new Map(),windows=new Map();let active=0;
 return async function search(request,env={}){
  if(request.method!=='POST')return new Response(null,{status:405,headers:{...headers,Allow:'POST'}});
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'ORIGIN'},403);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'FORMAT'},415);
  let body;try{body=JSON.parse(await boundedText(request,6000));}catch{return json({error:'BODY'},400);}
  const rawQuery=typeof body?.query==='string'?body.query.trim():'';
  const query=normalizeSearchQuery(rawQuery);
  if(!query||rawQuery.length>1200||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(rawQuery)||/AIza[\w-]{12,}|sk-[\w-]{12,}|密碼[是為：:]|信用卡號|身分證字號/.test(query))return json({error:'QUERY'},400);
  const endpoint=searxEndpoint(env.SEARXNG_URL),memoKey=(endpoint||'public')+'|'+query,now=clock();let cached=memo.get(memoKey),cacheKey;
  if(cache)try{
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(memoKey));
   cacheKey='https://krate-search.invalid/063r5/'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
   if(!cached){const saved=await cache.match(cacheKey);if(saved){const value=await saved.json(),at=Date.parse(value.checkedAt);if(value.mode==='web-summary'&&typeof value.content==='string'&&value.references?.length&&Number.isFinite(at)&&now>=at&&now-at<=1800000)cached={at,value};}}
  }catch{}
  if(!needsFresh(query)&&cached&&now-cached.at>=0&&now-cached.at<300000)return json(cached.value);
  const client=request.headers.get('oai-authenticated-user-id')||request.headers.get('CF-Connecting-IP')||'anonymous';
  for(const[id,w]of windows)if(now-w.at>=60000)windows.delete(id);
  const window=windows.get(client)||{at:now,count:0};if(active>=3||window.count>=12||windows.size>1000)return json({error:'BUSY'},429);window.count++;windows.set(client,window);active++;
  async function attempt(url,options={}){
   const ctrl=new AbortController(),abort=()=>ctrl.abort(),timer=setTimeout(abort,timeoutMs);request.signal.addEventListener('abort',abort,{once:true});if(request.signal.aborted)abort();
   try{
    for(let retry=0;retry<2;retry++){
     let response;try{response=await fetcher(url,{...options,signal:ctrl.signal,redirect:'manual'});}catch(error){if(retry||ctrl.signal.aborted){console.warn('PUBLIC_SEARCH_TRANSPORT',String(error?.message||'transport').replace(/https?:\/\/\S+/g,'[upstream]').replaceAll(query,'[query]').slice(0,180));throw Error('NETWORK');}continue;}
     if(!response.ok){await response.body?.cancel().catch(()=>{});if(!retry&&[500,502,503,504].includes(response.status))continue;throw Error('UPSTREAM_'+response.status);}
     return await boundedText(response,600000);
    }
   }finally{clearTimeout(timer);request.signal.removeEventListener('abort',abort);}
  }
  try{
   if(needsFresh(query))return json(freshReply(await loadFresh(query,{fetcher,now:clock(),signal:request.signal}),query));
   let rows,provider='public-page';
   try{rows=await officialTravelRows(query,attempt);if(rows)provider='official-tourism';}catch(error){if(request.signal.aborted)throw error;}
   if(!rows&&endpoint)try{
    const body=new URLSearchParams({q:query,format:'json',language:'zh-TW',safesearch:'1',pageno:'1'});
    const text=await attempt(endpoint,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded',...(env.SEARXNG_ACCESS_TOKEN?{'X-Krate-Search-Key':env.SEARXNG_ACCESS_TOKEN}:{})},body:body.toString()});rows=parseSearxResults(JSON.parse(text),publicSourceUrl);provider='searxng';
   }catch(error){if(request.signal.aborted)throw error;}
   if(!rows){
    const variants=searchQueryVariants(query);
    for(const term of variants){
     const ddg=new URL('https://html.duckduckgo.com/html/');ddg.searchParams.set('q',term);ddg.searchParams.set('kl','tw-tzh');
     const bing=new URL('https://www.bing.com/search');bing.searchParams.set('q',term);bing.searchParams.set('format','rss');bing.searchParams.set('setlang','zh-hant');
     const yahoo=new URL('https://tw.search.yahoo.com/search');yahoo.searchParams.set('p',term);
     try{
      const found=await Promise.any([[ddg,'public-page',parsePublicSearch],[bing,'bing-rss',parseSearchRss],[yahoo,'yahoo-page',parseYahooSearch]].map(async([url,source,parse])=>{
       const candidates=relevantSearchRows(parse(await attempt(url.href,{headers:{Accept:source==='bing-rss'?'application/rss+xml':'text/html'}})),query);
       if(!extractSummary(candidates,query,{limit:3,perSource:true}).length)throw Error('NO_SUMMARY');
       return {rows:candidates,provider:source};
      }));rows=found.rows;provider=found.provider;break;
     }catch(error){if(request.signal.aborted)throw error;console.warn('PUBLIC_SEARCH_PROVIDERS_EXHAUSTED');}
    }
    if(!rows){
     if(/最近|最新|即時|現在|今天|天氣|地震|價格|股價|匯率|多少錢|很貴|新聞/.test(query))throw Error('NO_RESULTS');
     const wiki=new URL('https://zh.wikipedia.org/w/api.php');for(const[k,v]of Object.entries({action:'query',generator:'search',gsrsearch:query,gsrlimit:'3',prop:'extracts',exintro:'1',explaintext:'1',exchars:'600',exlimit:'3',format:'json',formatversion:'2',variant:'zh-tw'}))wiki.searchParams.set(k,v);
     const raw=JSON.parse(await attempt(wiki.href,{headers:{Accept:'application/json'}}));
     rows=relevantPages(raw.query?.pages,query).sort((a,b)=>(a.index||0)-(b.index||0)).filter(p=>typeof p.title==='string'&&typeof p.extract==='string'&&p.extract.length>18).map(p=>({title:p.title,summary:brief(p.extract),url:'https://zh.wikipedia.org/wiki/'+encodeURIComponent(p.title)}));
     if(!rows.length)throw Error('NO_RESULTS');provider='wikipedia';
    }
   }
   const checkedAt=new Date(clock()).toISOString(),points=provider==='wikipedia'?rows.map((r,sourceIndex)=>({sourceIndex,text:knowledgeBrief(r.summary)})).filter(p=>p.text):extractSummary(rows,query,{limit:3,maxLength:170,perSource:true});if(!points.length)throw Error('NO_SUMMARY');
   const selected=points.map(p=>({...rows[p.sourceIndex],excerpt:p.text}));
   const value={mode:'web-summary',provider,content:(provider==='wikipedia'?'公開搜尋暫時不可用，以下整理百科條目開頭的簡介：\n\n':'')+selected.map(r=>r.excerpt).join('\n\n')+'\n\n'+selected.map(r=>r.title).join('\n'),results:selected.map(({title,summary,url})=>({title,summary,url})),references:selected.map(r=>({title:r.title,url:r.url,checkedAt})),checkedAt};
   const generated=await selfHostedSummary(query,selected,{env,fetcher,signal:request.signal});if(generated)value.content=generated;
   if(memo.size>=30)memo.delete(memo.keys().next().value);memo.set(memoKey,{at:clock(),value});if(cacheKey)try{await cache.put(cacheKey,Response.json(value,{headers:{'Cache-Control':'public,max-age=1800'}}));}catch{}return json(value);
  }catch(error){console.warn('PUBLIC_SEARCH_UNAVAILABLE',/^(?:UPSTREAM_\d{3}|NETWORK|SEARCH_UNAVAILABLE|NO_RESULTS|NO_SUMMARY)$/.test(error?.message)?error.message:'READ_ERROR');if(!needsFresh(query)&&!request.signal.aborted&&cached&&now-cached.at>=0&&now-cached.at<=1800000)return json({...cached.value,stale:true,content:'目前暫時無法更新；以下是 '+newsUpdateStamp(cached.value.checkedAt)+' 取得的網頁簡介：\n\n'+cached.value.content.replace(/^我把查到的資料整理成這些重點：\s*/, '')});return json({error:'SEARCH_UNAVAILABLE',message:'目前無法讀取網頁資料。'},502);}
  finally{active--;}

 };
}
const publicSearch=createPublicSearchService({cache:typeof caches!=='undefined'?caches.default:null});
export function publicSearchResponse(request,env){return publicSearch(request,env);}
