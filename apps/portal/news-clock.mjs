// Advance network time with a monotonic timer, independent of the device calendar.
export function createNewsClock({fetcher=fetch,tick=()=>performance.now()}={}) {
 let anchor=null,flight=null;
 function accept(value) {
  const stamp=typeof value==='string'?Date.parse(value):NaN;
  if(!Number.isFinite(stamp))throw Error('Network time unavailable');
  const received=tick();
  anchor={stamp,tick:received};
 }
 function now(){return anchor?anchor.stamp+Math.max(0,tick()-anchor.tick):null;}
 async function sync(signal){
  if(!flight)flight=(async()=>{
   const r=await fetcher('/api/time',{cache:'no-store',signal});
   if(!r.ok)throw Error('Network time unavailable');
   accept((await r.json()).serverNow);
   return now();
  })().finally(()=>{flight=null;});
  return flight;
 }
 return {accept,now,sync};
}
