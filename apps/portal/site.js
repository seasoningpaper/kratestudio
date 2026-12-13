const toggle=document.querySelector('.menu'),nav=document.querySelector('.nav');
const setMenu=open=>{if(!toggle||!nav)return;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'關閉選單':'開啟選單');nav.classList.toggle('open',open)};
toggle?.addEventListener('click',()=>setMenu(toggle.getAttribute('aria-expanded')!=='true'));
nav?.addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false)});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&toggle?.getAttribute('aria-expanded')==='true'){setMenu(false);toggle.focus()}});
window.addEventListener('resize',()=>{if(window.innerWidth>1260)setMenu(false)});
const tablist=document.querySelector('[data-creation-tabs]');
if(tablist){
  const tabs=[...tablist.querySelectorAll('[role="tab"]')];
  const selectTab=(tab,focus=false)=>{tabs.forEach(button=>{const selected=button===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;document.getElementById(button.getAttribute('aria-controls')).hidden=!selected});if(focus)tab.focus()};
  tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>selectTab(tab));tab.addEventListener('keydown',event=>{let target;if(event.key==='ArrowRight')target=(index+1)%tabs.length;if(event.key==='ArrowLeft')target=(index+tabs.length-1)%tabs.length;if(event.key==='Home')target=0;if(event.key==='End')target=tabs.length-1;if(target!==undefined){event.preventDefault();selectTab(tabs[target],true)}})});
}
// Decorative motion is automatic and never writes project or preference storage.
const home=document.querySelector('.home');
if(home){
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const applyMotion=()=>{home.dataset.motion=preference.matches?'reduced':'auto'};
  applyMotion();
  preference.addEventListener('change',applyMotion);
  const applyVisibility=()=>{home.dataset.backgroundHidden=String(document.hidden)};
  applyVisibility();
  document.addEventListener('visibilitychange',applyVisibility);
  // Progressive enhancement: content stays visible without JavaScript or observers.
  if('IntersectionObserver' in window){
    const reveal=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{if(entry.isIntersecting){
        if(!preference.matches)entry.target.classList.add('reveal-arrived');
        reveal.unobserve(entry.target);
      }});
    },{threshold:.12});
    home.querySelectorAll('.section-head,.work,.maker-intro,.empty,.home-live-news .live-news-results,.home-tool-links,.home-news-list').forEach(el=>reveal.observe(el));
  }
}


// Local reflection never changes layout or project storage.
document.querySelectorAll('.action,.news-row,.step-panel').forEach(surface=>{
 if(surface.closest('.hero-feature'))return;
 surface.classList.add('reflective');
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)'),fine=window.matchMedia?.('(hover: hover) and (pointer: fine)');
 let frame;
 const clear=()=>{window.cancelAnimationFrame?.(frame);surface.removeAttribute('data-pointer-light')};
 surface.addEventListener('pointermove',event=>{
  if(reduce?.matches||!fine?.matches||(event.pointerType&&event.pointerType!=='mouse'))return;
  const r=surface.getBoundingClientRect();
  window.cancelAnimationFrame?.(frame);frame=window.requestAnimationFrame(()=>{surface.style.setProperty('--pointer-x',(event.clientX-r.left)/r.width*100+'%');surface.style.setProperty('--pointer-y',(event.clientY-r.top)/r.height*100+'%');surface.dataset.pointerLight='true'});
 });
 surface.addEventListener('pointerleave',clear);reduce?.addEventListener('change',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
});
const newsButtons=[...document.querySelectorAll('[data-news-filter]')];
if(newsButtons.length){
 const rows=[...document.querySelectorAll('[data-news-list] .news-row')],status=document.querySelector('[data-news-count]');
 newsButtons.forEach(button=>button.addEventListener('click',()=>{
  newsButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  let count=0;rows.forEach(row=>{row.hidden=button.dataset.newsFilter!=='all'&&row.querySelector('.category').textContent.trim()!==button.dataset.newsFilter;if(!row.hidden)count++});
  if(status)status.textContent=count+' 則消息';
 }));
}
document.querySelectorAll('[data-copy-link]').forEach(button=>button.addEventListener('click',async()=>{
 const status=button.parentElement.querySelector('[data-copy-status]');
 try{await navigator.clipboard.writeText(location.href);if(status)status.textContent='已複製連結。'}catch{if(status)status.textContent='請複製瀏覽器網址列中的連結。'}
}));

// Measure a complete repeated phrase so both mastheads move at 32 CSS px/second.
for(const track of document.querySelectorAll('.news-masthead .news-letter-track,.tools-masthead .tools-letter-track')){
 const phrase=track.firstElementChild;
 const measure=()=>{const width=phrase?.getBoundingClientRect().width;if(width>0)track.style.setProperty('--masthead-duration',(width/32)+'s');};
 measure();document.fonts?.ready.then(measure);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(measure).observe(phrase);
 const pause=()=>{track.style.animationPlayState=document.hidden?'paused':'';};
 document.addEventListener('visibilitychange',pause);pause();
}
