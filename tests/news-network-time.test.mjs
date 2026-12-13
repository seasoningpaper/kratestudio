import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {createNewsClock} from '../apps/portal/news-clock.mjs';
import {createNewsService,timeResponse} from '../apps/portal/news-server.mjs';
import * as core from '../apps/portal/news-core.mjs';

const base=Date.parse('2026-11-08T16:30:00Z');
test('network clock advances independently of device date and rejects missing time',async()=>{
 let tick=100,server=base,calls=0;
 const clock=createNewsClock({tick:()=>tick,fetcher:async()=>{calls++;return Response.json({serverNow:new Date(server).toISOString()});}});
 assert.equal(clock.now(),null);
 assert.throws(()=>clock.accept(undefined));
 await Promise.all([clock.sync(),clock.sync()]);assert.equal(calls,1);assert.equal(clock.now(),base);
 tick+=60000;assert.equal(clock.now(),base+60000);
 server+=3600000;await clock.sync();assert.equal(clock.now(),server);
});
test('cached news exposes current server time without changing feed update dates',async()=>{
 let now=base;
 const service=createNewsService({clock:()=>now,images:false,fetcher:async url=>new Response(url===core.NEWS_SOURCES[0].url?'<feed><entry><title>時間測試</title><link href="https://news.pts.org.tw/article/12345"/><updated>'+new Date(base-600000).toISOString()+'</updated></entry></feed>':'')});
 const request=()=>new Request('https://site.test/api/news');
 const first=await(await service(request())).json();now+=60000;
 const cached=await(await service(request())).json();
 assert.equal(cached.serverNow,new Date(now).toISOString());assert.equal(cached.updatedAt,first.updatedAt);
 const response=timeResponse(new Request('https://site.test/api/time'),()=>now);
 assert.equal(response.headers.get('cache-control'),'no-store');assert.equal((await response.json()).serverNow,cached.serverNow);
 assert.equal(timeResponse(new Request('https://site.test/api/time',{method:'POST'})).status,405);
});
for(const deviceDate of ['2001-01-01T00:00:00Z','2040-01-01T00:00:00Z'])test('news uses online time with device set to '+deviceDate,async()=>{
 const pages=JSON.parse(await readFile('apps/portal/pages.json','utf8'));
 const dom=new JSDOM(pages['/live-news/'],{url:'https://site.test/live-news/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 class WrongDate extends Date{constructor(...args){super(...(args.length?args:[deviceDate]));}static now(){return Date.parse(deviceDate);}}
 w.Date=WrongDate;Object.defineProperty(w.document,'hidden',{value:false,configurable:true});
 const row={source:'pts',url:'https://news.pts.org.tw/article/12345',title:'時間測試',publishedAt:new Date(base-120000).toISOString()};
 let fallback=deviceDate.startsWith('2040'),fallbackNow=null;
 w.fetch=async url=>{if(url.startsWith('/api/news')&&fallback)throw Error('feed unavailable');return {ok:true,json:async()=>({serverNow:new Date(base).toISOString(),items:[row],updatedAt:new Date(base).toISOString()})};};
 Object.assign(w,core,{AbortController,loadPublicNews:async options=>{fallbackNow=options.now;return{items:[row],updatedAt:new Date(base).toISOString()};}});
 w.createNewsClock=()=>createNewsClock({fetcher:(...args)=>w.fetch(...args),tick:()=>0});
 w.eval((await readFile('apps/portal/news.js','utf8')).replace(/^import[^\n]+\n/gm,''));
 await new Promise(r=>setImmediate(r));
 assert.equal(w.document.querySelector('time[data-news-relative]').textContent,'2分鐘前');
 if(fallback)assert.equal(fallbackNow,base);
 assert.equal(w.document.querySelector('[data-news-stream-time]').textContent,'2026.11.09 00:30');
 fallback=true;w.document.querySelector('[data-live-refresh]').click();await new Promise(r=>setImmediate(r));
 assert.equal(fallbackNow,base);assert.equal(w.document.querySelector('time[data-news-relative]').textContent,'2分鐘前');
 dom.window.close();
});
