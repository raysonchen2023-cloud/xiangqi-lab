/* ================= 🍵 一盞茶殘局（第一版）=================
   企劃：xiangqi-db/story/殘局企劃/殘局企劃.md。題庫：xiangqi-db/art/canju/canju-set.json（tools/canju/4_build.js 產生，建置時複製到網站 data/canju/canju-set.json）。

   ── 整合說明（給接手的人）──────────────────────────────
   1. m.html：在 //#include m/07-legend.js 之後加一行 //#include m/07c-canju.js
      （這檔用到 07-legend 的 addXP、hintInfo、useHint、undoLeft、insightN、relicsData、relicsMine、relicImg、relicEra、RELIC_RK，
       和 00-util／01-board／02-shell／05-settings 的 store、esc、toast、vibrate、sheet、closeSheet、confirmBox、setTop、setTabs、Board、actionBar；都有 typeof 防呆）。
   2. route()（11-watch.js）：
        #/canju          → return CanjuDaily(v)
        #/canju/<題號>    → return CanjuPlay(v,decodeURIComponent(<題號>))
      兩個函式都回傳 {}，跟 Theme／jPuzzle 一樣。題號可能含「-」，請整段 decode。
   3. 首頁「今日茶單」小卡：在 Home() 組字串的地方插入 ${canjuCardHTML()}，畫完後呼叫 canjuCardBind(v)
      （小卡本身也帶 data-go="#/canju"，如果首頁統一綁 [data-go] 也會自動生效；canjuCardBind 會順便非同步更新卡上的字）。
      學習頁：加一條 T("k1","#/canju","🍵","一盞茶殘局","","每天 3 題・5～8 分鐘・古譜與大師殘局")。
   4. 預先下載：請把 data/canju/canju-set.json 加進預先下載清單與 preload.json 的內容指紋（題庫改版時手機才會重抓）。
      頁面用 fetch("data/canju/canju-set.json") 讀，跟 data/relics/relics.json 同一種讀法。
   5. 匿名回傳：每解完一題呼叫 XQNet.shareIRT({t:"cj",v:1,aid,r:[[題號,對錯(1/0),提示層數0～4,走錯次數,秒數]]})，
      跟棋力測驗、天賦系統同一個佇列；後台 tools/calibrate-irt.js 目前不認得 t:"cj"，要另外加統計（題目真實答對率 → 校正 d）。
   6. 不會改玩家的朝代設定：書的年代只在畫面上顯示文字標籤（明／清／明清／現代）。
   ──────────────────────────────────────────────────

   存檔：store "cj"＝{r:棋力分（跟題目 d 同一把尺 1～10）,day,list:[{slot,id,st,res}],st:{n,last,best,fz,days,relics,gd 護天符張數,gdMsg 下次打開要說的話},solved:{題號:{at,p,a}},seen:[]}；
        store "cjRun"＝正在解的那一題 {id,path:[自己走過的著法],mist,hl,hintUsed,ans,slow,undo,t0}，每走一步就存。
   茶單每天凌晨 4 點換（cjDay）。一口＋一盞解完（或看完答案）、一壺解完或跳過＝今天完成；連續天數斷一天會自動用掉「每 7 天一次」的免簽，再不夠就用 🛡 護天符（cjGuard）；回饋 844（請假條）：還不夠、只漏了昨天，問要不要用 1 枚將令補（cjLeave）。
   每連續 7 天完成，從玩家還沒拿到的珍品裡掉一件（優先當天題目那本書的朝代）；130 件都收齊後，改成指名一局還沒解的珍品藏局。
   珍品藏局（意見回饋 644）：#/canju/z/<珍品 id> 用同一個解題畫面，但不算茶單；正在解的存在 store "cjRunZ"，不看答案解開記進 store "relicSolved"（07-legend.js）。 */
const CJ0={URL:"data/canju/canju-set.json",SHIP:"data/canju/ship-set.json",SLOT:{sip:["一口","☕"],cup:["一盞","🍵"],pot:["一壺","🫖"]},
  LV:[[2.5,"入門"],[4,"初級"],[5.5,"中級"],[7,"中高級"],[99,"高級"]],ERA:{"明":"ming","清":"qing","明清":"ming","現代":"classic"},
  TYPES:["一步定勝負","短殺","中殺","大師收官","古譜校錯"]};
let CJ_P=null;
/* 意見回饋 684、685：星槎石桌的手擺題（ship-set.json，tools/canju/6_ship.js）只併進 byId、不進 items——不排進今日茶單和自由練習；這個檔抓不到也不影響茶單 */
/* 12/11 判對錯盤查：題目寫「n 步之內將死」，應法樹的正解（tree.o）卻可能有一支要多走幾步才殺（sq162〈朱雲折檻〉的傌七退五要 5 步），
   玩家照那支走會出現「第 5／4 步」還算完美。題庫檔不能隨便改（每日同題名冊記著答案雜湊），所以載入時整理：
   哪一支正解從這一層算起走不完剩下的步數，就移到 tree.s（也能贏、但較慢，不算走錯），s 記從那一步起還要幾步；那一層只剩這一支時照舊不動 */
function cjFitN(node,left){if(!node||!node.o||!(left>0))return;const L=t=>{let m=0;if(t&&t.o)for(const k in t.o){const c=t.o[k];m=Math.max(m,1+(c&&c[1]?L(c[1]):0))}return m};
  const ks=Object.keys(node.o);for(const u of ks){const c=node.o[u],len=1+(c&&c[1]?L(c[1]):0);
    if(len>left&&Object.keys(node.o).length>1){delete node.o[u];(node.s||(node.s={}))[u]=len}else if(c&&c[1])cjFitN(c[1],left-1)}}
/* W477（12/17 盤查 PA001）：古譜校錯題的應法樹（tree.w）有幾步其實也是殺、只是比正解慢，卻被標成 w（贏不下來），玩家走了被判走錯、說明還寫「贏不下來了」。
   題庫檔同樣不改，載入時把 Pikafish 證實是殺的那幾步從 tree.w 移到 tree.s（也能贏、但較慢，不算走錯），數字＝連這一步共幾回合殺。
   fx-zx150-0-17 俥四退一 f9f8：depth 44 mate 16（正解俥四平六 #12）；fx-ys377-0-4 將 e1f1：depth 64 mate 11（正解 #7）。其餘 7 個 w 步 depth 32 只有 +3～+7 兵，照舊判錯 */
const CJ_WSLOW={"fx-zx150-0-17":{f9f8:16},"fx-ys377-0-4":{e1f1:11}};
function cjWSlow(x){const m=x&&CJ_WSLOW[x.id],t=x&&x.tree;if(!m||!t||typeof t.w!=="string")return;const keep=[];
  for(const e of t.w.split(";")){const[u,c]=e.split(" ");if(c==="w"&&m[u]&&!(t.o&&t.o[u]))(t.s||(t.s={}))[u]=m[u];else keep.push(e)}t.w=keep.join(";");delete t._w}
/* W509（12/19，盤查 PA003 後半）：這 23 個著法其實還有強制殺、只是超過剩下的步數，說明卻寫「讓對方的將逃掉了」（代碼 w）；
   題目在每日名冊（daily-roster.json 記了整棵樹的雜湊），改題庫會讓 verify-daily 對不上，所以照 W477 的做法在載入時把代碼改成 x（N 步之內收不下來），照舊判錯。
   鍵＝路徑（我方、對方著法依序接起來，空字串＝第一步）；Pikafish depth 30 逐條驗過（子代理 a003.log）。另外 20 個已在 #816 改題庫 */
const CJ_WX={"lk047":{"":["a4b4","c4c5","c4e4","a4a1","c4g4","a4a5","c4b4"]},"sq165c6":{"d6d7e0d0":["f8f2","f8f6"]},"sq405c4":{"g8f8d1e1f1f2e0d0":["a7c6"]},"jz010":{"e8e9d9e9":["i7h5","i7g8"]},"gm2011-24A44KA1r1r":{"g4g7f7f8a7c8d7e8c8e7e8f9e7d9f8e8":["g7d7"]},"sq151c5":{"":["b5b9","b5h5","e1d0"]},"gm1991-7P4BA33K59b":{"d4c2d5b6d7d8e2g0e8d7b6d5":["e6e3"],"d4c2d5b6d7d8e2g0e8f9i3i4e6d6b6d7":["d6g6"]},"sq323":{"h7h1e1e0d0e0c5e7":["f2c2","e0d0"]},"mr030":{"c7d9c1c9f8f9e9f9g8f8f9e9f8e8e9f9":["e2e3"]},"mr020":{"c8d8d9e9d8e8e1e8f8e8f7e8a9c8e9d9":["h0i0"]},"gm1999-P6P7P5K399b":{"e8f7h6f5":["e9e8"]}};
function cjWx(x){const m=x&&CJ_WX[x.id];if(!m||!x.tree)return;for(const[p,us]of Object.entries(m)){let N=x.tree;const mv=cjSplit(p);
  for(let i=0;N&&i<mv.length;i+=2){const c=N.o&&N.o[mv[i]];N=c&&c[0]===mv[i+1]?c[1]:null}if(!N||typeof N.w!=="string")continue;
  N.w=N.w.split(";").map(e=>{const q=e.split(" ");if(us.includes(q[0])&&(q[1]==="w"||q[1]==="d"))q[1]="x";return q.join(" ")}).join(";");delete N._w}}
function cjData(){return CJ_P||(CJ_P=Promise.all([fetch(CJ0.URL).then(r=>{if(!r.ok)throw new Error("題庫載入失敗（"+r.status+"）");return r.json()}),fetch(CJ0.SHIP).then(r=>r.ok?r.json():null).catch(()=>null)])
  .then(([d,s])=>{d.byId={};for(const x of d.items){d.byId[x.id]=x;cjWSlow(x);cjWx(x);if(x.tree&&!x.hold&&(x.n|0)>0)cjFitN(x.tree,x.n|0)}if(s&&Array.isArray(s.items))for(const x of s.items)if(!d.byId[x.id])d.byId[x.id]=x;return d}).catch(e=>{CJ_P=null;throw e}))}
const cjPad=n=>String(n).padStart(2,"0");
function cjDay(t){const d=new Date((t==null?Date.now():t)-4*36e5);return d.getFullYear()+"-"+cjPad(d.getMonth()+1)+"-"+cjPad(d.getDate())}
const cjDN=k=>Math.round(Date.parse(k+"T12:00:00Z")/864e5);
/* 12/16 W488（PA038）：一盞茶（cjRun）、每日同題（DQ.RK，今天和補玩共用）一種玩法只有一格解題進度，換去開另一題再回來，這一題的走錯次數、看過答案、走到哪一步整份歸零
   （照答案走完記成全綠、完美）。改成：換題時把手上那一題的進度收進同一格的 pk（只留今天的、最多 6 題），回來時拿回來接著用；解完的那一題不收。
   cjPkSwap(RK,old,id)＝{r:這一題收著的進度（沒有＝null）, pk:換題後要帶著的 pk（沒有＝null）}；其他玩法（星槎、古戰場…）照舊一題一格 */
function cjPkSwap(RK,old,id){if(!(RK==="cjRun"||(typeof DQ!=="undefined"&&RK===DQ.RK)))return{r:null,pk:null};
  const d=cjDay(),runs=Object.assign({},old&&old.pk&&old.pk.day===d&&old.pk.runs||{});
  if(old&&old.id&&old.id!==id&&(old.path&&old.path.length||old.mist||old.ans||old.hl||old.hintUsed||old.undo||old.tryN)){const o=Object.assign({},old);delete o.pk;runs[old.id]=o}
  const r=runs[id]||null;delete runs[id];const ks=Object.keys(runs);while(ks.length>6)delete runs[ks.shift()];
  return{r,pk:Object.keys(runs).length?{day:d,runs}:null}}
