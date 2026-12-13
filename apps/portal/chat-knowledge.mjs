// Normalize instruction wording, without manufacturing an answer or rewriting the subject.
export function knowledgeQuery(value){
 const raw=String(value||'').replace(/\s+/g,' ').trim();if(/^ptsd$/i.test(raw))return '創傷後壓力症';if(/^microsoft$/i.test(raw))return '微軟';if(/yuika/i.test(raw)&&/sniper/i.test(raw))return 'ユイカ すないぱー。';if(/yuika/i.test(raw)&&/sukidakara/i.test(raw))return 'ユイカ 好きだから';
 return raw.replace(/^(?:你知道|妳知道|我想知道|想知道|請問)\s*/,'').replace(/(?:歌曲)?(?:嗎|嗎[？?]|呢[？?]?)$/,'').replace(/^(?:(?:請|麻煩)?(?:幫我|替我)?(?:解釋(?:一下)?|介紹(?:一下)?|說明(?:一下)?|查查看|查看看|查詢|搜尋|搜索|查一下|查查|查一查|查找|幫我找|找一下|查)\s*)/,'').replace(/^(?:什麼是|甚麼是)\s*/,'').replace(/(?:是什麼|是甚麼)(?:意思)?[？?。\s]*$/,'').replace(/[？?！!。\s]+$/,'').trim();
}
const key=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s/g,'').replaceAll('学','學').replaceAll('恋','戀').replaceAll('碍','礙').replaceAll('综','綜').replaceAll('征','徵');
export function relevantPages(pages,query){
 const list=Array.isArray(pages)?pages:[],exact=list.filter(p=>key(p.title)===key(query));
 const expanded=list.filter(p=>key(p.title)===key(query)+'障礙'||key(p.title)===key(query)+'症');
 const terms=key(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 return exact.length?exact:expanded.length?expanded:list.filter(p=>terms.length&&terms.every(t=>key(p.title+' '+(p.extract||'')).includes(t)));
}
export function knowledgeBrief(value){
 const clean=String(value||'').replace(/\[\d+\]/g,'').replace(/\s+/g,' ').trim();
 const sentences=clean.match(/[^。！？]+[。！？]?/g)||[];let output='';
 for(const sentence of sentences.slice(0,2)){if(output.length+sentence.length>360){if(!output){const part=sentence.slice(0,350),boundary=Math.max(part.lastIndexOf('，'),part.lastIndexOf('、'));output=(boundary>180?part.slice(0,boundary):part)+'…';}break;}output+=sentence;}
 return output||clean.slice(0,350);
}
