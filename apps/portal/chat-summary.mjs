import {newsText} from './news-core.mjs';
import {normalizeText,referenceKey} from './chat-intents.mjs';
function sentences(value){
 const clean=newsText(value).replace(/\[\d+(?:,\s*\d+)*\]/g,'');
 // English periods separate sentences only at whitespace; decimals and URLs stay intact.
 return clean.split(/(?<=[。！？!?；;])\s*|(?<=\.)\s+(?=[A-Z])/u).map(s=>s.trim()).filter(s=>(s.match(/[\p{L}\p{N}]/gu)||[]).length>=6&&!/^(?:閱讀更多|了解更多|訂閱|登入|免費諮詢|點擊|cookie|copyright|本網站使用)/i.test(s)&&!/[？?]$/.test(s)&&!/歡迎.*訂閱|查看我們所有服務|最新、最強|來囉|必收藏/.test(s));
}
export function extractSummary(rows,query,{limit=3,maxLength=170,perSource=false}={}){
 const key=referenceKey(query),terms=new Set();const academic=/招生|甄試|徵才|口試|學分|課程|開課/.test(query),definition=key.length<=16&&!/新聞|天氣|價格|在哪|哪裡|怎麼|如何|地震|貴|買/.test(query);for(let i=0;i<key.length-1;i++)terms.add(key.slice(i,i+2));
 const candidates=[];for(const [sourceIndex,row]of rows.entries())for(const [position,text]of sentences(row.summary).entries()){
  if(!academic&&/\[公告\]|\[徵才\]|招生|甄試|口試名單|學分數|開課單位|本課程共|本課.*共.*講|徵求.*研究生/.test(text))continue;
  if(/share your videos with friends|sign in to|accept (?:all )?cookies|all rights reserved|privacy policy|歌詞ふりがな|\blyrics?\s*[:：]|歌い出し|歌詞中文翻譯/i.test(text))continue;
  const normalized=normalizeText(text);if(normalized===normalizeText(row.title)||normalized.length<12&&!/是|指|研究|位於/.test(text))continue;const hits=[...terms].filter(t=>normalized.includes(t)).length;
  const authority=/(?:\.gov\.|\.edu\.|\.edu\/|\.gov\/)/.test(row.url||'')?0.5:0;
  const boilerplate=/這篇文章|這是一篇|在本文|本文將|歡迎|創辦人|訂閱|介紹.*定義|本課程|本課.*講/.test(text)?-8:0;
  const meaning=definition&&/是(?:一門|研究|指|一種)|研究(?:人|心|行)|以.*為|主要.*研究|涵蓋|探討人|關注.*變化|心理學研究涉及/.test(text)?8:0;
  candidates.push({text,sourceIndex,score:hits*3+authority+boilerplate+meaning+1/(position+1),order:candidates.length});
 }
 candidates.sort((a,b)=>b.score-a.score||a.order-b.order);const chosen=[],seen=new Set();
 for(const candidate of candidates){if(candidate.score<=0)continue;const id=normalizeText(candidate.text);if(perSource&&chosen.some(c=>c.sourceIndex===candidate.sourceIndex)||seen.has(id)||chosen.some(c=>normalizeText(c.text).includes(id)||id.includes(normalizeText(c.text))))continue;seen.add(id);chosen.push({...candidate,text:candidate.text.length>maxLength?candidate.text.slice(0,maxLength).replace(/[，、；：\s]+$/,'')+'…':candidate.text});if(chosen.length>=limit)break;}
 return chosen;
}
export function summaryText(rows,query,options){const points=extractSummary(rows,query,options);return points.length?points.map(p=>p.text).join('\n\n'):'';}
