/* ================= 🌬 借勢帖・開局前「這派的應法」小卡（W170 第二支，12/2；前綴 twc）=================
   開發者 12/2 14:4x 選單選「開局前給一張『這派的應法』小卡」：開局前顯示掌門今天走的開局與我方照譜的前 2 步，不碰提示棋次數、不改掌門強度、不給修為。
   誰看得到：手上有那一派有效借勢帖（07sfz-teawind.js 的 twCtx＝帖子有效、這一盤是那一派掌門盤或踢館那一派），我方第一手之前跳一次；同一盤只跳一次（store "twcSeen"＝最後跳過的那一盤）。
   內容從現有資料推，不自己編棋步：
   ① 一般掌門盤：掌門今天走主修還是副修＝07z9b-jianghu.js 的 jhIntelSch（跟引擎 local.js zmLeanOrd 同一套算法，「掌門暗樁」情報用的也是它）；
      開局名＝那一派的 op。照譜的線＝那一派課本（data/opening-school/<派>.json）每一課例題的主線（pre＋一路照提示 h 與回應 r），
      先找「我方是學生」的課、再找其他課，照課次序取第一條：前 4 手都合法、掌門那一方的著法照 data/npc-book.json 那一派真的會走
      （掌門第一手那一格一定要在表裡；第二手表裡有那一格就要對得上）。這一派課本找不到，再找掌門主修那一派的課本；都找不到就不跳。
      我方前 2 步＝這條線上我方的第 1、2 手。掌門執紅時，表裡左右兩邊都有（炮二平五／炮八平五）：跳卡時掌門已經走了第一手，就先找第一手一樣的線；
      還沒走、或課本沒有那一邊的線，小卡加一句「從另一邊起手就照左右對稱走」。
   ② 踢館：雙方前三步照定式擺好（07z9b JH_KICK，掌門開局表不用），開局名＝掌門那一派（b）的 op，我方前 2 步＝定式裡我方的前 2 手。
   接開局：走進對局頁（hashchange 到 #/journey/play）、包 07z9-school.js 的 zmStart／zmAgainArgs 一層（只包一次，.twc 記號），之後去問 /play/state，
          是帖子那一盤、還沒分勝負、我方還沒走過，才跳；別的卡片（#sheet、.modal）開著就晚一點再試。
   不改：07sfz-teawind.js（函式都用 typeof 讀）、07z9-school.js、07z9b-jianghu.js、07c-canju.js、07-legend.js、01-board.js、05b-save.js、data/。
   include 在 m.html 07sfz-teawind.js 後面。 */
const twcEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const twcL=(zh,en)=>twcEn()?en:zh;
const twcEsc=s=>typeof esc==="function"?esc(s):String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const twcCore=()=>{try{return typeof XQCore!=="undefined"?XQCore:window.XQCore}catch(e){return null}};
const twcOpp=s=>s==="r"?"b":"r";
const twcSch=sid=>{try{return typeof jhSch==="function"?jhSch(sid):(typeof OSC!=="undefined"?OSC.sch(sid):null)}catch(e){return null}};

/* 課本主線：每個例題 pre＋一路照提示著法（h）與回應（r）走到底；stu＝學生那一方（pre 走完輪誰） */
function twcLines(D){const out=[];
  for(const L of (D&&D.lessons)||[])for(const ex of L.ex||[]){const mv=[...(ex.pre||[])],stu=mv.length%2?"b":"r";let n=ex.root;
    while(n){if(n.k==="mv"&&n.ok&&n.ok[n.h]){const o=n.ok[n.h];mv.push(n.h);if(o.r)mv.push(o.r);n=o.n}else n=n.n}
    out.push({n:L.n,ex:ex.id,stu,mv})}
  return out}
