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
  const n=+o.n;if(sol.length%2!==1||(sol.length+1)/2!==n)return null;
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

/* ---------- W322 畫面：出題（局面還原頁「🧩 出成題目」→ #/pz/make）與解題（#/pz?…） ----------
   引擎一律走 /an/engine（lines[i].mv＝ICCS、mate＝紅方視角）；電腦不能用時：出題就停，解題退回只比對出題人的正解（cpzJudge 的 noeng）。
   畫面文字只用固定字串、數字和 PLAYER；網址裡的欄位不會原樣出現在畫面上 */
const CPZ_MS={chk:3000,step:1500},CPZ_SAFE="只會分享棋盤和步數，不會分享你的名字";
function cpzEng(board,side,ms,mpv){try{return api("/an/engine",{board,side,ms,multipv:mpv||1}).then(r=>r&&!r.dead&&Array.isArray(r.lines)?r:null,()=>null)}catch(e){return Promise.resolve(null)}}
function cpzUrl(q){return String(typeof xqShareBase==="function"?xqShareBase():location.href).split("#")[0]+"#/pz?"+q}
function cpzShare(u,txt){if(navigator.share)navigator.share({title:"象棋殘局題",text:txt,url:u}).catch(()=>{});else pgnOut(u,"題目網址","txt","copy")}
function cpzCss(){if(document.getElementById("cpz-css"))return;const st=document.createElement("style");st.id="cpz-css";st.textContent=`
.cpz-n{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.cpz-n button{min-width:56px}
.cpz-done{margin:8px 12px;padding:12px;border-radius:12px;background:var(--card);border:1px solid var(--line);text-align:center}
.cpz-done .opt{justify-content:center;flex-wrap:wrap}.cpz-safe{font-size:12px;margin-top:6px}`;document.head.append(st)}
/* 出題第一步（局面還原頁呼叫）：選 N → 電腦檢查局面 → 存草稿、進 #/pz/make 讓出題人走一遍正解 */
function cpzMake(board,side){const C=window.XQCore;if(!C)return;const fen=C.fen(board,side);let n=3,busy=false;
  sheet("🧩 出成題目",B=>{const draw=msg=>{B.innerHTML=`<p style="margin:0 0 4px">${side==="b"?"黑先":"紅先"}幾步殺？</p><div class="opt cpz-n">${[1,2,3,4,5].map(k=>`<button data-n="${k}" class="${k===n?"on":""}">${k} 步</button>`).join("")}</div>
      <button class="btn" id="cpzGo" style="width:100%"${busy?" disabled":""}>請電腦檢查這個局面</button><p class="muted" id="cpzM" aria-live="polite" style="font-size:13px;line-height:1.6">${msg||"電腦會先確認這個局面真的在這幾步內殺得到；接著由你走一遍正解，對方的應法由電腦走。"}</p><div id="cpzX"></div>`;
    B.querySelectorAll("[data-n]").forEach(x=>x.onclick=()=>{if(busy)return;n=+x.dataset.n;draw()});
    B.querySelector("#cpzGo").onclick=async()=>{busy=true;draw("🔭 電腦在檢查…（約 3 秒）");const r=await cpzEng(board,side,CPZ_MS.chk,2);busy=false;if(!B.isConnected)return;
      if(!r)return draw("電腦現在不能用（要等引擎載好，或子力太多），晚點再出題。");const c=cpzCheck(r,side,n);
      if(!c.ok)return draw(c.why==="long"?`電腦算出要 ${+c.d} 步才殺得到，比 ${n} 步多。改成 ${+c.d} 步，或換一個局面。`:`電腦在這個局面找不到 ${n} 步內的殺法。`);
      const go=k=>{store.set("cpzDraft",{fen,n:k});closeSheet();location.hash="#/pz/make"};
      draw(`✔ 電腦確認 ${+c.d} 步殺得到。${c.multi?"這題不只一種殺法，朋友走別的殺法也算對。":""}${c.short?`<br>其實 ${+c.d} 步就殺得到，要改成 ${+c.d} 步殺嗎？`:""}`);
      const X=B.querySelector("#cpzX");X.innerHTML=(c.short?`<button class="btn" id="cpzD" style="width:100%;margin-top:6px">改成 ${+c.d} 步殺，開始走正解</button>`:"")+`<button class="btn${c.short?" ghost":""}" id="cpzK" style="width:100%;margin-top:6px">${n} 步殺，開始走正解</button>`;
      const d=X.querySelector("#cpzD");if(d)d.onclick=()=>go(+c.d);X.querySelector("#cpzK").onclick=()=>go(n)}};draw()})}
