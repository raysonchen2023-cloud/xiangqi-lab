/* ================= 📜 十州棋館懸賞（W90 第一支，12/2；前綴 bty）=================
   工單 W90「長卷地圖懸賞」（開發者 11/24 選 Gemini 文案 8）：長卷上每天照日期決定性地掛 1～2 個標記，點了進特殊條件對局，贏了給修為。
   這一支的範圍（Windows Claude 1 12/2 同意）：「長卷」＝十州棋館地圖（#/jianghu，07z9b-jianghu.js 的 Jianghu），不是首頁三屏長卷。
   ① 每天 1～2 個懸賞，掛在十派山門上（照日期決定，各裝置一樣；早上 4 點換日，照 cjDay，跟常遇春一樣）：
      📜「敵派戰書」(zs)：那一派掌門狂妄，下戰書說讓你一子（掌門那一方少一隻馬或一門炮）也贏得了你。
      ☁「雲遊棋客」(yy)：一位雲遊棋客在那一派山門前擺擂懸賞：你讓掌門一子（你這一方少一隻馬或一門炮）還能贏掌門，賞你修為。
      一天兩個時，一個戰書、一個雲遊棋客，掛在不同的兩派。
   ② 跟常遇春（07sfz-secret2.js sfzCySid）當天擺陣的那一派錯開：不管玩家找到常遇春沒有，那一派當天都不掛懸賞（各裝置一樣、不看存檔）。
      跟「風向」（07z9b jhWindNow，每 4 小時照天氣換）不錯開：順風的派也可能掛懸賞。兩者不衝突——順風照它原本的規則加在掌門那一份修為上（帳號第一次贏 ×1.5、之後每派每天 +10），
      懸賞修為另外給、不乘順風倍率。
   ③ 對局：走掌門對局那條路（跟踢館令同一條：jStart("inn:"+m.id, …)），只多帶一個起始局面 lv:{fen,turn:"r"}（local.js lvStart），其他照掌門盤（強度、頭像、戰績）。
      讓子的盤面＝開局擺好，拿掉一方的一隻馬或一門炮（左右哪一隻照日期挑）。雙方將帥都在，紅先。
      限時：現有對局只有「同機雙人」（#/pvp，local.js TCS）有棋鐘，跟電腦下的盤沒有限時；快棋模式（07pm blitz）只縮動畫、電腦走快，不是限時。
      這一支不做限時（不准改 01-board.js），留到下一支。
   ④ 修為（addXP 的鍵 bty:<日>:<種類>，含日期）：每個懸賞每天各給一次；同一天同一個懸賞再贏不給，隔天的新懸賞可以再拿。只有贏才給：輸、和、中途離開（認輸、開新局被判負）都不給。
      數值：BTY_XP 戰書 30＝跟踢館令同量（掌門讓你一子，比踢館的均勢定式好下，但每天都有，不再加）；
      雲遊棋客 60＝跟常遇春破陣同量（你讓掌門一子是吃虧的局面，比較難）；一天最多 90，比常遇春滿分 80 多一點，因為要下完整盤。
   ⑤ 讓子盤不動掌門強度：掌門結算（zmGameEnd）照舊記戰績、帳號第一次贏的修為，但懸賞盤結束後把那位掌門的強度（zm.adj）還原成開局前的值，
      不然掌門讓子輸了也會被調強、你讓子輸了掌門會被調弱。
   ⑥ 不做：《雲河七星》支線短篇（另拆一支）、限時。
   存檔：store "sfzBty"＝{w:{"<日>|<種類>":時間}}（只留最近 8 筆），跟旅程走（這一檔自己補進 05b 的 JOURNEY_KEYS／JK，不改 05b-save.js）；
   zmCur 多一個 bty＝"<日>|<種類>|<派>"（這一盤是懸賞）。
   英文：這一檔的字都用 btyL(中, 英) 直接給兩種。
   接線：07z9b-jianghu.js 不改：包它的 jhKickHTML／jhKickBind（山門小卡）、Jianghu（長卷標記），07z9-school 的 zmGameEnd、zmAgainArgs 也包一層、只包一次。
   include 在 m.html 07sfz-secret2.js 後面（要在 07z9b 的踢館令、07sfz 的常遇春之後）。 */
const btyEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const btyL=(zh,en)=>btyEn()?en:zh;
const btyEsc=s=>typeof esc==="function"?esc(s):String(s);
try{if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes("m_sfzBty")){JOURNEY_KEYS.push("m_sfzBty");if(typeof JK!=="undefined"&&JK.add)JK.add("m_sfzBty")}}catch(e){}

