/* ================= 🌳 開局樹（W321，12/03）=================
   開發者 12/03 選單定案：每一層列 3 種走法；評分用文字＋顏色長條、不顯示數字（按「詳細」才展開）；
   入口放「♟ 局面還原」頁（10d-coach.js PosRestore）和檢討頁的「Pikafish 分析」底單（10-db.js anSheet）；第一版不跟開局門派連。
   網址 #/tree?fen=<encodeURIComponent(FEN)>（02-shell.js route）。
   做法：選一個局面，請電腦（/an/engine，ms 1500、multipv 3）列出最好的 3 種走法；點一種＝棋盤走那一步、再列出對方的 3 種應法，一路點下去長成一棵樹。
     - 只算被點到的那一個節點，不預先展開孩子；一次只發一個引擎工作，其他排隊；算過的節點直接顯示（樹在記憶體，引擎結果另有 IndexedDB 快取）。
     - 最多長 6 層（3 回合）：第 6 層照樣列出評分，但不能再往下點，改請玩家「從這裡和電腦下」或「開檢討頁」。
     - 沒有合法著法（將死、困斃）不呼叫引擎。離開頁面（token 換掉）後才回來的引擎結果丟掉。
     - 樹頁只能從局面還原、檢討頁進；晉級賽、線上對戰中的擺盤推演（06-cpu.js setupSheet）沒有入口。
   前綴 otr／OTR_；測試 xiangqi-lab/tools/test-w321-opening-tree-1203.js（vm 載入 #OTR-PURE 區段，引擎用假的 /an/engine）。 */
/* #OTR-PURE-BEGIN：到 #OTR-PURE-END 是不碰畫面的資料與函式，測試直接用 vm 載入 */
const OTR_N=3,OTR_MS=1500,OTR_MS2=3000,OTR_MAXD=6,OTR_CAP=600;
const otrSideNm=s=>s==="b"?"黑方":"紅方";
const otrIccs=u=>/^[a-i]\d[a-i]\d$/.test(String(u||""));
/* 節點：board／side＝這個局面、d＝第幾層（根＝0）、mv＝走到這裡的那一步 {f,t}、cn＝那一步的中文記譜、kids＝已經點開過的孩子（鍵＝ICCS）、an＝引擎結果 */
function otrNode(C,board,side,par,mv,cn){return{board:board.slice(),side,fen:C.fen(board,side),par:par||null,d:par?par.d+1:0,mv:mv||null,cn:cn||"",kids:{},an:null,busy:false,err:"",dead:!C.legal(board,side).length}}
/* 紅方視角的分數；有殺一律當 ±20000 以上（evt 才會寫「有殺」） */
function otrV(l){const v=+(l&&l.vr)||0,m=l&&l.mate!=null?+l.mate:0;if(m)return(m>0?1:-1)*Math.max(20000,Math.abs(v));return v}
/* 長條：紅方占幾成（0～100）。均勢＝50；±600 分（6 個兵）以上封頂；紅方有殺＝100（整條紅）、黑方有殺＝0（整條黑） */
function otrBar(vr,mate){const m=mate!=null?+mate:0;if(m)return m>0?100:0;const v=+vr||0;if(Math.abs(v)>=20000)return v>0?100:0;const c=Math.max(-OTR_CAP,Math.min(OTR_CAP,v));return Math.round(50+50*c/OTR_CAP)}
/* 評語：用 evt 的字，拿掉「約領先幾個兵」那半句（不顯示數字） */
function otrTxt(v){const t=typeof evt==="function"?String(evt(v)||""):"";return t.replace(/，(約)?領先.*$/,"")}
/* 目前節點可以選的走法（最多 3 條，只收合法的） */
function otrLines(C,n){if(!n||!n.an||!Array.isArray(n.an.lines))return[];const lg=C.legal(n.board,n.side),out=[];
  for(const l of n.an.lines){if(out.length>=OTR_N)break;if(!l||!otrIccs(l.mv))continue;const f=C.parseSq(l.mv.slice(0,2)),t=C.parseSq(l.mv.slice(2,4));
    if(!lg.some(([x,y])=>x===f&&y===t)||out.some(o=>o.f===f&&o.t===t))continue;const v=otrV(l);
    out.push({mv:l.mv,f,t,cn:l.cn&&!otrIccs(l.cn)?String(l.cn):C.notate(n.board,f,t),v,txt:otrTxt(v),bar:otrBar(l.vr,l.mate),depth:+l.depth||0})}
  return out}