/* #/pz/make＝出題人走正解；#/pz?…＝解題 */
function CpzPlay(v,sub){cpzCss();if(typeof cjCSS==="function")cjCSS();if(typeof setTabs==="function")setTabs(false);const C=window.XQCore,H0=location.hash,here=()=>v.isConnected&&location.hash===H0;
  const MK=sub==="make";let P=null;
  if(MK){const D=store.get("cpzDraft",null),k=D&&typeof fenChk==="function"?fenChk(D.fen):null;if(k&&k.ok&&CPZ_NRE.test(String(D.n))){const sp=String(D.fen).split(" ");P={fen:D.fen,atk:sp[1]==="b"?"b":"r",n:+D.n,sol:null}}}
  else{const i=H0.indexOf("?");P=i>0?cpzParse(H0.slice(i+1),C,typeof fenChk==="function"?fenChk:null):null}
  setTop(MK?"🧩 出題：走一遍正解":"🧩 朋友出的題",MK?"#/pos":"#/");
  if(!P){v.className="view";v.innerHTML=`<div class="pad"><div class="card muted">${MK?"出題的局面不見了，請回局面還原頁重新出題。":"題目網址不完整或被改過，打不開這一題。"}<br><a href="#/pos">去局面還原頁</a></div></div>`;return{}}
  const RK="cpzRun",Q=MK?null:H0.slice(H0.indexOf("?")+1),atk=P.atk,def=C.opp(atk),flip=atk==="b";
  v.className="view fixed";v.innerHTML=`<div class="cj-top" id="czH"></div><div class="boardbox" id="czB"></div><div class="status" id="czS" aria-live="polite"></div><div class="note cj-note" id="czN"></div><div style="flex:1"></div><div id="czD"></div><div class="actions" id="czA"></div>`;
  const $=q=>v.querySelector(q),bd=Board(i=>tap(i));$("#czB").append(bd.svg);
  const sq=u=>[C.parseSq(u.slice(0,2)),C.parseSq(u.slice(2,4))],stat=t=>{const e=$("#czS");if(e)e.textContent=t},note=t=>{const e=$("#czN");if(e)e.textContent=t||""};
  const start=C.parseFen(String(P.fen).split(" ")[0]);
  let R=MK?{path:[],mist:0}:store.get(RK,null);if(!MK&&(!R||R.q!==Q))R={q:Q,path:[],mist:0,ans:false,hint:0,t0:Date.now()};
  let b=start,k=0,onSol=!MK,last=null,sel=-1,busy=false,hk=null,done=false,tok=0;
  const save=()=>{if(!MK)store.set(RK,R)};
  /* 照 path 重走（攻方、守方輪流）；不合法就截斷 */
  function rebuild(){let ok=[];for(;;){b=start;k=0;onSol=!MK;last=null;ok=[];for(let i=0;i<R.path.length;i++){const u=R.path[i];if(!CPZ_MVRE.test(String(u)))break;const[f,t]=sq(u),s=i%2?def:atk;if(!C.legal(b,s).some(([x,y])=>x===f&&y===t))break;b=C.make(b,f,t);last={f,t};ok.push(u);if(!MK&&P.sol[i]!==u)onSol=false;if(i%2===0)k++}
      /* 攻方走完、守方還沒應（中途換頁）＝退回攻方走之前；攻方那步已經將死就留著 */
      if(ok.length%2===1&&C.legal(b,def).length){R.path=ok.slice(0,-1);continue}break}R.path=ok}
  function ck(bb){return C.inCheck(bb,"r")?C.kingSq(bb,"r"):C.inCheck(bb,"b")?C.kingSq(bb,"b"):-1}
  function draw(){bd.draw(b,{flip,sel,last,check:ck(b),targets:sel>=0?C.legal(b,atk).filter(([f])=>f===sel).map(x=>x[1]):[],...(hk!=null?{hint:hk}:{})})}
  function head(){const left=P.n-k;$("#czH").innerHTML=MK?`<b>${atk==="b"?"黑先":"紅先"} ${P.n} 步殺</b>・你走${PLAYER[atk]}，${PLAYER[def]}由電腦應・還剩 ${Math.max(0,left)} 步`:`<b>${esc(cpzTitle(atk,P.n))}</b>・還剩 ${Math.max(0,left)} 步${R.mist?`・走錯 ${+R.mist} 次`:""}`}
  function acts(){if(done)return actionBar($("#czA"),[]);const a=[["undo","↶",MK?"退一步":"重來",undo]];if(!MK){a.push(["hint","💡","提示",hint],["ans","👁","看答案",reveal])}actionBar($("#czA"),a)}
  function show(){head();draw();acts();if(!done)stat(busy?"🔭 電腦在想…":`輪到${PLAYER[atk]}走`)}
  function undo(){if(busy)return;tok++;hk=null;sel=-1;if(MK){R.path=R.path.slice(0,Math.max(0,R.path.length-2))}else{R.path=[];R.hint=0}rebuild();save();note("");show()}
  async function hint(){if(busy||done)return;let u=onSol?P.sol[2*k]:null;if(!u){busy=true;show();const r=await cpzEng(b,atk,CPZ_MS.step,1);busy=false;if(!here())return;u=r&&r.lines[0]?r.lines[0].mv:null}
    if(!u||!CPZ_MVRE.test(u)){note("電腦這次算不出提示，換一步試試。");return show()}R.hint=(R.hint|0)+1;save();hk=[sq(u)[0]];note("我把要動的那顆子框起來了，想想它能走到哪裡！");show()}
  async function reveal(){if(busy)return;tok++;const my=tok;R.ans=true;R.path=[];rebuild();hk=null;sel=-1;note("正在照出題人的正解，在棋盤上走一次……");show();
    for(let i=0;i<P.sol.length;i++){await new Promise(r=>setTimeout(r,900));if(my!==tok||!here())return;const[f,t]=sq(P.sol[i]);b=C.make(b,f,t);last={f,t};R.path.push(P.sol[i]);if(i%2===0)k++;show()}
    save();finish()}
  function tap(i){if(busy||done)return;if(sel<0){if(b[i]&&C.sideOf(b[i])===atk){sel=i;hk=null;draw()}return}
    if(i===sel){sel=-1;return draw()}if(b[i]&&C.sideOf(b[i])===atk){sel=i;return draw()}
    const f=sel;sel=-1;if(!C.legal(b,atk).some(([x,y])=>x===f&&y===i))return draw();move(C.iccs(f,i))}
  async function move(u){const my=++tok,[f,t]=sq(u),b2=C.make(b,f,t),mated=!C.legal(b2,def).length,os=MK?false:onSol&&P.sol[2*k]===u;
    let J=MK?{need:!mated}:cpzJudge({n:P.n,k,atk,onSol:os,mated}),eng;
    if(MK&&mated)J={ok:true,by:"mate"};else if(MK&&P.n-k-1<=0)J={ok:false,by:"slow"};
    if(J.need){busy=true;b=b2;last={f,t};hk=null;show();eng=await cpzEng(b2,def,CPZ_MS.step,1);busy=false;if(my!==tok||!here())return;b=start;rebuild();
      if(MK){const d=eng?cpzMate(eng,atk):null,left=P.n-k-1;J=!eng?{ok:false,by:"noeng"}:d!=null&&d<=left?{ok:true,by:"eng",d}:{ok:false,by:"eng",d}}
      else J=cpzJudge({n:P.n,k,atk,onSol:os,mated,eng:eng||null})}
    if(!J.ok){if(MK){note(J.by==="noeng"?"電腦現在不能用，晚點再出題。":J.by==="slow"?"步數用完了還沒殺到，換一步。":`這步之後 ${P.n-k-1} 步內殺不到，換一步。`)}
      else{R.mist=(R.mist|0)+1;save();note(J.by==="noeng"?"這次只比對出題人的正解：這步不是正解，再想想。":J.by==="slow"?"步數用完了還沒殺到，再想想。":`這步之後對方撐得過剩下的步數，再想想。`)}
      if(typeof vibrate==="function")vibrate([30,40,30]);return show()}
    R.path.push(u);b=b2;last={f,t};k++;if(!MK&&!os)onSol=false;note(J.by==="eng"&&!MK?"👍 這步也可以！":"");save();
    if(mated)return finish();
    const reply=cpzReply({onSol:!MK&&onSol,k:k-1,sol:P.sol,eng},C,b,def);if(!reply)return finish();
    busy=true;show();await new Promise(r=>setTimeout(r,450));busy=false;if(my!==tok||!here())return;const[f2,t2]=sq(reply);if(!MK&&onSol&&P.sol[2*k-1]!==reply)onSol=false;b=C.make(b,f2,t2);last={f:f2,t:t2};R.path.push(reply);save();show()}
  function finish(){done=true;show();stat("");const D=$("#czD");
    if(MK){const sol=R.path.slice(),nn=(sol.length+1)/2,q=cpzEnc({fen:P.fen,n:nn,sol}),chk=cpzParse(q,C,typeof fenChk==="function"?fenChk:null);
      if(!chk){D.innerHTML=`<div class="cpz-done">這條正解沒通過檢查，請退一步重走。</div>`;done=false;return acts()}
      const u=cpzUrl(q);store.set("cpzDraft",null);
      D.innerHTML=`<div class="cpz-done" role="status"><b>✔ 題目做好了：${atk==="b"?"黑先":"紅先"} ${nn} 步殺</b><div class="opt" style="margin-top:8px"><button class="on" id="czSh">🔗 分享給朋友</button><button id="czTry">▶ 自己試解一次</button></div><div class="muted cpz-safe">${CPZ_SAFE}</div></div>`;
      D.querySelector("#czSh").onclick=()=>cpzShare(u,cpzTitle(atk,nn));D.querySelector("#czTry").onclick=()=>{location.hash="#/pz?"+q};return}
    const txt=R.ans?`朋友出的象棋題，${atk==="b"?"黑先":"紅先"} ${P.n} 步殺，你解得開嗎？`:`我解開了朋友出的象棋題：${atk==="b"?"黑先":"紅先"} ${P.n} 步殺，${R.mist?"走錯 "+(+R.mist)+" 次":"一次就對"}`;
    D.innerHTML=`<div class="cpz-done" role="status"><b>${R.ans?"👁 這是出題人的正解":"🎉 解開了！"+(R.mist?"走錯 "+(+R.mist)+" 次":"一次就對")}</b><div class="opt" style="margin-top:8px"><button id="czAg">↺ 再解一次</button><button class="on" id="czSh">🔗 ${R.ans?"把這題分享出去":"分享成績"}</button></div><div class="muted cpz-safe">${CPZ_SAFE}</div></div>`;
    D.querySelector("#czAg").onclick=()=>{R={q:Q,path:[],mist:0,ans:false,hint:0,t0:Date.now()};save();D.innerHTML="";done=false;rebuild();note("");show()};
    D.querySelector("#czSh").onclick=()=>cpzShare(cpzUrl(Q),txt)}
  rebuild();if(!MK&&R.path.length&&!C.legal(b,def).length){save();show();finish()}else{save();show()}return{}}