const cjLv=d=>CJ0.LV.find(x=>d<=x[0])[1];
/* W206（11/28 外部唯讀審核第 20 項）：題數、題型照題庫實際算，不寫死。
   古譜＝不是《特級大師對局》的題（511）、大師實戰＝《特級大師對局》（110）；殺棋題（n≥2、不是古譜校錯）分「將死」和「困斃」（題庫 kill＝"困斃"，跟 W160 的 cjTask 一致）。
   「解過」＝一盞茶題庫（D.items）裡、不看答案解開的題，以題號去重：星槎手擺題（ship-set，只在 byId）、看答案走完的都不算，解過數不會超過題庫。 */
const cjIsGm=P=>((P&&P.src)||{}).book==="特級大師對局";
const cjIsStale=P=>!!P&&P.kill==="困斃";   /* 跟 W160 的 cjTask 同一個判斷（題庫 kill＝"困斃"） */
function cjGoal(P){if(P.task)return"task";if(P.t==="古譜校錯")return"fix";if(P.n===1)return"keep";return cjIsStale(P)?"stale":"mate"}
function cjSetCount(D){const L=(D&&D.items)||[],o={n:L.length,gu:0,gm:0,mate:0,stale:0};for(const P of L){if(cjIsGm(P))o.gm++;else o.gu++;const g=cjGoal(P);if(g==="mate")o.mate++;else if(g==="stale")o.stale++}return o}
const cjSolvedRec=(o,perfect,ans)=>({at:Date.now(),p:perfect?1:0,a:ans&&!(o&&!o.a)?1:0});   /* 以前不看答案解開過，這次看答案也還算解過 */
const cjSolvedOk=(S,id)=>{const x=S&&S.solved&&S.solved[id];return!!x&&!x.a};
const cjSolvedN=(D,S,f)=>((D&&D.items)||[]).filter(x=>(!f||f(x))&&cjSolvedOk(S,x.id)).length;
function cjInitR(){const RK=["新手","入門1","入門2","入門3","業1","業2","業3","業4","業5","業6","業7","業8","業9","專1","專2"],qb=store.get("quizBest",null),i=qb?RK.indexOf(qb.rank):-1;return i>=0?Math.round((2+i*.45)*10)/10:3}
function cjState(){const S=store.get("cj",null)||{};if(!(S.r>0))S.r=cjInitR();S.st=S.st||{n:0,last:"",best:0,fz:"",days:0,relics:0};S.solved=S.solved||{};S.seen=S.seen||[];if(cjGuard(S))cjSave(S);return S}
/* 🛡 護天符（Gemini 評估、開發者 11/8 核准；像 Duolingo 的連勝凍結）：每連續 7 天得 1 張，最多存 2 張（st.gd）。
   漏了日子，一讀茶單狀態就結算：先用「每 7 天一次」的免簽，不夠再用護天符，一張補一天；補得起才用，連續天數照算（補的那幾天不加天數），st.last 記成昨天；
   補不起就不動（護天符留著），照舊斷掉重算。用掉時記 st.gdMsg，下次打開跳一句提示（cjGuardNote）。 */
const CJ_GD_MAX=2;
function cjGuard(S){const T=S.st;if(!T||!T.last||!(T.n>0))return false;const k=cjDay(),miss=cjDN(k)-cjDN(T.last)-1;if(miss<1)return false;
  const fzOk=!T.fz||cjDN(k)-cjDN(T.fz)>=7,gd=Math.min(CJ_GD_MAX,T.gd|0);if(miss>(fzOk?1:0)+gd)return false;
  const useF=fzOk?1:0,useG=miss-useF;if(useF)T.fz=k;T.gd=gd-useG;T.last=cjDay(Date.now()-864e5);
  const w=miss===1?"昨天沒來":`這 ${miss} 天沒來`,by=useG&&useF?`免簽和 ${useG} 張護天符`:useG?(useG>1?`${useG} 張護天符`:"護天符"):"這 7 天一次的免簽";
  T.gdMsg=`${w}，${by}替你守住了連續 ${T.n} 天。`+(useG?`（護天符還剩 ${T.gd} 張）`:"");return true}
function cjGuardNote(){try{const S=cjState(),m=S.st.gdMsg;if(!m)return;S.st.gdMsg="";cjSave(S);
  if(document.querySelector("#sheet,.modal"))return toast("🛡 "+m);
  modal(`<div class="em">🛡</div><h2>連續天數守住了</h2><p style="line-height:1.8">${esc(m)}</p><p class="muted" style="font-size:13px">一盞茶每連續 7 天得 1 張護天符，最多存 2 張。漏了日子先用每 7 天一次的免簽，不夠再自動用護天符，一張補一天。</p>`,[["好",null]])}catch(e){}}
setTimeout(cjGuardNote,6000);
const cjSave=S=>store.set("cj",S);
function cjRand(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}}
/* 評比第 13 輪 F1（每日同題的方格）：解題中每一步的紀錄 R.sx＝{第幾步:{m:走錯幾次,h:用到第幾層提示}}；f＝"m"／"h"，add＝累加（悔棋符收回時 v＝-1），不然取最大 */
function cjSx(R,i,f,v,add){if(!R)return;const X=R.sx||(R.sx={}),e=X[i]||(X[i]={m:0,h:0});e[f]=add?Math.max(0,(e[f]|0)+v):Math.max(e[f]|0,v|0)}
function cjAid(){let a=store.get("anonId",null);if(!a){a=Math.random().toString(36).slice(2,10);store.set("anonId",a)}return a}

/* W326（12/03，Windows Claude 2 的子代理做 W213 時實測）：解題頁走錯時 note 是一整段多行文字（💬 原因＼n對方的反駁：著法　著法＼n這步不行：…），
   07i18n 的 MutationObserver 一個文字節點整段查字典，對不上就整段不翻，連「對方的反駁」也留中文；著法之間的全形空白也不是翻譯器的切段符號。
   英文介面時這裡先逐行處理：已知的標籤換英文、剩下照全形空白切段，每段交給 i18nText（07i18n）翻，翻不出的保留原文。中文介面原樣不動 */
const CJ_NOTE_EN=[[/^對方的反駁：/,"Opponent's refutation: "],[/^這步不行：/,"Why it fails: "],[/^對方應：/,"Opponent replies: "],[/^後續 (\d+)：/,"Follow-up $1: "]];
function cjNoteEn(t){t=String(t==null?"":t);let en=false;try{en=typeof i18nLang==="function"&&i18nLang()==="en"}catch(e){}if(!en||typeof i18nText!=="function")return t;
  const seg=x=>{if(!x)return x;let r=null;try{r=i18nText(x)}catch(e){}return r==null?x:r};
  return t.split("\n").map(l=>{if(!l)return l;let pre="",rest=l;if(rest.startsWith("💬 ")){pre="💬 ";rest=rest.slice(3)}
    for(const[re,en2]of CJ_NOTE_EN){const m=rest.match(re);if(m){pre+=en2.replace("$1",m[1]||"");rest=rest.slice(m[0].length);break}}
    let w=null;try{w=i18nText(rest)}catch(e){}return pre+(w!=null?w:rest.split("　").map(seg).join("  "))}).join("\n")}
/* ---------- 今日茶單 ---------- */
function cjToday(D,S){const k=cjDay();if(S.day===k&&Array.isArray(S.list)&&S.list.length===3&&S.list.every(x=>D.byId[x.id]))return S.list;
  const wd=new Date(Date.parse(k+"T12:00:00Z")).getUTCDay(),wkend=wd===0||wd===6,R=cjRand(k+cjAid()),used=new Set(),skip=new Set([...S.seen,...Object.keys(S.solved),...(typeof cjReserved==="function"?cjReserved():[]),...(typeof shipReserved==="function"?shipReserved(D):[]),...(typeof shipMoreIds==="function"?shipMoreIds():[])]);   /* 意見回饋 762：石桌續局分到的題也不排進茶單 */   /* 意見回饋 674：星槎主場殘局的題也不排進茶單 */   /* 意見回饋 658：棋史卡、輿圖遊歷、消寒圖的題不排進茶單（07e-garden2.js cjReserved） */
  const want=[["sip",["一步定勝負","短殺"],S.r-1.5],["cup",["短殺","中殺","大師收官"],S.r],["pot",wkend?["古譜校錯","中殺","大師收官"]:["中殺","大師收官","古譜校錯"],S.r+1]];
  S.list=want.map(([slot,ts,tg])=>{const w=slot==="pot"&&wkend?2.5:.4;let pool=D.items.filter(x=>ts.includes(x.t)&&!skip.has(x.id)&&!used.has(x.id));if(!pool.length)pool=D.items.filter(x=>ts.includes(x.t)&&!used.has(x.id));
    if(slot==="pot"&&typeof twPotPool==="function"){try{const P=twPotPool(pool,k);if(P&&P.length)pool=P}catch(e){}}   /* W170②（12/03）：一壺改從今日聽風那一派的殺法挑（07sfz-teawind.js）；挑不到照原樣 */
    let best=pool[0]||D.items[0],bs=1e9;for(const x of pool){const s=Math.abs(x.d-tg)+ts.indexOf(x.t)*w+R()*1.2;if(s<bs){bs=s;best=x}}used.add(best.id);return{slot,id:best.id,st:"todo"}});
  S.day=k;cjSave(S);return S.list}
const cjCleared=L=>!!L&&L.length===3&&L[0].st==="done"&&L[1].st==="done"&&(L[2].st==="done"||L[2].st==="skip");
function cjStreakNow(S){const T=S.st,k=cjDay();const fzOk=!T.fz||cjDN(k)-cjDN(T.fz)>=7;if(!T.last)return{n:0,fzOk,today:false};const g=cjDN(k)-cjDN(T.last);
  return{n:g<=1||(g===2&&fzOk)?T.n:0,fzOk,today:g===0,willFz:g===2&&fzOk}}
function cjStreakHit(S){const k=cjDay(),T=S.st;if(T.last===k)return null;let msg="";const g=T.last?cjDN(k)-cjDN(T.last):99;
  if(g===1)T.n++;else if(g===2&&(!T.fz||cjDN(k)-cjDN(T.fz)>=7)){T.n++;T.fz=k;msg="昨天沒來，自動用掉這 7 天一次的免簽，連續天數照算。"}else{if(g===2&&T.n>0&&cjLeaveOk(T,k))T.lvBk={k,n:T.n};T.n=1}   /* 回饋 844（請假條）：只漏了昨天、還沒交請假條就先把今天解完了，記下斷掉前的天數，今天回茶單還能補 */
  T.last=k;T.best=Math.max(T.best||0,T.n);T.days=(T.days||0)+1;let gd=0;if(T.n%7===0&&(T.gd|0)<CJ_GD_MAX){T.gd=(T.gd|0)+1;gd=T.gd}   /* 每連續 7 天得 1 張護天符 */
  return{msg,relic:T.n%7===0,n:T.n,gd}}
/* 回饋 844（請假條）：免簽、護天符都補不起、只漏了「昨天」一天時，打開一盞茶問「要不要用 1 枚將令補上昨天？」（將令＝07-legend.js 的 lingN／lingAdd，章回棋路隱藏殘局、雲河棋寇、千秋盃會給）。
   每 7 天最多交 1 張（st.lv＝交的那天）；補的那天不算解題、不給題目獎勵，只保住天數（跟護天符一樣，補的那天不加天數）。
   兩種情況：①今天還沒完成（st.last＝前天）→ 補上就把 st.last 改成昨天；②今天已經先完成、天數被重算成 1（cjStreakHit 記了 st.lvBk）→ 補上＝斷掉前的天數＋今天這一天。
   今天第一次打開茶單自動問一次（st.lvAsk），之後茶單上留一顆「📝 請假條」按鈕；沒有將令就說明怎麼拿。 */
