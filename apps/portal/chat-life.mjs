import {calculate} from './chat-local.mjs';
const fmt=n=>String(Number(n.toPrecision(12)));
export function lifeReply(input){
 const t=String(input).normalize('NFKC').replace(/\s/g,'');let m;
 if(m=t.match(/(?:原價)?(\d+(?:\.\d+)?)(?:元|塊).*?(\d+)人(?:平分|分攤|分|均分)|(?:平分|分攤)(\d+(?:\.\d+)?)(?:元|塊).*?(\d+)人/)){const total=Number(m[1]||m[3]),people=Number(m[2]||m[4]);return people>0?total+' 元由 '+people+' 人平分，每人 '+fmt(total/people)+' 元。若只能付整元，每人先付 '+Math.floor(total/people)+' 元，餘額 '+fmt(total%people)+' 元再分配。':'人數需要大於 0。';}
 if(m=t.match(/(\d+(?:\.\d+)?)(?:元|塊).*?(?:加|含)?(\d+(?:\.\d+)?)[%％](?:的)?服務費/)){const total=Number(m[1]),rate=Number(m[2]);if(rate>100)return '服務費比例超過 100%，請再確認數字。';return '服務費 '+fmt(total*rate/100)+' 元，合計 '+fmt(total*(1+rate/100))+' 元。';}
 if(m=t.match(/(\d+(?:\.\d+)?)的(\d+(?:\.\d+)?)[%％]/))return m[1]+' 的 '+m[2]+'% = '+fmt(Number(m[1])*Number(m[2])/100)+'。';
 if(m=t.match(/(\d+(?:\.\d+)?)(?:增加|上漲|漲)(\d+(?:\.\d+)?)[%％]/))return '增加後是 '+fmt(Number(m[1])*(1+Number(m[2])/100))+'。';
 if(m=t.match(/(\d+(?:\.\d+)?)(?:減少|下降|跌)(\d+(?:\.\d+)?)[%％]/))return '減少後是 '+fmt(Number(m[1])*(1-Number(m[2])/100))+'。';
 if(m=t.match(/(\d+(?:\.\d+)?)(?:元|塊).*?(\d+(?:\.\d+)?)(?:個|件|份|包|公斤|公克).*?(?:單價|每個|每件|每份|每包|每公斤|每公克|多少錢)/)){return Number(m[2])>0?'每單位 '+fmt(Number(m[1])/Number(m[2]))+' 元。':'數量需要大於 0。';}
 if(m=t.match(/(\d+(?:\.\d+)?)(?:公里|km).*?(\d+(?:\.\d+)?)(小時|分鐘).*?(?:時速|速度)/i)){const hours=Number(m[2])/(m[3]==='分鐘'?60:1);return hours>0?'平均時速 '+fmt(Number(m[1])/hours)+' 公里。':'時間需要大於 0。';}
 if(m=t.match(/(?:平均|平均值)(?:是|為|:)?([\d.,，、+-]+)/)){const parts=m[1].split(/[,，、]/).filter(Boolean).map(Number);if(parts.length>1&&parts.every(Number.isFinite))return '平均值是 '+fmt(parts.reduce((a,b)=>a+b,0)/parts.length)+'。';}
 if(m=t.match(/^(?:算|計算|幫我算)?(\d+)的(?:階乘|階乘是多少)[？?。]*$/)){try{return m[1]+'! = '+calculate(m[1]+'!');}catch(e){return e.message;}}
 return null;
}
