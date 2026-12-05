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

/* ================= 🏯 W176 實戰觸發門派絕學：第一塊＝純函式（登堂判定、十派戰術表、辨識器）=================
   規格同上第 6 節。這一段只放純函式（BEGIN osc-tac）：不碰畫面、音效、存檔、localStorage；題字卡、修為加倍、開關在之後的期別接上。
   test-w176-tactic-1205.js 用 vm 切出來跑；tools/w176-accuracy.js 拿古譜、大師對局驗準確率。前綴 tac。
   棋盤一樣是 core.js 的 90 格陣列（第 0 列＝黑方底線、大寫＝紅子）。「我方視角的橫線」：紅方底線＝0、對方底線＝9（執黑上下翻轉）。
   十派的代表戰術（棋理）：
   - 中炮門「炮鎮中宮」：中路的炮沿 e 線直進吃 e 線的卒，吃下去當場將軍。中炮的本意就是瞄中卒、壓中路。
   - 屏風馬門「雙馬護卒」：兩匹馬都護著自己 e 線的中卒（馬腳沒被塞），同時用炮吃掉已經過河的兵。屏風馬先守住中卒、再反擊。
   - 反宮馬門「馬後炮」：炮將軍，炮架是自己的馬。反宮馬講炮馬協調，馬後炮是炮馬配合的代表殺法。
   - 順炮門「重炮轟城」：炮將軍，炮架是自己的另一門炮（重炮）。兩邊都架中炮，比的是誰先把炮力疊上去。
   - 列炮門「雙車錯殺」：車將軍，另一部車在相鄰的平行線上、而且也壓在對方九宮那三條橫線（或三條直線）裡。列炮講兩翼，車從兩路夾擊。
   - 仙人指路門「兵臨城下」：過河的兵走一步將軍。仙人指路從一兵開路起手，兵最後打進九宮。
   - 飛相門「飛相擒敵」：相吃掉對方的車、馬或炮。飛相局先穩陣形，敵子攻進來就被相收下。
   - 起馬門「臥槽叫將」：馬跳到對方「臥槽」（對方第二條橫線的 c、g 線，我方視角橫線 8）將軍。起馬局的馬最後撲到臥槽。
   - 過宮炮門「沉底炮擊」：炮走到對方底線（我方視角橫線 9）將軍。過宮炮換到另一翼後橫掃，沉到底線叫將。
   - 仕角炮門「閃擊抽將」：走開的子讓出線路，後面那顆沒動的子將軍（閃將）。仕角炮「先留變化、看對手」，藏在後面的子突然發難。
   每條規則只看「這一步走完的棋盤＋這一步（含被吃的子）」，要觸發就一定是這一步造成的（將軍、吃子都是這一步走出來的）。 */
/* BEGIN osc-tac */
/* 每派 1 個代表戰術：id、題字（繁中）、一句說明、英文名、英文說明 */
const OSC_TAC={
  central:[{id:"c_zhong",nm:["炮鎮中宮","Cannon Rules the Center"],say:["中炮打掉中卒，順勢將軍。","Your central cannon takes the middle pawn with check."]}],
  screen:[{id:"s_shuang",nm:["雙馬護卒","Twin Horses Guard"],say:["雙馬護住中卒，炮打過河兵。","Both horses guard your middle pawn while a cannon takes a pawn that crossed the river."]}],
  palace_horse:[{id:"ph_mahou",nm:["馬後炮響","Horse-backed Cannon"],say:["馬當炮架，炮從馬後將軍。","Your horse screens the cannon, which checks from behind it."]}],
  same_cannon:[{id:"sc_chong",nm:["重炮轟城","Double Cannon Strike"],say:["兩門炮疊在同一路，後炮隔著前炮將軍。","Two cannons stack on one line; the rear one checks over the front one."]}],
  opposite_cannon:[{id:"oc_cuo",nm:["雙車錯殺","Twin Chariots Cross"],say:["一車將軍，另一車在旁邊一路接應。","One chariot checks while the other stands on the next line, ready to cross."]}],
  pawn:[{id:"p_cheng",nm:["兵臨城下","Pawn at the Gates"],say:["過河兵打進九宮，將軍！","A pawn that crossed the river storms the palace with check."]}],
  elephant:[{id:"e_qin",nm:["飛相擒敵","Elephant Seizes the Raider"],say:["敵子攻到眼前，被相一口收下。","An enemy chariot, horse or cannon comes close and your elephant captures it."]}],
  horse:[{id:"h_wocao",nm:["臥槽叫將","Horse in the Trough"],say:["馬撲到臥槽，叫將。","Your horse leaps into the trough square and checks."]}],
  cross_palace:[{id:"cp_chendi",nm:["沉底炮擊","Cannon on the Back Rank"],say:["炮沉到對方底線將軍。","Your cannon drops to the enemy back rank with check."]}],
  advisor_corner:[{id:"ac_shan",nm:["閃擊抽將","Discovered Check"],say:["走開一子，後面的子將軍。","Move one piece aside and the piece behind it gives check."]}]};
