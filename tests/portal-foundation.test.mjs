import test from 'node:test';import assert from 'node:assert/strict';import{readFile,readdir}from'node:fs/promises';import{JSDOM}from'jsdom';import {createRequestHandler} from '../scripts/serve-local.mjs';
const dispatch = await createRequestHandler();
import {parseScript} from '../apps/maker/src/script-import.mjs';
const request=(p,method='GET')=>dispatch(new Request('https://example.test'+p,{method}));
test('public pages and internal links resolve, including trailing slash refresh',async()=>{const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));for(const[path,html]of Object.entries(pages)){assert.equal((await request(path)).status,200,path);const dom=new JSDOM(html,{url:'https://example.test'+path});assert.equal(dom.window.document.documentElement.lang,'zh-TW');for(const a of dom.window.document.querySelectorAll('a[href],script[src],link[href],img[src]')){const dest=a.getAttribute('href')||a.getAttribute('src');if(dest.startsWith('/')&&!dest.includes('#'))assert.equal((await request(dest)).status,200,dest)}dom.window.close()}assert.equal((await request('/works')).status,308);assert.equal((await request('/missing/')).status,404)});
test('account and write routes fail closed without fake cloud persistence',async()=>{for(const id of ['alice','bob']){const r=await request('/maker/04012r4/'+id+'/projects/private/');assert.equal(r.status,302);assert.match(r.headers.get('location'),/\/login\/$/)}for(const p of ['/api/projects','/api/assets','/api/login','/api/releases'])for(const m of ['GET','POST','DELETE'])assert.equal((await request(p,m)).status,404);assert.equal((await request('/works/','POST')).status,405)});
test('deployed editor runtime files match the retained editor',async()=>{
 let count=0;
 async function walk(dir){
  for(const f of await readdir(dir,{withFileTypes:true})){
   const path=dir+'/'+f.name;
   if(f.isDirectory()){
    if(!['server','.openai'].includes(f.name))await walk(path);
    continue;
   }
   const response=await request('/maker/04012r4/local/'+path.slice('apps/maker/runtime/'.length));
   assert.equal(response.status,200,path);
   if(f.name!=='index.html')assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile(path),path);
   count++;
  }
 }
 await walk('apps/maker/runtime');
 assert.ok(count>=24);
 const html=await(await request('/maker/04012r4/local/')).text();
 assert.match(html,/<base href="\/maker\/04012r4\/local\/">/);
 assert.match(html,/0\.40\.12_r4/);
});


test('public pages contain no decorative English captions or banned separators',async()=>{const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));for(const[path,html]of Object.entries(pages)){const d=new JSDOM(html);assert.equal(d.window.document.querySelector('.eyebrow, .brand small'),null,path);assert.doesNotMatch(d.window.document.body.textContent,/[．｜|—–·]/,path);d.window.document.querySelector('.news-letter-stream[aria-hidden="true"]')?.remove();if(path==='/'){const doc=d.window.document;assert.deepEqual([...doc.querySelectorAll('.home-section-title span[aria-hidden="true"]')].map(node=>node.textContent),['NEWS','TOOLS','UPDATES']);assert.deepEqual([...doc.querySelectorAll('.home-intro-words span')].map(node=>node.textContent).sort(),['CONFIG','CONFIG','LOADING','LOADING','NEWS','NEWS','PLAY','PLAY']);for(const node of doc.querySelectorAll('.home-intro,.home-section-title span[aria-hidden="true"]'))node.remove();}assert.doesNotMatch(d.window.document.body.textContent,/CREATE WITH|STORIES COME ALIVE|GAME & STORY CREATION|COMMUNITY|NEWS/,path);d.window.close()}});

