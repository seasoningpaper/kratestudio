export const normalizeText=value=>String(value||'').replaceAll('台','臺').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
export function referenceKey(text){return normalizeText(text).replace(/(?:我想知道|幫我看|幫我查|告訴我|跟我說|說一下|說說|介紹一下|詳細介紹|詳細|介紹|有關|關於|那一個|那一則|那一篇|那個|那則|那篇|這一個|這一則|這個|這則|這篇|那條|這條|一下|更多|重點|懶人包|的事|新聞|報導|文章|怎麼回事|發生什麼事|可以嗎|好嗎|呢|吧)/g,'');}
export function resolveReference(text,items,{context=false}={}){
 const normalized=normalizeText(text),ord=text.match(/第\s*([一二兩三四五六七八九十\d]+)\s*(?:則|個|篇|條|項)?/)||text.match(/^\s*([一二兩三四五六七八九十\d]+)\s*(?:則|個|篇|條|項)[呢嗎？?\s]*$/)||(context?text.match(/^\s*(\d{1,2})\s*$/):null);
 const numbers={'一':1,'二':2,'兩':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
 if(ord){const n=numbers[ord[1]]||Number(ord[1]);return Number.isInteger(n)&&n>=1&&n<=items.length?{kind:'match',item:items[n-1],index:n-1}:{kind:'out-of-range',count:items.length};}
 if(!context&&!/那個|那則|那篇|這個|這則|這篇|告訴我|詳細|重點/.test(text))return {kind:'none'};
 const key=referenceKey(normalized);if(key.length<2)return {kind:'none'};
 const hits=items.map((item,index)=>({item,index,title:normalizeText(item.title),summary:normalizeText(item.summary)})).filter(r=>r.title.includes(key)||r.summary.includes(key));
 if(hits.length===1)return {kind:'match',item:hits[0].item,index:hits[0].index};
 if(hits.length>1)return {kind:'ambiguous',items:hits.map(r=>r.item)};
 return {kind:'none'};
}
export function classifyIntent(text,{weatherContext=false}={}){
 const value=String(text||'').trim();
 if(/(?:計時|倒數|提醒我|換算|攝氏|華氏|公里|公尺|公斤|公分|我叫什麼|記得我的名字|現在幾點|現在時間|幾點了|今天幾號|星期幾)/.test(value)||/^(?:幫我)?(?:算|計算)/.test(value)||/^[\d\s.+*/%()^×÷x\-]+$/.test(value))return {type:'local'};
 if(/新聞|消息/.test(value)&&/天氣|下雨|氣溫/.test(value))return {type:'clarify'};
 if(/天氣|氣溫|幾度|下雨|降雨|氣象|帶傘|冷不冷|熱不熱|會不會冷|會不會熱|穿什麼|明天呢|後天呢/.test(value)||weatherContext&&/^(?:那)?(?:明天|後天|今晚|今天)[呢嗎？?]*$/.test(value))return {type:'weather'};
 if(/新聞|消息|最近發生|最近有什麼事|最近有甚麼事/.test(value))return {type:'news'};
 if(/^(?:你好|嗨|哈囉|早安|午安|晚安|hello|hi|ciallo)[啊呀喔哦～~！!。\s]*$/i.test(value)||/^(?:謝謝|謝啦|感謝|不用了|沒事了|再見|不要查了|停止搜尋|取消查詢)[！!。\s]*$/.test(value))return {type:'conversation'};
 if(/那個|那則|那篇|第[一二三\d]|詳細|重點|簡單說/.test(value))return {type:'reference'};
 return {type:'search'};
}
