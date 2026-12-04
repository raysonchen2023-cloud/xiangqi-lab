/* ================= 🏛 門派庫房＋拜訪別派名帖（W98b，W98 ③④，12/05；前綴 vt）=================
   開發者 12/05 07:44 選單（iMac Claude 2 那邊）：
     1. 庫房外觀先用現有素材，0 張新圖：十派各一組「程式畫的棋盤配色」，加 W87 已上 CDN 的第三層 10 件收藏品擺進櫃裡。
     2. 不開放換棋子，只換棋盤（維持 11/6「棋子樣式不給玩家選」、12/02 W173 的決定）。
     3. 名帖：用門派貢獻換名帖，到別派換一句「客座指點」，加一個拜帖印記。不鎖住現有開放的別派迷宮、掌門挑戰。
     4. 名帖的圖共用 data/rostermap/mf_card.webp（483×720 紅紙底），字由程式疊上去。
   入口：掌門小卡（07z9b jhSheet）裡 07z9r 的「門派貢獻」那一段正下方，多一段：🏛 庫房、拿著名帖時多一顆「📜 遞上名帖」。
     包 jhKickHTML／jhKickBind 一層（跟 07z9r-rank.js 同樣的包法，只包一次）；不動 JhHall、jhMzHall、zmStart、jhSheet，所以不鎖任何現有入口。
   棋盤配色：VT_PAL 十派各一組（底色、格線照 07z9b jhCol 的門派代表色調淡、調深算出來，寫死成色碼）。
     執行期把「已解鎖」的那幾組照 BOARD_THEMES 的格式 push 進去（key＝vt_<派>），外觀頁的棋盤風格就列得到、選得到；
     「換上」＝store boardTheme 設成 vt_<派>（跟外觀頁按下去一樣），另記 vtUse。沒解鎖的不 push，外觀頁看不到也選不到。不改 01-board.js。
   扣貢獻：照 07z9r 總帳（rkBal＝各層迷宮存檔的 gong 加總），扣之前先叫 rkGot 補好累計起始值，再從第一層往後扣（跟 07sgbr-borrow.js sgbrSpend 同一套）。
     所以累計（rkEarned）不變、spent 照多，升階只看累計、存的最高階也不會降。
   價格（常數，開發者可以直接改這兩行）：VT_COST_BOARD 3 點、VT_COST_CARD 2 點。估法見下方常數旁的註解。
   存檔鍵 vtOwn（已解鎖配色 {派:時間}）、vtUse（庫房最後換上的派）、vtSeal（拜帖印記 {派:第一次拜訪時間}）、vtCard（手上的名帖 {from,to,t}）、
     vtTip（每派下一次給第幾句指點）跟著存檔格走：自己補進 05b 的 JOURNEY_KEYS／JK（不改 05b-save.js）。
   英文：這一檔的字都用 vtL(中, 英) 直接給兩種；外觀頁列的配色名稱登記進 07i18n 的 I18N_EN（07i18n 比這一檔晚載入，等載完再登記）。
   不改 07z9m-*.js、07z9-school.js、07z9b-jianghu.js、01-board.js、05b-save.js、05-settings.js、data/；include 在 m.html 07z9r-rank.js 之後。 */
const vtL=(zh,en)=>typeof jhL==="function"?jhL(zh,en):zh;
const vtEsc=s=>typeof esc==="function"?esc(s):String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
try{for(const k of ["m_vtOwn","m_vtUse","m_vtSeal","m_vtCard","m_vtTip"])if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes(k)){JOURNEY_KEYS.push(k);if(typeof JK!=="undefined"&&JK.add)JK.add(k)}}catch(e){}

/* 價格估法：迷宮每走完一層一趟大約帶出 1 點（07z9r RK_TH 的註解）。
   配色 3 點＝走三趟（三層各一趟）換一組，比升親傳（累計 6）便宜一半；名帖 2 點＝兩趟換一次拜訪，比掌門提示（1 點）貴一點、不會一次換光。 */
const VT_COST_BOARD=3;
const VT_COST_CARD=2;
/* 十派棋盤配色：bg＝[亮, 暗] 漸層、grid＝格線；piece、r、b 跟經典木紋一樣（棋子不換），mv＝走子提示色挑跟底色分得開的 */
const VT_PAL={
  central:{bg:["#ECCEBE","#D89D85"],grid:"#5A2017",mv:"#2F6B4F"},
  screen:{bg:["#D9DCE2","#A1A9B8"],grid:"#1F2941",mv:"#C0532E"},
  palace_horse:{bg:["#DFD3D8","#B39EAE"],grid:"#332134",mv:"#2F6B4F"},
  same_cannon:{bg:["#E9D3BE","#D0A785"],grid:"#522A16",mv:"#2F6B4F"},
  opposite_cannon:{bg:["#EED9BF","#DAB587"],grid:"#5D3919",mv:"#2F5E8A"},
  pawn:{bg:["#D5DFCB","#A7C0A0"],grid:"#264534",mv:"#C0532E"},
  elephant:{bg:["#DFE8E3","#B4CBC4"],grid:"#2F4A44",mv:"#C0532E"},
  horse:{bg:["#EADEC1","#D4BE8B"],grid:"#56441D",mv:"#2F6B4F"},
  cross_palace:{bg:["#D8E3EA","#A3BCCB"],grid:"#263F4D",mv:"#C0532E"},
  advisor_corner:{bg:["#EEDFBE","#DAC185"],grid:"#5D4617",mv:"#2F6B4F"}};