const TAC_F="abcdefghi";
const tacSd=p=>p?(p===p.toUpperCase()?"r":"b"):null;
/* 我方視角的橫線：紅方底線＝0、對方底線＝9 */
const tacRk=(i,side)=>side==="r"?9-(i/9|0):(i/9|0);
/* 兩格之間（同一直線或橫線）夾了幾顆子；不在同一條線回 -1 */
function tacBetween(b,i,j){const ri=i/9|0,ci=i%9,rj=j/9|0,cj=j%9;let d;if(i===j)return-1;if(ri===rj)d=cj>ci?1:-1;else if(ci===cj)d=rj>ri?9:-9;else return-1;
  let n=0;for(let k=i+d;k!==j;k+=d)if(b[k])n++;return n}
/* 第 i 格的子打不打得到第 j 格（照走法的形狀，不管 j 上是誰的子；過河兵才能橫走） */
function tacHit(b,i,j){const p=b[i];if(!p||i===j)return false;const t=p.toUpperCase(),s=tacSd(p),dr=(j/9|0)-(i/9|0),dc=j%9-i%9,ar=Math.abs(dr),ac=Math.abs(dc);
  if(t==="R")return tacBetween(b,i,j)===0;
  if(t==="C")return tacBetween(b,i,j)===1;
  if(t==="N"){if(!(ar===2&&ac===1||ar===1&&ac===2))return false;const leg=ar===2?i+dr/2*9:i+dc/2;return!b[leg]}
  if(t==="P"){const fw=s==="r"?-1:1;if(dr===fw&&dc===0)return true;return dr===0&&ac===1&&tacRk(i,s)>=5}
  if(t==="K")return ar+ac===1;
  if(t==="A")return ar===1&&ac===1;
  if(t==="B")return ar===2&&ac===2&&!b[i+dr/2*9+dc/2];
  return false}
/* side 這一方正在將軍的子（格號清單） */
function tacChecks(b,side){const k=b.indexOf(side==="r"?"k":"K");if(k<0)return[];const out=[];for(let i=0;i<90;i++)if(tacSd(b[i])===side&&tacHit(b,i,k))out.push(i);return out}
/* 從 i 往 k 走一格的方向（同一直線或橫線） */
const tacDir=(i,k)=>(i/9|0)===(k/9|0)?(k>i?1:-1):(k>i?9:-9);
/* 炮將軍時的炮架（夾在炮和將中間那一顆的格號） */
function tacScreen(b,i,k){if(tacBetween(b,i,k)<0)return-1;const d=tacDir(i,k);for(let x=i+d;x!==k;x+=d)if(b[x])return x;return-1}
/* 一手棋統一成 {f,t,cap}：可以是 uci 字串（"h2e2"）、[f,t]、[f,t,被吃的子]、或 core.js stateApply 記的 {f,t,cap} */
function tacMv(m){if(typeof m==="string"){if(m.length<4)return null;const at=s=>(9-(+s[1]))*9+TAC_F.indexOf(s[0]),f=at(m.slice(0,2)),t=at(m.slice(2,4));return f>=0&&t>=0&&f<90&&t<90&&TAC_F.includes(m[0])&&TAC_F.includes(m[2])?{f,t,cap:null}:null}
  if(Array.isArray(m))return m.length>=2&&Number.isInteger(m[0])&&Number.isInteger(m[1])?{f:m[0],t:m[1],cap:m[2]||null}:null;
  if(m&&typeof m==="object"&&Number.isInteger(m.f)&&Number.isInteger(m.t))return{f:m.f,t:m.t,cap:m.cap||null};
  return null}
