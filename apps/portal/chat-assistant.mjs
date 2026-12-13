import {createProgrammingResponder} from './chat-programming.mjs';
import {guideAnswer} from './chat-guides.mjs';
import {needsFresh,loadFresh,freshReply} from './chat-fresh.mjs';
import {knowledgeQuery,relevantPages,knowledgeBrief} from './chat-knowledge.mjs';
import {createLiveService} from './chat-live-server.mjs';
import {createSupportResponder} from './chat-support.mjs';
import {lifeReply} from './chat-life.mjs';
import {followupQuery,organizeResults,practicalReply} from './chat-context.mjs';
import {classifyIntent,resolveReference} from './chat-intents.mjs';
import {extractSummary} from './chat-summary.mjs';
import {loadCwaWeather} from './weather-data.mjs';
import {webSearchLinks} from './chat-search.mjs';
import {relationshipReply} from './chat-memory.mjs';
import {loadPublicNews} from './news-public.mjs';
import {localReply} from './chat-local.mjs';
import {forecastValue} from './weather-core.mjs';
import {newsReadingUrl,newsText,newsUpdateStamp} from './news-core.mjs';
const counties=['臺北市','新北市','桃園市','臺中市','臺南市','高雄市','基隆市','新竹市','新竹縣','苗栗縣','彰化縣','南投縣','雲林縣','嘉義市','嘉義縣','屏東縣','宜蘭縣','花蓮縣','臺東縣','澎湖縣','金門縣','連江縣'];
const answer=(content,extra={})=>({role:'assistant',content,face:'curious',mode:'guide',...extra});
export function createAssistant({fetcher=fetch,now=()=>null,newsTimeoutMs=18000}={}){
 let county=null,pendingWeather=false,news=[],snapshot=null,topic=null,relationship=false,lastSearchQuery=null,lastArticle=null,webRows=[],lastWebSelection=null,pendingChoices=null,lastNewsCheckedAt=null;
 const programming=createProgrammingResponder();
 const seenNews=new Set(),support=createSupportResponder();
 async function read(path,signal,timeout=18000){
  const ctrl=new AbortController(),abort=()=>ctrl.abort(signal?.reason),timer=setTimeout(()=>ctrl.abort(),timeout);
  signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
  try{const r=await fetcher(path,{cache:'no-store',signal:ctrl.signal});if(!r.ok)throw Error('Source unavailable');return await r.json();}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 }
 async function readLive(parameters,signal){
  try{const data=await read('/api/chat/live?'+parameters,signal,7000);if(typeof data.content!=='string'||!data.references?.length)throw Error();return data;}catch(error){if(signal?.aborted)throw error;}
  let reference=now();if(!Number.isFinite(reference))reference=Date.parse((await read('/api/time',signal,5000)).serverNow);
  if(!Number.isFinite(reference))throw Error('CLOCK');
  const service=createLiveService({fetcher,clock:()=>reference}),response=await service(new Request('https://krate.invalid/?'+parameters,{signal}));
  if(!response.ok)throw Error('DATA');return response.json();
 }
 async function getNews(signal){
  try{const data=await read('/api/news',signal,newsTimeoutMs);if(!data.items?.length)throw Error();snapshot=data;return data;}
  catch(error){
   if(signal?.aborted)throw error;
   const reference=now();
   if(Number.isFinite(reference))try{snapshot=await loadPublicNews({fetcher,signal,now:reference,previous:snapshot?.items||[],previousUpdatedAt:snapshot?.updatedAt});return snapshot;}catch(error){if(signal?.aborted)throw error;}
   const retained=(snapshot?.items||[]).filter(n=>Number.isFinite(reference)&&reference-Date.parse(n.publishedAt)<=7*86400000);
   if(retained.length)return {...snapshot,items:retained,stale:true};
   throw error;
  }
 }
 async function encyclopedia(query,signal){
    const url=new URL('https://zh.wikipedia.org/w/api.php');for(const[k,v]of Object.entries({action:'query',generator:'search',gsrsearch:knowledgeQuery(query),gsrlimit:'3',prop:'extracts',exintro:'1',explaintext:'1',exchars:'600',exlimit:'3',format:'json',formatversion:'2',variant:'zh-tw',origin:'*'}))url.searchParams.set(k,v);
    const raw=await read(url.href,signal,6500);let reference=now();if(!Number.isFinite(reference))reference=Date.parse((await read('/api/time',signal,5000)).serverNow);if(!Number.isFinite(reference))throw Error();
    const rows=relevantPages(raw.query?.pages,knowledgeQuery(query)).sort((a,b)=>(a.index||0)-(b.index||0)).filter(p=>typeof p.title==='string'&&typeof p.extract==='string'&&p.extract.length>18).slice(0,3).map(p=>({title:newsText(p.title),summary:newsText(p.extract).slice(0,600),url:'https://zh.wikipedia.org/wiki/'+encodeURIComponent(p.title)}));if(!rows.length)throw Error();
    const points=rows.map((r,sourceIndex)=>({sourceIndex,text:knowledgeBrief(r.summary)})).filter(p=>p.text);if(!points.length)throw Error();
    webRows=rows;lastWebSelection=null;pendingChoices=null;
    return answer(points.map(p=>p.text).join('\n\n')+'\n\n'+points.map(p=>rows[p.sourceIndex].title).join('\n'),{mode:'web-summary',references:rows.map(r=>({title:r.title,url:r.url,checkedAt:new Date(reference).toISOString()}))});
 }
 async function searchWeb(text,signal,followSearch=false){
  signal?.throwIfAborted();
  const result=webSearchLinks(text,{previous:followSearch?lastSearchQuery:''});
  if(result.mode!=='search-links')return result;
  lastSearchQuery=followSearch?(lastSearchQuery+' '+text).slice(-600):text;topic='search';
  if(needsFresh(result.query)){
   let data;try{const response=await fetcher('/api/chat/public-search',{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify({query:result.query})});if(!response.ok)throw Error();data=await response.json();if(data.mode!=='fresh-news'||typeof data.content!=='string'||data.partial&&!data.results?.length)throw Error();}catch(error){if(signal?.aborted)throw error;try{let reference=now();if(!Number.isFinite(reference))reference=Date.parse((await read('/api/time',signal,5000)).serverNow);let localNews=null;try{localNews=(await read('/api/news',signal,6500)).items;}catch(error){if(signal?.aborted)throw error;}data=freshReply(await loadFresh(result.query,{fetcher,now:reference,signal,localNews}),result.query);}catch(error){if(signal?.aborted)throw error;return {...result,content:'目前無法讀取這個主題的最新報導，暫時不能確認。可以開啟搜尋結果繼續查找。'};}}
   webRows=Array.isArray(data.results)?data.results:[];lastWebSelection=null;pendingChoices=null;return answer(data.content,{mode:'fresh-news',references:data.references||[]});
  }
  const canUseKnowledge=!/最近|最新|即時|現在|今天|天氣|地震|價格|股價|匯率|多少錢|很貴|新聞|旅遊|推薦|程式|寫程式|python|javascript|typescript|html|css|c\+\+/.test(result.query.toLowerCase());
  const knowledgeTried=canUseKnowledge&&(/解釋|介紹|說明|什麼是|甚麼是|是什麼|是甚麼/.test(text)||/^[\p{L}\p{N}]{2,20}$/u.test(text));
  if(knowledgeTried)try{return await encyclopedia(result.query,signal);}catch(error){if(signal?.aborted)throw error;}
  try{
   const options={method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal,body:JSON.stringify({query:knowledgeQuery(result.query)})};
   let response=await fetcher('/api/chat/public-search',options);
   // A transient gateway failure is not a permanent absence of source content.
   if([502,503,504].includes(response.status)&&!signal?.aborted){await response.body?.cancel().catch(()=>{});response=await fetcher('/api/chat/public-search',options);}
   if(!response.ok)throw Error();const data=await response.json();
   if(data.mode!=='web-summary'||!data.references?.length)throw Error();
   if(typeof data.content!=='string'||!data.content.trim()){const points=extractSummary(data.results||[],result.query,{limit:3,maxLength:180});if(!points.length)throw Error();data.content=points.map(p=>p.text).join('\n\n')+'\n\n'+[...new Set(points.map(p=>data.results[p.sourceIndex].title))].join('\n');}
   topic='search';webRows=Array.isArray(data.results)?data.results:[];lastWebSelection=null;pendingChoices=null;
   return answer(data.content,{mode:'web-summary',references:data.references});
  }catch(error){if(signal?.aborted)throw error;
   if(!knowledgeTried&&canUseKnowledge)try{return await encyclopedia(result.query,signal);}catch(fallback){if(signal?.aborted)throw fallback;}
   return {...result,content:'目前無法讀取網頁簡介，仍可點下面查看搜尋結果。'};}
 }
 async function newsDetail(item,signal,{short=false}={}){
  let article=item;
  if(!item.detailLoaded){
   const id=item.url?.match(/\/article\/([1-9]\d{0,8})$/)?.[1];
   if(id)try{const loaded=await read('/api/news/article/'+id,signal,6500);if(loaded.title&&newsReadingUrl(loaded.url)===newsReadingUrl(item.url)){Object.assign(item,loaded,{detailLoaded:true});article=item;}}catch(error){if(signal?.aborted)throw error;}
  }
  lastArticle=article;topic='news';pendingChoices=null;
  const raw=newsText(article.summary||''),points=extractSummary([{title:article.title,summary:raw,url:article.url}],article.title,{limit:short?1:3,maxLength:short?150:220});
  const content=newsText(article.title)+'\n\n'+(points.length?points.map(p=>p.text).join('\n\n'):raw||'目前只取得標題，沒有足夠的內文資料可再整理；可以開啟這則報導閱讀。')+'\n\n發稿：'+newsUpdateStamp(article.publishedAt)+'。';
  const at=typeof article.checkedAt==='number'?new Date(article.checkedAt).toISOString():lastNewsCheckedAt;
  return answer(content,{action:{label:'閱讀這則新聞',href:newsReadingUrl(article.url)},...(at?{references:[{title:article.title,url:article.url,checkedAt:at}]}:{})});
 }
 function webDetail(item,{short=false}={}){
  lastWebSelection=item;topic='search';pendingChoices=null;
  const points=extractSummary([item],lastSearchQuery||item.title,{limit:short?1:3,maxLength:short?150:220});
  return answer(newsText(item.title)+'\n\n'+(points.length?points.map(p=>p.text).join('\n\n'):newsText(item.summary)||'目前沒有足夠的簡介資料可再整理。'),{mode:'web-summary'});
 }
 return {reset(){programming.reset();support.reset();county=null;pendingWeather=false;news=[];snapshot=null;topic=null;relationship=false;lastSearchQuery=null;lastArticle=null;webRows=[];lastWebSelection=null;pendingChoices=null;lastNewsCheckedAt=null;seenNews.clear();},async reply(messages,{signal}={}){
  const text=messages.filter(m=>m.role==='user').at(-1)?.content.trim()||'',normalized=text.replaceAll('台','臺');
  const place=counties.find(c=>normalized.includes(c))||counties.find(c=>normalized.includes(c.slice(0,-1)))||null;
  if(/^exit\s*\(\s*\)\s*;?$/i.test(text))return answer('你是想結束聊天，還是問程式中的 exit()？這裡不會執行輸入的程式碼；若要了解用法，請告訴我是 Python、C 或其他語言。');
  if(/^(?:請|幫我)?(?:跳轉到?|打開|開啟|前往|帶我去).*(?:即時新聞|新聞頁面)/.test(text))return answer('可以從這裡開啟即時新聞。',{action:{label:'開啟即時新聞',href:'/live-news/'}});
  if(/^(?:請|幫我)?(?:打開|開啟|前往).*antigravity.*(?:連結|官網)?$/i.test(text))return answer('Google Antigravity 官方網站',{action:{label:'Google Antigravity',href:'https://antigravity.google/',external:true}});
  const pasted=text.match(/^(?:請|幫我)?(?:摘要|整理重點|總結)[：:\s]+([\s\S]{40,})$/);if(pasted){const pts=extractSummary([{summary:pasted[1]}],pasted[1].slice(0,80),{limit:3,maxLength:160});return answer(pts.map(p=>p.text).join('\n\n')||'內容不足以整理重點，請提供完整段落。');}
  const code=programming.reply(text);if(code)return answer(code.content,{mode:code.mode,references:code.references});
  const guide=guideAnswer(text);if(guide){relationship=false;topic='conversation';return answer(guide.content,{mode:guide.mode,references:guide.references});}
  const everyday=lifeReply(text);if(everyday!==null)return answer(everyday);
  const supportive=support.reply(text);if(supportive!==null){relationship=false;topic='conversation';return answer(supportive,{face:'calm'});}
  if(/地震|震央|震度/.test(text)&&(/最近|最新|剛|今天|現在|近期|有沒有|是不是/.test(text)||/^地震[？?。]*$/.test(text))&&!/原理|為什麼|為何|是什麼|怎麼形成|如何形成/.test(text)){try{const data=await readLive('kind=earthquake&region='+(/全球|世界/.test(text)?'world':'taiwan'),signal);return answer(data.content,{references:data.references});}catch(error){if(signal?.aborted)throw error;return searchWeb(text,signal);}}
  const memory=relationshipReply(text,{active:relationship});
  if(memory){relationship=true;topic='relationship';return answer(memory,{face:'calm'});}
  let practical=practicalReply(text,now());
  if(practical?.startsWith('目前無法確認線上日期'))try{const clock=Date.parse((await read('/api/time',signal,5000)).serverNow);practical=practicalReply(text,clock);}catch(error){if(signal?.aborted)throw error;}
  if(practical!==null)return answer(practical);
  const intent=classifyIntent(text,{weatherContext:topic==='weather'});
  if(intent.type==='local'&&!(/^\d{1,2}$/.test(text)&&(pendingChoices?.items.length||(topic==='news'?news.length:topic==='search'?webRows.length:0))))return localReply(messages,{now:now()});
  if(intent.type==='clarify'){if(place)county=place;return answer('你想先查'+(place||'')+'天氣，還是看新聞？');}
  if(intent.type==='conversation'){
   if(/早安|午安|晚安|你好啊|你好呀|嗨呀|哈囉啊/.test(text))return answer('我在～今天想查點什麼，還是先聊一件小事？',{face:'smile'});
   if(/不用了|沒事了|再見|不要查了|停止搜尋|取消查詢/.test(text)){lastSearchQuery=null;lastWebSelection=null;pendingChoices=null;return answer('好，有需要再叫我就好 (・ω・)ノ',{face:'smile'});}
   return localReply(messages,{now:now()});
  }
  const candidates=pendingChoices?.items||(topic==='news'?news:topic==='search'?webRows:[]);
  const organized=organizeResults(text,topic==='news'&&lastArticle?[lastArticle]:topic==='search'&&lastWebSelection?[lastWebSelection]:candidates,lastSearchQuery||'');if(organized)return answer(organized,{mode:'web-summary',references:(topic==='news'&&lastArticle?[lastArticle]:topic==='search'&&lastWebSelection?[lastWebSelection]:candidates).map(r=>({title:r.title,url:r.url}))});
  const selection=resolveReference(text,candidates,{context:topic==='news'||topic==='search'});
  if(intent.type!=='weather'||/第\s*[一二三四五六七八九十\d]/.test(text)){
   if(selection.kind==='match')return (pendingChoices?.type||topic)==='news'?newsDetail(selection.item,signal,{short:/簡單|簡短|一句/.test(text)}):webDetail(selection.item,{short:/簡單|簡短|一句/.test(text)});
   if(selection.kind==='ambiguous'){pendingChoices={type:topic,items:selection.items};return answer('有幾則都符合，你想看哪一則？\n'+selection.items.map((r,i)=>(i+1)+'. '+newsText(r.title)).join('\n'));}
   if(selection.kind==='out-of-range'&&candidates.length)return answer('目前列出 '+candidates.length+' 則，可以說編號，也可以直接說標題中的人名或關鍵字。');
   if(/^(?:那個|那則|這則|那篇|詳細一點|再詳細一點|多說一點|重點|簡單說|再簡短一點)[呢嗎？?。\s]*$/.test(text)){
    if(topic==='news'&&lastArticle)return newsDetail(lastArticle,signal,{short:/簡單|簡短/.test(text)});
    if(topic==='search'&&lastWebSelection)return webDetail(lastWebSelection,{short:/簡單|簡短/.test(text)});
    if(candidates.length>1)return answer('你指的是哪一則？可以說「第二則」，或像「黃仁勳那個」這樣直接說關鍵字。');
   }
  }
  const weather=intent.type==='weather'||/天氣|氣溫|幾度|下雨|降雨|氣象|冷不冷|熱不熱|要帶傘|會不會冷|會不會熱|穿什麼|帶傘/.test(text);
  const barePlace=place&&normalized.replace(/市|縣/g,'')===place.slice(0,-1);
  const isForecast=/明天|後天|預報|今晚|降雨機率|會不會下雨|要.*帶傘/.test(text);
  if(weather||barePlace||pendingWeather&&place||isForecast&&county||place&&topic==='weather'&&/那|換|呢|怎樣|如何/.test(text)){
   topic='weather';
   if(place)county=place;
   if(!county){pendingWeather=true;return answer('想查哪個縣市的天氣？例如「桃園市」或「台北市」。');}
   pendingWeather=false;
   if(isForecast)try{const data=await readLive('kind=forecast&city='+encodeURIComponent(county),signal);if(typeof data.content!=='string'||!data.references?.length)throw Error();return answer(data.content,{references:data.references});}catch(error){if(signal?.aborted)throw error;}
   try{
    let data,reference;try{data=await read('/api/weather',signal,6500);reference=now()??Date.parse(data.retrievedAt);}catch(error){
     if(signal?.aborted)throw error;
     data=await loadCwaWeather((url,options)=>fetcher(url,{...options,signal:signal?AbortSignal.any([signal,options.signal]):options.signal}));
     reference=now();if(!Number.isFinite(reference))reference=Date.parse((await read('/api/time',signal,5000)).serverNow);
    }
    const records=data.stations||[];
    if(!Number.isFinite(reference))return answer('目前無法確認氣象資料時間，請稍後再試。');
    if(isForecast&&data.weekly?.cities?.[county]){
     const offset=/後天/.test(text)?2:/明天/.test(text)?1:0;
     const at=new Date(Math.floor((reference+8*3600000)/86400000)*86400000-8*3600000+offset*86400000+(/今晚/.test(text)?20:12)*3600000);
     const fc=data.weekly?.cities?.[county],wx=forecastValue(fc,'天氣現象','Weather',at),lo=forecastValue(fc,'最低溫度','MinTemperature',at),hi=forecastValue(fc,'最高溫度','MaxTemperature',at),rain=forecastValue(fc,'12小時降雨機率','ProbabilityOfPrecipitation',at);
     if(!wx&&lo===null&&hi===null)return answer(county+'這個時段的預報暫時沒有資料，請稍後再試。');
     return answer(county+(/後天/.test(text)?'後天':/明天/.test(text)?'明天':/今晚/.test(text)?'今晚':'今天')+'預報：'+(wx||'天氣現象未提供')+'。'+(lo!==null&&hi!==null?'氣溫 '+lo+'～'+hi+'°C。':'')+(rain!==null?'降雨機率 '+rain+'%。':'')+'\n來源：中央氣象署；預報發布 '+newsUpdateStamp(data.weekly.issued||data.weekly.updated)+'。');
    }
    const candidates=records.filter(s=>s.county?.replaceAll('台','臺')===county&&typeof s.temp==='number'&&Number.isFinite(s.temp)&&reference-Date.parse(s.time)>=-300000&&reference-Date.parse(s.time)<=5400000);
    candidates.sort((a,b)=>Number(b.name?.includes(county.slice(0,-1)))-Number(a.name?.includes(county.slice(0,-1)))||Date.parse(b.time)-Date.parse(a.time));
    const station=candidates[0];
    if(!station)return answer(county+'目前沒有可用的新觀測資料，我不會拿舊資料當成現在的天氣。請稍後再試。');
    const wx=station.weather||forecastValue(data.hourly?.cities?.[county],'天氣現象','Weather',reference);
    return answer(county+'（'+station.name+'測站）'+(wx?'目前'+wx+'，':'目前')+station.temp+'°C。'+(Number.isFinite(station.humidity)?'相對濕度 '+station.humidity+'%。':'')+'\n觀測時間：'+newsUpdateStamp(station.time)+'。來源：中央氣象署。\n'+(isForecast?'這是目前觀測；這個時段的預報暫時沒有資料，不能據此判定稍後是否下雨。':/雨/.test(wx||'')?'出門記得帶把傘。':'各區天氣可能不同，也可以接著問「明天天氣」。'));
   }catch(error){if(signal?.aborted)throw error;try{const data=await readLive('kind=forecast&city='+encodeURIComponent(county),signal);if(typeof data.content!=='string'||!data.references?.length)throw Error();return answer('目前無法取得中央氣象署觀測，改提供預報供參考。\n\n'+data.content,{references:data.references});}catch(error){if(signal?.aborted)throw error;return answer('目前連不上'+county+'的新天氣資料，請稍後再試。');}}
  }
  const newsIntent=/新聞|消息|最近發生|最近有什麼事|最近有甚麼事/.test(text)||topic==='news'&&/還有|再來|再多|多幾|其他|換|科技|國際|政治|財經|體育|娛樂|社會/.test(text);
  if(newsIntent){
   pendingWeather=false;topic='news';
   try{const data=await getNews(signal),all=(data.items||[]).filter(n=>newsReadingUrl(n.url)&&n.title&&Number.isFinite(Date.parse(n.publishedAt))).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt));
    const category=text.match(/科技|國際|政治|財經|體育|娛樂|社會|生活|日本|地震|颱風|桃園|台北|臺北|高雄|台中|臺中/),query=category?.[0]||text.replace(/(?:我想知道|想知道|我想|有哪些|跟我說|來幾則|可以|能不能|有沒有|能|幫我|查詢|一下|查|看看|看|最近發生什麼事|最近有什麼事|最近有甚麼事|最近|今天|什麼|甚麼|有|最新|的|新聞|消息|請|給我|告訴我|嗎|呢|吧|還有|再來|再多|多幾則|多幾|其他|換|再|幾則|一些|？|\?|[，。！!\s])/g,'').trim();
    const aliases={科技:/科技|AI|人工智慧|晶片|半導體|太空|手機|網路/i,生活:/生活|文教/,政治:/政治|選舉|地方/,國際:/全球|國際|日本|美國|中國|歐洲|韓國|戰爭/,財經:/產經|財經|經濟|股|金融|物價|關稅/,體育:/體育|球|賽事|奧運/};
    const matches=n=>{const hay=newsText(n.title+' '+(n.summary||'')+' '+(n.category||'')).replaceAll('台','臺');return aliases[query]?aliases[query].test(hay):hay.includes(query.replaceAll('台','臺'));};
    const more=/還有|再來|再多|多幾|其他/.test(text)&&!query;
    const rows=(query?all.filter(matches):more?all.filter(n=>!seenNews.has(n.url)):all).slice(0,3);
    if(!rows.length&&query)return searchWeb(text,signal);
    if(!rows.length)return answer(query?'目前這批公視新聞裡沒有找到「'+query+'」相關報導。可以換個關鍵字，或問「最新新聞」。':more?'這批報導目前沒有其他新文章了，可以稍後再問我。':'目前沒有可讀取的新聞，請稍後再試。');
    if(!more)seenNews.clear();for(const n of rows)seenNews.add(n.url);news=rows;lastArticle=null;pendingChoices=null;const stamp=data.checkedAt||data.updatedAt;lastNewsCheckedAt=Number.isFinite(Date.parse(stamp))?stamp:Number.isFinite(now())?new Date(now()).toISOString():null;
    return answer((data.stale?'以下是先前成功取得的報導，這次未能確認更新：':'這裡是剛取得的新聞：')+'\n'+rows.map((n,i)=>(i+1)+'. '+newsText(n.title)+'\n'+newsUpdateStamp(n.publishedAt)).join('\n')+'\n想多了解哪一則？可以說「第一則」。',{actions:rows.map((n,i)=>({label:'閱讀第 '+(i+1)+' 則',href:newsReadingUrl(n.url)}))});
   }catch(error){if(signal?.aborted)throw error;const found=await searchWeb(text,signal);return {...found,content:'新聞主要來源和備援目前都連不上。'+found.content};}
  }
  if(/你會做什麼|你能做什麼|可以做什麼|可以幫我什麼|使用說明/.test(text))return answer('你可以直接說「桃園今天會不會下雨」「最近有什麼新聞」，再接著問「明天呢」「第二則呢」。我也能計算折扣、平均值、換算時間與單位、算日期天數。查完可以說「整理重點」「比較前兩個」，也能接著問地址或相關細節。');
  if(/^(?:你是)?siri[？?！!。]*$/i.test(text))return answer('我是小希，不過你可以像叫助理一樣直接下指令。試試「桃園市天氣」「最新新聞」或「算 123 × 2」。');
  if(/你是誰|你叫什麼/.test(text))return answer('我是小希，這個網站的小夥伴。你可以用平常說話的方式查天氣、問新聞，也可以讓我幫忙算數、換單位或設計時器。我會沿用這次對話的地點與新聞選項；查不到的資料就直接告訴你。');
  if(/無聊|不知道聊什麼|陪我聊|聊聊天/.test(text))return answer('好啊 (・ω・)ノ 你想先聊今天發生的一件事，還是一起想個故事？如果想看看外面發生什麼，也可以說「最近有什麼新聞」。');
  if(/不開心|難過|很煩|心情不好|好累|壓力很大/.test(text))return answer('今天似乎有點不好過。你比較需要有人聽你說，還是一起把困擾拆小一點？可以先說最卡住的那件事，不必一次講完整。',{face:'rest'});
  if(/你.*(?:是笨蛋|好笨|不聰明)|答非所問|聽不懂/.test(text))return answer('這次沒有接到你的意思。你可以直接指出我哪一句理解錯了，或告訴我想要的結果。查天氣時我需要地點；看新聞可以給主題；整理感情記錄時也可以指定日期或問「有哪些證據」。');
  const follow=text.match(/^(?:那|接著|再|然後)?\s*(加|減|乘以?|除以?)\s*(-?\d+(?:\.\d+)?)\s*[呢嗎？?。]*$/);
  const previous=messages.filter(m=>m.role==='assistant').at(-1)?.content.match(/=\s*(-?\d+(?:\.\d+)?)(?:\s|$)/)?.[1];
  if(follow&&previous){const op={加:'+',減:'-',乘:'*',乘以:'*',除:'/',除以:'/'}[follow[1]];return localReply([{role:'user',content:previous+' '+op+' '+follow[2]}],{now:now()});}
  const followQuery=followupQuery(text,lastSearchQuery);if(followQuery)return searchWeb(followQuery,signal);
  const local=localReply(messages,{now:now()});
  const factual=/在哪|怎麼去|地址|如何|怎麼|是什麼|是甚麼|多少錢|價格|價錢|很貴|便宜|漲價|地震|最近|搜尋|查詢|幫我查|查一下|現在|真的嗎|介紹/.test(text);
  const followSearch=lastSearchQuery&&/^(?:那|所以|再|還有|更|詳細|怎麼去|為什麼)/.test(text);
  const privateContext=relationship&&/她|小希|愛我|感情|復合|分手|我們|我跟|我和/.test(text);
  if(!privateContext&&(local.unhandled||local.canSearch&&factual||/^(?:搜尋|查詢|幫我查|查一下)/.test(text)||followSearch)){
   return searchWeb(text,signal,followSearch);
  }
  return local;
 }};
}
