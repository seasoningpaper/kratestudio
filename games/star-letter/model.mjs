import{EXTRA}from'./chapters.mjs';
export const VERSION='0.7.4';
export const PEOPLE={nagi:{name:'澄音',color:'#537f9d',place:'星見社',note:'她把邀請寫得像值日通知，卻一直沒有離開門邊。'},hina:{name:'明梨',color:'#c77588',place:'放學後的約定',note:'她說只是順路，書包卻早就朝你這邊放好了。'}};
const l=(who,text,mood='normal',person)=>({who,text,mood,person:person||(who==='明梨'?'hina':who==='澄音'?'nagi':undefined)});
const c=(text,person,a,b)=>({choice:text,person,options:[a,b].map(([label,score,mood,reply])=>({label,score,reply:[l(PEOPLE[person].name,reply,mood,person)]}))});
export const EVENTS={
prologue:{title:'序章　差一個座位',person:'nagi',scene:'day',lines:[
l('','放學鐘響過兩遍，我才發現，抽屜裡多了一張沒有署名的便箋。上面只有一句：今天，能晚一點回家嗎？'),
l('我','這種寫法……先排除補考通知。補考通知不會對我這麼客氣。'),l('明梨','你看得也太認真了吧。再盯下去，紙上會長出第二行字喔。','happy'),l('','明梨把書包掛在肩上，故意探過頭來。我還沒把便箋收好，她已經笑得像抓住了什麼把柄。'),
l('我','妳知道是誰放的？'),l('明梨','知道啊。可是消息要交換。你先說，你希望是誰？','shy'),
c('要怎麼回答她的試探？','hina',['如果是妳，我會留下來。',2,'shy','你、你不要忽然用這種語氣！我只是隨口問問……不過，你剛才說的我記住了。'],['先看看是不是補交作業通知。',0,'happy','真會躲。好吧，今天先放過你，欠的答案不會自動消失喔。']),
l('澄音','明梨，別在門口堵人。還有……那張紙，是我放的。','surprise'),l('','澄音抱著一疊星圖，聲音比平常輕了一點。她把最上面那張紙翻過來，像是忽然發現自己寫錯了什麼。'),l('我','所以，晚一點回家是因為？'),l('澄音','社展的投影試映。空座位還差一個人。我想，你可能願意來。','normal'),l('明梨','差一個人？昨天妳明明說，座位想留給——','happy'),l('澄音','那是……編排上的問題。','shy'),
c('接下這份邀請。','nagi',['那個座位，我可以坐嗎？',2,'shy','嗯。已經……替你留好了。不是剛才才留的。'],['我去幫忙搬椅子。',1,'happy','椅子已經搬好了。不過，如果你願意留下來，我會很高興。']),
l('','窗外的球聲漸漸遠了。兩個人都在等我，像一個平凡的放學午後，忽然多出了不能隨便跳過的下一頁。'),l('明梨','先說好，明天也要來找我們。不是只有今天喔。','happy'),l('我','明天的事，現在就約好了？'),l('澄音','如果你不討厭的話。','shy'),l('','我把便箋夾進課本。那句沒有署名的邀請，從這一天起，有了兩種讓人記掛的聲音。') ]},
nagi1:{title:'第一日　被擦掉的那顆星',person:'nagi',scene:'day',lines:[
l('','社辦只開了靠窗的燈。澄音伏在桌前，橡皮擦屑堆在手邊，星圖上卻有一小塊怎樣都填不滿的空白。'),l('我','我是不是打擾到妳了？'),l('澄音','沒有。只是這張圖……比我想的還難。','normal'),l('我','原來妳也會卡關。我還以為妳連橡皮擦都會先排進度表。'),l('澄音','……橡皮擦不需要進度表。還有，不准用「發現稀有生物」的表情看我。','serious'),l('','她抬眼看我，嘴角卻沒有真的生氣。我拉開椅子，她悄悄把旁邊的書挪遠了一點。'),
c('要坐在哪裡？','nagi',['坐她旁邊，一起看那塊空白。',2,'shy','你不用靠那麼……我是說，這裡看得比較清楚。椅子不用再搬了。'],['坐對面，等她慢慢說。',1,'normal','謝謝。你不催我，我反而不知道該從哪裡開始了。']),
l('澄音','這是我小時候看過的星空。我記得有一顆星，卻找不到它的名字。'),l('我','一定得找到名字，才能畫上去嗎？'),l('澄音','如果連我都不確定，拿去展出不是很不負責任？','serious'),l('','她握著鉛筆，指尖壓得發白。我忽然懂了：她在意的不是圖會不會畫錯，是別人會不會因此失望。'),l('我','但妳還記得那天的天空。這件事本來就很厲害。'),l('澄音','……這不算什麼值得誇的事。','shy'),
c('她又想拿起橡皮擦。','nagi',['在旁邊寫「澄音記得的星」。',2,'shy','這種標題太犯規了。別人要是問起來……你要陪我一起解釋。'],['先留白，明天陪妳查資料。',1,'happy','明天？好。你自己說的，我會把這個約定記在行事曆裡。']),
l('','她終於把橡皮擦放下，將那一角壓平。窗風翻動紙頁時，她伸手的速度比我快了半拍，指尖卻還是輕輕碰在一起。'),l('澄音','別動。我只是……不想讓它飛走。','shy'),l('我','嗯，我沒動。'),l('澄音','我知道。你也不用回答得這麼認真。','happy'),l('','離開前，她把我的椅子留在原處。不是收回桌下，而是留在她旁邊。') ]},
hina1:{title:'第一日　甜的那一半',person:'hina',scene:'day',lines:[
l('','明梨說有重要的事，卻在社辦門口把我攔住，從書包裡拿出一袋壓得扁扁的奶油麵包。'),l('明梨','先聲明，它原本長得很好看。只是今天課本比較有精神。','happy'),l('我','這就是妳說的重要的事？'),l('明梨','欸，我排了十分鐘耶！而且最後一個，不能浪費。','serious'),l('','她把紙袋往我這裡推，自己卻只捏著袋口。包裝上的糖粉沾在袖口，她完全沒發現。'),l('我','妳午餐吃了多少？'),
c('她的肚子先替她回答了。','hina',['把麵包分成兩半。',2,'shy','一人一半喔？……那我要小的那邊。不是客氣，是我想把比較甜的留給你。'],['去買她喜歡的牛奶回來。',1,'happy','你記得我喝哪一種？等一下，這樣我會以為你平常都有在看我欸。']),
l('明梨','本來想帥氣地說「拿去吧，謝禮」。結果肚子搶先發言，氣氛全毀了。'),l('我','妳昨天不是也在？而且還吃掉了半包社費買的餅乾。'),l('明梨','那叫氣氛管理！沒有我的話，你們兩個可以安靜到讓時鐘先申請退社。','happy'),l('','她笑著比了個誇張的手勢，笑聲卻在我說「其實有妳在很好」的時候，忽然小下去。'),l('明梨','你不要隨便把話講得像……像很重要一樣啦。','shy'),l('我','我沒有隨便說。'),
c('她盯著紙袋，沒有接話。','hina',['那明天也一起吃。',2,'shy','這算預約吧？你不能到了明天，又說自己只是隨口講講喔。'],['妳不用一直逗大家笑。',2,'normal','……被你發現了。其實，有時候我也不知道，不說話的話還能不能待在你旁邊。']),
l('','她把包裝紙折成整齊的小方塊，這次沒有急著找新的話題。我也沒有催她。'),l('明梨','欸，今天的麵包，真的有比較甜嗎？','shy'),l('我','有。大概是排隊的人很認真。'),l('明梨','答案不及格。可是……我喜歡。','happy'),l('','走出社辦時，她沒有跑到前面，而是放慢半步，讓我們的影子靠在同一側。') ]},
nagi2:{title:'第二日　只給一個人的試映',person:'nagi',scene:'evening',lines:[
l('','窗邊的晚霞落在投影遙控器上。澄音站在桌前，已經把開場白背得比課文還熟，卻在看見我時按錯了鍵。'),l('澄音','……剛剛那段不算。','surprise'),l('我','我只聽到「歡迎」和一聲很有氣勢的按錯鍵。算有票價嗎？'),l('澄音','零元。請這位觀眾忘掉剛才的聲音，尤其不准學給明梨聽。','serious'),l('','她深吸一口氣，第一句卻停在「歡迎」後面。我看見她藏在桌後的手，正在把裙角一點點捏皺。'),l('我','妳很緊張？'),
c('她搖頭，速度快得有點可疑。','nagi',['我就當一個很偏心的觀眾。',2,'shy','偏心也不可以太明顯……但今天只有你，我可以先相信一次。'],['把講稿放下，說妳想說的。',1,'normal','想說的……可能跟展覽沒有什麼關係。你還願意聽嗎？']),
l('澄音','我以前覺得，準備得夠好，就不會給任何人添麻煩。'),l('我','現在呢？'),l('澄音','現在有人坐在這裡，我反而一直想確認……他是不是覺得無聊。','shy'),l('','她終於抬頭。那不是平常檢查作業的眼神，而是一個等了很久、又不敢催促的問題。'),l('我','我不是來評分的。'),l('澄音','那你是為了什麼來？','surprise'),
c('窗外最後一聲球響停了。','nagi',['因為邀請我的人是妳。',2,'shy','你這樣說，我等一下就念不下去了……至少，等試映結束，再說一次。'],['因為我想知道妳眼裡的星空。',2,'happy','那就坐近一點。這一頁，我想從第一次看見它的那天開始講。']),
l('','這次她沒有看稿。說到某一顆星的時候，還會自己先笑出來。那些原本工整的句子，終於有了她的溫度。'),l('澄音','今天這段，不會放進正式導覽。'),l('我','為什麼？'),l('澄音','因為……不是每個人都需要知道。','shy'),l('','投影熄掉之後，她仍坐在原處。我也沒有提起時間，像我們都默認，這場試映還沒真的結束。') ]},
hina2:{title:'第二日　別急著說再見',person:'hina',scene:'evening',lines:[
l('','我原以為明梨早就回家了。推開社辦門時，才看見她坐在窗邊，手裡的飲料已經沒有冰塊的聲音。'),l('明梨','喔，你來啦。剛好，幫我判斷一下，今天的夕陽是不是比昨天橘。','happy'),l('我','妳在這裡等多久了？飲料看起來已經從冰的升級成室溫了。'),l('明梨','才沒有等。是這張椅子挽留我。你看，它四隻腳都沒放開。','normal'),l('','她把笑容掛得很熟練，鞋尖卻在椅腳旁一下一下地點。我沒有拆穿，只把書包放在另一張椅子上。'),l('明梨','你不回家嗎？'),
c('要怎麼留在她身邊？','hina',['說我也想多坐一會兒。',2,'shy','那我可以當真嗎？不是因為同情我，是你自己也想留下來的那種。'],['問她今天是不是不太好。',1,'normal','……有一點。不過，你不用立刻想辦法把它修好。先聽我講就好。']),
l('明梨','家裡今天沒有人。其實也不是第一次，但有時候，一打開門就知道只有自己，會有點煩。'),l('我','所以妳才一直找理由晚走？'),l('明梨','我是不是很幼稚？明明在大家面前都裝得超忙。','serious'),l('','她低頭攪著早就融化的冰塊。那個總能接住冷場的人，第一次沒有接住自己的沉默。'),l('我','如果妳想說話，可以直接找我。'),l('明梨','可是你又不是每天都有空。我要是習慣了怎麼辦？','shy'),
c('她問得很輕，卻沒有笑。','hina',['那就先約明天，不必一次約一輩子。',2,'shy','……你好狡猾。這樣我就有理由期待明天了。明天，也要讓我找到你喔。'],['沒空時我會說，不會讓妳猜。',2,'happy','嗯。這比「隨時都可以」好。你肯老實說，我就不會一直胡思亂想。']),
l('','走廊的燈亮起來。她終於站起身，卻先繞到我旁邊，伸手輕輕扯了一下我的袖口。'),l('明梨','今天這件事，先不要跟澄音說。我還想維持一下可靠學姊的形象。','shy'),l('我','可靠學姊？我怎麼記得昨天有人被自己的書包拉鍊夾住袖子。'),l('明梨','那是拉鍊的問題！不准笑……算了，你笑的時候比剛才好。今天先不收你保密費。','happy'),l('','她鬆開手，走到門口又回頭。這一次的「明天見」，沒有藏在任何玩笑裡。') ]},
nagi3:{title:'第三日　你的名字在最後一頁',person:'nagi',scene:'evening',lines:[
l('','社展散場後，澄音把簽名冊留在桌上。最後一頁沒有觀眾留言，只有一行端正又被反覆描過的字：謝謝你來。'),l('我','這是寫給每位觀眾的？'),l('澄音','如果是，我就不需要把它放在最後一頁。','shy'),l('','她把筆遞給我，手卻沒有立刻鬆開。兩個人各握著一端，像誰先放開，剛才那句話就會不算數。'),l('澄音','昨天答應的話……你還記得嗎？'),l('我','試映結束以後，再說一次？'),
c('這次，不借任何展覽當理由。','nagi',['我想見妳，才會一直留下來。',3,'shy','我知道了。這次我聽得很清楚……只是，心跳比我想的還吵。'],['我很珍惜和妳一起完成事情。',1,'happy','我也是。能被你這樣記住，對我來說已經不是一件小事。']),
l('','她低頭看著空白處，像在替下一句話找位置。我發現自己也在等，等她不再把所有心情寫成省略號。'),l('澄音','社展結束，社辦就不會每天都開了。'),l('我','嗯。'),l('澄音','所以……如果沒有星圖，也沒有需要你幫忙的事，你還會來找我嗎？','shy'),l('','她這一次沒有移開視線。我也不能再用「剛好順路」回答。'),l('我','我想先問妳一件事。'),
c('在那一頁，寫下兩個人的關係。','nagi',['下次，可以只約妳一個人嗎？',3,'shy','可以。不用假裝是社團活動，也不用帶星圖。……我會很期待。'],['以後也當能說心事的朋友吧。',0,'happy','嗯。這一頁不是結束。我還有很多話，想慢慢說給你聽。']),
l('','我把名字寫在她那句話下面。筆劃有一點歪，澄音卻看得比任何一張完成的星圖都仔細。'),l('澄音','這次不擦掉了。'),l('我','本來也沒打算擦。'),l('澄音','那就好。這句話，我也替你記住。','happy'),l('','窗外還有尚未暗下的天空。我們沒有急著關燈，因為明天的約定，才剛剛開始。') ]},
hina3:{title:'第三日　不是順路的那一段',person:'hina',scene:'evening',lines:[
l('','明梨在收完最後一張展板後，站在門邊宣布今天要早點回家。說完，她又從走廊探回半顆頭。'),l('明梨','你也收好了吧？我的「早點」是兩個人一起的那種。','happy'),l('我','原來「早點回家」還有人數限制。需要我簽參加同意書嗎？'),l('明梨','要。第一條，不准在半路忽然說「欸我忘了東西」。第二條……算了，第二條我等一下再想。','shy'),l('','她伸手接過我抱著的海報筒。其實一點也不重，但她堅持一人拿一端，走路時得很小心才不會碰在一起。'),l('明梨','我今天有努力不找藉口喔。'),
c('她這麼認真地邀功。','hina',['妳想和我一起走，我很高興。',3,'shy','啊，直接講出來了……我剛剛明明練習過，被你這樣一說還是會忘詞。'],['下次直接叫我就好了。',1,'happy','真的？那我以後可能會叫得有點頻繁，你現在還有最後一次反悔機會。']),
l('','走到門口，她忽然停下來，把海報筒抱回懷裡。夕陽讓她的耳尖紅得很不講理，這次她沒有說是天氣熱。'),l('明梨','其實我有一個問題，一直沒敢問。'),l('我','妳也有不敢問的事？'),l('明梨','有啊。你不在的時候，我勇敢得不得了。你一看我，我就……','shy'),l('','她沒有接下去。我第一次覺得，這樣的沉默比她所有玩笑都要坦白。'),l('明梨','你是不是，偷偷喜歡我呀？','surprise'),
c('這一次，認真回答她。','hina',['被妳發現了。我想和妳交往。',3,'shy','那我也坦白好了。我不是只怕一個人回家，是特別想和你一起。……從很早以前就是了。'],['我想一直當妳不用逞強的朋友。',0,'happy','嗯。謝謝你沒有敷衍我。那朋友的第一個約定，明天也要一起走。']),
l('','她把海報筒換到另一隻手，空出靠近我這邊的位置。我們誰都沒有再說順路。'),l('明梨','欸，今天走慢一點好不好？'),l('我','怕回去太早？'),l('明梨','不是。是今天有點太好了，我想再多記住一點。','shy'),l('','晚風掀起她的髮尾。我配合她的步伐，讓那段曾經太短的放學路，慢慢變成我們的日常。') ]}
};
// Original climax scenes remain intact, now earned after the daily chapters.
EVENTS.nagi6={...EVENTS.nagi3,title:'第六日　你的名字在最後一頁',scene:'club-evening'};
EVENTS.hina6={...EVENTS.hina3,title:'第六日　不是順路的那一段',scene:'roof-evening'};
delete EVENTS.nagi3;delete EVENTS.hina3;Object.assign(EVENTS,EXTRA);
for(const[id,e]of Object.entries(EVENTS)){if(e.scene==='day')e.scene=id.startsWith('hina')?'hall-day':'club-day';if(e.scene==='evening')e.scene=id.startsWith('hina')?'hall-evening':'club-evening';}
export function fresh(){return{schema:3,day:0,event:'prologue',index:0,pending:[],bonds:{nagi:0,hina:0},completed:[],log:[],decisions:[],phase:'story',route:null,ending:null};}
export function current(s){const n=s.pending[0]||EVENTS[s.event]?.lines[s.index]||null;if(!n?.recall)return n;const r=n.recall,indices=EVENTS[r.event].lines.flatMap((n,i)=>n.choice?[i]:[]),decision=s.decisions.find(d=>d.event===r.event&&d.index===indices[r.choice]);return{...n,text:decision?.option===0?r.yes:r.no};}
export function advance(s){if(current(s)?.choice)return false;if(s.pending.length)s.pending.shift();else s.index++;if(!current(s)){if(!s.completed.includes(s.event))s.completed.push(s.event);if(s.event==='prologue'){s.day=1;s.phase='map';}else if(s.day<5){s.day++;s.phase='map';}else if(s.day===5){s.day=6;const person=s.route,eligible=person&&person!=='friends'&&s.bonds[person]>=8;s.event=eligible?person+'6':'friends6';s.index=0;s.pending=[];s.phase='story';}else{s.phase='ending';const person=s.event==='friends6'?'friends':EVENTS[s.event].person;const last=s.decisions.at(-1),love=person!=='friends'&&last?.option===0&&s.bonds[person]>=10;s.ending={person:love?person:'friends',love};}}return true;}
export function choose(s,index){const n=current(s);if(!n?.choice||!n.options[index])return false;const o=n.options[index];if(s.bonds[n.person]!==undefined)s.bonds[n.person]+=o.score;s.decisions.push({event:s.event,index:s.index,option:index});s.index++;s.pending=structuredClone(o.reply);return true;}
export function begin(s,id){if(!EVENTS[id])return false;s.event=id;s.index=0;s.pending=[];s.phase='story';if(s.day===5)s.route=id.startsWith('friends')?'friends':EVENTS[id].person;return true;}
export function normalize(raw){if(!raw||![2,3].includes(raw.schema)||!['story','map','ending'].includes(raw.phase)||!Number.isInteger(raw.index)||raw.index<0||!Array.isArray(raw.pending)||!Array.isArray(raw.log)||!raw.bonds)return null;const s=structuredClone(raw);if(raw.schema===2){s.schema=3;s.route=null;if(['nagi3','hina3'].includes(s.event)){s.event=s.event.replace('3','6');s.day=6;s.route=EVENTS[s.event].person;}if(Array.isArray(s.completed))s.completed=s.completed.map(id=>['nagi3','hina3'].includes(id)?id.replace('3','6'):id);if(s.ending&&!s.ending.love)s.ending.person='friends';}if(!EVENTS[s.event]||s.index>EVENTS[s.event].lines.length||!Number.isInteger(s.day)||s.day<0||s.day>6)return null;s.decisions=Array.isArray(s.decisions)?s.decisions.filter(d=>EVENTS[d.event]&&Number.isInteger(d.index)&&[0,1].includes(d.option)).slice(-100):[];s.completed=Array.isArray(s.completed)?s.completed.filter(id=>EVENTS[id]):[];s.log=s.log.filter(n=>typeof n?.text==='string'&&typeof n?.who==='string').slice(-400);s.bonds={nagi:Math.max(0,Math.min(100,Number(s.bonds.nagi)||0)),hina:Math.max(0,Math.min(100,Number(s.bonds.hina)||0))};return s;}
