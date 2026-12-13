import{createRateMeter,samplesFrom}from'./mouse-rate-core.mjs';
const root=document.querySelector('[data-mouse-rate]');
if(root){const q=s=>root.querySelector(s),area=q('[data-mouse-area]'),meter=createRateMeter();let running=false,started=0,timer=null,refresh=null;
 const kind='onpointerrawupdate'in window?'pointerrawupdate':'pointermove';
 const fmt=n=>n===null?'尚無':Math.round(n).toLocaleString('zh-TW');
 function paint(){const s=meter.snapshot();q('[data-rate-current]').textContent=fmt(s.current);q('[data-rate-average]').textContent=fmt(s.average);q('[data-rate-peak]').textContent=fmt(s.peak);q('[data-rate-interval]').textContent=s.interval===null?'尚無':s.interval.toFixed(2);q('[data-rate-count]').textContent=s.samples.toLocaleString('zh-TW');q('[data-rate-progress]').value=running?Math.min(10,(performance.now()-started)/1000):q('[data-rate-progress]').value;}
 function move(event){if(!running||event.pointerType!=='mouse'||event.isPrimary===false)return;for(const s of samplesFrom(event))meter.add(s.timeStamp,s.clientX,s.clientY);}
 function stop(message){if(!running)return;running=false;clearTimeout(timer);clearInterval(refresh);area.removeEventListener(kind,move);q('[data-rate-start]').disabled=false;q('[data-rate-stop]').hidden=true;area.classList.remove('is-running');paint();q('[data-rate-status]').textContent=message||(meter.snapshot().average===null?'移動資料不足，請重新測試並持續移動滑鼠。':'測試完成。');}
 q('[data-rate-start]').addEventListener('click',()=>{meter.clear();running=true;started=performance.now();q('[data-rate-start]').disabled=true;q('[data-rate-stop]').hidden=false;q('[data-rate-progress]').value=0;area.classList.add('is-running');q('[data-rate-status]').textContent='請在下方區域持續畫圈移動滑鼠，10 秒後自動結束。';area.addEventListener(kind,move,{passive:true});refresh=setInterval(paint,100);timer=setTimeout(()=>stop(),10000);paint();});
 q('[data-rate-stop]').addEventListener('click',()=>stop('已停止，保留這次測試結果。'));
 q('[data-rate-clear]').addEventListener('click',()=>{stop();meter.clear();q('[data-rate-progress]').value=0;q('[data-rate-status]').textContent='按開始測試，再到測試區持續移動滑鼠。';paint();});
 area.addEventListener('pointerleave',()=>{if(running)meter.breakSegment();});
 window.addEventListener('blur',()=>stop('視窗已切換，測試已停止。'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('頁面已切換，測試已停止。');});
 window.addEventListener('pagehide',()=>stop());paint();
}