const CJ_LV_COST=1;
const cjLeaveOk=(T,k)=>!T.lv||cjDN(k)-cjDN(T.lv)>=7;
function cjLeave(S){const T=S&&S.st,k=cjDay();if(!T||!cjLeaveOk(T,k))return null;
  if(T.lvBk&&T.lvBk.k===k&&T.last===k&&T.n===1&&T.lvBk.n>0)return{n:T.lvBk.n,after:true};
  if(T.last&&T.n>0&&cjDN(k)-cjDN(T.last)===2)return{n:T.n,after:false};return null}
function cjLeaveUse(S){const L=cjLeave(S);if(!L||typeof lingN!=="function"||lingN()<CJ_LV_COST)return null;const T=S.st,k=cjDay();lingAdd(-CJ_LV_COST);T.lv=k;T.lvN=(T.lvN|0)+1;let hit=null;
  if(L.after){T.n=L.n+1;T.best=Math.max(T.best||0,T.n);delete T.lvBk;let gd=0;if(T.n%7===0&&(T.gd|0)<CJ_GD_MAX){T.gd=(T.gd|0)+1;gd=T.gd}if(T.n%7===0)hit={msg:"",relic:true,n:T.n,gd}}
  else T.last=cjDay(Date.now()-864e5);
  cjSave(S);return{hit,n:T.n,after:L.after}}
function cjLeaveAsk(v,D,force){try{const S=cjState(),L=cjLeave(S),k=cjDay();if(!L)return;if(!force){if(S.st.lvAsk===k||document.querySelector(".modal"))return;S.st.lvAsk=k;cjSave(S)}
  const n=typeof lingN==="function"?lingN():0,ic=typeof HIDN!=="undefined"?HIDN.ic:"🪙",rd=typeof ROAD_NAME!=="undefined"?ROAD_NAME:"章回棋路";
  const how=`<p class="muted" style="font-size:13px;line-height:1.7;text-align:left;margin:8px 0 0">${ic} 將令怎麼拿：${rd}收到「車」的時候，有機會出現隱藏殘局，解開得 1 枚；星槎航行遇到雲河棋寇，擋住了也可能掉 1 枚；千秋盃打進名次也會發。</p>`;
  const lead=L.after?"昨天沒來，今天的連續天數重新從 1 算了。":"昨天沒來喝茶，這 7 天的免簽已經用過，也沒有護天符可以補。";
  if(n<CJ_LV_COST)return modal(`<div class="em">📝</div><h2>請假條</h2><p style="line-height:1.8">${lead}用 1 枚將令寫一張請假條，就能補上昨天、連續 ${L.n} 天接回去。可是你現在還沒有將令。</p>${how}`,[["知道了",null]]);
  modal(`<div class="em">📝</div><h2>要不要寫請假條？</h2><p style="line-height:1.8">${lead}<br>要不要用 <b>1 枚將令</b>補上昨天？連續 <b>${L.n}</b> 天就能接回去${L.after?"，今天也算一天":""}。</p><p class="muted" style="font-size:13px;line-height:1.7">每 7 天最多補 1 天，只能補昨天；補的那天不算解題、沒有題目獎勵，只保住天數。你有 ${n} 枚將令。</p>`,
    [["📝 用 1 枚將令補上",()=>{const r=cjLeaveUse(cjState());if(!r)return toast("這張請假條用不了（可能已經補過了）");vibrate([15,30,15]);toast(`📝 請假條交了！連續 ${r.n} 天接回去了（將令還剩 ${lingN()} 枚）`);
      if(v&&v.isConnected)CanjuDaily(v);if(r.hit)setTimeout(()=>cjAfterClear(r.hit,cjState(),D),600)}],["不用了",null,true]])}catch(e){}}
/* 連續 7 天：從還沒拿到的珍品裡掉一件（優先 era 那個朝代），跟公園掉落同一套權重與存法 */
async function cjRelic(era,o){if(typeof relicsData!=="function"||typeof relicsMine!=="function")return null;const R=await relicsData(),mine=relicsMine();   /* o.quiet：先不播開箱，呼叫的地方自己挑時機播 relicFx（07g-battle.js） */
  const eras=[era].concat(Object.keys(R).filter(e=>e!==era));
  for(const e of eras){const L=R[e];if(!Array.isArray(L))continue;const have=mine[e]||[],left=L.filter(x=>!have.includes(x.id));if(!left.length)continue;
    const W={common:70,rare:25,legend:5},tot=left.reduce((a,x)=>a+(W[x.rarity]||10),0);let r=Math.random()*tot,it=left[0];for(const x of left){r-=W[x.rarity]||10;if(r<=0){it=x;break}}
    mine[e]=have.concat(it.id);store.set("relics",mine);const N=(((await relicsData())||{})[e]||L).length;   /* W300：分母重讀完整清單，不吃 07v2 杜虎符的暫換 */
    if(!(o&&o.quiet)&&typeof relicFx==="function")relicFx(e,it,{from:(o&&o.from)||"一盞茶連續 7 天的獎勵",cnt:`${typeof relicEra==="function"?relicEra(e):e}的珍品 ${mine[e].length}／${N}`});return{era:e,it}}   /* Gemini 評估 11/8：得到珍品統一播開箱（07i-codex.js） */
  /* 意見回饋 644：珍品都收齊了——改成指名一局還沒解的藏局（優先 era 那個朝代）；藏局也全解開了才回傳 null */
  const Z=store.get("relicSolved",{}),cand=[];for(const e of eras)for(const x of R[e]||[])if(x.cj&&!Z[x.id])cand.push({era:e,it:x});if(!cand.length)return null;
  const pref=cand.filter(c=>c.era===era),pool=pref.length?pref:cand;return{...pool[Math.floor(Math.random()*pool.length)],named:true}}
const cjAllRelics=()=>typeof relicsMine==="function"&&Object.values(relicsMine()).reduce((a,x)=>a+(x||[]).length,0)>=130;
const cjZBind=b=>b.querySelectorAll("[data-rlgo]").forEach(y=>y.onclick=()=>{if(typeof relicGo==="function")return relicGo(y.dataset.rlgo);closeSheet();location.hash="#/canju/z/"+encodeURIComponent(y.dataset.rlgo)});

/* ---------- 出處、文字 ---------- */
/* 11/17 第 20 輪 E N20-7：大師對局的出處是「年份 中文賽事名」（60 種賽事，很多是贊助盃名）→ 英文介面：賽事名翻得出（外掛字典的賽事 pat）就寫英文，翻不出就寫 Grandmaster game */
function cjGmEn(s){try{if(typeof i18nLang!=="function"||i18nLang()!=="en")return null;const t=typeof i18nText==="function"?i18nText(String(s.title||"")):null;return`${esc(s.year||"")} ${esc(t!=null&&!/[㐀-鿿]/.test(t)?t:"Grandmaster game")}`.trim()}catch(e){return null}}
function cjSrc(P,long){const s=P.src||{};if(s.book==="特級大師對局"){const g=cjGmEn(s);if(g)return g}if(s.book==="星槎石桌")return(typeof provChip==="function"?provChip(P):"")+"星槎石桌・"+esc(s.title);   /* 11/11 Gemini 架構報告第四項：手擺題標【遊戲創作】（00-util.js provChip） */   /* 意見回饋 685：手擺題不是古譜，不寫年份 */if(s.book==="特級大師對局")return`${esc(s.year)} ${esc(s.title)}${long&&s.red&&s.black?`・${esc(s.red)} 對 ${esc(s.black)}${s.result?"（"+esc(s.result)+"）":""}`:""}`;
  {const nn=String(s.no||"").match(/\d+/);if(nn&&s.book&&typeof i18nLang==="function"&&i18nLang()==="en")return`《${esc(s.book)}》 No. ${nn[0]}`}   /* 11/17 第 19 輪 E19-5（2.1 在地化）：英文介面古譜的〈題名〉（551 個）沒有英文，題頭會留一段中文 → 寫書名＋局號（外掛字典 pat 把「《書名》 No. 局號」換成英文書名） */
  return`《${esc(s.book)}》〈${esc(s.title)}〉${long&&s.no?" "+esc(s.no):""}${long&&s.part?"・"+esc(s.part):""}`}
const cjEra=P=>(P.src||{}).era?`<span class="cj-era">${esc(P.src.era)}</span>`:"";
/* W509（盤查 PA004）：jc106、sq423c8 標「困斃」，部分正解分支其實收在將死；題目在每日名冊、kill 不能改（test-w160 也釘 10 題），題目說明補一句（名單寫在函式裡，test-w160 只切 cjTask 這段） */
function cjTask(P){if(P.task)return P.task;if(P.t==="古譜校錯")return`古譜這裡走了「${P.book.cn}」。Pikafish 認為這步可以更好——你找得到嗎？`;
  if(P.n===1)return P.t==="大師收官"?"大師當年在這裡只有一步能保住勝勢，找出來":"只有一步能保住勝勢，找出來";if(P.kill==="困斃"&&({jc106:1,sq423c8:1})[P.id])return`${P.n} 步之內困斃對方：走到對方沒有棋可走，有些變化最後是將死，一樣算過關（對方每步都會用最頑強的應法）`;return P.kill==="困斃"?`${P.n} 步之內困斃對方：走到對方沒有棋可走（對方每步都會用最頑強的應法）`:`${P.n} 步之內將死對方（對方每步都會用最頑強的應法）`}   /* W160（11/26 外部複審）：多步題有 10 題是困斃（題庫 kill＝"困斃"），不能統稱將死 */
const cjWhy=(P,c)=>c==="x"?(P.n===1?"對方還有棋可走，緩過氣來了。":`對方緩過氣來，${P.n} 步之內收不下來了。`):c&&c[0]==="m"?`對方反過來 ${c.slice(1)} 回合就能殺你。`:c==="l"?"局面反而變差了。":c==="d"?"這樣只能和棋。":c==="w"?(P.n===1?"還有優勢，但贏不下來了。":"還算不錯，但讓對方的將逃掉了。"):"這步不在解答裡。";
const cjSplit=s=>String(s||"").match(/.{4}/g)||[];
function cjW(N){if(!N._w){N._w={};for(const e of String(N.w||"").split(";")){if(!e)continue;const[u,c,l]=e.split(" ");N._w[u]={c,line:cjSplit(l)}}}return N._w}
function cjFeat(C,b,s,u){const f=C.parseSq(u.slice(0,2)),t=C.parseSq(u.slice(2,4)),nb=C.make(b,f,t),PN={R:"車",N:"馬",C:"炮",P:"兵",K:"帥",A:"士",B:"象"};
  return{check:C.inCheck(nb,C.opp(s)),cap:!!b[t],sac:C.legal(nb,C.opp(s)).some(([,y])=>y===t),piece:PN[b[f].toUpperCase()],f,t}}
function cjHint1(F,P){const a=[P.t==="古譜校錯"?(F.check?"這步要將軍":"這步不是將軍"):(F.check?"先將軍":"不用急著將軍，先走一步安靜的棋")];if(F.sac)a.push("要捨得：走過去的子對方吃得到");else if(F.cap)a.push("可以吃子");a.push("關鍵在你的"+F.piece);return a.join("；")+"。"}

