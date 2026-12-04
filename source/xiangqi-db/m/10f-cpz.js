/* W322（12/04）自訂殘局題：玩家在「♟ 局面還原」擺好局面、設「紅先／黑先 N 步殺」（N＝1～5）、自己走一遍正解，產生網址給朋友解；App 判對錯。
   規格：output/spec/W322_自訂殘局題_規格草稿_20261203.md（開發者 12/03 選單全選推薦：電腦判＋出題人的正解當答案、只有 X 先 N 步殺、正解 base64url 包一層、入口只放局面還原頁）。
   網址只帶棋盤、輪到誰、步數、正解著法，不帶任何自由文字（兒童安全）：#/pz?v=1&f=<FEN>&n=<1-5>&s=<正解 base64url>。畫面上的題目文字只由程式裡的固定字串和數字 n 組成。
   cpz-core 這段是純函式（不碰畫面、不呼叫引擎），C＝XQCore 由呼叫的人傳進來；test-w322-cpz-core-1204.js 用 vm 切出這段實跑 */
/* BEGIN cpz-core */
const CPZ_MAX=400,CPZ_NRE=/^[1-5]$/,CPZ_MVRE=/^[a-i][0-9][a-i][0-9]$/,CPZ_FENRE=/^[1-9kabnrcpKABNRCP]+(\/[1-9kabnrcpKABNRCP]+){9} [wb]$/;
function cpzB64(s){return btoa(String(s)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function cpzB64d(s){s=String(s==null?"":s);if(!/^[A-Za-z0-9_-]+$/.test(s))return null;s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";try{return atob(s)}catch(e){return null}}
/* 題目 → 網址查詢字串（# 後面 pz? 之後那段）。fen 要帶輪走方（w／b）；sol＝ICCS 著法陣列（攻方、守方輪流，最後一步是攻方殺棋） */
function cpzEnc(o){return"v=1&f="+encodeURIComponent(String(o.fen).trim())+"&n="+(+o.n)+"&s="+cpzB64(o.sol.join("."))}
/* 照順序在棋盤上走一遍；每一步都要合法，否則 ok:false */
function cpzReplay(C,fen,sol){const sp=String(fen).trim().split(/\s+/),atk=sp[1]==="b"?"b":"r";let b=C.parseFen(sp[0]),s=atk;
  for(const m of sol){const f=C.parseSq(m.slice(0,2)),t=C.parseSq(m.slice(2,4));if(!C.legal(b,s).some(([x,y])=>x===f&&y===t))return{ok:false};b=C.make(b,f,t);s=C.opp(s)}
  return{ok:true,board:b,side:s,atk}}
/* 網址查詢字串 → 題目；任何一項不合格都回 null（不猜）。chk＝額外的局面檢查（網頁版傳 fenChk：帥將各一、子數上限、仕相兵位置、照面…），回 {ok} */
function cpzParse(q,C,chk){if(typeof q!=="string"||!q||q.length>CPZ_MAX)return null;const o=Object.create(null);
  for(const kv of q.split("&")){const i=kv.indexOf("=");if(i<1)return null;const k=kv.slice(0,i);if(!/^[vfns]$/.test(k)||k in o)return null;o[k]=kv.slice(i+1)}
  if(o.v!=="1"||!CPZ_NRE.test(o.n||"")||!o.f||!o.s)return null;
  let fen;try{fen=decodeURIComponent(o.f)}catch(e){return null}if(!CPZ_FENRE.test(fen))return null;
  if(typeof chk==="function"){let c=null;try{c=chk(fen)}catch(e){}if(!c||!c.ok)return null}
  const raw=cpzB64d(o.s);if(raw==null||!raw)return null;const sol=raw.split(".");if(sol.some(m=>!CPZ_MVRE.test(m)))return null;
  const n=+o.n;if(sol.length%2!==1||(sol.length+1)/2>n)return null;
  let R;try{R=cpzReplay(C,fen,sol)}catch(e){return null}if(!R.ok||C.legal(R.board,R.side).length)return null;   /* 正解最後一步要讓守方無棋可走（將死或困斃，象棋都算輸） */
  return{fen,atk:R.atk,n,sol}}
/* 引擎結果（/an/engine：lines 照分數排、mate 已換成紅方視角，正＝紅方殺）→ 攻方幾步殺；殺不到、或是守方殺攻方就回 null */
function cpzMate(r,atk){const l=r&&Array.isArray(r.lines)?r.lines[0]:null;if(!l||l.mate==null)return null;const m=+l.mate;if(!Number.isFinite(m)||!m)return null;return(atk==="r"?m>0:m<0)?Math.abs(m):null}
/* 判一步攻方著法。o：n＝題目步數、k＝這一步之前攻方已經走了幾步、onSol＝到這一步為止都照出題人的正解走（含這一步）、mated＝走完守方無棋可走、atk＝攻方、
   eng＝走完那個局面的引擎結果（undefined＝還沒問；null／dead／err＝電腦不能用）。回 {ok,by} 或 {need:true}（要先問電腦） */
function cpzJudge(o){if(o.mated)return{ok:true,by:"mate"};const left=o.n-o.k-1;if(left<=0)return{ok:false,by:"slow"};if(o.onSol)return{ok:true,by:"sol"};
  if(o.eng===undefined)return{need:true};if(!o.eng||o.eng.dead||o.eng.err)return{ok:false,by:"noeng"};
  const d=cpzMate(o.eng,o.atk);return d!=null&&d<=left?{ok:true,by:"eng",d}:{ok:false,by:"eng",d}}
/* 守方怎麼應：還在出題人的正解上就照正解（出題時那一步就是電腦挑的最頑強應法）；不在正解上用電腦第 1 條；都不能用就走第一個合法著法 */
function cpzReply(o,C,board,def){const L=C.legal(board,def);if(!L.length)return null;const ok=m=>{if(!m||!CPZ_MVRE.test(m))return false;const f=C.parseSq(m.slice(0,2)),t=C.parseSq(m.slice(2,4));return L.some(([x,y])=>x===f&&y===t)};
  const s=o.onSol&&o.sol?o.sol[2*o.k+1]:null;if(ok(s))return s;const e=o.eng&&Array.isArray(o.eng.lines)&&o.eng.lines[0]?o.eng.lines[0].mv:null;if(ok(e))return e;
  const[f,t]=L[0];return C.iccs(f,t)}
/* 出題前驗證局面：eng＝起始局面的引擎結果（multipv 2）。回 {ok:false,why:"none"|"long"} 或 {ok:true,d,short:d<n,multi:第二條也在 n 步內殺} */
function cpzCheck(eng,atk,n){const d=cpzMate(eng,atk);if(d==null)return{ok:false,why:"none"};if(d>n)return{ok:false,why:"long",d};
  const l2=eng.lines[1],d2=l2?cpzMate({lines:[l2]},atk):null;return{ok:true,d,short:d<n,multi:d2!=null&&d2<=n}}
/* 題目列文字：只用固定字串和數字，網址裡任何欄位都不會原樣出現在畫面上 */
function cpzTitle(atk,n){return"🧩 朋友出的題・"+(atk==="b"?"黑先":"紅先")+" "+(+n)+" 步殺"}
/* END cpz-core */
