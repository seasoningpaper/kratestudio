import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import vm from'node:vm';import{execFileSync}from'node:child_process';import{createGame,CHARACTERS,DANGER_Y,SHAPES}from'../games/merge/core.mjs';
const box={module:{exports:{}},exports:{},console};vm.runInNewContext(readFileSync('games/merge/matter.min.js','utf8'),box);const M=box.module.exports;
const wait=(g,ms)=>{for(let i=0;i<Math.ceil(ms/(1000/60));i++)g.step(1000/60);};
function fixture(levels){const g=createGame(M,{random:()=>0});g.start();for(let i=0;i<levels.length;i++){g.state.current=levels[i];g.state.cooldown=0;g.drop();const b=g.balls().at(-1);M.Body.setPosition(b,{x:180+i*9,y:530});M.Body.setVelocity(b,{x:0,y:0});}return g;}
test('real collision pairs merge once, and a four-body collision chains without duplicate score',()=>{const g=fixture([0,0,0,0]);wait(g,300);assert.equal(g.balls().length,1);assert.equal(g.balls()[0].plugin.merge.level,2);assert.equal(g.state.score,12);assert.equal(g.state.drops,4);g.destroy();});
test('different levels stay separate; aiming clamps every spawn within physical walls',()=>{const g=createGame(M,{random:()=>0});g.start();g.aim(-999);assert.equal(g.state.aim+SHAPES[0].minX,14);g.drop();wait(g,900);g.state.current=2;g.aim(999);assert.equal(g.state.aim+SHAPES[2].maxX,466);g.drop();wait(g,2000);assert.equal(g.balls().length,2);for(const b of g.balls()){assert(b.bounds.min.x>=11);assert(b.bounds.max.x<=469);assert(b.bounds.max.y<623);}g.destroy();});
test('cooldown prevents repeated drops; pause freezes physics, score and elapsed time; reset clears bodies',()=>{const g=createGame(M,{random:()=>0});assert.equal(g.drop(),false);g.start();assert(g.drop());assert.equal(g.drop(),false);wait(g,200);g.pause();const a=g.balls()[0].position.y,t=g.state.time;wait(g,3000);assert.equal(g.balls()[0].position.y,a);assert.equal(g.state.time,t);assert.equal(g.drop(),false);g.resume();wait(g,800);assert(g.drop());g.reset();assert.equal(g.balls().length,0);assert.equal(g.state.score,0);assert.equal(g.state.status,'ready');g.destroy();});
test('new falling characters never lose immediately; stable overflow must persist before game over',()=>{const g=createGame(M,{random:()=>0});g.start();g.drop();const b=g.balls()[0];M.Body.setStatic(b,true);M.Body.setPosition(b,{x:200,y:DANGER_Y-10});wait(g,1800);assert.equal(g.state.status,'playing');wait(g,1600);assert.equal(g.state.status,'playing');wait(g,700);assert.equal(g.state.status,'over');assert.equal(g.drop(),false);g.destroy();});
test('final merge celebrates once, and continuing does not merge two final characters into an invalid level',()=>{const g=fixture([7,7]);wait(g,100);assert.equal(g.state.status,'won');assert.equal(g.state.bestLevel,8);assert.equal(g.balls().length,1);g.resume();assert.equal(g.state.status,'playing');wait(g,1000);assert.equal(g.state.status,'playing');assert.equal(g.state.celebrated,true);g.destroy();});
test('long random play retains finite bodies and bounded frame steps without runaway simulation',()=>{let n=12;const random=()=>{n=(n*1664525+1013904223)>>>0;return n/2**32;};const g=createGame(M,{random});g.start();for(let k=0;k<100&&g.state.status==='playing';k++){g.aim(random()*400);g.drop();wait(g,900);}for(const b of g.balls())assert([b.position.x,b.position.y,b.velocity.x,b.velocity.y].every(Number.isFinite));assert(g.balls().length<101);const t=g.state.time;g.step(100000);assert(g.state.time-t<=101);g.destroy();});
test('standalone game preserves every existing page and removes third-party loader redirects and tracking',()=>{const before=execFileSync('git',['show','3d39ac7c7b46ebc8316e36b97f6b83c39cac3fcc:portal/pages.json'],{maxBuffer:50000000}).toString();const after=JSON.parse(readFileSync('apps/portal/pages.json','utf8')),old=JSON.parse(before);for(const path of Object.keys(old))assert.ok(after[path],path);const html=readFileSync('games/merge/index.html','utf8');assert(!/googletagmanager|createUnityInstance|tkgames|melon\.wasm/.test(html));assert(!html.includes('・'));});
test('browser input cancels touches, debounces held keys, pauses, resumes and preserves the best record',async()=>{
 const{JSDOM}=await import('jsdom');const core=await import('../games/merge/core.mjs');const{window:w}=new JSDOM(readFileSync('games/merge/index.html','utf8'),{url:'https://merge.test/',runScripts:'outside-only',pretendToBeVisual:true});let instance;const{FRAMES}=await import('../games/merge/sprites-r13.mjs');Object.assign(w,{...core,FRAMES},{createGame:(M,options)=>(instance=core.createGame(M,{...options,random:()=>0}))});w.Math.random=()=>0;w.eval(readFileSync('games/merge/matter.min.js','utf8'));let count=0,draws=[];const context=new Proxy({clearRect(){count=0;draws=[];},drawImage(...args){count++;draws.push(args);}},{get(t,p){return p in t?t[p]:()=>{};}});w.HTMLCanvasElement.prototype.getContext=()=>context;w.Image=class{set src(v){this._src=v;this.onload?.();}get src(){return this._src;}};let now=10,id=0;const fs=new Map();w.requestAnimationFrame=f=>{fs.set(++id,f);return id;};w.cancelAnimationFrame=n=>fs.delete(n);w.eval(readFileSync('games/merge/game.mjs','utf8').replace(/^import.*\n/gm,''));const q=s=>w.document.querySelector(s),canvas=q('#board');canvas.getBoundingClientRect=()=>({left:0,top:0,width:400,height:640});const tick=(n=1)=>{for(let i=0;i<n;i++){now+=1000/60;const f=[...fs.values()];fs.clear();for(const fn of f)fn(now);}};const pointer=type=>{const e=new w.Event(type,{bubbles:true,cancelable:true});Object.assign(e,{button:0,pointerId:1,clientX:200,clientY:300,pointerType:'touch'});canvas.dispatchEvent(e);};const key=repeat=>canvas.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Space',repeat,bubbles:true,cancelable:true}));assert.equal(q('#intro'),null,'game starts without a branding splash');assert.equal(instance.state.status,'ready');q('#primary').click();tick(2);pointer('pointerdown');pointer('pointercancel');pointer('pointerup');tick(80);assert.equal(count,1,'cancelled pointer leaves only the aiming preview');key(false);key(true);tick(100);assert.equal(count,2,'one body and one preview after a held key');key(false);tick(120);assert.equal(q('#score').textContent,'3',JSON.stringify({state:instance.state,balls:instance.balls().map(b=>({level:b.plugin.merge.level,x:b.position.x,y:b.position.y}))}));assert.equal(count,2,'two equal bodies become one larger body');q('#pause').click();assert.equal(q('#overlay-title').textContent,'暫停');const before=q('#score').textContent;key(false);tick(120);assert.equal(q('#score').textContent,before);q('#primary').click();assert(q('#overlay').hidden);q('#pause').click();q('#secondary').click();assert.equal(q('#score').textContent,'0');assert.equal(q('#best').textContent,'3');assert(JSON.parse(w.localStorage.getItem('krate-character-merge-v1')).discovered.includes(1));for(let level=0;level<FRAMES.length;level++){instance.state.current=level;instance.state.cooldown=0;tick(1);const [image,x,y,width,height]=draws[0];assert.equal(image.src,FRAMES[level].src);assert.equal(draws[0].length,5,'render the isolated sprite, never a neighbouring atlas rectangle');assert.equal(x,-width/2+core.SHAPES[level].offset.x);assert.equal(y,-height/2+core.SHAPES[level].offset.y);assert(Math.max(width,height)<=core.CHARACTERS[level].radius*2+.001);}w.dispatchEvent(new w.Event('pagehide'));assert.equal(JSON.parse(w.localStorage.getItem('krate-character-merge-v1')).best,3);w.close();
});
test('off-centre impacts produce real angular motion while a straight drop stays still on the floor',()=>{const g=createGame(M,{random:()=>0});g.start();g.drop();wait(g,2200);const first=g.balls()[0];assert(Number.isFinite(first.inertia));assert(Math.abs(first.position.x-240)<2,'flat contacts must not cause spontaneous sideways drift');assert(Math.abs(first.angle)<.02);g.state.current=1;g.state.cooldown=0;g.aim(266);g.drop();let rotation=0;for(let i=0;i<140;i++){g.step(1000/60);rotation=Math.max(rotation,...g.balls().map(b=>Math.abs(b.angle)));}assert(rotation>.03,'offset impact must rotate finite-inertia bodies');g.destroy();});

