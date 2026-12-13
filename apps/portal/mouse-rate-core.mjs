// Estimates only the mouse movement samples delivered by the browser.
export function createRateMeter(){
 let last=null,position=null,count=0,total=0,recent=[],head=0,windowTotal=0,peak=null;
 function clear(){last=null;position=null;count=0;total=0;recent=[];head=0;windowTotal=0;peak=null;}
 function breakSegment(){last=null;position=null;recent=[];head=0;windowTotal=0;}
 function add(at,x,y){
  if(!Number.isFinite(at)||!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(position&&position.x===x&&position.y===y)return false;
  if(last!==null&&at<=last)return false;
  const delta=last===null?null:at-last;last=at;position={x,y};
  if(delta===null||delta>100){recent=[];head=0;windowTotal=0;return true;}
  count++;total+=delta;recent.push({at,delta});windowTotal+=delta;
  while(head<recent.length&&at-recent[head].at>1000)windowTotal-=recent[head++].delta;
  if(head>4096){recent=recent.slice(head);head=0;}
  const n=recent.length-head;
  if(n>=20&&windowTotal>=100)peak=Math.max(peak||0,n*1000/windowTotal);
  return true;
 }
 function snapshot(){const n=recent.length-head;return {samples:count,average:total>=100&&count>=10?count*1000/total:null,current:windowTotal>=100&&n>=10?n*1000/windowTotal:null,peak,interval:count?total/count:null};}
 return{add,clear,breakSegment,snapshot};
}
export function samplesFrom(event){let rows=[];try{rows=event.getCoalescedEvents?.()||[];}catch{}return rows.length?rows:[event];}
