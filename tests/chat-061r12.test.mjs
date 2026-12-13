import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssistant} from '../apps/portal/chat-assistant.mjs';
import {guideAnswer} from '../apps/portal/chat-guides.mjs';
import {createSupportResponder} from '../apps/portal/chat-support.mjs';
const h=t=>[{role:'user',content:t}];
test('screenshot questions answer directly with network unavailable',async()=>{
 let calls=0;const a=createAssistant({fetcher:async()=>{calls++;throw Error('offline');}});
 for(const [q,pattern] of [['我好開心呀',/開心|好事/],['我好累呀',/辛苦/],['怎麼手沖咖啡',/15 克、總注水 250 克/],['如何使用RenPy來製作遊戲',/label start:/],['如何從朋友變曖昧？',/單次|雙向投入/],['小檜溪置地廣場',/春日路 513 號/]]){const r=await a.reply(h(q));assert.match(r.content,pattern);assert.doesNotMatch(r.content,/目前無法讀取網頁|Google 搜尋/);}
 assert.equal(calls,0);
});
test('guide matching handles spelling and proportions without swallowing unrelated or live requests',()=>{
 assert.match(guideAnswer('教我用20g粉手沖咖啡').content,/333 克/);
 assert.match(guideAnswer("Ren’Py入門教學").content,/menu:/);
 for(const q of ['RenPy錯誤怎麼修','小檜溪置地廣場今天幾點營業','最新手沖咖啡價格','如何使用Python製作遊戲'])assert.equal(guideAnswer(q),null,q);
 for(const q of ['我好開心呀','我今天很開心！','太高興了'])assert.match(createSupportResponder().reply(q),/好事|開心/);
 for(const q of ['我不開心','開心是什麼','開心果價格'])assert.doesNotMatch(createSupportResponder().reply(q)||'',/太好了/);
});
test('reviewed guides keep source metadata and do not claim live retrieval',()=>{
 for(const q of ['怎麼手沖咖啡','如何使用RenPy來製作遊戲','小檜溪置地廣場']){const r=guideAnswer(q);assert.equal(r.mode,'reference-guide');assert.match(r.references[0].url,/^https:/);assert.doesNotMatch(r.content,/剛查到|即時取得/);}
});
