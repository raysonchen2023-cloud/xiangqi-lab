/* ================= 🏯 W166 門派陣法連線（規格 source/specs/W166-W176_門派陣法連線與實戰絕學_規格.md）=================
   這一支先放純函式（BEGIN osc-form）：十派陣型表 OSC_FORM、判定 formFind、炮的來處 formOrigins、狀態機 formStep。不碰畫面、音效、存檔；
   test-osc-formation-1128.js 用 vm 切出來跑。畫線（2D／3D）、古琴、報讀在之後的期別接上（規格第 10 節）。
   座標：棋盤是 core.js 的 90 格陣列（第 0 列＝黑方底線、大寫＝紅子）；表上寫紅方視角的「直線 a～i＋橫線 0～9（紅方底線＝0）」，
   執黑時上下翻轉（橫線 r→9−r）；每個陣型的左右兩翼都認（直線 a↔i、b↔h、c↔g、d↔f）。前綴 form */
/* BEGIN osc-form */
const FORM_MAX_PLY=30;   /* 規格選擇 2：全盤第 30 手以後不再判定 */
/* 一個陣型＝need（一定要在位的子：[子, 格]）、any（這幾組裡至少一組在位，可以有好幾組）、links（連線：兩個格）、when（要看炮的來處時的額外條件） */
const OSC_FORM={
  central:{nm:["中炮鎮中","Central Cannon"],v:[
    {need:[["C","e2"],["P","e3"]],any:[[["N","c2"]],[["N","g2"]]],links:[["e2","e3"],["e2","c2"],["e2","g2"]]}]},
  screen:{nm:["屏風雙馬","Screen Horses"],v:[
    {need:[["N","c2"],["N","g2"],["P","c3"],["P","g3"]],links:[["c2","g2"],["c2","c3"],["g2","g3"]]}]},
  palace_horse:{nm:["反宮馬","Palace Horses"],v:[
    {need:[["N","c2"],["N","g2"],["C","d2"]],links:[["c2","d2"],["d2","g2"]]}]},
  same_cannon:{nm:["順炮","Same-direction Cannons"],v:[
    {need:[["C","e2"]],any:[[["N","c2"]],[["N","g2"]]],links:[["e2","c2"],["e2","g2"],["c2","a1"],["c2","a2"],["c2","b0"],["g2","i1"],["g2","i2"],["g2","h0"]],when:"same",rookAny:["a0","i0"]}]},
  opposite_cannon:{nm:["列炮","Opposite Cannons"],v:[
    {need:[["C","e2"]],any:[[["N","c2"]],[["N","g2"]]],links:[["e2","c2"],["e2","g2"]],when:"opp"}]},
  pawn:{nm:["仙人指路","Pawn Opening"],v:[
    {need:[["P","c4"],["N","c2"]],links:[["c4","c2"]]}]},
  elephant:{nm:["飛相局","Elephant Opening"],v:[
    {need:[["B","e2"]],any:[[["A","d0"]],[["A","f0"]]],links:[["e2","d0"],["e2","f0"],["e2","c2"],["e2","g2"]],any2:[[["N","c2"]],[["N","g2"]]]}]},
  horse:{nm:["起馬局","Horse Opening"],v:[
    {need:[["N","c2"],["P","c3"]],links:[["c2","c3"],["c2","a1"],["c2","a2"],["c2","b0"]],rookOut:"a0"}]},
  cross_palace:{nm:["過宮炮","Cross-palace Cannon"],v:[
    {need:[["C","d2"],["N","g2"]],links:[["d2","g2"]],from:"h2"}]},
  advisor_corner:{nm:["仕角炮","Advisor-corner Cannon"],v:[
    {need:[["C","d2"],["N","c2"]],links:[["d2","c2"]],from:"b2"}]}};
const FORM_F="abcdefghi";
/* 紅方視角的格名 → 90 格的索引；side＝"r"／"b"（黑方上下翻轉）、mir＝左右翻轉 */
function formIdx(sq,side,mir){let c=FORM_F.indexOf(sq[0]),n=+sq.slice(1);if(mir)c=8-c;if(side==="b")n=9-n;return(9-n)*9+c}
const formPc=(p,side)=>side==="r"?p:p.toLowerCase();
const formAt=(b,sq,side,mir,p)=>b[formIdx(sq,side,mir)]===formPc(p,side);
/* 從開局重播著法（uci 字串，例如 "h2e2"），記每一顆子現在這一格是從哪一格出發的：回傳 {索引: 起始索引}。走法不合規不檢查（呼叫端給的都是實際走過的） */
function formOrigins(moves){const o={};for(let i=0;i<90;i++)o[i]=i;const at=u=>(9-(+u[1]))*9+FORM_F.indexOf(u[0]);
  for(const u of moves||[]){if(typeof u!=="string"||u.length<4)continue;const f=at(u.slice(0,2)),t=at(u.slice(2,4));if(f<0||t<0||f>89||t>89)continue;o[t]=o[f];delete o[f]}return o}
