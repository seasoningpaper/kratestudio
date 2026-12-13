import{NEWS_INTERVAL,NEWS_LIMIT,NEWS_MAX_PAGES,rankNews,newsPage,newsPageNumbers,newsUrl,newsText,newsArticleId,newsReadingUrl,newsCategory,newsRelativeTime,newsUpdateStamp,filterNews}from'./news-core.mjs';
import{loadPublicNews}from'./news-public.mjs';
import{createNewsClock}from'./news-clock.mjs';
const networkClock=createNewsClock();
const date=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function arrow(left=false){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const[k,v]of Object.entries({viewBox:'0 0 24 24','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round'}))n.setAttribute(k,v);const p=document.createElementNS(n.namespaceURI,'path');p.setAttribute('d',left?'m15 5-7 7 7 7':'m9 5 7 7-7 7');n.append(p);return n;}
function validItem(n){if(n?.source!=='pts'||!newsArticleId(n.url)||!n.title||!Number.isFinite(Date.parse(n.publishedAt)))return null;return{...n,title:newsText(n.title).slice(0,240),summary:newsText(n.summary||'').slice(0,700),image:newsUrl(n.image,['news-data.pts.org.tw']),sourceName:'公視新聞',videoId:/^[A-Za-z0-9_-]{11}$/.test(n.videoId||'')?n.videoId:''};}
let snapshot=null;
async function getNews({manual=false,signal}={}){let data;try{const r=await fetch('/api/news'+(manual?'?refresh=1':''),{cache:'no-store',signal});if(!r.ok)throw Error();data=await r.json();networkClock.accept(data.serverNow);}catch{if(networkClock.now()===null)await networkClock.sync(signal);data=await loadPublicNews({signal,now:networkClock.now(),previous:snapshot?.items||[],previousUpdatedAt:snapshot?.updatedAt||null});}const items=rankNews((data.items||[]).slice(0,NEWS_LIMIT).map(validItem).filter(Boolean),networkClock.now());if(!items.length)throw Error();return snapshot={...data,items};}
function newsMeta(item,absolute=false){
 const published=date.format(new Date(item.publishedAt));
 const meta=el('div','live-news-meta'),category=el('span','live-news-category',newsCategory(item)),time=el('time','live-news-publisher',absolute||networkClock.now()===null?published:newsRelativeTime(item.publishedAt,networkClock.now()));
 time.dateTime=item.publishedAt;time.title='公視新聞 '+published;
 if(!absolute){time.setAttribute('aria-label',time.textContent+'，'+time.title);time.dataset.newsRelative='';}
 meta.append(category,time);return meta;
}
function updateRelativeTimes(){const now=networkClock.now();if(now===null)return;document.querySelectorAll('time[data-news-relative]').forEach(n=>{n.textContent=newsRelativeTime(n.dateTime,now);n.setAttribute('aria-label',n.textContent+'，'+n.title);});}
setInterval(()=>{if(!document.hidden)updateRelativeTimes();},60000);
document.addEventListener('visibilitychange',()=>{document.body.toggleAttribute('data-news-motion-paused',document.hidden);if(!document.hidden)networkClock.sync(AbortSignal.timeout(10000)).then(updateRelativeTimes).catch(()=>updateRelativeTimes());});
function card(item,query='',first=false){const article=el('article','live-news-item'),link=el('a','live-news-link');article.dataset.newsUrl=item.url;link.href=newsReadingUrl(item.url)+query;
 if(item.image){const art=el('div','live-news-picture'),img=el('img');img.alt='';img.loading=first?'eager':'lazy';img.width=640;img.height=360;img.referrerPolicy='no-referrer';img.addEventListener('error',()=>{art.remove();link.classList.add('no-image');},{once:true});img.src=item.image;art.append(img);link.append(art);}else link.classList.add('no-image');
 const body=el('div','live-news-copy');body.append(newsMeta(item),el('h3','',item.title));body.append(el('p','live-news-excerpt',item.summary||(item.detailChecked?(item.detailUnavailable?'摘要暫時無法讀取。':'公視目前未提供摘要。'):'正在讀取摘要…')));link.append(body);article.append(link);return article;}
