/* ================= 🏮 門派貢獻總帳＋升階頭銜（W98 第一支，12/02；前綴 rk）=================
   工單 W98（11/24 開發者選「門派貢獻用途②③④四項全要」）；12/02 開發者選單選「先建總帳＋②升階（建議）」：
     第一支把迷宮各層的門派貢獻加成一個門派總帳，舊存檔照算；再做升階頭銜：記名弟子→入門弟子→親傳弟子，
     先只給稱號和掌門指點一句，不出新圖。③庫房換外觀、④名帖要素材，放後面；第二層迷宮解鎖、門內新區域、修為都不在這一支。
   總帳（唯讀，不搬錢、不改各層存檔的格式、不動 W97 提示的扣法）：
     ・rkBal(sid)＝這一派每一層存檔（jhMzGet）的 gong 加總＝現在身上還有的；中炮門第一層鍵是 jhMaze，其他層照 07z9m-maze.js 的 key。
     ・rkEarned(sid)＝累計賺過的貢獻（用來升階）。存檔只記餘額（W97 提示花掉就少了），所以另外記 store "rkGot"＝{派:累計}：
       第一次用到時拿當下的餘額補起始值（舊存檔照算），之後包 jhMzSave 一層，每走完一趟把這一趟帶出來的貢獻加上去；
       這一趟裡用提示從身上扣掉的那幾點（jhMzUseHint 從 S.bag 扣的）也算賺過，包 jhMzUseHint 一層記在 S.rkHint。
     ・rkLedger(sid)＝{bal 現有, earned 累計, spent 花掉的＝累計－現有}。
   升階：門檻 RK_TH＝[記名 0, 入門 1, 親傳 6]（累計貢獻；估法：十派每一層每走一趟大約帶出 1 點，走完任一層一趟就入門；
     三層各走兩趟約 6 點升親傳；開發者之後可以直接改這一行）。記名弟子＝隊伍裡有人拜入這一派（osc 存檔）。
     升了就不降：store "rkRank"＝{派:最高到過的階}，花掉貢獻、換角色、轉派都不會降。
     沒拜師時照樣記累計，拜師後第一次開這一派的小卡就照累計補升，舊存檔一次跳好幾階也只吐最高那一階一次。
   顯示：十州棋館／門內頁的掌門小卡（07z9b jhSheet）：包 jhKickHTML／jhKickBind 一層（跟 07sfz-secret2.js 一樣，只包一次），
     寫「門派貢獻 累計 n（身上 b）・入門弟子（再 m 點升親傳）」；升過階的多一顆「重看掌門指點」。
   稱號：接 07i-codex.js 的稱號清單 cxTitles（包一層，跟 07mnq-mainquest.js 一樣），每派兩個（入門弟子、親傳弟子）列進「🏅 稱號」。
     不接 XQ_TITLE（大廳廣播的那一個最優先稱號）：07mnq 比這一檔晚載入、也包 XQ_TITLE，順序會把門派頭銜排到「初勝」前面，改優先順序要另外問開發者。
   英文：這一檔的字都用 rkL(中, 英) 直接給兩種。
   存檔鍵 rkGot、rkRank 跟著存檔格走：自己補進 05b 的 JOURNEY_KEYS／JK（不改 05b-save.js）。
   不改 07z9m-*.js、07z9-school.js、07z9b-jianghu.js；include 在 m.html 所有 07z9m-*.js 和 07sfz-secret2.js 之後。 */
const rkL=(zh,en)=>typeof jhL==="function"?jhL(zh,en):zh;
const rkEsc=s=>typeof esc==="function"?esc(s):String(s);
try{for(const k of ["m_rkGot","m_rkRank"])if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes(k)){JOURNEY_KEYS.push(k);if(typeof JK!=="undefined"&&JK.add)JK.add(k)}}catch(e){}