/* 判定：board＝90 格、side＝我方、sid＝門派、moves＝從開局走過的著法（順炮／列炮、過宮炮／仕角炮要看炮從哪來）。
   回傳 {sid, nm, pieces:[索引…], links:[[索引,索引]…]}，沒擺成回 null */
function formFind(board,side,sid,moves){const F=OSC_FORM[sid];if(!F||!Array.isArray(board)||board.length!==90||(side!=="r"&&side!=="b"))return null;
  let org=null;const origin=i=>{if(!org)org=formOrigins(moves);return org[i]};
  for(const V of F.v)for(const mir of[false,true]){
    if(!V.need.every(([p,sq])=>formAt(board,sq,side,mir,p)))continue;
    const anyOk=G=>!G||G.some(g=>g.every(([p,sq])=>formAt(board,sq,side,mir,p)));if(!anyOk(V.any)||!anyOk(V.any2))continue;
    if(V.rookOut&&formAt(board,V.rookOut,side,mir,"R"))continue;   /* 起馬局：同側的車要已經動過 */
    if(V.rookAny&&V.rookAny.every(sq=>formAt(board,sq,side,mir,"R")))continue;   /* 順炮：兩個車至少一個已經不在原位（規格第 3 節） */
    if(V.from){const ci=formIdx(V.need[0][1],side,mir);if(origin(ci)!==formIdx(V.from,side,mir))continue}   /* 過宮炮從另一側、仕角炮從同一側過來 */
    if(V.when){const me=formIdx("e2",side,false),op=formIdx("e2",side==="r"?"b":"r",false);if(board[op]!==formPc("C",side==="r"?"b":"r"))continue;
      const om=origin(me),oo=origin(op);if(om==null||oo==null)continue;
      /* 兩門中炮各從棋盤的哪一側（直線 a～d 或 f～i）過來：同一側＝順炮（例如炮二平五對炮8平5，都從 h 線）、不同側＝列炮（炮二平五對炮2平5） */
      const lr=i=>i%9<4?"a":"i";const same=lr(om)===lr(oo);
      if((V.when==="same")!==same)continue}
    const pieces=[],has=new Set();for(const[p,sq]of V.need.concat(...(V.any||[]),...(V.any2||[])))if(formAt(board,sq,side,mir,p)){const i=formIdx(sq,side,mir);if(!has.has(i)){has.add(i);pieces.push(i)}}
    const links=[];for(const[a,b]of V.links){const i=formIdx(a,side,mir),j=formIdx(b,side,mir);if(has.has(i)&&(has.has(j)||board[j]===formPc("R",side)&&(V.rookOut||V.rookAny)))links.push([i,j])}
    return{sid,nm:F.nm,pieces,links}}
  return null}
/* 狀態機：prev＝上一手的結果（formFind 或 null）、cur＝這一手的、byOpp＝這一手是對方走的、seen＝這一盤響過的陣型（Set）、ply＝全盤第幾手。
   回傳 {ev:"form"|"break"|"fade"|"", sound:true/false}：擺成（同一盤同一個陣型只響第一次）、被對方打散（啪）、自己走開（淡出、不響） */
function formStep(prev,cur,byOpp,seen,ply){if(ply>FORM_MAX_PLY)return{ev:prev?"fade":"",sound:false};
  if(!prev&&cur){const k=cur.sid+"|"+cur.nm[0],first=!seen.has(k);seen.add(k);return{ev:"form",sound:first}}
  if(prev&&!cur)return byOpp?{ev:"break",sound:true}:{ev:"fade",sound:false};
  return{ev:"",sound:false}}
/* END osc-form */
/* ---------- W166 第 3 期（規格第 5 節、第 10 節）：2D 棋盤畫線、古琴聲、報讀、英文 ----------
   接法：08b-cpugame 的 draw() 每次重畫前呼叫 formTick(st,MODE,draw)，回傳值放進棋盤選項 o.form；01-board 的 Board.draw 看到 o.form 就呼叫 formSvg 疊一層線。
   範圍（規格選擇 1，開發者 11/29 選）：挑戰電腦、旅程對局；練習（錯棋重練、從這步重下）、盲棋、線上不畫。同桌對弈另一支接（07 同桌那支是別的檔，排隊改）。
   門派＝出戰角色（首頁小人 ptyLook）的主修派 OSC.act；沒入派整個不啟用。音效跟走子音效同一個開關、同一條匯流排；古琴音檔開發者選 AI 生成（規格選擇 5），
   生成前要先問用量，這一期先用程式合成的撥弦聲頂著，音檔到了換 formQin 就好。前綴 form */