const otrSugg=(C,n)=>otrLines(C,n).map(L=>({f:L.f,t:L.t}));
/* 點開一條：已經點過就回原本那個孩子（不重算） */
function otrChild(C,n,L){if(n.kids[L.mv])return n.kids[L.mv];const k=otrNode(C,C.make(n.board,L.f,L.t),C.opp(n.side),n,{f:L.f,t:L.t},L.cn);n.kids[L.mv]=k;return k}
const otrPath=n=>{const a=[];for(let x=n;x;x=x.par)a.unshift(x);return a};
/* 樹與引擎佇列。api＝App 的 api()（測試給假的）；T.on(n)＝有東西變了要重畫 */
function otrTree(C,api,root,on){const T={root,cur:root,tok:1,q:[],run:false,det:false,on:on||null};
  const ping=n=>{if(typeof T.on==="function")T.on(n)};
  T.need=(n,fresh)=>{if(!n||n.dead)return;if(!fresh&&(n.an||n.busy))return;if(fresh){n.an=null;T.q=T.q.filter(j=>j.n!==n)}n.busy=true;n.err="";T.q.push({n,fresh:!!fresh});T.pump()};
  T.pump=async()=>{if(T.run)return;const job=T.q.shift();if(!job)return;T.run=true;const tk=T.tok,n=job.n;
    try{const d=await api("/an/engine",{board:n.board,side:n.side,ms:job.fresh?OTR_MS2:OTR_MS,multipv:OTR_N,fresh:job.fresh});if(tk!==T.tok)return;n.an=d||{lines:[]};if(d&&d.dead)n.dead=true}
    catch(e){if(tk!==T.tok)return;n.err=String(e&&e.message||e||"分析失敗")}
    finally{n.busy=false;if(tk===T.tok){T.run=false;ping(n);T.pump()}}};
  T.go=n=>{if(!n)return;T.cur=n;T.need(n);ping(n)};
  T.pick=i=>{const n=T.cur;if(n.d>=OTR_MAXD)return null;const L=otrLines(C,n)[i];if(!L)return null;const k=otrChild(C,n,L);T.go(k);return k};
  T.stop=()=>{T.tok++;for(const j of T.q)j.n.busy=false;T.q=[];T.run=false;for(const x of otrAll(T.root))x.busy=false};
  T.resume=on=>{T.on=on||null;T.go(T.cur)};
  return T}
