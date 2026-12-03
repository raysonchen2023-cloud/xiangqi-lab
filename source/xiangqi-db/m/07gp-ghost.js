/* ================= 📜 古譜顯靈（W167 第一支，12/02；前綴 gp）=================
   工單：開局前 12 步比對古譜變例，吻合時浮出書頁、古名和一句介紹，下完這盤沒輸就收進「古譜收藏」（Gemini 對局臨場感文案，開發者 11/26 選單選中）。
   W290（12/02）：三本古譜的評註欄是現代網友加注、授權不明，已經清空。這一檔**不讀、不用、不改寫**那一欄的任何內容；
   畫面上的字只有兩種：古譜本身的局名（title），和下面 GP_BOOKS 裡我們自己寫、有出處的一句書介紹。
   資料：data/juzhongmi.json、data/meihuapu.json、data/kaiju.json（不改 data/），只收「起始盤面＝標準開局」而且主變從第 1 手開始的局；
   著法用座標（[起點, 落點]，跟對局存檔同一套 0～89 編號）比，不用中文記法。第一次用到時載入三本、建一次索引（每局主變前 6～12 手的每一段前綴 → 那一局）。
   什麼時候比：只在挑戰電腦、快速對局（kind＝cpu、玩家執紅、從標準開局開始）；殘局、古戰場、石桌往事、擂台、讓子盤（自訂起始盤）、塔防、線上對戰都不比。
   什麼時候顯靈：雙方合計第 6 手以後、第 12 手為止，跟某局主變一路吻合；等到「這一手走偏了」「已經吻合到第 12 手」或「這盤下完了」才顯靈一次，
     挑吻合最長的那一局；一樣長時照書序《橘中秘》→《梅花譜》→ 古典開局譜，再照局號小的。中途走偏（吻合不到 6 手）就不再顯靈。
   接線：08b-cpugame.js 每次畫面更新都用 typeof 叫 07m4-resume.js 的 rsTouch(s)（只有挑戰電腦這一頁會叫）。這一檔包 rsTouch 一層、只包一次，不改 08b、07m4、01-board。
   我的角色頁（07-legend.js Me）也包一層，在最後加一格「📜 古譜顯靈 n／N」，點了列出收到的局，點一局到棋譜庫（#/db/<書>/<局>）看那一局。
   存檔：store "gpSeen"＝{"<書>:<局 id>": 收進來的時間}（跟旅程走，自己補進 05b-save.js 的 JOURNEY_KEYS／JK）；store "gpRun"＝這一盤顯靈到哪（只記目前這一盤，不跟旅程）。
   「走完正著才收」先簡化成「這盤沒輸（贏或和）」；不給修為。
   設定「快棋模式（動畫縮到最短）」或「專注棋盤模式（只留平面棋盤）」打開時，只出一行吐司。旁白一律念「古譜顯靈：《書名》局名」。
   include 在 m.html 10b-libmap.js 後面（要在 07m4-resume rsTouch、07-legend Me、07z4-studymap 包過的 Me 之後）。 */
const gpEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";
const gpL=(zh,en)=>gpEn()?en:zh;
const gpEsc=s=>typeof esc==="function"?esc(s):String(s);
try{if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes("m_gpSeen")){JOURNEY_KEYS.push("m_gpSeen");if(typeof JK!=="undefined"&&JK.add)JK.add("m_gpSeen")}}catch(e){}

/* 三本書（書序就是同長時的優先順序）。d＝我們自己寫的一句介紹（中、英），出處寫在 src，跟 data/docs/credits.md、history.md 的說法一致。
   kaiju.json 其實是十種明清開局譜的合集（自出洞來無敵手、金鵬十八變、韜略元機……，每局的 part 是哪一種），書名照棋譜庫寫「古典開局譜」，介紹後面補「這一局出自〈part〉」 */