test('merging supports wakes a resting character so it falls onto the new stack',()=>{
 const g=createGame(M,{random:()=>0});g.start();
 const add=(level,x,y)=>{g.state.current=level;g.state.cooldown=0;g.drop();const b=g.balls().at(-1);M.Body.setPosition(b,{x,y});M.Body.setVelocity(b,{x:0,y:0});return b;};
 const top=add(2,237,553);M.Sleeping.set(top,true);
 add(0,220,602);add(0,240,602);
 wait(g,2000);assert.equal(g.state.score,3);assert(Math.abs(top.position.y-553)>2,'removed supports must not leave the upper character frozen at its old position');
 assert.equal(g.state.status,'playing');g.destroy();
});

test('the reported floating-body sequence settles after merges without stranding sleeping characters',()=>{
 let n=1;const random=()=>{n=(n*1664525+1013904223)>>>0;return n/2**32;};
 const g=createGame(M,{random});g.start();
 for(let i=0;i<105&&g.state.status==='playing';i++){
  g.aim(30+random()*420);g.drop();wait(g,1000);
  const bs=g.balls();
  const stranded=bs.filter(b=>b.isSleeping&&b.position.y+CHARACTERS[b.plugin.merge.level].radius<617&&!bs.some(c=>c!==b&&c.position.y>b.position.y+2&&Math.hypot(c.position.x-b.position.x,c.position.y-b.position.y)<CHARACTERS[c.plugin.merge.level].radius+CHARACTERS[b.plugin.merge.level].radius+2));
  assert.equal(stranded.length,0,`drop ${i}: no sleeping character may float without support`);
 }
 g.destroy();
});

