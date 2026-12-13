import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {JSDOM} from 'jsdom';
const baseline='302b8b2eed2a6aafcfb627771d9d9106803ce6c6';
const old=path=>execFileSync('git',['show',baseline+':'+path],{maxBuffer:30*1024*1024});
const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
const before=JSON.parse(old('apps/portal/pages.json').toString());
const doc=html=>new JSDOM(html).window.document;
const inventory=d=>[...d.querySelectorAll('.tool-row')].map(a=>({href:a.getAttribute('href'),category:a.dataset.toolCategory,name:a.querySelector('h2,h3').textContent,description:a.querySelector('p').textContent,image:a.querySelector('img').outerHTML})).sort((a,b)=>a.href.localeCompare(b.href));
test('0.6.3_r5 keeps all 18 tool names, descriptions, routes and Fluent assets unchanged',async()=>{
 const d=doc(pages['/tools/']);assert.deepEqual(inventory(d),inventory(doc(before['/tools/'])));assert.equal(inventory(d).length,18);
 assert.deepEqual([...d.querySelectorAll('[data-tool-group]')].map(e=>[e.dataset.toolGroup,e.querySelectorAll('.tool-row').length]),[['生活',9],['時間',4],['程式',2],['文字',3]]);
 for(const a of d.querySelectorAll('.tool-row')){assert.equal(d.getElementById(a.getAttribute('aria-labelledby')).textContent,a.querySelector('h3').textContent);assert.equal(d.getElementById(a.getAttribute('aria-describedby')).textContent,a.querySelector('p').textContent);const img=a.querySelector('img');for(const file of [img.getAttribute('src'),img.getAttribute('srcset').split(' ')[0]])assert.deepEqual(await readFile('portal'+file),old('portal'+file));}
});
test('search still hides empty sections and recovers without category filter buttons',async()=>{
 const w=new JSDOM(pages['/tools/'],{runScripts:'outside-only'}).window,d=w.document;w.eval((await readFile('apps/portal/tools.js','utf8')).replace(/^import.*\n/,''));
 const visible=()=>[...d.querySelectorAll('.tool-row')].filter(x=>!x.hidden);const groups=()=>[...d.querySelectorAll('[data-tool-group]')].filter(x=>!x.hidden);const query=q=>{d.querySelector('#tool-search').value=q;d.querySelector('#tool-search').dispatchEvent(new w.Event('input'));};
 assert.equal(d.querySelector('.tool-filters,[data-tool-filter]'),null);query('');assert.equal(visible().length,18);assert.equal(groups().length,4);query('時區');assert.equal(visible().length,1);assert.match(visible()[0].textContent,/時區轉換/);query('不存在的工具');assert.equal(groups().length,0);assert.equal(d.querySelector('[data-tools-empty]').hidden,false);assert.equal(d.querySelector('[data-tool-count]').textContent,'0 個工具');query(' ＱＲ ');assert.equal(visible().length,1);assert.match(visible()[0].textContent,/QR Code/);query('ＫＫＡ－３７３２');assert.equal(visible().length,1);assert.match(visible()[0].textContent,/宇通/);query('翻譯');assert.deepEqual(groups().map(g=>g.dataset.toolGroup),['文字']);query('');assert.equal(visible().length,18);assert.equal(groups().length,4);assert.equal(d.querySelector('[data-tools-empty]').hidden,true);w.close();
});
test('all other pages, header, footer and existing utility logic are preserved apart from release labels',async()=>{
 assert.deepEqual(Object.keys(pages),Object.keys(before));
 for(const path of Object.keys(pages)){const strip=s=>s.replaceAll('0.6.3','0.6.3_r5');if(path==='/tools/'){const outside=s=>s.replace(/<main\b.*?<\/main>/s,'<MAIN/>');assert.equal(outside(pages[path]),strip(outside(before[path])));}else assert.equal(pages[path],strip(before[path]),path);}
 assert.equal((await readFile('apps/portal/tools.js','utf8')).split('const root=')[1],old('apps/portal/tools.js').toString().split('const root=')[1]);
 const css=await readFile('apps/portal/tools.css','utf8');assert.equal(css.split('/* 0.6.3:')[0],old('apps/portal/tools.css').toString().split('/* 0.6.3:')[0]);assert.doesNotMatch(pages['/tools/'],/tools-heading-art|tool-go/);
});
