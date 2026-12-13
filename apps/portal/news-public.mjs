import{NEWS_SOURCES,NEWS_INTERVAL,rankNews,newsUrl,newsText}from'./news-core.mjs';
// Browser CORS fallback: fixed public feeds only, no account, API key or user input.
export function parsePublicNews(data,source,now=Date.now()){
 const canonical=value=>{try{const u=new URL(value);u.searchParams.sort();return u.href;}catch{return '';}};
 if(data?.status!=='ok'||canonical(data.feed?.url)!==canonical(source.url)||!Array.isArray(data.items))throw Error('Invalid converted feed');
 return data.items.slice(0,30).flatMap(n=>{if(source.id==='cts'&&!/華視新聞網\s*$/.test(n.title||''))return [];
 const url=newsUrl(n.link,source.hosts),title=newsText(n.title||'').replace(/\s*[-－]\s*華視新聞網\s*$/,'').slice(0,240);
 // rss2json normalizes the original feed timestamp to UTC.
 const raw=String(n.pubDate||''),stamp=/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(raw)?raw.replace(' ','T')+'Z':raw,t=Date.parse(stamp);
 if(!title||!url||!Number.isFinite(t)||t>now+300000||now-t>7*86400000)return [];
 return [{id:source.id+':'+url,source:source.id,sourceName:source.name,via:source.via||'',url,title,publishedAt:new Date(t).toISOString(),summary:newsText(n.description||n.content||'').slice(0,700),image:newsUrl(n.thumbnail,['news-data.pts.org.tw']),imageCredit:'',category:newsText((Array.isArray(n.categories)?n.categories:[]).find(v=>typeof v==='string')||'').slice(0,40)}];});
}
export async function loadPublicNews({fetcher=fetch,signal,now=Date.now(),previous=[],previousUpdatedAt=null,sources=NEWS_SOURCES}={}){
 const results=await Promise.all(sources.map(async s=>{const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);const abort=()=>ctrl.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)ctrl.abort();try{const r=await fetcher('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(s.url),{signal:ctrl.signal,referrerPolicy:'no-referrer',cache:'no-store'});if(!r.ok)throw Error();const rows=parsePublicNews(await r.json(),s,now);if(!rows.length)throw Error();return {source:s,rows,status:'ok'};}catch{const rows=previous.filter(n=>n.source===s.id&&now-Date.parse(n.publishedAt)<7*86400000);return {source:s,rows,status:rows.length?'stale':'unavailable'};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}}));
 const retained=previous.filter(n=>sources.some(s=>s.id===n.source)&&now-Date.parse(n.publishedAt)<7*86400000),byUrl=new Map(retained.map(n=>[n.url,n]));
 const items=rankNews([...results.flatMap(r=>r.rows.map(n=>{const prior=byUrl.get(n.url);return prior?{...prior,...n,publishedAt:prior.publishedAt,image:n.image||prior.image,summary:n.summary||prior.summary,category:n.category||prior.category||''}:n;})),...retained],now);if(!items.length)throw Error('No public feeds available');const stale=results.some(r=>r.status!=='ok');return {items,updatedAt:stale?previousUpdatedAt:new Date(now).toISOString(),checkedAt:new Date(now).toISOString(),stale,interval:NEWS_INTERVAL,transport:'public-rss',sources:results.map(r=>({id:r.source.id,name:r.source.name,status:r.status,count:r.rows.length}))};
}