const VT_PAL_BASE={piece:"#F8ECD4",r:"#B3261E",b:"#1B1F1C"};
/* 客座指點：別派掌門對來拜訪的客人講自己這一派開局的棋理，每派 2 句（各 [中, 英]）。只講棋理，不寫史實；跟 07z9r RK_TIPS 不重複 */
const VT_TIPS={
  central:[["客人遠道而來，送你一句：中炮架好之後，先看對方怎麼護中卒，再決定車往哪一路開。","A word for our guest: once your central cannon is set, watch how the opponent guards the middle pawn before you choose a file for your chariot."],
    ["中炮對屏風馬，別只想從中路硬打；把車調到對方一匹馬的那一翼牽住它，中路自然就鬆了。","Against screen horses, don't only hammer the center. Bring a chariot to the wing of one horse and pin it down; the center will loosen by itself."]],
  screen:[["屏風馬的兩匹馬是一道牆：先把牆立好，再挺三路或七路的卒，替馬留一條出路。","The two screen horses are a wall. Build the wall first, then push the third or seventh file pawn to leave the horses a way out."],
    ["對方中炮打過來別急著換子：雙馬守住中卒、車出到肋道，那門炮就成了空架子。","When a central cannon comes at you, don't rush to trade. With both horses guarding the middle pawn and a chariot on the rib file, that cannon is an empty frame."]],
  palace_horse:[["反宮馬看起來擠，其實每顆子都有位子：馬在兩側、炮在宮角，記住誰先讓路給誰。","The reverse palace horse looks crowded, but every piece has its seat: horses on both sides, the cannon on the palace corner. Remember who makes way for whom."],
    ["反宮馬最怕對方早早用車壓住一側的馬；先把那一側的卒挺起來，馬才有地方跳。","The reverse palace horse fears an early chariot pressing one of its horses. Push the pawn on that side first so the horse has somewhere to jump."]],
  same_cannon:[["順炮是兩邊都想先下手：中兵先護好，別讓對方的炮打掉中卒還順勢將軍。","In same-direction cannons both sides want to strike first. Guard your middle pawn early, so the opponent's cannon can't take it and give check in one go."],
    ["順炮出橫車很快，但車過河前要看清對方的馬能不能捉它；車被趕回來，那一步就白走了。","A sideways chariot comes out fast in same-direction cannons, but before it crosses the river, check whether a horse can chase it. A chariot driven back is a move thrown away."]],
  opposite_cannon:[["列炮的兩門炮各管一路：先看清對方的炮瞄著你哪顆子，護好了再出擊。","In opposite cannons each cannon watches its own file. See which of your pieces the opponent's cannon is aiming at, protect it, then go on the attack."],
    ["列炮比的是出子：誰的車先到對方空虛的那一翼，誰就占先手；慢一步就得回頭守。","Opposite cannons is a development race. Whoever gets a chariot to the opponent's thin wing first holds the initiative; one move late and you must defend."]],
  pawn:[["仙人指路這一步兵是先探口風：對方架中炮，你就轉炮或跳馬，別一路只挺兵。","The first pawn push of Immortal Points the Way sounds out the opponent. If he sets a central cannon, answer with a cannon or a horse; don't keep pushing pawns."],
    ["挺起的兵要有人照應：馬跳上來護著它，才不會被對方的炮白白吃掉。","An advanced pawn needs a friend. Bring a horse up to protect it, or the opponent's cannon will take it for free."]],
  elephant:[["飛相局先求穩：相一飛，中路多一道保護；穩了以後，車要早點出來。","The elephant opening seeks safety first. Once the elephant flies, the center has one more guard; after that, get your chariots out early."],
    ["飛相之後別急著反擊：等對方的子過了河、後方空了，再從兩翼出手。","After flying the elephant, don't hurry to counter. Wait until the opponent's pieces cross the river and his back ranks empty, then strike from the wings."]],
  horse:[["起馬局先護中兵、不表態；下一步轉中炮還是轉屏風馬，看對方第一步怎麼回。","The horse opening guards the middle pawn and keeps quiet. Whether you turn to a central cannon or screen horses next depends on the opponent's first reply."],
    ["起馬之後，另一匹馬也要早點跳出來；兩匹馬接得上，車路才通。","After the opening horse, bring the other horse out early too. When the two horses link up, the chariots' paths open."]],
  cross_palace:[["過宮炮讓中路空出來，第一件事是跳馬護中兵，別讓對方的中炮白白打過來。","The crossing cannon leaves the center open, so your first job is a horse to guard the middle pawn, or a central cannon will take it for free."],
    ["過宮炮站在肋道上，要跟同一翼的車配合；車出來之前，別讓炮被對方的馬趕走。","The crossing cannon stands on the rib file and works with the chariot on that wing. Until the chariot comes out, don't let a horse chase the cannon away."]],
  advisor_corner:[["仕角炮守住宮角，先求不吃虧；看清對方的布局，再把炮調到用得上的地方。","The advisor-corner cannon guards the palace corner and avoids early losses. Read the opponent's setup, then move the cannon to where it can work."],
    ["仕角炮那一翼的車容易被擋：先挺卒讓馬跳出來，車路自然就開了。","The chariot on the advisor-corner cannon's wing is easily blocked. Push a pawn so the horse can jump out, and the chariot's road opens."]]};