/* ---------- 樣式（執行時注入一次） ---------- */
function cjCSS(){if(document.getElementById("canju-css"))return;const st=document.createElement("style");st.id="canju-css";st.textContent=`
.cj-wrap{padding:12px 12px 24px;display:flex;flex-direction:column;gap:10px}
.cj-head{display:flex;align-items:center;gap:12px}.cj-head .cj-big{font-size:40px;line-height:1}.cj-head b{font-family:var(--serif);font-size:19px}
.cj-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.cj-chips span{font-size:12.5px;padding:3px 9px;border-radius:999px;background:var(--bg);border:1px solid var(--line)}
.cj-tea{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;cursor:pointer}
.cj-tea .cj-ic{font-size:32px;line-height:1;flex:none}.cj-tea .tx{flex:1;min-width:0}.cj-tea .tx b{display:block;font-size:16px}.cj-tea .tx small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cj-tea .cj-st{flex:none;font-size:13px;font-weight:700;color:var(--accent)}.cj-tea.done{opacity:.72}.cj-tea.done .cj-st{color:#2E8B57}
.cj-era{display:inline-block;font-size:11px;padding:0 6px;border-radius:6px;border:1px solid var(--line);margin-right:4px;color:var(--muted);vertical-align:1px}
.cj-skip{align-self:flex-end;font-size:12.5px;color:var(--muted);text-decoration:underline;padding:0 4px}
.cj-sec{font-weight:900;font-size:14px;margin:8px 2px 0;color:var(--muted)}
.cj-types{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.cj-types button{border:1px solid var(--line);background:var(--card);border-radius:12px;padding:10px;text-align:left;font:inherit;color:inherit}
.cj-types button b{display:block;font-size:14.5px}.cj-types button small{color:var(--muted);font-size:12px}
.cj-top{padding:6px 12px 0;font-size:13.5px;line-height:1.5}.cj-top b{font-size:14.5px}
.cj-note{white-space:pre-wrap;line-height:1.6}
.cj-th{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.cj-th small{color:var(--muted);font-size:11.5px}.cj-th button{font:inherit;font-size:13px;padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:inherit}.cj-th .g{flex-basis:100%;font-size:12px;color:var(--muted);margin-top:2px}
.view.fixed .cj-note,.view.fixed #stat,.view.fixed .cj-step{flex:0 0 auto}.view.fixed .cj-note{max-height:22vh;overflow:auto}   /* 11/9 開發者截圖：答對後「後續 1：…」被下一步按鈕蓋住；文字列不准被壓扁，讓棋盤縮一點 */
.cj-card p{margin:6px 0;line-height:1.7}.cj-card .cj-q{border-left:3px solid var(--accent);padding:4px 10px;background:var(--bg);border-radius:0 8px 8px 0}
.cj-card .cj-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.cj-card .cj-row .btn{flex:1 1 140px;margin-top:0}
.cj-relic{display:flex;gap:12px;align-items:center;border:1px solid #C9962B;border-radius:12px;padding:8px;margin-top:8px}.cj-relic .im{width:72px;height:72px;flex:none;display:flex;align-items:center;justify-content:center;font-size:44px}
.cj-home{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:0 0 8px}.cj-home .cj-hi{font-size:30px}.cj-home .tx{flex:1;min-width:0}.cj-home small{display:block;color:var(--muted);font-size:12.5px}
`;document.head.append(st)}

/* ---------- 首頁小卡 ---------- */
function cjCardText(){const S=cjState(),k=cjDay(),L=S.day===k?S.list:null,done=L?L.filter(x=>x.st==="done"||x.st==="skip").length:0,T=cjStreakNow(S);
  const t=L?(cjCleared(L)?"今天的茶喝完了 ✔":`今日茶單 ${done}／3`):"今日茶單・3 題";
  const s=(T.n?`🔥 連續 ${T.n} 天・`:"")+(L&&cjCleared(L)?`再 ${7-(T.n%7)} 天${cjAllRelics()?"指名一局珍品藏局":"得一件珍品"}`:"每天 3 題・5～8 分鐘");return{t,s}}
function canjuCardHTML(){cjCSS();const x=cjCardText();return`<button class="card cj-home" id="cjHome" data-go="#/canju"><span class="cj-hi">🍵</span><span class="tx"><b id="cjHomeT">${esc(x.t)}</b><small id="cjHomeS">${esc(x.s)}</small></span><b class="go">›</b></button>`}
function canjuCardBind(el){const c=el&&(el.id==="cjHome"?el:el.querySelector&&el.querySelector("#cjHome"));if(!c)return;c.onclick=()=>{if(typeof vibrate==="function")vibrate(5);location.hash="#/canju"};
  cjData().then(D=>{if(!c.isConnected)return;const S=cjState();cjToday(D,S);const x=cjCardText(),a=c.querySelector("#cjHomeT"),b=c.querySelector("#cjHomeS");if(a)a.textContent=x.t;if(b)b.textContent=x.s}).catch(()=>{})}

/* ---------- 今日茶單頁 ---------- */
function CanjuDaily(v){cjCSS();setTop("🍵 一盞茶殘局","#/hub/learn");if(typeof setTabs==="function")setTabs(true,"#/");v.className="view";v.innerHTML='<div class="pad muted">茶單準備中…</div>';
  setTimeout(cjGuardNote,400);cjData().then(D=>{if(!v.isConnected)return;const S=cjState(),L=cjToday(D,S),T=cjStreakNow(S),run=store.get("cjRun",null),nSolved=cjSolvedN(D,S),CC=cjSetCount(D);   /* W206：只算題庫裡不看答案解開的題 */
    const stTxt=x=>{if(x.st==="done")return x.res&&x.res.a?"👁 看過答案":x.res&&x.res.p?"✔ 完美":"✔ 解開";if(x.st==="skip")return"跳過";const rr=run&&run.id===x.id?run:run&&run.pk&&run.pk.day===cjDay()&&run.pk.runs?run.pk.runs[x.id]:null;if(rr&&rr.path&&rr.path.length)return`解到第 ${rr.path.length+1} 步`;return"開始 ›"};
    const tea=x=>{const P=D.byId[x.id],[nm,ic]=CJ0.SLOT[x.slot];return`<button class="cj-tea${x.st==="done"||x.st==="skip"?" done":""}" data-id="${esc(x.id)}"><span class="cj-ic">${ic}</span><span class="tx"><b>${nm}・${esc(P.t)}</b><small>${cjEra(P)}${cjLv(P.d)}・${cjSrc(P)}</small></span><span class="cj-st">${stTxt(x)}</span></button>`};
    const cnt=t=>{const a=D.items.filter(x=>x.t===t);return`${a.filter(x=>cjSolvedOk(S,x.id)).length}／${a.length}`};
    const left=7-(T.n%7),LV=cjLeave(S);   /* 回饋 844（請假條）：可以補昨天時，茶單上多一顆按鈕 */
    v.innerHTML=`<div class="cj-wrap">
      <div class="card"><div class="cj-head"><span class="cj-big">🍵</span><div style="flex:1;min-width:0"><b>今日茶單</b><div class="muted">${cjDay().slice(5).replace("-","/")}・一口、一盞、一壺，約 5～8 分鐘</div></div></div>
        <div class="cj-chips"><span>🔥 連續 ${T.n} 天${T.today?"":T.willFz?"（今天完成會用掉免簽）":""}</span><span>最長 ${S.st.best||0} 天</span><span>🎫 免簽 ${T.fzOk?"可用":"這 7 天已用"}</span><span>🛡 護天符 ${Math.min(CJ_GD_MAX,S.st.gd|0)}／${CJ_GD_MAX}</span><span>🏺 ${cjAllRelics()?(cjCleared(L)&&T.today&&S.st.n%7===0?"今天剛指名一局藏局":`再 ${left} 天指名藏局`):(cjCleared(L)&&T.today&&S.st.n%7===0?"今天剛拿到珍品":`再 ${left} 天得珍品`)}</span></div>${LV?`<button class="cj-skip" id="cjLv" style="margin-top:8px">📝 請假條：用 1 枚將令補上昨天，連續 ${LV.n} 天接回去</button>`:""}</div>
      ${typeof dqCardHTML==="function"?dqCardHTML():""}
      ${tea(L[0])}${tea(L[1])}${tea(L[2])}
      ${L[2].st==="todo"||L[2].st==="run"?'<button class="cj-skip" id="cjSkip">今天沒空，跳過一壺</button>':""}
      ${cjCleared(L)?'<div class="card muted" style="text-align:center">今天的茶喝完了，明天凌晨 4 點換新茶單。還想多練，就到下面的自由練習。</div>':""}
      <div class="cj-sec">自由練習（不算茶單）</div>
      <div class="cj-types">${CJ0.TYPES.map(t=>`<button data-t="${t}"><b>${t}</b><small>解過 ${cnt(t)}</small></button>`).join("")}</div>
      <div class="cj-sec">依主題選題（殺法、戰術）</div>
      <div class="cj-th" id="cjTh"></div>
      <button class="cj-tea" id="cjHw"><span class="cj-ic">🧑‍🏫</span><span class="tx"><b>教練出作業</b><small>挑幾題組成一份作業，產生連結傳給學生</small></span><span class="cj-st">›</span></button>
      <details class="card"><summary><b>怎麼玩</b></summary><p class="muted" style="line-height:1.7;margin:6px 0 0">輪到你走，對方會用 Pikafish 最頑強的應法。走錯了，對方會真的下出反駁給你看，看完可以退回重想（這題就不算完美），或用 1 張悔棋符收回。<br>提示有四層：①免費的方向提示 ②1 顆提示棋圈出關鍵子 ③指出落點（Lv 20 起跟第②層一起給）④看答案（沒有修為、沒有心得）。<br>沒用提示、沒走錯解開＝完美，第一次完美得 1 個心得（5 個換 1 顆提示棋）。一口＋一盞解完、一壺解完或跳過，今天就算完成；斷一天會自動用掉每 7 天一次的免簽，免簽用過了再用「🛡 護天符」（一張補一天）；都用完了、只漏了昨天，還可以用 1 枚將令寫一張「📝 請假條」補上（每 7 天最多一張）<!-- 回饋 844（請假條） -->。每連續 7 天得一件珍品（130 件收齊後，改成指名一局還沒解的珍品藏局），也得 1 張護天符（最多存 2 張）。<br>題目來自《適情雅趣》《橘中秘》、清代殘局譜與特級大師實戰，每題都由 Pikafish 深算驗證過。目前題庫 ${CC.n} 題（古譜 ${CC.gu} 題、大師實戰 ${CC.gm} 題；殺棋題 ${CC.mate} 題要將死、${CC.stale} 題要困斃），你解過 ${nSolved} 題（看答案的不算）。</p></details>
    </div>`;
    v.querySelectorAll(".cj-tea").forEach(b=>b.onclick=()=>{if(typeof vibrate==="function")vibrate(5);location.hash="#/canju/"+encodeURIComponent(b.dataset.id)});
    if(typeof dqCardBind==="function")dqCardBind(v);   /* 評比第 13 輪 F1：每日同題入口（m/07dq-daily.js） */
    const sk=v.querySelector("#cjSkip");if(sk)sk.onclick=()=>{const S2=cjState();const x=(S2.list||[])[2];if(!x||S2.day!==cjDay())return;x.st="skip";let hit=null;if(cjCleared(S2.list))hit=cjStreakHit(S2);cjSave(S2);if((store.get("cjRun",null)||{}).id===x.id)store.set("cjRun",null);
      CanjuDaily(v);if(hit)setTimeout(()=>cjAfterClear(hit,S2,D),300)};
    {const lvb=v.querySelector("#cjLv");if(lvb)lvb.onclick=()=>{if(typeof vibrate==="function")vibrate(5);cjLeaveAsk(v,D,true)};if(LV)setTimeout(()=>{if(v.isConnected)cjLeaveAsk(v,D)},900)}   /* 回饋 844（請假條）：今天第一次打開問一次，之後按按鈕再問 */
    cjThBox(v.querySelector("#cjTh"),D,S);{const hw=v.querySelector("#cjHw");if(hw)hw.onclick=()=>{if(typeof vibrate==="function")vibrate(5);location.hash="#/hw"}}   /* 評比第 3 輪 P17：依主題選題、教練出作業 */
    v.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{store.set("cjTh",null);const id=cjNext(D,cjState(),b.dataset.t);if(id)location.hash="#/canju/"+encodeURIComponent(id)})}).catch(e=>{v.innerHTML=`<div class="pad"><div class="card muted">${esc(e.message)}<br>題庫要先下載才能玩（連上網路再打開一次）。</div></div>`});
  return{}}
