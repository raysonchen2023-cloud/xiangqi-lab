/* ---------- W174 第二支：星門圍城強敵關借將（12/03；前綴 sgbr／SGBR）----------
   開發者選單定的規格：強敵關（07bhg-elite.js 照解鎖順序第 5、10、15、20 關，載入時在那幾關的 GSV.LV[n] 掛 sgel 屬性）開局前，可以花 3 點「該派貢獻」，
   把隊伍裡一個還沒加入的位置（木棋靈，07pty squadOf 的 wood:1）換成該派弟子助陣：弟子等級＝玩家修為（ptyL）−2，只有那一局有效、每局只能借 1 次。
   該派＝玩家已拜師的門派：先看首頁小人（ptyLook）現在主修的門派（07z9 OSC.act），沒有就照加入順序（PTY.ORDER）找第一位有主修門派的夥伴；
     而且那一派要有門派貢獻總帳（07z9r rkSids）。
   做法（都不改原檔）：
     ① 選關畫面（07sg2 sg2Select）：包一層，在關卡區下面加一列「🏮 借將助陣」；選中的不是強敵關就不出現。
        按下去只是「這一局要借」（SGBR_ARM），還沒扣點；關掉視窗（不是按出戰）、換關、重開選關都會取消；按出戰時包一層 gsvStart 標 go，60 秒內開局才算。貢獻不夠、已借過、沒有空位、沒拜師時按鈕不能按，旁邊寫原因。
     ② 開局（SG2G.boot）：包一層，借了而且是同一關才換那一格：sq＝ptySquad() 的複本，那一格 L＝修為−2、bor＝門派（照舊 wood:1：不帶那位夥伴的招式、靈力，也不能部署後備），
        開局成功才從門派貢獻扣 3 點，借將記號 SGBR_ARM 用掉就清空，所以下一局一定沒有。td.bor＝{sid,pc,L} 跟著這一盤存檔。
     ③ 扣點：sgbrSpend 照 W98 總帳（07z9r rkBal＝各層 jhMzGet 的 gong 加總）從第一層開始往後扣，扣之前先叫 rkGot 補好累計起始值（累計不變、spent 照多 3），
        每次扣點記在 store "sgbrLog"（最多留 50 筆：{sid,n,why,at,bal}），存檔鍵補進 05b 的 JOURNEY_KEYS／JK（跟 07z9r 一樣，不改 05b-save.js）。
     ④ 盤上點子看資訊（07sg2 sg2Who）：借來那一格的名字寫「○○門弟子」，不寫木棋靈。
   英文：這一檔的字都用 sgbrL(中, 英) 直接給兩種。include 在 m.html 07z9r-rank.js 後面（要 rkBal 等；都用 typeof 判斷）。 */
const SGBR_COST=3,SGBR_DLV=2,SGBR_TTL=60*1000,SGBR_LOG_MAX=50;
const sgbrL=(zh,en)=>typeof jhL==="function"?jhL(zh,en):zh;
const sgbrEsc=s=>typeof esc==="function"?esc(s):String(s);
const SGBR_PNM={R:["俥","chariot"],N:["傌","horse"],C:["炮","cannon"],K:["帥","general"],A:["仕","advisor"],B:["相","elephant"],P:["兵","soldier"]};
let SGBR_ARM=null;
try{if(typeof JOURNEY_KEYS!=="undefined"&&!JOURNEY_KEYS.includes("m_sgbrLog")){JOURNEY_KEYS.push("m_sgbrLog");if(typeof JK!=="undefined"&&JK.add)JK.add("m_sgbrLog")}}catch(e){}

/* 強敵關嗎：07bhg-elite.js 載入時把強敵關的 GSV.LV[n] 換成掛了 sgel 屬性的複本（不叫那一檔的函式：前綴只給那一檔用） */
const sgbrElite=n=>{try{const V=typeof GSV!=="undefined"&&GSV.LV?GSV.LV[+n]:null;return!!(V&&V.sgel)}catch(e){return false}};
const sgbrNum=v=>Number.isFinite(+v)&&+v>=0?Math.floor(+v):0;
/* 該派：首頁小人主修的門派，沒有就照加入順序第一位有主修門派的夥伴；那一派要有門派貢獻總帳 */
function sgbrSch(){try{if(typeof oscGet!=="function"||typeof OSC==="undefined"||typeof rkSids!=="function")return"";const o=oscGet(),ok=rkSids();
  const look=typeof ptyLook==="function"?ptyLook():"",ord=typeof PTY!=="undefined"&&PTY.ORDER?PTY.ORDER:[];
  for(const c of[look].concat(ord)){if(!c)continue;if(c!==look&&typeof ptyHas==="function"&&!ptyHas(c))continue;const sid=OSC.act(o,c);if(sid&&ok.includes(sid))return sid}
  return""}catch(e){return""}}