const vtObj=k=>{let o=null;try{o=store.get(k,null)}catch(e){}return o&&typeof o==="object"&&!Array.isArray(o)?o:{}};
const vtNum=v=>Number.isFinite(+v)&&+v>=0?Math.floor(+v):0;
const vtNow=()=>{try{return Date.now()}catch(e){return 0}};
/* 有門派貢獻總帳的十派（07z9r rkSids）；07z9r 沒載入時用配色表 */
function vtSids(){try{if(typeof rkSids==="function"){const L=rkSids();if(L.length)return L.filter(s=>VT_PAL[s])}}catch(e){}return Object.keys(VT_PAL)}
/* 派名：中文介面中文、英文介面英文（07z9r rkSchNm） */
const vtSchNm=sid=>{try{if(typeof rkSchNm==="function")return rkSchNm(sid);const S=typeof jhSch==="function"?jhSch(sid):null;return S&&S.nm||sid}catch(e){return sid}};
/* 派的中文本名（外觀頁的配色名稱用；英文另外登記進 I18N_EN） */
const vtSchZh=sid=>{try{const S=typeof OSC!=="undefined"&&OSC.sch?OSC.sch(sid):null;return S&&S.nm||sid}catch(e){return sid}};
const vtSchEn=sid=>{try{const z=vtSchZh(sid);if(typeof OSC_EN0==="object"&&OSC_EN0[z])return OSC_EN0[z];if(typeof oscT==="function")return oscT(z)}catch(e){}return sid};
const vtMst=sid=>{try{return typeof OSC!=="undefined"&&OSC.MST?OSC.MST.find(x=>x.sid===sid)||null:null}catch(e){return null}};
const vtBal=sid=>{try{return typeof rkBal==="function"?rkBal(sid):0}catch(e){return 0}};
/* 自己那一派：看門的角色（ptyLook）先，隊伍裡其他人照順序，第一個有拜師的（跟 07sgbr sgbrSch 同一套） */
function vtMySch(){try{if(typeof oscGet!=="function"||typeof OSC==="undefined"||!OSC.act)return"";const o=oscGet(),ok=vtSids();
  const look=typeof ptyLook==="function"?ptyLook():"",ord=typeof PTY!=="undefined"&&PTY.ORDER?PTY.ORDER:[];
  for(const c of[look].concat(ord)){if(!c)continue;if(c!==look&&typeof ptyHas==="function"&&!ptyHas(c))continue;const sid=OSC.act(o,c);if(sid&&ok.includes(sid))return sid}}catch(e){}return""}

/* 扣門派貢獻：照 07z9r 總帳，先補累計起始值，再從第一層往後扣。回 {ok,bal} 或 {ok:false,need,have} */
function vtSpend(sid,n){n=vtNum(n);const have=vtBal(sid);if(!sid||!n||have<n||typeof rkLayers!=="function")return{ok:false,need:n,have};
  try{if(typeof rkGot==="function")rkGot(sid)}catch(e){}
  let left=n;for(const L of rkLayers(sid)){if(!left)break;if(!L||!L.key)continue;let o=null;try{o=store.get(L.key,null)}catch(e){}o=o&&typeof o==="object"&&!Array.isArray(o)?o:{};
    const g=vtNum(o.gong),a=Math.min(left,g);if(!a)continue;o.gong=g-a;left-=a;try{store.set(L.key,o)}catch(e){}}
  return{ok:true,bal:vtBal(sid)}}

/* ---------- 棋盤配色 ---------- */
const vtKey=sid=>"vt_"+sid;
const vtThemeNm=sid=>vtSchZh(sid)+"配色";
const vtPal=sid=>VT_PAL[sid]?Object.assign({},VT_PAL_BASE,VT_PAL[sid],{bg:VT_PAL[sid].bg.slice()}):null;
const vtOwned=sid=>!!VT_PAL[sid]&&sid in vtObj("vtOwn");
/* 已解鎖的配色 push 進 BOARD_THEMES（外觀頁照這張表列；沒解鎖的不放） */
function vtReg(){try{if(typeof BOARD_THEMES==="undefined"||!Array.isArray(BOARD_THEMES))return 0;let n=0;
  for(const sid of Object.keys(vtObj("vtOwn"))){if(!VT_PAL[sid])continue;const k=vtKey(sid);if(BOARD_THEMES.some(t=>t[0]===k))continue;BOARD_THEMES.push([k,vtThemeNm(sid),vtPal(sid)]);n++}
  vtI18n();return n}catch(e){return 0}}
/* 外觀頁配色名稱的英文：登記進 07i18n 的 I18N_EN（07i18n 比這一檔晚載入，typeof 用 try 包住） */
function vtI18n(){try{if(typeof I18N_EN!=="object"||!I18N_EN)return;for(const sid of Object.keys(VT_PAL)){const z=vtThemeNm(sid);if(!(z in I18N_EN))I18N_EN[z]=vtSchEn(sid)+" colors"}}catch(e){}}
/* 解鎖：貢獻夠才扣、才記 */
function vtBuyBoard(sid){if(!VT_PAL[sid])return{ok:false,why:"nosch"};if(vtOwned(sid))return{ok:false,why:"owned"};
  const r=vtSpend(sid,VT_COST_BOARD);if(!r.ok)return{ok:false,why:"merit",need:VT_COST_BOARD,have:r.have};
  const o=vtObj("vtOwn");o[sid]=vtNow();try{store.set("vtOwn",o)}catch(e){}vtReg();return{ok:true,bal:r.bal}}
