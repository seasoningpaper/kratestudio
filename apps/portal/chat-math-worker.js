// External CAS loads only for a mathematical request, off the UI thread.
importScripts('https://cdn.jsdelivr.net/npm/nerdamer@1.1.13/all.min.js');
onmessage=event=>{try{const {op,args}=event.data;if(typeof args!=='string'||args.length>500||! /^[\d\sa-z+*/^().,\-]+$/i.test(args))throw Error();if(!['diff','integrate','limit'].includes(op))throw Error();const parts=args.split(',');if(parts.length<2||parts.length>4)throw Error();let r;
 if(op==='integrate'&&parts.length===4)r=nerdamer('defint('+[parts[0],parts[2],parts[3],parts[1]].join(',')+')');else r=nerdamer(op+'('+args+')');
 const text=r.toString();if(/integrate\(|limit\(|defint\(/.test(text))throw Error();postMessage({result:(op==='diff'?'導數：':op==='limit'?'極限：':'積分：')+text+(op==='integrate'&&parts.length===2?' + C':'')+'\n使用 Nerdamer 符號運算。結果的定義域、分支與收斂條件仍需依原題檢查。'});
 }catch{postMessage({error:true});}};
