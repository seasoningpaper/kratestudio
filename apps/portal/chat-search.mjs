// No API or background search request. The search question is shared with Google
// only after the visitor clicks the result link. No private chat context is sent.
export function webSearchLinks(question,{previous=''}={}){
 const text=String(question||'').trim();
 if(!text||text.length>600)return {role:'assistant',content:'搜尋問題可以再精簡一點嗎？請縮短到 600 字以內。',mode:'guide',face:'curious'};
 const query=(previous?previous+' '+text:text).slice(-1200),url=new URL('https://www.google.com/search');
 url.searchParams.set('q',query);url.searchParams.set('hl','zh-TW');
 return {role:'assistant',content:'點下面查看這個問題的 Google 搜尋結果。',face:'curious',mode:'search-links',actions:[{label:'Google 搜尋結果',href:url.href,external:true}],query};
}