/* 炮將軍、炮架是我方的 P（馬或炮），而且這一步走的是那門炮或那個炮架 */
const tacCanScr=(x,P)=>x.chk.some(i=>{if(x.b[i].toUpperCase()!=="C")return false;const s=tacScreen(x.b,i,x.k);return s>=0&&x.b[s]===(x.side==="r"?P:P.toLowerCase())&&(x.t===i||x.t===s)});
/* 各戰術的判定。x＝{b 走完的棋盤, pv 走之前的棋盤, f, t, p 走的子（大寫）, cap 被吃的子（大寫或 null）, side, k 對方將帥的格, chk 正在將軍的子} */
const TAC_RULE={
  /* 中路的炮沿 e 線直進，吃 e 線的卒，走完當場將軍（將軍的子就是這門炮）；從旁邊橫著平到中路吃卒的不算（那不是中炮） */
  c_zhong:x=>x.p==="C"&&x.cap==="P"&&x.f%9===4&&x.t%9===4&&x.chk.includes(x.t),
  /* 炮吃已經過河的兵（被吃的兵在我方這半邊）；兩匹馬都在，都護著我方 e 線上的中卒 */
  s_shuang:x=>{if(x.p!=="C"||x.cap!=="P"||tacRk(x.t,x.side)>4)return false;const N=x.side==="r"?"N":"n",P=x.side==="r"?"P":"p",ns=[];
    for(let i=0;i<90;i++)if(x.b[i]===N)ns.push(i);if(ns.length!==2)return false;
    for(let i=4;i<90;i+=9)if(x.b[i]===P&&ns.every(n=>tacHit(x.b,n,i)))return true;return false},
  /* 馬後炮：炮將軍，炮架是我方的馬 */
  ph_mahou:x=>tacCanScr(x,"N"),
  /* 重炮：炮將軍，炮架是我方的另一門炮 */
  sc_chong:x=>tacCanScr(x,"C"),
  /* 走的車將軍；另一部車在相鄰的平行線上（將軍走橫線，另一車在隔壁橫線；走直線就在隔壁直線），兩部車都壓在對方九宮的範圍裡（橫線 7～9，或直線 d～f） */
  oc_cuo:x=>{if(x.p!=="R"||!x.chk.includes(x.t))return false;const R=x.side==="r"?"R":"r",row=i=>i/9|0,col=i=>i%9,o=[];for(let i=0;i<90;i++)if(x.b[i]===R&&i!==x.t)o.push(i);
    if(row(x.t)===row(x.k))return tacRk(x.t,x.side)>=7&&o.some(j=>Math.abs(row(j)-row(x.t))===1&&tacRk(j,x.side)>=7);
    return col(x.t)>=3&&col(x.t)<=5&&o.some(j=>Math.abs(col(j)-col(x.t))===1&&col(j)>=3&&col(j)<=5)},
  /* 過河兵走一步就將軍 */
  p_cheng:x=>x.p==="P"&&tacRk(x.t,x.side)>=5&&x.chk.includes(x.t),
  /* 相吃對方的車、馬、炮 */
  e_qin:x=>x.p==="B"&&(x.cap==="R"||x.cap==="N"||x.cap==="C"),
  /* 馬跳到臥槽（我方視角橫線 8 的 c、g 線）將軍 */
  h_wocao:x=>x.p==="N"&&tacRk(x.t,x.side)===8&&(x.t%9===2||x.t%9===6)&&x.chk.includes(x.t),
  /* 炮走到對方底線（我方視角橫線 9）將軍 */
  cp_chendi:x=>x.p==="C"&&tacRk(x.t,x.side)===9&&x.chk.includes(x.t),
  /* 閃將：將軍的是沒動的子，走之前它沒在將軍，而且這一步走開的子原本就擋在它和將帥中間 */
  ac_shan:x=>x.chk.some(i=>{if(i===x.t||tacHit(x.pv,i,x.k)||tacBetween(x.pv,i,x.k)<0)return false;const d=tacDir(i,x.k);for(let y=i+d;y!==x.k;y+=d)if(y===x.f)return true;return false})};