function cjNext(D,S,t,not){const pool=D.items.filter(x=>x.t===t&&!S.solved[x.id]&&x.id!==not);const P=pool.length?pool:D.items.filter(x=>x.t===t&&x.id!==not);if(!P.length)return null;
  const tg=t==="一步定勝負"?S.r-1:S.r;P.sort((a,b)=>Math.abs(a.d-tg)-Math.abs(b.d-tg));const k=Math.min(P.length,8);return P[Math.floor(Math.random()*k)].id}
/* 今天剛完成：連續天數訊息、7 天珍品 */
async function cjAfterClear(hit,S,D){let rel=null;if(hit.relic){const P=D&&S.list&&D.byId[S.list[1].id];rel=await cjRelic(CJ0.ERA[(P&&P.src&&P.src.era)||""]||"classic");if(rel&&!rel.named){S.st.relics=(S.st.relics||0)+1;cjSave(S)}}
  if(!hit.relic&&!hit.msg){toast(`🔥 今天的茶單完成！連續 ${hit.n} 天`);return null}
  if(!rel&&!hit.msg){toast(`🔥 連續 ${hit.n} 天！珍品和藏局都收齊了${hit.gd?`・🛡 護天符 +1（${hit.gd}／${CJ_GD_MAX}）`:""}`);return null}
  sheet(`🔥 連續 ${hit.n} 天`,b=>{b.innerHTML=`${hit.msg?`<p class="muted">${esc(hit.msg)}</p>`:""}${rel?cjRelicHTML(rel):""}${hit.gd?`<p style="line-height:1.7;margin:10px 0 0">🛡 另外得到 1 張<b>護天符</b>（現在 ${hit.gd}／${CJ_GD_MAX} 張）：哪天漏了，它會替你守住連續天數。</p>`:""}<button class="btn${rel&&rel.named?" ghost":""}" id="cjOk" style="margin-top:12px">好</button>`;b.querySelector("#cjOk").onclick=closeSheet;cjZBind(b)});return rel}
function cjRelicHTML(rel){const rk=(typeof RELIC_RK!=="undefined"&&RELIC_RK[rel.it.rarity])||["",""];const img=typeof relicImg==="function"?relicImg(rel.era,rel.it.id):"🏺",en=typeof relicEra==="function"?esc(relicEra(rel.era)):"";
  if(rel.named)return`<div class="cj-relic"><div class="im">${img}</div><div style="flex:1;min-width:0"><b>🎁 連續 7 天的獎勵：指名藏局〈${esc(rel.it.cjName||"")}〉</b><div class="muted">珍品都收齊了！這次指名你解${en}「${esc(rel.it.name||"")}」藏著的殘局。</div><div class="muted" style="font-size:12.5px;margin-top:4px">${esc(rel.it.bridge||"")}</div><button class="btn" data-rlgo="${esc(rel.it.id)}" style="margin-top:6px;width:100%">現在解</button></div></div>`;
  return`<div class="cj-relic"><div class="im">${img}</div><div style="flex:1;min-width:0"><b>🎁 連續 7 天的獎勵：${esc(rel.it.name||"")}</b><div class="muted">${en}・${esc(rk[0])}・收進「我的角色 → 🏺 珍品」</div><div class="muted" style="font-size:12.5px;margin-top:4px">${esc(rel.it.desc||"")}</div>${rel.it.cj?`<div style="font-size:13.5px;margin-top:6px"><b>🔍 這件珍品藏著一局〈${esc(rel.it.cjName||"")}〉</b></div><button class="btn ghost" data-rlgo="${esc(rel.it.id)}" style="margin-top:4px;width:100%">現在解</button>`:""}</div></div>`}

/* Gemini 評估 11/8（開發者核准）：卡關主動提示——同一題連續失敗 STUCK_N 次，小幫手「帥」小人冒出來說一句，棋盤上只亮第一步要動的那顆子（不給落點）。
   千秋殘局、一盞茶（CanjuPlay）、石桌往事的殘局題（07-legend.js puzzle、relay）、錯棋重練（08b-cpugame.js practiceBar）共用。
   用了照各自原本的規則算「用了提示」（收子、星數、完美照舊扣），但不扣提示棋；小人藏起來時改在畫面下方冒一個「帥」字泡泡 */
const STUCK_N=3;
/* W178（開發者 12/2 選單）：🔭 試走 3 步。每次扣 5 修為（只扣本級餘額，xpSpend）、每題 2 次；Pikafish 每步想 ms 毫秒 */
const CJ_TRY={cost:5,max:2,plies:3,ms:1200};
function stuckNudge(t){t=t||"卡住了嗎？我把第一步要動的那顆子框起來了，想想它能走到哪裡！";try{vibrate(10)}catch(e){}
  try{if(typeof BOT!=="undefined"&&BOT&&BOT.say){if(BOT.act)BOT.act("point");setTimeout(()=>{try{BOT.say(t,4)}catch(e){}},400);return}}catch(e){}
  const nm=typeof ASKN==="function"?ASKN():"小帥",pc=nm!=="小帥"&&typeof botPc==="function"?botPc():"帥";
  const o=document.getElementById("stkPop");if(o)o.remove();const d=document.createElement("div");d.id="stkPop";d.className="stk-pop";d.setAttribute("role","status");
  d.innerHTML=`<span class="stk-pc">${esc(pc)}</span><span class="stk-t"><b>${esc(nm)}</b>${esc(t)}</span>`;d.onclick=()=>d.remove();document.body.append(d);
  requestAnimationFrame(()=>d.classList.add("show"));setTimeout(()=>{d.classList.remove("show");setTimeout(()=>d.remove(),400)},5200)}

