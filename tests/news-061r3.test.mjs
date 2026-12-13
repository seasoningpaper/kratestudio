import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import * as core from '../apps/portal/news-core.mjs';
import {createNewsClock} from '../apps/portal/news-clock.mjs';
import {newsCategoryFromHtml,newsMetadata} from '../apps/portal/news-server.mjs';
const url='https://news.pts.org.tw/article/834884',now=Date.parse('2026-11-09T08:00:00Z');
test('category comes from matching NewsArticle schema, not related content or site menus',()=>{
 const schema=n=>'<script type="application/ld+json">'+JSON.stringify(n)+'</script>';
 const html=schema({'@type':'NewsArticle',url:'https://news.pts.org.tw/article/999',articleSection:['政治']})+schema({'@type':'NewsArticle',url,articleSection:['生活文教','地震模型賽']});
 assert.equal(newsCategoryFromHtml(html,url),'生活文教');
 assert.equal(newsCategoryFromHtml('<a href="/category/1">政治</a>',url),'');
 assert.equal(newsCategoryFromHtml('<nav aria-label="breadcrumb"><a href="/category/5">生活文教</a></nav>',url),'生活文教');
 assert.equal(newsMetadata('<meta property="og:title" content="地震模型賽"><meta property="article:published_time" content="2026-11-09T06:00:00Z">'+html,url,now).category,'生活文教');
});
test('feed category and browser fallback retain publisher data',async()=>{
 const xml='<feed><entry><title>地震模型賽</title><link href="'+url+'"/><category term="生活文教"/><updated>2026-11-09T06:00:00Z</updated></entry></feed>';
 assert.equal(core.parseNewsFeed(xml,core.NEWS_SOURCES[0],now)[0].category,'生活文教');
 const {parsePublicNews}=await import('../apps/portal/news-public.mjs');
 const rows=parsePublicNews({status:'ok',feed:{url:core.NEWS_SOURCES[0].url},items:[{title:'地震模型賽',link:url,pubDate:'2026-11-09T06:00:00Z',categories:['生活文教']}]},core.NEWS_SOURCES[0],now);
 assert.equal(core.newsCategory(rows[0]),'生活資訊');
});
test('visible archive cards load missing summaries and categories without changing titles or layout',async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8')),dom=new JSDOM(pages['/live-news/'],{url:'https://x/live-news/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 const rows=Array.from({length:10},(_,i)=>({source:'pts',url:'https://news.pts.org.tw/article/'+(834880+i),title:'文章'+i,publishedAt:new Date(now-i*60000).toISOString(),summary:'',image:''}));
 Object.defineProperty(w.document,'hidden',{value:false});w.matchMedia=()=>({matches:false,addEventListener(){}});w.setInterval=()=>1;w.HTMLElement.prototype.scrollIntoView=()=>{};
 let active=0,maxActive=0;const requested=[];
 w.fetch=async path=>{
  if(path==='/api/news')return Response.json({items:rows,serverNow:new Date(now).toISOString(),updatedAt:new Date(now).toISOString()});
  const id=String(path).match(/article\/(\d+)$/)?.[1];assert.ok(id);requested.push(id);active++;maxActive=Math.max(maxActive,active);await new Promise(r=>setTimeout(r,5));active--;
  const row=rows.find(n=>core.newsArticleId(n.url)===id);return Response.json({...row,category:'生活文教',summary:'公視提供的摘要'+id});
 };
 Object.assign(w,core,{AbortController,loadPublicNews:async()=>{throw Error();},createNewsClock:()=>createNewsClock({fetcher:(...args)=>w.fetch(...args),tick:()=>0})});
 w.eval((await readFile('apps/portal/news.js','utf8')).replace(/^import[^\n]+\n/gm,''));
 try{
  for(let i=0;i<40&&w.document.querySelectorAll('.live-news-category').length<9;i++)await new Promise(r=>setTimeout(r,5));
  for(let i=0;i<40&&[...w.document.querySelectorAll('.live-news-excerpt')].some(n=>!n.textContent.startsWith('公視提供的摘要'));i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(w.document.querySelectorAll('.live-news-excerpt').length,9);
  assert.ok([...w.document.querySelectorAll('.live-news-excerpt')].every(n=>n.textContent.startsWith('公視提供的摘要')));
  assert.ok([...w.document.querySelectorAll('.live-news-category')].every(n=>n.textContent==='生活資訊'));
  assert.equal(requested.length,9);assert.ok(maxActive<=3);assert.equal(w.document.querySelector('h3').textContent,'文章0');
 }finally{w.close();}
});
