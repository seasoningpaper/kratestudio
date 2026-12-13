import test from 'node:test';import assert from 'node:assert/strict';import{newsCategory}from'../apps/portal/news-core.mjs';
test('publisher category labels stay four characters and never use headline keywords',()=>{
 for(const[category,want]of Object.entries({'全球':'國際新聞','國際':'國際新聞','政治':'政治新聞','社會':'社會新聞','地方':'地方新聞','產經':'產經新聞','環境':'環境新聞','生活':'生活資訊','生活文教':'生活資訊','社福人權':'社福人權','':'即時新聞','未知':'即時新聞'})){
  assert.equal(newsCategory({category,title:'總統地震大學股票太空'}),want);assert.equal([...want].length,4);
 }
});