/* ---------- 解題畫面 ---------- */
function CanjuPlay(v,id){cjCSS();const H0=location.hash,PG=v.cjPg=(v.cjPg||0)+1,here=()=>v.isConnected&&location.hash===H0&&v.cjPg===PG;   /* 12/18 W346（玩法盤查 PA094）：返回後馬上點回同一題，網址一樣、容器也是同一個，舊的一頁還當自己在；每開一次解題頁記一個頁號（v.cjPg），頁號換了就是舊頁 */   /* 畫面容器換頁後還是同一個：用網址判斷還在不在這一題（示範後續還在跑時換頁，解完卡不要跳到下一題上） */const C=window.XQCore;
  /* 意見回饋 644：#/canju/z/<珍品 id>＝珍品藏局（不算茶單，存檔用 cjRunZ） */
  /* 意見回饋 658：#/canju/h/<朝代>/<題號>＝棋史卡的古法殘局（07d-garden.js；不算茶單，存檔用 cjRunH，不看答案解開記進 store "histSolved"） */
  /* 意見回饋 658：#/canju/r/<朝代>/<第幾站>＝輿圖遊歷、#/canju/x/<冬至那年>/<第幾瓣>＝九九消寒圖（07e-garden2.js 的 cjXMode 給這一題的設定 XM；不算茶單，存檔用 XM.rk，不看答案解開才呼叫 XM.mark） */
  const XM=(typeof hwXM==="function"&&hwXM(id))||(typeof dqXM==="function"&&dqXM(id))||(typeof cjXMode==="function"?cjXMode(id):null);   /* 評比第 13 輪 F1：#/daily/<日期>＝每日同題（m/07dq-daily.js dqXM；XM.fin 記成績、XM.bind 綁解完卡的分享鈕） */   /* 評比第 3 輪 P17：#/canju/hw/<編碼>/<第幾題>＝教練作業的殘局題（m/10d-coach.js hwXM） */
  const zm=XM?null:/^z\/(.+)$/.exec(id),Z=zm?{rid:zm[1]}:null,hm=Z||XM?null:/^h\/(\w+)\/(.+)$/.exec(id),HS=hm?{era:hm[1]}:null,RK=XM?XM.rk||"cjRunX":Z?"cjRunZ":HS?"cjRunH":"cjRun";if(HS)id=hm[2];if(XM&&XM.id)id=XM.id;
  const hBack=()=>typeof histBackHash==="function"?histBackHash():"#/adventure",BK=XM?XM.back():Z?"#/me/relics":HS?hBack():"#/canju";
  /* 11/13 開發者「千秋殘局做完的返回鍵是回到選擇千秋殘局的入口處」：千秋殘局（XM）的返回鍵直接回那一層（^），不照瀏覽器上一頁（按過下一題會退回上一題） */
  setTop(XM?XM.top||"🍵 一盞茶殘局":Z?"🏺 珍品藏局":HS?"📜 古法殘局":"🍵 一盞茶殘局",XM&&BK[0]!=="^"?"^"+BK:BK);if(typeof setTabs==="function")setTabs(false);
  v.className="view fixed";v.innerHTML=`<div class="cj-top" id="cjH"></div><div class="boardbox" id="bbox"></div><div class="status" id="stat"></div><div class="note cj-note" id="note"></div><div class="cj-step" id="cjStep"></div><div style="flex:1"></div><div class="actions" id="acts"></div>`;
  const $=q=>v.querySelector(q);let D=null,P=null,S=null,R=null,b=null,node=null,step=0,sel=-1,busy=false,hk=null,tok=0,last=null,me="r",flip=false;
  const bd=Board(x=>tap(x));$("#bbox").append(bd.svg);
  const sq=u=>[C.parseSq(u.slice(0,2)),C.parseSq(u.slice(2,4))],ck=bb=>C.inCheck(bb,"r")?C.kingSq(bb,"r"):C.inCheck(bb,"b")?C.kingSq(bb,"b"):-1;
  const stat=t=>{const e=$("#stat");if(e)e.textContent=t},note=t=>{const e=$("#note");if(e)e.textContent=cjNoteEn(t||"")};   /* W326：英文介面逐行翻（見 cjNoteEn） */
  const save=()=>{store.set(RK,R);if(typeof rsCj==="function")try{rsCj(RK,R,H0)}catch(e){}},later=(f,ms)=>{const my=tok;setTimeout(()=>{if(my===tok&&here())f()},ms)};
  const slotOf=()=>{if(Z||HS||XM)return null;const S2=cjState();return S2.day===cjDay()?(S2.list||[]).find(x=>x.id===id)||null:null};
  /* 藏局：先從 relics.json 找出這件珍品配的題號；還沒撿到的珍品不能解 */
  const zLoad=d=>relicsData().then(RL=>{const e=Object.keys(RL).find(k=>(RL[k]||[]).some(x=>x.id===Z.rid)),x=e&&RL[e].find(y=>y.id===Z.rid);if(!x||!x.cj)throw new Error("找不到這件珍品的藏局（資料可能更新了）。");
    if(!((typeof relicsMine==="function"?relicsMine():{})[e]||[]).includes(x.id))throw new Error("還沒找到這件珍品，撿到了才能解它藏著的殘局。");Object.assign(Z,{era:e,it:x,RL});id=x.cj;return d});
  if(XM&&XM.err){v.className="view";v.innerHTML=`<div class="pad"><div class="card muted">${esc(XM.err)}<br><a href="${BK}">回去</a></div></div>`;return{}}   /* 意見回饋 658：還沒走到的站、今天的份走完了、還沒到的花瓣 */
  cjData().then(d=>Z?zLoad(d):d).then(d=>{if(!here())return;D=d;P=D.byId[id];if(!P){v.className="view";v.innerHTML=`<div class="pad"><div class="card muted">找不到這一題（題庫可能更新了）。<br><a href="${BK}">${Z?"回珍品冊":HS||XM?"回去":"回今日茶單"}</a></div></div>`;return}
    S=cjState();me=P.side;flip=me==="b";R=store.get(RK,null);if(!R||R.id!==id){const W=cjPkSwap(RK,R,id);R=W.r||{id,path:[],mist:0,hl:0,hm:0,hintUsed:false,ans:false,slow:0,undo:0,t0:Date.now()};if(W.pk)R.pk=W.pk;else delete R.pk}   /* W488：換題不再把前一題的進度整份丟掉 */if(C.ruleConfigOf)R.rc=C.ruleConfigOf({rc:R.rc||C.ruleConfig(C.RULESET_DEFAULT,"puzzle")});   /* 11/11 Gemini 架構報告第一項：殘局也記棋規設定（解題照題目的解答樹判，不經循環裁判；固定千秋休閒規則、puzzle；舊進度沒有就補） */
    if(XM&&XM.hint1&&!R.path.length&&!R.hl&&!R.ans){R.hl=1;R.hm=Math.max(R.hm||0,1)}   /* 意見回饋 685：星槎聽書難度的劇情局，一開始就打開第一層（免費）提示 */
    {const sl=slotOf();if(sl&&sl.st==="todo"){const S2=cjState();const x=S2.list.find(y=>y.id===id);x.st="run";cjSave(S2)}}
    if(!rebuild())return finish();if((R.hl|0)>=2&&node){const[f,t]=sq(key());hk=R.hl>=3?[f,t]:[f]}save();show()}).catch(   /* PA034：接續同一題時，這一步已經花提示棋亮過的藍框（hl 2＝要動的子、3＝子和落點）照樣亮回來；原本只存 hl 不存藍框，重進後提示鍵寫「已全部提示」、棋盤卻沒有框 */
      e=>{v.className="view";v.innerHTML=`<div class="pad"><div class="card muted">${esc(e.message)}${Z?'<br><a href="#/me/relics">回珍品冊</a>':HS||XM?`<br><a href="${BK}">回去</a>`:""}</div></div>`});
  /* 照存檔的 path 重走一遍；回傳 false＝其實已經解完 */
  function rebuild(){b=C.parseFen(P.fen);node=P.tree;step=0;last=null;for(const u of R.path){const o=node&&node.o[u];if(!o){R.path=R.path.slice(0,step);break}
      const[f,t]=sq(u);b=C.make(b,f,t);last={f,t};step++;if(o[1]){const[f2,t2]=sq(o[0]);b=C.make(b,f2,t2);last={f:f2,t:t2};node=o[1]}else{node=null;return false}}return true}
  function draw(o){bd.draw(o&&o.board||b,{flip,sel,last,check:ck(o&&o.board||b),targets:sel>=0?C.legal(b,me).filter(([f])=>f===sel).map(x=>x[1]):[],...(hk?{hint:hk}:{}),...(o||{})})}
  function head(){if(XM){$("#cjH").innerHTML=XM.head(P);return}
    if(HS){$("#cjH").innerHTML=`<b>📜 ${esc(eraLabel(HS.era))}的古法殘局</b>・${esc(P.t)}・${cjLv(P.d)}　${cjEra(P)}<span class="muted">${cjSrc(P)}</span>`;return}
    if(Z){$("#cjH").innerHTML=`<b>🏺 ${esc(Z.it.name)}的藏局〈${esc(Z.it.cjName||P.src.title||"")}〉</b>・${esc(P.t)}・${cjLv(P.d)}　${cjEra(P)}<span class="muted">${cjSrc(P)}</span>`;return}
    const sl=slotOf(),tm=sl?null:cjThMode(P),nm=sl?CJ0.SLOT[sl.slot][0]+"・":tm?"主題「"+esc(tm)+"」・":"自由練習・";$("#cjH").innerHTML=`<b>${nm}${esc(P.t)}</b>・${cjLv(P.d)}　${cjEra(P)}<span class="muted">${cjSrc(P)}</span>`}
  function acts(){const H=typeof hintInfo==="function"?hintInfo():{left:0,bonus:0,full:false},n=H.left+(H.bonus||0);
    const hl=R.hl===0?"提示（免費）":gift()?"軍師提示（送 1 次）":R.hl===1?`提示棋（剩 ${n}）`:R.hl===2&&!H.full?`再一顆：落點（剩 ${n}）`:"已全部提示";
    const a=[["hint","💡",hl,hint],["ans","👁","看答案",reveal]];if(TRY_OK&&node)a.push(["try","🔭",`試走 3 步（−${CJ_TRY.cost} 修為・剩 ${Math.max(0,CJ_TRY.max-(R.tryN|0))} 次）`,tryGo]);const sl=slotOf();if(sl&&sl.slot==="pot")a.push(["skip","⏭","跳過一壺",skipPot]);actionBar($("#acts"),a)}
  function show(){busy=false;sel=-1;head();stat(`${C.PLAYER[me]}走・第 ${step+1}／${P.n} 步`);note((Z&&step===0&&!R.hl&&Z.it.bridge?"🏺 "+Z.it.bridge+"\n":"")+cjTask(P)+(R.hl?"\n💡 "+hintTxt():""));acts();draw()}
  const key=()=>Object.keys(node.o)[0];
  function hintTxt(){const u=key();if(step<(P.hint||[]).length&&R.path.every((x,i)=>x===P.line[i*2]))return P.hint[step];return cjHint1(cjFeat(C,b,me,u),P)}
  const gift=()=>!!(XM&&XM.gift&&!R.gift&&R.hl===1);   /* W202 古戰場軍師三策第一次就選對：送 1 次提示（圈關鍵子），不花提示棋、不算空心旗；但這一題就不算完美 */
  function hint(){if(busy||!node)return;const u=key(),[f,t]=sq(u);
    if(R.hl===0){R.hl=1;R.hm=Math.max(R.hm||0,1);cjSx(R,step,"h",1);save();note(cjTask(P)+"\n💡 "+hintTxt());acts();return}
    if(R.hl>=3||(R.hl===2&&typeof hintInfo==="function"&&hintInfo().full))return toast("這一步已經全部提示了");
    const G=gift();if(!G&&typeof useHint!=="function")return toast("提示棋還不能用");const H=G?{full:false}:useHint();if(!H)return;if(G)R.gift=1;else R.hintUsed=true;
    if(R.hl===1&&!H.full){R.hl=2;hk=[f];stat("💡 藍框這顆子就是關鍵（再一顆提示棋會指出落點）")}else{R.hl=3;hk=[f,t];stat("💡 藍框：要動的子和要去的位置")}R.hm=Math.max(R.hm||0,R.hl);cjSx(R,step,"h",R.hl);save();acts();draw()}
  /* 卡關主動提示（stuckNudge）：這題走錯滿 3 次、還沒亮過那顆子，就免費亮出來（算用了提示）；擋寇那題（XM.noNudge）走錯 3 次就輸了，不用；XM.nudgeN＝改成走錯幾次就亮（07q-buddy.js 旅伴闖禍、驛站飛書用 2） */
  function stuck(){if(!node||busy||R.ng||R.ans||(R.mist|0)<((XM&&XM.nudgeN)||STUCK_N)||(XM&&XM.noNudge))return;R.ng=1;if((R.hl|0)>=2){save();return}
    const[f]=sq(key());R.hl=2;R.hm=Math.max(R.hm||0,2);R.hintUsed=true;cjSx(R,step,"h",2);hk=[f];save();show();stat("💡 藍框這顆子就是這一步要動的");stuckNudge()}
  /* W178（開發者 12/2 選單）：🔭 試走 3 步，只有一盞茶（cjRun）和每日同題（DQ.RK）解題頁有。每次扣 CJ_TRY.cost 修為（只扣這一級多出來的部分，等級不會掉）、每題 CJ_TRY.max 次（R.tryN）；
     從目前局面自由走 3 步、Pikafish 應 3 步（另外問 /an/engine，不看題目的解答樹），不記進解題進度 R.path；用過這一題就算用了提示：不給完美，每日同題那一步記 🟦 */
  const TRY_OK=RK==="cjRun"||!!(XM&&typeof DQ!=="undefined"&&XM.rk===DQ.RK);let TR=null;
  function tryGo(){if(busy||!node||TR)return;if((R.tryN|0)>=CJ_TRY.max)return toast(`這一題的試走用完了（每題 ${CJ_TRY.max} 次）`);
    if(typeof xpSpend!=="function"||typeof xpInfo!=="function")return toast("試走還不能用");
    const poor=()=>toast(`這一級的修為不到 ${CJ_TRY.cost}，還不能試走（不會扣到掉級）`);if(xpInfo().rest<CJ_TRY.cost)return poor();
    const go=()=>{if(TR||!node||busy)return;if(!xpSpend(CJ_TRY.cost))return poor();R.tryN=(R.tryN|0)+1;R.hintUsed=true;R.hm=Math.max(R.hm||0,1);cjSx(R,step,"h",1);save();
      TR={b,n:0,sel:-1,last:null,log:[]};hk=null;tryShow()};
    if(typeof confirmBox==="function")confirmBox(`試走 3 步：扣 ${CJ_TRY.cost} 修為（這一題還能試 ${CJ_TRY.max-(R.tryN|0)} 次）。從現在的局面自由走 3 步，看 Pikafish 怎麼應，不算進解題；用過這一題就算用了提示、不算完美。確定？`,go,"試走");else go()}
  function tryDraw(){bd.draw(TR.b,{flip,sel:TR.sel,last:TR.last,check:ck(TR.b),targets:TR.sel>=0?C.legal(TR.b,me).filter(([f])=>f===TR.sel).map(x=>x[1]):[]})}
  function tryShow(){busy=false;stat(`🔭 試走：${C.PLAYER[me]}走・第 ${TR.n+1}／${CJ_TRY.plies} 步（不算進解題）`);note(TR.log.length?TR.log.join("　"):"自由走一步，看 Pikafish 怎麼應");actionBar($("#acts"),[["back","↩","結束試走、回到題目",tryEnd]]);tryDraw()}
  function tryDone(t){busy=false;if(TR)TR.over=1;stat("🔭 "+t);note(TR.log.join("　"));actionBar($("#acts"),[["back","↩","回到題目",tryEnd,1]]);tryDraw()}
  function tryEnd(){if(!TR)return;TR=null;tok++;show()}
  function tryTap(x){if(busy||!TR||TR.over)return;   /* 12/17 W346（PA039）：走滿 3 步、將死／困斃或引擎算不出來（tryDone）之後棋盤鎖住，只剩「回到題目」；原本還能一步一步一直走、每步都問引擎 */const L=C.legal(TR.b,me);if(TR.sel>=0&&L.some(([f,t])=>f===TR.sel&&t===x)){const f=TR.sel;TR.sel=-1;return tryMove(f,x)}TR.sel=L.some(([f])=>f===x)?x:-1;if(TR.sel>=0&&typeof vibrate==="function")vibrate(5);tryDraw()}
  async function tryMove(f,t){const T=TR,op=C.opp(me);T.log.push(C.notate(T.b,f,t));T.b=C.make(T.b,f,t);T.last={f,t};T.n++;busy=true;tryDraw();note(T.log.join("　"));
    if(!C.legal(T.b,op).length)return tryDone(C.inCheck(T.b,op)?"將死！試走結束":"困斃！試走結束");
    stat("🔭 Pikafish 在想…");let u=null;try{const d=await api("/an/engine",{board:T.b,side:op,ms:CJ_TRY.ms,multipv:1});u=(((d&&d.lines)||[])[0]||{}).pvm;u=u&&u[0]}catch(e){}
    if(TR!==T||!here())return;if(!u)return tryDone("Pikafish 這次算不出來（要連上網路或等引擎載好）");
    const[f2,t2]=sq(u);T.log.push(C.notate(T.b,f2,t2));T.b=C.make(T.b,f2,t2);T.last={f:f2,t:t2};
    if(!C.legal(T.b,me).length)return tryDone(C.inCheck(T.b,me)?"被將死了，試走結束":"被困斃了，試走結束");
    if(T.n>=CJ_TRY.plies)return tryDone(`試走結束（走了 ${T.n} 步）`);tryShow()}
  function tap(x){if(TR)return tryTap(x);if(busy||!node)return;const L=C.legal(b,me);if(sel>=0&&L.some(([f,t])=>f===sel&&t===x)){const u=C.iccs(sel,x);sel=-1;return move(u)}sel=L.some(([f])=>f===x)?x:-1;if(sel>=0&&typeof vibrate==="function")vibrate(5);draw()}
  function move(u){const o=node.o[u],[f,t]=sq(u);
    if(o){if(typeof vibrate==="function")vibrate(15);R.path.push(u);R.hl=0;hk=null;b=C.make(b,f,t);last={f,t};save();draw();
      if(!o[1]){node=null;const demo=cjSplit(o[0]);busy=true;if(demo.length){stat(P.hold?"✔ 守住了！按「下一步」看後續":"✔ 對了！按「下一步」看後續");anim(demo,b,(cnTxt,i)=>note(`後續 ${i}：${cnTxt}`),()=>finish(),false,true)}else{stat(C.legal(b,C.opp(me)).length?(P.hold?"✔ 守住了！":"✔ 對了！"):C.inCheck(b,C.opp(me))?"✔ 將死！":"✔ 困斃！對方一步都動不了");later(finish,700)}return}
      busy=true;stat("✔ 好棋");later(()=>{const[f2,t2]=sq(o[0]),tx=C.notate(b,f2,t2);b=C.make(b,f2,t2);last={f:f2,t:t2};node=o[1];step++;show();note(`對方應：${tx}\n`+cjTask(P))},550);return}
    if(node.s&&node.s[u]){R.slow++;save();busy=true;const nb=C.make(b,f,t);bd.draw(nb,{flip,last:{f,t},check:ck(nb)});stat("👍 這步也能贏");note(`${C.notate(b,f,t)}也能贏（${node.s[u]} 回合殺），但還有更快的殺法。再找找看！（不算走錯）`);later(()=>{busy=false;draw()},1100);return}
    wrong(u)}
  function wrong(u){const e=cjW(node)[u]||{c:"",line:[]},[f,t]=sq(u),t0=C.notate(b,f,t);R.mist++;cjSx(R,step,"m",1,1);save();busy=true;if(typeof vibrate==="function")vibrate([20,40,20]);
    let ws="";try{ws=XM&&XM.wrong?XM.wrong(u,step,P)||"":""}catch(x){}if(ws)ws="💬 "+ws+"\n";   /* 意見回饋 685：星槎題走了陷阱，角色先說一句 */
    const isBook=P.book&&P.book.mv===u;stat(`✘ ${t0}${isBook?"（就是古譜原來那一手）":""}`);note(ws+"對方的反駁：");const acc=[];
    anim([u].concat(e.line),b,(tx,i)=>{if(i>1){acc.push(tx);note(ws+"對方的反駁："+acc.join("　"))}},()=>{note(`${ws}對方的反駁：${acc.join("　")||"（直接看局面）"}\n這步不行：${cjWhy(P,e.c)}`);
      const a=[["back","↩","退回重想",()=>{tok++;show();stuck()}]];if(typeof undoLeft==="function"&&undoLeft()>0)a.push(["undo","↶",`悔棋符收回（剩 ${undoLeft()}）`,()=>{store.set("undoBonus",undoLeft()-1);R.mist=Math.max(0,R.mist-1);cjSx(R,step,"m",-1,1);R.undo++;save();tok++;show();toast("↶ 收回了，這一步不算走錯")}]);actionBar($("#acts"),a)},1)}
  /* 動畫：一步一步走 seq（第一步立刻走）；cap(中文記譜, 第幾步) */
  /* 意見回饋 696：man＝玩家自己按「下一步」看（答對後的後續）；不帶 man 照舊自動播 */
  function anim(seq,start,cap,done,first,man){const my=++tok;let bb=start,i=0;const sp=$("#cjStep"),clr=()=>{if(sp)sp.innerHTML=""},fin=()=>{clr();done&&done(bb)};
    const one=()=>{if(i>=seq.length)return false;const u=seq[i++],[f,t]=sq(u);if(!bb[f])return false;const tx=C.notate(bb,f,t);bb=C.make(bb,f,t);bd.draw(bb,{flip,last:{f,t},check:ck(bb)});cap&&cap(tx,i);return true};
    const go=()=>{if(my!==tok||!here())return;if(!one()){fin();return}setTimeout(()=>{if(my!==tok||!here())return;if(i>=seq.length)fin();else go()},i===1&&first?500:750)};   /* PA094：每一步和結束前都看這一頁還在（here() 含頁號）；離開了就停，不再寫說明、動作列 */
    if(man&&sp&&seq.length){const show=()=>{if(my!==tok||!here())return;if(i>=seq.length){setTimeout(()=>{if(my===tok&&here())fin()},600);clr();return}
        sp.innerHTML=`<button class="btn" data-nx>下一步 ›（${i+1}／${seq.length}）</button><button class="btn ghost" data-all>自動播完</button>`;
        sp.querySelector("[data-nx]").onclick=()=>{vibrate(5);if(my!==tok)return;if(!one()){fin();return}show()};sp.querySelector("[data-all]").onclick=()=>{vibrate(5);clr();go()}};show();return}
    go()}
  function reveal(){if(busy||!node)return;const go=()=>{R.ans=true;save();let n=node,bb=b;const seq=[];while(n){const u=Object.keys(n.o)[0],o=n.o[u];seq.push(u);if(o[1]){seq.push(o[0]);n=o[1]}else{seq.push(...cjSplit(o[0]));n=null}}
      busy=true;node=null;const acc=[];stat("👁 答案");anim(seq,bb,tx=>{acc.push(tx);note(acc.join("　"))},()=>later(finish,600))};
    if(typeof confirmBox==="function")confirmBox(XM?XM.ans:Z?"看答案這題就沒有修為和心得，珍品也不會打上「已解」，確定？":HS?"看答案這題就沒有修為和心得，也不算進棋史卡，確定？":"看答案這題就沒有修為和心得，確定？",go,"看答案");else go()}
  function skipPot(){if(busy)return;const S2=cjState(),x=(S2.list||[]).find(y=>y.id===id);if(!x)return;x.st="skip";let hit=null;if(cjCleared(S2.list))hit=cjStreakHit(S2);cjSave(S2);store.set("cjRun",null);tok++;
    location.hash="#/canju";if(hit)setTimeout(()=>cjAfterClear(hit,S2,D),500)}
  /* 意見回饋 737：匿名送出時附上解這題「之前」的殘局棋力換成測驗那把尺的 θ（r＝5.15＋0.818θ，cjInitR 的起點公式），後台校正題目難度用 */
  async function finish(){tok++;busy=true;node=null;S=cjState();const perfect=!R.ans&&R.mist===0&&!R.hintUsed&&!R.gift,first=!S.solved[id],ms=Date.now()-(R.t0||Date.now());
    S.solved[id]=cjSolvedRec(S.solved[id],perfect,R.ans);S.seen=S.seen.filter(x=>x!==id).concat(id).slice(-800);
    const r0=S.r;{const sc=R.ans?0:(R.mist?.5:1)*(R.hintUsed||R.gift?.6:1),p=1/(1+Math.exp(-(S.r-P.d)/1.2));S.r=Math.max(1,Math.min(10,Math.round((S.r+.35*(sc-p))*100)/100))}
    if(!R.ans&&!(XM&&XM.noXP)&&typeof addXP==="function")addXP(5,"殘局","cj:"+id);   /* 意見回饋 685：星槎的選做題（熱身、七星同局圖鑑）不給修為 */
    let ins="";if(perfect&&first&&typeof insightN==="function"){const c=insightN()+1;store.set("insightN",c);if(c%5===0){store.set("hintBonus",(store.get("hintBonus",0)||0)+1);ins="🎁 攢滿 5 個心得，換到 1 顆提示棋"}else ins=`💡 有心得（${c%5}／5，攢滿 5 個換 1 顆提示棋）`}
    let hit=null;const sl=!Z&&!HS&&!XM&&S.day===cjDay()?(S.list||[]).find(x=>x.id===id):null;if(sl&&sl.st!=="done"){sl.st="done";sl.res={p:perfect?1:0,a:R.ans?1:0};if(cjCleared(S.list))hit=cjStreakHit(S)}
    cjSave(S);store.set(RK,R.pk&&R.pk.day===cjDay()?{id:"",path:[],pk:R.pk}:null);   /* W488：解完的這一題不留，收著的別題進度照留 */
    /* 藏局：不看答案解開就蓋「已解」印；這一朝 10 件都解開＝朝代名變金色 */
    let zs=null;if(Z&&!R.ans){const M=store.get("relicSolved",{}),zf=!M[Z.it.id];if(zf)M[Z.it.id]={at:Date.now(),p:perfect?1:0};else if(perfect)M[Z.it.id].p=1;store.set("relicSolved",M);
      const EL=Z.RL[Z.era]||[],n=EL.filter(x=>M[x.id]).length;zs={first:zf,n,all:EL.length,gold:EL.length>0&&n===EL.length,goldNew:zf&&EL.length>0&&n===EL.length};try{if(typeof qqHeldSolved==="function")qqHeldSolved(Z.it.id)}catch(e){}}   /* 千秋穿梭突發事件：寇船扣著的珍品，解開藏局就贖回 */
    const hs=HS&&!R.ans&&typeof histSolvedMark==="function"?histSolvedMark(HS.era,id):null;   /* 意見回饋 658：棋史卡的古法殘局 */
    let xs=null;if(XM&&!R.ans)try{xs=XM.mark({perfect,hint:!!R.hintUsed,mist:R.mist|0,hm:R.hm|0,slow:R.slow|0,ng:R.ng?1:0,gift:R.gift?1:0})}catch(e){console.warn(e)}   /* 意見回饋 658：輿圖遊歷的一站、消寒圖的一瓣；古戰場改版第 1 期（12/13）多交走錯幾次、提示層數、較慢的殺法、卡關提示、軍師送的提示，給勝負分級用（只多傳欄位，解題判定不變） */
    if(XM&&XM.fin)try{XM.fin({R,P,perfect,ms})}catch(e){console.warn(e)}   /* 評比第 13 輪 F1：每日同題記成績（解開或看答案都記；R.sx＝每一步走錯幾次、用到第幾層提示） */
    try{if(window.XQNet&&XQNet.shareIRT&&!(XM&&XM.noShare))XQNet.shareIRT({t:"cj",v:2,aid:cjAid(),th:+((r0-5.15)/.818).toFixed(2),r:[[id,R.ans?0:1,R.ans?4:(R.hm||0),R.mist,Math.round(ms/100)/10]]})}catch(e){}
    let rel=null;if(hit&&hit.relic){rel=await cjRelic(CJ0.ERA[(P.src||{}).era]||"classic");if(rel&&!rel.named){S=cjState();S.st.relics=(S.st.relics||0)+1;cjSave(S)}}
    card({perfect,ins,hit,rel,zs,hs,xs})}
  /* 藏局：下一件還沒解的藏局（自己已經撿到的珍品，優先同一朝） */
  function zNext(){if(!Z)return null;const M=store.get("relicSolved",{}),mine=typeof relicsMine==="function"?relicsMine():{},eras=[Z.era].concat(Object.keys(Z.RL).filter(e=>e!==Z.era));
    for(const e of eras)for(const x of Z.RL[e]||[])if(x.cj&&x.id!==Z.it.id&&!M[x.id]&&(mine[e]||[]).includes(x.id))return x;return null}
  function zCardHTML(o){const en=typeof relicEra==="function"?esc(relicEra(Z.era)):"";if(!o.zs)return`<p class="muted">看了答案，「${esc(Z.it.name)}」還沒打上「已解」；下次不看答案解開就會打上。</p>`;
    return`<div class="cj-relic" style="border-color:#C0392B"><span class="rl-seal lg">已解</span><div style="flex:1;min-width:0"><b>🏺 ${esc(Z.it.name)}的藏局解開了！</b><div class="muted">${o.zs.first?"珍品冊那一格打上了紅色「已解」。":"這件珍品之前就打過「已解」了。"}${en}已解 ${o.zs.n}／${o.zs.all}。</div>${o.zs.goldNew?`<div style="color:#C8962E;font-weight:900;margin-top:4px">✦ ${en}的 ${o.zs.all} 件藏局全部解開，珍品冊上的朝代名變成金色了！</div>`:""}</div></div>`}
  const hNext=()=>HS&&typeof histNext==="function"?histNext(HS.era,id):null,nxL=()=>XM?XM.nextL():Z?(zNext()?"下一件藏局":"回珍品冊"):HS?(hNext()?"下一題":"回去"):"下一題";
  function card(o){if(!here())return;stat(o.perfect?"★ 完美解開":R.ans?"👁 答案看完了":"✔ 解開了");actionBar($("#acts"),[["card",XM?XM.icon||"🍵":Z?"🏺":HS?"📜":"🍵","解完卡",()=>card(o)],["next","›",nxL(),next,true]]);
    const s=P.src||{},trap=P.trap;
    sheet(R.ans?"📖 答案看完了":o.perfect?"🍵 完美解開！":"🍵 解開了！",bx=>{bx.innerHTML=`<div class="cj-card">
      <p><b>${esc(P.t)}</b>・${cjLv(P.d)}　${o.perfect?"★ 完美":R.ans?"看了答案（沒有修為、心得）":`走錯 ${R.mist} 次${R.hintUsed?"・用了提示棋":R.gift?"・用了軍師提示":""}`}${R.slow?`・找到 ${R.slow} 次較慢的殺法`:""}</p>
      <p>${cjEra(P)}${cjSrc(P,true)}${s.year&&s.book!=="特級大師對局"?`（${esc(s.year)}${s.by?"・"+esc(s.by):""}）`:""}</p>
      ${P.kill?`<p>殺法：<b>${esc(P.kill)}</b></p>`:""}
      ${(P.th||[]).length?`<p class="muted" style="font-size:13px">主題：${P.th.map(esc).join("、")}</p>`:""}
      ${P.note?`<p class="cj-q">古譜批註：${esc(P.note)}${P.plain?`<br><span class="muted">白話：${esc(P.plain)}</span>`:""}</p>`:""}
      ${P.t==="古譜校錯"?`<p class="cj-q">古譜原著：${esc(P.book.cn)}。Pikafish 認為這步可以更好。${P.quote?`<br><span class="muted">書中後人校注：「${esc(P.quote)}」</span>`:""}</p>`:""}
      ${P.cmt?`<p>🐟 Pikafish：${esc(P.cmt)}</p>`:""}
      ${o.ins?`<p>${esc(o.ins)}</p>`:""}
      ${o.hit?`<p>🔥 今天的茶單完成！連續 ${o.hit.n} 天${o.hit.msg?`<br><span class="muted">${esc(o.hit.msg)}</span>`:""}</p>`:""}
      ${o.rel?cjRelicHTML(o.rel):""}
      ${Z?zCardHTML(o):""}
      ${HS&&typeof histCardDoneHTML==="function"?histCardDoneHTML(HS.era,o.hs,R.ans):""}
      ${XM?XM.done(o.xs,R.ans):""}
      <div class="cj-row">${trap?`<button class="btn ghost" id="cjTrap">如果走 ${esc(C.notate(C.parseFen(P.fen),...sq(trap.mv)))}？</button>`:""}${s.db?`<button class="btn ghost" id="cjBook">看整局</button>`:""}</div>
      <div class="cj-row">${(()=>{const bl=Z?"回珍品冊":HS||XM?"回去":"回茶單";return bl===nxL()?"":`<button class="btn ghost" id="cjBack">${bl}</button>`})()}<button class="btn" id="cjNext">${nxL()}</button></div></div>`;   /* 開發者 11/13 晚截圖：最後一題沒有下一題時兩顆都寫「回去」，同字就只留主按鈕 */
      const on=(q,f)=>{const e=bx.querySelector(q);if(e)e.onclick=f};
      on("#cjTrap",()=>{closeSheet();trapDemo(o)});on("#cjBook",()=>{closeSheet();location.hash="#/db/"+s.db});on("#cjBack",()=>{closeSheet();goUp(BK)});on("#cjNext",()=>{closeSheet();next()});cjZBind(bx);if(XM&&XM.bind)try{XM.bind(bx)}catch(e){}})}
  function trapDemo(o){const tr=P.trap,b0=C.parseFen(P.fen);stat(`如果走 ${C.notate(b0,...sq(tr.mv))}？`);note("");const acc=[];
    actionBar($("#acts"),[["card","🍵","回解完卡",()=>{tok++;card(o)}]]);
    anim([tr.mv].concat(tr.line||[]),b0,(tx,i)=>{acc.push(tx);note(acc.join("　"))},()=>note(acc.join("　")+"\n"+cjWhy(P,tr.code)),true)}
  function next(){if(XM){location.hash=XM.next()||BK;return}
    if(HS){const x=hNext();location.hash=x?"#/canju/h/"+HS.era+"/"+encodeURIComponent(x):BK;return}
    if(Z){const x=zNext();location.hash=x?"#/canju/z/"+encodeURIComponent(x.id):"#/me/relics";return}const S2=cjState(),L=S2.day===cjDay()?S2.list||[]:[];const t=L.find(x=>x.id!==id&&(x.st==="todo"||x.st==="run"));if(t){location.hash="#/canju/"+encodeURIComponent(t.id);return}
    if(L.some(x=>x.id===id)){location.hash="#/canju";return}{const tm=cjThMode(P),n2=tm?cjThNext(D,S2,tm,id):null;if(n2){location.hash="#/canju/"+encodeURIComponent(n2);return}}const n=cjNext(D,S2,P.t,id);location.hash=n?"#/canju/"+encodeURIComponent(n):"#/canju"}
  return{}}
