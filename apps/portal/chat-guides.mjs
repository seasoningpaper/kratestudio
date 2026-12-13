// Reviewed starter guides: useful answers even when public search is unavailable.
// These are maintained reference material, never advertised as live retrieval.
const verified='2026-11-10T01:50:00Z';
const reply=(content,title,url)=>({content:content+'\n\n'+title,references:[{title,url,checkedAt:verified}],mode:'reference-guide'});
export function guideAnswer(input){
 const t=String(input).normalize('NFKC').trim();
 if(/intel|英特爾/i.test(t)&&/浪費沙子|waste of sand/i.test(t)&&! /最新|現在|今年/.test(t))return reply('「浪費沙子」（Waste of Sand）最常指的是 Intel 第 11 代桌面 Core 的 i7-11700K（Rocket Lake）。Gamers Nexus 在這顆處理器的評測標題中使用了這個說法。\n\n這是媒體對產品表現的批評用語，不是 Intel 官方名稱，也不表示每一款第 11 代處理器都得到同樣評價。','Gamers Nexus：i7-11700K 原始評測','https://www.youtube.com/watch?v=3n0_UcBxnpk');
 const ask=/怎麼|如何|教我|教學|入門|開始|新手|步驟|方法/;
 if(/(?:從|由)?朋友.*(?:變|到|成為|發展|進入).*曖昧|(?:怎麼|如何).*(?:曖昧|追求|追人)/.test(t)&&! /新聞|搜尋|查詢|她說|他說/.test(t))return reply('可以先增加自然的一對一相處，再逐步表達好感，觀察對方是否也願意靠近。\n\n從共同興趣開始，約一個容易拒絕的小邀請，例如：「週末想去喝咖啡，要不要一起？」\n\n聊天時多問開放式問題，也分享自己的生活；稱讚具體的特質，例如「跟你聊天很自在」，不用突然大量示愛。\n\n觀察一段時間內是否有雙向投入：對方會不會主動找你、延續話題，或在沒空時提出別的時間。單次回得快、禮貌或肢體靠近，都不能直接當成喜歡。\n\n互動舒服時，可以坦白說：「我有點想更認識你，不只當朋友，你怎麼想？」若對方拒絕或想維持朋友，就尊重答案，不用靠冷落、吃醋或反覆邀約施壓。你們現在有單獨出去過嗎？','關係中的友誼與互相理解','https://www.gottman.com/blog/f-is-for-friendship/');
 if(/手[沖冲]|V60/i.test(t)&&/咖啡|V60/i.test(t)&&ask.test(t)&&! /最新|新聞|哪裡買|價格|哪一款/.test(t)){
 const grams=Number(t.match(/(\d+(?:\.\d+)?)\s*(?:g|克|公克)/i)?.[1]||15);if(grams<=0||grams>100)return {content:'先告訴我要沖幾人份，或咖啡粉幾克；一般一杯可以從 15 克開始。'};
 const water=Math.round(grams*250/15),bloom=Math.round(grams*2);
 return reply('可以先用 V60 的一杯入門配方：咖啡粉 '+grams+' 克、總注水 '+water+' 克，粉水比約 1:16.7。這是起始參數，之後依豆子與口味調整。\n\n準備濾杯、濾紙、壺、電子秤與中度研磨咖啡。先用熱水沖濕濾紙、溫熱容器，再倒掉預熱水。\n\n放入咖啡粉，輕晃整平並歸零；先注入約 '+bloom+' 克熱水，讓粉均勻濕潤，等待約 30 秒悶蒸。\n\n由中心向外小圈慢慢注水，避免直接沖濾紙，直到總注水達 '+water+' 克；讓水自然流完後移走濾杯，輕搖咖啡再喝。\n\n若太苦，可試較粗研磨或降低水溫；若太淡或尖酸，可試稍細研磨。每次只改一個參數，比較容易找到原因。你用什麼濾杯、淺焙還是深焙？','HARIO V60 入門沖煮指南','https://www.hario.co.uk/pages/brew-guides-v60-basic');
 }
 if(/ren\s*['’]?\s*py/i.test(t)&&ask.test(t)&&/遊戲|製作|使用|入門|開始|教學/.test(t)&&! /錯誤|報錯|traceback|最新|版本|安裝失敗/i.test(t))return reply('Ren’Py 適合製作視覺小說與文字冒險遊戲。先做一段「對話＋選項」的小作品，確認能執行，再加入圖片和音樂。\n\n從官方下載 Ren’Py，解壓並執行啟動器，建立新專案，選擇語言與解析度。開啟專案的 game/script.rpy，將預設範例換成下面這段（保留縮排）：\n\ndefine x = Character("小希")\n\nlabel start:\n    x "歡迎來到我的第一個遊戲。"\n    menu:\n        "去咖啡社":\n            x "我們一起去吧！"\n        "留在教室":\n            x "那就在這裡聊聊。"\n    return\n\n回到啟動器按「啟動專案」測試。label start 是開始入口，menu 建立選項，return 結束這段流程並回主選單。\n\n基本對話正常後，把素材放進 game/images，再逐步加入 scene 背景、show 角色與 play music 音樂。發布前使用啟動器檢查腳本，再建置發行版。你想先做對話、分支，還是角色立繪？','Ren’Py 官方快速入門','https://www.renpy.org/doc/html/quickstart.html');
 if(/小[檜桧]溪/.test(t)&&/置地|廣場|商場/.test(t)&&! /今天|現在|最新|活動|優惠|停車|營業|幾點|開幕/.test(t))return reply('你說的應該是「置地生活廣場・小檜溪」，是桃園小檜溪地區的生活商場，提供購物與餐飲空間。\n\n地址：桃園市桃園區春日路 513 號。\n\n官網有樓層導覽、餐廳訂位、交通與停車資訊。這份基本資料於 2026/11/10 核對；當日營業、店家與優惠可能調整，請以官網最新公告為準。你想知道怎麼去、吃什麼，還是停車？','置地生活廣場・小檜溪官方網站','https://xiaokuaixi.landmarkplaza.com.tw/');
 return null;
}