const BTY_XP={zs:30,yy:60};
const BTY_START="rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR";   /* 跟 core.js START 一樣（測試會對） */
/* 拿掉哪一子：[子, 黑方那一側的列（紅方上下翻）, 行]：左馬、右馬、左炮、右炮 */
const BTY_PC=[["n",0,1],["n",0,7],["c",2,1],["c",2,7]];
const btyDay=t=>typeof cjDay==="function"?cjDay(t):new Date(t==null?Date.now():t).toISOString().slice(0,10);
const btyHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0};   /* FNV-1a，同 sfzHash */
const btySchIds=()=>{try{return typeof OSC!=="undefined"&&Array.isArray(OSC.SCH)?OSC.SCH.map(s=>s.id).filter(id=>typeof JH_SITE==="undefined"||JH_SITE[id]):[]}catch(e){return[]}};
const btyCySid=(day,ids)=>{try{return typeof sfzCySid==="function"?sfzCySid(day,ids)||"":""}catch(e){return""}};
/* 這一天的懸賞：只看日期字串（不看本機時區、不看存檔），各裝置一樣。回傳 [{day,sid,kind,pc,key}] */
function btyPick(day,ids,cy){day=String(day||"");ids=(ids||btySchIds()).slice();if(cy===undefined)cy=btyCySid(day,ids);
  const pool=ids.filter(x=>x!==cy),h=btyHash("w90:"+day),n=Math.min(pool.length,1+(h%2)),k0=(h>>>1)%2?"zs":"yy",out=[];
  for(let i=0;i<n;i++){const sid=pool.splice(btyHash("w90s:"+day+":"+i)%pool.length,1)[0],kind=i?(k0==="zs"?"yy":"zs"):k0;
    out.push({day,sid,kind,pc:btyHash("w90p:"+day+":"+i)%BTY_PC.length,key:day+"|"+kind})}
  return out}
const btyToday=day=>btyPick(day||btyDay());
const btyAt=(sid,day)=>btyToday(day).filter(b=>b.sid===sid);
/* 讓子盤面：從開局擺好拿掉 side 那一方的一子（pc＝BTY_PC 的編號）；拿不到回空字串 */
function btyFen(side,pc){const P=BTY_PC[pc];if(!P||(side!=="r"&&side!=="b"))return"";
  const rows=BTY_START.split("/").map(r=>{const a=[];for(const ch of r){if(/\d/.test(ch))for(let i=0;i<+ch;i++)a.push("");else a.push(ch)}return a});
  const R=side==="r"?9-P[1]:P[1],T=side==="r"?P[0].toUpperCase():P[0];if(!rows[R]||rows[R][P[2]]!==T)return"";rows[R][P[2]]="";
  return rows.map(a=>{let s="",n=0;for(const x of a){if(!x)n++;else{if(n)s+=n;n=0;s+=x}}return s+(n?n:"")}).join("/")}
/* 誰少一子：戰書＝掌門那一方；雲遊棋客＝玩家那一方 */
function btyLoser(b,m){const ms=typeof OSC!=="undefined"&&m?OSC.mside(m):"r";return b.kind==="zs"?ms:(ms==="r"?"b":"r")}
function btyArgs(b,m,rl,dx){const fen=btyFen(btyLoser(b,m),b.pc);return fen?Object.assign(zmArgs(m,rl,dx),{lv:{fen,turn:"r"}}):null}
const btyPcName=(b,side)=>{const P=BTY_PC[b.pc],hz=P&&P[0]==="n";return side==="r"?btyL(hz?"一隻傌":"一門炮",hz?"a horse":"a cannon"):btyL(hz?"一隻馬":"一門砲",hz?"a horse":"a cannon")};
/* 存檔 */
function btyGet(){let o=null;try{o=store.get("sfzBty",null)}catch(e){}const R={w:{}};if(!o||!o.w||typeof o.w!=="object")return R;
  for(const k of Object.keys(o.w))if(/^\d{4}-\d{2}-\d{2}\|(zs|yy)$/.test(k))R.w[k]=Math.max(1,+o.w[k]||1);return R}