const GP_BOOKS=[
  {k:"juzhongmi",zh:"橘中秘",en:"Juzhong Mi",d:["明代朱晉楨所編的象棋古譜，分全局、殘局兩部分。","A Ming-dynasty xiangqi manual compiled by Zhu Jinzhen, in full-game and endgame sections."],
    src:"維基百科「橘中秘」（作者朱晉楨）；data/docs/history.md 第一節第 12 站；全局、殘局兩部分照 data/juzhongmi.json 的 part 欄。不寫成書年份（1632 年出處待查，history.md S9）"},
  {k:"meihuapu",zh:"梅花譜",en:"Meihua Pu",d:["清代王再越所著，專講屏風馬破當頭炮；原書年代不可考，清代多以手抄本流傳。","By Wang Zaiyue of the Qing dynasty, devoted to the Screen Horses defense against the Central Cannon; its date is unknown and it long circulated in hand copies."],
    src:"維基百科「梅花譜」（條目自己註明缺參考來源）；data/docs/history.md 第一節第 13 站"},
  {k:"kaiju",zh:"古典開局譜",en:"Classical opening manuals",d:["明清開局全局譜的合集，多為手抄本，部分作者、年代待考。","A collection of Ming and Qing opening manuals, mostly hand copies; some authors and dates are still unverified."],
    src:"data/kaiju.json 的 book 欄；data/docs/credits.md 古譜一節；data/docs/history.md 第五節"}];
const GP_MIN=6,GP_MAX=12;
const gpKey=mv=>mv.map(m=>m[0]+"-"+m[1]).join(",");
const gpStdBoard=b=>Array.isArray(b)&&b.length===90&&b.join(",")===GP_STD;
const GP_STD=(()=>{const a=[];for(const r of "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR".split("/"))for(const c of r){if(c>="1"&&c<="9")for(let i=0;i<+c;i++)a.push("");else a.push(c)}return a.join(",")})();   /* 標準開局盤面（上黑下紅，跟 data/*.json 的 board 同一個排法） */
/* 建索引：books＝[[書的 json, 書序], …]。每一局只取 id、no、title、part 和主變前 12 手（其他欄位一概不收）。
   P：「前 k 手（6≤k≤12）的著法」→ 第一個吻合的局（照書序、局號排好再放，先放的優先）；N：收了幾局 */
function gpBuild(books){const E=[],P=new Map();
  (books||[]).forEach((J,bi)=>{const B=GP_BOOKS[bi];if(!B||!J||!Array.isArray(J.items))return;
    const L=J.items.filter(x=>x&&gpStdBoard(x.board)&&Array.isArray(x.lines)).map(x=>{const m=x.lines.find(l=>l&&l.parent==null);
      return m&&m.start===1&&Array.isArray(m.moves)&&m.moves.length>=GP_MIN?{b:bi,id:String(x.id),no:+x.no||0,title:String(x.title||x.name||""),part:String(x.part||""),mv:m.moves.slice(0,GP_MAX).map(a=>[+a[0],+a[1]])}:null}).filter(Boolean);
    L.sort((a,b)=>a.no-b.no||(a.id<b.id?-1:a.id>b.id?1:0));for(const e of L)E.push(e)});
  for(const e of E)for(let k=GP_MIN;k<=e.mv.length;k++){const s=gpKey(e.mv.slice(0,k));if(!P.has(s))P.set(s,e)}
  return{P,N:E.length,E}}
/* 吻合最長：從 min(手數, 12) 往下找到 6，第一個查得到的就是最長的 */
function gpMatch(I,mv){if(!I||!Array.isArray(mv))return null;for(let k=Math.min(GP_MAX,mv.length);k>=GP_MIN;k--){const e=I.P.get(gpKey(mv.slice(0,k)));if(e)return{k,e}}return null}
let GP_IDX=null,GP_LOADING=null;
function gpLoad(){if(GP_IDX)return Promise.resolve(GP_IDX);if(GP_LOADING)return GP_LOADING;
  if(typeof fetch!=="function")return Promise.resolve(null);
  GP_LOADING=Promise.all(GP_BOOKS.map(B=>fetch("data/"+B.k+".json").then(r=>r.ok?r.json():null).catch(()=>null))).then(js=>{GP_LOADING=null;if(js.every(j=>!j))return null;GP_IDX=gpBuild(js);return GP_IDX});
  return GP_LOADING}