/* 這一步有沒有使出 sid 派的戰術：board＝走完的棋盤、hist＝走過的著法（最後一手＝這一步，要是 side 走的；吃子時要帶被吃的子，
   字串著法沒帶被吃的子就當沒吃）、side＝"r"／"b"、sid＝門派。回傳觸發的戰術 id，沒有回 null */
function tacFind(board,hist,side,sid){const T=OSC_TAC[sid];if(!T||!Array.isArray(board)||board.length!==90||(side!=="r"&&side!=="b")||!Array.isArray(hist)||!hist.length)return null;
  const m=tacMv(hist[hist.length-1]);if(!m||m.f===m.t||tacSd(board[m.t])!==side||board[m.f])return null;
  const k=board.indexOf(side==="r"?"k":"K");if(k<0)return null;
  const cap=m.cap&&tacSd(m.cap)!==side?m.cap:null,pv=board.slice();pv[m.f]=board[m.t];pv[m.t]=cap;
  const x={b:board,pv,f:m.f,t:m.t,p:board[m.t].toUpperCase(),cap:cap?cap.toUpperCase():null,side,k,chk:tacChecks(board,side)};
  for(const a of T)if(TAC_RULE[a.id]&&TAC_RULE[a.id](x))return a.id;
  return null}
/* 這位角色在 sid 派有沒有「登堂」：門派修行第一階段（第 1～6 課）全部通過＝完成入門（規格選擇 6）。
   osc＝oscGet() 的存檔（{v, m:{角色:{act, s:{派:{g, l:{派_01:{p}…}}}}}}）、c＝角色（不給就看任何一位角色）。
   完成入門時存檔會記 g（07z9-school.js 的 finish）；舊存檔沒有 g、但 6 課都有 p 也算 */
function oscDengtang(osc,sid,c){if(!osc||typeof osc!=="object"||!osc.m||typeof osc.m!=="object"||typeof sid!=="string")return false;
  const one=M=>{const S=M&&M.s&&M.s[sid];if(!S||typeof S!=="object")return false;if(+S.g)return true;const L=S.l||{};
    for(let n=1;n<=6;n++){const r=L[sid+"_0"+n];if(!r||!+r.p)return false}return true};
  return c?one(osc.m[c]):Object.keys(osc.m).some(k=>one(osc.m[k]))}
/* END osc-tac */
/* BEGIN osc-tac-ui */
/* W176 第 5 期畫面（規格第 6 節；開發者選：登堂＝門派修行入門六課通過、加倍每派每天 1 次）：
   實戰裡自己剛走的那一步使出本派戰術 → 水墨題字卡＋報讀；這盤結算時修為再加一份（×2）。
   範圍跟陣法連線一樣（formCtx：挑戰電腦、旅程對局；錯棋重練、盲棋不算）；要先登堂；一盤最多觸發一次。
   觸發記在存檔 tacHit（關掉 App 再回來，結算照樣加倍）；每派哪天加倍過記在 tacDay */
let TACS=null;
function tacTick(st,mode){try{const ctx=formCtx(st,mode);if(!ctx||!st.id||st.result)return null;
  const n=st.moves.length,key=st.id+"|"+ctx.sid;
  if(!TACS||TACS.key!==key){const h=store.get("tacHit",null);TACS={key,n,hit:h&&h.id===st.id?h:null}}   /* 剛進這盤（接續存檔）：已經走過的步不回頭判 */
  const pb=TACS.pb,pn=TACS.n;TACS.pb=Array.isArray(st.board)?st.board.slice():null;   /* #566 預驗：實戰的走子紀錄（referee moveOut）不帶 cap，被吃的子要從上一次看到的棋盤推；只有剛好差一步時才推，隔了好幾步的舊棋盤會推錯 */
  if(TACS.hit||n<=TACS.n){TACS.n=n;return TACS.hit}
  TACS.n=n;const last=st.moves[n-1];if(!last||last.by!==ctx.side)return null;
  const c=ptyLook();if(!oscDengtang(oscGet(),ctx.sid,c))return null;
  let hist=st.moves;const lm=tacMv(last);
  if(lm&&!lm.cap&&n===pn+1&&Array.isArray(pb)&&pb.length===90&&pb[lm.t]&&tacSd(pb[lm.t])!==ctx.side)hist=st.moves.slice(0,-1).concat([{f:lm.f,t:lm.t,cap:pb[lm.t]}]);
  const id=tacFind(st.board,hist,ctx.side,ctx.sid);if(!id)return null;
  const T=(OSC_TAC[ctx.sid]||[]).find(x=>x.id===id);if(!T)return null;
  const day=localDay(),dbl=store.get("tacDay",{})[ctx.sid]!==day;
  TACS.hit={id:st.id,sid:ctx.sid,tac:id,dbl,day};store.set("tacHit",TACS.hit);
  tacCard(T,dbl);return TACS.hit}catch(e){return null}}