test('breadcrumbs describe inner pages, and portal footer versions agree', async () => {
  const pages = JSON.parse(await readFile('apps/portal/pages.json', 'utf8'));
  const home = new JSDOM(pages['/']).window.document;
  assert.equal(home.querySelector('.site-breadcrumb, .hero-quick-nav, .hero-actions a[href="/about/"]'), null);
  const news = new JSDOM(pages['/live-news/']).window.document;
  const trail = news.querySelector('.site-breadcrumb');
  assert.deepEqual([...trail.querySelectorAll('a')].map(link => [link.textContent, link.getAttribute('href')]), [
    ['首頁', '/'], ['工具', '/tools/'],
  ]);
  assert.equal(trail.querySelector('[aria-current="page"]').textContent, '即時新聞');
  const separators = trail.querySelectorAll('svg[aria-hidden="true"] path');
  assert.equal(separators.length, 2);
  for (const separator of separators) {
    assert.equal(separator.getAttribute('fill'), 'none');
    assert.equal(separator.getAttribute('stroke'), '#000');
  }
  news.defaultView.close();
  const release = home.title.match(/\d+\.\d+\.\d+(?:_r\d+)?$/)?.[0];
  assert.ok(release);
  for (const [path, html] of Object.entries(pages)) {
    if (path === '/tools/qr-code/embed/') continue;
    const document = new JSDOM(html).window.document;
    assert.equal(document.querySelector('footer .release-version')?.textContent, 'v'+release, path);
    assert.equal(document.querySelector('footer .footer-bottom .fine'), null, path);
    if (path !== '/' && path !== '/creators/') {
      const breadcrumb = document.querySelector('body > .site-header + nav.site-breadcrumb');
      assert.ok(breadcrumb, path);
      assert.equal(breadcrumb.nextElementSibling, document.querySelector('#main'), path);
      assert.equal(breadcrumb.querySelectorAll('ol[role="list"] [aria-current="page"]').length, 1, path);
      assert.equal(breadcrumb.querySelector('[aria-current="page"]').matches('a, [tabindex]'), false, path);
    }
    if (path.startsWith('/tools/')) assert.doesNotMatch(document.body.textContent, /返回工具箱/, path);
    document.defaultView.close();
  }
  home.defaultView.close();
});

test('automatic background respects system motion and hidden tabs without controls or storage writes',async()=>{const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));for(const reduced of [true,false]){const d=new JSDOM(pages['/'],{url:'https://example.test/',runScripts:'outside-only'});const onChange=[];const pref={matches:reduced,addEventListener:(_,fn)=>{onChange.push(fn)}};d.window.matchMedia=()=>pref;d.window.localStorage.setItem('koi-project-sentinel','keep');d.window.eval(await readFile('apps/portal/site.js','utf8'));const home=d.window.document.querySelector('.home');assert.equal(home.dataset.motion,reduced?'reduced':'auto');assert.equal(d.window.document.querySelector('.motion-toggle'),null);pref.matches=!reduced;onChange.forEach(fn=>fn({matches:!reduced}));assert.equal(home.dataset.motion,reduced?'auto':'reduced');Object.defineProperty(d.window.document,'hidden',{value:true,configurable:true});d.window.document.dispatchEvent(new d.window.Event('visibilitychange'));assert.equal(home.dataset.backgroundHidden,'true');Object.defineProperty(d.window.document,'hidden',{value:false});d.window.document.dispatchEvent(new d.window.Event('visibilitychange'));assert.equal(home.dataset.backgroundHidden,'false');assert.equal(d.window.localStorage.length,1);assert.equal(d.window.localStorage.getItem('koi-project-sentinel'),'keep');d.window.close()}});

test('homepage keeps tools and news without the retired showcase',async()=>{const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),d=new JSDOM(pages['/']).window.document;assert.equal(d.querySelector('#create-steps,.community-intro,.getting-started'),null);assert(d.querySelector('#home-tools'));assert.equal(d.querySelector('.showcase,[data-marquee],.story-dialog'),null);assert(d.querySelector('[data-live-home]'));});

test('downloaded practice script parses with the shared KOI Script parser and both branches finish',async()=>{const source=await readFile('apps/portal/examples/first-scene.txt','utf8'),response=await request('/examples/first-scene.txt');assert.equal(response.status,200);assert.equal(await response.text(),source);const{Engine}=await import('../apps/maker/src/engine.mjs');const p={id:'practice',title:'練習',settings:{},variables:{},images:[],audio:[],videos:[],minigames:[],chapters:[{id:'first',title:'第一幕',events:[]}]};const parsed=parseScript(source,p);assert.deepEqual(parsed.diagnostics,[]);p.chapters[0].events=parsed.events;const endings=[];for(const choice of[0,1]){const engine=new Engine(p);let steps=0;while(engine.event&&engine.event.type!=='end'&&steps++<30){assert.equal(engine.state.error,null);assert.ok(engine.advance(engine.event.type==='choice'?choice:undefined))}assert.ok(steps<30);assert.equal(engine.event.type,'end');endings.push(engine.event.text)}assert.equal(new Set(endings).size,2)});


test('homepage preserves hero copy and local project storage',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),d=new JSDOM(pages['/'],{url:'https://example.test/',runScripts:'outside-only'}),w=d.window;w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.localStorage.setItem('koi-project-sentinel','keep');w.eval(await readFile('apps/portal/site.js','utf8'));
 assert.equal(w.document.querySelector('.hero-shortcuts,[data-carousel]'),null);
 assert.deepEqual([...w.document.querySelectorAll('#home-hero-title .marker')].map(line=>line.textContent),['把喜歡的事','慢慢做出來']);
 assert.equal(w.document.querySelector('.hero-copy p').innerHTML,'Ciallo～(∠・ω&lt; )⌒☆<br>程式、故事，還有日常的事<br>這裡是我的創作工作室 ^^');
 assert.equal(w.localStorage.length,1);w.close();
});

