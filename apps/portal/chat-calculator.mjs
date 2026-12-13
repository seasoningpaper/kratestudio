const day=86400000;
const digits={'零':0,'〇':0,'一':1,'二':2,'兩':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
export function spokenNumber(raw){
 if(/^\d+(?:\.\d+)?$/.test(raw))return Number(raw);
 if(raw==='十')return 10;
 if(/^[一二兩三四五六七八九]?十[一二三四五六七八九]?$/.test(raw)){const [a,b]=raw.split('十');return (a?digits[a]:1)*10+(b?digits[b]:0);}
 if(/^[零〇一二兩三四五六七八九]+$/.test(raw))return Number([...raw].map(c=>digits[c]).join(''));
 return NaN;
}
export function calendarOrDiscount(input,now){
 const text=String(input||'').normalize('NFKC').replace(/\s+/g,''),number='[零〇一二兩三四五六七八九十\\d]+',rate='[零〇一二兩三四五六七八九十\\d.]+';
 if(/折/.test(text)){
  const m=text.match(new RegExp('(-?\\d+(?:\\.\\d+)?)(?:元|塊錢|塊)?(?:的|打|算|打完|打個)('+rate+')折'));
  if(m){let discount=spokenNumber(m[2]);if(discount>10&&discount<100)discount/=10;const price=Number(m[1]);
   if(!(price>=0&&Number.isFinite(price)&&discount>0&&discount<=10))return '原價需要是非負數，折數請用 1 到 10 折，例如「120元的8折」。';
   const rest=text.slice(m.index+m[0].length);
   if(/再|然後|加|減|乘|除|\d/.test(rest))return '你還有第二個計算條件。可以先問「'+price+'元的'+discount+'折」，再告訴我要加減多少。';
   const amount=Number((price*discount/10).toFixed(2)),saved=Number((price-amount).toFixed(2));
   return price+' 元的 '+discount+' 折是 '+amount+' 元，省下 '+saved+' 元。';
  }
  if(/\d/.test(text))return '你想算打折後的價格嗎？請把原價和折數一起告訴我，例如「120元的8折是多少」。';
 }
 const gap=/相差|相距|差幾天|差多少天|隔幾天|隔了幾天/.test(text);
 if(gap){
  const found=[...text.matchAll(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})(?:日|號)?/g)];
  if(found.length===1&&/今天|現在/.test(text)||found.length===2){
   if((found.some(m=>!m[1])||found.length===1)&&!Number.isFinite(now))return '目前無法確認線上日期；請補上完整年月日，或稍後再試。';
   const year=new Date((now||0)+28800000).getUTCFullYear(),dates=found.map(m=>{const y=Number(m[1]||year),mo=Number(m[2]),d=Number(m[3]),t=Date.UTC(y,mo-1,d),check=new Date(t);return y>=100&&check.getUTCFullYear()===y&&check.getUTCMonth()===mo-1&&check.getUTCDate()===d?t:NaN;});
   if(dates.some(t=>!Number.isFinite(t)))return '這個日期不存在，可以再確認年月日嗎？';
   if(found.length===1)dates.push(Math.floor((now+28800000)/day)*day);
   const label=t=>{const d=new Date(t);return d.getUTCFullYear()+'年'+(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日';};
   return label(dates[0])+'和'+label(dates[1])+'相差 '+Math.abs((dates[1]-dates[0])/day)+' 天（不重複計入起始日）。';
  }return '你想比較哪兩個日期？例如「11月7日和今天相距幾天」。';
 }
 const relativeText=text.replace(/(?:\d{4}[/-])?\d{1,2}[/-]\d{1,2}|(?:\d{4}年)?\d{1,2}月\d{1,2}(?:日|號)?/g,' ');
 const relative=relativeText.match(new RegExp('('+number+')(天|日|週|星期)(前|後)'))||relativeText.match(new RegExp('(前|後)('+number+')(天|日|週|星期)'));
 if(!relative)return null;
 const reverse=/^(前|後)$/.test(relative[1]),count=spokenNumber(relative[reverse?2:1]),unit=relative[reverse?3:2],direction=relative[reverse?1:3];
 if(!Number.isInteger(count)||count<0||count>100000)return '日期推算請使用 0 到 100000 之間的整數天數。';
 const base=text.match(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})(?:日|號)?/)||text.match(/(?:(\d{4})[/-])?(\d{1,2})[/-](\d{1,2})/);
 if(!base&&!/今天|現在|幾月|日期|幾號|哪一天|哪天|什麼時候|甚麼時候|星期幾/.test(text))return null;
 if((!base||!base[1])&&!Number.isFinite(now))return '目前無法確認線上日期；請補上完整年月日，例如「2026年11月9日30天前是幾月幾號」。';
 let stamp,year,month,date;
 if(base){year=base[1]?Number(base[1]):new Date(now+28800000).getUTCFullYear();month=Number(base[2]);date=Number(base[3]);stamp=Date.UTC(year,month-1,date);const check=new Date(stamp);if(year<100||check.getUTCFullYear()!==year||check.getUTCMonth()!==month-1||check.getUTCDate()!==date)return '這個日期不存在，可以再確認年月日嗎？';}
 else {stamp=Math.floor((now+28800000)/day)*day;const d=new Date(stamp);year=d.getUTCFullYear();month=d.getUTCMonth()+1;date=d.getUTCDate();}
 const days=count*(/週|星期/.test(unit)?7:1),target=new Date(stamp+(direction==='前'?-days:days)*day);
 return year+'年'+month+'月'+date+'日的 '+count+unit+direction+'是 '+target.getUTCFullYear()+'年'+(target.getUTCMonth()+1)+'月'+target.getUTCDate()+'日，星期'+['日','一','二','三','四','五','六'][target.getUTCDay()]+'。'+(base&&!base[1]?'\n未指定年份，按線上台灣日期的 '+year+' 年計算。':'');
}