/* ---------- 依主題選題（評比循環第 3 輪「專業象棋教練」P17.1）----------
   題庫每題的 th（tools/canju/10_themes.js 用走法規則標的：殺法、戰術、目標）。今日茶單頁「依主題選題」列出各主題（解過／題數），
   點了開一張清單（由易到難，✔＝解過），可以挑一題或「依序練」；從這裡進去的自由練習記 store "cjTh"＝{th}，解完「下一題」接同一個主題（cjThNext）。
   按上面「自由練習」的題型會清掉 cjTh，回到照題型出題。 */
const CJ_TH_HIDE=["殺棋","保勝"];
function cjThMode(P){const T=store.get("cjTh",null);return T&&T.th&&P&&(P.th||[]).includes(T.th)?T.th:null}
function cjThNext(D,S,th,not){const pool=D.items.filter(x=>(x.th||[]).includes(th)&&!S.solved[x.id]&&x.id!==not);if(!pool.length)return null;
  pool.sort((a,b)=>Math.abs(a.d-S.r)-Math.abs(b.d-S.r));return pool[Math.floor(Math.random()*Math.min(pool.length,6))].id}
function cjThBox(el,D,S){if(!el)return;const G=D.thGroups||[],by=D.byTheme||{};if(!G.length){el.innerHTML='<span class="muted" style="font-size:13px">題庫還沒有主題標籤（更新後就有）。</span>';return}
  const sv=t=>D.items.filter(x=>(x.th||[]).includes(t)&&cjSolvedOk(S,x.id)).length;
  el.innerHTML=G.map(([g,L])=>{const L2=L.filter(t=>by[t]&&!CJ_TH_HIDE.includes(t));return L2.length?`<span class="g">${esc(g)}</span>`+L2.map(t=>`<button data-th="${esc(t)}">${esc(t)} <small>${sv(t)}／${by[t]}</small></button>`).join(""):""}).join("");
  el.querySelectorAll("[data-th]").forEach(b=>b.onclick=()=>{if(typeof vibrate==="function")vibrate(5);cjThSheet(D,b.dataset.th)})}
