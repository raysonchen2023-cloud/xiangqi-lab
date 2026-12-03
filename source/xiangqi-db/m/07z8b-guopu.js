/* ================= 🖌 古譜補半頁（W216，P3；開發者 11/30 選單選第 165 局）=================
   #/lab/guopu：《適情雅趣》（明隆慶四年 1570 刊，徐芝輯）第 165 局〈遇水疊橋〉。
   前半頁照古譜著法自動播給玩家看（第 1～8 步：紅方先後送掉炮、相、炮，黑車吃炮停在紅方這邊），
   後半頁最後 4 步紅方著法（兵六進一 → 俥四平六 → 俥八進一 → 俥八平七，雙車錯殺）和中間黑方的 3 步應著（含黑馬吃兵）遮起來，玩家自己補
   （開發者 12/3 選單選「兵六進一也讓玩家走（紅 4 步）」，取代原本只遮 3 步）。
   判定：玩家每走一步，用規則引擎（XQCore，跟 App 判將死同一套）窮舉：這步走完，黑方不管怎麼應，都逃不出「剩下的步數內被將死（沒有合法著法）」才算對。
     走古譜那一步一定對（測試驗過古譜解法本身成立）；走別的、但窮舉判定同樣成立，也算過。
     黑方：玩家一路照古譜走，就照古譜應；走出古譜以外，挑最頑強（最晚被殺）的應法。
     第一步（撕頁處、剩 4 步）即時窮舉太慢（電腦上全部 29 個候選 60 秒、單一步最慢 3.4 秒），所以第一步查 GPB.FIRST 這張表；
     這張表就是窮舉的結果（兵六進一、俥四平六兩種），由測試用 gpbOk 對全部候選重算核對。第二步起剩 3 步以內才即時窮舉（電腦上單步最慢約 50 毫秒）；同一次核對共用局面快取 M。
   跟 W167「古譜顯靈」（對局中開局前幾步比對古譜變例）是兩件事：這裡是固定一局的殘局填空，不碰對局。
   書上的評註不用（W290：古譜評註的來源與授權沒查到），畫面上的說明是自己寫的。不記進度、不加修為、不送任何資料。
   入口：棋譜庫看這一局（#/db/shiqingyaqu/sq165）時，變著列多一顆「🖌 補半頁」（10-db.js 呼叫 gpbChip）。英文模式整頁自己給英文（gpbL）。
   前綴 gpb；測試 xiangqi-lab/tools/test-w216-guopu-half-1203.js */
const GPB={C:"shiqingyaqu",ID:"sq165",N:4,ROUTE:"#/lab/guopu",FIRST:[[21,12],[14,12]]};   /* FIRST：撕頁處紅方 4 步內必殺的第一步（兵六進一、俥四平六），測試用完整窮舉核對 */
const gpbFirst=(f,t)=>GPB.FIRST.some(([x,y])=>x===f&&y===t);
const gpbEn=()=>{try{return typeof tmxEn==="function"&&!!tmxEn()}catch(e){return false}};
const gpbL=(zh,en)=>gpbEn()?en:zh;
const gpbMv=m=>Array.isArray(m)?{f:m[0],t:m[1]}:{f:m.f,t:m.t};
const gpbCn=cn=>gpbEn()&&typeof tmxW==="function"?tmxW(cn):cn;
/* 把一局拆成前半（播給玩家看）和後半（遮起來）：後半＝最後 n 步走棋方著法，加上中間對方的 n−1 步應著（共 2n−1 步） */
function gpbSplit(it,n){const C=XQCore,mv=((it&&it.lines&&it.lines[0]&&it.lines[0].moves)||[]).map(gpbMv),h=mv.length-(2*n-1);if(!it||!it.board||h<0)return null;
  let b=it.board.slice();const shown=[];
  for(let i=0;i<h;i++){const m=mv[i];shown.push({f:m.f,t:m.t,cn:C.notate(b,m.f,m.t),s:C.sideOf(b[m.f])});b=C.make(b,m.f,m.t)}
  const mid=b.slice(),hidden=[];
  for(let i=h;i<mv.length;i++){const m=mv[i];hidden.push({f:m.f,t:m.t,cn:C.notate(b,m.f,m.t),s:C.sideOf(b[m.f])});b=C.make(b,m.f,m.t)}
  return{b0:it.board.slice(),shown,mid,hidden,end:b,me:hidden.length?hidden[0].s:"r"}}