/* 這一盤能不能比：挑戰電腦／快速對局、玩家執紅、標準開局（沒有自訂起始盤）、不是線上、不是練習、不是塔防 */
function gpOk(s){if(!s||!s.id||s.net||s.practice||s.td||s.start||s.journey||s.arena)return false;if((s.startTurn||"r")!=="r")return false;
  const k=s.kind||"cpu";return k==="cpu"&&s.human==="r"&&Array.isArray(s.moves)}
const gpMoves=s=>(s.moves||[]).map(m=>Array.isArray(m)?[+m[0],+m[1]]:[+m.f,+m.t]);
/* 要不要現在顯靈：回 {k,e} 或 null（純判斷，不碰存檔） */
function gpDecide(s,I){if(!gpOk(s)||!I)return null;const mv=gpMoves(s),n=mv.length;if(n<GP_MIN)return null;
  const m=gpMatch(I,mv);if(!m)return null;
  if(n>m.k+2)return null;   /* 比完那一手早就過了（例如第 15 手才第一次看到這盤）：第 12 手以後不再比 */
  if(m.k>=GP_MAX||n>m.k||s.result)return m;
  return null}
const gpRunGet=()=>{let r=null;try{r=store.get("gpRun",null)}catch(e){}return r&&typeof r==="object"?r:{}};
const gpRunSet=r=>{try{store.set("gpRun",r)}catch(e){}};
function gpSeen(){let o=null;try{o=store.get("gpSeen",null)}catch(e){}return o&&typeof o==="object"&&!Array.isArray(o)?o:{}}
const gpId=e=>GP_BOOKS[e.b].k+":"+e.id;
function gpFind(id){if(!GP_IDX)return null;return GP_IDX.E.find(e=>gpId(e)===id)||null}
/* 書名（含《》）、局名、一句介紹 */
function gpBook(e){const B=GP_BOOKS[e.b];return gpEn()?B.en:B.zh}
function gpTitle(e){if(!gpEn())return e.title;try{return typeof tmxT==="function"?tmxT(e.title):e.title}catch(x){return e.title}}
function gpIntro(e){const B=GP_BOOKS[e.b];let s=gpEn()?B.d[1]:B.d[0];if(B.k==="kaiju"&&e.part)s+=gpEn()?` This game is from ${e.part}.`:`這一局出自〈${e.part}〉。`;return s}
const gpSayText=e=>gpL(`古譜顯靈：《${gpBook(e)}》${e.title}`,`Classic opening revealed: ${gpBook(e)}, ${gpTitle(e)}`);
/* 每次對局頁畫面更新（包在 rsTouch 外面）：先看要不要顯靈，再看下完沒、要不要收 */
function gpTick(s){if(!gpOk(s))return;if(!GP_IDX){gpLoad();return}
  let R=gpRunGet();if(R.g!==s.id){R={g:s.id,e:"",k:0,c:0};gpRunSet(R)}
  if(!R.e){const m=gpDecide(s,GP_IDX);if(m){R.e=gpId(m.e);R.k=m.k;gpRunSet(R);try{gpShow(m.e)}catch(x){}}}
  if(s.result&&R.e&&!R.c){R.c=1;gpRunSet(R);const lost=!!(s.result.w&&s.result.w!==s.human);
    if(!lost){const S=gpSeen();if(!S[R.e]){S[R.e]=Date.now();try{store.set("gpSeen",S)}catch(x){}const e=gpFind(R.e);if(e&&typeof toast==="function")toast(gpL(`📜 收進古譜收藏：《${gpBook(e)}》${e.title}`,`📜 Added to your classic openings: ${gpBook(e)}`))}}}}
try{if(typeof rsTouch==="function"&&!rsTouch.gp){const r0=rsTouch;rsTouch=function(s){const r=r0.apply(this,arguments);try{gpTick(s)}catch(e){}return r};rsTouch.gp=1}}catch(e){}

/* ---------- 顯靈的書頁 ---------- */
const gpLite=()=>{try{return(typeof blzOn==="function"&&blzOn())||(typeof focusOn==="function"&&focusOn())}catch(e){return false}};
/* 放哪裡（照 01-board sndPillAt 的避讓做法）：候選位置依序是 ①棋盤左邊空白 ②棋盤右邊空白 ③工具列正上方 ④右下角 ⑤著法條左下角（避開小帥） ⑥工具列正下方 ⑦對手資訊列上；
   先找完全不碰頂欄、雙方資訊、棋盤、狀態列、著法條、工具列、小帥的；沒有就放寬成可以蓋著法條的空白處（不碰雙方資訊）；再沒有就放寬成可以蓋雙方資訊列；
   棋盤、狀態列、工具列（主要按鈕）一律不蓋，都找不到就回 null（gpShow 改橫書扁頁或吐司）。書頁本身不接手指（pointer-events:none），點畫面任何地方就收，點的那一下照樣傳給棋盤 */