let FMS=null;
const formEn=()=>{try{return typeof i18nLang==="function"&&i18nLang()==="en"}catch(e){return false}};
const formRm=()=>{try{return!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)}catch(e){return false}};
const formCbOn=()=>{try{return!!store.get("cbMode",false)}catch(e){return false}};
/* 90 格索引 → uci 格名（formOrigins 吃 "h2e2" 這種字串；第 0 列＝黑方底線＝橫線 9） */
const formSq=i=>FORM_F[i%9]+(9-(i/9|0));
const formUci=m=>m&&m.f!=null&&m.t!=null?formSq(m.f)+formSq(m.t):"";
/* 這一盤要不要畫：回傳 {side, sid} 或 null */
function formCtx(st,mode){try{if(!st||!Array.isArray(st.board)||!Array.isArray(st.moves)||st.practice||st.blind)return null;
  if(mode!=="cpu"&&mode!=="journey")return null;if(st.human!=="r"&&st.human!=="b")return null;
  if(typeof OSC==="undefined"||typeof oscGet!=="function"||typeof ptyLook!=="function")return null;
  const c=ptyLook(),sid=c?OSC.act(oscGet(),c):"";return sid&&OSC_FORM[sid]?{side:st.human,sid}:null}catch(e){return null}}
/* 每次重畫前呼叫：判定、狀態機、音效、報讀；回傳給棋盤的 {links, ev:"form"|"break"|"fade", at} 或 null */
function formTick(st,mode,redraw){try{const ctx=formCtx(st,mode);if(!ctx){FMS=null;return null}
  const n=st.moves.length,key=(st.id||"")+"|"+ctx.sid+"|"+ctx.side;
  if(!FMS||FMS.key!==key)FMS={key,n:-1,prev:null,seen:new Set(),view:null};
  if(n!==FMS.n){const cur=n>FORM_MAX_PLY?null:formFind(st.board,ctx.side,ctx.sid,st.moves.map(formUci)),now=Date.now();
    let r;
    if(FMS.n<0||n<FMS.n){   /* 剛進這盤（接續存檔）或悔棋：照當下重算，不響、不放動畫（規格第 4 節） */
      if(cur)FMS.seen.add(cur.sid+"|"+cur.nm[0]);FMS.view=cur?{links:cur.links,ev:"form",at:0}:null;r={ev:"",sound:false}}
    else{const last=st.moves[n-1],p=last&&st.board[last.t],byOpp=!!(p&&sideOf(p)!==ctx.side);
      r=formStep(FMS.prev,cur,byOpp,FMS.seen,n);
      if(r.ev==="form")FMS.view={links:cur.links,ev:"form",at:now};
      else if(r.ev==="break"||r.ev==="fade"){const v={links:FMS.prev.links,ev:r.ev,at:now};FMS.view=v;
        setTimeout(()=>{if(FMS&&FMS.view===v){FMS.view=null;try{redraw&&redraw()}catch(e){}}},460)}
      else if(cur&&FMS.view&&FMS.view.ev==="form")FMS.view={links:cur.links,ev:"form",at:FMS.view.at};   /* 還在陣型裡：多連一條（第二匹正馬到位）就跟著更新，不重放動畫 */
      else if(!cur&&FMS.view&&FMS.view.ev==="form")FMS.view=null}
    FMS.prev=cur;FMS.n=n;
    if(r.ev==="form"&&cur){const nm=cur.nm[formEn()?1:0];try{if(typeof axSay==="function")axSay(formEn()?"Formation: "+nm:"陣法連線："+nm)}catch(e){}if(r.sound)formSnd("form")}
    else if(r.ev==="break"){try{if(typeof axSay==="function")axSay(formEn()?"Formation broken":"陣型被打散")}catch(e){}formSnd("break")}}
  return FMS.view}catch(e){return null}}