test('the reported green head rests visibly on the red head instead of on an invisible circle',()=>{
 const g=createGame(M,{random:()=>0});g.start();
 const add=(level,y)=>{g.state.current=level;g.state.cooldown=0;g.drop();const b=g.balls().at(-1);M.Body.setPosition(b,{x:240,y});return b;};
 const red=add(4,570);M.Body.setStatic(red,true);
 const green=add(0,450);M.Body.setInertia(green,Infinity);wait(g,1000);
 const redTop=red.position.y+SHAPES[4].offset.y-331/406*50;
 const greenBottom=green.position.y+SHAPES[0].offset.y+322/403*18;
 assert(redTop-greenBottom<1,'the visible art must not be separated by the old circular hitbox gap');
 assert(Math.abs(red.bounds.min.y-green.bounds.max.y)<1,'the actual silhouettes must meet');
 assert.equal(g.state.status,'playing');g.destroy();
});

test('HUD images remain stable during play and default sound unlocks on Start without changing physics',async()=>{
 const {JSDOM}=await import('jsdom'),core=await import('../games/merge/core.mjs'),{FRAMES}=await import('../games/merge/sprites-r13.mjs');
 const {window:w}=new JSDOM(readFileSync('games/merge/index.html','utf8'),{url:'https://merge.test/',runScripts:'outside-only',pretendToBeVisual:true});
 let g,notify,resumes=0,starts=0,allocations=0;
 Object.assign(w,{...core,FRAMES},{createGame:(M,options)=>{notify=options.onChange;return g=core.createGame(M,{...options,random:()=>0});}});
 w.eval(readFileSync('games/merge/matter.min.js','utf8'));
 const q=s=>w.document.querySelector(s),canvas=q('#board');
 for(const prop of ['width','height']){const d=Object.getOwnPropertyDescriptor(w.HTMLCanvasElement.prototype,prop);Object.defineProperty(canvas,prop,{get(){return d.get.call(this);},set(value){allocations++;d.set.call(this,value);}});}
 w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});
 w.Image=class{set src(value){this.onload?.();}};
 w.requestAnimationFrame=()=>1;w.cancelAnimationFrame=()=>{};
 w.AudioContext=class{constructor(){this.state='suspended';this.currentTime=0;this.destination={};}resume(){resumes++;this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}createOscillator(){return{frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){},start(){starts++;},stop(){}};}createGain(){return{gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}};
 w.eval(readFileSync('games/merge/game.mjs','utf8').replace(/^import.*\n/gm,''));
 assert.equal(q('#sound').getAttribute('aria-pressed'),'true');assert.equal(resumes,0,'audio waits for a user gesture');assert.equal(g.state.status,'ready');assert.equal(q('#intro'),null);assert(!q('#merge-game').classList.contains('intro-active'));assert.equal(g.state.status,'ready','removing the splash must not start physics');assert.equal(resumes,0);
 q('#primary').click();assert.equal(resumes,1,'Start unlocks default-on audio');
 const pauseImage=q('#pause img'),observer=new w.MutationObserver(()=>{});observer.observe(q('#pause'),{attributes:true,childList:true,subtree:true});observer.observe(q('#next'),{attributes:true,childList:true,subtree:true});
 for(let i=0;i<20;i++)notify(g.state);
 assert.equal(observer.takeRecords().length,0,'unchanged HUD state must not replace images or rewrite portrait URLs');assert.equal(q('#pause img'),pauseImage);
 g.drop();wait(g,2000);g.drop();wait(g,2000);assert.equal(g.state.score,3);assert.equal(starts,1,'merge audio works without manually enabling sound');
 assert.equal(observer.takeRecords().length,0,'drops and merges with the same next character leave HUD images untouched');
 g.state.next=1;notify(g.state);assert.equal(observer.takeRecords().filter(r=>r.attributeName==='style').length,1);notify(g.state);assert.equal(observer.takeRecords().length,0);
 q('#pause').click();assert.equal(q('#pause img'),pauseImage);assert(pauseImage.src.endsWith('/play.svg'));const time=g.state.time;wait(g,1000);assert.equal(g.state.time,time);q('#primary').click();assert.equal(q('#pause img'),pauseImage);assert(pauseImage.src.endsWith('/pause.svg'));
 q('#sound').click();assert.equal(q('#sound').getAttribute('aria-pressed'),'false');const audible=starts;g.reset();g.start();g.drop();wait(g,2000);g.drop();wait(g,2000);assert.equal(g.state.score,3);assert.equal(starts,audible,'mute remains effective after restarting');
 allocations=0;w.dispatchEvent(new w.Event('resize'));w.dispatchEvent(new w.Event('resize'));assert.equal(allocations,0,'unchanged resize events must not clear the canvas backing store');
 observer.disconnect();w.close();
});

