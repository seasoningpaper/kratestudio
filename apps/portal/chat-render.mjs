// Link only exact source titles. Treat all upstream text as text, never HTML.
export function renderSearchText(node,content,references=[]){
 const doc=node.ownerDocument,fragment=doc.createDocumentFragment(),titles=new Map();
 for(const ref of references||[])try{const url=new URL(ref.url);if(url.protocol==='https:'&&!url.username&&!url.password&&ref.title)titles.set(ref.title.trim(),url.href);}catch{}
 const lines=String(content).replace(/^我把查到的資料整理成這些重點：\s*/,'').split('\n');
 lines.forEach((line,i)=>{
  const title=line.replace(/^\d+[.．、]\s*/, '').trim(),href=titles.get(title);
  if(href){const a=doc.createElement('a');a.className='chat-result-title';a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=title;fragment.append(a);}else fragment.append(doc.createTextNode(line));
  if(i<lines.length-1)fragment.append(doc.createTextNode('\n'));
 });const body=doc.createElement('span');body.append(fragment);node.replaceChildren(body);
}