/* 棋盤上的那一層：el＝Board 的建元素函式、X／Y＝格子中心座標（已經算過翻轉）。不擋點選（pointer-events:none）、報讀器不念（aria-hidden） */
function formSvg(el,X,Y,f){formCss();const cb=formCbOn(),rm=formRm(),t=Math.max(0,(Date.now()-(f.at||0))/1000),brk=f.ev==="break",out=brk||f.ev==="fade";
  const g=el("g",{class:"bd-form"+(brk?" brk":out?" out":""),"aria-hidden":"true","pointer-events":"none"}),col=cb?"#F5D000":"#E9B949";
  for(const[a,b]of f.links){const x1=X(a),y1=Y(a),x2=X(b),y2=Y(b),mx=(x1+x2)/2,my=(y1+y2)/2,len=Math.hypot(x2-x1,y2-y1)||1,gx=(x2-x1)/len*9,gy=(y2-y1)/len*9;
    /* 斷開：線從中間裂開（兩半各退 9 單位）再淡出；擺成、淡出畫整條 */
    const segs=brk?[[x1,y1,mx-gx,my-gy],[x2,y2,mx+gx,my+gy]]:[[x1,y1,x2,y2]];
    /* 三層：深色描邊（木紋、淺色棋盤上才看得到）、金色光暈、金色實線 */
    for(const[a1,b1,a2,b2]of segs){g.append(el("line",{x1:a1,y1:b1,x2:a2,y2:b2,stroke:"#3B2400","stroke-width":9,"stroke-linecap":"round",opacity:.45}));
      g.append(el("line",{x1:a1,y1:b1,x2:a2,y2:b2,stroke:col,"stroke-width":18,"stroke-linecap":"round",opacity:.35}));
      const ln=el("line",{class:"fm-ln",x1:a1,y1:b1,x2:a2,y2:b2,stroke:col,"stroke-width":5,"stroke-linecap":"round"});if(cb)ln.setAttribute("stroke-dasharray","11 7");g.append(ln)}}
  /* 陣型裡的每顆子外圍一圈金環（棋子半徑約 28）：上下相鄰的兩顆子之間線很短、大半被棋子蓋住，靠環看出是哪幾顆 */
  const seen=new Set();for(const[a,b]of f.links)for(const i of[a,b]){if(seen.has(i))continue;seen.add(i);
    g.append(el("circle",{class:"fm-rg",cx:X(i),cy:Y(i),r:32,fill:"none",stroke:"#3B2400","stroke-width":7,opacity:.35}));
    const rg=el("circle",{class:"fm-rg",cx:X(i),cy:Y(i),r:32,fill:"none",stroke:col,"stroke-width":3.5});if(cb)rg.setAttribute("stroke-dasharray","8 5");g.append(rg)}
  /* 重畫棋盤會整個重建 svg：用負的 animation-delay 接著上次播到的地方，不會每 1.5 秒重播一次 */
  if(rm){if(out)g.setAttribute("opacity","0")}else if(f.at){g.style.animation=out?"fmOut .4s ease-out forwards":"fmIn .6s ease-out both";g.style.animationDelay=(-t)+"s"}
  return g}
function formCss(){if(document.getElementById("fmCss"))return;const s=document.createElement("style");s.id="fmCss";
  s.textContent="@keyframes fmIn{from{opacity:0}to{opacity:1}}@keyframes fmOut{from{opacity:1}to{opacity:0}}";document.head.append(s)}
/* 聲音：跟走子音效同一個開關（capSound／mvSound，跟將軍的「鏘」一樣）、接棋子匯流排（跟著音量滑桿）。全部靜音或兩個開關都關就不響 */
function formSnd(k){try{if(typeof AC==="undefined"||typeof withAudio!=="function")return;if(typeof sxmAllOff==="function"&&sxmAllOff())return;
  if(!(store.get("capSound",true)||store.get("mvSound",false)))return;if(typeof sxmGain==="function"&&!(sxmGain("piece")>0))return;
  withAudio(()=>k==="break"?formSnap():formQin())}catch(e){}}
const formDst=()=>typeof sxmDst==="function"?sxmDst("piece"):AC.destination;
/* 擺成：古琴撥弦（基音加泛音、起音略高再滑回，約 1.6 秒）＋五度上方一聲輕的 */
function formQin(){const t0=AC.currentTime+.02,lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2600;lp.connect(formDst());
  for(const[f0,at,v]of[[196,0,.16],[293.7,.22,.09]])[[1,1],[2,.45],[3,.22],[4.02,.12],[5.03,.06]].forEach(([h,a])=>{const o=AC.createOscillator(),g=AC.createGain(),t=t0+at,f=f0*h;
    o.type="sine";o.frequency.setValueAtTime(f*1.025,t);o.frequency.exponentialRampToValueAtTime(f,t+.12);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*a,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+1.6/Math.sqrt(h));
    o.connect(g).connect(lp);o.start(t);o.stop(t+1.7)})}
/* 斷開：「啪」的斷弦聲（短噪音＋一聲往下掉的弦音） */
function formSnap(){const t=AC.currentTime+.02,n=Math.floor(AC.sampleRate*.07),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
  const s=AC.createBufferSource(),bp=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;bp.type="bandpass";bp.frequency.value=2200;bp.Q.value=.8;g.gain.value=.22;s.connect(bp).connect(g).connect(formDst());s.start(t);
  const o=AC.createOscillator(),g2=AC.createGain();o.type="triangle";o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(150,t+.25);
  g2.gain.setValueAtTime(.0001,t);g2.gain.linearRampToValueAtTime(.12,t+.005);g2.gain.exponentialRampToValueAtTime(.0005,t+.3);o.connect(g2).connect(formDst());o.start(t);o.stop(t+.32)}
