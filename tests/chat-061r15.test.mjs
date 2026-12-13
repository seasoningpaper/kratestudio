import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
import {knowledgeQuery,relevantPages} from '../apps/portal/chat-knowledge.mjs';
const h=content=>[{role:'user',content}];
test('navigation commands bypass news search and pasted text is summarized locally',async()=>{
 let calls=0;const a=createAssistant({fetcher:async()=>{calls++;throw Error();}});
 assert.equal((await a.reply(h('跳轉到即時新聞頁面'))).action.href,'/live-news/');
 assert.equal((await a.reply(h('打開antigravity連結'))).action.href,'https://antigravity.google/');
 const paragraph='摘要：圖片文字辨識可以將相片裡的文字轉為可編輯文字。辨識完成後應檢查文字，避免把誤讀的字當作事實。搜尋之前可以先修改關鍵字，再尋找來源佐證。';
 const r=await a.reply(h(paragraph));assert.match(r.content,/文字辨識/);assert.doesNotMatch(r.content,/Google 搜尋|我把查到/);assert.equal(calls,0);
});
test('entity aliases prefer the actual subject and reject unrelated encyclopedia pages',()=>{
 assert.equal(knowledgeQuery('ptsd'),'創傷後壓力症');assert.equal(knowledgeQuery('microsoft'),'微軟');assert.equal(knowledgeQuery('你知道yuika的sniper歌曲嗎'),'ユイカ すないぱー。');
 assert.deepEqual(relevantPages([{title:'創傷後壓力症'},{title:'海邊的曼徹斯特',extract:'創傷後壓力症'}],knowledgeQuery('ptsd')).map(p=>p.title),['創傷後壓力症']);
});