/* 換上：沒解鎖不能換。跟外觀頁按下去一樣寫 boardTheme */
function vtWear(sid){if(!vtOwned(sid))return{ok:false,why:"locked"};vtReg();try{store.set("boardTheme",vtKey(sid));store.set("vtUse",sid)}catch(e){}return{ok:true}}
/* 正在用哪一派的配色：照 boardTheme（外觀頁換掉了就不算）；跟 vtUse 不一致時把 vtUse 對齊 */
function vtUsing(){let t="";try{t=String(store.get("boardTheme","")||"")}catch(e){}const sid=t.indexOf("vt_")===0?t.slice(3):"";const on=sid&&vtOwned(sid)?sid:"";
  try{if((store.get("vtUse","")||"")!==on)store.set("vtUse",on)}catch(e){}return on}
try{vtReg()}catch(e){}
try{setTimeout(()=>{try{vtReg();vtI18n()}catch(e){}},0)}catch(e){}

/* ---------- 收藏品櫃：W87 第三層 10 件收藏品（07z9p JH_MZ_PRIZE），這一派的排第一。只展示 ---------- */
function vtRelics(sid){let L=[];try{if(typeof JH_MZ_PRIZE!=="undefined")L=JH_MZ_PRIZE.filter(e=>e.k==="relic"&&e.n===3)}catch(e){}
  return L.slice().sort((a,b)=>(a.sid===sid?0:1)-(b.sid===sid?0:1))}
const vtHasRelic=e=>{try{return typeof jhMzPrizeHas==="function"&&jhMzPrizeHas(e)}catch(x){return false}};

/* ---------- 名帖 ---------- */
const vtCardGet=()=>{const c=vtObj("vtCard");return c.to&&VT_PAL[c.to]?c:null};
/* 在自己那一派的庫房換：一次一張、不能指定自己那一派、貢獻夠才扣 */
function vtBuyCard(from,to){const my=vtMySch();if(!from||from!==my)return{ok:false,why:"notmine"};
  if(!VT_PAL[to])return{ok:false,why:"nosch"};if(to===from)return{ok:false,why:"self"};if(vtCardGet())return{ok:false,why:"holding"};
  const r=vtSpend(from,VT_COST_CARD);if(!r.ok)return{ok:false,why:"merit",need:VT_COST_CARD,have:r.have};
  const c={from,to,t:vtNow()};try{store.set("vtCard",c)}catch(e){}return{ok:true,card:c,bal:r.bal}}
/* 遞上名帖：名帖用掉；印記同一派只記第一次；指點每派兩句輪流給 */
function vtGive(sid){const c=vtCardGet();if(!c||c.to!==sid)return{ok:false,why:"nocard"};
  try{store.set("vtCard",null)}catch(e){}
  const S=vtObj("vtSeal"),first=!(sid in S);if(first){S[sid]=vtNow();try{store.set("vtSeal",S)}catch(e){}}
  const T=vtObj("vtTip"),T2=VT_TIPS[sid]||[],i=T2.length?vtNum(T[sid])%T2.length:0;T[sid]=i+1;try{store.set("vtTip",T)}catch(e){}
  return{ok:true,first,from:c.from,i,tip:T2[i]||null}}
const vtSeals=()=>Object.keys(vtObj("vtSeal")).filter(s=>VT_PAL[s]);

