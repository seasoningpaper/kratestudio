export const BLACK_MAPPING = {
  "KeyZ": 48,
  "KeyS": 49,
  "KeyX": 50,
  "KeyD": 51,
  "KeyC": 52,
  "KeyV": 53,
  "KeyG": 54,
  "KeyB": 55,
  "KeyH": 56,
  "KeyN": 57,
  "KeyJ": 58,
  "KeyM": 59,
  "Comma": 60,
  "KeyQ": 60,
  "KeyL": 61,
  "Digit2": 61,
  "Period": 62,
  "KeyW": 62,
  "Semicolon": 63,
  "Digit3": 63,
  "Slash": 64,
  "KeyE": 64,
  "KeyR": 65,
  "Digit5": 66,
  "KeyT": 67,
  "Digit6": 68,
  "KeyY": 69,
  "Digit7": 70,
  "KeyU": 71,
  "KeyI": 72,
  "Digit9": 73,
  "KeyO": 74,
  "Digit0": 75,
  "KeyP": 76,
  "ArrowLeft": 64,
  "ArrowUp": 62,
  "ArrowRight": 67,
  "ArrowDown": 65,
  "Numpad0": 69,
  "Numpad1": 72,
  "Numpad2": 74,
  "Numpad3": 76,
  "Numpad4": 77,
  "Numpad5": 79,
  "Numpad6": 81,
  "Numpad7": 83,
  "Numpad8": 84,
  "Numpad9": 86,
  "NumpadMultiply": 91,
  "NumpadAdd": 88,
  "NumpadSubtract": 93,
  "NumpadDecimal": 71,
  "NumpadDivide": 89,
  "BracketLeft": 77,
  "Equal": 78,
  "BracketRight": 79
};
export const noteName = note => ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][note%12]+(Math.floor(note/12)-1);
export const keyLabel = code => ({Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",Equal:'=',Minus:'−',Backquote:'~',BracketLeft:'[',BracketRight:']',Backslash:'\\',Space:'Space',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',NumpadMultiply:'N*',NumpadAdd:'N+',NumpadSubtract:'N−',NumpadDecimal:'N.',NumpadDivide:'N/'}[code] ?? code.replace('Key','').replace('Digit','').replace('Numpad','N'));
const primaryKeys=['KeyQ','Digit2','KeyW','Digit3','KeyE','KeyR','Digit5','KeyT','Digit6','KeyY','Digit7','KeyU','KeyI','Digit9','KeyO','Digit0','KeyP','BracketLeft','Equal','BracketRight'];
export function preferredKeyLabel(mapping,note){const codes=Object.keys(mapping).filter(code=>mapping[code]===note);return keyLabel(primaryKeys.find(code=>codes.includes(code))||codes[0]||'');}
export function instrumentColor(program){return 'hsl('+((Number(program)*137.508+190)%360).toFixed(2)+' 58% 44%)';}
export function renderPhysicalKeyboard(row,key,nav,pad){
 const letters=s=>[...s].map(c=>['Key'+c,c]),digits=[...`1234567890`].map(c=>['Digit'+c,c]);
 row([['Escape','Esc'],[null,'',1],...Array.from({length:12},(_,i)=>['F'+(i+1),'F'+(i+1)]).flatMap((e,i)=>i===4||i===8?[[null,'',.5],e]:[e])]);
 row([['Backquote','`'],...digits,['Minus','−'],['Equal','='],['Backspace','Backspace',2]]);
 row([['Tab','Tab',1.5],...letters('QWERTYUIOP'),['BracketLeft','['],['BracketRight',']'],['Backslash','\\',1.5]]);
 row([['CapsLock','Caps Lock',1.75],...letters('ASDFGHJKL'),['Semicolon',';'],['Quote',"'"],['Enter','Enter',2.25]]);
 row([['ShiftLeft','左 Shift',2.25],...letters('ZXCVBNM'),['Comma',','],['Period','.'],['Slash','/'],['ShiftRight','右 Shift',2.75]]);
 row([['ControlLeft','左 Ctrl',1.25],['MetaLeft','左 Win',1.25],['AltLeft','左 Alt',1.25],['Space','空白鍵',6.25],['AltRight','右 Alt',1.25],['MetaRight','右 Win',1.25],['ContextMenu','Menu',1.25],['ControlRight','右 Ctrl',1.25]]);
 [['PrintScreen','PrtSc',1,1],['ScrollLock','Scroll',2,1],['Pause','Pause',3,1],['Insert','Ins',1,2],['Home','Home',2,2],['PageUp','PgUp',3,2],['Delete','Del',1,3],['End','End',2,3],['PageDown','PgDn',3,3],['ArrowUp','↑',2,5],['ArrowLeft','←',1,6],['ArrowDown','↓',2,6],['ArrowRight','→',3,6]].forEach(([c,l,x,y])=>key(nav,c,l,1,{gridColumn:String(x),gridRow:String(y)}));
 [['AudioVolumeDown','音量 −',1,1],['AudioVolumeUp','音量 +',2,1],['AudioVolumeMute','靜音',3,1],['NumLock','Num',1,2],['NumpadDivide','/',2,2],['NumpadMultiply','×',3,2],['NumpadSubtract','−',4,2],['Numpad7','7',1,3],['Numpad8','8',2,3],['Numpad9','9',3,3],['NumpadAdd','+',4,3,1,2],['Numpad4','4',1,4],['Numpad5','5',2,4],['Numpad6','6',3,4],['Numpad1','1',1,5],['Numpad2','2',2,5],['Numpad3','3',3,5],['NumpadEnter','Enter',4,5,1,2],['Numpad0','0',1,6,2],['NumpadDecimal','.',3,6]].forEach(([c,l,x,y,w=1,h=1])=>key(pad,c,l,1,{gridColumn:x+' / span '+w,gridRow:y+' / span '+h}));

}
