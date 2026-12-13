(() => {
  if (window.top !== window || location.pathname === '/chat/') return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'krate.homeMascot.dismissed';
  try { if (sessionStorage.getItem(storageKey) === '1') return; } catch {}

  const replies = {
    welcome: ['smile', [
      'Ciallo～你來啦！(∠・ω< )⌒☆',
      '嗨，今天想把時間花在哪裡？',
      '來啦！剛好我也想找人說說話。',
      '我給你留了一個靠窗的位置。',
      '今天的招呼要不要換成「吃飽了嗎」？',
      '我剛泡好茶，差點忘了喝。',
      '歡迎！隨便逛，迷路了也算探險。',
      '欸，見到你我突然有精神了 (・ω・)ノ',
    ]],
    title: ['smile', [
      '「慢慢做出來」這句，我很喜歡。',
      '我喜歡把想到的小事先寫在紙上。',
      '有些點子放一晚，隔天就長大了。',
      '我今天的計畫是先完成一件小事。',
      '做喜歡的東西，常常會忘記看時間。',
      '如果靈感有聲音，我猜是翻頁聲。',
      '我也有一本寫到一半的筆記，嘿嘿。',
      '明天再繼續，也是一種進度呀。',
    ]],
    profile: ['curious', [
      '手機一亮，我就忍不住想看是誰。',
      '角色的小習慣，通常比生日還好記。',
      '你覺得她的手機桌布會是什麼？',
      '如果她回一個貼圖，你猜會是哪個？',
      '我常常打完一句話，又全部刪掉。',
      '同一句「嗯」，加句號感覺就變了。',
      '聊天最有趣的地方，是有時候會聊歪。',
      '我的個人資料可能只會寫：很愛發呆。',
    ]],
    art: ['heart', [
      '那個藍紫色好好看 (*´▽`*)',
      '要是有這色的筆，我一定會買兩支。',
      '畫到一半手髒髒的，是我最常發生的事。',
      '我會把最喜歡的顏色留到最後用。',
      '有時候草稿反而比成品有精神。',
      '我一開始說只畫五分鐘，通常都不算數。',
      '這種光，讓我想起放學後的天空。',
      '好想把這個顏色偷偷夾進筆記本。',
    ]],
    story: ['heart', [
      '這種教室，放學後一定很安靜。',
      '如果是我，我會選靠窗倒數第二排。',
      '雪莉是不是也會假裝在看窗外？',
      '有時一句「等一下」，就能開一整篇故事。',
      '我想聽聽下課後她們會聊什麼。',
      '我喜歡那種翻完還想多坐一下的故事。',
      '窗邊的櫻花比我想像的還熱鬧。',
      '要是故事能暫停，我會在這一幕多待一會。',
    ]],
    tools: ['wink', [
      '先挑一個玩吧，順序隨你。',
      '有些小工具，用過一次就會記住。',
      '我最容易在輪盤上多轉一次。',
      '待辦很多的時候，我會先開計時器。',
      '突然想知道東京現在幾點了。',
      '能一鍵做完的事，我才不要算兩遍。',
      '今天有哪件小事想偷個懶嗎？',
      '我把常用的幾樣都放在這一區啦。',
    ]],
    tool: ['wink', [
      '「{name}」這個，我也想玩一下。',
      '我常常試了一下，就忘記原本要做什麼。',
      '先試個最簡單的看看吧。',
      '喔，「{name}」！今天剛好用得上嗎？',
      '我會先亂按一次，再回去看說明。',
      '如果順手的話，下次還可以回來用。',
      '小工具偶爾也能拿來做點奇怪的事。',
      '來，這次換你操作，我在旁邊看。',
    ]],
    news: ['curious', [
      '我有時候會把一則消息留到喝茶時再讀。',
      '有些標題看完，會想點進去弄清楚。',
      '不知道今天會讀到什麼有趣的事。',
      '看完一篇就夠了，剩下的等有空再看。',
      '有時候一則新聞就會變成聊天題目。',
      '我先把茶放旁邊，免得看到一半打翻。',
      '遇到好奇的事，我會多看一眼。',
      '想換個心情的話，也可以先去別區逛逛。',
    ]],
    works: ['squint', [
      '我挑作品的標準，有時只是封面好看。',
      '如果今天只讀一篇，你會挑哪一篇？',
      '遇到喜歡的畫面，我會默默多看三秒。',
      '我想看那種開頭很普通、後來很意外的故事。',
      '我有點想挑個名字最奇怪的來看。',
      '選不出來的時候，我就看左邊第一個。',
      '看到有趣的作品，會讓我也想做點東西。',
      '哪一張最有午後的感覺呀？',
    ]],
    create: ['smile', [
      '寫不出第一句，就先寫一句「喂」。',
      '我會先想像角色怎麼講話，再幫她取名。',
      '對白刪到最後，常常只剩一個「嗯」。',
      '做分支最有趣的是：不選那條也想知道結局。',
      '先做一幕就好，我們可以晚點再加。',
      '能按下預覽的那一刻，我都特別開心。',
      '寫到卡住的時候，起來倒杯水也行。',
      '今天如果只有一句對白，那也算開頭。',
    ]],
    nav: ['neutral', [
      '下一站是「{name}」嗎？',
      '慢慢挑，我又沒在計時。',
      '我陪你走，你決定去哪。',
      '原來「{name}」在這裡呀。',
      '逛一圈再回來也行。',
      '每個入口看一眼，這樣也算逛過了吧？',
      '我剛剛差點忘了自己本來要去哪。',
      '想好了就走，不用等我 (・ω・)ノ',
    ]],
    down: ['wink', [
      '往下還有小工具和故事喔。',
      '好，我們下去看看。',
      '往下走就有小工具啦 (・ω・)ノ',
      '還有下一區！我以為你要回家了。',
      '我對下面那幾個故事有點好奇。',
      '往下也可以用滾輪，慢慢來就好。',
      '想不想看看下面有什麼？',
      '下一站我就不亂指路啦，跟著箭頭走。',
    ]],
    page: ['rest', [
      '慢慢來，我就在旁邊。',
      '喔，原來「{name}」是長這樣呀。',
      '有時候什麼都不急，反而逛得更開心。',
      '我先在旁邊待著 (˘ω˘)',
      '我突然想喝杯冰的，你呢？',
      '看到有趣的地方，我會忍不住多留一下。',
      '我先伸個懶腰，你忙你的。',
      '今天就照自己的速度來吧。',
    ]],
    hello: ['pout', [
      '欸，你是在看我嗎？(｡>﹏<｡)',
      '我剛想偷偷打哈欠，被你發現了。',
      '我這個位置看得到窗外喔。大概。',
      '累了就休息，我很擅長這件事。',
      '這麼近！我頭髮有沒有亂？',
      '嘿。……我只是想再打一次招呼。',
      '我有時候會忘記自己說到哪裡。',
      '看夠了嗎？那、那再看一下也可以。',
    ]],
  };
  // Context comes from the current tool or visible article, rather than a generic hover greeting.
  const toolHints = {
    '線上時鐘':['讓螢幕替你顯示時間，想看得遠一點可以試試全螢幕。','看時間不用自己更新頁面。'],
    '計分板':['加錯分不用重算，這裡可以復原上一筆。','開始下一局前，記得把比分重設。'],
    '文字比對':['把修改前後的文字各貼一邊，就能找出差異。','找漏字或改稿時，比一行一行盯著看省力。'],
    '時區轉換':['約海外朋友之前，先確認日期有沒有跨到隔天。','夏令時間會讓時差改變，選日期時也要一起確認。'],
    '輪盤':['把選項填好再轉，今晚吃什麼也可以交給它。','選項不用只填人名，待辦的順序也能抽。'],
    '翻譯':['貼上一小段試試，再選要翻譯的語言。','專有名詞和人名，翻完還是值得核對一下。'],
    '酷文字產生器':['換字型後可以直接複製，用在暱稱也很適合。','特殊文字在不同裝置上，外觀可能有一點差別。'],
    '即時氣象':['先選縣市就能看，不必開定位。','看觀測時間，才知道這筆氣溫是哪個時候量的。'],
    '計時器':['先設一小段專心時間，開始後可以暫停。','想重新來一輪，就按重設。'],
    '即時新聞':['點標題能看內文，也可以切換成清單排列。','先看發布時間，再決定要不要追後續。'],
    '宇通聲音模擬器':['戴耳機試試，轉速改變時聲音也會跟著變。','先把音量調小，再慢慢聽不同操作的變化。'],
    'QR Code 產生器':['填入網址後可以下載 QR Code，再用手機試掃。','印出來之前先掃一次，確認連到正確的地方。'],
    '抽籤':['一行放一個名字，重複抽取也可以自行決定。','把晚餐候選各放一行，也能拿來解決選擇困難。'],
    '日期差計算':['要不要算進結束那一天，結果會差一天。','兩個日期選好，就不用再翻月曆數格子。'],
    '匯率轉換':['幣別可以直接互換，不必把金額重新輸入。','換算是參考值，實際交易還要看銀行報價與費用。'],
    'BMI 計算':['身高用公分、體重用公斤，別把單位填反了。','BMI 是比例計算，不能單靠它判斷個人的健康。'],
    '密碼隨機產生器':['長度和字元可以選，產生後記得妥善保存。','容易看混的字元可以排除，手動輸入比較方便。'],
    'Selection Sort 模擬器':['一步一步看，會發現它每輪都在找最小值。','改成自動播放，就能觀察交換與已排序區段。'],
  };
  function contextReply(event,name){
    if(event==='article'){
      const card=current||document.querySelector('.news-reader');
      const excerpt=card?.querySelector('.live-news-excerpt,.news-reader-summary')?.textContent.trim();
      const time=card?.querySelector('time')?.textContent.trim();
      const lines=[];
      if(excerpt&&!/正在讀取|暫時無法|未提供摘要/.test(excerpt))lines.push('這則簡介提到：'+excerpt.split(/[。！？]/)[0].slice(0,72)+'。');
      if(time)lines.push('發布時間是'+time+'，想追這件事可以先點開原文。');
      if(lines.length)return ['curious',lines];
    }
    if(event==='tool'){
      const title=Object.keys(toolHints).find(t=>name===t);
      if(title)return ['curious',toolHints[title]];
    }
    if(event==='page'&&location.pathname==='/tools/'||event==='tools'){
      const query=document.querySelector('#tool-search')?.value.trim();
      const count=[...document.querySelectorAll('.tool-directory .tool-row')].filter(e=>!e.hidden).length;
      if(query)return ['curious',count?['「'+query+'」找到 '+count+' 個工具，點圖示就可以打開。']:['沒有符合「'+query+'」的工具，試試縮短關鍵字。']];
      return ['wink',['需要看時間、改文字，還是做點程式練習？這裡分好了四區。','想找特定工具，直接在上面的搜尋框打名字就好。','共有 '+(count||18)+' 個工具。今天想先處理哪件事？','不必照順序開，挑你現在用得上的就行。']];
    }
    return null;
  }
  const targets = [
    ['.krate-mascot-figure', 'hello'],
    ['.site-header .nav a', 'nav'],
    ['.hero-scroll-cue', 'down'],
    ['.hero-actions a, .home-tools .section-link', 'tools'],
    ['.hero-collage-main', 'profile'],
    ['.hero-collage-detail-left', 'art'],
    ['.hero-collage-detail-right', 'story'],
    ['.hero-copy', 'title'],
    ['.home-tool-links > a, .tool-directory a', 'tool'],
    ['.news-reader, .live-news-item, .news-row', 'article'],
    ['.home-live-news, .home-news-list, .home-news-heading, .live-news, .news-reader, .news-row', 'news'],
    ['.showcase, [data-work]', 'works'],
    ['#create-steps', 'create'],
    ['main, #main, .workspace', 'page'],
  ];

  const page = document.querySelector('h1')?.textContent.trim() || document.title.split('|')[0].trim();
  const gestures = {
    smile: 'translateY(4px) rotate(-2deg)',
    curious: 'rotate(-6deg)',
    heart: 'translateY(-7px) scale(1.025)',
    wink: 'rotate(4deg) translateY(-3px)',
    squint: 'translateY(-9px)',
    neutral: 'rotate(2deg)',
    rest: 'translateY(3px)',
    pout: 'rotate(-4deg) translateX(-3px)',
  };
  // Shuffle each context before repeating; retain remaining lines across page visits.
  const bags = new Map();
  try { for (const [key,bag] of JSON.parse(sessionStorage.getItem('krate.mascot.bags') || '[]')) if(Array.isArray(bag)) bags.set(key,bag); } catch {}
  let recent=[];
  try {const saved=JSON.parse(sessionStorage.getItem('krate.mascot.recent')||'[]');if(Array.isArray(saved))recent=saved.filter(x=>typeof x==='string').slice(-12);} catch {}
  const articleLines = [
    '你在看「{name}」呀。哪個地方讓你停下來了？',
    '「{name}」這個標題，我也會想點進去看看。',
    '先慢慢讀「{name}」，我陪你看 (・ω・)ノ',
    '看完「{name}」，有想聊的地方可以點我喔。',
    '這篇是「{name}」。只看標題還不夠，我們再看看內文吧。',
    '「{name}」嗎？我想先弄清楚事情的前後。',
    '你選了「{name}」！是剛好感興趣的話題嗎？',
    '讀「{name}」的時候，也可以留意一下來源跟發稿時間。',
    '「{name}」裡有哪一句，讓你想多看一次？',
    '我也在看「{name}」。想聊聊的話，我在這裡。',
    '「{name}」先讀到這裡也沒關係，不急著往下一篇走。',
    '「{name}」呀。有時候一篇文章，就能打開一個新話題。',
  ];
  replies.article = ['curious', articleLines];
  function choose(key, lines) {
    let bag=(bags.get(key)||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<lines.length);
    if(!bag.length) { bag=lines.map((_,i)=>i);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];} }
    let index=bag.findIndex(i=>!recent.includes(lines[i]));if(index<0)index=bag.findIndex(i=>lines[i]!==recent.at(-1));if(index<0)index=0;
    const pick=bag.splice(index,1)[0];bags.set(key,bag);recent.push(lines[pick]);if(recent.length>12)recent.shift();
    try {sessionStorage.setItem('krate.mascot.bags',JSON.stringify([...bags]));sessionStorage.setItem('krate.mascot.recent',JSON.stringify(recent));} catch {}
    return lines[pick];
  }
  function articleTitle(hit) {
    return (hit?.querySelector('h1,h2,h3')?.textContent || document.querySelector('.news-reader-title')?.textContent || '').trim().slice(0,48);
  }
  let mascot, image, bubble, fullLine, typedLine, close, listeners, current, pending, motion, typing;
  let finger, articleObserver;

  function typeLine(text) {
    clearTimeout(typing);
    fullLine.textContent = text;
    if (bubble.hidden) return;
    if (reducedMotion.matches) {
      typedLine.textContent = text;
      return;
    }
    const letters = Array.from(text);
    const batch = Math.ceil(letters.length / 8);
    let end = 0;
    function reveal() {
      end += batch;
      typedLine.textContent = letters.slice(0, end).join('');
      if (end < letters.length) typing = setTimeout(reveal, 22);
    }
    reveal();
  }

  function reply(event, name, interactive = false) {
    if(faceLocked||dragState||falling)return;
    const serious=event==='article'&&/地震|颱風|罹難|死亡|受傷|戰爭|空襲|災|失聯|火警|事故/.test(name);
    let [face, lines] = contextReply(event,name)||replies[event];
    if(serious){face='rest';lines=[
      '「{name}」這則報導，讀起來心裡會有點沉。我陪你慢慢看。',
      '你在讀「{name}」。我們先看已確認的資訊，也留意後續更新。',
      '關於「{name}」，我想先多了解前後文，再談自己的想法。',
      '「{name}」裡如果有安全資訊，記得以官方公告為準。',
      '讀「{name}」覺得有點累的話，也可以暫時休息一下。',
      '「{name}」呀。這類消息我會讀慢一點，確認時間和來源。',
    ];}
    const line = choose(serious?'article-serious':event==='tool'?'tool:'+name:event,lines);
    const src = '/images/mascot/' + face + '.webp';
    if (image.getAttribute('src') !== src) image.src = src;
    typeLine(line.replaceAll('{name}', () => name));
    if (interactive && !reducedMotion.matches) {
      motion?.cancel();
      motion = image.animate?.(
        [{transform:'none'}, {transform:gestures[face]}, {transform:'none'}],
        {duration:360, easing:'ease-in-out'},
      );
    }
  }

  function inspect(event) {
    if(dragState||falling||faceLocked)return;
    const target = event.target;
    if (!(target instanceof Element) || close.contains(target)) return;
    if (event.type === 'pointerout' && event.relatedTarget instanceof Element) return;
    if ((event.type === 'pointerover' || event.type === 'pointerout') && (event.pointerType !== 'mouse'||!matchMedia('(hover:hover) and (pointer:fine)').matches)) return;
    const match = event.type === 'pointerout' ? null : targets.find(([selector]) => target.closest(selector));
    const hit = match ? target.closest(match[0]) : null;
    if (hit === current && event.type !== 'pointerup') return;
    current = hit;
    clearTimeout(pending);
    if (!match) return;
    // Moving into blank page space should not overwrite a useful contextual reply.
    if(match[1]==='page'&&event.type==='pointerover'&&image?.getAttribute('src'))return;
    const [, key] = match;
    const name = key === 'article' ? articleTitle(hit) : key === 'page' ? page
      : key === 'nav' ? hit.textContent.trim()
      : key === 'tool' ? (hit.querySelector('h2,h3')?.textContent.trim() || hit.textContent.trim())
      : '';
    if(key==='article'&&!name)return;
    pending = setTimeout(() => reply(key, name, true), 350);
  }

  function unmount() {
    stopFall();stopSway();clearTimeout(faceTimer);clearTimeout(clickTimer);dragState=null;faceLocked=false;
    clearTimeout(pending);
    clearTimeout(typing);
    motion?.cancel();
    motion = null;
    listeners?.abort();
    articleObserver?.disconnect();
    finger = null;
    mascot?.remove();
    mascot = image = bubble = fullLine = typedLine = close = current = null;
  }

  replies.landing=['pout',[
    '哼，剛剛那一下我可記住了。',
    '放我下來之前，可以先說一聲嗎？',
    '欸！我的頭髮都被風吹亂了。',
    '我又不是吊飾，不要晃來晃去啦。',
    '站穩了……等一下，讓我整理裙子。',
    '剛剛明明還好好的，怎麼突然就飛起來了！',
    '下次輕輕放，好不好？就一點點輕。',
    '哼，這次要一杯奶茶才哄得好。',
    '你是不是把我當成桌面上的檔案在拖？',
    '我有腳，可以自己走過去的。',
    '著陸成功。可是我還沒有原諒你喔。',
    '先不跟你說話了……好啦，只生氣三秒。',
    '差點以為今天要改行當飛行員了。',
    '這個位置還不錯，但剛剛太突然了啦。',
    '等一下！我剛剛是不是離地板很遠？',
    '好了好了，我站在這裡就是了。',
    '剛才那個轉彎，我的蝴蝶結差點跟不上。',
    '等我數到三再放嘛，我還沒準備好。',
    '我宣布，今天的飛行課到此結束。',
    '你看，我連站的位置都幫你換好了。',
    '你拖得這麼順，是不是平常很常整理桌面？',
    '腳終於碰到地板了，這樣踏實多了。',
    '不要笑，我剛才只是閉眼確認風向。',
    '我的瀏海還好嗎？先幫我看一下。',
    '又換位置啦？這次窗邊的風比較涼。',
    '我好像知道洗衣機裡的襪子是什麼感覺了。',
    '先停一下，讓我的頭髮安靜下來。',
    '你是不是正在找一個我擋不到的位置？',
    '平安抵達！但我要先瞪你一下。',
    '我的鞋子都還沒站穩，先不要再抓啦。',
    '下次搬家可不可以走地板就好？',
    '飛了一圈，還是地面最舒服。',
  ]];

  // Drag the existing character; its bubble follows, and it falls back to the floor.
  let dragState=null,fallFrame=null,faceTimer=null,clickTimer=null,falling=false,faceLocked=false,suppressClick=false;
  let offsetX=0,offsetY=0,restoreFace='';
  let mobileFall=null;
  let swayFrame=null,swayAngle=0,swaySpeed=0,dragSpeed=0;
  function stopSway(){if(swayFrame!==null)cancelAnimationFrame(swayFrame);swayFrame=null;swayAngle=swaySpeed=dragSpeed=0;mascot?.style.setProperty('--mascot-tilt','0deg');}
  function startSway(){
    if(reducedMotion.matches||swayFrame!==null)return;let previous=null;
    function sway(now){if(!mascot)return;const dt=previous===null?1/60:Math.min((now-previous)/1000,.032);previous=now;
      dragSpeed*=Math.exp(-5*dt);const target=dragState?bounded(dragSpeed*.018,-16,16):0;
      swaySpeed+=((target-swayAngle)*70-swaySpeed*12)*dt;swayAngle=bounded(swayAngle+swaySpeed*dt,-19,19);
      mascot.style.setProperty('--mascot-tilt',swayAngle.toFixed(3)+'deg');
      if(!dragState&&!falling&&Math.abs(swayAngle)<.05&&Math.abs(swaySpeed)<.1){stopSway();return;}swayFrame=requestAnimationFrame(sway);
    }swayFrame=requestAnimationFrame(sway);
  }
  function place(x,y){offsetX=x;offsetY=y;mascot?.style.setProperty('--mascot-x',x+'px');mascot?.style.setProperty('--mascot-y',y+'px');}
  function limits(){const r=mascot.querySelector('.krate-mascot-figure').getBoundingClientRect();const left=r.left-offsetX,top=r.top-offsetY;return {minX:8-left,maxX:Math.max(8-left,innerWidth-left-mascot.getBoundingClientRect().width-8),minY:Math.min(0,8-top)};}
  const bounded=(value,min,max)=>Math.max(min,Math.min(max,value));
  function stopFall(preservePosition=false){
    if(mobileFall){
      const { animation, startY, duration } = mobileFall;
      const progress = bounded((animation.currentTime ?? 0) / duration, 0, 1);
      mobileFall = null;
      animation.cancel();
      if(preservePosition)place(offsetX,startY*(1-progress*progress));
    }
    if(fallFrame!==null)cancelAnimationFrame(fallFrame);
    fallFrame=null;
    falling=false;
  }
  function startMobileFall(){
    const startY=offsetY;
    const duration=1000*Math.sqrt(-2*startY/2300);
    const transform=y=>'translate3d('+offsetX+'px,'+y+'px,0)';
    // One transform animation lets the compositor sample the fall at its own cadence.
    const animation=mascot.animate([
      {transform:transform(startY),easing:'cubic-bezier(0.333333,0,0.666667,0.333333)'},
      {transform:transform(0)},
    ],{duration,fill:'both'});
    mobileFall={animation,startY,duration,viewportWidth:innerWidth};
    animation.onfinish=()=>{if(mobileFall?.animation===animation)settle(true);};
  }
  function settle(landed=false){
    stopFall();dragState=null;if(!mascot)return;mascot.classList.remove('is-grabbed','is-dragging','is-falling');
    const bounds=limits();place(bounded(offsetX,bounds.minX,bounds.maxX),0);
    if(landed){mascot.classList.add('has-landed');faceLocked=true;image.src='/images/mascot/pout.webp';typeLine(choose('landing',replies.landing[1]));}
    clearTimeout(faceTimer);faceTimer=setTimeout(()=>{faceLocked=false;if(image&&restoreFace)image.src=restoreFace;},landed?3000:650);
  }
  function drop(pointerType){
    if(!mascot)return;dragState=null;mascot.classList.remove('is-grabbed','is-dragging');mascot.classList.add('is-falling');
    faceLocked=true;image.src='/images/mascot/squint.webp';stopFall();
    if(reducedMotion.matches||offsetY>=0){settle(true);return;}
    falling=true;
    if((pointerType==='touch'||pointerType==='pen')&&typeof mascot.animate==='function'){
      startMobileFall();
      return;
    }
    let previous=null,velocity=0;
    function frame(now){if(!mascot||!falling)return;const dt=previous===null?0:Math.min((now-previous)/1000,.04);previous=now;velocity+=2300*dt;const y=Math.min(0,offsetY+velocity*dt);place(offsetX,y);if(y>=0)settle(true);else fallFrame=requestAnimationFrame(frame);}
    fallFrame=requestAnimationFrame(frame);
  }
  function installDrag(options){
    const figure=mascot.querySelector('.krate-mascot-figure');
    if (location.pathname !== '/') {
      new Image().src='/images/mascot/squint.webp';
      new Image().src='/images/mascot/pout.webp';
    }
    figure.addEventListener('pointerdown',event=>{
      if(event.button!==0||event.isPrimary===false||event.target.closest('.krate-mascot-close,.krate-mascot-chat-mobile'))return;
      stopFall(true);mascot.classList.remove('is-falling');mascot.classList.add('is-grabbed');clearTimeout(faceTimer);clearTimeout(pending);motion?.cancel();
      if(!faceLocked)restoreFace=image.getAttribute('src');faceLocked=true;
      dragState={id:event.pointerId,x:event.clientX,y:event.clientY,fromX:offsetX,fromY:offsetY,moved:false,lastX:event.clientX,lastTime:event.timeStamp,target:event.target,pointerType:event.pointerType,viewportWidth:innerWidth};
      figure.setPointerCapture?.(event.pointerId);
    },{...options,passive:false});
    window.addEventListener('pointermove',event=>{
      const d=dragState;if(!d||d.id!==event.pointerId)return;
      const dx=event.clientX-d.x,dy=event.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<5)return;
      const elapsed=Math.max(.008,(event.timeStamp-d.lastTime)/1000);dragSpeed=bounded((event.clientX-d.lastX)/elapsed,-1100,1100);d.lastX=event.clientX;d.lastTime=event.timeStamp;
      if(!d.moved)figure.setPointerCapture?.(event.pointerId);d.moved=true;startSway();mascot.classList.add('is-dragging');const b=limits();place(bounded(d.fromX+dx,b.minX,b.maxX),bounded(d.fromY+dy,b.minY,0));event.preventDefault();
    },{...options,passive:false});
    function release(event){const d=dragState;if(!d||d.id!==event.pointerId)return;
      dragState=null;if(figure.hasPointerCapture?.(event.pointerId))figure.releasePointerCapture(event.pointerId);
      if(d.moved){suppressClick=true;clearTimeout(clickTimer);clickTimer=setTimeout(()=>{suppressClick=false;},700);drop(d.pointerType);}
      else{mascot.classList.remove('is-grabbed');faceLocked=false;if(offsetY<0)drop(d.pointerType);}
    }
    window.addEventListener('pointerup',release,options);window.addEventListener('pointercancel',release,options);figure.addEventListener('lostpointercapture',release,options);
    figure.addEventListener('dragstart',event=>event.preventDefault(),options);
    figure.addEventListener('click',event=>{if(suppressClick&&!event.target.closest('.krate-mascot-close')){event.preventDefault();event.stopImmediatePropagation();suppressClick=false;}},{...options,capture:true});
    window.addEventListener('blur',()=>{if(dragState)drop(dragState.pointerType);},options);
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&(dragState||falling))settle();},options);
    window.addEventListener('resize',()=>{if(mobileFall?.viewportWidth===innerWidth||dragState&&(dragState.pointerType==='touch'||dragState.pointerType==='pen')&&innerWidth===dragState.viewportWidth)return;if(offsetX||offsetY||dragState||falling){settle();stopSway();}},options);
    reducedMotion.addEventListener?.('change',()=>{if(reducedMotion.matches){if(dragState||falling)settle();stopSway();}},options);
  }

  function mount() {
    if (mascot) return;
    const template = document.createElement('template');
    template.innerHTML = '<aside class="krate-mascot" aria-label="網站小夥伴"><div class="krate-mascot-figure"><img alt="" width="288" height="360" draggable="false"><a class="krate-mascot-chat-link" href="/chat/" aria-label="和小希聊天" tabindex="-1" aria-hidden="true"></a><a class="krate-mascot-chat-mobile" href="/chat/">和小希聊天</a><button class="krate-mascot-show" type="button" aria-label="顯示小夥伴對話" aria-controls="krate-mascot-dialogue" aria-expanded="false"></button><button class="krate-mascot-close" type="button" aria-label="關閉小夥伴"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button></div><button class="krate-mascot-line" id="krate-mascot-dialogue" hidden type="button" aria-label="收起小夥伴對話" aria-describedby="krate-mascot-text"><span class="krate-mascot-full" id="krate-mascot-text"></span><span aria-hidden="true"></span><svg class="krate-mascot-tail" viewBox="0 0 24 26" aria-hidden="true"><rect x="22.5" y="8" width="2" height="15" fill="#fff" stroke="none"/><path d="M23 8C13 8 6 5 2 1C1 14 11 23 23 23"/></svg></button></aside>';
    mascot = template.content.firstElementChild;
    image = mascot.querySelector('img');
    bubble = mascot.querySelector('.krate-mascot-line');
    [fullLine, typedLine] = bubble.children;
    close = mascot.querySelector('.krate-mascot-close');
    const show = mascot.querySelector('.krate-mascot-show');
    document.body.append(mascot);
    const reader = document.querySelector('[data-news-reader]') || (location.pathname.startsWith('/news/') && document.querySelector('.article-links') ? document.querySelector('main') : null);
    const announceArticle = () => {const name=articleTitle(reader);if(!name)return false;reply('article',name);return true;};
    if(reader&&!announceArticle()) {
      reply('news','');
      articleObserver=new MutationObserver(()=>{if(announceArticle())articleObserver.disconnect();});
      articleObserver.observe(reader,{childList:true,subtree:true});
    } else if(!reader) reply(location.pathname === '/' ? 'welcome' : toolHints[page] ? 'tool' : 'page', page);
    listeners = new AbortController();
    const options = { signal: listeners.signal };
    installDrag(options);
    document.addEventListener('click', event => {
      if (!matchMedia('(max-width:760px)').matches) return;
      const onFigure = event.target instanceof Element && event.target.closest('.krate-mascot-figure');
      mascot.classList.toggle('is-close-visible', Boolean(onFigure));
    }, options);
    document.addEventListener('pointerover', inspect, options);
    document.addEventListener('pointerout', inspect, options);
    document.addEventListener('focusin', inspect, options);
    document.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        finger = {id:event.pointerId, x:event.clientX, y:event.clientY};
      }
    }, options);
    document.addEventListener('pointercancel', () => { finger = null; }, options);
    document.addEventListener('pointerup', event => {
      const start = finger;
      if (!start || start.id !== event.pointerId) return;
      finger = null;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
      inspect(event);
    }, options);
    function setDialogue(open) {
      bubble.hidden = !open;
      show.setAttribute('aria-expanded', String(open));
      show.setAttribute('aria-label', open ? '收起小夥伴對話' : '顯示小夥伴對話');
      clearTimeout(typing);
      if (open) typeLine(fullLine.textContent);
    }
    bubble.addEventListener('click', event => {
      setDialogue(false);
      if (event.detail === 0) show.focus({preventScroll:true});
    }, options);
    mascot.querySelector('.krate-mascot-figure').addEventListener('click', event => {
      if (event.target.closest('.krate-mascot-close,.krate-mascot-chat-mobile')) return;
      event.preventDefault();
      setDialogue(bubble.hidden);
    }, options);
    close.addEventListener('click', () => {
      try { sessionStorage.setItem(storageKey, '1'); } catch {}
      unmount();
    }, options);
  }

  if (document.documentElement.hasAttribute('data-home-intro-active')) {
    document.addEventListener('krate-home-intro-done', mount, {once:true});
  } else mount();
})();
