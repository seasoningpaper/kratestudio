export function mathRequest(input){
 const t=String(input).normalize('NFKC').trim().replace(/×/g,'*').replace(/÷/g,'/').replace(/π/g,'pi');let m;
 if(m=t.match(/^(diff|integrate|limit)\((.+)\)$/i))return {op:m[1].toLowerCase(),args:m[2]};
 if(m=t.match(/^(?:求|計算|幫我算)?(?:微分|導數|求導)\s*[:：]?\s*(.+)$/))return {op:'diff',args:m[1]+',x'};
 if(m=t.match(/^(?:求|計算|幫我算)?(?:積分|不定積分|∫)\s*[:：]?\s*(.+?)(?:\s*d([xyz]))?$/))return {op:'integrate',args:m[1]+','+(m[2]||'x')};
 if(/微積分|定積分|極限|偏微分/.test(t))return {help:true};return null;
}
export function safeMathArgs(args){return typeof args==='string'&&args.length<=500&&/^[\d\s+a-z*/^().,\-]+$/i.test(args)&&!(args.match(/[a-z]+/gi)||[]).some(w=>!['x','y','z','pi','e','sin','cos','tan','asin','acos','atan','sqrt','abs','log','exp','infinity'].includes(w.toLowerCase()));}
export function createMathClient(){let pending=null;return async function solve(request,{signal}={}){
 if(request.help)return '可以直接輸入微積分式子，例如：\n微分 sin(x)*exp(x)\n積分 x^2 dx\nlimit(sin(x)/x,x,0)\n定積分可用 integrate(x^2,x,0,1)。\n目前支援單變數符號微分、不定／定積分與極限；不是所有高難度題目都能求出閉合解。';
 if(!safeMathArgs(request.args))return '請用數學式表示，變數可用 x、y、z，例如 diff(x^3,x)；暫不接受程式碼或其他指令。';
 pending?.terminate();const worker=new Worker('/chat-math-worker.js');pending=worker;
 return new Promise(resolve=>{let finished=false;const finish=value=>{if(finished)return;finished=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);worker.terminate();if(pending===worker)pending=null;resolve(value);},abort=()=>finish('已停止計算。'),timer=setTimeout(()=>finish('這個式子未能在時間內完成；可以把式子拆小，或補充變數範圍。'),20000);
 signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)return abort();worker.onmessage=e=>finish(e.data.result||'符號工具無法求出這個式子，請確認語法或補充條件。');worker.onerror=()=>finish('目前無法載入外部符號運算工具，請稍後再試。');worker.postMessage(request);});
 };}
