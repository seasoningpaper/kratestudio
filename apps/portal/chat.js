import {mathRequest,createMathClient} from './chat-math.mjs';
import {renderSearchText} from './chat-render.mjs';
import {watchChatKeyboard} from './chat-keyboard.mjs';
import {rememberChatSources,clearChatSources} from './chat-sources.mjs';
import {guideReply} from './chat-core.mjs';
import {localReply} from './chat-local.mjs';
import {createAssistant} from './chat-assistant.mjs';
import {createNewsClock} from './news-clock.mjs';
const onlineClock=createNewsClock();
onlineClock.sync(AbortSignal.timeout(10000)).catch(()=>{});
const $=s=>document.querySelector(s),list=$('[data-chat-messages]'),form=$('[data-chat-form]'),input=$('#chat-message'),send=$('[data-chat-send]'),status=$('[data-chat-status]');
const solveMath=createMathClient();
const assistant=createAssistant({now:()=>onlineClock.now()});
let messages=[],busy=false,controller=null,generation=0,typing=null;
const faces=new Set(['smile','neutral','rest','squint','wink','pout','heart','curious']);
function row(message){
 const article=document.createElement('article');article.className='chat-row'+(message.role==='user'?' is-user':'');article.setAttribute('aria-label',message.role==='user'?'你':'小希');
 {const avatar=document.createElement('div'),image=document.createElement('img');avatar.className='chat-avatar'+(message.role==='user'?' chat-avatar-user':'');image.src='/images/xixi-chat-avatar.png';image.alt='小希';image.width=227;image.height=227;if(message.role!=='user')avatar.append(image);else avatar.setAttribute('aria-hidden','true');article.append(avatar);}
 const bubble=document.createElement('div');bubble.className='chat-bubble';const text=document.createElement('span');text.className='chat-message-text';renderSearchText(text,message.content,message.references);const tail=document.createElementNS('http://www.w3.org/2000/svg','svg');tail.setAttribute('viewBox','0 0 24 26');tail.setAttribute('aria-hidden','true');tail.classList.add('chat-tail');const path=document.createElementNS(tail.namespaceURI,'path');path.setAttribute('d','M23 8C13 8 6 5 2 1C1 14 11 23 23 23');const seam=document.createElementNS(tail.namespaceURI,'rect');for(const[k,v]of Object.entries({x:'22.5',y:'8',width:'2',height:'15',fill:'#fff',stroke:'none'}))seam.setAttribute(k,v);tail.append(seam,path);bubble.append(tail,text);for(const action of message.actions||[message.action].filter(Boolean)){const link=document.createElement('a');link.className='chat-action';link.href=action.href;link.textContent=action.label;if(action.external){link.target='_blank';link.rel='noopener noreferrer';}bubble.append(link);}article.append(bubble);list.append(article);list.scrollTop=list.scrollHeight;article.typing=message.role==='assistant'?typeText(text,message.content,message.references):Promise.resolve();return article;
}
function stopTyping(){if(typing){clearTimeout(typing.timer);typing.finish();typing=null;}}
function typeText(node,content,references){
 stopTyping();if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
 const full=document.createElement('span'),visible=document.createElement('span');full.className='chat-message-full';full.textContent=content;visible.setAttribute('aria-hidden','true');node.replaceChildren(full,visible);
 const letters=Array.from(content),batch=Math.max(1,Math.ceil(letters.length/32));let end=0;
 return new Promise(resolve=>{const state={timer:null,finish(){renderSearchText(node,content,references);if(typing===state)typing=null;resolve();}};typing=state;function tick(){end+=batch;visible.textContent=letters.slice(0,end).join('');if(end>=letters.length)state.finish();else state.timer=setTimeout(tick,12);}tick();});
}
function reset(){clearChatSources();stopTyping();assistant.reset();stopTimer();generation++;controller?.abort();controller=null;busy=false;send.disabled=false;status.replaceChildren();messages=[];list.replaceChildren();row({role:'assistant',face:'wink',content:'Ciallo～我是小希 (∠・ω< )⌒☆\n想查天氣、看看新聞，還是算點什麼？直接跟我說就好^^'});}
function context(){
 const rows=messages.slice(-18).map(({role,content})=>({role,content:content.slice(0,4000)}));
 while(rows.length>1&&rows.reduce((n,m)=>n+m.content.length,0)>12000)rows.shift();
 return rows;
}
async function respond(){
 if(busy)return;busy=true;send.disabled=true;status.textContent='小希正在想怎麼回你…';controller=new AbortController();const current=generation,timeout=setTimeout(()=>controller?.abort(),55000);
 try{
  const question=messages.at(-1)?.content||'',math=mathRequest(question);
  const answer=math?{content:await solveMath(math,{signal:controller.signal})}:await assistant.reply(messages,{signal:controller.signal});
  if(current!==generation)return;
  if(answer.references?.length)rememberChatSources(answer.references);
  if(typeof answer.content!=='string'||!answer.content.trim())throw Error('這次沒有收到回覆，請再試一次。');
  const message={role:'assistant',content:answer.content,face:answer.face,action:answer.action,actions:answer.actions,references:answer.references};if(answer.timer!==undefined)startTimer(answer.timer);messages.push(message);status.textContent='';await row(message).typing;
 }catch(error){if(current!==generation)return;status.textContent=controller?.signal.aborted?'等得有點久，請稍後再試。':error.message;const retry=document.createElement('button');retry.type='button';retry.textContent='再試一次';retry.addEventListener('click',()=>respond(),{once:true});status.append(retry);}
 finally{clearTimeout(timeout);if(current===generation){busy=false;send.disabled=false;controller=null;}}
}
form.addEventListener('submit',event=>{event.preventDefault();const content=input.value.trim();if(!content||busy)return;if(messages.at(-1)?.role==='user'){status.textContent='上一句還沒收到回覆，請先重試或按「重新聊聊」。';return;}messages.push({role:'user',content});row({role:'user',content});input.value='';fitInput();respond();});
function fitInput(){input.style.height='auto';input.style.height=Math.min(130,Math.max(50,input.scrollHeight))+'px';}
input.addEventListener('input',fitInput);
const stopKeyboardWatch=watchChatKeyboard({input,list,bottom:$('.chat-bottom')});
input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){event.preventDefault();form.requestSubmit();}});
$('[data-chat-clear]').addEventListener('click',reset);
window.addEventListener('pagehide',()=>{stopKeyboardWatch();stopTyping();stopTimer();generation++;controller?.abort();});
let timerTick=null;
function stopTimer(){clearInterval(timerTick);timerTick=null;document.querySelector('[data-chat-timer]')?.remove();}
function startTimer(seconds){stopTimer();if(!seconds)return;const notice=document.createElement('p');notice.dataset.chatTimer='';notice.className='chat-status';notice.setAttribute('role','status');form.before(notice);const deadline=performance.now()+seconds*1000;const update=()=>{const remaining=Math.max(0,Math.ceil((deadline-performance.now())/1000));notice.textContent=remaining?'計時中 '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0'):'時間到！先休息一下吧。';if(!remaining){clearInterval(timerTick);timerTick=null;row({role:'assistant',content:'時間到！你設定的計時結束了。'});}};update();timerTick=setInterval(update,1000);}
reset();