/* ---------- 畫面 ---------- */
function vtCss(){if(typeof document==="undefined"||!document.getElementById||document.getElementById("vtCss"))return;const s=document.createElement("style");s.id="vtCss";s.textContent=`
.vt-line{margin:8px 0;padding:8px 10px;border:1px solid #b08a52;border-radius:10px;background:#fbf1dc;color:#3a2814}
.vt-line p{margin:0 0 6px;line-height:1.5;font-size:14px}.vt-line .jh-actions{display:flex;flex-wrap:wrap;gap:8px;margin:0}
.vt-line button{min-height:44px}
.vt-sec{margin:10px 0 14px}.vt-sec h3{margin:0 0 6px;font-size:16px}
.vt-pal{display:flex;gap:12px;align-items:center}.vt-pal svg{flex:none;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.3)}
.vt-pal .vt-pb{display:flex;flex-direction:column;gap:6px}.vt-pal button{min-height:44px}
.vt-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.vt-c{display:flex;flex-direction:column;align-items:center;text-align:center;padding:6px;border:1px solid rgba(90,60,30,.25);border-radius:10px;background:#fffaf0;font-size:12px;line-height:1.35}
.vt-c.mine{border-color:#8a2a1e;box-shadow:0 0 0 1px #8a2a1e inset}
.vt-c .vt-p{width:72px;height:72px;display:flex;align-items:center;justify-content:center}.vt-c .vt-p img{width:72px;height:72px;object-fit:contain}
.vt-c.off .vt-p img{filter:brightness(0) opacity(.32)}.vt-c .vt-q{font-size:30px;color:#8a7a66}
.vt-c b{font-size:12.5px}.vt-c.off b{color:#6b5a48}
.vt-seals{display:flex;flex-wrap:wrap;gap:6px}.vt-seal{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;border:1px solid #8a2a1e;color:#8a2a1e;background:#fff3ee;font-size:13px}
.vt-buy{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.vt-buy select{min-height:44px;font-size:15px}
.vt-ov{position:fixed;inset:0;background:rgba(0,0,0,.66);display:flex;align-items:center;justify-content:center;padding:12px 16px calc(12px + env(safe-area-inset-bottom));z-index:70}
.vt-card{display:flex;flex-direction:column;align-items:center;gap:10px;max-width:440px;width:100%;max-height:calc(100dvh - 24px);overflow:auto}
.vt-mf{position:relative;width:min(260px,62vw);aspect-ratio:483/720;background:#c8604a url(data/rostermap/mf_card.webp) center/cover;border-radius:3px;box-shadow:0 0 0 1px #5a1a10,0 10px 30px rgba(0,0,0,.45);color:#1e130c;font-family:serif}
.vt-mf::before{content:"";position:absolute;inset:7px;border:1.5px solid rgba(30,19,12,.75);pointer-events:none}
.vt-mf .vt-v{position:absolute;inset:11% 0 15%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:18px;writing-mode:vertical-rl}   /* 直書：column 在直排裡是由右往左排，第一行在最右邊 */
.vt-mf .vt-v span{font-size:15px;letter-spacing:.1em;align-self:flex-start}.vt-mf .vt-v b{font-size:24px;letter-spacing:.1em;line-height:1.2}
.vt-mf .vt-h{position:absolute;inset:14% 10% 18%;display:flex;flex-direction:column;justify-content:center;gap:10px;text-align:center;font-size:15px;line-height:1.4}.vt-mf .vt-h b{font-size:19px}
.vt-mf .vt-stamp{position:absolute;right:12%;bottom:7%;width:44px;height:44px;border:2px solid #9a1c12;border-radius:6px;color:#9a1c12;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;transform:rotate(-8deg);background:rgba(255,240,230,.35)}
.vt-say{background:#f6ecd6;color:#2a1d10;border-radius:14px;padding:14px 16px;width:100%;box-sizing:border-box}
.vt-say p{margin:0 0 6px;font-size:14px;color:#6b5132}.vt-say blockquote{margin:6px 0 10px;padding:8px 12px;border-left:4px solid #8a2a1e;background:#fff8e8;font-size:15.5px;line-height:1.65}
.vt-say .vt-row{display:flex;justify-content:flex-end}.vt-say .vt-row button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #8a2a1e;background:#8a2a1e;color:#fff;font-size:15px}`;
  document.head.append(s)}
