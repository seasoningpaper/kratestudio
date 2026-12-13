export const APPS=Object.freeze([
 {id:'youtube',title:'YouTube',category:'影音',href:'https://www.youtube.com/',external:true,image:'/images/desktop-brands/youtube.svg',color:'#080808',description:'開啟 YouTube',contain:true},
 {id:'steam',title:'Steam',category:'遊戲',href:'https://store.steampowered.com/',external:true,image:'/images/desktop-brands/steam.svg',color:'#17334c',description:'開啟 Steam 商店與收藏庫',contain:true},
 {id:'netflix',title:'Netflix',category:'影音',href:'https://www.netflix.com/',external:true,image:'/images/desktop-brands/netflix.svg',color:'#151515',description:'開啟 Netflix',contain:true},
 {id:'canva',title:'Canva',category:'創作',href:'https://www.canva.com/',external:true,image:'/images/desktop-brands/canva.png',color:'#6351d8',description:'開啟 Canva 設計工作區',contain:true},
 {id:'mcu',title:'銘傳學生資訊',category:'校園',href:'https://www.mcu.edu.tw/student/new-query/default.asp',external:true,image:'/images/desktop-brands/mcu-main.jpg',color:'#1a506c',description:'銘傳大學學生資訊系統',contain:true},
 {id:"line",title:"LINE",category:"社群",href:"https://www.line.me/tw/",external:true,wordmark:"LINE",color:"#087b35",description:"開啟LINE官方網站"},
 {id:"bahamut",title:"巴哈姆特",category:"社群",href:"https://www.gamer.com.tw/",external:true,wordmark:"巴哈",color:"#176674",description:"開啟巴哈姆特官方網站"},
 {id:"dcard",title:"Dcard",category:"社群",href:"https://www.dcard.tw/",external:true,wordmark:"Dcard",color:"#155978",description:"開啟Dcard官方網站"},
 {id:"ptt",title:"PTT",category:"社群",href:"https://www.ptt.cc/bbs/",external:true,wordmark:"PTT",color:"#232323",description:"開啟PTT官方網站"},
 {id:"shopee",title:"蝦皮購物",category:"購物",href:"https://shopee.tw/",external:true,wordmark:"蝦皮",color:"#b44026",description:"開啟蝦皮購物官方網站"},
 {id:"momo",title:"momo購物網",category:"購物",href:"https://www.momoshop.com.tw/",external:true,wordmark:"momo",color:"#9b275b",description:"開啟momo購物網官方網站"},
 {id:"pchome",title:"PChome 24h",category:"購物",href:"https://24h.pchome.com.tw/",external:true,wordmark:"PChome",color:"#922d29",description:"開啟PChome 24h官方網站"},
 {id:"thsr",title:"台灣高鐵",category:"交通",href:"https://www.thsrc.com.tw/",external:true,wordmark:"高鐵",color:"#9b4f26",description:"開啟台灣高鐵官方網站"},
 {id:"tra",title:"臺鐵",category:"交通",href:"https://www.railway.gov.tw/",external:true,wordmark:"臺鐵",color:"#244e77",description:"開啟臺鐵官方網站"},
 {id:"cwa",title:"中央氣象署",category:"資訊",href:"https://www.cwa.gov.tw/",external:true,wordmark:"氣象署",color:"#27536c",description:"開啟中央氣象署官方網站"},
 {id:"ubereats",title:"Uber Eats",category:"生活",href:"https://www.ubereats.com/tw",external:true,wordmark:"Uber Eats",color:"#255d40",description:"開啟Uber Eats官方網站"},
 {id:"foodpanda",title:"foodpanda",category:"生活",href:"https://www.foodpanda.com.tw/",external:true,wordmark:"foodpanda",color:"#a32658",description:"開啟foodpanda官方網站"},
 {id:'maker',title:'Koi Maker',category:'作品',href:'/maker/',image:'/images/krate-hero-digital-art.webp',color:'#254474',description:'把故事，做成可以遊玩的作品。'},
 {id:'works',title:'作品集',category:'作品',href:'/works/',image:'/images/krate-hero-classroom.webp',color:'#68537e',description:'故事、插畫與正在發生的想像。'},
 {id:'piano',title:'線上鋼琴',category:'工具',href:'/tools/piano/',icon:'piano',color:'#126aa4',description:'彈奏、錄製，或播放 MIDI。'},
 {id:'community',title:'社群',category:'資訊',href:'/community/',image:'/images/comic-street-068r3.webp',color:'#3e6b64',description:'看看工作室最近在做什麼。'},
 {id:'news',title:'即時新聞',category:'資訊',href:'/live-news/',image:'/images/tool-icons-062/10-news-256.png',color:'#285d8c',description:'閱讀最新消息。',contain:true},
 {id:'weather',title:'即時氣象',category:'工具',href:'/tools/weather/',image:'/images/tool-icons-062/08-weather-256.png',color:'#39779b',description:'各地天氣與預報。',contain:true},
 {id:'keyboard',title:'鍵盤測試',category:'工具',href:'/tools/keyboard-test/',icon:'keyboard',color:'#52618c',description:'測試鍵盤與多鍵輸入。'},
 {id:'timer',title:'計時器',category:'工具',href:'/tools/timer/',image:'/images/tool-icons-062/09-timer-256.png',color:'#a35335',description:'讓每一段專注都有節奏。',contain:true},
 {id:'notes',title:'記事本',category:'工具',icon:'notes',color:'#807044',description:'留下你的點子。'},
 {id:'tools',title:'工具箱',category:'工具',href:'/tools/',icon:'apps',color:'#256d60',description:'尋找更多日常小工具。'},
 {id:'about',title:'關於工作室',category:'資訊',href:'/about/',image:'/images/krate-hero-profile.webp',color:'#555c82',description:'認識 Krate Studio。'},
 {id:'contact',title:'聯絡',category:'資訊',href:'/contact/',icon:'mail',color:'#66617c',description:'聯絡工作室與回報問題。'},
]);
export const DEFAULT_PINS=['youtube','steam','netflix','canva','mcu','weather'];
export const ACCENTS={'green':'#107c10','blue':'#0078d4','purple':'#744da9','pink':'#b63c78'};
const ids=new Set(APPS.map(app=>app.id));
const cleanIds=value=>Array.isArray(value)?[...new Set(value.filter(id=>ids.has(id)))].slice(0,APPS.length):[];
export function cleanDashboard(value={}){
 if(!value||typeof value!=='object')value={};
 return{pinRevision:2,pins:Array.isArray(value.pins)?cleanIds(value.pins):[...DEFAULT_PINS],recent:cleanIds(value.recent).slice(0,8),wide:cleanIds(value.wide),name:typeof value.name==='string'?value.name.replaceAll('\u30fb',' ').trim().slice(0,24)||'Krate Studio':'Krate Studio',accent:Object.hasOwn(ACCENTS,value.accent)?value.accent:'green',background:['plain','stars','street'].includes(value.background)?value.background:'plain',sound:value.sound===true,motion:value.motion!==false,compact:value.compact===true,notes:typeof value.notes==='string'?value.notes.slice(0,20000):'',notifications:Array.isArray(value.notifications)?value.notifications.filter(x=>x&&typeof x.text==='string').slice(0,20).map(x=>({text:x.text.slice(0,120)})):[]};
}
export function movePin(pins,id,index){const next=pins.filter(x=>x!==id);if(!pins.includes(id))return pins.slice();next.splice(Math.max(0,Math.min(next.length,index)),0,id);return next;}
export function searchApps(query='',category='全部',sort='name',recent=[]){const q=query.trim().toLocaleLowerCase();const list=APPS.filter(a=>(category==='全部'||a.category===category)&&[a.title,a.description,a.id].some(s=>s.toLocaleLowerCase().includes(q)));return list.sort(sort==='recent'?(a,b)=>(recent.includes(a.id)?recent.indexOf(a.id):99)-(recent.includes(b.id)?recent.indexOf(b.id):99):(a,b)=>a.title.localeCompare(b.title,'zh-TW'));}
export function spatialTarget(current,candidates,direction){const vertical=direction==='up'||direction==='down',sign=direction==='left'||direction==='up'?-1:1,cx=current.x+current.width/2,cy=current.y+current.height/2;let best=null,score=Infinity;for(const candidate of candidates){const r=candidate.rect,dx=r.x+r.width/2-cx,dy=r.y+r.height/2-cy,forward=(vertical?dy:dx)*sign,side=Math.abs(vertical?dx:dy);if(forward<=1)continue;const overlap=vertical?(r.x<current.x+current.width&&r.x+r.width>current.x):(r.y<current.y+current.height&&r.y+r.height>current.y);const value=forward+side*(overlap?2:5);if(value<score){score=value;best=candidate.element;}}return best;}
export function gamepadActions(pad){if(!pad||pad.mapping!=='standard')return[];const down=i=>pad.buttons[i]?.pressed===true,axes=pad.axes||[],actions=[];if(down(14)||axes[0]<-.55)actions.push('left');else if(down(15)||axes[0]>.55)actions.push('right');else if(down(12)||axes[1]<-.55)actions.push('up');else if(down(13)||axes[1]>.55)actions.push('down');for(const [index,action]of [[0,'select'],[1,'back'],[2,'context'],[3,'search'],[4,'previous'],[5,'next'],[6,'home'],[7,'pins'],[8,'guide'],[9,'context'],[16,'guide']])if(down(index))actions.push(action);return[...new Set(actions)];}

export function migrateDashboard(value){const state=cleanDashboard(value);if(value?.pinRevision!==2){state.pins=[...DEFAULT_PINS];state.wide=[];}return state;}

export function youtubeEmbed(value){try{const url=new URL(value),host=url.hostname.toLowerCase();if(url.protocol!=='https:'||!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(host))return null;const parts=url.pathname.split('/').filter(Boolean),id=host==='youtu.be'?parts[0]:['embed','shorts','live'].includes(parts[0])?parts[1]:url.searchParams.get('v'),list=url.searchParams.get('list');if(id&&/^[\w-]{11}$/.test(id))return'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0';if(list&&/^[\w-]{10,100}$/.test(list))return'https://www.youtube-nocookie.com/embed/videoseries?list='+encodeURIComponent(list);return null;}catch{return null;}}