function cjThSheet(D,th){const S=cjState(),L=D.items.filter(x=>(x.th||[]).includes(th)).sort((a,b)=>a.d-b.d),n=L.filter(x=>cjSolvedOk(S,x.id)).length;
  const go=id=>{store.set("cjTh",{th});closeSheet();location.hash="#/canju/"+encodeURIComponent(id)};
  sheet("主題・"+th,b=>{b.innerHTML=`<p class="muted" style="margin:0 0 8px">${L.length} 題・解過 ${n} 題・由易到難。從這裡開始，解完的「下一題」會接同一個主題。</p>
    <button class="btn" id="cjThGo" style="width:100%">▶ 依序練「${esc(th)}」（從還沒解的開始）</button>
    <div class="items" style="padding:0;margin-top:8px">${L.slice(0,120).map(P=>`<button class="item" data-id="${esc(P.id)}"><span class="lb">${cjSolvedOk(S,P.id)?"✔":cjLv(P.d)}</span><span class="tx"><b>${esc(P.t)}・${cjLv(P.d)}</b><span>${cjSrc(P)}・${esc((P.th||[]).filter(x=>x!==th&&!CJ_TH_HIDE.includes(x)).slice(0,3).join("、"))}</span></span><span class="muted">›</span></button>`).join("")}</div>`;
    b.querySelector("#cjThGo").onclick=()=>{const id=cjThNext(D,S,th,null)||(L[0]&&L[0].id);if(id)go(id)};
    b.querySelectorAll("[data-id]").forEach(x=>x.onclick=()=>go(x.dataset.id))})}
/* 棋譜庫（10-db.js）看古譜時，ℹ 棋局資訊列出：這一局如果收進一盞茶殘局（src.db＝書/局號），它的題型、難度、戰術主題，按「練這題」直接去解 */
function cjThFor(c,id,el){if(!el)return;cjData().then(D=>{if(!el.isConnected)return;const key=c+"/"+id,L=D.items.filter(x=>(x.src||{}).db===key);if(!L.length)return;
  el.innerHTML='<div class="sec-t" style="margin-left:0">一盞茶殘局・戰術主題</div>'+L.map(P=>`<p style="margin:4px 0;line-height:1.7">${esc(P.t)}・${cjLv(P.d)}：${esc((P.th||[]).filter(x=>!CJ_TH_HIDE.includes(x)).join("、")||"—")} <button class="pill" data-cj="${esc(P.id)}">練這題 ›</button></p>`).join("");
  el.querySelectorAll("[data-cj]").forEach(b=>b.onclick=()=>{closeSheet();location.hash="#/canju/"+encodeURIComponent(b.dataset.cj)})}).catch(()=>{})}