/* 門檻（累計貢獻）與階名：0 記名弟子（拜師就有）、1 入門弟子、2 親傳弟子 */
const RK_TH=[0,1,6];
const RK_NM=[["記名弟子","Registered disciple"],["入門弟子","Initiated disciple"],["親傳弟子","Inner disciple"]];
/* 掌門指點：每派每階一句（[入門, 親傳]，各 [中, 英]）。只講這一派開局的棋理，不寫史實 */
const RK_TIPS={
  central:[["架好中炮先別急著打中卒：先跳馬護住中兵，車才有路出來。","Once your central cannon is set, don't rush to take the middle pawn. Bring a horse out to guard your own middle pawn first, so your chariot has a way out."],
    ["中炮的力量在車馬跟上：車先開到肋道或巡河，等對方中卒沒人保護時再打，一打就要有下一步。","A central cannon is only as strong as the chariot and horses behind it. Get the chariot to an open file or the river line first, and only strike the middle pawn when nothing guards it, with a follow-up ready."]],
  screen:[["對中炮，兩匹馬先站好護住中卒；雙馬互相照應，中路就不怕炮打。","Against a central cannon, set both horses to guard the middle pawn. When the two horses cover each other, the cannon has nothing to hit in the center."],
    ["屏風馬守穩之後要反擊：挺卒替馬開路，車盡快出來，別讓對方的車從容過河。","Once the screen horses hold, strike back: push a pawn to free a horse's path and get your chariots out quickly, before the opponent's chariot crosses the river unchallenged."]],
  palace_horse:[["反宮馬是炮守宮角、兩馬分站左右：先把這幾顆子的位置擺好，別讓自己的子互相擋路。","The reverse palace horse puts a cannon on the palace corner with a horse on each side. Settle these pieces first, and don't let them block each other."],
    ["宮角的炮會擋住那一翼的車路：找機會把炮調出來，或先從另一翼開車，別讓整翼的子悶在家裡。","The palace-corner cannon blocks the chariot on that wing. Look for a chance to move the cannon out, or open the other chariot first, so a whole wing isn't stuck at home."]],
  same_cannon:[["雙方都架中炮，先跳馬護住自己的中兵，再比誰的車先出來。","When both sides open with central cannons, guard your own middle pawn with a horse first, then race to get your chariot out."],
    ["順炮對攻講究先手：直車、橫車要搶在對方前面到位，一步慢就要被牽著走。","Same-direction cannons is a race for the initiative. Get your chariot to its post before the opponent's does; one tempo late and you will be dragged along."]],
  opposite_cannon:[["列炮兩邊的炮一左一右，別只盯著中路，對方那一翼的車馬也要顧到。","In opposite cannons the two cannons face different wings. Don't watch only the center; keep an eye on the chariot and horse on the opponent's wing too."],
    ["列炮是硬碰硬的對攻，出子速度最要緊：車早出、馬早跳，看準對方哪一翼空虛就從那一翼打進去。","Opposite cannons is a head-on fight where development speed decides. Get chariots and horses out early, find the wing the opponent has left thin, and break in there."]],
  pawn:[["第一步挺兵是問路：看對方怎麼回應，再決定跳馬還是架炮。","Pushing a pawn first is asking the way. See how the opponent answers before deciding whether to bring out a horse or set a cannon."],
    ["挺起的兵替馬讓出了路，馬要記得跳上來；對方用炮瞄住這顆兵時，先護住它再展開。","The advanced pawn has cleared a path for your horse, so bring the horse up. If the opponent aims a cannon at that pawn, protect it before you expand."]],
  elephant:[["飛相先把中路守穩，但穩不是不動：相飛起來以後，馬和車要接著走出來。","Flying the elephant steadies the center, but steady is not standing still. Once the elephant is up, bring the horses and chariots out next."],
    ["飛相局後發制人：讓對方先攻，等他的子過河、陣形拉長了，再用車馬從兩翼反擊。","The elephant opening wins by answering. Let the opponent attack first; once his pieces cross the river and his position stretches thin, counter on both wings with chariots and horses."]],
  horse:[["起馬護住中兵，暫時不表態；看清對方的布局，再決定往哪邊出車。","The opening horse guards your middle pawn and keeps your plans hidden. Read the opponent's setup before you decide which side your chariot goes."],
    ["起馬之後可以轉中炮，也可以轉屏風馬；別一路跳馬兜圈子，馬要跳到有路走的地方。","After the opening horse you can switch to a central cannon or to screen horses. Don't keep hopping the horse in circles; put it where it has somewhere to go."]],
  cross_palace:[["炮過宮到另一邊的肋道，中路就少了一顆子看守，要先跳馬把中兵守住。","When the cannon crosses the palace to the other file, the center loses a guard. Bring a horse out to protect the middle pawn first."],
    ["過宮炮把一翼留給車馬發展，另一翼靠這顆炮撐著：兩翼的子接得上，局面才活。","The crossing cannon leaves one wing free for chariot and horse while it holds the other. Keep the two wings connected and your position stays alive."]],
  advisor_corner:[["仕角炮不急著攻，先留著變化：炮在宮角，接下來看對手怎麼走再決定。","The advisor-corner cannon is in no hurry to attack. It keeps your options open; see how the opponent moves before you choose a plan."],
    ["仕角炮之後要把那一翼的馬和車接著走出來；宮角的炮之後還能調到中路或另一翼，別讓它一直待在原地。","After the advisor-corner cannon, bring the horse and chariot on that wing out next. The corner cannon can later swing to the center or the other wing, so don't leave it standing there."]]};

