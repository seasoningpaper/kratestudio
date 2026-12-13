export const NEWS_INTERVAL=5*60*1000;
export const NEWS_SOURCES=[{id:'pts',name:'公視新聞',url:'https://news.pts.org.tw/xml/newsfeed.xml',home:'https://news.pts.org.tw/',hosts:['news.pts.org.tw'],kind:'atom'}];
export const NEWS_PAGE_SIZE=9;
export const NEWS_MAX_PAGES=12;
export const NEWS_LIMIT=NEWS_PAGE_SIZE*NEWS_MAX_PAGES;
export function newsDecode(value=''){return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&#(x[\da-f]+|\d+);/gi,(_,v)=>{const n=v[0].toLowerCase()==='x'?parseInt(v.slice(1),16):Number(v);return n>0&&n<=0x10ffff?String.fromCodePoint(n):''}).replace(/&(amp|lt|gt|quot|apos|nbsp);/g,(_,v)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '})[v]);}
export function newsText(value=''){return newsDecode(newsDecode(value).replace(/<[^>]*>/g,' ')).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim();}
export function newsUrl(value,hosts){try{const u=new URL(newsDecode(value));if(u.protocol!=='https:'||u.username||u.password||!hosts.includes(u.hostname))return '';u.hash='';return u.href}catch{return ''}}
function newsTag(xml,tag){return xml.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+tag+'>','i'))?.[1]||''}
export function newsDate(value){let s=newsText(value);if(/^\d{4}[/-]\d\d[/-]\d\d(?:\s+\d\d:\d\d(?::\d\d)?)?$/.test(s))s=s.replaceAll('/','-').replace(' ','T')+(s.length===10?'T00:00:00+08:00':'+08:00');const t=Date.parse(s);return Number.isFinite(t)?new Date(t).toISOString():'';}
export function parseNewsFeed(xml,source,now=Date.now()){
 if(typeof xml!=='string'||xml.length>1500000||/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error('Invalid news feed');
 const blocks=[...xml.matchAll(source.kind==='atom'?/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi:/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,120);
 if(!blocks.length)throw new Error('Empty news feed');
 return blocks.flatMap(([,block])=>{
  const title=newsText(newsTag(block,'title')).replace(/\s*[-－]\s*華視新聞網\s*$/,'').slice(0,240);
  const rawLink=source.kind==='atom'?(block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i)?.[1]||newsTag(block,'id')):newsTag(block,'link');
  const url=newsUrl(rawLink,source.hosts),publishedAt=newsDate(newsTag(block,source.kind==='atom'?'updated':'pubDate'));
  const time=Date.parse(publishedAt);if(!title||!url||!publishedAt||time>now+5*60000||now-time>7*86400000)return [];
  // Index entries must explicitly identify the CTS publisher, not merely mention CTS.
  if(source.id==='cts'&&!/<source\b[^>]*url=["']https:\/\/news\.cts\.com\.tw\/?["']/i.test(block))return [];
  return [{id:source.id+':'+url,source:source.id,sourceName:source.name,via:source.via||'',title,url,publishedAt,summary:newsText(newsTag(block,'summary')).slice(0,700),image:'',imageCredit:'',category:newsText(block.match(/<category\b[^>]*(?:term|label)=["']([^"']*)["']/i)?.[1]||newsTag(block,'category'))}];
 });
}
export function newsPriority(item,now=Date.now()){
 const age=Math.max(0,(now-Date.parse(item.publishedAt))/3600000);
 const safety=/(?:地震|颱風|海嘯|豪雨|撤離|停班|停課|警報|強風|土石流|召回|食安|疫情|墜機|空襲|失聯|罹難|緊急)/.test(item.title);
 const major=/(?:選舉|投票|立法院|重大|總統|戰爭|停火|交通管制|資安|災害)/.test(item.title);
 return {score:100-age*2+(safety?36:major?16:0),reason:safety?'公共安全':major?'公共議題':''};
}
export function rankNews(items,now=Date.now()){
 const seen=new Set();return items.filter(n=>{const key=n.title.replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase();if(seen.has(n.url)||seen.has(key))return false;seen.add(n.url);seen.add(key);return true}).map(n=>({...n,priority:newsPriority(n,now)})).sort((a,b)=>b.priority.score-a.priority.score||Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).slice(0,NEWS_LIMIT);
}
export function newsPage(items,page=1,size=NEWS_PAGE_SIZE){const pages=Math.max(1,Math.ceil(items.length/size));const current=Math.max(1,Math.min(pages,Number.isFinite(Number(page))?Math.floor(Number(page)):1));return {items:items.slice((current-1)*size,current*size),page:current,pages,total:items.length};}
export function newsPageNumbers(current,pages,compact=false){
 const edge=compact?3:5;
 if(pages<=edge+1)return Array.from({length:pages},(_,i)=>i+1);
 const neighbors=compact?0:1;
 const first=current<=edge?1:current>pages-edge?pages-edge+1:current-neighbors;
 const last=current<=edge?edge:current>pages-edge?pages:current+neighbors;
 const visible=[...new Set([1,...Array.from({length:last-first+1},(_,i)=>first+i),pages])];
 return visible.flatMap((n,i,a)=>i&&n-a[i-1]>1?['…',n]:[n]);
}

export function newsArticleId(url){try{const u=new URL(url);return !u.username&&!u.password&&!u.search&&!u.hash&&u.protocol==='https:'&&u.hostname==='news.pts.org.tw'&&/^\/article\/([1-9]\d{0,8})$/.test(u.pathname)?u.pathname.split('/').pop():'';}catch{return '';}}
export function newsReadingUrl(url){const id=newsArticleId(url);return id?'/live-news/'+id+'/':'';}

// Display the publisher's category; never infer it from headline keywords.
const PTS_CATEGORY_LABELS={'全球':'國際新聞','國際':'國際新聞','政治':'政治新聞','社會':'社會新聞','地方':'地方新聞','產經':'產經新聞','環境':'環境新聞','生活':'生活資訊','生活文教':'生活資訊','社福人權':'社福人權'};
export function newsCategory(item={}){return PTS_CATEGORY_LABELS[newsText(item.category||'')]||'即時新聞';}
export function newsRelativeTime(value,now=Date.now()){
 const stamp=Date.parse(value);if(!Number.isFinite(stamp))return '';
 const minutes=Math.max(0,Math.floor((now-stamp)/60000));
 if(minutes<1)return '剛剛';if(minutes<60)return minutes+'分鐘前';
 const hours=Math.floor(minutes/60);if(hours<24)return hours+'小時前';
 return newsUpdateStamp(value).replaceAll('.','/');
}

export function newsUpdateStamp(value){
 const stamp=Date.parse(value);if(!Number.isFinite(stamp))return '';
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(stamp)).map(n=>[n.type,n.value]));
 return p.year+'.'+p.month+'.'+p.day+' '+p.hour+':'+p.minute;
}

export function filterNews(items,query=''){const words=String(query).normalize('NFKC').toLocaleLowerCase('zh-TW').trim().split(/\s+/).filter(Boolean);return items.filter(n=>{const text=[n.title,n.summary,n.category].join(' ').normalize('NFKC').toLocaleLowerCase('zh-TW');return words.every(w=>text.includes(w));});}
