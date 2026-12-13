// Small, deterministic programming tutor. Never execute pasted code or send it to search.
import {calculate} from './chat-local.mjs';
const py='https://docs.python.org/3/tutorial/',js='https://developer.mozilla.org/zh-TW/docs/Web/JavaScript/Guide';
export function createProgrammingResponder(){let language=null;
 const answer=(content,url=language==='js'?js:py)=>({content:content+'\n\n程式語言官方文件',mode:'programming',references:[{title:'程式語言官方文件',url,checkedAt:'2026-11-10T03:30:00Z'}]});
 return {reset(){language=null;},reply(raw){const t=String(raw).trim(),plain=t.replace(/^```(?:python|javascript|js)?\s*\n?|\n?```$/gi,'');let m;
 if(/^(?:啟用|停用)本機\s*ai$/i.test(t))return {content:'本機模型功能已移除，目前不會下載或執行本機 AI。',mode:'programming'};
 if(/console\.log|javascript|\bJS\b/i.test(t))language='js';else if(/\bpython\b|^print\s*\(/i.test(t))language='py';
 if(m=plain.match(/^(print|console\.log)\(\s*(["'])([^\"'\\\n]*?)\2\s*\)\s*;?$/)){language=m[1]==='print'?'py':'js';return answer('這是 '+(language==='py'?'Python 的 print()':'JavaScript 的 console.log()')+'，用來輸出文字。\n\n依這段程式推得的輸出是：\n'+m[3]+'\n\n引號用來表示字串，不會跟著顯示。這是語法分析，網站沒有執行你的程式。');}
 if(m=plain.match(/^print\s+(.+)$/i)){language='py';return answer('如果你要用 Python 3 輸出文字，需要括號與引號：\n\nprint('+JSON.stringify(m[1])+')\n\n這會輸出文字 '+m[1]+'。若要輸出變數，請先定義變數，再用 print(變數名稱)。');}
 if(m=plain.match(/^print\(\s*([\d+*/().\s-]+)\s*\)$/)){language='py';if(/\/\/|\*\*/.test(m[1]))return answer('這個算式包含 Python 的特殊運算子，請提供預期輸出或要解釋的部分。');try{return answer('依算式推得輸出：\n'+calculate(m[1])+'\n\nprint() 會把運算結果輸出。');}catch{return answer('這個算式無法解析，請確認括號與運算子。');}}
 const coding=/syntaxerror|nameerror|typeerror|traceback|python|javascript|typescript|\bhtml\b|\bcss\b|\bc\+\+\b|程式|寫程式|程式碼|演算法|\bdef\s+\w+|\bfunction\s+\w+|console\.log|^print\(/i.test(t);
 const follow=language&&/^(?:那|再|教我|如何|怎麼|改成|用)?(?:.*)(?:迴圈|循環|函式|變數|陣列|串列|條件|if|for|while|function|排序|錯誤)/i.test(t);
 if(!coding&&!follow)return null;
 if(/語法錯誤|syntaxerror|nameerror|typeerror|traceback|報錯/i.test(t))return answer('可以把完整錯誤訊息與相關程式碼貼上，並告訴我語言與預期結果。\n\nSyntaxError 通常要檢查括號、冒號與縮排；NameError 檢查名稱是否先定義；TypeError 檢查傳入的資料型態。這些是排查方向，仍需看到程式才能判斷原因。');
 if(/迴圈|循環|\bfor\b|\bwhile\b/i.test(t))return answer(language==='js'?'JavaScript 用 for 重複執行：\n\nfor (let i = 0; i < 5; i++) {\n  console.log(i);\n}\n\n這段會依序輸出 0 到 4。i++ 每輪加 1，i < 5 決定何時停止。':'Python 可以用 for 配合 range：\n\nfor i in range(5):\n    print(i)\n\n這段會依序輸出 0 到 4。range(5) 不包含 5；冒號後的內容需要一致縮排。');
 if(/函式|\bfunction\b|\bdef\b/i.test(t))return answer(language==='js'?'function add(a, b) {\n  return a + b;\n}\nconsole.log(add(2, 3));\n\nadd 接收兩個參數並回傳相加結果，範例輸出 5。':'def add(a, b):\n    return a + b\n\nprint(add(2, 3))\n\nadd 接收兩個參數，return 將結果交回呼叫端；範例輸出 5。');
 if(/變數/.test(t))return answer(language==='js'?'let score = 90;\nscore = score + 5;\nconsole.log(score);\n\n輸出 95。可重新指定的變數用 let；不重新指定的值可用 const。':'score = 90\nscore = score + 5\nprint(score)\n\n輸出 95。等號是指定值，判斷相等則使用 ==。');
 if(/hello\s*world|哈囉世界/i.test(t))return answer(language==='js'?'console.log("Hello, world!");\n\n這會在主控台輸出 Hello, world!。':'print("Hello, world!")\n\n儲存為 hello.py，在有 Python 的環境執行 python hello.py。');
 if(/排序/.test(t))return answer(language==='js'?'const values = [3, 1, 2];\nvalues.sort((a, b) => a - b);\nconsole.log(values);\n\n比較函式讓數字由小到大排序；sort 會修改原陣列。':'values = [3, 1, 2]\nprint(sorted(values))\n\n輸出 [1, 2, 3]。sorted 產生新串列，保留原本的 values。');
 if(/```|\bdef\s|\bfunction\s|^print\(/i.test(t))return answer('這看起來是一段程式碼。你想要逐行解釋、找錯誤，還是修改功能？請附上預期輸出；我不會把這段原始碼直接送去網路搜尋。');
 if(!language)return {content:'你想使用哪一種語言？例如 Python、JavaScript、HTML/CSS 或 C++。也可以貼上程式與預期結果。',mode:'programming'};
 return answer('可以先從輸出、變數、條件判斷、迴圈與函式開始。你想做什麼功能，或卡在哪一行？\n\n目前能直接說明基礎範例與部分錯誤；較複雜的專案需要你提供需求與相關程式碼。');
 }};
}