/* 有迷宮、迷宮寶箱有門派貢獻的派（執行時從 JH_MZ_LV 取，不寫死） */
function rkSids(){try{return typeof JH_MZ_LV==="object"?Object.keys(JH_MZ_LV).filter(s=>JH_MZ_LV[s].rew&&JH_MZ_LV[s].rew.some(r=>r.k==="gong")):[]}catch(e){return[]}}
/* 這一派各層的設定（第一層＋第二層以後） */
function rkLayers(sid){try{if(typeof JH_MZ_LV!=="object"||!JH_MZ_LV[sid])return[];const N=typeof jhMzLayers==="function"?jhMzLayers(sid):1,L=[];
  for(let n=1;n<=N;n++)L.push(typeof jhMzLvN==="function"?jhMzLvN(sid,n):JH_MZ_LV[sid]);return L}catch(e){return[]}}
/* 現有餘額：每一層的 gong 加總 */
function rkBal(sid){let t=0;for(const L of rkLayers(sid)){try{const G=jhMzGet(L);t+=Number.isFinite(+G.gong)&&+G.gong>0?Math.floor(+G.gong):0}catch(e){}}return t}
const rkObj=k=>{let o=null;try{o=store.get(k,null)}catch(e){}return o&&typeof o==="object"&&!Array.isArray(o)?o:{}};
const rkNum=v=>Number.isFinite(+v)&&+v>=0?Math.floor(+v):0;
/* 累計賺過：第一次用到這一派時拿現有餘額當起始值（舊存檔照算） */
function rkGot(sid){const o=rkObj("rkGot");if(!(sid in o)){o[sid]=rkBal(sid);try{store.set("rkGot",o)}catch(e){}}return rkNum(o[sid])}
/* 帳上記的累計和現有餘額取大的（存檔格對不上時不會比身上的少） */
function rkEarned(sid){return Math.max(rkGot(sid),rkBal(sid))}
function rkAdd(sid,n){n=rkNum(n);const cur=rkGot(sid);if(!n)return rkEarned(sid);const o=rkObj("rkGot");o[sid]=cur+n;try{store.set("rkGot",o)}catch(e){}return rkEarned(sid)}
function rkLedger(sid){const bal=rkBal(sid),earned=rkEarned(sid);return{bal,earned,spent:Math.max(0,earned-bal)}}
/* 累計貢獻對應到哪一階（只看門檻，不看拜師） */
function rkLvOf(n){let k=0;for(let i=1;i<RK_TH.length;i++)if(n>=RK_TH[i])k=i;return k}
/* 隊伍裡有沒有人拜入這一派（07z9 osc 存檔：m[角色].s[派]） */
function rkJoined(sid){try{const o=typeof oscGet==="function"?oscGet():null;return!!(o&&o.m&&Object.values(o.m).some(m=>m&&m.s&&m.s[sid]))}catch(e){return false}}
/* 現在的階：沒拜師＝-1；拜師了＝存的最高階 */
function rkRankOf(sid){if(!rkJoined(sid))return-1;return Math.min(RK_TH.length-1,rkNum(rkObj("rkRank")[sid]))}
/* 照累計補升（升了就不降）。回傳 {from,to}；沒升回 null。quiet＝只記不吐司、不開卡 */
function rkCheck(sid,quiet){if(!rkJoined(sid))return null;const o=rkObj("rkRank"),from=Math.min(RK_TH.length-1,rkNum(o[sid])),to=rkLvOf(rkEarned(sid));
  if(!(to>from))return null;o[sid]=to;try{store.set("rkRank",o)}catch(e){}
  if(!quiet){try{toast(rkL(`🏮 升為${rkSchNm(sid)}${RK_NM[to][0]}`,`🏮 You are now ${/^[aeiou]/i.test(RK_NM[to][1])?"an":"a"} ${RK_NM[to][1].toLowerCase()} of the ${rkSchNm(sid)}`))}catch(e){}
    try{setTimeout(()=>{try{rkCard(sid,to)}catch(e){}},700)}catch(e){}}
  return{from,to}}
