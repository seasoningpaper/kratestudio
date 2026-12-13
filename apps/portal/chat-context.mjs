import {extractSummary} from './chat-summary.mjs';
import {calendarOrDiscount} from './chat-calculator.mjs';
import {calculate} from './chat-local.mjs';
import {newsText} from './news-core.mjs';
const trimQuery=text=>String(text||'').replace(/^(?:請)?(?:幫我)?(?:查看看|查查看|搜尋|查詢|查一下)\s*/,'').trim();
export function followupQuery(text,previous){
 if(!previous||/她|愛我|復合|分手|我和|我跟|我們/.test(text))return null;
 const value=text.trim();
 if(!/^(?:那|所以|再|還有|更|詳細|怎麼去|為什麼|他(?:的|是|在)|它(?:的|是|在)|這(?:家|個)(?:的|是|在))/.test(value))return null;
 const subject=trimQuery(previous).slice(0,450),detail=value.replace(/^(?:那|所以|接著|然後)\s*/,'').replace(/^(?:他|它|這家|這個)(?:的)?/,'').replace(/[呢？?。]+$/,'').trim();
 return detail?subject+' '+detail:null;
}
export function organizeResults(text,rows,query=''){
 const summaryCommand=/^(?:請)?(?:幫我)?(?:(?:生成|產生|做|給我)(?:一(?:個|份))?)?(?:摘要|總結)(?:一下|剛才的?(?:結果|資料)?|以上的?(?:結果|資料)?|[？?。\s])*$/u.test(text)||/^(?:請|幫我)?(?:把)?(?:剛才|剛剛|以上|這些|全部).*摘要/.test(text);
 if(summaryCommand&&!rows?.length)return '目前還沒有可摘要的查詢資料。請先查一個主題，或貼上要整理的內容。';
 if(/第[一二三四五六七八九十\d]/.test(text)||!summaryCommand&&! /^(?:(?:請|幫我)?(?:把)?(?:剛才|剛剛|以上|這些|全部|這則|這篇)|整理重點|重點|簡短一點|簡單一點|用一句話|列點|條列|比較前|比較這|比較兩|有什麼差別|差別在哪)/.test(text))return null;
 if(!/整理|重點|摘要|總結|簡短|簡單|一句話|列點|條列|比較|差別/.test(text)||!rows?.length)return null;
 const compare=/比較|差別/.test(text),limit=/第一|這一|這則|這篇/.test(text)?1:compare?2:3;
 const selected=rows.slice(0,limit).filter(r=>r.summary);
 if(!selected.length)return '目前只有標題，沒有足夠的簡介資料可以整理。';
 if(compare&&selected.length<2)return '目前只有一筆有簡介的結果，可以先查另一個主題再比較。';
 const points=extractSummary(selected,query||selected.map(r=>r.title).join(' '),{limit:/一句話/.test(text)?1:3,maxLength:/簡短|一句話/.test(text)?100:180,perSource:true});
 if(!points.length)return '目前的資料內容不足以整理摘要，請提供更完整的段落。';
 return (compare?'先按目前取得的簡介並列比較；未取得的細節無法判定：\n\n':'')+points.map(p=>p.text).join('\n\n')+'\n\n'+[...new Set(points.map(p=>selected[p.sourceIndex].title))].map(newsText).join('\n');
}
export function practicalReply(text,now){
 const parsed=calendarOrDiscount(text,now);if(parsed!==null)return parsed;
 const expression=text.replace(/^(?:請)?(?:幫我)?(?:計算|算一下|算)\s*/,'').replace(/(?:等於多少|是多少|等於幾|多少|幾)[？?。]*$/,'').replace(/[？?。]$/,'').replaceAll('乘以','*').replaceAll('乘','*').replaceAll('除以','/').replaceAll('除','/').replaceAll('加上','+').replaceAll('加','+').replaceAll('減掉','-').replaceAll('減','-');
 if(/^[\d\s.!+*/%()^×÷x\-]+$/.test(expression)&&/[!+*/%^×÷x\-]/.test(expression)){try{return expression+' = '+calculate(expression);}catch(error){return error.message;}}
 const digits={'一':1,'二':2,'兩':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
 const duration=text.replace(/([一二兩三四五六七八九十])(?=\s*(?:天|小時|分鐘|秒))/g,(_,v)=>digits[v]);
 let m=text.match(/(-?\d+(?:\.\d+)?)\s*(?:元)?\s*(?:打|算)\s*([一二三四五六七八九\d.]+)\s*折/);
 if(m){const n={'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}[m[2]]??Number(m[2]),v=Number(m[1]);if(v>=0&&n>0&&n<=10)return m[1]+' 打 '+n+' 折 = '+Number((v*n/10).toFixed(2))+'，省下 '+Number((v*(1-n/10)).toFixed(2))+'。';}
 m=text.match(/(?:平均|平均值)\s*([\d.,，、\s-]+)[是多少？?]*$/);
 if(m){const values=m[1].trim().split(/[,，、\s]+/).filter(Boolean).map(Number);if(values.length&&values.length<=100&&values.every(Number.isFinite))return '平均值 = '+Number((values.reduce((a,b)=>a+b,0)/values.length).toPrecision(12))+'（共 '+values.length+' 個數字）。';}
 m=duration.match(/(\d+(?:\.\d+)?)\s*(天|小時|分鐘|秒)\s*(?:是|有|等於|換成|換算成|是多少|幾)?\s*(?:多少|幾)?\s*(天|小時|分鐘|秒)/);
 if(m){const scale={天:86400,小時:3600,分鐘:60,秒:1};return m[1]+' '+m[2]+' = '+Number((Number(m[1])*scale[m[2]]/scale[m[3]]).toPrecision(12))+' '+m[3]+'。';}
 m=text.match(/(?:距離|離)\s*(?:(\d{4})年)?\s*(\d{1,2})月\s*(\d{1,2})日?\s*(?:還有|剩|有)?\s*(?:幾|多少)天/);
 if(m){if(!Number.isFinite(now))return '目前無法確認線上日期，稍後再問我一次好嗎？';const day=86400000,today=Math.floor((now+28800000)/day),year=m[1]?Number(m[1]):new Date(now+28800000).getUTCFullYear(),month=Number(m[2]),date=Number(m[3]);let target=new Date(Date.UTC(year,month-1,date));if(target.getUTCMonth()!==month-1||target.getUTCDate()!==date)return '這個日期不存在，可以再確認月份與日期嗎？';let stamp=target.getTime()/day;if(!m[1]&&stamp<today)stamp=Date.UTC(year+1,month-1,date)/day;return (m[1]||new Date(stamp*day).getUTCFullYear())+'年'+month+'月'+date+'日'+(stamp<today?'已過 '+(today-stamp):'還有 '+(stamp-today))+' 天（按台灣日期計算）。';}
 return null;
}