const sgbrSchNm=sid=>{try{if(typeof rkSchNm==="function")return rkSchNm(sid);const S=typeof jhSch==="function"?jhSch(sid):null;return S&&S.nm||sid}catch(e){return sid}};
const sgbrBal=sid=>{try{return sid&&typeof rkBal==="function"?rkBal(sid):0}catch(e){return 0}};
/* 弟子等級＝修為 −2（至少 1） */
const sgbrLv=()=>{let L=1;try{L=typeof ptyL==="function"?ptyL():1}catch(e){}return Math.max(1,Math.min(100,Math.round(+L||1)-SGBR_DLV))};
/* 要換的那一格：照加入順序（PTY.ORDER → 棋種）第一個還沒加入（木棋靈）的位置；沒有回 "" */
function sgbrSlot(sq){if(!sq||typeof sq!=="object")return"";let ord=["R","N","K","A","B","P","C"];
  try{if(typeof PTY!=="undefined"&&PTY.ORDER&&typeof SG2G!=="undefined"&&SG2G.PC_OF)ord=PTY.ORDER.map(c=>SG2G.PC_OF[c]).filter(Boolean)}catch(e){}
  for(const pc of ord){const x=sq[pc];if(x&&x.wood&&!x.bor)return pc}return""}
const sgbrSquad=()=>{try{return typeof ptySquad==="function"?ptySquad():null}catch(e){return null}};
/* 能不能借：空字串＝可以，否則回原因（按鈕不能按時寫在旁邊） */
function sgbrWhy(n){if(!sgbrElite(n))return sgbrL("只有強敵關可以借將","Only elite stages allow a borrowed ally");
  if(SGBR_ARM&&SGBR_ARM.n===+n)return sgbrL("這一局已經借過了","Already borrowed for this battle");
  if(!sgbrSlot(sgbrSquad()))return sgbrL("夥伴都到齊了，沒有空位可以借","Your party is complete; there is no open spot to fill");
  const sid=sgbrSch();if(!sid)return sgbrL("拜入門派以後才能借該派弟子","Join a school first to borrow one of its disciples");
  const b=sgbrBal(sid);if(b<SGBR_COST)return sgbrL(`門派貢獻不夠（要 ${SGBR_COST} 點，身上 ${b} 點）`,`Not enough school merit (need ${SGBR_COST}, you have ${b})`);
  return""}
/* 這一局要借（還沒扣點，開局成功才扣） */
function sgbrArm(n){const w=sgbrWhy(n);if(w)return{err:w};const pc=sgbrSlot(sgbrSquad()),sid=sgbrSch();SGBR_ARM={n:+n,sid,pc,at:Date.now()};return{ok:true,sid,pc,L:sgbrLv()}}
/* 扣門派貢獻：照 W98 總帳各層從第一層往後扣，留紀錄。回 {ok,bal} 或 {ok:false,need,have} */
function sgbrSpend(sid,n,why){n=sgbrNum(n);const have=sgbrBal(sid);if(!sid||!n||have<n||typeof rkLayers!=="function")return{ok:false,need:n,have};
  try{if(typeof rkGot==="function")rkGot(sid)}catch(e){}
  let left=n;for(const L of rkLayers(sid)){if(!left)break;if(!L||!L.key)continue;let o=null;try{o=store.get(L.key,null)}catch(e){}o=o&&typeof o==="object"&&!Array.isArray(o)?o:{};
    const g=sgbrNum(o.gong),a=Math.min(left,g);if(!a)continue;o.gong=g-a;left-=a;try{store.set(L.key,o)}catch(e){}}
  const bal=sgbrBal(sid);let log=null;try{log=store.get("sgbrLog",null)}catch(e){}log=Array.isArray(log)?log:[];
  log.push({sid,n:n-left,why:String(why||""),at:Date.now(),bal});if(log.length>SGBR_LOG_MAX)log.splice(0,log.length-SGBR_LOG_MAX);try{store.set("sgbrLog",log)}catch(e){}
  return{ok:!left,bal}}