/* s 方先走，n 步（s 方的步數）內一定能讓對方沒有合法著法嗎（窮舉；先試將軍的著法） */
function gpbWin(b,s,n,M){const C=XQCore,o=C.opp(s),L=[],key=M?n+s+b.join(","):"";if(M&&M.has(key))return M.get(key);let r=false;
  for(const[f,t]of C.legal(b,s)){const nb=C.make(b,f,t);L.push([C.inCheck(nb,o)?0:1,nb])}
  L.sort((x,y)=>x[0]-y[0]);
  for(const[,nb]of L){const R=C.legal(nb,o);if(!R.length){r=true;break}if(n>1&&R.every(([f,t])=>gpbWin(C.make(nb,f,t),s,n-1,M))){r=true;break}}
  if(M)M.set(key,r);return r}
/* s 方走 f→t 以後，算上這一步、n 步內一定殺得了嗎（玩家補的這一步成不成立） */
function gpbOk(b,s,f,t,n,M){const C=XQCore,o=C.opp(s);if(!(n>=1)||!C.legal(b,s).some(([x,y])=>x===f&&y===t))return false;
  const nb=C.make(b,f,t),R=C.legal(nb,o);if(!R.length)return true;
  M=M||new Map();return n>1&&R.every(([x,y])=>gpbWin(C.make(nb,x,y),s,n-1,M))}
/* 對方的應著：book 合法就照古譜；不然挑最頑強的（s 方要最多步才殺得了的那一著）。r＝s 方還剩幾步 */
function gpbReply(b,s,r,book,M){const C=XQCore,o=C.opp(s),R=C.legal(b,o);if(!R.length)return null;
  if(book&&R.some(([f,t])=>f===book.f&&t===book.t))return{f:book.f,t:book.t};
  let best=null,bk=-1;M=M||new Map();
  for(const[f,t]of R){const nb=C.make(b,f,t);let k=1;while(k<=r&&!gpbWin(nb,s,k,M))k++;if(k>bk){bk=k;best={f,t}}}
  return best}
/* 棋譜庫檢視頁的入口晶片：只有這一局才有 */
function gpbChip(c,id){if(c!==GPB.C||id!==GPB.ID)return null;const b=document.createElement("button");b.className="chip";
  b.style.cssText="font-family:var(--sans);font-weight:800;border-color:var(--accent);color:var(--accent)";
  b.textContent=gpbL("🖌 補半頁","🖌 Fill the missing half");b.onclick=()=>{try{vibrate(5)}catch(e){}location.hash=GPB.ROUTE};return b}
