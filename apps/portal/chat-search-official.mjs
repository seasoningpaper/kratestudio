import {newsText} from './news-core.mjs';
// Fixed official data endpoint; never a user-supplied fetch URL.
export async function officialTravelRows(query,read){
 if(!/^桃園(?:市)?(?:的)?(?:旅遊|景點|觀光)(?:推薦的?|景點|旅遊|一日遊|有哪些|哪裡好玩|介紹|行程|\s|[？?])*$/.test(query)||/今天|現在|營業|門票|價格|開放|即時|停車|活動/.test(query))return null;
 const data=JSON.parse(await read('https://travel.tycg.gov.tw/open-api/zh-tw/Travel/Attraction?page=1',{headers:{Accept:'application/json'}}));
 const rows=[];
 for(const item of (Array.isArray(data?.Infos?.Info)?data.Infos.Info:[])){
  const title=newsText(item.Name),description=newsText(item.Description);let url;
  try{url=new URL(String(item.TYWebsite).startsWith('https://')?item.TYWebsite:'https://'+item.TYWebsite);if(url.hostname!=='travel.tycg.gov.tw'||!/^\/zh-tw\/travel\/attraction\/\d+$/.test(url.pathname)||url.username||url.password||url.port)continue;}catch{continue;}
  if(!title||description.length<6)continue;
  rows.push({title,summary:title+'（'+newsText(item.District)+'）：'+description,url:url.href});if(rows.length===3)break;
 }
 if(!rows.length)throw Error('NO_RESULTS');return rows;
}