test('homepage keeps pinch zoom independent of decorative motion',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
 const {window:w}=new JSDOM(pages['/'],{url:'https://example.test/',runScripts:'outside-only'});
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.visualViewport=new w.EventTarget();
 w.visualViewport.scale=1;
 w.eval(await readFile('apps/portal/site.js','utf8'));
 const home=w.document.querySelector('.home');
 assert.equal(w.document.querySelector('meta[name="viewport"]').content,'width=device-width,initial-scale=1');
 for(const scale of [2,1]){
   w.visualViewport.scale=scale;
   w.visualViewport.dispatchEvent(new w.Event('resize'));
   assert.equal(home.hasAttribute('data-zoomed'),false);
   assert.equal(home.dataset.motion,'auto');
   assert.equal(w.scrollY,0);
 }
 w.close();
});
test('news categories filter the actual messages and recover to all',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),d=new JSDOM(pages['/news/'],{runScripts:'outside-only'}),w=d.window;w.eval(await readFile('apps/portal/site.js','utf8'));
 const rows=[...w.document.querySelectorAll('[data-news-list] .news-row')];assert.equal(rows.length,2);
 for(const cat of ['平台消息','製作器']){w.document.querySelector('[data-news-filter="'+cat+'"]').click();assert.equal(rows.filter(r=>!r.hidden).length,1);assert.equal(rows.find(r=>!r.hidden).querySelector('.category').textContent.trim(),cat);assert.equal(w.document.querySelector('[data-news-count]').textContent,'1 則消息')}
 w.document.querySelector('[data-news-filter="all"]').click();assert.equal(rows.filter(r=>!r.hidden).length,2);w.close();
});
test('mobile menu closes on Escape, link selection and desktop resize',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),d=new JSDOM(pages['/works/'],{runScripts:'outside-only'}),w=d.window;w.eval(await readFile('apps/portal/site.js','utf8'));const b=w.document.querySelector('.menu'),nav=w.document.querySelector('.nav');
 assert.equal(b.querySelectorAll('span').length,3);b.click();assert.equal(b.getAttribute('aria-label'),'關閉選單');assert.ok(nav.classList.contains('open'));w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));assert.equal(b.getAttribute('aria-expanded'),'false');assert.equal(w.document.activeElement,b);
 b.click();nav.querySelector('a').dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));assert.equal(b.getAttribute('aria-expanded'),'false');b.click();Object.defineProperty(w,'innerWidth',{value:1400});w.dispatchEvent(new w.Event('resize'));assert.equal(b.getAttribute('aria-expanded'),'false');w.close();
});
test('news sharing copies the current article and reports clipboard rejection honestly',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
 for(const denied of [false,true]){
 const d=new JSDOM(pages['/news/platform-start/'],{url:'https://example.test/news/platform-start/',runScripts:'outside-only'}),w=d.window;let copied;
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>{if(denied)throw Error('denied');copied=text}}});
 w.eval(await readFile('apps/portal/site.js','utf8'));w.document.querySelector('[data-copy-link]').click();await new Promise(r=>setImmediate(r));
 assert.match(w.document.querySelector('[data-copy-status]').textContent,denied?/請複製瀏覽器/:/已複製/);if(!denied)assert.equal(copied,'https://example.test/news/platform-start/');w.close();
 }
});

test('removed characters and their artwork are no longer publicly available',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
 assert.equal((await request('/characters/')).status,404);
 for(let i=1;i<=8;i++){const id=String(i).padStart(2,'0');for(const name of ['mascot-','mascot-grip-','clay-'])assert.equal((await request('/images/'+name+id+'.svg')).status,404);assert.equal((await request('/images/showcase-'+id+'.svg')).status,404)}
 for(const html of Object.values(pages)){const d=new JSDOM(html);assert.equal(d.window.document.querySelector('[href*="/characters/"],.mascot-grip,.character-row'),null);d.window.close()}
});

test('previously published story image URLs retain their original assets',async()=>{
 const {createHash}=await import('node:crypto'),cards=JSON.parse(await readFile('apps/portal/story-cards.json','utf8'));
 assert.equal(cards.length,12);
 for(const {image,sha256} of cards){
  const response=await request(image);assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/png');assert.equal(createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex'),sha256);
 }
});