/* 結算：在結果視窗算「這盤修為 +多少」之前呼叫，xp0＝這盤結算前的修為；回傳加倍多給的修為（沒加倍回 0） */
function tacGameEnd(st,xp0){try{if(!st||!st.id)return 0;const h=store.get("tacHit",null);if(!h||h.id!==st.id||h.done)return 0;
  h.done=1;store.set("tacHit",h);
  const D=store.get("tacDay",{}),day=localDay();if(D[h.sid]===day)return 0;
  const g=store.get("xp",0)-xp0;if(g<=0)return 0;
  D[h.sid]=day;store.set("tacDay",D);addXP(g,"絕學加倍","tac|"+st.id);return g}catch(e){return 0}}
function tacCard(T,dbl){const en=formEn(),i=en?1:0,nm=T.nm[i],say=T.say[i];
  try{axSay((en?"Signature move: ":"使出絕學：")+nm+(en?". ":"。")+say+(dbl?(en?" Growth doubled this game.":"這盤修為加倍。"):""))}catch(e){}
  tacCss();const old=document.getElementById("tacCard");if(old)old.remove();
  const d=document.createElement("div");d.id="tacCard";d.setAttribute("aria-hidden","true");if(en)d.classList.add("en");if(formRm())d.classList.add("rm");
  const mk=(c,t)=>{const e=document.createElement("div");e.className=c;e.textContent=t;d.append(e)};
  mk("tc-seal",en?"Signature":"絕學");mk("tc-nm",nm);mk("tc-say",say);if(dbl)mk("tc-x2",en?"Growth ×2 this game":"本盤修為 ×2");
  d.addEventListener("click",()=>d.remove());document.body.append(d);
  setTimeout(()=>{if(d.isConnected){d.classList.add("out");setTimeout(()=>d.remove(),450)}},2800);
  try{formSnd("form")}catch(e){}}
function tacCss(){if(document.getElementById("tacCss"))return;const s=document.createElement("style");s.id="tacCss";
  s.textContent=`#tacCard{position:fixed;left:50%;top:30%;transform:translate(-50%,-50%);z-index:9000;min-width:220px;max-width:86vw;padding:16px 26px 16px;box-sizing:border-box;
background:radial-gradient(ellipse at 50% 40%,#FBF6E9 0%,#F1E6CC 70%,#E3D3AE 100%);border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.35);text-align:center;color:#1E1A16;
font-family:"Kaiti TC","STKaiti","BiauKai","DFKai-SB",serif;animation:tcIn .5s ease-out both}
#tacCard.out{animation:tcOut .45s ease-in forwards}#tacCard.rm{animation:none}#tacCard.rm.out{animation:none;opacity:0}
#tacCard .tc-seal{display:inline-block;padding:2px 8px;border:2px solid #B3261E;color:#B3261E;font-size:13px;letter-spacing:2px;transform:rotate(-4deg);margin-bottom:6px}
#tacCard .tc-nm{font-size:40px;letter-spacing:8px;line-height:1.2;text-shadow:0 0 1px #000}
#tacCard.en .tc-nm{font-size:26px;letter-spacing:1px}
#tacCard .tc-say{font-size:15px;margin-top:6px;opacity:.85}
#tacCard .tc-x2{margin-top:8px;font-size:15px;font-weight:700;color:#8A5A00}
@keyframes tcIn{from{opacity:0;transform:translate(-50%,-46%) scale(.96)}to{opacity:1;transform:translate(-50%,-50%)}}
@keyframes tcOut{to{opacity:0;transform:translate(-50%,-54%)}}`;document.head.append(s)}
/* END osc-tac-ui */
