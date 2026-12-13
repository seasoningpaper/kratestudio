import {guideReply} from './chat-core.mjs';
export function calculate(expression){
 const source=expression.replace(/[×x]/g,'*').replace(/[÷]/g,'/').replace(/\s/g,'');
 if(/!!/.test(source))throw Error('雙階乘暫未支援；一般階乘可以寫成 3!。');
 if(source.length>160||!/^[\d.!+*/%()^\-]+$/.test(source))throw Error('請使用數字和加、減、乘、除。');
 const tokens=source.match(/\d*\.?\d+|[()!+*/%^\-]/g)||[];if(tokens.join('')!==source||tokens.length>80)throw Error('算式格式不正確。');let at=0;
 function atom(){const t=tokens[at++];if(t==='('){const v=sum();if(tokens[at++]!==')')throw Error('括號沒有成對。');return v;}if(t===undefined||!/^\d*\.?\d+$/.test(t))throw Error('算式還沒寫完整。');return Number(t);}
 function power(){let v=atom();if(tokens[at]==='!'){at++;if(!Number.isInteger(v)||v<0||v>170)throw Error('階乘請使用 0 到 170 的整數。');let product=1;for(let i=2;i<=v;i++)product*=i;v=product;}if(tokens[at]==='^'){at++;v**=unary();}return v;}
 function unary(){if(tokens[at]==='+'){at++;return unary();}if(tokens[at]==='-'){at++;return-unary();}return power();}
 function product(){let v=unary();while(['*','/','%'].includes(tokens[at])){const op=tokens[at++],r=unary();if((op==='/'||op==='%')&&r===0)throw Error('不能除以 0。');v=op==='*'?v*r:op==='/'?v/r:v%r;}return v;}
 function sum(){let v=product();while(['+','-'].includes(tokens[at])){const op=tokens[at++],r=product();v=op==='+'?v+r:v-r;}return v;}
 const value=sum();if(at!==tokens.length||!Number.isFinite(value))throw Error('這個算式無法得到有限的結果。');return Number(value.toPrecision(12));
}
const routes=[[/天氣|氣象/,'即時氣象','/tools/weather/'],[/新聞/,'即時新聞','/live-news/'],[/工具/,'工具箱','/tools/'],[/作品/,'作品','/works/'],[/製作器|koi maker/i,'Koi Maker','/maker/'],[/時鐘/,'線上時鐘','/tools/clock/'],[/輪盤/,'輪盤','/tools/wheel/'],[/教學/,'Koi Maker 教學','/maker/#tutorials']];
const result=(content,extra={})=>({role:'assistant',content,face:'curious',mode:'guide',...extra});
export function localReply(messages,{now=null}={}){
 const text=messages.filter(m=>m.role==='user').at(-1)?.content.trim()||'';
 const name=messages.filter(m=>m.role==='user'&&!/我叫什麼|記得我的名字/.test(m.content)).map(m=>m.content.match(/(?:我叫|叫我)([\p{L}\d]{1,12})(?:[。！!\s]|$)/u)?.[1]).filter(Boolean).at(-1);
 if(!/我叫什麼|記得我的名字/.test(text)&&/(?:我叫|叫我)([\p{L}\d]{1,12})/u.test(text))return result('好，這個分頁裡我就叫你'+name+'。想先做什麼？',{face:'smile'});
 if(/我叫什麼|記得我的名字/.test(text))return result(name?'你剛才說可以叫你「'+name+'」。':'你還沒告訴我名字，可以說「叫我小明」。');
 if(/^(?:你好|嗨|哈囉|hello|ciallo)[～~！!。\s]*$/i.test(text))return result((name?name+'，':'')+'嗨！要我幫你算個數字、換算單位，還是設一個短計時？',{face:'smile'});
 if(/你是誰|你叫什麼/.test(text))return result('我是小希，Krate Studio 的網站小夥伴。沒有連接 AI 時，我也能幫你計算、換算、看日期時間和設計時器。');
 if(/會做什麼|能做什麼|幫助|使用說明/.test(text))return result('可以直接跟我說：\n「現在幾點」\n「算 (12 + 8) × 3」\n「5 公里是多少公尺」\n「計時 5 分鐘」\n「打開天氣」\n我也能記住你在這個分頁告訴我的名字。');
 if(/現在幾點|現在時間|幾點了|今天.*日期|今天幾號|星期幾/.test(text))return result(now===null?'目前無法校準線上時間，請稍後再試。':new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'full',timeStyle:'short',hour12:false}).format(new Date(now))+'（台灣時間）');
 if(/取消.*計時|停止.*計時/.test(text))return result('計時已取消。',{timer:0});
 const timer=text.match(/(?:計時|倒數|提醒我).*?(\d+(?:\.\d+)?)\s*(秒鐘?|分鐘?|小時)/)||text.match(/(\d+(?:\.\d+)?)\s*(秒鐘?|分鐘?|小時)後提醒我/);
 if(timer){const seconds=Number(timer[1])*(timer[2].startsWith('小時')?3600:timer[2].startsWith('分')?60:1);return seconds>0&&seconds<=86400?result('好，開始計時 '+timer[1]+timer[2]+'。請保持這個分頁開著；時間到時我會在這裡提醒你。',{timer:Math.round(seconds),face:'wink'}):result('請設定 1 秒到 24 小時內的計時。');}
 const units={公里:['length',1000],公尺:['length',1],公分:['length',.01],毫米:['length',.001],公斤:['weight',1000],公克:['weight',1],克:['weight',1],km:['length',1000],m:['length',1],cm:['length',.01],mm:['length',.001],kg:['weight',1000],g:['weight',1]};
 const convert=text.match(/(-?\d+(?:\.\d+)?)\s*(公里|公尺|公分|毫米|公斤|公克|克|km|cm|mm|kg|m|g).*?(?:換成|換算成|是多少|等於|轉成|=)\s*(公里|公尺|公分|毫米|公斤|公克|克|km|cm|mm|kg|m|g)/i);
 if(convert){const[,value,from,to]=convert,a=units[from.toLowerCase()],b=units[to.toLowerCase()];return result(a[0]===b[0]?value+' '+from+' = '+Number((Number(value)*a[1]/b[1]).toPrecision(12))+' '+to:'這兩種單位不能直接換算。');}
 const temperature=text.match(/(-?\d+(?:\.\d+)?)\s*(?:度)?\s*(攝氏|華氏|°C|°F).*?(攝氏|華氏|°C|°F)/i);
 if(temperature){const[,v,from,to]=temperature,c=/攝氏|c/i.test(from),target=/攝氏|c/i.test(to);return result(v+' '+from+' = '+Number((c===target?Number(v):c?Number(v)*9/5+32:(Number(v)-32)*5/9).toFixed(2))+' '+to);}
 const expression=text.replace(/^(?:幫我)?(?:計算|算一下|算|計算一下)\s*/,'').replace(/[=？?。]$/,'').replaceAll('乘以','*').replaceAll('除以','/').replaceAll('加','+').replaceAll('減','-');
 if(/^[\d\s.!+*/%()^×÷x\-]+$/.test(expression)&&/[!+*/%^×÷x\-]/.test(expression)){try{return result(expression+' = '+calculate(expression));}catch(error){return result(error.message);}}
 if(/^\d+(?:\.\d+)?$/.test(text))return result('收到 '+text+'。要用這個數字做什麼？可以直接輸入「'+text+' × 2」。');
 if(/(?:打開|開啟|前往|帶我去|天氣|新聞)/.test(text)){const route=routes.find(([re])=>re.test(text));if(route)return result('這裡是'+route[1]+'，點下面就能開啟。',{action:{label:'開啟'+route[1],href:route[2]}});}
 if(/謝謝|感謝/.test(text))return result('不客氣，有事再叫我就好 (・ω・)ノ',{face:'smile'});
 if(/故事|程式|角色|創作|累|心情|休息|工具/.test(text))return {...guideReply(messages),canSearch:true};
 return result('這句我還不能可靠地理解。你可以換成一個明確的指令，例如「算 123 × 2」「計時 5 分鐘」或「打開天氣」。也可以直接問天氣或新聞。',{unhandled:true});
}