function gpPlace(p){const vw=innerWidth,vh=innerHeight,r=p.getBoundingClientRect(),w=r.width,h=r.height;if(!w||!h)return;
  const R=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();return b.width>1&&b.height>1?b:null};
  const Q=L=>L.map(R).filter(Boolean),CORE=["#topbar","#bbox","#stat","#acts"],T1=Q(CORE.concat(["#pTop","#pBot","#strip",".evline",".xqbot"])),T2=Q(CORE.concat(["#pTop","#pBot",".evline",".xqbot"])),T3=Q(CORE);
  const Bx=R("#bbox"),A=R("#acts"),T=R("#pTop"),St=R("#strip"),C=[];
  if(Bx)C.push([Bx.left-w-8,Bx.top+8],[Bx.right+8,Bx.top+8]);if(A)C.push([A.left+A.width/2-w/2,A.top-h-8]);C.push([vw-w-12,vh-h-12]);if(St)C.push([St.left+8,St.bottom-h-8]);if(A)C.push([A.left+A.width/2-w/2,A.bottom+8]);if(T)C.push([T.right-w-8,T.top],[T.left+8,T.top]);
  const inV=([x,y])=>x>=4&&y>=4&&x+w<=vw-4&&y+h<=vh-4,hit=(L,[x,y])=>L.some(q=>y<q.bottom&&y+h>q.top&&x<q.right&&x+w>q.left);
  const pick=[T1,T2,T3].reduce((got,L)=>got||C.find(c=>inV(c)&&!hit(L,c)),null);
  if(pick){p.style.left=Math.round(pick[0])+"px";p.style.top=Math.round(pick[1])+"px"}return pick}
function gpShow(e){const say=gpSayText(e);try{if(typeof axSay==="function")axSay(say)}catch(x){}
  if(gpLite()||typeof document==="undefined"||!document.body){if(typeof toast==="function")toast("📜 "+say);return}
  gpCss();document.querySelectorAll(".gp-page").forEach(x=>x.remove());
  const p=document.createElement("div");p.className="gp-page"+(gpEn()?" en":"");p.setAttribute("aria-hidden","true");p.dataset.nomvt="1";
  p.innerHTML=`<div class="gp-h">${gpEsc(gpL("📜 古譜顯靈","📜 Classic revealed"))}</div><div class="gp-t">《${gpEsc(gpBook(e))}》・${gpEsc(gpTitle(e))}</div><div class="gp-d">${gpEsc(gpIntro(e))}</div>`;
  document.body.append(p);
  /* 直式手機放不下直書的那一頁（不蓋棋盤、狀態列、工具列就沒地方）：改成橫書扁頁再找一次；還是放不下，就只出一行吐司 */
  if(!gpPlace(p)){p.classList.add("flat");if(!gpPlace(p)){p.remove();if(typeof toast==="function")toast("📜 "+say);return null}}
  let t=0;const kill=()=>{clearTimeout(t);removeEventListener("pointerdown",kill,true);removeEventListener("hashchange",kill);p.classList.add("out");setTimeout(()=>p.remove(),400)};
  t=setTimeout(kill,3000);addEventListener("hashchange",kill);setTimeout(()=>{if(p.isConnected)addEventListener("pointerdown",kill,true)},60);return p}