function GpbPage(v){const C=window.XQCore;if(!C){navReplace("#/db");return{}}
  if(typeof lsnCss==="function")lsnCss();if(typeof cjCSS==="function")cjCSS();
  const BK="#/db/"+GPB.C+"/"+GPB.ID,H0=location.hash,here=()=>v.isConnected&&location.hash===H0,q=s=>v.querySelector(s),st={tok:0};
  const PL=s=>gpbEn()?(s==="r"?"Red":"Black"):C.PLAYER[s];
  setTop(gpbL("🖌 古譜補半頁","🖌 Fill the Missing Half"),BK);setTabs(false);
  let P=null,S=null,bd=null;
  const stat=t=>{const e=q("#gpS");if(e)e.textContent=t},note=t=>{const e=q("#gpN");if(e)e.textContent=t||""},acts=a=>{const e=q("#gpA");if(e)actionBar(e,a)};
  const ck=bb=>C.inCheck(bb,"r")?C.kingSq(bb,"r"):C.inCheck(bb,"b")?C.kingSq(bb,"b"):-1;
  const draw=(bb,last)=>{if(bd)bd.draw(bb,{last,check:ck(bb),sel:S?S.sel:-1,targets:S?S.tg:[]})};
  function intro(){st.tok++;v.className="view";
    v.innerHTML=`<div class="pad lsn"><div class="card lsn-card"><h2>${esc(gpbL("《適情雅趣》第 165 局〈遇水疊橋〉","Shiqing Yaqu, No. 165: Crossing the Water"))}</h2>
      <p>${esc(gpbL("明隆慶四年（1570）刊行、徐芝編的這部棋譜，這一局的後半頁被撕掉了。","In this Ming-dynasty book (1570, compiled by Xu Zhi), the second half of this page is torn off."))}</p>
      <p>${esc(gpbL(`先看前半頁怎麼走，再由你補上最後 ${GPB.N} 步。`,`Watch the first half, then fill in the last ${GPB.N} moves yourself.`))}</p>
      <p class="lsn-free">${esc(gpbL("這只是練習，不影響任何分數，也不會記錄你的走法。","Practice only: no score, and your moves are not recorded."))}</p></div>
      <button class="btn" id="gpGo">${esc(gpbL("翻開古譜 ›","Open the book ›"))}</button></div>`;
    const g=q("#gpGo");g.onclick=()=>{try{vibrate(5)}catch(e){}g.disabled=true;g.textContent=gpbL("載入中…","Loading…");
      api(`/db/item?c=${encodeURIComponent(GPB.C)}&id=${encodeURIComponent(GPB.ID)}`).then(d=>{if(!here())return;P=gpbSplit(d,GPB.N);
        if(!P||P.hidden.length!==2*GPB.N-1)throw new Error(gpbL("這一局的資料不完整","This game's data is incomplete"));board();replay()})
        .catch(e=>{if(!here())return;g.disabled=false;g.textContent=gpbL("翻開古譜 ›","Open the book ›");toast(e.message)})}}
  function board(){v.className="view fixed";
    v.innerHTML=`<div class="cj-top" id="gpH"></div><div class="boardbox" id="gpB"></div><div class="status" id="gpS"></div><div class="note cj-note lsn-note" id="gpN"></div><div style="flex:1"></div><div class="actions" id="gpA"></div>`;
    bd=Board(i=>tap(i));q("#gpB").append(bd.svg);
    q("#gpH").innerHTML=`<b>${esc(gpbL("〈遇水疊橋〉","Crossing the Water"))}</b>`}
  /* 前半頁：照古譜一步一步播 */
  function replay(){st.tok++;const my=st.tok;S=null;let b=P.b0.slice(),i=0;const done=[];
    stat(gpbL("前半頁（古譜原著）","First half (from the book)"));note("");draw(b,null);
    acts([["ff","⏩",gpbL("跳過","Skip"),()=>{if(st.tok!==my)return;st.tok++;task()}]]);
    const nx=()=>{if(!here()||st.tok!==my)return;if(i>=P.shown.length)return setTimeout(()=>{if(here()&&st.tok===my)task()},900);
      const m=P.shown[i];b=C.make(b,m.f,m.t);done.push(`${i+1}. ${PL(m.s)} ${gpbCn(m.cn)}`);i++;draw(b,{f:m.f,t:m.t});note(done.slice(-4).join("\n"));setTimeout(nx,900)};
    setTimeout(nx,700)}
  /* 後半頁：玩家補 */
  function task(){st.tok++;S={b:P.mid.slice(),left:GPB.N,step:0,onBook:true,path:[],sel:-1,tg:[],busy:false,done:false,miss:0,last:null};
    const sh=P.shown[P.shown.length-1];S.last=sh?{f:sh.f,t:sh.t}:null;draw(S.b,S.last);
    stat(gpbL(`後半頁：輪到你（${PL(P.me)}），還剩 ${S.left} 步`,`Second half: your move (${PL(P.me)}), ${S.left} moves left`));
    note(gpbL(`紅方先後送掉炮、相、炮：黑車被引到紅方這邊。\n後半頁被撕掉了。${PL(P.me)}先走，${GPB.N} 步將死對方。`,
      `Red has given away a cannon, a minister and another cannon: the black chariot is lured to Red's side.\nThe rest of the page is torn off. ${PL(P.me)} to move: checkmate in ${GPB.N} moves.`));
    menu()}
  function menu(){acts([["re","↺",gpbL("重來","Restart"),()=>{if(S&&S.busy)return;task()}],["ans","📖",gpbL("看古譜解法","Show the book's answer"),answer],["bk","‹",gpbL("回棋譜","Back"),()=>goUp(BK)]])}
  function tap(i){if(!S||S.busy||S.done)return;const b=S.b;
    if(S.sel>=0&&S.tg.includes(i)){const f=S.sel;S.sel=-1;S.tg=[];return move(f,i)}
    if(b[i]&&C.sideOf(b[i])===P.me){S.sel=i;S.tg=C.legal(b,P.me).filter(([x])=>x===i).map(([,y])=>y);try{vibrate(5)}catch(e){}}else{S.sel=-1;S.tg=[]}
    draw(S.b,S.last)}
  function move(f,t){const b=S.b,r=S.left,k=S.step,cn=C.notate(b,f,t),nb=C.make(b,f,t),my=st.tok;S.busy=true;draw(nb,{f,t});stat(gpbL("引擎核對中…","Checking with the engine…"));
    setTimeout(()=>{if(!here()||st.tok!==my)return;
      const okm=k===0?(C.legal(b,P.me).some(([x,y])=>x===f&&y===t)&&gpbFirst(f,t)):gpbOk(b,P.me,f,t,r);
      if(!okm){S.miss++;S.busy=false;draw(S.b,S.last);
        stat(gpbL(`這步不成立，已退回（還剩 ${r} 步）`,`That move doesn't work, taken back (${r} moves left)`));
        note(gpbL(`「${cn}」走完，對方有辦法撐過剩下的 ${r} 步。再想想。`,`After ${gpbCn(cn)}, the opponent can hold out past the remaining ${r} moves. Think again.`));
        try{vibrate(30)}catch(e){}return}
      const bm=P.hidden[2*k];S.onBook=S.onBook&&!!bm&&bm.f===f&&bm.t===t;S.path.push(cn);S.b=nb;S.left=r-1;S.last={f,t};S.step++;try{vibrate(15)}catch(e){}
      if(!C.legal(nb,C.opp(P.me)).length)return win();
      const rp=gpbReply(nb,P.me,S.left,S.onBook?P.hidden[2*k+1]:null);
      stat(gpbL("對方應著…","Opponent replies…"));
      setTimeout(()=>{if(!here()||st.tok!==my||!rp)return;const rc=C.notate(S.b,rp.f,rp.t);S.b=C.make(S.b,rp.f,rp.t);S.last={f:rp.f,t:rp.t};S.path.push(rc);S.busy=false;draw(S.b,S.last);
        stat(gpbL(`輪到你（${PL(P.me)}），還剩 ${S.left} 步`,`Your move (${PL(P.me)}), ${S.left} moves left`));
        note(gpbL(`你補的：${S.path.join("　")}`,`Your moves: ${S.path.map(gpbCn).join("  ")}`))},600)},40)}
  function bookLine(){return P.hidden.map(m=>gpbCn(m.cn)).join(gpbEn()?"  ":"　")}
  function win(){S.done=true;S.busy=false;draw(S.b,S.last);stat(gpbL("補上了！將死","Filled in! Checkmate"));
    note(S.onBook?gpbL(`跟古譜一模一樣：${bookLine()}`,`Exactly as in the book: ${bookLine()}`)
      :gpbL(`你的走法跟古譜不同，引擎窮舉確認同樣在 ${GPB.N} 步內將死。\n古譜是：${bookLine()}`,`Different from the book, but the engine checked every reply: it also mates within ${GPB.N} moves.\nThe book: ${bookLine()}`));
    acts([["re","↺",gpbL("再補一次","Again"),task],["bk","‹",gpbL("回棋譜","Back"),()=>goUp(BK),true]])}
  /* 看答案：從撕掉的地方照古譜走完 */
  function answer(){if(!P)return;st.tok++;const my=st.tok;S={b:P.mid.slice(),left:0,step:0,onBook:true,path:[],sel:-1,tg:[],busy:true,done:true,miss:0,last:null};
    let b=P.mid.slice(),i=0;const out=[];draw(b,null);stat(gpbL("古譜的後半頁","The book's second half"));note("");acts([["re","↺",gpbL("自己補","Try it"),task],["bk","‹",gpbL("回棋譜","Back"),()=>goUp(BK)]]);
    const nx=()=>{if(!here()||st.tok!==my||i>=P.hidden.length)return;const m=P.hidden[i];b=C.make(b,m.f,m.t);out.push(gpbCn(m.cn));i++;draw(b,{f:m.f,t:m.t});note(out.join(gpbEn()?"  ":"　"));
      if(i>=P.hidden.length)stat(gpbL("古譜的後半頁：將死","The book's second half: checkmate"));else setTimeout(nx,900)};
    setTimeout(nx,600)}
  intro();return{stop(){st.tok++}}}