function otrAll(n){const a=[n];for(const k of Object.values(n.kids))a.push(...otrAll(k));return a}
/* 右邊（窄版在下面）那一欄的 HTML；esc 由呼叫端給（App 用 00-util.js 的 esc） */
function otrHtml(T,esc){const n=T.cur,E=s=>esc(String(s==null?"":s)),P=otrPath(n),leaf=n.d>=OTR_MAXD,L=otrLines(window.XQCore,n);
  const cr=P.map((x,i)=>`<button class="otr-crb${x===n?" on":""}" data-cr="${i}"${x===n?' aria-current="step"':""}>${i?E(x.cn):"開始"}</button>`).join('<span class="otr-sep" aria-hidden="true">›</span>');
  let body;
  if(n.dead)body=`<p class="otr-end" role="status">${otrSideNm(n.side)}${otrInCk(n)?"被將死了":"無子可動（困斃）"}</p>`;
  else if(n.err)body=`<p class="otr-err" role="alert">${E(n.err)}</p>`;
  else if(!n.an)body='<p class="muted otr-wait" role="status">電腦思考中…（約 1.5 秒）</p>';
  else if(!L.length)body='<p class="muted otr-wait">電腦沒有給出走法，請按「重新分析」。</p>';
  else body=L.map((l,i)=>{const det=T.det?`<span class="otr-dt">${E(typeof evt==="function"?evt(l.v):"")}${l.depth?`・往後算 ${l.depth} 步`:""}</span>`:"";
      const inner=`<span class="otr-no" aria-hidden="true">${i+1}.</span><span class="otr-mv"><span class="otr-cn">${E(l.cn)}</span><span class="otr-ev">${E(l.txt)}</span><span class="otr-bar" role="img" aria-label="${E(l.txt)}"><i style="width:${l.bar}%"></i></span>${det}</span>`;
      return leaf?`<div class="otr-ln leaf">${inner}</div>`:`<button class="otr-ln" data-otr="${i}">${inner}</button>`}).join("")+
    (leaf?'<p class="otr-tip">再往下請按「從這裡和電腦下」或「開檢討頁」</p>':'<p class="muted otr-tip">點一種走法，看對方怎麼應</p>');
  return`<nav class="otr-cr" aria-label="走到哪裡">${cr}</nav><div class="otr-turn">輪到${otrSideNm(n.side)}走</div>
    <p class="muted otr-note">分數是電腦算的參考，差不多的走法都可以下</p><div class="otr-list">${body}</div>
    <div class="otr-acts"><button class="btn" id="otrP">🤖 從這裡和電腦下</button><button class="btn ghost" id="otrV">📖 開檢討頁</button>
    <div class="opt"><button id="otrR"${n.dead||n.busy?" disabled":""}>🔄 重新分析（算久一點）</button><button id="otrD">${T.det?"收起":"詳細"}</button><button id="otrF">⇅ 翻轉</button></div></div>`}
function otrInCk(n){try{return window.XQCore.inCheck(n.board,n.side)}catch(e){return false}}
/* 網址 #/tree?fen=…（跟 posRQuery 同一種寫法：編碼過的、沒編碼的都認得） */
function otrQuery(hash){const m=/^#\/tree\?(.*)$/.exec(String(hash||""));if(!m)return null;let q=m[1],fen=null;
  try{fen=new URLSearchParams(q).get("fen")}catch(e){}if(fen==null){const k=/(?:^|&)fen=([^&]*)/.exec(q);if(k)try{fen=decodeURIComponent(k[1])}catch(e){fen=k[1]}}
  fen=fen==null?"":String(fen).trim();return fen||null}