/* 照線走 k 手：每一手都要合法；回傳 {nt 中文記法, fens 每一手之前的局面鍵}，走不通回 null */
function twcWalk(C,mv,k){let b=C.parseFen(C.START.split(" ")[0]),side="r";const nt=[],fens=[];
  for(let i=0;i<k;i++){const u=mv[i];if(!/^[a-i][0-9][a-i][0-9]$/.test(String(u||"")))return null;const f=C.parseSq(u.slice(0,2)),t=C.parseSq(u.slice(2,4));
    if(!C.legal(b,side).some(([a,z])=>a===f&&z===t))return null;fens.push(C.fen(b,side));nt.push(C.notate(b,f,t));b=C.make(b,f,t);side=twcOpp(side)}
  return{nt,fens}}
/* 挑一條照譜的線：Ds＝[[派,課本],…]（照順序找）、B＝npc-book、Y＝掌門今天的那一派、ms＝掌門那一方；
   m1＝掌門已經走的第一手（掌門執紅、跳卡前已經走了）：先找第一手就是它的線（左右哪一邊都對得上），找不到再照原本的順序 */
function twcPick(C,B,Ds,Y,ms,m1){if(!C||!B||!B.pos)return null;const ps=twcOpp(ms);
  for(const want of m1?[m1,""]:[""])for(const[F,D]of Ds){const Ls=twcLines(D),ord=Ls.filter(l=>l.stu===ps).concat(Ls.filter(l=>l.stu!==ps));
    for(const l of ord){if(l.mv.length<4||(want&&l.mv[0]!==want))continue;const w=twcWalk(C,l.mv,4);if(!w)continue;let ok=true,first=true;
      for(let i=0;i<4;i++){if((i%2?"b":"r")!==ms)continue;const e=B.pos[w.fens[i]],L=e&&Array.isArray(e[Y])?e[Y]:null;
        if(first){if(!L||!L.includes(l.mv[i])){ok=false;break}first=false}else if(L&&!L.includes(l.mv[i])){ok=false;break}}
      if(!ok)continue;
      const mi=ps==="r"?[0,2]:[1,3];
      return{src:F,n:l.n,ex:l.ex,line:l.mv.slice(0,4),nt:w.nt,me:mi.map(i=>l.mv[i]),meNt:mi.map(i=>w.nt[i]),m1:want?1:0}}}
  return null}
/* 踢館：定式（JH_KICK 的 mv）裡我方（ps）的前 2 手 */
function twcKickPlan(C,k,ps){if(!C||!k)return null;const mv=String(k.mv||"").split(" ");const w=twcWalk(C,mv,mv.length);if(!w||mv.length<4)return null;
  const mi=ps==="r"?[0,2]:[1,3];return{line:mv,nt:w.nt,me:mi.map(i=>mv[i]),meNt:mi.map(i=>w.nt[i])}}
/* 掌門今天走哪一派：jhIntelSch（07z9b）；讀不到就當主修（招牌開局） */
function twcToday(sid,d){try{if(typeof jhIntelSch==="function"){const y=jhIntelSch(sid,d||new Date());if(y)return y}}catch(e){}return sid}

/* 課本、開局表：課本用 07z9 的 oscData（有快取），表直接抓 */
let TWC_BOOK=null;
function twcBook(){return TWC_BOOK||(TWC_BOOK=fetch("data/npc-book.json").then(r=>{if(!r.ok)throw new Error("npc-book "+r.status);return r.json()}).catch(()=>{TWC_BOOK=null;return null}))}
async function twcCourse(sid){try{if(typeof oscData==="function")return await oscData(sid);const r=await fetch(`data/opening-school/${sid}.json`);return r.ok?await r.json():null}catch(e){return null}}