function btySet(S){const ks=Object.keys(S.w).sort().slice(-8),w={};for(const k of ks)w[k]=S.w[k];try{store.set("sfzBty",{w})}catch(e){}}
const btyWon=(b,S)=>!!(S||btyGet()).w[b.key];
function btyParse(s){const m=/^(\d{4}-\d{2}-\d{2})\|(zs|yy)\|([a-z_]{1,24})$/.exec(String(s||""));return m?{day:m[1],kind:m[2],sid:m[3],key:m[1]+"|"+m[2]}:null}
/* 下完：只有贏、這個懸賞那一天真的有掛在這一派、還沒領過才給；回傳給了多少修為 */
function btyEnd(st,P,C){const m=typeof OSC!=="undefined"?OSC.mst(P&&P.id):null;if(!m||!C||!C.bty||C.id!==m.id||!st||!st.result)return 0;
  const b=btyParse(C.bty);if(!b||b.sid!==m.sid)return 0;const B=btyPick(b.day).find(x=>x.sid===b.sid&&x.kind===b.kind);if(!B)return 0;
  if(st.result.w!==st.human)return 0;
  const S=btyGet();if(S.w[b.key])return 0;S.w[b.key]=Date.now();btySet(S);
  const xp=BTY_XP[b.kind]||0;if(xp&&typeof addXP==="function")try{addXP(xp,b.kind==="zs"?btyL("十州戰書","Rival challenge"):btyL("雲遊棋客懸賞","Wanderer's bounty"),"bty:"+b.day+":"+b.kind,{chipDelay:1600})}catch(e){}
  if(typeof setTimeout==="function")setTimeout(()=>{try{toast(btyL(`🏮 懸賞到手！修為 +${xp}`,`🏮 Bounty claimed! +${xp} XP`))}catch(e){}},3400);
  return xp}
/* 開局 */
function btyStart(sid,kind,c0){const day=btyDay(),b=btyToday(day).find(x=>x.sid===sid&&x.kind===kind),m=b&&typeof OSC!=="undefined"?OSC.MST.find(x=>x.sid===sid):null;
  if(!b||!m||typeof zmArgs!=="function"||typeof jStart!=="function"){try{toast(btyL("這個懸賞已經換了，回十州棋館再看看。","This bounty has changed. Check the Ten Prefectures again."))}catch(e){}return null}
  const P=typeof ptyGet==="function"?ptyGet():null,c=c0||(P&&P.look);
  if(!c||!P||typeof PTY==="undefined"||!PTY.has(P,c)){toast(btyL("要先有修行角色：已加入隊伍的七星才能接懸賞","You need a training character first: only Seven Stars in your party can take a bounty"));return null}
  const rl=OSC.zmRlv(zmGet(),m),A=btyArgs(b,m,rl);if(!A)return null;
  const N={id:m.id,rl,c,bty:b.key+"|"+sid},O=store.get("zmCur",null);
  if(typeof jhRetHere==="function")jhRetHere("inn:"+m.id);
  jStart("inn:"+m.id,A,fresh=>{
    /* 12/16 W489（PA040）：開了新的一盤才寫這個懸賞的 zmCur；接回原本那一盤：那盤開局時的紀錄（O）照舊——原本就是這個懸賞的讓子盤就照樣給賞，
       原本是一般掌門盤就照樣不算懸賞；沒有原本的紀錄（舊存檔）才照以前拿掉 bty。跳視窗按取消或繼續那一盤不會回呼，zmCur 不動（07z9-school zmCurOpen 同一套） */
    try{if(fresh!==false)store.set("zmCur",N);else if(O&&O.id===N.id)store.set("zmCur",O);else{const C=Object.assign({},N);delete C.bty;store.set("zmCur",C)}}catch(e){}
    location.hash="#/journey/play";
    if(fresh)setTimeout(()=>{try{toast(kind==="zs"?btyL(`📜 ${m.nm}：「讓你一子，照樣贏你。」`,`📜 ${m.en}: "I'll spot you a piece and still win."`):btyL("☁ 雲遊棋客：「讓掌門一子還能贏，賞就是你的。」","☁ Wanderer: \"Spot the master a piece and still win, and the bounty is yours.\""))}catch(e){}},500)});
  return A}