test('rapid taps avoid repeated layout/focus/storage work and never drive the physics clock',async()=>{
 const {JSDOM}=await import('jsdom'),core=await import('../games/merge/core.mjs'),{FRAMES}=await import('../games/merge/sprites-r13.mjs');
 const {window:w}=new JSDOM(readFileSync('games/merge/index.html','utf8'),{url:'https://merge.test/',runScripts:'outside-only',pretendToBeVisual:true});
 let g,reads=0,focuses=0,writes=0,steps=0,resumes=0,left=20,now=0,id=0;const frames=new Map();
 Object.assign(w,{...core,FRAMES},{createGame:(M,options)=>{g=core.createGame(M,{...options,random:()=>0});const step=g.step;g.step=ms=>{steps++;step(ms);};return g;}});
 w.eval(readFileSync('games/merge/matter.min.js','utf8'));
 const q=s=>w.document.querySelector(s),canvas=q('#board'),nativeFocus=canvas.focus.bind(canvas),setItem=w.Storage.prototype.setItem;
 canvas.focus=options=>{focuses++;nativeFocus(options);};canvas.getBoundingClientRect=()=>{reads++;return{left,top:50,width:480,height:640};};
 w.Storage.prototype.setItem=function(...args){writes++;return setItem.apply(this,args);};
 w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});w.Image=class{set src(value){this.onload?.();}};
 w.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};w.cancelAnimationFrame=n=>frames.delete(n);
 w.AudioContext=class{state='suspended';resume(){resumes++;return new Promise(()=>{});}};
 w.eval(readFileSync('games/merge/game.mjs','utf8').replace(/^import.*\n/gm,''));
 const advance=(count=1)=>{for(let i=0;i<count;i++){now+=1000/60;const callbacks=[...frames.values()];frames.clear();for(const fn of callbacks)fn(now);}};
 const pointer=(type,x=260)=>{const e=new w.Event(type,{bubbles:true,cancelable:true});Object.assign(e,{button:0,pointerId:1,clientX:x,clientY:350,pointerType:'touch'});canvas.dispatchEvent(e);};
 q('#primary').click();advance(2);assert.equal(canvas.dataset.inputMode,'keyboard');const initialWrites=writes;pointer('pointerdown');pointer('pointerup');assert.equal(g.state.drops,1);assert.equal(canvas.dataset.inputMode,'pointer');assert.equal(writes,initialWrites,'unchanged record must not synchronously write storage on drop');advance(6);
 const first=g.balls()[0],y=first.position.y,time=g.state.time;reads=focuses=steps=0;
 for(let i=0;i<300;i++){pointer('pointerdown',100+i%200);pointer('pointerup',100+i%200);}
 assert.equal(resumes,1,'rapid input must not flood a pending audio unlock with repeated resume requests');assert.equal(reads,0,'cached canvas geometry must serve a burst of taps');assert.equal(focuses,0,'already-focused canvas must not be repeatedly focused');assert.equal(steps,0,'pointer events never advance or reset simulation time');assert.equal(g.state.time,time);assert.equal(first.position.y,y);assert.equal(g.state.drops,1,'existing cooldown still rejects premature drops');assert.equal(frames.size,1,'input must not create extra animation loops');
 advance(6);assert(first.position.y>y,'falling continues independently of taps');w.document.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Tab',bubbles:true}));assert.equal(canvas.dataset.inputMode,'keyboard');
 pointer('pointerdown',200);const initialAim=g.state.aim;reads=0;
 for(let i=0;i<1000;i++)pointer('pointermove',200+i%201);
 assert.equal(g.state.aim,initialAim,'move events wait for the existing animation frame');advance();assert.equal(g.state.aim,200+999%201-left);assert.equal(reads,0);
 advance(40);assert.equal(g.state.cooldown,0);pointer('pointermove',410);pointer('pointerup',300);assert.equal(g.state.drops,2,'a drag started during cooldown still drops when released after cooldown');const finalAim=g.state.aim;assert.equal(finalAim,300-left);advance();assert.equal(g.state.aim,finalAim,'queued moves cannot overwrite the final release position');
 left=80;w.dispatchEvent(new w.Event('scroll'));reads=0;pointer('pointerdown',320);assert.equal(reads,1,'scroll invalidates cached viewport geometry');assert.equal(g.state.aim,240);pointer('pointercancel');advance(45);pointer('pointerup',320);assert.equal(g.state.drops,2,'cancelled gestures never leave a queued drop');
 pointer('pointerdown',260);pointer('pointermove',410);const leaveAim=g.state.aim;w.dispatchEvent(new w.Event('pagehide'));assert.equal(JSON.parse(w.localStorage.getItem('krate-character-merge-v1')).best,Number(q('#best').textContent));w.dispatchEvent(new w.Event('pageshow'));q('#primary').click();advance();assert.equal(g.state.aim,leaveAim,'leaving the page must discard queued input');w.close();
});