/* 這一盤的小卡內容：X＝twCtx()、s＝/play/state；回傳 null＝不跳 */
async function twcInfo(X,s){if(!X||!X.T||!s)return null;const C=twcCore();if(!C||typeof OSC==="undefined")return null;
  const sid=X.T.s,m=OSC.MST.find(x=>x.sid===sid);if(!m)return null;const ps=s.human==="b"?"b":"r",ms=twcOpp(ps);
  let Z=null;try{Z=store.get("zmCur",null)}catch(e){}
  const k=Z&&Z.kick&&Z.id===m.id&&typeof jhKickOf==="function"?jhKickOf(Z.kick):null;
  if(k&&k.b===sid){const p=twcKickPlan(C,k,ps);return p?{kind:"kick",sid,Y:k.b,ps,ms,...p}:null}
  if(s.start&&String(s.start).split(" ")[0]!==C.START.split(" ")[0])return null;   /* PA037：照譜小卡一律從標準開局走譜；懸賞讓子盤（少炮、少馬…）、掌門少子的盤是別的局面，「① 砲2平5」可能根本走不出來，不跳（踢館上面另有自己的計畫） */
  const Y=twcToday(sid),B=await twcBook();if(!B)return null;
  const Ds=[];for(const F of Y===sid?[Y]:[Y,sid]){const D=await twcCourse(F);if(D)Ds.push([F,D])}
  const f0=(s.moves||[])[0];let m1="";try{if(ms==="r"&&f0&&f0.by==="r"&&Number.isInteger(f0.f)&&Number.isInteger(f0.t))m1=C.iccs(f0.f,f0.t)}catch(e){m1=""}
  const p=twcPick(C,B,Ds,Y,ms,m1);return p?{kind:"zm",sid,Y,ps,ms,...p}:null}

/* 記法：英文介面轉 WXF（07i18n i18nWxf） */
const twcMv=cn=>{if(!twcEn())return cn;try{const w=typeof i18nWxf==="function"?i18nWxf(cn):null;return w||cn}catch(e){return cn}};
function twcHTML(I){const S=twcSch(I.sid)||{nm:I.sid},Y=twcSch(I.Y)||{op:I.Y},F=I.src?twcSch(I.src):null;
  const op=I.kind==="kick"?twcL(`${Y.op}（踢館定式，雙方前三步已經擺好）`,`${Y.op} (gate-challenge setup: the first three moves each are already on the board)`):Y.op;
  const two=twcL(`① ${I.meNt[0]}　② ${I.meNt[1]}`,`① ${twcMv(I.meNt[0])}  ② ${twcMv(I.meNt[1])}`);
  const line=I.nt.map(twcMv).join(" ");
  const from=I.kind==="kick"?twcL(`定式：${line}`,`Setup: ${line}`):twcL(`譜：${line}（${F?F.nm:I.src}課本第 ${I.n} 課）`,`Line: ${line} (${F?F.nm:I.src} lessons, no. ${I.n})`);
  const side=I.kind==="kick"||I.m1?"":I.ms==="r"?twcL("掌門從另一邊起手，就照左右對稱走。","If the master opens on the other side, mirror these moves left to right."):twcL("你先走；掌門照這一派的路子應。","You move first; the master answers the way this school plays.");
  return`<div class="twc-card">
<p class="twc-op"><b>${twcEsc(twcL("掌門今天的開局：","Master's opening today: "))}</b>${twcEsc(op)}</p>
<p class="twc-mv"><b>${twcEsc(twcL("照譜應法前 2 步：","Book reply, first 2 moves: "))}</b>${twcEsc(two)}</p>
<p class="twc-line">${twcEsc(from)}</p>${side?`
<p class="twc-side">${twcEsc(side)}</p>`:""}
<p class="twc-free">${twcEsc(twcL("這張卡不用提示棋。","This card doesn't use a hint stone."))}</p>
<button type="button" class="btn twc-ok" id="twcOk" aria-label="${twcEsc(twcL("知道了，開始下棋","Got it, start playing"))}">${twcEsc(twcL("知道了","Got it"))}</button></div>`}
const twcTitle=I=>{const S=twcSch(I.sid)||{nm:I.sid};return twcL(`🌬 借勢帖・${S.nm}的應法`,`🌬 Borrowed Wind · Answering the ${S.nm}`)};
function twcShow(I){if(typeof sheet!=="function")return false;twcCss();
  sheet(twcTitle(I),b=>{b.innerHTML=twcHTML(I);const ok=b.querySelector("#twcOk");if(ok)ok.onclick=()=>{try{vibrate(5)}catch(e){}if(typeof closeSheet==="function")closeSheet()}});return true}