function gpCss(){if(typeof document==="undefined"||document.getElementById("gpCss"))return;const s=document.createElement("style");s.id="gpCss";s.textContent=`
.gp-page{position:fixed;z-index:50;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:min(190px,calc(100vw - 16px));box-sizing:border-box;padding:10px 12px;border-radius:6px;
  background:rgba(250,243,225,.86);color:#3a2618;border:1px solid rgba(139,94,52,.55);box-shadow:0 6px 18px rgba(0,0,0,.18);animation:gpIn .45s ease-out;transition:opacity .4s}
.gp-page.out{opacity:0}
.gp-h{font-size:12px;color:#8a3b12;font-weight:700;letter-spacing:.1em}
.gp-t{writing-mode:vertical-rl;max-height:150px;font-size:15px;font-weight:800;line-height:1.5;letter-spacing:.06em;color:#2b1d12}
.gp-page.en .gp-t,.gp-page.flat .gp-t{writing-mode:horizontal-tb;max-height:none;font-size:14.5px;text-align:center}
.gp-page.flat{max-width:min(360px,calc(100vw - 16px));gap:3px;padding:7px 12px}
.gp-d{font-size:12px;line-height:1.55;color:#5c4a32;text-align:left}
@keyframes gpIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.gp-page{animation:none}}
.gp-me{display:flex;align-items:center;gap:10px;width:100%;padding:0;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
.gp-me .gp-ic{font-size:26px}`;document.head.append(s)}

/* ---------- 我的角色：古譜收藏 ---------- */
function gpMeCard(){gpCss();const d=document.createElement("div");d.className="card gp-card";const n=Object.keys(gpSeen()).length;
  const cnt=()=>`${n}／${GP_IDX?GP_IDX.N:"…"}`;
  d.innerHTML=`<button class="gp-me" id="gpMe"><span class="gp-ic">📜</span><span style="flex:1;min-width:0"><b>${gpEsc(gpL("古譜顯靈","Classic openings"))} <span id="gpMeN">${cnt()}</span></b><br><span class="muted" style="font-size:13px">${gpEsc(gpL("挑戰電腦、快速對局照古譜走滿 6 手會顯靈；那盤沒輸就收進來","Follow a classic manual for 6+ moves against the computer to reveal it; don't lose that game to collect it"))}</span></span><span class="muted">›</span></button>`;
  if(!GP_IDX)gpLoad().then(()=>{const x=d.querySelector("#gpMeN");if(x)x.textContent=cnt()}).catch(()=>{});
  d.querySelector("#gpMe").onclick=()=>{try{vibrate(5)}catch(e){}gpSheet()};return d}
function gpSheet(){const go=()=>{const S=gpSeen(),ids=Object.keys(S).sort((a,b)=>S[b]-S[a]);
  sheet(gpL(`📜 古譜顯靈（${ids.length}／${GP_IDX?GP_IDX.N:"…"}）`,`📜 Classic openings (${ids.length}/${GP_IDX?GP_IDX.N:"…"})`),b=>{
    if(!ids.length){b.innerHTML=`<p class="muted" style="text-align:center;line-height:1.7">${gpEsc(gpL("還沒有。挑戰電腦或快速對局時，開局照古譜走，第 6 手以後就會顯靈。","None yet. Play a classic opening against the computer; it reveals itself after move 6."))}</p>`;return}
    b.innerHTML=`<div class="items" style="padding:0">${ids.map(id=>{const e=gpFind(id);if(!e)return"";return`<button class="item" data-gp="${gpEsc(id)}"><span class="lb">📜</span><span class="tx"><b style="white-space:normal">${gpEsc(gpTitle(e))}</b><span>《${gpEsc(gpBook(e))}》${e.part&&GP_BOOKS[e.b].k==="kaiju"?"・"+gpEsc(e.part):""}</span></span><span class="muted">›</span></button>`}).join("")}</div>`;
    b.querySelectorAll("[data-gp]").forEach(x=>x.onclick=()=>{const e=gpFind(x.dataset.gp);if(!e)return;try{closeSheet()}catch(z){}location.hash=`#/db/${encodeURIComponent(GP_BOOKS[e.b].k)}/${encodeURIComponent(e.id)}`})})};
  if(GP_IDX)go();else gpLoad().then(go).catch(go)}
try{if(typeof Me==="function"&&!Me.gp){const m0=Me;Me=function(v){const r=m0.apply(this,arguments);try{const pad=v&&v.querySelector&&v.querySelector(".pad");if(pad&&!pad.querySelector(".gp-card"))pad.append(gpMeCard())}catch(e){}return r};Me.gp=1}}catch(e){}