/* 山門小卡（07z9b jhSheet）裡的一段 */
function btyHTML(sid,c){const L=btyAt(sid);if(!L.length)return"";btyCss();const S=btyGet(),m=typeof OSC!=="undefined"?OSC.MST.find(x=>x.sid===sid):null;if(!m)return"";
  const ms=OSC.mside(m),me=ms==="r"?"b":"r",mn=btyL(m.nm,m.en||m.nm);
  return`<div class="bty">${L.map(b=>{const won=btyWon(b,S),zs=b.kind==="zs",lose=btyLoser(b,m),xp=BTY_XP[b.kind];
    const h=zs?btyL(`📜 敵派戰書：掌門${mn}讓你一子`,`📜 Rival challenge: Master ${mn} spots you a piece`):btyL(`☁ 雲遊棋客擺擂：你讓掌門${mn}一子`,`☁ Wanderer's bounty: spot Master ${mn} a piece`);
    const p=zs?btyL(`「讓你${btyPcName(b,lose)}，照樣贏你。」開局時掌門少了${btyPcName(b,lose)}；你執${me==="r"?"紅":"黑"}。`,`"I'll give you ${btyPcName(b,lose)} and still win." The master starts without ${btyPcName(b,lose)}; you play ${me==="r"?"Red":"Black"}.`)
      :btyL(`雲遊棋客在山門前掛了賞：「你讓掌門${btyPcName(b,lose)}還能贏，賞就是你的。」開局時你少了${btyPcName(b,lose)}；你執${me==="r"?"紅":"黑"}。`,`A wandering player posts a bounty at the gate: "Give the master ${btyPcName(b,lose)} and still win, and it's yours." You start without ${btyPcName(b,lose)}; you play ${me==="r"?"Red":"Black"}.`);
    const lab=zs?btyL("📜 接下戰書","📜 Accept the challenge"):btyL("☁ 接下懸賞","☁ Take the bounty");
    return`<div class="bty-row${won?" won":""}"><p class="bty-h">${btyEsc(h)}</p><p class="muted">${btyEsc(p)}</p>
      <p class="muted">${btyEsc(won?btyL("今天這個懸賞你拿過了，再下只記戰績。明天會換別的懸賞。","You've claimed this bounty today; replays only count in your record. New bounties tomorrow."):btyL(`今天贏一盤修為 +${xp}（一天一次；輸、和、中途離開不給）。`,`Win once today for +${xp} XP (once a day; no reward for a loss, draw or leaving).`))}</p>
      <div class="jh-actions">${c?`<button class="btn${won?" ghost":""}" data-bty="${btyEsc(b.kind)}" data-btys="${btyEsc(sid)}" aria-label="${btyEsc(lab+btyL(`，對手掌門${mn}`,`, against Master ${mn}`))}">${btyEsc(won?btyL("再下一盤","Play again"):lab)}</button>`:`<span class="muted">${btyEsc(btyL("開始旅程、有了隊伍以後才能接懸賞。","Start a journey and form a party to take bounties."))}</span>`}</div></div>`}).join("")}</div>`}
function btyBind(box,c){if(!box||!box.querySelectorAll)return;box.querySelectorAll("[data-bty]").forEach(x=>{x.onclick=()=>{try{closeSheet()}catch(e){}btyStart(x.dataset.btys,x.dataset.bty,c)}})}
try{if(typeof jhKickHTML==="function"&&!jhKickHTML.bty){const h0=jhKickHTML;jhKickHTML=function(sid,c){let a="";try{a=btyHTML(sid,c)}catch(e){}return a+h0.apply(this,arguments)};jhKickHTML.bty=1}}catch(e){}
try{if(typeof jhKickBind==="function"&&!jhKickBind.bty){const b0=jhKickBind;jhKickBind=function(box,c){const r=b0.apply(this,arguments);try{btyBind(box,c)}catch(e){}return r};jhKickBind.bty=1}}catch(e){}
/* 掌門結算：原本的結算（含踢館令）照跑；是懸賞盤就把掌門強度還原，贏了再給懸賞修為 */
try{if(typeof zmGameEnd==="function"&&!zmGameEnd.bty){const g0=zmGameEnd;zmGameEnd=function(st,P){let C=null,z0=null;try{C=store.get("zmCur",null);z0=store.get("zm",null)}catch(e){}
    const r=g0.apply(this,arguments);
    if(r&&C&&C.bty)try{const m=OSC.mst(P&&P.id);if(m&&C.id===m.id){const prev=z0&&z0.adj?z0.adj[m.id]:undefined,z=store.get("zm",null);
      if(z&&z.adj){if(Number.isInteger(prev))z.adj[m.id]=prev;else delete z.adj[m.id];store.set("zm",z)}btyEnd(st,P,C)}}catch(e){}
    return r};zmGameEnd.bty=1}}catch(e){}
/* 開發者 12/02 選單選「懸賞盤不算第一勝」：帳號第一次贏這位掌門的 +30（07z9-school 的 OSC.zmReward，oscClaim 的 zm:<id>）只在一般掌門盤給。
   懸賞盤（zmCur 帶 bty）回 0、也不寫 claim，之後在一般掌門盤贏照樣拿得到；懸賞自己的修為另外由 btyEnd 給 */
try{if(typeof OSC!=="undefined"&&typeof OSC.zmReward==="function"&&!OSC.zmReward.bty){const w0=OSC.zmReward;OSC.zmReward=function(claim,m){try{const C=store.get("zmCur",null);if(C&&C.bty&&m&&C.id===m.id)return 0}catch(e){}return w0.apply(this,arguments)};OSC.zmReward.bty=1}}catch(e){}
/* 再下一盤：上一盤是今天的懸賞就照樣讓子；換了日子（或懸賞不在了）就照一般掌門盤 */
try{if(typeof zmAgainArgs==="function"&&!zmAgainArgs.bty){const a0=zmAgainArgs;zmAgainArgs=function(j,dx){let C=null;try{C=store.get("zmCur",null)}catch(e){}const r=a0.apply(this,arguments);
    try{const b=r&&C&&C.bty?btyParse(C.bty):null,m=b?OSC.mst(j):null;if(b&&m&&C.id===m.id&&b.sid===m.sid&&b.day===btyDay()){const B=btyToday(b.day).find(x=>x.sid===b.sid&&x.kind===b.kind),fen=B&&btyFen(btyLoser(B,m),B.pc);
      if(fen){const C2=store.get("zmCur",null);if(C2){C2.bty=C.bty;store.set("zmCur",C2)}return Object.assign(r,{lv:{fen,turn:"r"}})}}}catch(e){}return r};zmAgainArgs.bty=1}}catch(e){}
/* 長卷：掛懸賞的山門牌子上方插一個小標記（📜 戰書、☁ 雲遊棋客）；今天拿過的變灰。點牌子打開的小卡裡就有懸賞那一段 */
function btyDeco(v){const map=v&&v.querySelector&&v.querySelector(".jh-map");if(!map)return;btyCss();const L=btyToday(),S=btyGet();
  for(const sp of map.querySelectorAll(".jh-spot[data-sid]")){const mine=L.filter(b=>b.sid===sp.dataset.sid),bn=sp.querySelector(".bn"),f=bn&&bn.querySelector(".btyb");sp.classList.toggle("bty-at",!!mine.length);
    if(!mine.length){if(f)f.remove();continue}
    if(bn){let i=f;if(!i){i=document.createElement("i");i.setAttribute("aria-hidden","true");bn.append(i)}i.textContent=mine.map(b=>b.kind==="zs"?"📜":"☁").join("");i.className="btyb"+(mine.every(b=>btyWon(b,S))?" off":"")}
    if(!sp.dataset.btyAria){sp.dataset.btyAria=1;sp.setAttribute("aria-label",(sp.getAttribute("aria-label")||"")+mine.map(b=>b.kind==="zs"?btyL("，有敵派戰書",", rival challenge posted"):btyL("，有雲遊棋客懸賞",", wanderer's bounty posted")).join(""))}}}
try{if(typeof Jianghu==="function"&&!Jianghu.bty){const j0=Jianghu;Jianghu=function(v){const r=j0.apply(this,arguments);try{btyDeco(v)}catch(e){}setTimeout(()=>{try{btyDeco(v)}catch(e){}},400);return r};Jianghu.bty=1}}catch(e){}
function btyCss(){if(typeof document==="undefined"||!document||document.getElementById("btyCss"))return;const s=document.createElement("style");s.id="btyCss";s.textContent=`
.bty{margin:10px 0 4px;display:flex;flex-direction:column;gap:10px}
.bty-row{padding:10px 12px;border-radius:12px;background:#f3f0e6;border:1.5px solid #3f6b5a;color:#2b2118}
.bty-row .muted{color:#4a4a3a}
.bty-row.won{border-color:#8a7a66}
.bty-h{margin:0 0 4px;font-weight:900;color:#244a3c}
.jh-spot.bty-at .bn{position:relative}
.jh-spot .btyb{position:absolute;left:50%;top:-20px;transform:translateX(-50%);padding:1px 6px;border-radius:10px;background:#244a3c;color:#fff;font:900 13px/20px var(--serif,serif);font-style:normal;white-space:nowrap;box-shadow:0 1px 3px rgba(40,20,10,.4);pointer-events:none}
.jh-spot .btyb.off{background:#8a7a66;opacity:.8}`;document.head.append(s)}