/* 同一盤只跳一次 */
const twcSeen=g=>{try{return store.get("twcSeen",null)===g}catch(e){return false}};
const twcMark=g=>{try{store.set("twcSeen",g)}catch(e){}};
let TWC_BUSY=false;
/* 檢查要不要跳：回傳 "shown"／"wait"（晚一點再試）／其他＝不跳。
   掌門執紅還沒走第一手：先等它走（卡片才對得上它走的那一邊）；last＝最後一次，不等了照樣跳 */
async function twcCheck(last){let h="";try{h=String(location.hash||"")}catch(e){}if(!/^#\/journey\/play/.test(h))return"page";
  let X=null;try{X=typeof twCtx==="function"?twCtx():null}catch(e){X=null}if(!X||!X.game)return"no";if(twcSeen(X.game))return"seen";
  if(typeof document!=="undefined"&&document&&document.querySelector&&document.querySelector("#sheet,.modal"))return"wait";
  if(TWC_BUSY)return"wait";TWC_BUSY=true;
  try{let s=null;try{s=typeof api==="function"?await api("/play/state"):null}catch(e){s=null}
    if(!s||s.id!==X.game)return"wait";if(s.result)return"over";
    if((s.moves||[]).some(m=>m&&m.by===s.human))return"moved";
    if(!last&&!(s.moves||[]).length&&s.turn&&s.turn!==s.human)return"wait";
    const I=await twcInfo(X,s);if(!I)return"nodata";
    let X2=null;try{X2=typeof twCtx==="function"?twCtx():null}catch(e){}if(!X2||X2.game!==X.game||twcSeen(X.game))return"no";   /* 等資料的時候換了盤、離開了 */
    if(typeof document!=="undefined"&&document&&document.querySelector&&document.querySelector("#sheet,.modal"))return"wait";
    if(!twcShow(I))return"no";twcMark(X.game);return"shown"}
  finally{TWC_BUSY=false}}
/* 排一次：先等 1.2 秒（掌門開場白 0.5 秒），還沒好就每 1.5 秒再試，最多 6 次 */
function twcSoon(n){n=n==null?6:n;try{setTimeout(async()=>{let r="";try{r=await twcCheck(n<=1)}catch(e){r=""}if(r==="wait"&&n>1)twcSoon(n-1)},n===6?1200:1500)}catch(e){}}
try{if(typeof addEventListener==="function")addEventListener("hashchange",()=>{try{if(/^#\/journey\/play/.test(String(location.hash||"")))twcSoon()}catch(e){}})}catch(e){}
/* 再下一盤、在對局頁直接開新的一盤：hash 不變，改從 07z9 的 zmStart／zmAgainArgs 接（包一層，只包一次） */
try{if(typeof zmStart==="function"&&!zmStart.twc){const s0=zmStart;zmStart=function(){const r=s0.apply(this,arguments);try{twcSoon()}catch(e){}return r};zmStart.twc=1}
  if(typeof zmAgainArgs==="function"&&!zmAgainArgs.twc){const a0=zmAgainArgs;zmAgainArgs=function(){const r=a0.apply(this,arguments);try{if(r)twcSoon()}catch(e){}return r};zmAgainArgs.twc=1}}catch(e){}

function twcCss(){if(typeof document==="undefined"||!document||document.getElementById("twcCss"))return;const s=document.createElement("style");s.id="twcCss";s.textContent=`
.twc-card{padding:10px 12px;border-radius:12px;border:1.5px solid #c9a96b;background:#fbf3e3;color:#2b2118}
.twc-card p{margin:6px 0 0;line-height:1.7;font-size:14px}
.twc-card b{font-weight:900;color:#7a1712}
.twc-card .twc-mv{font-size:15.5px}
.twc-card .twc-line,.twc-card .twc-side{font-size:13px;color:#5c4a32}
.twc-card .twc-free{font-weight:700;color:#2E6B57}
.twc-card .twc-ok{margin-top:10px;width:100%}`;document.head.append(s)}