const root=document.querySelector('[data-live-news]');
if(root){const home=root.hasAttribute('data-live-home'),list=root.querySelector('[data-live-results]'),pager=root.querySelector('[data-live-pages]'),notice=root.querySelector('[data-live-notice]'),refresh=(root.closest('main')||root).querySelector('[data-live-refresh]'),search=root.querySelector('[data-live-search]'),params=new URLSearchParams(location.search),state={items:[],page:Math.max(1,Number(params.get('page'))||1),sort:'latest',search:search?params.get('q')||'':'',view:home&&params.get('view')==='list'?'list':'grid',busy:false,lastAttempt:0};
 let pollTimer,detailController,titleFrame=0;
 function alignTitles(){
  titleFrame=0;if(home)return;
  const titles=[...list.querySelectorAll('.live-news-item h3')];
  for(const title of titles)title.style.minHeight='';
  if(innerWidth<=600||state.view!=='grid')return;
  const rows=new Map();
  for(const title of titles){const row=Math.round(title.closest('.live-news-item').getBoundingClientRect().top);if(!rows.has(row))rows.set(row,[]);rows.get(row).push(title);}
  for(const row of rows.values()){const height=Math.ceil(Math.max(...row.map(t=>t.getBoundingClientRect().height)));for(const title of row)title.style.minHeight=height+'px';}
 }
 const queueTitles=()=>{if(!titleFrame)titleFrame=requestAnimationFrame(alignTitles);};
 if(!home){window.addEventListener('resize',queueTitles,{passive:true});document.fonts?.ready.then(queueTitles);if('ResizeObserver' in window)new ResizeObserver(queueTitles).observe(list);}

 async function fillVisibleDetails(items){
  detailController?.abort();const ctrl=detailController=new AbortController(),pending=items.filter(n=>(!n.summary||!n.category)&&!n.detailChecked);
  if(!pending.length)return;
  const unresolved=[...pending],timer=setTimeout(()=>ctrl.abort(),20000);
  async function worker(){while(pending.length&&!ctrl.signal.aborted){const item=pending.shift();
   try{const response=await fetch('/api/news/article/'+newsArticleId(item.url),{cache:'no-store',signal:ctrl.signal});if(!response.ok)throw Error();const data=validItem(await response.json());if(!data||data.url!==item.url)throw Error();
    item.summary=data.summary||item.summary;item.category=data.category||item.category;item.detailUnavailable=false;
   }catch{if(ctrl.signal.aborted)return;item.detailUnavailable=true;}item.detailChecked=true;
   if(ctrl!==detailController)return;
   for(const article of list.querySelectorAll('.live-news-item'))if(article.dataset.newsUrl===item.url){article.querySelector('.live-news-category').textContent=newsCategory(item);article.querySelector('.live-news-excerpt').textContent=item.summary||(item.detailUnavailable?'摘要暫時無法讀取。':'公視目前未提供摘要。');}
  }}
  try{await Promise.all([worker(),worker(),worker()]);}finally{clearTimeout(timer);if(ctrl===detailController&&ctrl.signal.aborted){for(const item of unresolved)if(!item.detailChecked){item.detailChecked=true;item.detailUnavailable=true;for(const article of list.querySelectorAll('.live-news-item'))if(article.dataset.newsUrl===item.url&&!item.summary)article.querySelector('.live-news-excerpt').textContent='摘要暫時無法讀取。';}}}
 }
 window.addEventListener('pagehide',()=>detailController?.abort());
 function schedule(){clearTimeout(pollTimer);if(!document.hidden)pollTimer=setTimeout(()=>update(),Math.max(0,NEWS_INTERVAL-(performance.now()-state.lastAttempt)));}
 const query=()=>'?page='+state.page+'&sort=latest&view='+state.view+(state.search?'&q='+encodeURIComponent(state.search):'');
 const visibleRows=()=>filterNews([...state.items].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)),home?'':state.search);
 if(search){search.value=state.search;search.addEventListener('input',()=>{state.search=search.value;state.page=1;render();});}
 function updateStreamTime(data){
  const stamp=newsUpdateStamp(data.updatedAt);
  document.querySelectorAll('[data-news-stream-time]').forEach(n=>{n.textContent=stamp||'尚未更新';if(stamp)n.dateTime=data.updatedAt;else n.removeAttribute('datetime');});
 }

 function render(){const rows=visibleRows(),r=home?{items:rows.slice(0,4),page:1,pages:1}:newsPage(rows,state.page);state.page=r.page;root.dataset.view=state.view;list.replaceChildren(...r.items.map((n,index)=>card(n,home?'':query(),index===0)));if(!rows.length)list.append(el('p','live-news-empty',state.search?'找不到符合的新聞。':'目前沒有可顯示的新聞。'));
  root.querySelectorAll('[data-live-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.liveView===state.view)));root.querySelectorAll('[data-live-sort]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.liveSort===state.sort)));
  if(pager){renderPager(r.pages);history.replaceState(null,'',location.pathname+query());}queueTitles();fillVisibleDetails(r.items);
 }
 const compactPager=pager?window.matchMedia?.('(max-width:600px)'):null;
 compactPager?.addEventListener('change',()=>renderPager(newsPage(visibleRows(),state.page).pages));
 function renderPager(pages){if(!pager)return;const buttons=[];function button(page,icon){const b=el('button','live-news-page',icon?undefined:String(page));b.type='button';b.setAttribute('aria-label',icon==='left'?'上一頁':icon==='right'?'下一頁':'第 '+page+' 頁');if(icon)b.append(arrow(icon==='left'));if(page===state.page&&!icon)b.setAttribute('aria-current','page');b.disabled=page<1||page>pages;b.addEventListener('click',()=>{state.page=page;render();(document.querySelector('.news-masthead')||root.querySelector('[data-live-top]'))?.scrollIntoView({behavior:compactPager?.matches?'instant':'auto',block:'start'});root.querySelector('[data-live-top]')?.focus({preventScroll:true});});return b;}
   buttons.push(button(state.page-1,'left'));for(const p of newsPageNumbers(state.page,pages,compactPager?.matches))buttons.push(p==='…'?el('span','live-news-page live-news-page-gap',p):button(p));buttons.push(button(state.page+1,'right'));pager.replaceChildren(...buttons);pager.hidden=pages<2;
 }
 async function update(manual=false){if(state.busy||document.hidden)return;clearTimeout(pollTimer);state.busy=true;state.lastAttempt=performance.now();root.setAttribute('aria-busy','true');if(refresh)refresh.disabled=true;if(!state.items.length)notice.textContent='正在讀取新聞';const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),60000);
  try{const data=await getNews({manual,signal:ctrl.signal});state.items=data.items;updateStreamTime(data);notice.textContent=data.stale?'新聞更新暫時中斷，目前保留上次內容。':data.transport==='public-rss'?'目前由公視訂閱轉換服務提供資料，可能有來源延遲。':'';render();}catch{notice.textContent=state.items.length?'更新失敗，目前保留上次內容。':'新聞暫時無法讀取，請稍後再試。';}finally{clearTimeout(timer);state.busy=false;if(refresh)refresh.disabled=false;root.setAttribute('aria-busy','false');schedule();}}
 root.querySelectorAll('[data-live-view]').forEach(b=>b.addEventListener('click',()=>{state.view=b.dataset.liveView;render();}));root.querySelectorAll('[data-live-sort]').forEach(b=>b.addEventListener('click',()=>{state.sort=b.dataset.liveSort;state.page=1;render();}));refresh?.addEventListener('click',()=>update(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(pollTimer);else if(performance.now()-state.lastAttempt>=NEWS_INTERVAL)update();else schedule();});update();
}
const reader=document.querySelector('[data-news-reader]');
if(reader){const id=location.pathname.match(/^\/live-news\/([1-9]\d{0,8})\/$/)?.[1],status=reader.querySelector('[data-reader-status]'),content=reader.querySelector('[data-reader-content]'),back=reader.querySelector('[data-reader-back]'),params=new URLSearchParams(location.search);if(back)back.href='/live-news/?page='+Math.min(NEWS_MAX_PAGES,Math.max(1,Math.floor(Number(params.get('page')))||1))+'&sort='+(params.get('sort')==='important'?'important':'latest')+'&view='+(params.get('view')==='list'?'list':'grid');
 (async()=>{const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),20000);try{if(!id)throw Error();let item;try{const r=await fetch('/api/news/article/'+id,{signal:ctrl.signal,cache:'no-store'});if(!r.ok)throw Error();item=validItem(await r.json());}catch{item=(await getNews({signal:ctrl.signal})).items.find(n=>newsArticleId(n.url)===id);}if(!item||newsArticleId(item.url)!==id)throw Error();document.title=item.title+' | Krate Studio';content.append(newsMeta(item,true),el('h1','news-reader-title',item.title));
  if(item.videoId){const video=el('iframe','news-reader-video');video.src='https://www.youtube-nocookie.com/embed/'+item.videoId;video.title='公視新聞報導影片：'+item.title;video.setAttribute('loading','lazy');video.referrerPolicy='strict-origin-when-cross-origin';video.allow='encrypted-media; picture-in-picture; fullscreen';video.allowFullscreen=true;content.append(video);}else if(item.image){const image=el('img','news-reader-image');image.src=item.image;image.alt='';image.referrerPolicy='no-referrer';image.addEventListener('error',()=>image.remove(),{once:true});content.append(image);}content.append(el('h2','news-reader-summary-label','新聞摘要'),el('p','news-reader-summary',item.summary||'這則新聞暫無摘要。'));content.append(el('p','news-reader-attribution','來源：公視新聞'));const original=el('a','news-reader-original','公視原文');original.href=item.url;original.rel='noopener noreferrer';original.append(arrow());content.append(original);status.textContent='';content.hidden=false;
 }catch{status.textContent='這則新聞暫時無法讀取。';if(id){const original=el('a','news-reader-original','前往公視原文');original.href='https://news.pts.org.tw/article/'+id;original.rel='noopener noreferrer';original.append(arrow());content.append(original);content.hidden=false;}}finally{clearTimeout(timer);reader.setAttribute('aria-busy','false');}})();
}