const rkSchNm=sid=>{try{const S=typeof jhSch==="function"?jhSch(sid):null;return S&&S.nm||sid}catch(e){return sid}};
const rkMst=sid=>{try{return typeof OSC!=="undefined"&&OSC.MST?OSC.MST.find(x=>x.sid===sid)||null:null}catch(e){return null}};
/* 頭銜全名：「中炮門入門弟子」 */
const rkTitle=(sid,k)=>rkL(rkSchNm(sid)+RK_NM[k][0],RK_NM[k][1]+", "+rkSchNm(sid));
function rkCss(){if(typeof document==="undefined"||document.getElementById("rkCss"))return;const s=document.createElement("style");s.id="rkCss";s.textContent=`
.rk-line{margin:8px 0;padding:8px 10px;border:1px solid #c8a46a;border-radius:10px;background:#fff6e2;color:#3a2814}
.rk-line p{margin:0 0 4px;line-height:1.55;font-size:14px}.rk-line .rk-h{font-weight:800}
.rk-line button{min-height:40px}
.rk-ov{position:fixed;inset:0;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:12px 16px calc(12px + env(safe-area-inset-bottom));z-index:70}
.rk-card{background:#f6ecd6;color:#2a1d10;border-radius:14px;padding:16px;max-width:420px;width:100%;max-height:calc(100dvh - 24px);overflow:auto;box-shadow:0 8px 30px rgba(0,0,0,.4)}
.rk-card h2{margin:0 0 4px;font-size:19px}.rk-card .rk-who{margin:0 0 8px;font-size:14px;color:#6b5132}
.rk-card blockquote{margin:6px 0 12px;padding:8px 12px;border-left:4px solid #8a2a1e;background:#fff8e8;font-size:15.5px;line-height:1.65}
.rk-card .rk-row{display:flex;justify-content:flex-end}.rk-card .rk-row button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #8a2a1e;background:#8a2a1e;color:#fff;font-size:15px}`;
  document.head.append(s)}