/* 開局前：借了、同一關、還沒過期才換那一格（cfg.sq 沒帶＝照隊伍開的那一種）。回 [新 cfg, 借將資料或 null]；記號一律用掉 */
function sgbrApply(cfg){const A=SGBR_ARM;SGBR_ARM=null;if(!A||!A.go||!cfg||typeof SG2G==="undefined"||cfg.mode!==SG2G.MODE||+cfg.lv!==A.n||cfg.sq!==undefined)return[cfg,null];
  if(Date.now()-A.at>SGBR_TTL||!sgbrElite(A.n)||sgbrBal(A.sid)<SGBR_COST)return[cfg,null];
  const sq0=sgbrSquad(),pc=sgbrSlot(sq0);if(!pc)return[cfg,null];const L=sgbrLv(),sq={};for(const k in sq0)sq[k]=Object.assign({},sq0[k]);
  sq[pc]=Object.assign({},sq[pc],{L,bor:A.sid});return[Object.assign({},cfg,{sq}),{sid:A.sid,pc,L}]}
/* 包 SG2G.boot：開局成功才扣點；吐司照 gsvStill 確認還在這一盤 */
try{if(typeof SG2G!=="undefined"&&!SG2G.boot.sgbr){const B1=SG2G.boot;SG2G.boot=function(cfg,P,C){const[c2,bor]=sgbrApply(cfg);const td=B1.call(this,c2,P,C);
  if(bor&&td){const r=sgbrSpend(bor.sid,SGBR_COST,"siege:"+td.lv+":"+bor.pc);if(r.ok){td.bor=bor;sgbrToast(td,bor,P)}else return B1.call(this,cfg,P,C)}   /* 扣不到（照理不會：sgbrApply 剛看過餘額）就照沒借重開 */
  return td};SG2G.boot.sgbr=1}}catch(e){}
function sgbrToast(td,bor,P){if(typeof window==="undefined"||typeof toast!=="function"||typeof setTimeout!=="function")return;const J=P&&P.journey,nm=sgbrSchNm(bor.sid),pn=SGBR_PNM[bor.pc]||["",""];
  const msg=sgbrL(`🏮 ${nm}弟子 Lv ${bor.L} 助陣，守${pn[0]}（花了 ${SGBR_COST} 點門派貢獻，只有這一局）`,`🏮 A ${nm} disciple (Lv ${bor.L}) fights as your ${pn[1]} (${SGBR_COST} school merit spent, this battle only)`);
  setTimeout(()=>{try{if(J&&typeof gsvStill==="function"&&!gsvStill(J)())return;toast(msg)}catch(e){}},4200)}
/* 盤上點子看資訊：借來那一格寫「○○門弟子」 */
try{if(typeof sg2Who==="function"&&!sg2Who.sgbr){const W0=sg2Who;sg2Who=function(td,pc){const r=W0.apply(this,arguments);try{const x=td&&td.sq&&td.sq[String(pc||"").toUpperCase()];
  if(r&&!r.ck&&x&&x.bor)return Object.assign({},r,{nm:sgbrL(sgbrSchNm(x.bor)+"弟子","Disciple of the "+sgbrSchNm(x.bor)),bor:x.bor})}catch(e){}return r};sg2Who.sgbr=1}}catch(e){}