/* 配色小樣：漸層底＋9×10 格線＋河界（純 SVG，不靠 01-board） */
function vtSwatch(sid,w){const P=VT_PAL[sid];if(!P)return"";w=w||84;const h=Math.round(w*1.1),id="vtg"+sid,x0=w*.1,y0=h*.08,dx=(w-2*x0)/8,dy=(h-2*y0)/9;let g="";
  for(let i=0;i<10;i++)g+=`<line x1="${x0}" y1="${(y0+i*dy).toFixed(1)}" x2="${w-x0}" y2="${(y0+i*dy).toFixed(1)}"/>`;
  for(let j=0;j<9;j++){const x=(x0+j*dx).toFixed(1);if(j===0||j===8)g+=`<line x1="${x}" y1="${y0}" x2="${x}" y2="${h-y0}"/>`;else g+=`<line x1="${x}" y1="${y0}" x2="${x}" y2="${(y0+4*dy).toFixed(1)}"/><line x1="${x}" y1="${(y0+5*dy).toFixed(1)}" x2="${x}" y2="${h-y0}"/>`}
  return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.bg[0]}"/><stop offset="1" stop-color="${P.bg[1]}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/><g stroke="${P.grid}" stroke-width="1">${g}</g><circle cx="${(x0+dx*4).toFixed(1)}" cy="${(y0+dy*9).toFixed(1)}" r="${(dx*.42).toFixed(1)}" fill="${VT_PAL_BASE.piece}" stroke="${VT_PAL_BASE.r}" stroke-width="1.5"/><circle cx="${(x0+dx*4).toFixed(1)}" cy="${y0}" r="${(dx*.42).toFixed(1)}" fill="${VT_PAL_BASE.piece}" stroke="${VT_PAL_BASE.b}" stroke-width="1.5"/></svg>`}
/* 掌門小卡裡的一段：庫房入口、拜帖印記數、拿著給這一派的名帖時「遞上名帖」 */
function vtLineHTML(sid){if(!VT_PAL[sid]||!vtSids().includes(sid))return"";vtCss();const c=vtCardGet(),n=vtSeals().length,tot=Object.keys(VT_PAL).length-1;
  const give=c&&c.to===sid?`<button type="button" class="btn" data-vt="give" aria-label="${vtEsc(vtL(`把${vtSchNm(c.from)}的名帖遞給${vtSchNm(sid)}掌門`,`Present your ${vtSchNm(c.from)} calling card to the ${vtSchNm(sid)} master`))}">${vtEsc(vtL("📜 遞上名帖","📜 Present your calling card"))}</button>`:"";
  return`<div class="vt-line" data-vt-sid="${vtEsc(sid)}" role="group" aria-label="${vtEsc(vtL("門派庫房與名帖","School vault and calling cards"))}">
    <p>${vtEsc(vtL(`🏛 ${vtSchNm(sid)}庫房：用門派貢獻換棋盤配色、名帖；藏品櫃擺著地底迷宮第三層的收藏品。`,`🏛 ${vtSchNm(sid)} vault: trade school merit for a board color set or a calling card, and see the keepsakes from the third maze level.`))}${n?vtEsc(vtL(`　拜帖印記 ${n}／${tot}`,` Visit seals: ${n} of ${tot}`)):""}</p>
    <div class="jh-actions"><button type="button" class="btn ghost" data-vt="open" aria-label="${vtEsc(vtL(`打開${vtSchNm(sid)}庫房`,`Open the ${vtSchNm(sid)} vault`))}">${vtEsc(vtL("🏛 庫房","🏛 Vault"))}</button>${give}</div></div>`}
function vtWhy(r,sid){if(!r||r.ok)return"";if(r.why==="merit")return vtL(`門派貢獻不夠：要 ${r.need} 點，身上 ${r.have} 點。`,`Not enough school merit: ${r.need} needed, ${r.have} on hand.`);
  if(r.why==="self")return vtL("名帖是拜訪別派用的，不能寫給自己那一派。","A calling card is for visiting another school, not your own.");
  if(r.why==="holding")return vtL("手上已經有一張名帖，遞出去以後才能再換。","You already hold a calling card. Present it before getting another.");
  if(r.why==="notmine")return vtL("名帖要在自己拜入的那一派庫房換。","Calling cards come from the vault of the school you joined.");
  if(r.why==="locked")return vtL("這組配色還沒解鎖。","This color set isn't unlocked yet.");
  if(r.why==="owned")return vtL("這組配色已經解鎖了。","This color set is already unlocked.");
  return vtL("現在不能這樣做。","You can't do that right now.")}
/* 庫房內容（純 HTML，測試直接看） */
function vtVaultHTML(sid){if(!VT_PAL[sid])return"";const bal=vtBal(sid),earned=(()=>{try{return typeof rkEarned==="function"?rkEarned(sid):bal}catch(e){return bal}})(),nm=vtSchNm(sid);
  const own=vtOwned(sid),use=vtUsing()===sid,my=vtMySch(),c=vtCardGet(),seals=vtSeals();
  let h=`<p class="muted">${vtEsc(vtL(`門派貢獻：身上 ${bal} 點（累計 ${earned} 點）。花掉的不會讓你降階。`,`School merit: ${bal} on hand (${earned} earned). Spending merit never lowers your rank.`))}</p>`;
  /* 棋盤配色 */
  h+=`<section class="vt-sec" aria-label="${vtEsc(vtL("棋盤配色","Board colors"))}"><h3>${vtEsc(vtL(`🎨 ${nm}棋盤配色`,`🎨 ${nm} board colors`))}</h3><div class="vt-pal">${vtSwatch(sid,84)}<div class="vt-pb">`;
  if(!own)h+=`<p class="muted">${vtEsc(vtL(`用 ${VT_COST_BOARD} 點門派貢獻解鎖；解鎖後外觀頁的「棋盤風格」也選得到。只換棋盤，棋子照舊。`,`Unlock with ${VT_COST_BOARD} school merit. Once unlocked it also appears under Board style on the Look page. Only the board changes; the pieces stay the same.`))}</p>
    <button type="button" class="btn" data-vt="buyBoard"${bal<VT_COST_BOARD?" disabled":""} aria-label="${vtEsc(vtL(`花 ${VT_COST_BOARD} 點門派貢獻解鎖${nm}棋盤配色`,`Spend ${VT_COST_BOARD} school merit to unlock the ${nm} board colors`))}">${vtEsc(vtL(`解鎖（${VT_COST_BOARD} 點）`,`Unlock (${VT_COST_BOARD} merit)`))}</button>${bal<VT_COST_BOARD?`<p class="muted">${vtEsc(vtL(`還差 ${VT_COST_BOARD-bal} 點：走地底迷宮的寶箱可以拿到門派貢獻。`,`${VT_COST_BOARD-bal} more needed: maze chests give school merit.`))}</p>`:""}`;
  else if(use)h+=`<p><b>${vtEsc(vtL("正在用這組配色","In use now"))}</b></p><p class="muted">${vtEsc(vtL("要換回別的，到外觀頁的「棋盤風格」選。","To switch back, pick another under Board style on the Look page."))}</p>`;
  else h+=`<p class="muted">${vtEsc(vtL("已解鎖。","Unlocked."))}</p><button type="button" class="btn" data-vt="wear" aria-label="${vtEsc(vtL(`把棋盤換成${nm}配色`,`Use the ${nm} board colors`))}">${vtEsc(vtL("換上","Use it"))}</button>`;
  h+=`</div></div></section>`;
  /* 收藏品櫃 */
  const R=vtRelics(sid),got=R.filter(vtHasRelic).length;
  h+=`<section class="vt-sec" aria-label="${vtEsc(vtL("藏品櫃","Keepsake cabinet"))}"><h3>${vtEsc(vtL(`🗝 藏品櫃（${got}／${R.length}）`,`🗝 Keepsake cabinet (${got} of ${R.length})`))}</h3><div class="vt-g">`+R.map(e=>{const on=vtHasRelic(e),im=typeof jhMzPrizeImg==="function"?jhMzPrizeImg(e,72,"vt-im"):"",w=vtSchNm(e.sid);
    return`<div class="vt-c${on?"":" off"}${e.sid===sid?" mine":""}" data-f="${vtEsc(e.f)}"><div class="vt-p">${im||`<span class="vt-q" aria-hidden="true">？</span>`}</div>`
      +(on?`<b>${vtEsc(vtL(e.zh,e.en))}</b><span class="muted">${vtEsc(w)}</span>`:`<b>${vtEsc(vtL(`${w}・第三層迷宮取得`,`${w} · found on maze level 3`))}</b>`)+`</div>`}).join("")+`</div></section>`;
  /* 名帖 */
  h+=`<section class="vt-sec" aria-label="${vtEsc(vtL("名帖","Calling cards"))}"><h3>${vtEsc(vtL("📜 名帖","📜 Calling cards"))}</h3>`;
  if(c)h+=`<p>${vtEsc(vtL(`手上有一張拜訪${vtSchNm(c.to)}的名帖：到${vtSchNm(c.to)}的掌門那裡按「遞上名帖」。`,`You hold a calling card for the ${vtSchNm(c.to)}. Go to its master and choose Present your calling card.`))}</p>`;
  else if(my!==sid)h+=`<p class="muted">${vtEsc(my?vtL(`名帖要在自己那一派（${vtSchNm(my)}）的庫房換。`,`Calling cards come from your own school's vault (${vtSchNm(my)}).`):vtL("拜入一派以後，可以在那一派的庫房用門派貢獻換名帖，去別派拜訪掌門。","After you join a school, its vault trades school merit for calling cards to visit other masters."))}</p>`;
  else{const opts=vtSids().filter(s=>s!==sid).map(s=>`<option value="${vtEsc(s)}">${vtEsc(vtSchNm(s))}${vtSeals().includes(s)?vtEsc(vtL("（拜訪過）"," (visited)")):""}</option>`).join("");
    h+=`<p class="muted">${vtEsc(vtL(`花 ${VT_COST_CARD} 點換一張名帖，寫明要拜訪哪一派；遞上後那一派掌門會給一句客座指點，第一次拜訪還會留一個拜帖印記。別派的迷宮和掌門挑戰不用名帖也照樣能去。`,`Spend ${VT_COST_CARD} merit for a calling card to one school. Present it and that master gives you a word of guest advice; your first visit also leaves a visit seal. Other schools' mazes and master challenges stay open with or without a card.`))}</p>
      <div class="vt-buy"><select data-vt="to" aria-label="${vtEsc(vtL("要拜訪哪一派","School to visit"))}">${opts}</select><button type="button" class="btn" data-vt="buyCard"${bal<VT_COST_CARD?" disabled":""} aria-label="${vtEsc(vtL(`花 ${VT_COST_CARD} 點門派貢獻換一張名帖`,`Spend ${VT_COST_CARD} school merit for a calling card`))}">${vtEsc(vtL(`換名帖（${VT_COST_CARD} 點）`,`Get a card (${VT_COST_CARD} merit)`))}</button></div>`}
  h+=`<p>${vtEsc(seals.length?vtL("已拜訪：","Visited: "):vtL("已拜訪：還沒有","Visited: none yet"))}</p>${seals.length?`<div class="vt-seals">${seals.map(s=>`<span class="vt-seal">${vtEsc(vtL("拜","Seal"))}・${vtEsc(vtSchNm(s))}</span>`).join("")}</div>`:""}</section>`;
  return h}
function vtVaultBind(b,sid){if(!b||!b.querySelector)return;const q=s=>b.querySelector(s),re=()=>{b.innerHTML=vtVaultHTML(sid);vtVaultBind(b,sid)};
  const say=r=>{try{toast(r.ok?"":vtWhy(r,sid))}catch(e){}};
  if(q('[data-vt="buyBoard"]'))q('[data-vt="buyBoard"]').onclick=()=>{const r=vtBuyBoard(sid);if(r.ok){try{toast(vtL("🎨 解鎖了！可以換上，外觀頁也選得到。","🎨 Unlocked! Use it here or pick it on the Look page."))}catch(e){}}else say(r);re()};
  if(q('[data-vt="wear"]'))q('[data-vt="wear"]').onclick=()=>{const r=vtWear(sid);if(r.ok){try{toast(vtL("棋盤換好了","Board colors changed"))}catch(e){}}else say(r);re()};
  if(q('[data-vt="buyCard"]'))q('[data-vt="buyCard"]').onclick=()=>{const s=q('[data-vt="to"]'),r=vtBuyCard(sid,s&&s.value);if(r.ok){try{toast(vtL(`📜 名帖寫好了：拿去${vtSchNm(r.card.to)}遞上。`,`📜 Card ready: present it at the ${vtSchNm(r.card.to)}.`))}catch(e){}}else say(r);re()}}
function vtOpen(sid){if(typeof sheet!=="function"||!VT_PAL[sid])return null;vtCss();return sheet(vtL(`🏛 ${vtSchNm(sid)}庫房`,`🏛 ${vtSchNm(sid)} vault`),b=>{b.innerHTML=vtVaultHTML(sid);vtVaultBind(b,sid)})}
/* 名帖卡片（純 HTML）：mf_card 紅紙底，字由程式疊上去；中文直書「○○門 名字 拜上」 */
function vtCardHTML(from,to,tip,first){const me=(()=>{try{return typeof myName==="function"&&myName()||""}catch(e){return""}})()||vtL("無名棋客","A traveling player"),m=vtMst(to);
  const en=typeof jhL==="function"&&vtL("zh","en")==="en";
  const face=en?`<div class="vt-h"><span>${vtEsc(`To the master of the ${vtSchNm(to)}`)}</span><b>${vtEsc(me)}</b><span>${vtEsc(`of the ${vtSchNm(from)}, with respect`)}</span></div>`
    :`<div class="vt-v"><span>${vtEsc(`謹謁${vtSchNm(to)}掌門`)}</span><b>${vtEsc(`${vtSchNm(from)} ${me} 拜上`)}</b></div>`;
  const who=m?vtL(`${vtSchNm(to)}掌門 ${m.nm} 收下名帖，給你一句客座指點：`,`Master ${m.en} of the ${vtSchNm(to)} accepts your card and offers a word of guest advice:`):vtL(`${vtSchNm(to)}掌門收下名帖，給你一句客座指點：`,`The ${vtSchNm(to)} master accepts your card and offers a word of guest advice:`);
  const hid="vtH"+vtNow();
  return`<div class="vt-card" role="dialog" aria-modal="true" aria-labelledby="${hid}"><div class="vt-mf" role="img" aria-label="${vtEsc(vtL(`名帖：${vtSchNm(from)} ${me} 拜上`,`Calling card: ${me} of the ${vtSchNm(from)}`))}">${face}<span class="vt-stamp" aria-hidden="true">${vtEsc(vtL("拜","拜"))}</span></div>
    <div class="vt-say"><h2 id="${hid}" style="margin:0 0 4px;font-size:18px">${vtEsc(vtL("📜 遞上名帖","📜 Calling card presented"))}</h2><p>${vtEsc(who)}</p><blockquote>${vtEsc(tip?vtL(tip[0],tip[1]):"")}</blockquote>
    <p>${vtEsc(first?vtL(`🔖 得到拜帖印記：${vtSchNm(to)}`,`🔖 Visit seal earned: ${vtSchNm(to)}`):vtL(`這一派之前拜訪過，印記照舊一個；這次聽到的是另一句。`,`You visited this school before, so the seal stays at one; this time you heard a different word.`))}</p>
    <div class="vt-row"><button type="button" data-vt="ok" aria-label="${vtEsc(vtL("收下指點，關閉名帖","Take the advice and close the card"))}">${vtEsc(vtL("收下指點","Thank the master"))}</button></div></div></div>`}
function vtShowCard(from,to,tip,first){if(typeof document==="undefined")return null;vtCss();const o=document.createElement("div");o.className="vt-ov";o.innerHTML=vtCardHTML(from,to,tip,first);
  const shut=()=>{try{o.remove()}catch(e){}};o.addEventListener("click",e=>{if(e.target===o||(e.target.closest&&e.target.closest('[data-vt="ok"]')))shut()});
  document.body.append(o);try{o.querySelector('[data-vt="ok"]').focus()}catch(e){}return o}
function vtLineBind(box){const d=box&&box.querySelector&&box.querySelector(".vt-line");if(!d)return;const sid=d.dataset.vtSid,q=s=>d.querySelector(s);
  if(q('[data-vt="open"]'))q('[data-vt="open"]').onclick=()=>{try{vibrate(5)}catch(e){}vtOpen(sid)};
  if(q('[data-vt="give"]'))q('[data-vt="give"]').onclick=()=>{const r=vtGive(sid);if(!r.ok)return;try{closeSheet()}catch(e){}setTimeout(()=>{try{vtShowCard(r.from,sid,r.tip,r.first)}catch(e){}},240)}}

/* 掌門小卡（07z9b jhSheet）：包 jhKickHTML／jhKickBind 一層。07z9r 的「門派貢獻」那一段在最前面，這一段接在它正後面（07z9r 升階時會整段換掉它自己那一段，所以不塞進去） */
try{if(typeof jhKickHTML==="function"&&!jhKickHTML.vt){const k0=jhKickHTML;jhKickHTML=function(sid){const r=k0.apply(this,arguments);let a="";try{a=vtLineHTML(sid)}catch(e){}if(!a)return r;
  const s=String(r);if(s.indexOf('<div class="rk-line"')===0){const i=s.indexOf("</div>");if(i>0)return s.slice(0,i+6)+a+s.slice(i+6)}return a+s};jhKickHTML.vt=1}}catch(e){}
try{if(typeof jhKickBind==="function"&&!jhKickBind.vt){const b0=jhKickBind;jhKickBind=function(box){const r=b0.apply(this,arguments);try{vtLineBind(box)}catch(e){}return r};jhKickBind.vt=1}}catch(e){}