/* 升階小卡：稱號＋掌門一句指點；k＝階（1 入門、2 親傳） */
function rkCard(sid,k){if(typeof document==="undefined")return null;k=Math.max(1,Math.min(RK_TH.length-1,Math.floor(+k)||1));const T=RK_TIPS[sid],tip=T&&T[k-1];if(!tip)return null;rkCss();
  const m=rkMst(sid),who=m?rkL(`${rkSchNm(sid)}掌門 ${m.nm} 指點：`,`Master ${m.en} of the ${rkSchNm(sid)} advises:`):rkL(`${rkSchNm(sid)}掌門指點：`,`The master of the ${rkSchNm(sid)} advises:`);
  const o=document.createElement("div");o.className="rk-ov";const hid="rkH"+Date.now();
  o.innerHTML=`<div class="rk-card" role="dialog" aria-modal="true" aria-labelledby="${hid}"><h2 id="${hid}">🏮 ${rkEsc(rkTitle(sid,k))}</h2>
    <p class="rk-who">${rkEsc(who)}</p><blockquote>${rkEsc(rkL(tip[0],tip[1]))}</blockquote>
    <div class="rk-row"><button type="button" data-rk="ok" aria-label="${rkEsc(rkL("收下指點，關閉","Take the advice and close"))}">${rkEsc(rkL("收下指點","Thank the master"))}</button></div></div>`;
  const shut=()=>{try{o.remove()}catch(e){}};o.addEventListener("click",e=>{if(e.target===o||(e.target.closest&&e.target.closest("[data-rk=ok]")))shut()});
  document.body.append(o);try{o.querySelector("[data-rk=ok]").focus()}catch(e){}return o}
/* 小卡裡的一段：門派貢獻總帳＋現在的階（這一派沒有迷宮貢獻就不放） */
function rkLineHTML(sid){if(!rkSids().includes(sid))return"";const L=rkLedger(sid),k=rkRankOf(sid),top=RK_TH.length-1;
  const sum=rkL(`門派貢獻：累計 ${L.earned} 點（身上 ${L.bal} 點）`,`School merit: ${L.earned} earned (${L.bal} on hand)`);
  let st;if(k<0)st=rkL("拜入這一派就是記名弟子；地底迷宮帶出來的貢獻已經先幫你記著。","Join this school to become a registered disciple. Merit you bring out of the underground maze is already being counted.");
  else if(k<top){const need=Math.max(0,RK_TH[k+1]-L.earned);st=rkL(`${RK_NM[k][0]}（再 ${need} 點升${RK_NM[k+1][0]}）`,`${RK_NM[k][1]} (${need} more to become ${RK_NM[k+1][1].toLowerCase()})`)}
  else st=rkL(`${RK_NM[k][0]}（最高一階）`,`${RK_NM[k][1]} (highest rank)`);
  rkCss();
  return`<div class="rk-line" data-rk-sid="${rkEsc(sid)}" role="group" aria-label="${rkEsc(rkL("門派貢獻與升階","School merit and rank"))}"><p class="rk-h">🏮 ${rkEsc(sum)}</p><p>${rkEsc(st)}</p>
    <p class="muted">${rkEsc(rkL(`地底迷宮的寶箱給門派貢獻；累計 ${RK_TH[1]} 點升入門、${RK_TH[2]} 點升親傳，升了就不會降。`,`Underground maze chests give school merit. ${RK_TH[1]} earned makes you initiated, ${RK_TH[2]} makes you an inner disciple, and a rank is never lost.`))}</p>
    ${k>=1?`<button type="button" class="jh-link" data-rk-tip="${k}" aria-label="${rkEsc(rkL(`重看${rkSchNm(sid)}掌門給${RK_NM[k][0]}的指點`,`Read the ${rkSchNm(sid)} master's advice for the ${RK_NM[k][1].toLowerCase()} again`))}">${rkEsc(rkL("重看掌門指點","Read the master's advice again"))}</button>`:""}</div>`}
