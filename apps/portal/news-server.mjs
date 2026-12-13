import{parsePublicNews}from'./news-public.mjs';
import{NEWS_SOURCES,NEWS_INTERVAL,parseNewsFeed,rankNews,newsUrl,newsDecode,newsText,newsDate,newsArticleId}from'./news-core.mjs';
export async function readNewsBody(response,maxBytes=1500000,truncate=false){if(!response.ok)throw new Error('Upstream '+response.status);const reader=response.body?.getReader();if(!reader)throw new Error('Empty body');let length=0;const chunks=[];try{while(true){const{done,value}=await reader.read();if(done)break;length+=value.length;if(length>maxBytes){if(!truncate)throw new Error('Body too large');const remaining=maxBytes-(length-value.length);chunks.push(value.slice(0,remaining));length=maxBytes;break;}chunks.push(value)}}finally{await reader.cancel().catch(()=>{});}const result=new Uint8Array(length);let offset=0;for(const c of chunks){result.set(c,offset);offset+=c.length}return new TextDecoder().decode(result);}
async function fetchNewsText(url,fetcher,max=1500000){const c=new AbortController(),timer=setTimeout(()=>c.abort(),8000);try{return await readNewsBody(await fetcher(url,{signal:c.signal,redirect:'manual',cache:'no-store',headers:{'Cache-Control':'no-cache',Pragma:'no-cache',Accept:'application/atom+xml, application/rss+xml, application/xml, text/html;q=0.8'}}),max,max===420000)}finally{clearTimeout(timer)}}
export function newsImageFromHtml(html){for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){if(!/(?:property|name)=["']og:image["']/i.test(tag))continue;const value=tag.match(/content=["']([^"']+)["']/i)?.[1];const u=newsUrl(newsDecode(value||''),['news-data.pts.org.tw']);if(u)return u;}return '';}
function metadata(html){const m=new Map();for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){const k=tag.match(/(?:property|name)=["']([^"']+)["']/i)?.[1],v=tag.match(/content=["']([^"']*)["']/i)?.[1];if(k&&v)m.set(k.toLowerCase(),newsDecode(v));}return m;}
export function newsVideoFromHtml(html=''){
 // Only the official lead-media container represents this article's video.
 // Body embeds may be older footage cited by a timeline or related stories.
 const clean=html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const divs=/<div\b[^>]*>|<\/div\s*>/gi;let start=-1,depth=0,media='';
 for(const match of clean.matchAll(divs)){
  const tag=match[0],closing=/^<\//.test(tag);
  if(start<0){const classes=tag.match(/\bclass\s*=\s*["']([^"']*)["']/i)?.[1]?.split(/\s+/)||[];if(!closing&&classes.includes('kv_container')){start=match.index+tag.length;depth=1;}continue;}
  depth+=closing?-1:1;
  if(depth===0){media=clean.slice(start,match.index);break;}
 }
 for(const tag of media.match(/<iframe\b[^>]*>/gi)||[]){
  const raw=tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];if(!raw)continue;
  try{const u=new URL(newsDecode(raw));if(u.protocol!=='https:'||u.username||u.password||!['www.youtube.com','www.youtube-nocookie.com'].includes(u.hostname))continue;
   const id=u.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})$/)?.[1];if(id)return id;
  }catch{}
 }return '';
}
export function newsCategoryFromHtml(html,url){
 // Schema belongs to this article, not navigation links or related articles.
 for(const [,raw] of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{const data=JSON.parse(raw),nodes=Array.isArray(data)?data:data['@graph']||[data];
   for(const node of nodes){if(![].concat(node['@type']||[]).includes('NewsArticle')||node.url&&node.url!==url)continue;
    const section=[].concat(node.articleSection||[]).find(v=>typeof v==='string'&&v.trim());if(section)return newsText(section).slice(0,40);
   }
  }catch{}
 }
 // Older official pages expose the category in the article breadcrumb.
 const nav=html.match(/<nav\b[^>]*aria-label=["']breadcrumb["'][^>]*>([\s\S]*?)<\/nav>/i)?.[1]||'';
 for(const [,href,text] of nav.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  try{const u=new URL(newsDecode(href),'https://news.pts.org.tw');if(u.origin==='https://news.pts.org.tw'&&/^\/category\/\d+$/.test(u.pathname))return newsText(text).slice(0,40);}catch{}
 }return '';
}
export function newsMetadata(html,url,now=Date.now(),{allowArchive=false}={}){
 if(!newsArticleId(url))return null;const m=metadata(html),title=newsText(m.get('og:title')||'').replace(/\s*[｜|]\s*公視新聞.*$/,'').slice(0,240),t=Date.parse(m.get('article:published_time')||'');
 if(!title||!Number.isFinite(t)||t>now+300000||(!allowArchive&&now-t>7*86400000))return null;
 return{id:'pts:'+url,source:'pts',sourceName:'公視新聞',url,title,publishedAt:new Date(t).toISOString(),summary:newsText(m.get('og:description')||m.get('description')||'').slice(0,700),image:newsUrl(m.get('og:image')||'',['news-data.pts.org.tw']),imageCredit:'公視新聞',videoId:newsVideoFromHtml(html),category:newsCategoryFromHtml(html,url)};
}
export function newsHomeCandidates(html){if(typeof html!=='string'||html.length>1500000)return[];return[...new Set([...html.matchAll(/https:\/\/news\.pts\.org\.tw\/article\/([1-9]\d{0,8})(?=["'\s<])/g)].map(m=>m[1]))].sort((a,b)=>Number(b)-Number(a));}
export function parseDailyNews(html,now=Date.now()){
 const source=NEWS_SOURCES[0],images=new Map();
 for(const [figure] of html.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi)){
  const url=figure.match(/<a\b[^>]*\bhref=["']([^"']+)["']/i)?.[1];
  const image=newsUrl(figure.match(/<img\b[^>]*\ssrc=["']([^"']+)["']/i)?.[1],['news-data.pts.org.tw']);
  if(newsArticleId(url)&&image)images.set(url,image);
 }
 return [...html.matchAll(/<h[12]\b[^>]*>\s*<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([^<]+)<\/a>\s*<\/h[12]>\s*<div\b[^>]*>\s*<time\b[^>]*\bdatetime=["']([^"']+)["']/gi)].flatMap(([,url,label,time])=>{
  const title=newsText(label).slice(0,240),publishedAt=newsDate(time),age=now-Date.parse(publishedAt);
  if(!newsArticleId(url)||!title||!publishedAt||age< -300000||age>7*86400000)return [];
  return [{id:'pts:'+url,source:'pts',sourceName:source.name,url,title,publishedAt,summary:'',image:images.get(url)||'',imageCredit:source.name}];
 });
}
export async function loadNews({fetcher=fetch,now=Date.now(),previous=null,images=true}={}){
 const source=NEWS_SOURCES[0];let seed=[],ids=[],archive=[],good=false;
 const archivePages=images?9:0;
 await Promise.all([(async()=>{archive=(await Promise.all(Array.from({length:archivePages},async(_,index)=>{try{return parseDailyNews(await fetchNewsText(source.home+'dailynews?page='+(index+1),fetcher),now);}catch{return [];}}))).flat();})(),(async()=>{try{seed=parseNewsFeed(await fetchNewsText(source.url,fetcher),source,now);good=seed.length>0;}catch{try{seed=parsePublicNews(JSON.parse(await fetchNewsText('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(source.url),fetcher)),source,now);good=seed.length>0;}catch{}}})(),(async()=>{try{ids=newsHomeCandidates(await fetchNewsText(source.home,fetcher));}catch{}})()]);
 good ||= archive.length>0;
 const old=new Map((previous?.items||[]).filter(n=>n.source==='pts'&&now-Date.parse(n.publishedAt)<7*86400000).map(n=>[n.url,n])),byUrl=new Map(seed.map(n=>[n.url,n])),rows=[];
 for(const item of archive){const prior=old.get(item.url),entry=byUrl.get(item.url);byUrl.set(item.url,{...item,summary:entry?.summary||prior?.summary||'',image:item.image||prior?.image||entry?.image||'',videoId:prior?.videoId||'',category:prior?.category||entry?.category||''});}
 const candidates=[...new Set([...[...byUrl.keys()].map(newsArticleId),...ids].filter(Boolean))].sort((a,b)=>Number(b)-Number(a)).slice(0,45-archivePages);
 // Leave room for the feed fallback and cache operations within the request budget.
 for(let i=0;i<candidates.length;i+=12)await Promise.all(candidates.slice(i,i+12).map(async id=>{const url=source.home+'article/'+id,prior=old.get(url),entry=byUrl.get(url);
  if(prior?.image&&prior.summary){rows.push({...prior,...entry,publishedAt:prior.publishedAt,image:prior.image,summary:entry?.summary||prior.summary});return;}
  if(images)try{const item=newsMetadata(await fetchNewsText(url,fetcher,420000),url,now);if(item){rows.push(item);good=true;return;}}catch{}
  if(entry)rows.push({...entry,image:entry.image||prior?.image||'',summary:entry.summary||prior?.summary||''});else if(prior)rows.push(prior);
 }));
 const items=rankNews([...rows,...byUrl.values(),...old.values()],now);if(!items.length)throw Error('No news available');return{items,updatedAt:good?new Date(now).toISOString():(previous?.updatedAt||new Date(now).toISOString()),checkedAt:new Date(now).toISOString(),stale:!good,interval:NEWS_INTERVAL,sources:[{id:'pts',name:source.name,home:source.home,status:good?'ok':'stale',count:items.length}]};
}
export function createNewsService({fetcher=fetch,clock=()=>Date.now(),cache=null,images=true}={}){
 let memo=null,expires=0,flight=null;const key='https://krate-news.invalid/pts-v061r3';
 return async function(request,ctx){const headers={'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  try{if(!memo&&cache){try{const saved=await cache.match(key);if(saved){memo=await saved.json();expires=Date.parse(memo.checkedAt||memo.updatedAt)+(memo.sources.some(s=>s.status!=='ok')?60000:NEWS_INTERVAL);}}catch{memo=null}}
   const force=new URL(request.url).searchParams.get('refresh')==='1';
   if(!memo||force||clock()>=expires){if(!flight)flight=loadNews({fetcher,now:clock(),previous:memo,images}).then(data=>{const completedAt=new Date(clock()).toISOString();data={...data,checkedAt:completedAt,updatedAt:data.stale?data.updatedAt:completedAt};memo=data;expires=clock()+(data.sources.some(s=>s.status!=='ok')?60000:NEWS_INTERVAL);if(cache){const job=cache.put(key,new Response(JSON.stringify(data),{headers:{'Cache-Control':'public, max-age=86400','Content-Type':'application/json'}})).catch(()=>{});if(ctx?.waitUntil)ctx.waitUntil(job);}return data;}).catch(error=>{if(!memo)throw error;expires=clock()+60000;memo={...memo,checkedAt:new Date(clock()).toISOString(),stale:true};return memo;}).finally(()=>flight=null);ctx?.waitUntil?.(flight.then(()=>{},()=>{}));const data=await flight;return new Response(request.method==='HEAD'?null:JSON.stringify({...data,serverNow:new Date(clock()).toISOString()}),{headers});}
   return new Response(request.method==='HEAD'?null:JSON.stringify({...memo,serverNow:new Date(clock()).toISOString()}),{headers});
  }catch(error){return new Response(JSON.stringify({error:'NEWS_UNAVAILABLE',message:'目前無法取得新聞，請稍後重試。',checkedAt:new Date(clock()).toISOString(),sources:error.sources||[]}),{status:503,headers});}
 };
}
let newsService;
export function newsResponse(request,ctx){if(!newsService)newsService=createNewsService({cache:typeof caches!=='undefined'?caches.default:null});return newsService(request,ctx);}
export function createArticleService({fetcher=fetch,clock=()=>Date.now(),cache=null}={}){
 const memo=new Map(),flights=new Map();return async(request,ctx)=>{
  const headers={'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  const id=new URL(request.url).pathname.match(/^\/api\/news\/article\/([1-9]\d{0,8})$/)?.[1];if(!id)return Response.json({error:'INVALID_ARTICLE'},{status:400,headers});
  const key='https://krate-news.invalid/article-v061r3/'+id;let item=memo.get(id);
  try{if(!item&&cache){try{const saved=await cache.match(key);if(saved)item=await saved.json();}catch{/* A cache failure must not block the official article. */}}
   if(!item||clock()-item.checkedAt>=NEWS_INTERVAL){if(!flights.has(id))flights.set(id,(async()=>{const url='https://news.pts.org.tw/article/'+id,read=async()=>newsMetadata(await fetchNewsText(url,fetcher,420000),url,clock(),{allowArchive:true});let row;try{row=await read();}catch{}if(!row)row=await read();if(!row)throw Error();const data={...row,checkedAt:clock()};memo.set(id,data);while(memo.size>90)memo.delete(memo.keys().next().value);if(cache){const work=cache.put(key,Response.json(data,{headers:{'Cache-Control':'public,max-age='+NEWS_INTERVAL/1000}})).catch(()=>{});ctx?.waitUntil?.(work);}return data;})().finally(()=>flights.delete(id)));item=await flights.get(id);}
   return new Response(request.method==='HEAD'?null:JSON.stringify(item),{headers});
  }catch{if(item)return new Response(request.method==='HEAD'?null:JSON.stringify(item),{headers});return Response.json({error:'ARTICLE_UNAVAILABLE',message:'這則新聞暫時無法讀取。'},{status:503,headers});}
 };
}
let articleService;
export function articleResponse(request,ctx){articleService??=createArticleService({cache:typeof caches!=='undefined'?caches.default:null});return articleService(request,ctx);}

export function timeResponse(request,clock=()=>Date.now()){const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});return new Response(request.method==='HEAD'?null:JSON.stringify({serverNow:new Date(clock()).toISOString()}),{headers:{...headers,'Content-Type':'application/json;charset=utf-8'}});}
