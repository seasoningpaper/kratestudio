const key='krate-chat-public-sources';
function clean(rows){return (Array.isArray(rows)?rows:[]).flatMap(row=>{try{const u=new URL(row.url);if(u.protocol!=='https:'||u.username||u.password||!row.title||!Number.isFinite(Date.parse(row.checkedAt)))return [];return [{title:String(row.title).slice(0,180),url:u.href,checkedAt:row.checkedAt}];}catch{return [];}}).slice(-12);}
export function rememberChatSources(rows,storage=sessionStorage){try{const prior=clean(JSON.parse(storage.getItem(key)||'[]')),added=clean(rows),map=new Map(prior.map(r=>[r.url,r]));for(const r of added)map.set(r.url,r);storage.setItem(key,JSON.stringify([...map.values()].slice(-12)));}catch{}}
export function clearChatSources(storage=sessionStorage){try{storage.removeItem(key);}catch{}}
export function readChatSources(storage=sessionStorage){try{return clean(JSON.parse(storage.getItem(key)||'[]'));}catch{return [];}}