function rkLineBind(box){const d=box&&box.querySelector&&box.querySelector(".rk-line");if(!d)return;const sid=d.dataset.rkSid,b=d.querySelector("[data-rk-tip]");
  if(b)b.onclick=()=>rkCard(sid,+b.dataset.rkTip);
  /* 開小卡時照累計補升（舊存檔、拜師前就賺過的，在這裡一次吐最高那一階） */
  try{setTimeout(()=>{try{const r=rkCheck(sid);if(r&&d.isConnected){const nw=document.createElement("div");nw.innerHTML=rkLineHTML(sid);const e=nw.firstElementChild;if(e){d.replaceWith(e);rkLineBind(box)}}}catch(e){}},300)}catch(e){}}

/* 包 jhMzSave：先把起始值補好（用存檔前的餘額），存完再把這一趟賺的加進累計、照累計升階 */
try{if(typeof jhMzSave==="function"&&!jhMzSave.rk){const s0=jhMzSave;jhMzSave=function(S){const lv=S&&S.lv,sid=lv&&lv.sid,has=!!(lv&&lv.rew&&lv.rew.some(r=>r.k==="gong"));
  if(has){try{rkGot(sid)}catch(e){}}const R=s0.apply(this,arguments);
  if(has){try{rkAdd(sid,rkNum(S.bag&&S.bag.gong)+rkNum(S.rkHint));S.rkHint=0;rkCheck(sid)}catch(e){}}return R};jhMzSave.rk=1}}catch(e){}
/* 包 jhMzUseHint：記下這一趟從身上（S.bag）扣掉的貢獻，算進累計賺過的 */
try{if(typeof jhMzUseHint==="function"&&!jhMzUseHint.rk){const h0=jhMzUseHint;jhMzUseHint=function(S){try{if(S&&S.lv&&S.lv.sid&&S.lv.rew&&S.lv.rew.some(r=>r.k==="gong"))rkGot(S.lv.sid)}catch(e){}const b=S&&S.bag?rkNum(S.bag.gong):0;const R=h0.apply(this,arguments);
  try{const a=S&&S.bag?rkNum(S.bag.gong):0;if(a<b)S.rkHint=rkNum(S.rkHint)+(b-a)}catch(e){}return R};jhMzUseHint.rk=1}}catch(e){}
/* 掌門小卡（07z9b jhSheet）：包 jhKickHTML／jhKickBind 一層，總帳那一段放在最前面 */
try{if(typeof jhKickHTML==="function"&&!jhKickHTML.rk){const k0=jhKickHTML;jhKickHTML=function(sid){let a="";try{a=rkLineHTML(sid)}catch(e){}return a+k0.apply(this,arguments)};jhKickHTML.rk=1}}catch(e){}
try{if(typeof jhKickBind==="function"&&!jhKickBind.rk){const b0=jhKickBind;jhKickBind=function(box){const r=b0.apply(this,arguments);try{rkLineBind(box)}catch(e){}return r};jhKickBind.rk=1}}catch(e){}
/* 稱號清單（07i-codex cxTitles）：每派入門、親傳兩個頭銜 */
try{if(typeof cxTitles==="function"&&!cxTitles.rk){const c0=cxTitles;cxTitles=function(){const L=c0.apply(this,arguments);
  try{const R=rkObj("rkRank");for(const sid of rkSids())for(let k=1;k<RK_TH.length;k++)L.push({t:rkTitle(sid,k),how:rkL(`${rkSchNm(sid)}的門派貢獻累計 ${RK_TH[k]} 點（地底迷宮的寶箱）`,`Earn ${RK_TH[k]} school merit for the ${rkSchNm(sid)} (underground maze chests)`),got:rkJoined(sid)&&rkNum(R[sid])>=k,g:"etc"})}catch(e){}
  return L};cxTitles.rk=1}}catch(e){}
