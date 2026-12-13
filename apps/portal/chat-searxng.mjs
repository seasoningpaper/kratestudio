import {newsText} from './news-core.mjs';
export function searxEndpoint(value){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.port||!u.hostname.includes('.')||/^(?:localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(u.hostname)||u.hostname.endsWith('.local'))return null;const path=u.pathname.replace(/\/+$/,'');u.pathname=path.endsWith('/search')?path:path+'/search';return u.href;}catch{return null;}
}
export function parseSearxResults(data,safeUrl){
 if(!Array.isArray(data?.results))throw Error('SEARX_FORMAT');const rows=[],seen=new Set();
 for(const result of data.results.slice(0,40)){const url=safeUrl(result.url),title=newsText(result.title||''),summary=newsText(result.content||'');if(!url||!title||summary.length<6||seen.has(url))continue;seen.add(url);rows.push({title:title.slice(0,180),summary:summary.slice(0,700),url});if(rows.length===8)break;}
 if(!rows.length)throw Error('NO_RESULTS');return rows;
}
