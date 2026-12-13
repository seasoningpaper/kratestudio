const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const locations={'臺北市':[25.03,121.56],'新北市':[25.01,121.46],'桃園市':[24.99,121.3],'臺中市':[24.15,120.67],'臺南市':[23,120.21],'高雄市':[22.63,120.3],'基隆市':[25.13,121.74],'新竹市':[24.81,120.97],'新竹縣':[24.84,121.01],'苗栗縣':[24.56,120.82],'彰化縣':[24.08,120.54],'南投縣':[23.91,120.68],'雲林縣':[23.71,120.54],'嘉義市':[23.48,120.45],'嘉義縣':[23.46,120.29],'屏東縣':[22.67,120.49],'宜蘭縣':[24.76,121.75],'花蓮縣':[23.99,121.6],'臺東縣':[22.76,121.14],'澎湖縣':[23.57,119.58],'金門縣':[24.44,118.32],'連江縣':[26.16,119.95]};
const wx=code=>({0:'晴',1:'大致晴朗',2:'局部多雲',3:'陰',45:'霧',48:'霧',51:'毛毛雨',53:'毛毛雨',55:'毛毛雨',61:'小雨',63:'雨',65:'大雨',71:'小雪',73:'雪',75:'大雪',80:'陣雨',81:'陣雨',82:'強陣雨',95:'雷雨',96:'雷雨伴冰雹',99:'雷雨伴冰雹'}[code]||'天氣狀況未提供');
const stamp=n=>new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'short',timeStyle:'short',hour12:false}).format(new Date(n));
export function createLiveService({fetcher=fetch,clock=()=>Date.now(),timeoutMs=6500}={}){
 const memo=new Map();let active=0;
 return async function live(request){
 if(request.method!=='GET')return Response.json({error:'METHOD'},{status:405,headers});
 const u=new URL(request.url),kind=u.searchParams.get('kind'),city=u.searchParams.get('city'),taiwan=u.searchParams.get('region')==='taiwan';
 if(!['earthquake','forecast'].includes(kind)||kind==='forecast'&&!locations[city])return Response.json({error:'QUERY'},{status:400,headers});
 const key=kind+city+taiwan,previous=memo.get(key),now=clock();if(previous&&now-previous.at>=0&&now-previous.at<60000)return Response.json(previous.data,{headers});
 if(active>=4)return Response.json({error:'BUSY'},{status:429,headers});active++;
 const ctrl=new AbortController(),abort=()=>ctrl.abort(),timer=setTimeout(abort,timeoutMs);request.signal.addEventListener('abort',abort,{once:true});if(request.signal.aborted)abort();
 try{
 let data;
 if(kind==='earthquake'){
 const url='https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_'+(taiwan?'week':'day')+'.geojson';
 const response=await fetcher(url,{signal:ctrl.signal,redirect:'manual'});if(!response.ok)throw Error();const raw=await response.json();
 if(!Number.isFinite(raw.metadata?.generated)||now-raw.metadata.generated>900000||raw.metadata.generated-now>300000)throw Error('STALE');
 const rows=(raw.features||[]).filter(f=>Number.isFinite(f.properties?.mag)&&Number.isFinite(f.properties?.time)&&f.properties.time<=now+300000&&now-f.properties.time<=(taiwan?7:1)*86400000&&(!taiwan||(f.geometry?.coordinates?.[0]>=119&&f.geometry.coordinates[0]<=123&&f.geometry.coordinates[1]>=21&&f.geometry.coordinates[1]<=26))).sort((a,b)=>b.properties.time-a.properties.time).slice(0,5);
 const line=f=>'規模 '+f.properties.mag+'，'+String(f.properties.place||'位置未提供').slice(0,180)+'，'+stamp(f.properties.time)+'（台灣時間）';
 data={content:(taiwan?'台灣附近最近 7 天':'全球最近 24 小時')+'的 USGS 規模 2.5 以上地震資料：\n\n'+(rows.length?rows.map(line).join('\n\n'):'這組資料中沒有符合範圍的紀錄；不代表沒有小地震或有感地震。')+'\n\n資料更新：'+stamp(raw.metadata.generated)+'。這組資料不等同中央氣象署完整地震目錄。',references:[{title:'USGS 地震公開資料',url:'https://earthquake.usgs.gov/earthquakes/map/',checkedAt:new Date(now).toISOString()}]};
 }else{
 const [latitude,longitude]=locations[city],url=new URL('https://api.open-meteo.com/v1/forecast');
 for(const[k,v]of Object.entries({latitude,longitude,daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code',forecast_days:3,timezone:'Asia/Taipei'}))url.searchParams.set(k,v);
 const response=await fetcher(url.href,{signal:ctrl.signal,redirect:'manual'});if(!response.ok)throw Error();const raw=await response.json(),d=raw.daily,today=new Date(now+28800000).toISOString().slice(0,10);
 if(d?.time?.[0]!==today)throw Error('STALE');
 const lines=d.time.slice(0,3).map((date,i)=>{const lo=d.temperature_2m_min?.[i],hi=d.temperature_2m_max?.[i],rain=d.precipitation_probability_max?.[i];if(!Number.isFinite(lo)||!Number.isFinite(hi))throw Error();return date+'：'+wx(d.weather_code?.[i])+'，'+lo+'～'+hi+'°C'+(Number.isFinite(rain)?'，降雨機率 '+rain+'%':'')+'。';});
 data={content:city+'未來三天的模式預報：\n'+lines.join('\n')+'\n\n這是 Open-Meteo 數值模式預報，並非測站即時觀測。取得時間：'+stamp(now)+'（台灣時間）。',references:[{title:'Open-Meteo 天氣資料',url:'https://open-meteo.com/',checkedAt:new Date(now).toISOString()}]};
 }
 if(memo.size>=30)memo.delete(memo.keys().next().value);memo.set(key,{at:now,data});return Response.json(data,{headers});
 }catch{return Response.json({error:'UNAVAILABLE'},{status:502,headers});}finally{clearTimeout(timer);request.signal.removeEventListener('abort',abort);active--;}
 };
}
export const liveResponse=createLiveService();
