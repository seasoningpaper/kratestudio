// Physical-key identity and observed chord statistics. No hardware verdicts.
const mods=new Set(['ShiftLeft','ShiftRight','ControlLeft','ControlRight','AltLeft','AltRight','MetaLeft','MetaRight']);
const aliases={' ':'Space',Esc:'Escape',OS:'Meta',Scroll:'ScrollLock',Del:'Delete'};
export function physicalCode(event){
 const modifier=aliases[event.key]||event.key;if(['Control','Alt','Shift','Meta'].includes(modifier)&&(event.location===1||event.location===2))return modifier+(event.location===1?'Left':'Right');
 if(typeof event.code==='string'&&event.code&&event.code!=='Unidentified')return event.code;
 const key=aliases[event.key]||event.key,side=event.location===1?'Left':event.location===2?'Right':'';
 if(['Control','Alt','Shift','Meta'].includes(key))return side?key+side:key;
 if(event.location===3){const pad={Enter:'Enter',Delete:'Decimal',Decimal:'Decimal',Insert:'0',End:'1',ArrowDown:'2',PageDown:'3',ArrowLeft:'4',Clear:'5',ArrowRight:'6',Home:'7',ArrowUp:'8',PageUp:'9','+':'Add','-':'Subtract','*':'Multiply','/':'Divide','.':'Decimal',',':'Comma'};if(pad[key])return 'Numpad'+pad[key];if(/^\d$/.test(key))return 'Numpad'+key;}
 if(/^[a-z]$/i.test(key||''))return 'Key'+key.toUpperCase();if(/^\d$/.test(key||''))return 'Digit'+key;
 return key||'Unidentified';
}
export function createKeyState(){
 const held=new Map(),seen=new Set();let peak=0;
 return {held,seen,get peak(){return peak;},down(code,at){const fresh=!held.has(code);if(fresh){held.set(code,at);seen.add(code);peak=Math.max(peak,held.size);}return fresh;},up(code,at){if(!held.has(code))return null;const duration=Math.max(0,at-held.get(code));held.delete(code);return duration;},release(){held.clear();},clear(){held.clear();seen.clear();peak=0;}};
}
export const CHORDS=[{name:'方向鍵',codes:['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']},{name:'Q、W、A、S',codes:['KeyQ','KeyW','KeyA','KeyS']},{name:'Z、X、C、V、U、I、O、P',codes:['KeyZ','KeyX','KeyC','KeyV','KeyU','KeyI','KeyO','KeyP']}];
export function observeChord(required,held){const keys=new Set(held);const matched=required.filter(code=>keys.has(code));return {matched:matched.length,complete:matched.length===required.length,extra:[...keys].filter(code=>!required.includes(code)&&!mods.has(code))};}