const otrUrl=fen=>"#/tree?fen="+encodeURIComponent(String(fen||""));
/* 返回鍵：從哪一頁進來（store "otrFrom"），6 小時內有效，否則回局面還原 */
function otrBack(F,now){return F&&typeof F.h==="string"&&/^#\//.test(F.h)&&!/^#\/tree(\?|$)/.test(F.h)&&(now||Date.now())-(+F.at||0)<6*36e5?F.h:"#/pos"}
/* #OTR-PURE-END */
let OTR_LAST=null;   /* 上一棵樹（同一個根局面回來時接著看，不重算） */
/* 入口（局面還原頁、檢討頁分析底單）呼叫：帶這個局面進樹頁 */
function otrGo(board,side){const C=window.XQCore;try{store.set("otrFrom",{h:location.hash,at:Date.now()})}catch(e){}location.hash=otrUrl(C.fen(board,side))}
function otrCss(){if(document.getElementById("otr-css"))return;const st=document.createElement("style");st.id="otr-css";st.textContent=`
.otr-wrap{padding:10px 12px 28px;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;max-width:980px;margin:0 auto;box-sizing:border-box;width:100%}
.otr-bd{width:100%;max-width:440px;margin:0 auto}.otr-bd svg{width:100%;height:auto;display:block}
.otr-side{min-width:0;display:flex;flex-direction:column;gap:8px}
@media (min-width:760px) and (orientation:landscape){.otr-wrap{grid-template-columns:minmax(0,440px) minmax(0,1fr);align-items:start}}
.otr-cr{display:flex;align-items:center;gap:4px;overflow-x:auto;white-space:nowrap;-webkit-overflow-scrolling:touch;padding-bottom:2px;max-width:100%}
.otr-crb{flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:inherit;font:600 14px var(--sans)}
.otr-crb.on{border-color:var(--accent);color:var(--accent)}.otr-sep{opacity:.5}
.otr-turn{font-weight:700}.otr-note{font-size:12px;line-height:1.6;margin:0}
.otr-list{display:flex;flex-direction:column;gap:6px}
.otr-ln{display:flex;gap:8px;align-items:flex-start;width:100%;min-height:44px;box-sizing:border-box;padding:8px 10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:inherit;text-align:left;font:inherit}
button.otr-ln{cursor:pointer}button.otr-ln:active{border-color:var(--accent)}
.otr-no{font-weight:700;color:#2F7FE0;flex:0 0 auto}.otr-mv{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px}
.otr-cn{font:700 16px var(--serif,serif);overflow-wrap:anywhere}.otr-ev{font-size:14px;overflow-wrap:anywhere}
.otr-bar{display:block;width:100%;height:10px;border-radius:5px;background:#3a3330;overflow:hidden}.otr-bar i{display:block;height:100%;background:var(--red,#b22)}
.otr-dt{font-size:12px;opacity:.75;overflow-wrap:anywhere}
.otr-tip{font-size:13px;line-height:1.6;margin:4px 0 0}.otr-end{font-weight:700;margin:6px 0}.otr-err{color:var(--red,#b22);line-height:1.6;margin:6px 0}
.otr-acts{display:flex;flex-direction:column;gap:8px}.otr-acts .btn{width:100%;min-height:44px}.otr-acts .opt{margin:0;flex-wrap:wrap}.otr-acts .opt button{min-height:44px}
`;document.head.append(st)}
function OtrPage(v){otrCss();if(typeof setTabs==="function")setTabs(false);const C=window.XQCore,H0=location.hash;setTop("🌳 開局樹",otrBack(store.get("otrFrom",null)));v.className="view";
  const q=otrQuery(H0),k=q&&typeof fenChk==="function"?fenChk(q):null;
  if(!k||!k.ok){v.innerHTML='<div class="pad"><div class="card muted" style="line-height:1.8">這個局面讀不懂，或不合規則。先到「♟ 局面還原」擺一個局面。</div><button class="btn" id="otrBk" style="width:100%;margin-top:10px">♟ 去局面還原</button></div>';
    v.querySelector("#otrBk").onclick=()=>{location.hash="#/pos"};return{}}
  v.innerHTML='<div class="otr-wrap"><div class="otr-bd" id="otrB"></div><div class="otr-side" id="otrL" aria-live="polite"></div></div>';
  const bd=Board(null),L=v.querySelector("#otrL");v.querySelector("#otrB").append(bd.svg);let flip=k.side==="b";
  const here=()=>v.isConnected&&location.hash===H0;
  function paint(){if(!here())return;const n=T.cur;
    bd.draw(n.board,{flip,last:n.mv||undefined,sugg:otrSugg(C,n),check:C.inCheck(n.board,n.side)?C.kingSq(n.board,n.side):-1});
    L.innerHTML=otrHtml(T,esc);
    L.querySelectorAll("[data-cr]").forEach(x=>x.onclick=()=>T.go(otrPath(T.cur)[+x.dataset.cr]));
    L.querySelectorAll("[data-otr]").forEach(x=>x.onclick=()=>{if(typeof vibrate==="function")vibrate(5);T.pick(+x.dataset.otr)});
    L.querySelector("#otrP").onclick=()=>posRGo(T.cur.board,T.cur.side,"play");
    L.querySelector("#otrV").onclick=()=>posRGo(T.cur.board,T.cur.side,"view");
    L.querySelector("#otrR").onclick=()=>T.need(T.cur,true);
    L.querySelector("#otrD").onclick=()=>{T.det=!T.det;paint()};
    L.querySelector("#otrF").onclick=()=>{flip=!flip;paint()};
    {const on=L.querySelector(".otr-crb.on");if(on&&on.scrollIntoView)try{on.scrollIntoView({block:"nearest",inline:"nearest"})}catch(e){}}}
  let T=OTR_LAST&&OTR_LAST.root.fen===k.fen?OTR_LAST:null;
  if(T)T.resume(paint);else{T=otrTree(C,api,otrNode(C,k.board,k.side,null,null,""),paint);OTR_LAST=T;T.go(T.root)}
  return{stop(){T.stop()}}}
