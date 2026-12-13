const root=document.querySelector('.works-pop');
if(root){
 const input=root.querySelector('#work-query'),items=[...root.querySelectorAll('[data-work]')],empty=root.querySelector('[data-work-empty]');
 input.addEventListener('input',()=>{const words=input.value.normalize('NFKC').toLocaleLowerCase('zh-TW').trim().split(/\s+/).filter(Boolean);let visible=0;for(const item of items){const haystack=(item.dataset.search+' '+item.textContent).toLocaleLowerCase('zh-TW');item.hidden=!words.every(word=>haystack.includes(word));if(!item.hidden)visible++;}empty.hidden=visible>0;});
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),shapes=[...root.querySelectorAll('[data-depth]')];let frame=0;
 let arrowFrame=0,arrowTimer=0,arrowPlayed=false;
 const arrow=root.querySelector('.works-pop-falling-arrow'),impact=root.querySelector('.works-exclamation-impact');
 const stopArrow=()=>{clearTimeout(arrowTimer);cancelAnimationFrame(arrowFrame);arrowFrame=0;if(arrow)arrow.hidden=true;impact?.classList.remove('is-arrow-hit');};
 if(arrow)document.body.append(arrow);
 const startArrow=()=>{
  if(!arrow||!impact||arrowPlayed||reduced.matches||document.hidden)return;
  arrow.hidden=false;
  const point=impact.getBoundingClientRect(),size=arrow.getBoundingClientRect().height||62;
  if(point.top<0||point.top>innerHeight){stopArrow();return;}
  const fallAngle=-35;
  const radians=fallAngle*Math.PI/180;
  // The SVG tip is (43,72) in an 84×88 viewBox. The square wrapper rotates about its center.
  const scale=size/88;
  const tipX=size/2+scale*(Math.cos(radians)-28*Math.sin(radians));
  const tipY=size/2+scale*(Math.sin(radians)+28*Math.cos(radians));
  let x=0,y=-size-12,vy=0,vx=0,angle=fallAngle,spin=0,last=0,hit=false;
  const tick=now=>{
   if(reduced.matches||document.hidden){stopArrow();return;}
   const dt=last?Math.min((now-last)/1000,.032):0;last=now;
   let targetY=0;
   if(!hit){
    const live=impact.getBoundingClientRect();
    if(live.bottom<=0||live.top>=innerHeight){stopArrow();return;}
    x=(live.left+live.right)/2-tipX;
    targetY=live.top-tipY;
   }
   vy+=1800*dt;y+=vy*dt;x+=vx*dt;angle+=spin*dt;
   if(!hit&&y>=targetY){hit=true;arrowPlayed=true;y=targetY;vy=-345;vx=175;spin=190;impact.classList.add('is-arrow-hit');}
   arrow.classList.add('is-falling');arrow.style.transform=`translate(${x}px,${y}px) rotate(${angle}deg)`;
   if(y>innerHeight+size*2){stopArrow();return;}arrowFrame=requestAnimationFrame(tick);
  };arrowFrame=requestAnimationFrame(tick);
 };
 const scheduleArrow=()=>{clearTimeout(arrowTimer);if(!arrowPlayed&&!arrowFrame&&!reduced.matches&&!document.hidden&&root.classList.contains('is-art-ready'))arrowTimer=setTimeout(startArrow,1000);};
 const paint=()=>{frame=0;const y=reduced.matches?0:Math.min(window.scrollY,3000);for(const shape of shapes)shape.style.setProperty('--works-drift',`${y*Number(shape.dataset.depth)}px`);};
 if('IntersectionObserver' in window){
  root.classList.add('has-reveals');
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-revealed');observer.unobserve(entry.target);}},{threshold:.08});
  for(const item of items)observer.observe(item);
  const art=root.querySelector('.works-pop-art>img'),ready=()=>{root.classList.add('is-art-ready');scheduleArrow();};
  if(art.complete){art.decode?.().then(ready,ready)??ready();}else{art.addEventListener('load',ready,{once:true});art.addEventListener('error',ready,{once:true});}
 }
 const scroll=()=>{if(!frame&&!document.hidden)frame=requestAnimationFrame(paint);};
 window.addEventListener('scroll',scroll,{passive:true});reduced.addEventListener('change',()=>{scroll();if(reduced.matches)stopArrow();else if(root.classList.contains('is-art-ready'))scheduleArrow();});
 document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('works-motion-paused',document.hidden);if(document.hidden){cancelAnimationFrame(frame);frame=0;stopArrow();}else{scroll();scheduleArrow();}});
 window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;stopArrow();});window.addEventListener('pageshow',event=>{if(event.persisted)scheduleArrow();});paint();
}
