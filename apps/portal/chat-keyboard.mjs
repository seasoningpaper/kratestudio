// Safari moves the visual viewport when the software keyboard opens. Resize only
// the history while editing, then restore the pre-keyboard document position.
export function watchChatKeyboard({input,list,bottom,win=input.ownerDocument.defaultView}){
 const viewport=win.visualViewport;if(!viewport)return ()=>{};
 let session=null,frame=null,closing=null;
 const mobile=()=>win.matchMedia('(max-width: 760px)').matches;
 function remember(){if(!mobile()||session)return;session={scroll:win.scrollY,height:viewport.height,top:list.getBoundingClientRect().top,history:list.getBoundingClientRect().height,style:list.style.height,keyboard:false};}
 function restore(){if(!session)return;const saved=session;session=null;list.style.height=saved.style;if(saved.keyboard)win.scrollTo({top:saved.scroll,left:win.scrollX,behavior:'instant'});}
 function update(){frame=null;if(!session)return;
  // Do not interpret pinch zoom or the browser toolbar as a keyboard.
  const open=viewport.scale===1&&session.height-viewport.height>120;
  if(!open){if(session.keyboard||input.ownerDocument.activeElement!==input)restore();return;}
  session.keyboard=true;
  const atBottom=list.scrollHeight-list.scrollTop-list.clientHeight<24;
  const room=viewport.height-Math.max(0,session.top)-bottom.getBoundingClientRect().height-12;
  list.style.height=Math.max(80,Math.min(session.history,room))+'px';
  if(atBottom)list.scrollTop=list.scrollHeight;
  win.scrollTo({top:session.scroll,left:win.scrollX,behavior:'instant'});
 }
 function schedule(){if(frame!==null)win.cancelAnimationFrame(frame);frame=win.requestAnimationFrame(update);}
 function blur(){win.clearTimeout(closing);closing=win.setTimeout(()=>{if(input.ownerDocument.activeElement!==input&&viewport.height>=((session?.height||0)-120))restore();},350);}
 input.addEventListener('pointerdown',remember);input.addEventListener('focus',remember);input.addEventListener('blur',blur);input.addEventListener('input',schedule);viewport.addEventListener('resize',schedule);
 return ()=>{input.removeEventListener('pointerdown',remember);input.removeEventListener('focus',remember);input.removeEventListener('blur',blur);input.removeEventListener('input',schedule);viewport.removeEventListener('resize',schedule);win.clearTimeout(closing);if(frame!==null)win.cancelAnimationFrame(frame);restore();};
}