/* ① 選關畫面那一列（只組字串，測試直接叫）：n＝選中的關；不是強敵關回 "" */
function sgbrRowHTML(n){if(!sgbrElite(n))return"";const sid=sgbrSch(),nm=sid?sgbrSchNm(sid):"",armed=!!(SGBR_ARM&&SGBR_ARM.n===+n),why=armed?"":sgbrWhy(n),pc=sgbrSlot(sgbrSquad()),pn=SGBR_PNM[armed?SGBR_ARM.pc:pc]||["",""],L=sgbrLv();
  const say=sid&&pc?sgbrL(`強敵關可以借將：花 ${SGBR_COST} 點${nm}貢獻，請一位${nm}弟子（Lv ${L}）代替木棋靈守${pn[0]}，只有這一局。`,`Elite stage: spend ${SGBR_COST} ${nm} merit to have a ${nm} disciple (Lv ${L}) take the wooden spirit's place as your ${pn[1]}, for this battle only.`)
    :sgbrL(`強敵關可以花 ${SGBR_COST} 點門派貢獻，請該派弟子代替木棋靈助陣一局。`,`On elite stages you can spend ${SGBR_COST} school merit to have a disciple replace a wooden spirit for one battle.`);
  const bal=sid?sgbrL(`（身上 ${sgbrBal(sid)} 點）`,` (${sgbrBal(sid)} on hand)`):"";
  const lb=armed?sgbrL("✓ 這一局已借將","✓ Ally borrowed for this battle"):sgbrL(`🏮 借將助陣（${SGBR_COST} 點）`,`🏮 Borrow an ally (${SGBR_COST} merit)`),off=armed||!!why;
  return`<div class="sgbr-row" role="group" aria-label="${sgbrEsc(sgbrL("借將助陣","Borrow an ally"))}"><p>${sgbrEsc(say+bal)}</p>
<button type="button" class="gsv-chb" data-sgbr="1"${off?' disabled aria-disabled="true"':""}>${sgbrEsc(lb)}</button>${why?`<small class="muted">${sgbrEsc(why)}</small>`:""}</div>`}
function sgbrCss(){if(typeof document==="undefined"||document.getElementById("sgbrCss"))return;const s=document.createElement("style");s.id="sgbrCss";s.textContent=`
.sgbr-row{margin:6px 0;padding:6px 10px;border:1px solid #c8a46a;border-radius:10px;background:#fff6e2;color:#3a2814}
.sgbr-row p{margin:0 0 4px;font-size:13px;line-height:1.5}.sgbr-row button{min-height:40px}.sgbr-row button[disabled]{opacity:.6}
.sgbr-row small{display:block;font-size:12px;margin-top:2px}`;document.head.append(s)}
/* 包 sg2Select：開選關就取消上一次沒用掉的借將；每次點完（原本的處理先跑、換關後）重畫那一列 */
try{if(typeof sg2Select==="function"&&!sg2Select.sgbr){const S0=sg2Select;sg2Select=function(){SGBR_ARM=null;const R=S0.apply(this,arguments);try{sgbrHook()}catch(e){}return R};sg2Select.sgbr=1}}catch(e){}
function sgbrHook(){if(typeof document==="undefined")return;const L=document.querySelectorAll(".modal.gsv-sel"),m=L[L.length-1];if(!m||m.querySelector(".sgbr-box"))return;const ch=m.querySelector(".gsv-chap");if(!ch)return;
  sgbrCss();const box=document.createElement("div");box.className="sgbr-box";ch.after(box);
  const sel=()=>{const c=m.querySelector(".gsv-card.on");return c?+c.dataset.n:0};
  const paint=()=>{const n=sel();if(SGBR_ARM&&SGBR_ARM.n!==n)SGBR_ARM=null;box.innerHTML=sgbrRowHTML(n)};paint();
  m.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-sgbr]");
    if(b){if(b.disabled)return;const r=sgbrArm(sel());try{vibrate(5)}catch(z){}
      if(r.err){try{toast(r.err)}catch(z){}}else{const pn=SGBR_PNM[r.pc]||["",""];try{toast(sgbrL(`🏮 ${sgbrSchNm(r.sid)}弟子 Lv ${r.L} 這一局守${pn[0]}；按「出戰」才扣 ${SGBR_COST} 點`,`🏮 A ${sgbrSchNm(r.sid)} disciple (Lv ${r.L}) will be your ${pn[1]} this battle; ${SGBR_COST} merit is spent when you start`))}catch(z){}}}
    paint()});
  /* 視窗關掉：按「出戰」的話按鈕先關視窗、再同步叫 gsvStart（記號已標 go），這裡不動；其他關法（星槎回航、天賦頁）借將取消 */
  try{const mo=new MutationObserver(()=>{if(m.isConnected)return;mo.disconnect();if(SGBR_ARM&&!SGBR_ARM.go)SGBR_ARM=null});mo.observe(document.body,{childList:true})}catch(e){}}
/* 包 gsvStart：借將記號只認「選關畫面按出戰」那一次開局（標 go）；之後再叫 gsvStart（再打一次、主控台）記號還在就取消，不會偷扣點 */
try{if(typeof gsvStart==="function"&&!gsvStart.sgbr){const G0=gsvStart;gsvStart=function(n){if(SGBR_ARM){if(!SGBR_ARM.go&&SGBR_ARM.n===+n){SGBR_ARM.go=1;SGBR_ARM.at=Date.now()}else SGBR_ARM=null}return G0.apply(this,arguments)};gsvStart.sgbr=1}}catch(e){}
