import test from 'node:test';
import assert from 'node:assert/strict';
import {newsVideoFromHtml,createArticleService} from '../apps/portal/news-server.mjs';

const frame=id=>`<iframe src="https://www.youtube.com/embed/${id}"></iframe>`;
const imageLead='<div class="kv_container"><figure class="main-figure"><div><img src="cover.webp"></div></figure></div>';
const historicalBody='<div class="post-article"><h3>過往事件</h3><div class="raw-html-embed">'+frame('GOeinlZ--6U')+'</div></div>';

test('834901 layout: cited historical footage is not promoted above the article',()=>{
 assert.equal(newsVideoFromHtml(imageLead+historicalBody),'');
 assert.equal(newsVideoFromHtml(historicalBody),'');
});
test('lead video remains intact and ignores preceding, body, and related embeds',()=>{
 const lead='<div class="extra kv_container"><div class="embed-responsive">'+frame('oApwH91tLGU')+'</div></div>';
 assert.equal(newsVideoFromHtml(frame('GOeinlZ--6U')+lead+historicalBody),'oApwH91tLGU');
 assert.equal(newsVideoFromHtml('<!--'+lead+'-->'+imageLead+historicalBody),'');
 assert.equal(newsVideoFromHtml('<script>const example='+JSON.stringify(lead)+'</script>'+imageLead+historicalBody),'');
 assert.equal(newsVideoFromHtml('<div class="kv_container">'+frame('oApwH91tLGU')),'');
});
test('old article cache cannot retain a wrongly promoted body video',async()=>{
 const now=Date.parse('2026-11-09T08:00:00Z'),keys=[];
 const service=createArticleService({clock:()=>now,cache:{async match(key){keys.push(key);return key.includes('article-v031/')?Response.json({videoId:'GOeinlZ--6U',checkedAt:now}):null;},async put(){}},fetcher:async()=>new Response('<meta property="og:title" content="時間軸報導"><meta property="article:published_time" content="2026-11-09T06:40:00Z">'+imageLead+historicalBody)});
 const response=await service(new Request('https://x/api/news/article/834901'));
 assert.equal(response.status,200);assert.equal((await response.json()).videoId,'');
 assert.ok(keys.every(key=>!key.includes('article-v031/')));
});
