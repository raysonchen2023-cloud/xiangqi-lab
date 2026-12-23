/* ================= 🏮 棋社（W520，12/23；規劃：output/棋社規劃_20261223；後端契約：tools/xq-account/club.js）=================
   輕量常設棋社：官方新手社「千秋雅集」＋玩家自建社（固定詞庫社名、社印，8 碼邀請碼，每社 30 人）。沒有聊天、沒有自由輸入文字。
   頁面：#/club 首頁、#/club/new 建社、#/club/join 邀請碼、#/club/rules 規範、#/club/blocks 封鎖名單、#/club/<棋社代號> 社頁。
   幾條不能破的規矩（tools/test-club-ui-1223.js 鎖住）：
   ① 後端 meta 回 404（功能沒開）、連不上、逾時：大廳不出現任何入口、不跳提示、不拖慢大廳（大廳先畫好才問）。
      帳號 Worker 的每日請求數跟登入、存檔共用：meta 每次開 App 最多自動問一次，之後都用記住的；只有玩家自己按「再試一次」才重問。
      回 404（功能沒開）會記在這支手機一天（store clbOn），這一天內開 App、進大廳都不再問；換了版本、過了一天、玩家自己打開 #/club 才再問。
   ② 兒童模式或家長關掉大廳（手機上的家長密碼才是真正的門）：這裡一個請求都不發、入口拿掉、頁面換成家長說明，手上的名單、薦譜馬上清掉、正在跑的請求中止。
      伺服器上的鎖只是輔助：家長按下「儲存」、模式還沒生效前替這個帳號送一次 PUT me {kid:true}（clbKidLockSend），送不成不重試。
   ③ 名單、薦譜只放記憶體，不寫進 localStorage；登出、換帳號、刪帳號、被移除、社解散就丟掉。
   ④ 「某某在下」要 XQNet.clubSeen 驗過（同一盤、座位公鑰相同、原本的驗簽通過）才顯示。後端只知道「這把金鑰簽了這個對局代號」，
      有人拿自己的金鑰掛別人的盤，後端會收；那一列在這裡完全不畫，也不說有人在下。
   ⑤ 別人填的代號（薦譜的局號、掛盤的對局代號）不進畫面、不進標題或無障礙標籤、不進錯誤訊息：本機棋譜庫找得到才顯示局名，找不到整列不畫。
   ⑥ 只有玩家自己在對局頁按「給社員看」才掛盤；下完、再來一局、離開就撤。
   ⑦ 社頁只在看得見時更新（契約第 10 節）：60 秒加 0～15 秒隨機錯開，帶上次的 v，連續 5 次沒變改 120 秒；429、503 等 5 分鐘，其他失敗 2、4、8，最多 15 分鐘。
      進背景、鎖屏、離開頁面、自己正在下棋、10 分鐘沒碰畫面就停，碰了再讀。不新增 MQTT 保留訊息。
   中英文：英文直接輸出（clbT），社名、社印、稱號、評語用後端 meta 的詞庫，不在這裡另抄一份。 */
const CLB_MS=8000,CLB_META_MS=4000,CLB_POLL=60000,CLB_SLOW=120000,CLB_JIT=15000,CLB_BUSY=5*60000,CLB_POLL_MAX=15*60000,CLB_IDLE=10*60000,CLB_LIVE_RE=8*60000;
const CLB={ses:"",meta:null,metaSt:0,metaAsked:false,metaP:null,me:null,meAt:0,c:{},seen:{},item:{},ctl:new Set(),gone:{},expired:false,page:null,watch:null,busy:false};
try{XF_DROP.push("m_clbLive","m_clbOn")}catch(e){}   /* 掛盤記錄、棋社有沒有開只屬於這支手機：雲端存檔不帶；換手機的加密存檔在匯出時就拿掉（05b-save.js），這裡是新手機收到時的第二道（舊版匯出的還會帶） */
const clbEn=()=>{try{return i18nLang()==="en"}catch(e){return false}};
const clbT=(zh,en)=>clbEn()?en:zh;
function clbOff(){try{return!!fmNetOff()}catch(e){return false}}
function clbBan(){try{return!!window.XQ_SELFBANNED()}catch(e){return false}}
const clbHere=()=>/^#\/club(\/|$)/.test(location.hash||"");
const CLB_ID=/^[A-Za-z0-9]{4,24}$/;

/* ---------- 快取：只在記憶體；帳號換了就整份丟掉 ---------- */
function clbClear(){for(const c of CLB.ctl)try{c.abort()}catch(e){}CLB.ctl.clear();CLB.me=null;CLB.meAt=0;CLB.c={};CLB.seen={};CLB.gone={}}
function clbSync(){let s="";try{const a=acctLive();s=a?a.session:""}catch(e){}if(s!==CLB.ses){clbClear();CLB.ses=s;if(!s&&store.get("clbLive",null))store.set("clbLive",null)}return s}
/* 被移除、退出、解散：這間社的名單、薦譜、掛盤當場丟掉 */
function clbDrop(cid,why){delete CLB.c[cid];if(CLB.me&&Array.isArray(CLB.me.clubs))CLB.me.clubs=CLB.me.clubs.filter(c=>c.cid!==cid);if(why)CLB.gone[cid]=why;
  const L=store.get("clbLive",null);if(L&&L.cid===cid)store.set("clbLive",null)}

/* 帳號被停用棋社（後端 403 club_banned，或 GET me 帶 banned:{until}）：名單、薦譜、掛盤記錄當場丟掉，只記到什麼時候。
   停用中不輪詢、不重試；期滿後 GET me 一次就恢復。提早解除：玩家再打開棋社頁時看得到 */
function clbHoldSet(u){clbClear();CLB.me={agreed:true,kid:false,clubs:[],offers:[],banned:{until:+u||0}};CLB.meAt=Date.now();if(store.get("clbLive",null))store.set("clbLive",null)}
const clbHeld=()=>!!(CLB.me&&CLB.me.banned);
const clbHeldNow=()=>clbHeld()&&+CLB.me.banned.until>Date.now();
/* 期滿時間固定寫臺灣時間 */
function clbTw(t){const d=new Date(+t+8*36e5),z=n=>String(n).padStart(2,"0"),h=z(d.getUTCHours())+":"+z(d.getUTCMinutes());return clbT(`${d.getUTCFullYear()}/${d.getUTCMonth()+1}/${d.getUTCDate()} ${h}`,`${d.getUTCFullYear()}-${z(d.getUTCMonth()+1)}-${z(d.getUTCDate())} ${h} (Taiwan time)`)}

/* ---------- 連線：回 {st,j}，不丟例外。st 0＝沒送出去或連不上 ---------- */
async function clbApi(method,path,body,pub,ms){if(clbOff())return{st:0,j:{error:"kid_local"}};
  const ses=clbSync();if(!pub&&!ses)return{st:401,j:{error:"unauthorized"}};
  const C=new AbortController(),t=setTimeout(()=>C.abort(),ms||CLB_MS);CLB.ctl.add(C);
  try{const h={"Content-Type":"application/json"};if(!pub)h.Authorization="Bearer "+ses;
    const r=await fetch(XQ_ACCT_URL.replace(/\/+$/,"")+"/v1/club/"+path,{method,headers:h,body:body==null?undefined:JSON.stringify(body),signal:C.signal,cache:pub?"default":"no-store"});
    let j=null;try{j=await r.json()}catch(e){}
    if(clbOff())return{st:0,j:{error:"kid_local"}};if(!pub&&clbSync()!==ses)return{st:0,j:{error:"acct_changed"}};   /* 等回應時開了兒童模式、登出或換了帳號：這份不能用 */
    if(!pub&&r.status===401){CLB.expired=true;store.set("acct",null);clbSync()}
    j=j&&typeof j==="object"?j:{};const m=/^c\/([A-Z0-9]{10})/.exec(path);
    if(m&&r.status===403&&j.error==="not_member")clbDrop(m[1],"removed");
    if(!pub&&r.status===403&&j.error==="club_banned")clbHoldSet(j.until);
    if(m&&r.status===409&&j.error==="club_frozen")delete CLB.c[m[1]];   /* 停權：名單、薦譜馬上不留 */
    if(!pub&&r.status===404&&j.error==="not_found"){clbClear();CLB.meta=null;CLB.metaSt=404;clbOnSet(false);clbDoorOff()}   /* meta 可能是幾分鐘前記住的：棋社剛被關掉，入口也收起來 */
    return{st:r.status,j}}
  catch(e){return{st:0,j:{error:clbOff()?"kid_local":"offline"}}}finally{clearTimeout(t);CLB.ctl.delete(C)}}
/* 上次問到的「功能開了沒」：{on,at,v}。只記這三樣，沒有帳號、沒有棋社資料 */
const CLB_OFF_MS=24*36e5,clbVer=()=>String(window.XQ_BUILD||"");
function clbOnSet(on){const o=store.get("clbOn",null);if(!on||!o||!o.on)store.set("clbOn",{on:on?1:0,at:Date.now(),v:clbVer()})}
function clbOffToday(){const o=store.get("clbOn",null);if(!o||o.on||o.v!==clbVer())return false;const d=Date.now()-o.at;return d>=0&&d<CLB_OFF_MS}
/* 功能開了沒＋詞庫（不用登入）。again＝玩家自己按了再試一次；page＝玩家自己打開棋社頁（大廳、對局頁、棋譜頁自動問的，一天內問過沒開就不問） */
function clbMeta(again,page){if(clbOff())return Promise.resolve(null);if(CLB.metaP)return CLB.metaP;if(!page&&!CLB.metaAsked&&clbOffToday())return Promise.resolve(null);if(CLB.metaAsked&&!(again&&!CLB.meta))return Promise.resolve(CLB.meta);
  CLB.metaAsked=true;return CLB.metaP=clbApi("GET","meta",null,true,CLB_META_MS).then(r=>{CLB.metaP=null;if(r.j.error==="kid_local"){CLB.metaAsked=false;return null}CLB.metaSt=r.st;if(r.st===404)clbOnSet(false);
    CLB.meta=r.st===200&&Array.isArray(r.j.names)&&Array.isArray(r.j.seals)?r.j:null;if(CLB.meta)clbOnSet(true);return CLB.meta})}
/* keep＝手上有就用，不管多舊：只有棋社首頁才需要最新的 */
async function clbMe(force,keep){const s=clbSync();if(!s)return{st:401,j:{error:"unauthorized"}};if(!force&&CLB.me&&((keep&&(!clbHeld()||clbHeldNow()))||Date.now()-CLB.meAt<CLB_POLL))return{st:200,j:CLB.me};
  const r=await clbApi("GET","me");if(r.st===200&&r.j.banned){clbHoldSet(r.j.banned.until);CLB.me.kid=!!r.j.kid;CLB.expired=false;return{st:200,j:CLB.me}}if(r.st===200){CLB.me=r.j;CLB.meAt=Date.now();CLB.expired=false;for(const c of r.j.clubs||[])delete CLB.gone[c.cid]}return r}

/* ---------- 名字 ---------- */
const clbWord=(k,code)=>{const L=CLB.meta&&CLB.meta[k]||[],x=L.find(q=>q.code===code);return x?clbT(x.zh,x.en):""};
const CLB_CN=["","","二","三","四","五","六","七","八","九","十"];
function clbName(c){if(!c)return"";if(c.kind==="official"){const o=CLB.meta&&CLB.meta.official||{zh:"千秋雅集",en:"Qianqiu Gathering"},s=c.seq|0;return clbT(o.zh+(s>1?CLB_CN[s]||s:""),o.en+(s>1?" "+s:""))}
  return(clbWord("names",c.name)||clbT("棋社","Chess Club"))+(c.no?clbT("・","\u00a0·\u00a0")+(c.no|0):"")}
const clbSealChar=c=>{const L=CLB.meta&&CLB.meta.seals||[],x=L.find(q=>q.code===(c&&c.seal));return x?x.zh:"棋"};
const clbSeal=(c,cls)=>`<span class="clb-seal${cls?" "+cls:""}" data-noi18n aria-hidden="true">${esc(clbSealChar(c))}</span>`;
const clbWho=m=>m?`${clbWord("aliases",m.alias)||clbT("棋友","Member")}${clbT("・","\u00a0·\u00a0")}${m.n|0}`:clbT("棋友","Member");
const clbDate=t=>{const d=new Date(+t||0);return`${d.getMonth()+1}/${d.getDate()}`};
const clbTime=t=>{const d=new Date(+t||0);return clbDate(t)+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
const CLB_BK={shiqingyaqu:["適情雅趣","Shiqing Yaqu"],juzhongmi:["橘中秘","Juzhong Mi"],meihuapu:["梅花譜","Meihua Pu"],kaiju:["古典開局譜","Classical openings"],canju:["古典殘局譜","Classical endgames"],xuyinchuan:["許銀川對局","Xu Yinchuan games"],gmgames:["特級大師對局","Grandmaster games"],brilliant:["妙棋精選","Brilliant moves"],jinju:["今局新篇","Modern games"]};
const clbHas=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const clbBook=k=>clbHas(CLB_BK,k)?clbT(CLB_BK[k][0],CLB_BK[k][1]):clbT("棋譜","Game record");

/* ---------- 錯誤說白話，並說下一步（只用固定句子，不帶伺服器回的字串或代號） ---------- */
function clbErr(r){const e=r&&r.j&&r.j.error||"",u=r&&r.j&&+r.j.until||0,L={
  club_banned:[`這個帳號暫停使用棋社${u?`，到 ${clbTw(u)} 恢復`:""}。對弈、存檔和其他功能照常。`,`Clubs are paused for this account${u?` until ${clbTw(u)}`:""}. Playing, saves and everything else still work.`],
  offline:["連不上棋社。看看網路，等一下再試。","Can't reach the club. Check your connection and try again."],
  kid_local:["兒童模式開著，棋社不開放。","Clubs are closed in Kids Mode."],kid_mode:["這個帳號開了兒童模式，棋社不開放。請家長解鎖。","This account is in Kids Mode, so clubs are closed. A parent can unlock it."],
  unauthorized:["登入過期了，請重新登入。","Your sign-in has expired. Please sign in again."],acct_changed:["帳號換過了，請再試一次。","The account changed. Please try again."],
  stale:["手機時間不準，沒辦法掛盤。請到手機設定打開自動校時。","Your phone's clock is off. Turn on automatic time in your phone's settings."],
  rules_required:["請先看過棋社規範並同意。","Please read and accept the club rules first."],not_member:["你已經不在這間棋社了。","You're no longer in this club."],not_owner:["只有社長能這樣做。","Only the club owner can do that."],
  official_cooldown:[`剛離開千秋雅集，${u?clbTime(u)+" 以後":"明天"}才能再進。先看看別的棋社，或到大廳找棋友。`,`You just left the Gathering. You can return ${u?"after "+clbTime(u):"tomorrow"}. Try another club or the lobby meanwhile.`],
  daily_limit:["今天改太多次了，明天再來。看棋、看名單都照常。","Too many changes today. Please continue tomorrow. You can still browse and watch."],
  club_orphan:["社長離開了，要先有社員接任。","The owner left. A member needs to take over first."],club_frozen:["這間棋社已停權，暫時不能用。","This club is suspended for now."],
  rate_limited:["按得太快了，等一分鐘再試。","Too many tries. Wait a minute and try again."],own_limit:["每個人只能當一間棋社的社長。","You can own only one club."],
  join_limit:["最多加入 3 間棋社。先離開一間，再加入新的。","You can join up to 3 clubs. Leave one first."],create_cooldown:[`剛解散過棋社，${u?clbTime(u)+" 以後":"過幾天"}才能再建。`,`You closed a club recently. You can create another ${u?"after "+clbTime(u):"in a few days"}.`],
  bad_code:["找不到這組邀請碼。請社長再確認一次。","That invite code wasn't found. Ask the owner to check it."],code_expired:["這組邀請碼過期了。請社長給你新的一組。","That invite code has expired. Ask the owner for a new one."],
  too_many_codes:[`試太多次了，${u?clbTime(u)+" 以後":"等 15 分鐘"}再輸入。`,`Too many tries. Try again ${u?"after "+clbTime(u):"in 15 minutes"}.`],removed:["你被這間棋社移除過，30 天內不能再加入。可以去千秋雅集，或加入別的棋社。","This club removed you, so you can't rejoin for 30 days. Try Qianqiu Gathering or another club."],
  club_full:["這間棋社滿 30 人了。等有人離開，或先去千秋雅集。","This club is full (30 members). Try later, or join Qianqiu Gathering."],no_such_member:["這位社員已經離開了。","That member has already left."],no_offer:["這個邀請已經收回或過期了。","That offer was withdrawn or has expired."],
  owner_must_transfer:["你是社長。先把棋社交給別人，或解散棋社，才能離開。","You're the owner. Hand the club over or close it before leaving."],already_posted:["這一盤 7 天內已經有人推薦過了。","This game was already shared in the last 7 days."],
  post_limit:["今天推薦滿 3 盤了，明天再來。","You've shared 3 games today. Come back tomorrow."],bad_signature:["這盤的簽名對不上，沒辦法給社員看。","This game's signature doesn't match, so it can't be shown."],
  login_again:["要重新登入一次才能解鎖。請家長先登出，再用同一個帳號登入。","Sign in again to unlock. A parent should sign out, then sign in with the same account."],block_limit:["封鎖名單滿了，先解除幾位。","Your block list is full. Unblock someone first."],
  report_limit:["今天檢舉滿 10 件了，明天再送。","You've sent 10 reports today. Please continue tomorrow."],no_such_post:["這份推薦已經拿掉了。","That recommendation is already gone."],
  no_sign:["這盤不能給社員看：對方的 App 太舊，或這盤剛下完。","This game can't be shown: the opponent's app is too old, or the game just ended."]};
  if(r&&r.st>=500)return clbT("棋社暫時連不上。登入、存檔和下棋都照常，等一下再試。","Clubs are temporarily unavailable. Sign-in, saves and games still work.");
  const x=clbHas(L,e)?L[e]:null;return x?clbT(x[0],x[1]):clbT("沒有成功，等一下再試。","That didn't work. Please try again.")}

/* ---------- 樣式：古風的棋社門面（木匾、朱印、掛軸、客簿），沿用 .card／.btn 的紙色和字型 ---------- */
function clbCss(){if(document.getElementById("clbCss"))return;const s=document.createElement("style");s.id="clbCss";s.textContent=`
.clb{max-width:760px;margin:0 auto;padding:12px 12px calc(28px + env(safe-area-inset-bottom,0px))}
.clb p{margin:0 0 8px;line-height:1.7;text-wrap:pretty;overflow-wrap:anywhere}.clb .muted{font-size:13px}
.clb-plq{position:relative;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;padding:18px 14px;margin:2px 0 6px;border-radius:6px;color:#f4dfa8;text-align:center;
  background:repeating-linear-gradient(92deg,rgba(0,0,0,.10) 0 2px,transparent 2px 9px),linear-gradient(#5b3a22,#3d2415);border:3px solid #2a180d;box-shadow:inset 0 0 0 2px #a9803f,0 3px 8px rgba(40,24,12,.35)}
.clb-plq h2{flex:none;margin:0;font:900 clamp(18px,6vw,28px)/1.25 var(--serif,serif);letter-spacing:.06em;white-space:nowrap;text-shadow:0 1px 0 #1d1008}
html[lang^=en] .clb-plq h2{font-size:clamp(15px,4.7vw,26px);letter-spacing:0}
.clb-seal{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:5px;background:#a62c20;color:#fff4e0;font:900 21px/1 var(--serif,serif);box-shadow:inset 0 0 0 1.5px rgba(255,240,220,.55)}
.clb-seal.s{width:28px;height:28px;font-size:17px}
.clb-sub{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;margin:0 0 12px;font-size:13px;color:var(--muted)}.clb-sub span{white-space:nowrap}
.clb-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:20px 2px 8px}
.clb-h h3{flex:none;margin:0;white-space:nowrap;font:900 17px/1.3 var(--serif,serif)}.clb-h small{min-width:0;margin-left:auto;font-size:12.5px;line-height:1.4;color:var(--muted);text-align:right;text-wrap:balance}
.clb .card{margin:0 0 10px}.clb-scroll{position:relative;border-left:6px solid #7a5230;border-right:6px solid #7a5230}
.clb-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px}.clb-row+.clb-row{border-top:1px solid var(--line);margin-top:8px;padding-top:8px}
.clb-row .g{flex:1 1 150px;min-width:0}.clb-row .g b{display:block;font:800 15px/1.4 var(--serif,serif);overflow-wrap:anywhere;text-wrap:balance}.clb-row .g span{display:block;font-size:12.5px;line-height:1.5;color:var(--muted);text-wrap:balance}
.clb-rb{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
.clb-b{flex:none;font-family:inherit;min-height:44px;min-width:44px;padding:0 14px;border-radius:10px;border:1px solid var(--ghost-edge,var(--line));background:var(--bg);color:var(--ink);font-weight:700;font-size:14px;line-height:1.3;white-space:nowrap}
.clb-b.m{background:var(--btn-main,var(--accent));color:#fff;border-color:transparent}.clb-b.d{color:var(--red,#b3261e)}.clb-b[disabled]{opacity:.55}
.clb-bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.clb-bs .clb-b{flex:1 1 auto}
.clb .btn{min-height:46px;line-height:1.25;white-space:nowrap;font-size:15.5px;padding:10px 8px}
.clb-open{display:flex;width:100%;align-items:center;gap:12px;text-align:left;color:inherit;min-height:60px;font-family:inherit}.clb-open .g{flex:1;min-width:0}.clb-open .g b{display:block;font:900 16px/1.35 var(--serif,serif);text-wrap:balance}.clb-open .g span{display:block;font-size:12.5px;line-height:1.5;color:var(--muted);text-wrap:balance}
html[lang^=en] .clb-open{gap:10px}html[lang^=en] .clb-open .g b{font-size:clamp(12.5px,3.9vw,16px)}
.clb-gd{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;margin:8px 0 14px}
/* 社名、評語、稱號長短差很多（英文最長 26 字）：每一格至少跟自己的字一樣寬，兩格放不下就自己一行，不用固定格寬 */
.clb-gd.n,.clb-mem{display:flex;flex-wrap:wrap;gap:8px}.clb-gd.n .clb-pk,.clb-mem .clb-mb{flex:1 1 132px;min-width:max-content;max-width:360px}
.clb-gd.sl{grid-template-columns:repeat(auto-fill,minmax(64px,1fr))}.clb-gd.sl .clb-pk{flex-direction:column;gap:3px;padding:6px 2px;font-size:12px}
.clb-pk{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:6px 8px;border-radius:9px;border:1.5px solid var(--line);background:var(--bg);color:inherit;font-family:inherit;font-size:14px;font-weight:700;line-height:1.3;white-space:nowrap}
.clb-pk.on{border-color:#a62c20;box-shadow:inset 0 0 0 1.5px #a62c20;background:color-mix(in srgb,#a62c20 10%,var(--card))}
.clb-in{display:block;width:100%;box-sizing:border-box;min-height:52px;margin:6px 0 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg);color:inherit;text-align:center;font:800 22px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase}
.clb-code{display:block;margin:6px 0 4px;text-align:center;font:900 28px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.08em;white-space:nowrap}
.clb-w{padding:10px 12px;margin:0 0 10px;border-radius:9px;border:1px solid #a9803f;background:color-mix(in srgb,#e2b53e 14%,var(--card));font-size:14px;line-height:1.6}
.clb-mb{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;min-height:52px;padding:6px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:inherit;font-family:inherit;text-align:left}.clb-mb b{font:800 14px/1.35 var(--serif,serif);white-space:nowrap}.clb-mb span{font-size:12px;line-height:1.35;color:var(--muted);white-space:nowrap}
.clb-ct{text-align:center;padding:24px 16px}.clb-ct .em{font-size:44px;line-height:1.2}.clb-ct h2{margin:6px 0 8px;font:900 20px/1.35 var(--serif,serif);text-wrap:balance}
.clb-sh .clb-b{width:100%;margin-top:8px}.clb-sh p{margin:0 0 8px;font-size:14px;line-height:1.6}
@media (min-width:700px){.clb-2{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start}}
.lobby-page #clbSpot{left:44%;top:31%}.lobby-page.scw-l #clbSpot{left:14%;top:22%}
.clb-door{display:flex;width:100%;align-items:center;gap:10px;min-height:56px;margin:10px 0 0;text-align:left;font:inherit;color:inherit;cursor:pointer}.clb-door b{display:block;white-space:nowrap}.clb-door small{display:block;font-size:12.5px;line-height:1.45;color:var(--muted);text-wrap:balance}`;document.head.append(s)}

/* ---------- 頁面骨架 ---------- */
const clbBtn=(act,zh,en,cls)=>`<button type="button" class="clb-b${cls?" "+cls:""}" data-cl="${esc(act)}">${esc(clbT(zh,en))}</button>`;
const clbHead=(zh,en,sz,se)=>`<div class="clb-h"><h3>${esc(clbT(zh,en))}</h3>${sz?`<small>${esc(clbT(sz,se))}</small>`:""}</div>`;
const clbCard=(em,h,p,btns)=>`<div class="card clb-ct"><div class="em" aria-hidden="true">${em}</div><h2>${esc(h)}</h2><p>${esc(p)}</p>${btns||""}</div>`;
const clbWait=()=>`<div class="card muted clb-ct">${esc(clbT("正在推開棋社的門…","Opening the club door…"))}</div>`;
function clbTop(t,back){setTop(t,back);if(clbEn())try{const b=document.getElementById("back");if(b&&!b.hidden)b.innerHTML="<b>‹</b>"+(back==="#/club"?"Clubs":"Lobby")}catch(e){}}
/* P＝這一頁的狀態；換頁後 alive＝false，晚到的回應不再畫 */
function ClubPage(v,p){p=p||[];const a=p[0]||"";
  if(clbOff()){clbClear();return typeof lbsParentOffPage==="function"?lbsParentOffPage(v):Lobby(v)}
  if(clbBan()&&typeof lbsBanPage==="function")return lbsBanPage(v);
  clbCss();setTabs(false);const kind=!a?"home":/^(new|join|rules|blocks)$/.test(a)?a:/^[A-Z0-9]{10}$/.test(a)?"club":"home";
  clbTop({home:clbT("棋社","Chess Clubs"),new:clbT("創建棋社","Create a club"),join:clbT("加入棋社","Join a club"),rules:clbT("棋社規範","Club rules"),blocks:clbT("封鎖名單","Blocked members"),club:clbT("棋社","Chess Club")}[kind],kind==="home"?"#/lobby":"#/club");
  v.innerHTML='<div class="clb"></div>';const P={v,root:v.querySelector(".clb"),kind,cid:kind==="club"?a:"",alive:true,pick:{name:"",seal:""},code:"",peek:null,tm:0,touch:Date.now()};CLB.page=P;
  P.root.addEventListener("click",e=>{const b=e.target.closest("[data-cl]");if(!b||b.disabled||!P.root.contains(b))return;const s=b.dataset.cl,i=s.indexOf(":"),k=i<0?s:s.slice(0,i),x=i<0?"":s.slice(i+1);vibrate(5);if(clbHas(CLB_ACT,k))CLB_ACT[k](x,P,b)});
  P.root.innerHTML=clbWait();clbLoad(P);
  const tch=()=>clbTouch(P);for(const k of["pointerdown","keydown"])document.addEventListener(k,tch,{passive:true,capture:true});
  const vis=()=>{if(P.hold)return clbHoldWait(P);if(document.hidden)clbStop(P);else if(P.alive&&P.kind==="club"&&CLB.c[P.cid]){P.touch=Date.now();clbPull(P)}},hid=()=>clbStop(P);document.addEventListener("visibilitychange",vis);addEventListener("pagehide",hid);
  return{stop:()=>{P.alive=false;clbStop(P);for(const k of["pointerdown","keydown"])document.removeEventListener(k,tch,true);document.removeEventListener("visibilitychange",vis);removeEventListener("pagehide",hid);if(CLB.page===P)CLB.page=null}}}
const clbStop=P=>{clearTimeout(P.tm);P.tm=0};
/* 下一次什麼時候讀：fail＝連續失敗幾次（busy＝429 或 5xx）；same＝連續幾次沒變 */
const clbGap=(fail,same,busy)=>Math.min(CLB_POLL_MAX,Math.max(busy?CLB_BUSY:0,fail?CLB_POLL*Math.pow(2,fail):same>=5?CLB_SLOW:CLB_POLL))+Math.floor(Math.random()*CLB_JIT);
const clbBusyGame=()=>{try{return!!(window.XQNet&&XQNet.playing())}catch(e){return false}};
/* 這頁現在該不該自己更新 */
const clbLiveOk=P=>P.alive&&P.kind==="club"&&!document.hidden&&!clbOff()&&!clbBusyGame()&&Date.now()-P.touch<CLB_IDLE;
function clbNext(P){clbStop(P);const o=CLB.c[P.cid];if(!o||!clbLiveOk(P))return;P.tm=setTimeout(()=>{P.tm=0;if(clbLiveOk(P))clbPull(P)},Math.max(1000,o.due-Date.now()))}
/* 碰了畫面：停著的接著更新；放慢過的回到 60 秒 */
function clbTouch(P){P.touch=Date.now();if(P.hold){if(!P.tm)clbHoldWait(P);return}const o=CLB.c[P.cid];if(P.kind!=="club"||!o)return;if(o.same>=5&&!o.fail){o.same=0;o.due=Math.min(o.due,Date.now()+clbGap(0,0));clbStop(P)}if(!P.tm&&!P.pulling&&clbLiveOk(P))clbPull(P)}
const clbSet=(P,h)=>{if(!P.alive||!P.root.isConnected)return false;const y=P.v.scrollTop;P.root.innerHTML=h;P.v.scrollTop=y;return true};

/* 進門前的幾關：功能開了沒 → 登入 → 帳號有沒有鎖兒童模式 → 規範。過了回 true */
function clbShut(P){clbStop(P);const off=CLB.metaSt===404;clbSet(P,clbCard("🏮",off?clbT("棋社還沒開門","Clubs aren't open yet"):clbT("棋社暫時連不上","Can't reach the clubs"),off?clbT("先到大廳找棋友，或看一盤好棋。","Find a player in the lobby, or enjoy a good game."):clbT("看看網路，等一下再試。登入、存檔和下棋都照常。","Check your connection and try again. Sign-in, saves and games still work."),
    `<div class="clb-bs">${off?"":clbBtn("retry","再試一次","Try again","m")}${clbBtn("go:#/lobby","回大廳","Back to the lobby")}${clbBtn("go:#/db","去看棋譜","Browse games")}</div>`))}
async function clbGate(P,force){const m=await clbMeta(force,true);if(!P.alive)return false;
  if(clbOff()){clbClear();route();return false}
  if(!m){clbShut(P);return false}
  if(!clbSync()){clbIntro(P);return false}
  const r=await clbMe(force,P.kind!=="home"&&!clbHeld());if(!P.alive)return false;
  if(r.st===401){clbIntro(P);return false}
  if(r.st!==200){if(r.j.error==="kid_local")return false;clbFail(P,r);return false}
  if(r.j.kid){clbKidLock(P);return false}
  if(r.j.banned){clbHold(P);return false}
  if(!r.j.agreed&&P.kind!=="rules"){P.kind="rules";P.next=location.hash}
  return true}
/* 帳號被停用：整頁只有這段。期滿（最快 1 分鐘後）自己問一次，不輪詢；進背景就停，回來碰到再看 */
function clbHold(P){clbStop(P);const u=+(CLB.me&&CLB.me.banned||{}).until||0;P.hold=true;clbSet(P,clbCard("⏸️",clbT("棋社暫停使用","Clubs are paused"),clbErr({st:403,j:{error:"club_banned",until:u}}),
  `<div class="clb-bs">${clbBtn("go:#/lobby","回大廳","Back to the lobby")}${clbBtn("go:#/db","去看棋譜","Browse games")}</div>`));clbHoldWait(P)}
function clbHoldWait(P){clbStop(P);if(!P.alive||!P.hold||document.hidden||clbOff())return;const at=clbHeld()?Math.max(+CLB.me.banned.until+1000,CLB.meAt+CLB_POLL):0,w=at-Date.now();
  if(w<=0){P.hold=false;clbLoad(P);return}if(w<864e5)P.tm=setTimeout(()=>{P.tm=0;clbHoldWait(P)},w)}
function clbFail(P,r){if(clbHeld())return clbHold(P);if(!CLB.meta&&CLB.metaSt===404)return clbShut(P);clbSet(P,clbCard("🏮",clbT("棋社暫時連不上","Can't reach the clubs"),clbErr(r),`<div class="clb-bs">${clbBtn("retry","再試一次","Try again","m")}${clbBtn("go:#/lobby","回大廳","Back to the lobby")}</div>`))}
/* 沒登入：說明棋社是什麼、怎麼登入 */
function clbIntro(P){try{acctCss()}catch(e){}const can=acctProviders().length>0,ex=CLB.expired;
  const ok=clbSet(P,`${clbPlaque(null)}${ex?`<div class="clb-w">${esc(clbT("登入過期了。重新登入就能回到棋社，社籍都還在。","Your sign-in expired. Sign in again to return. You're still in your clubs."))}</div>`:""}
    <div class="card"><p><b>${esc(clbT("一間小棋社，一群固定的棋友。","A small club with familiar faces."))}</b></p>
    <p>${esc(clbT("星槎停靠各朝渡口，往來棋人於茶坊相逢。棋局有終，棋緣未盡。","Travellers meet at the teahouse by the ferry. Games end, but chess friendships last."))}</p>
    <p>${esc(clbT("在這裡可以看社員正在下的棋、大家推薦的好棋譜，也可以拿邀請碼找朋友進來。","Watch members play, enjoy the games they recommend, and invite friends with a code."))}</p>
    <p class="muted">${esc(clbT("沒有聊天。名單上只有稱號，社員看不到你的帳號。你按「給社員看」時，社員會看到那一盤雙方在大廳的名字。","There is no chat. The member list shows only titles, never your account. If you tap Show my club, members will see both players' lobby names in that game."))}</p></div>
    <div class="card"><p><b>${esc(can?clbT("登入後就能進棋社","Sign in to enter"):clbT("這個版本還不能登入","Sign-in isn't available in this version"))}</b></p>${can?`<div id="clbAcc">${acctBtns(false)}</div>`:""}</div>${clbDaily(P)}`);
  if(ok){const a=P.root.querySelector("#clbAcc");if(a)acctWire(a);try{acctAppleTone()}catch(e){}}}
function clbKidLock(P){clbSet(P,clbCard("👧",clbT("這個帳號鎖著棋社","Clubs are locked"),clbT("家長開過兒童模式，所以這個帳號在每支手機都不能進棋社。要打開，請家長先登出、重新登入，10 分鐘內回來按「家長解鎖」。","A parent turned on Kids Mode, so clubs are locked on every device. To unlock, a parent should sign out, sign in again, and tap Unlock within 10 minutes."),
  `<div class="clb-bs">${clbBtn("unkid","家長解鎖","Unlock (parent)","m")}${clbBtn("go:#/settings","到設定","Settings")}${clbBtn("go:#/lobby","回大廳","Back to the lobby")}</div>`))}
const clbPlaque=c=>`<div class="clb-plq" data-bot-avoid>${c?clbSeal(c):""}<h2>${esc(c?clbName(c):clbT("以棋會友","Friends over Chess"))}</h2></div>`;   /* 匾上不寫「棋社」：跟頂欄頁名一樣的標題，07t3 會當成重複藏起來 */

async function clbLoad(P,force){if(!await clbGate(P,force))return;if(P.kind==="club")return clbPull(P,true);clbPaint(P)}
function clbPaint(P){const k=P.kind;clbSet(P,k==="new"?clbNew(P):k==="join"?clbJoin(P):k==="rules"?clbRules(P):k==="blocks"?clbWait():clbHome(P));
  if(k==="blocks")clbBlocks(P);if(k==="join"){const i=P.root.querySelector("#clbCode");if(i)i.oninput=()=>{P.code=i.value;if(P.codeErr){P.codeErr="";const e=P.root.querySelector("#clbCodeErr");if(e)e.remove();i.removeAttribute("aria-invalid")}}}}

/* ---------- 棋社首頁 ---------- */
function clbHome(P){const M=CLB.me||{clubs:[],offers:[]},L=M.clubs||[],off=L.find(c=>c.kind==="official"),mine=L.filter(c=>c.kind!=="official"),own=mine.some(c=>c.role==="owner");
  const line=c=>`<button type="button" class="card clb-open" data-cl="go:#/club/${esc(c.cid)}">${clbSeal(c)}<span class="g"><b>${esc(clbName(c))}</b><span>${esc(c.state==="frozen"?clbT("已停權","Suspended"):c.state==="orphan"?clbT("等人接任社長","Needs a new owner"):(c.role==="owner"?clbT("我是社長・","Owner · "):"")+clbT(`${c.count|0} 人`,`${c.count|0} member${c.count===1?"":"s"}`)+clbT("・稱號 "," · You: ")+clbWho(c.me))}</span></span><span aria-hidden="true">›</span></button>`;
  const of=(M.offers||[]).map(o=>{const c=L.find(x=>x.cid===o.cid);return c&&c.state==="ok"?`<div class="clb-w">${esc(clbT(`${clbName(c)} 想請你接任社長（${clbDate(o.exp)} 前）。`,`${clbName(c)} asks you to become its owner (until ${clbDate(o.exp)}).`))}<div class="clb-bs">${clbBtn("go:#/club/"+c.cid,"去看看","Take a look","m")}</div></div>`:""}).join("");
  return`${clbPlaque(null)}<div class="clb-sub" data-bot-avoid><span>${esc(clbT("棋局有終，棋緣未盡","Games end, friendships last"))}</span></div>${of}
    ${clbHead("千秋雅集","Qianqiu Gathering","官方新手社，誰都能進","Official club, open to all")}
    ${off?line(off):`<div class="card"><p>${esc(clbT("第一次來，從這裡開始。每天有一盤好棋，也看得到其他棋友推薦的棋譜。","New here? Start with a good game every day and picks from other players."))}</p><button type="button" class="btn" data-cl="official">${esc(clbT("進千秋雅集","Enter the Gathering"))}</button></div>`}
    ${clbHead("我的棋社","My clubs",`${mine.length}／3 間`,`${mine.length} of 3`)}
    ${mine.length?mine.map(line).join(""):`<div class="card"><p>${esc(clbT("還沒有自己的棋社。拿朋友的邀請碼加入，或自己開一間。","No club yet. Join a friend's with a code, or start your own."))}</p></div>`}
    <div class="clb-bs">${clbBtn("go:#/club/join","輸入邀請碼","Enter a code","m")}${own?"":clbBtn("go:#/club/new","創建棋社","Create a club")}</div>
    ${clbDaily(P)}
    <div class="clb-bs">${clbBtn("go:#/club/rules","棋社規範","Club rules")}${clbBtn("go:#/club/blocks","封鎖名單","Blocked members")}</div>`}

/* ---------- 今日賞局：官方棋譜庫照日期輪，今天大家看到同一盤；沒人在線時社頁也有得看 ---------- */
const CLB_DB=["jinju","meihuapu","juzhongmi","shiqingyaqu","brilliant"];
let CLB_DAY=null;
const clbDayN=()=>Math.floor((Date.now()+8*36e5)/864e5);
async function clbDayGet(){const d=clbDayN();if(CLB_DAY&&CLB_DAY.d===d)return CLB_DAY;const c=CLB_DB[d%CLB_DB.length];
  try{const r=await api("/db/items?c="+c),L=r&&r.items||[];if(!L.length)return null;const it=L[(Math.floor(d/CLB_DB.length)*37)%L.length];return CLB_DAY={d,c,id:it.id,it}}catch(e){return null}}
/* it 一律是本機棋譜庫讀出來的那一筆 */
const clbGameT=it=>clbT(String(it.title||it.name||"").replace(/^\s*\d+[-、.．]\s*/,"")||(it.red?`${it.red} 對 ${it.black}`:"")||(it.no?`第 ${it.no} 局`:"一盤好棋"),it.no?"Game "+it.no:"A fine game");
const clbDayHTML=x=>x?`<p><b>${esc(clbT("今日賞局","Today's game"))}</b><br><span class="muted">${esc(clbBook(x.c))}</span></p><p>${esc(clbGameT(x.it))}</p><div class="clb-bs">${clbBtn("day","觀看棋譜","Watch this game","m")}${clbBtn("go:#/db","看看其他棋局","Browse more")}</div>`
      :`<p>${esc(clbT("棋譜還沒載好，先去書架挑一盤。","Today's game isn't loaded yet. Pick one from the library."))}</p><div class="clb-bs">${clbBtn("go:#/db","去看棋譜","Browse games","m")}</div>`;
function clbDaily(P){const have=CLB_DAY&&CLB_DAY.d===clbDayN();if(!have)setTimeout(async()=>{const x=await clbDayGet(),b=P.alive&&P.root.querySelector("#clbDay");if(b)b.innerHTML=clbDayHTML(x)},0);
  return clbHead("茶案","Tea table","每天一盤好棋","One good game a day")+`<div class="card clb-scroll" id="clbDay">${have?clbDayHTML(CLB_DAY):`<p class="muted">${esc(clbT("正在擺棋…","Setting up the board…"))}</p>`}</div>`}
function clbSee(c,g){store.set("dbReturn",{c,at:Date.now(),to:clbHere()?location.hash:"#/club"});location.hash=`#/db/${encodeURIComponent(c)}/${encodeURIComponent(g)}`}

/* ---------- 規範 ---------- */
function clbRules(P){const ag=CLB.me&&CLB.me.agreed,R=[["以棋會友","Play in good spirit","尊重每一位棋友。輸贏都是一盤棋。","Respect every player. Win or lose, it's a game."],["不騷擾、不冒充","No harassment or impersonation","不用社名、推薦或掛盤去騷擾別人，也不冒充官方或別人。","Don't use club names, picks or shared games to harass anyone or pose as someone else."],
    ["不作弊","No cheating","線上對局不用棋力程式代下，不串通輸贏。","Don't use engines in online games or arrange results."],["不交換個人資料","Keep private things private","邀請碼只給認識的人。不約陌生人到 App 外面。","Share invite codes only with people you know. Don't arrange to meet strangers."],
    ["看到問題就檢舉","Report problems","每位社員、每份推薦、每間棋社都能檢舉。社員可以封鎖。對方不會知道是誰。","You can report any member, pick or club, and block members. They won't know who did it."],["我們會處理","We act on reports","違規的棋社會被停權，看不到名單、推薦和掛盤。違規的帳號可能被停用棋社 1～365 天，對弈和存檔照常。","Clubs that break the rules are suspended, and their members, picks and live games are hidden. Accounts may be blocked from clubs for 1 to 365 days. Playing and saves still work."]];
  return`${clbPlaque(null)}<div class="card">${R.map(x=>`<p><b>${esc(clbT(x[0],x[1]))}</b><br>${esc(clbT(x[2],x[3]))}</p>`).join("")}</div>
    <div class="card"><p class="muted">${esc(clbT("伺服器會存：你在哪幾間棋社、稱號和編號、推薦的棋譜、掛著的盤、封鎖名單、使用次數、被請離開的紀錄、家長鎖狀態和鎖上時間，和同意規範的時間。刪除帳號時一起刪掉，只留一個刪過帳號的記號 30 天。","Stored on the server: your clubs, titles and numbers, recommended games, shared live games, block list, usage counts, removals from clubs, whether a parent has locked clubs and when, and when you accepted these rules. All are deleted with your account, except a deletion marker kept for 30 days."))}</p>
    <p class="muted">${esc(clbT("帳號被停用棋社時，停用紀錄留到期滿（1～365 天）。管理紀錄留 180 天。刪除帳號時，停用紀錄會刪掉，管理紀錄會清掉你的帳號編號。","If your account is blocked from clubs, that record is kept until the block ends (1 to 365 days). Moderation records are kept for 180 days. Deleting your account deletes the block record and clears your account ID from moderation records."))}</p>
    <p class="muted">${esc(clbT("檢舉紀錄留 180 天。刪除帳號時會清掉帳號編號，但社員代號、推薦代號、稱號、編號和對局代號會留到期滿。大廳棋譜清掉以前（最多 30 天），對局代號還對得到那盤雙方的名字。","Reports are kept for 180 days. Deleting your account clears your account ID, but the member ID, recommendation ID, title, number and game ID stay until then. Until the lobby's game record is cleared (up to 30 days), the game ID can still be matched to both players' names."))}</p>
    <p class="muted">${esc(clbT("名單上只有稱號。你按「給社員看」時，社員會看到那一盤雙方在大廳的名字，可能因此知道哪個稱號是你。不想讓人知道，就不要按。","The member list shows only titles. If you tap Show my club, members will see both players' lobby names in that game, so they may learn which title is yours. Leave it off if you'd rather not."))}</p>
    <p class="muted">${esc(clbT("兒童模式不開放棋社。","Clubs aren't available in Kids Mode."))}</p>${ag?`<div class="clb-bs">${clbBtn("go:#/club","看過了","Done","m")}</div>`:`<button type="button" class="btn" data-cl="agree">${esc(clbT("我同意，進棋社","I agree, let me in"))}</button><button type="button" class="btn ghost" data-cl="go:#/lobby">${esc(clbT("先不要","Not now"))}</button>`}</div>`}

/* ---------- 建社、加入 ---------- */
/* 邀請碼先在手機上看：全形轉半形、去掉空格和各種橫線；有不會出現的字就說是哪幾個，不拿去問伺服器（猜錯次數有限） */
const CLB_ABC="ABCDEFGHJKMNPQRSTUVWXYZ23456789";   /* 跟後端 club.js 的 ABC 同一組，測試會核對 */
function clbCode(s){const c=String(s||"").normalize("NFKC").replace(/[\s\-_\u2010-\u2015\u2212\u30fc]/g,"").toUpperCase(),bad=[...new Set([...c].filter(x=>!CLB_ABC.includes(x)))],alike=bad.filter(x=>"ILO01".includes(x)),n=[...c].length;
  const err=!n?clbT("請先輸入邀請碼。","Enter an invite code first."):alike.length?clbT(`邀請碼不會有 ${alike.join("、")}。看看是不是抄錯了（I、L、O、0、1 都不用）。`,`Invite codes never contain ${alike.join(", ")}. Check for a copying mistake (I, L, O, 0 and 1 aren't used).`)
    :bad.length?clbT("邀請碼只有英文字母和數字，裡面有別的字，再看一次。","Invite codes contain only letters and numbers. Please check for other characters.")
    :n!==8?clbT(`邀請碼是 8 個字，現在有 ${n} 個。`,`An invite code has 8 characters. You entered ${n}.`):"";return{code:c,err}}
function clbNew(P){const M=CLB.meta,L=(CLB.me&&CLB.me.clubs||[]).filter(c=>c.kind!=="official"),k=P.pick;
  if(L.some(c=>c.role==="owner"))return clbCard("🏮",clbT("你已經有一間棋社","You already have a club"),clbErr({st:409,j:{error:"own_limit"}}),`<div class="clb-bs">${clbBtn("go:#/club","回棋社","Back to clubs","m")}</div>`);
  if(L.length>=3)return clbCard("🏮",clbT("已經加入 3 間棋社","You're in 3 clubs"),clbErr({st:409,j:{error:"join_limit"}}),`<div class="clb-bs">${clbBtn("go:#/club","回棋社","Back to clubs","m")}</div>`);
  const nm=M.names.find(x=>x.code===k.name),sl=M.seals.find(x=>x.code===k.seal);
  return`${clbPlaque(nm?{kind:"player",name:nm.code,seal:k.seal}:null)}
    ${clbHead("挑一個社名","Pick a name","社號由系統給，同名也分得清楚","Each club also gets a number")}<div class="clb-gd n">${M.names.map(x=>`<button type="button" class="clb-pk${x.code===k.name?" on":""}" data-cl="nm:${esc(x.code)}" aria-pressed="${x.code===k.name}">${esc(clbT(x.zh,x.en))}</button>`).join("")}</div>
    ${clbHead("挑一枚社印","Pick a seal")}<div class="clb-gd sl">${M.seals.map(x=>`<button type="button" class="clb-pk${x.code===k.seal?" on":""}" data-cl="sl:${esc(x.code)}" aria-label="${esc(clbT("社印 "+x.zh,"Seal: "+x.en))}" aria-pressed="${x.code===k.seal}">${clbSeal({seal:x.code},"s")}${clbEn()?`<span>${esc(x.en)}</span>`:""}</button>`).join("")}</div>
    <div class="card"><p class="muted">${esc(clbT("每人能開一間。你會是社長，可以發邀請碼、請人離開、交棒或解散。社名開了就不能改。","You can own one club. As owner you can invite, remove members, hand it over or close it. The name can't be changed later."))}</p>
    <button type="button" class="btn" data-cl="create"${nm&&sl?"":" disabled"}>${esc(nm&&sl?clbT("掛上匾額，開社","Hang the plaque and open"):clbT("先挑社名和社印","Pick a name and a seal"))}</button></div>`}
function clbJoin(P){const c=P.peek;return`${clbPlaque(c)}${c?`<div class="card"><p>${esc(clbT(`${clbName(c)}，現在 ${c.count|0}／30 人。`,`${clbName(c)} has ${c.count|0} of 30 members.`))}</p><p class="muted">${esc(clbT("加入後，社員看得到你的稱號和你推薦的棋譜，看不到你的帳號。你按「給社員看」時，也會看到那一盤雙方在大廳的名字。","Members will see your title and the games you recommend, never your account. If you tap Show my club, they will also see both players' lobby names in that game."))}</p>
      ${c.full?`<p>${esc(clbErr({st:409,j:{error:"club_full"}}))}</p>${(CLB.me&&CLB.me.clubs||[]).some(x=>x.kind==="official")?"":`<button type="button" class="btn" data-cl="official">${esc(clbT("進千秋雅集","Enter the Gathering"))}</button>`}`:c.state!=="ok"?`<p>${esc(clbErr({st:409,j:{error:"club_"+c.state}}))}</p>`:`<button type="button" class="btn" data-cl="join">${esc(clbT("就是這間，加入","Yes, join this club"))}</button>`}
      <button type="button" class="btn ghost" data-cl="unpeek">${esc(clbT("換一組邀請碼","Use another code"))}</button><div class="clb-bs">${clbBtn("repcode","檢舉這間棋社","Report this club")}</div></div>`
    :`<div class="card"><label for="clbCode"><b>${esc(clbT("邀請碼","Invite code"))}</b></label><input class="clb-in" id="clbCode" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="ABCD-EFGH" value="${esc(P.code)}"${P.codeErr?` aria-invalid="true" aria-describedby="clbCodeErr"`:""}>${P.codeErr?`<div class="clb-w" id="clbCodeErr" role="alert">${esc(P.codeErr)}</div>`:""}<p class="muted">${esc(clbT("8 個字，大小寫、空格都沒關係，不會有 I、L、O、0、1。會先給你看是哪一間棋社，再決定要不要加入。","8 characters. Case and spaces don't matter, and I, L, O, 0 and 1 aren't used. You'll see the club before you join."))}</p>
      <button type="button" class="btn" data-cl="peek">${esc(clbT("看看是哪一間","See which club"))}</button></div><div class="card"><p>${esc(clbT("沒有邀請碼？千秋雅集誰都能進。","No code? Qianqiu Gathering is open to everyone."))}</p><button type="button" class="btn ghost" data-cl="official">${esc(clbT("進千秋雅集","Enter the Gathering"))}</button></div>`}`}
async function clbBlocks(P){const r=await clbApi("GET","blocks");if(!P.alive)return;if(r.st!==200)return r.st===401?clbIntro(P):clbFail(P,r);const L=(r.j.blocks||[]).filter(b=>CLB_ID.test(String(b.bid)));
  clbSet(P,`<div class="card"><p class="muted">${esc(clbT("封鎖後，你們互相看不到對方的推薦和掛盤。對方不會收到通知。","You and a blocked member can't see each other's picks or live games. They aren't told."))}</p>${L.length?L.map(b=>`<div class="clb-row"><span class="g"><b>${esc(clbWho(b))}</b><span>${esc(clbDate(b.at))}</span></span>${clbBtn("unblock:"+b.bid,"解除","Unblock")}</div>`).join(""):`<p>${esc(clbT("沒有封鎖任何人。","You haven't blocked anyone."))}</p>`}</div>`)}

/* ---------- 社頁 ---------- */
/* 收下來先整理：代號格式不對、不認得的書整筆丟掉 */
function clbClean(d){const ok=x=>x&&CLB_ID.test(String(x.mid));return{club:d.club||{},role:d.role,mid:String(d.mid||""),members:(d.members||[]).filter(ok),offer:d.offer&&ok(d.offer)?d.offer:undefined,
  posts:(d.posts||[]).filter(p=>ok(p)&&CLB_ID.test(String(p.pid))&&clbHas(CLB_BK,p.book)&&/^[A-Za-z0-9_-]{1,40}$/.test(String(p.game))),live:(d.live||[]).filter(l=>ok(l)&&(l.seat==="r"||l.seat==="b"))}}
async function clbPull(P,first){const cid=P.cid,o=CLB.c[cid];if(!P.alive||clbOff())return;if(CLB.gone[cid]){clbGone(P);return}
  if(o&&Date.now()<o.due&&!(first&&o.fail&&Date.now()-o.at>=CLB_POLL)){if(first)clbClub(P);clbNext(P);clbVerify(P);return}
  if(P.pulling||(document.hidden&&!first))return;P.pulling=true;const r=await clbApi("GET","c/"+cid+(o&&o.v?"?v="+encodeURIComponent(o.v):""));P.pulling=false;if(!P.alive)return;
  if(r.st===200){const j=r.j,q=CLB.c[cid];
    if(j.same===true&&!q){delete CLB.c[cid];return clbFail(P,{st:0,j:{error:"offline"}})}   /* 說沒變，手上卻沒有上一份（中途被清掉）：當作沒讀到，按再試一次會讀整份 */
    const d=clbClean(j);if(d.club.state==="frozen"){d.members=[];d.posts=[];d.live=[]}else if(j.same===true){d.members=q.d.members;d.posts=q.d.posts}
    const same=j.same===true?(q.same|0)+1:0;CLB.c[cid]={due:Date.now()+clbGap(0,same),fail:0,same,v:d.club.state==="frozen"||j.same===true&&!q.v?"":String(j.v||""),d};clbClub(P);clbNext(P);clbVerify(P);return}
  if(clbHeld())return clbHold(P);if(CLB.gone[cid])return clbGone(P);if(r.j.error==="kid_local")return;if(r.st===401)return clbIntro(P);if(r.j.error==="kid_mode"){clbClear();return clbKidLock(P)}
  const q=CLB.c[cid];if(!q)return clbFail(P,r);q.fail++;q.at=Date.now();q.due=q.at+clbGap(q.fail,0,r.st===429||r.st>=500);q.note=clbErr(r);clbClub(P);clbNext(P)}   /* 提示跟著這份資料走：離開再回來還在，讀到新的才消失；離上次失敗滿 1 分鐘，再打開就先讀一次 */
function clbGone(P){clbStop(P);const w=CLB.gone[P.cid],mine=w==="left"||w==="dissolved";clbSet(P,clbCard("🏮",w==="left"?clbT("你離開了這間棋社","You left this club"):w==="dissolved"?clbT("棋社解散了","This club was closed"):clbT("你已經不在這間棋社","You're not in this club anymore"),
  mine?clbT("你在這間社的推薦和掛盤都已經拿掉。","Your picks and shared games there have been removed."):clbT("可能是社長請你離開，或棋社解散了。名單已經從這支手機清掉。","The owner may have removed you, or the club was closed. Its member list has been cleared from this phone."),
  `<div class="clb-bs">${clbBtn("go:#/club","回我的棋社","My clubs","m")}${clbBtn("go:#/club/join","輸入別的邀請碼","Enter another code")}</div>`));}
/* 掛盤逐一查驗（一次一盤）；驗過才記進 seen，畫面只認 seen */
const clbLk=l=>[l.mid,l.gid,l.rid,l.seat,l.pk].join("|");
async function clbVerify(P){const o=CLB.c[P.cid];if(!o||P.vf||!window.XQNet||!XQNet.clubSeen)return;P.vf=true;
  try{for(const l of o.d.live.slice()){if(!P.alive||clbOff()||document.hidden)break;if(l.mid===o.d.mid)continue;const k=clbLk(l),s=CLB.seen[k];if(s&&Date.now()-s.at<50000)continue;
    let x=null;try{x=await XQNet.clubSeen(l,6000)}catch(e){}const was=!!(s&&s.x);CLB.seen[k]={at:Date.now(),x};if(P.alive&&CLB.c[P.cid]&&(was||x))clbClub(P)}}finally{P.vf=false}}
const clbShown=o=>o.d.live.filter(l=>{const s=CLB.seen[clbLk(l)];return l.mid!==o.d.mid&&+l.until>Date.now()&&!!(s&&s.x)&&o.d.members.some(m=>m.mid===l.mid&&!m.blocked)});
/* 薦譜：CLB.item[書/局]＝本機棋譜庫的那一筆；null＝找不到（不畫）；big＝大師對局庫太大，先只寫書名，按「看棋」才去找 */
const clbItem=p=>CLB.item[p.book+"/"+p.game];
async function clbTitles(P){const o=CLB.c[P.cid];if(!o)return;let ch=false;for(const b of new Set(o.d.posts.filter(p=>clbItem(p)===undefined).map(p=>p.book))){let L=null;
    if(b!=="gmgames")try{L=(await api("/db/items?c="+b)).items}catch(e){}
    for(const p of o.d.posts)if(p.book===b){CLB.item[b+"/"+p.game]=b==="gmgames"?"big":L&&L.find(x=>x.id===p.game)||null;ch=true}}
  if(ch&&P.alive&&CLB.c[P.cid]===o)clbClub(P)}
/* 停權：後端不給名單、薦譜、掛盤，說明清楚，不要看起來像空的棋社 */
function clbFrozen(P){const o=CLB.c[P.cid];clbSet(P,clbPlaque(o.d.club)+clbCard("🔒",clbT("這間棋社已停權","This club is suspended"),clbT("我們正在處理這間棋社的問題。停權期間看不到名單、推薦和掛盤。有疑問，請到設定用意見回饋告訴我們。","We're looking into a problem with this club. Members, picks and live games are hidden for now. Questions? Send us feedback from Settings."),
  `<div class="clb-bs">${clbBtn("go:#/club","回我的棋社","My clubs","m")}${clbBtn("go:#/settings","到設定","Settings")}${o.d.role==="owner"?"":clbBtn("leave","離開棋社","Leave")}</div>`))}
function clbClub(P){const o=CLB.c[P.cid];if(!o)return;if(o.d.club.state==="frozen")return clbFrozen(P);const d=o.d,c=d.club,own=d.role==="owner",M=d.members,me=M.find(m=>m.mid===d.mid),by=id=>M.find(m=>m.mid===id),off=c.kind==="official",ok=c.state==="ok";
  const live=clbShown(o),my=clbMine(P.cid),posts=d.posts.filter(p=>clbItem(p)&&!(by(p.mid)||{}).blocked),find=d.posts.some(p=>clbItem(p)===undefined);
  const lv=(my?`<div class="clb-row"><span class="g"><b>${esc(clbT("你的這盤","Your game"))}</b><span>${esc(clbT("社員看得到，下完自動收起","Members can watch. It's removed when the game ends"))}</span></span>${clbBtn("unlive","不給看了","Stop sharing")}</div>`:"")+
    live.map(l=>{const x=CLB.seen[clbLk(l)].x;return`<div class="clb-row"><span class="g"><b>${esc(clbT(`${clbWho(by(l.mid))} 在下`,`${clbWho(by(l.mid))} is playing`))}</b><span>${esc(clbT(`執${l.seat==="r"?"紅":"黑"}・第 ${x.n|0} 步`,`${l.seat==="r"?"Red":"Black"} · move ${x.n|0}`))}</span></span><span class="clb-rb">${clbBtn("watch:"+l.mid,"觀戰","Watch","m")}${clbBtn("rep:live/"+l.mid,"檢舉","Report")}</span></div>`}).join("");
  clbSet(P,`${clbPlaque(c)}<div class="clb-sub" data-bot-avoid><span>${esc(clbT(`${M.length}／30 人`,`${M.length} of 30 members`))}</span>${me?`<span>${esc(clbT("我的稱號：","You: ")+clbWho(me))}</span>`:""}</div>
    ${o.note?`<div class="clb-w" role="status" data-bot-avoid>${esc(o.note)} ${esc(clbT("下面是上次讀到的。","Showing what was loaded last time."))}<div class="clb-bs">${clbBtn("again","再讀一次","Try again")}</div></div>`:""}
    ${c.state==="orphan"?`<div class="clb-w">${esc(clbT(`社長離開了。${c.orphanUntil?clbDate(c.orphanUntil)+" 前":"30 天內"}沒有人接任，棋社就會解散。`,`The owner left. The club closes ${c.orphanUntil?"on "+clbDate(c.orphanUntil):"in 30 days"} unless someone takes over.`))}<div class="clb-bs">${clbBtn("claim","我來當社長","I'll be the owner","m")}</div></div>`:""}
    ${ok&&d.offer&&d.offer.mid===d.mid?`<div class="clb-w">${esc(clbT(`社長想把棋社交給你（${clbDate(d.offer.exp)} 前）。`,`The owner wants to hand the club to you (until ${clbDate(d.offer.exp)}).`))}<div class="clb-bs">${clbBtn("accept","接任社長","Accept","m")}</div></div>`:""}
    ${ok&&d.offer&&own?`<div class="clb-w">${esc(clbT(`等 ${clbWho(by(d.offer.mid))} 接任社長（${clbDate(d.offer.exp)} 前）。`,`Waiting for ${clbWho(by(d.offer.mid))} to accept (until ${clbDate(d.offer.exp)}).`))}<div class="clb-bs">${clbBtn("unoffer","收回","Withdraw")}</div></div>`:""}
    <div class="clb-2"><div>
    ${lv?clbHead("壁上掛盤","On the wall","社員正在下的棋","Members playing now")+`<div class="card">${lv}</div>`:`${clbHead("今日雅集","Today's gathering")}<div class="card"><p>${esc(clbT("棋友們還沒入座，先來看一盤好棋。","The seats are still empty, so enjoy a good game first."))}</p><p class="muted">${esc(clbT("想讓社員看你下棋：線上對局時，按右上角的 🏮「給社員看」（手機在 ⋯ 裡）。","To let members watch you: in an online game, tap 🏮 Show my club at the top right (on phones, inside ⋯)."))}</p></div>`}
    ${clbDaily(P)}</div><div>
    ${clbHead("書架","Bookshelf","社員推薦的棋譜","Games members recommend")}<div class="card">${posts.length?posts.map(p=>{const w=by(p.mid),it=clbItem(p);return`<div class="clb-row"><span class="g"><b>${esc(clbBook(p.book)+(it==="big"?"":clbT("・"," · ")+clbGameT(it)))}</b><span>${esc(clbWho(w)+clbT("：",": ")+(clbWord("notes",p.note)||clbWord("notes","none")))}</span></span><span class="clb-rb">${clbBtn("post:"+p.pid,"看棋","View","m")}${p.mid===d.mid||own?clbBtn("unpost:"+p.pid,"收下來","Remove"):""}${p.mid===d.mid?"":clbBtn("rep:post/"+p.pid,"檢舉","Report")}</span></div>`}).join(""):`<p>${esc(find?clbT("正在翻書架…","Looking through the shelf…"):clbT("書架還空著。推薦第一盤好棋吧。","The shelf is empty. Recommend the first game."))}</p>`}
      <div class="clb-bs">${clbBtn("howpost","推薦一盤棋","Recommend a game")}</div></div></div></div>
    ${clbHead("客簿","Guest book","點名字可以檢舉或封鎖","Tap a name to report or block")}<div class="clb-mem">${M.map(m=>`<button type="button" class="clb-mb" data-cl="mem:${esc(m.mid)}"><b>${esc(clbWho(m))}</b><span>${esc(m.owner?clbT("社長","Owner"):m.blocked?clbT("已封鎖","Blocked"):m.mid===d.mid?clbT("我","You"):clbT(clbDate(m.at)+" 入社","Joined "+clbDate(m.at)))}</span></button>`).join("")}</div>
    ${own?`${clbHead("朱印","Owner's seal","只有社長看得到","Only you can see this")}<div class="card"><div class="clb-bs">${ok?clbBtn("invite","拜帖匣・邀請碼","Invite code","m"):""}${M.length>1?clbBtn("howkick","請人離開、交棒","Remove or hand over"):""}${clbBtn("dissolve","解散棋社","Close the club","d")}</div></div>`:""}
    <div class="clb-bs">${clbBtn("go:#/club/rules","棋社規範","Club rules")}${own?"":clbBtn("rep:club/","檢舉這間棋社","Report this club")}${own?"":clbBtn("leave",off?"離開雅集":"離開棋社","Leave")}</div>`);
  if(find)clbTitles(P)}

/* ---------- 按鈕 ---------- */
async function clbDo(b,fn){if(CLB.busy)return;CLB.busy=true;if(b)b.disabled=true;try{return await fn()}finally{CLB.busy=false;if(b&&b.isConnected)b.disabled=false}}
function clbSay(P,r){toast(clbErr(r));const e=r.j&&r.j.error;if(!P||!P.alive)return;if(clbHeld())clbHold(P);else if(e==="club_frozen"&&P.cid)clbPull(P,true);else if(r.st===404&&!CLB.meta)clbShut(P);else if(r.st===401)clbIntro(P);else if(e==="kid_mode")clbKidLock(P);else if(P.cid&&CLB.gone[P.cid])clbGone(P);else if(e==="rules_required"){CLB.me=null;P.kind="rules";P.next=location.hash;clbPaint(P)}}
const clbRe=P=>{if(!P.alive)return;const o=CLB.c[P.cid];if(o){o.v="";o.same=0}CLB.c[P.cid]?clbClub(P):clbPull(P,true)};
const clbC=(P,m,path,body)=>clbApi(m,"c/"+P.cid+(path?"/"+path:""),body);
const clbPost=(P,pid)=>{const o=CLB.c[P.cid];return o&&o.d.posts.find(p=>p.pid===pid)};
const CLB_ACT={
  go:x=>{location.hash=x},day:()=>{if(CLB_DAY)clbSee(CLB_DAY.c,CLB_DAY.id)},retry:(x,P)=>{P.root.innerHTML=clbWait();clbLoad(P,true)},
  post:(x,P,b)=>clbDo(b,async()=>{const p=clbPost(P,x);if(!p)return;let it=null;try{it=await api(`/db/item?c=${encodeURIComponent(p.book)}&id=${encodeURIComponent(p.game)}`)}catch(e){}if(!P.alive)return;
    if(!it||!it.lines){CLB.item[p.book+"/"+p.game]=null;toast(clbT("找不到這份棋譜，看看別的","That game record isn't available. Try another one"));return clbRe(P)}clbSee(p.book,p.game)}),
  agree:(x,P,b)=>clbDo(b,async()=>{const r=await clbApi("PUT","me",{kid:false,rules:CLB.meta.rules});if(r.st!==200)return clbSay(P,r);CLB.me=null;const n=P.next&&P.next!=="#/club/rules"?P.next:"#/club";if(location.hash===n)route();else location.hash=n}),
  unkid:(x,P,b)=>clbDo(b,async()=>{const r=await clbApi("PUT","me",{kid:false});if(r.st!==200)return clbSay(Object.assign({},P,{alive:false}),r);CLB.me=null;clbLoad(P)}),
  nm:(x,P)=>{P.pick.name=x;clbSet(P,clbNew(P))},sl:(x,P)=>{P.pick.seal=x;clbSet(P,clbNew(P))},
  create:(x,P,b)=>clbDo(b,async()=>{const r=await clbApi("POST","create",{name:P.pick.name,seal:P.pick.seal});if(r.st!==200)return clbSay(P,r);CLB.me=null;toast(clbT("匾額掛好了，棋社開張","Your club is open"));location.hash="#/club/"+r.j.cid}),
  official:(x,P,b)=>clbDo(b,async()=>{const r=await clbApi("POST","official",{});if(r.st!==200)return clbSay(P,r);CLB.me=null;delete CLB.gone[r.j.cid];location.hash="#/club/"+r.j.cid}),
  peek:(x,P,b)=>clbDo(b,async()=>{const q=clbCode(P.code),c=q.code;if(q.err){P.codeErr=q.err;return clbPaint(P)}const r=await clbApi("POST","peek",{code:c});if(r.st!==200){if(r.st===404&&r.j.error==="bad_code"||r.st===410){P.codeErr=clbErr(r);return clbPaint(P)}return clbSay(P,r)}P.peek=r.j;P.ok=c;clbPaint(P)}),
  again:(x,P,b)=>clbDo(b,()=>{const o=CLB.c[P.cid];if(o)o.due=0;return clbPull(P)}),
  unpeek:(x,P)=>{P.peek=null;P.code="";P.codeErr="";clbPaint(P)},
  join:(x,P,b)=>clbDo(b,async()=>{const r=await clbApi("POST","join",{code:P.ok});if(r.j.error==="club_full"&&P.peek){P.peek=Object.assign({},P.peek,{full:true,count:30});clbPaint(P)}if(r.st!==200)return clbSay(P,r);CLB.me=null;delete CLB.gone[r.j.cid];toast(r.j.already?clbT("你本來就是社員","You're already a member"):clbT("歡迎入社","Welcome to the club"));location.hash="#/club/"+r.j.cid}),
  repcode:(x,P)=>clbReport(P,{kind:"club",code:P.ok}),
  unblock:(x,P,b)=>clbDo(b,async()=>{const r=await clbApi("POST","unblock",{bid:x});if(r.st!==200)return clbSay(P,r);CLB.c={};toast(clbT("解除了","Unblocked"));clbBlocks(P)}),
  watch:(x,P,b)=>clbDo(b,async()=>{const o=CLB.c[P.cid],l=o&&clbShown(o).find(q=>q.mid===x);if(!l)return;const s=await XQNet.clubSeen(l,6000);if(!P.alive)return;CLB.seen[clbLk(l)]={at:Date.now(),x:s};
    if(!s){toast(clbT("這盤已經收起來了，看看別的","That game is over. Try another one"));return clbRe(P)}
    if(netMyGame(l.gid)){location.hash="#/pvp";return}   /* 就是自己正在下的那盤（對手給的）：回去下，不問離開 */
    const go=()=>{CLB.watch={gid:l.gid,to:"#/club/"+P.cid};XQNet.watch(l.gid);location.hash="#/pvp"};netLeaveAsk("watch",go)}   /* 有一盤沒下完：照大廳的寫法，先說會判離開、算輸（02-shell.js） */),
  unlive:(x,P,b)=>clbDo(b,async()=>{await clbLiveOff();toast(clbT("收起來了，社員看不到這盤","Members can no longer watch"));clbRe(P)}),
  howpost:()=>{toast(clbT("打開喜歡的一盤，按右上角 ℹ，再按「推薦給棋社」","Open a game, tap ℹ at the top, then Recommend to my club"));location.hash="#/db"},
  howkick:()=>toast(clbT("在客簿點社員的名字，就能請他離開或把棋社交給他","Tap a member in the guest book to remove them or hand over the club")),
  unpost:(x,P,b)=>clbDo(b,async()=>{const r=await clbC(P,"POST","unpost",{pid:x});if(r.st!==200&&r.j.error!=="no_such_post")return clbSay(P,r);const o=CLB.c[P.cid];if(o)o.d.posts=o.d.posts.filter(p=>p.pid!==x);clbRe(P)}),
  rep:(x,P)=>{const i=x.indexOf("/"),k=x.slice(0,i),ref=x.slice(i+1);clbReport(P,Object.assign({kind:k,cid:P.cid},ref?{ref}:{}))},
  mem:(x,P)=>clbMember(P,x),invite:(x,P)=>clbInvite(P),
  claim:(x,P)=>clbOwnAsk(P,"claim"),accept:(x,P)=>clbOwnAsk(P,"accept"),
  unoffer:(x,P,b)=>clbDo(b,async()=>{const r=await clbC(P,"POST","transfer",{mid:null});if(r.st!==200)return clbSay(P,r);const o=CLB.c[P.cid];if(o)delete o.d.offer;clbRe(P)}),
  leave:(x,P)=>clbAsk(clbT("離開這間棋社？","Leave this club?"),clbT("你的推薦和掛盤會一起拿掉。","Your picks and shared games will be removed.")+(((CLB.c[P.cid]||{d:{club:{}}}).d.club.kind==="official"&&CLB.c[P.cid].d.club.state!=="frozen")?clbT("離開後要等 1 天才能再進千秋雅集。"," You'll need to wait 1 day to return to the Gathering."):""),()=>clbBye(P,"leave","left"),clbT("離開","Leave")),
  dissolve:(x,P)=>clbAsk(clbT("解散棋社？","Close the club?"),clbT("名單和推薦都會刪掉。社員還在的話，可以先把棋社交給別人。","Its member list and picks will be deleted. You could hand it to another member instead."),()=>setTimeout(()=>clbAsk(clbT("真的要解散？","Are you sure?"),clbT("解散後不能復原。","This can't be undone."),()=>clbBye(P,"dissolve","dissolved"),clbT("解散","Close it")),60),clbT("繼續","Continue"))};
const clbOwnAsk=(P,k)=>clbAsk(clbT("接任社長？","Become the owner?"),clbT("你要負責邀請碼和社員。每個人只能當一間棋社的社長。","You'll manage invites and members. You can own only one club."),()=>clbOwn(P,k),clbT("接任","Accept"));
async function clbOwn(P,k){const r=await clbC(P,"POST",k);if(r.j.error==="no_offer"){   /* 有人先接了、邀請收回了：重讀一次，按鈕跟著消失 */
    toast(k==="claim"?clbT("已經有人先接任社長了","Someone else has already become the owner"):clbErr(r));CLB.me=null;delete CLB.c[P.cid];if(P.alive)clbPull(P,true);return}
  if(r.st!==200)return clbSay(P,r);CLB.me=null;delete CLB.c[P.cid];toast(clbT("你是社長了","You're the owner now"));if(P.alive)clbPull(P,true)}
async function clbBye(P,k,w){const r=await clbC(P,"POST",k);if(r.st!==200)return clbSay(P,r);clbDrop(P.cid,r.j.dissolved?"dissolved":w);if(P.alive)clbGone(P)}

/* ---------- 卡片：社員、檢舉、邀請碼 ---------- */
/* 確認框：標題一行、說明另外一段（00-util confirmBox 整句都是標題，手機上會折成三四行） */
const clbAsk=(h,p,yes,label)=>modal(`<h2>${esc(h)}</h2><p>${esc(p)}</p>`,[[label,yes],[clbT("取消","Cancel"),null,true]]);
const clbSheet=(t,h,on)=>sheet(t,b=>{b.classList.add("clb-sh");b.innerHTML=h;b.querySelectorAll("[data-sh]").forEach(x=>x.onclick=()=>{vibrate(5);on(x.dataset.sh,x,b)})});
const clbSb=(k,zh,en,cls)=>`<button type="button" class="clb-b${cls?" "+cls:""}" data-sh="${esc(k)}">${esc(clbT(zh,en))}</button>`;
function clbMember(P,mid){const o=CLB.c[P.cid],m=o&&o.d.members.find(x=>x.mid===mid);if(!m)return;const me=mid===o.d.mid,own=o.d.role==="owner";clbCss();
  if(me)return clbSheet(clbWho(m),`<p>${esc(clbT("這是你在這間棋社的稱號，每間棋社各給一個。你按「給社員看」時，社員會看到你在大廳的名字，可能因此認出你。","This is your title in this club. Each club gives you its own. If you tap Show my club, members will see your lobby name and may recognize you."))}</p>`,()=>{});
  clbSheet(clbWho(m),`${m.owner?`<p>${esc(clbT("這間棋社的社長","Owner of this club"))}</p>`:""}${own?clbSb("hand","把棋社交給他","Hand the club to them")+clbSb("kick","請他離開","Remove from the club","d"):""}${clbSb("rep","檢舉","Report")}${m.blocked?`<p class="muted">${esc(clbT("已封鎖，到「封鎖名單」可以解除","Blocked. You can unblock from Blocked members"))}</p>`:clbSb("block","封鎖","Block")}`,k=>{closeSheet();setTimeout(()=>{
    if(k==="rep")return clbReport(P,{kind:"member",cid:P.cid,ref:mid});
    if(k==="block")return clbAsk(clbT("封鎖這位社員？","Block this member?"),clbT("你們會互相看不到推薦和掛盤，他不會知道。","You won't see each other's picks or live games. They won't be told."),async()=>{const r=await clbApi("POST","block",{cid:P.cid,mid});if(r.st!==200)return clbSay(P,r);const q=CLB.c[P.cid];if(q){const w=q.d.members.find(z=>z.mid===mid);if(w)w.blocked=true;q.d.posts=q.d.posts.filter(z=>z.mid!==mid);q.d.live=q.d.live.filter(z=>z.mid!==mid)}toast(clbT("封鎖了","Blocked"));clbRe(P)},clbT("封鎖","Block"));
    if(k==="kick")return clbAsk(clbT("請他離開棋社？","Remove this member?"),clbT(`${clbWho(m)}，30 天內不能再加入。`,`${clbWho(m)} can't rejoin for 30 days.`),async()=>{const r=await clbC(P,"POST","kick",{mid});if(r.st!==200&&r.j.error!=="no_such_member")return clbSay(P,r);const q=CLB.c[P.cid];if(q){for(const f of["members","posts","live"])q.d[f]=q.d[f].filter(z=>z.mid!==mid);if(q.d.offer&&q.d.offer.mid===mid)delete q.d.offer}toast(clbT("他已經離開棋社","They've been removed"));clbRe(P)},clbT("請他離開","Remove"));
    if(k==="hand")return clbAsk(clbT("把棋社交給他？","Hand over the club?"),clbT(`${clbWho(m)} 同意後就是社長，你變成一般社員。`,`Once ${clbWho(m)} accepts, you become a regular member.`),async()=>{const r=await clbC(P,"POST","transfer",{mid});if(r.st!==200)return clbSay(P,r);const q=CLB.c[P.cid],f=r.j.offer;if(q)q.d.offer={mid,exp:f&&+f.exp||Date.now()+7*864e5};clbRe(P)},clbT("交棒","Hand over"))},260)})}
const CLB_RS=[["name","名稱不當","Inappropriate name"],["harass","騷擾","Harassment"],["impersonate","冒充別人","Impersonation"],["cheat","作弊","Cheating"],["scam","詐騙、廣告","Scam or ads"],["other","其他","Something else"]];
function clbReport(P,body){clbCss();clbSheet(clbT("檢舉","Report"),`<p>${esc(clbT("是哪一種問題？對方不會知道是誰檢舉的。","What's the problem? They won't know who reported it."))}</p>${CLB_RS.map(x=>clbSb(x[0],x[1],x[2])).join("")}`,async(k,b)=>{if(CLB.busy)return;await clbDo(b,async()=>{const r=await clbApi("POST","report",Object.assign({},body,{reason:k}));closeSheet();if(r.st!==200)return clbSay(P,r);
  setTimeout(()=>modal(`<div class="em">🚩</div><h2>${esc(r.j.already?clbT("這件檢舉過了","Already reported"):clbT("收到檢舉了","Report received"))}</h2><p>${esc(body.kind==="club"?clbT("我們會處理。","We'll look into it."):clbT("我們會處理。不想再看到對方，可以在客簿封鎖他。","We'll look into it. To stop seeing someone, block them in the guest book."))}</p>`,[[clbT("好","OK"),null]]),260)})})}
async function clbInvite(P){const r=await clbC(P,"GET","invite");if(r.st!==200)return clbSay(P,r);clbCss();const fmt=c=>c?String(c).slice(0,4)+"-"+String(c).slice(4):"";
  const draw=(b,j)=>{b.innerHTML=j.code?`<p>${esc(clbT("把這組碼給你認識的朋友：","Give this code to friends you know:"))}</p><span class="clb-code" data-noi18n>${esc(fmt(j.code))}</span><p class="muted" style="text-align:center">${esc(clbT(clbTime(j.exp)+" 前有效","Valid until "+clbTime(j.exp)))}</p>${clbSb("copy","複製邀請碼","Copy the code","m")}${clbSb("new","換一組","New code")}${clbSb("off","作廢這組","Revoke this code","d")}`
      :`<p>${esc(clbT("還沒有邀請碼。產生一組，7 天內有效。","No invite code yet. A new one is valid for 7 days."))}</p>${clbSb("new","產生邀請碼","Create a code","m")}`;
    b.querySelectorAll("[data-sh]").forEach(x=>x.onclick=async()=>{vibrate(5);const k=x.dataset.sh;
      if(k==="copy"){try{await navigator.clipboard.writeText(fmt(j.code));toast(clbT("複製好了","Copied"))}catch(e){toast(clbT("複製不了，請直接抄下來","Couldn't copy. Please write it down"))}return}
      x.disabled=true;const q=await clbC(P,k==="new"?"POST":"DELETE","invite");if(q.st!==200){closeSheet();return clbSay(P,q)}draw(b,k==="new"?q.j:{})})};
  sheet(clbT("拜帖匣","Invitations"),b=>{b.classList.add("clb-sh");draw(b,r.j)})}

/* ---------- 給社員看我這盤（掛盤）：只有玩家自己按才開始；下完、再來一局、離開就撤 ---------- */
const clbMine=cid=>{const L=store.get("clbLive",null);return L&&L.cid===cid&&clbMineOk(L)?L:null};
function clbMineOk(L){try{const g=XQNet.game();return!!(L&&XQNet.gid()===L.gid&&(!g||(g.gid===L.gid&&g.id===L.rid&&!g.result&&XQNet.side())))}catch(e){return false}}
async function clbLivePut(cid,mid){const x=window.XQNet&&XQNet.clubLive?await XQNet.clubLive(cid,mid):null;
  if(!x)return{st:0,j:{error:"no_sign"}};const r=await clbApi("PUT","c/"+cid+"/live",x);if(r.st===200)store.set("clbLive",{cid,mid,gid:x.gid,rid:x.rid,at:Date.now()});return r}
async function clbLiveOff(){const L=store.get("clbLive",null);if(!L)return;store.set("clbLive",null);await clbApi("DELETE","c/"+L.cid+"/live")}
let CLB_TK=false;
async function clbLiveTick(){const L=store.get("clbLive",null);if(!L||CLB_TK)return;if(clbOff()){store.set("clbLive",null);return}CLB_TK=true;
  try{if(!clbMineOk(L)){await clbLiveOff();return}
    if(!document.hidden&&XQNet.game()&&Date.now()-L.at>CLB_LIVE_RE){const r=await clbLivePut(L.cid,L.mid);if(r.st>=400&&r.st<500)store.set("clbLive",null);else if(r.st!==200){const q=store.get("clbLive",null);if(q)store.set("clbLive",Object.assign({},q,{at:Date.now()-CLB_LIVE_RE+60000}))}}}finally{CLB_TK=false}}
/* 對局頁頂欄的「🏮 給社員看」（09b-preload setTitle 叫；手機上收在 ⋯ 裡）：沒登入、功能沒開、沒有棋社、觀戰都不出現。社籍還不知道時問一次，問到了 again() 重畫頂欄 */
const clbCan=()=>!clbOff()&&!clbBan()&&!!clbSync()&&!!CLB.meta&&!!CLB.me&&(CLB.me.clubs||[]).some(c=>c.state!=="frozen"&&c.me);
function clbTopBtn(seat,again){try{if((seat!=="r"&&seat!=="b")||clbOff()||clbBan()||!clbSync())return[];
    if(clbCan())return[["🏮",()=>{const g=XQNet.game();if(!g||g.result)return toast(clbErr({st:0,j:{error:"no_sign"}}));if(clbHeld())return toast(clbErr({st:403,j:{error:"club_banned",until:CLB.me.banned.until}}));clbCss();sheet(clbT("給社員看","Show my club"),b=>{clbGameBtn(b,seat)})},clbT("給社員看","Show my club")]];
    const k=CLB.ses+(clbHeld()?"|"+CLB.me.banned.until:"");if((!CLB.me||clbHeld()&&!clbHeldNow())&&CLB.askMe!==k){CLB.askMe=k;clbMeta().then(m=>m&&clbMe(false,true)).then(()=>{if(clbCan())again()}).catch(()=>{})}}catch(e){}return[]}
async function clbGameBtn(b,seat){try{if((seat!=="r"&&seat!=="b")||clbOff()||clbBan()||!clbSync())return;const g=XQNet.game();if(!g||g.result||!await clbMeta())return;await clbMe(false,true);const L=(CLB.me&&CLB.me.clubs||[]).filter(c=>c.state!=="frozen"&&c.me);if(!L.length||!b.isConnected)return;clbCss();
    const w=document.createElement("div");w.className="clb-sh";b.append(w);const draw=()=>{const my=store.get("clbLive",null),on=my&&clbMineOk(my)?L.find(c=>c.cid===my.cid):null;
      w.innerHTML=on?`<p class="muted" style="margin-top:10px">🏮 ${esc(clbT(`${clbName(on)} 的社員看得到這盤，下完自動收起。`,`Members of ${clbName(on)} can watch. It's removed when the game ends.`))}</p>${clbSb("off","不給社員看了","Stop showing my club")}`
        :`<p class="muted" style="margin-top:10px">${esc(clbT("社員會看到這盤雙方的名字，也能觀戰。下完自動收起。要給哪一間棋社看？","Members will see both players' names in this game and can watch until it ends. Which club?"))}</p>${L.map(c=>`<button type="button" class="clb-b" data-sh="on:${esc(c.cid)}">${esc(clbName(c))}</button>`).join("")}`;
      w.querySelectorAll("[data-sh]").forEach(x=>x.onclick=async()=>{vibrate(5);x.disabled=true;const k=x.dataset.sh;if(k==="off"){await clbLiveOff();toast(clbT("收起來了","Stopped"));return draw()}
        const c=L.find(q=>q.cid===k.slice(3)),r=await clbLivePut(c.cid,c.me.mid);toast(r.st===200?clbT("社員看得到這盤了","Your club can watch now"):clbErr(r));if(clbHeld())closeSheet();else if(w.isConnected)draw()})};draw()}catch(e){}}
/* 從棋社去觀戰的，返回棋社（09b-preload setTitle、netSheet 叫） */
function clbWatchTo(){try{const w=CLB.watch;return w&&window.XQNet&&XQNet.gid()===w.gid&&!clbOff()?w.to:""}catch(e){return""}}

/* ---------- 棋譜頁「推薦給棋社」（10-db info() 叫）：只有官方棋譜庫的譜 ---------- */
async function clbRecBtn(b,c,id){try{if(!clbHas(CLB_BK,c)||!/^[A-Za-z0-9_-]{1,40}$/.test(String(id))||clbOff()||clbBan()||!clbSync())return;const m=await clbMeta();if(!m||!(m.books||[]).includes(c))return;await clbMe(false,true);const L=(CLB.me&&CLB.me.clubs||[]).filter(x=>x.state!=="frozen");if(!L.length||!b.isConnected)return;clbCss();
    const w=document.createElement("div");w.className="clb-sh";w.innerHTML=clbSb("open","🏮 推薦給棋社","🏮 Recommend to my club");b.prepend(w);
    w.querySelector("button").onclick=()=>{vibrate(5);let cl=L[0].cid,nt="none";const draw=()=>{w.innerHTML=`${L.length>1?`<p><b>${esc(clbT("推薦給哪一間？","Which club?"))}</b></p><div class="clb-gd n">${L.map(x=>`<button type="button" class="clb-pk${x.cid===cl?" on":""}" data-c="${esc(x.cid)}">${esc(clbName(x))}</button>`).join("")}</div>`:""}
        <p><b>${esc(clbT("說一句推薦的話","Say why"))}</b></p><div class="clb-gd n">${m.notes.map(x=>`<button type="button" class="clb-pk${x.code===nt?" on":""}" data-n="${esc(x.code)}">${esc(clbT(x.zh,x.en))}</button>`).join("")}</div>${clbSb("send","推薦","Recommend","m")}`;
        w.querySelectorAll("[data-c]").forEach(x=>x.onclick=()=>{cl=x.dataset.c;draw()});w.querySelectorAll("[data-n]").forEach(x=>x.onclick=()=>{nt=x.dataset.n;draw()});
        w.querySelector("[data-sh=send]").onclick=async e=>{const t=e.currentTarget;t.disabled=true;const r=await clbApi("POST","c/"+cl+"/post",{book:c,game:String(id),note:nt});if(r.st===200){delete CLB.c[cl];closeSheet();toast(clbT("放上棋社的書架了","It's on your club's shelf"))}else{t.disabled=false;toast(clbErr(r));if(clbHeld())closeSheet()}}};draw()}}catch(e){}}

const clbDoorOff=()=>document.querySelectorAll("#clbDoor,#clbSpot").forEach(x=>x.remove());
/* ---------- 大廳入口：大廳先畫好，meta 說功能開著才加上 ---------- */
function clbDoor(v){if(clbOff()||clbBan())return;const lb=v.querySelector("#lb");if(!lb)return;
  const put=()=>{if(!lb.isConnected||!CLB.meta||clbOff()||v.querySelector("#clbDoor"))return;clbCss();const go=()=>{vibrate(5);location.hash="#/club"};
    const b=document.createElement("button");b.type="button";b.id="clbDoor";b.className="card clb-door";b.innerHTML=`<span style="font-size:26px" aria-hidden="true">🏮</span><span style="flex:1;min-width:0"><b>${esc(clbT("棋社","Chess Clubs"))}</b><small>${esc(clbT("固定的棋友、每天一盤好棋","Familiar faces and a good game every day"))}</small></span><span aria-hidden="true">›</span>`;b.onclick=go;
    const w=document.createElement("div");w.style.cssText="padding:0 12px";w.append(b);lb.before(w);
    const P=v.querySelector(".lobby-page");if(P){const s=document.createElement("button");s.type="button";s.id="clbSpot";s.className="shp-spot";   /* 二樓戲臺欄杆：六種寬度量過，不壓到燈籠、桌子、其他牌子 */s.innerHTML=`<b>${esc(clbT("🏮 棋社","🏮 Clubs"))}</b>`;s.onclick=go;P.append(s)}};
  if(CLB.meta)put();else clbMeta().then(put).catch(()=>{})}
if(typeof Lobby==="function"){const f0=Lobby;Lobby=function(v){const r=f0.apply(this,arguments);try{clbDoor(v)}catch(e){}return r}}

/* ---------- 兒童模式、登出、換帳號 ---------- */
/* 家長按「儲存」打開兒童模式（07m5 fmKidEdit，過了家長那一關才按得到）：模式生效前替這個帳號上鎖一次；沒登入、功能沒開、還不知道有沒有開（這支手機從來沒問過 meta）就不送；沒開過棋社的帳號也鎖得住 */
function clbKidLockSend(){const a=acctLive();if(!a||clbOff()||!(CLB.meta||(store.get("clbOn",null)||{}).on))return;
  try{fetch(XQ_ACCT_URL.replace(/\/+$/,"")+"/v1/club/me",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+a.session},body:'{"kid":true}',keepalive:true}).catch(()=>{})}catch(e){}}
function clbKidOn(){clbClear();if(store.get("clbLive",null))store.set("clbLive",null);CLB.watch=null;clbDoorOff();if(CLB.page){clbStop(CLB.page);if(clbHere())setTimeout(()=>{try{route()}catch(e){}},0)}}
if(typeof fmKidPurge==="function"){const f0=fmKidPurge;fmKidPurge=function(){const r=f0.apply(this,arguments);try{if(fmKid())clbKidOn()}catch(e){}return r}}
if(typeof acctLogout==="function"){const f0=acctLogout;acctLogout=function(){try{clbLiveOff()}catch(e){}return f0.apply(this,arguments)}}   /* 先撤掛盤（請求送出時還帶著工作階段），再登出 */
if(typeof acctRepaint==="function"){const f0=acctRepaint;acctRepaint=function(){const r=f0.apply(this,arguments);try{const was=CLB.ses,s=clbSync();if(s!==was&&CLB.page&&clbHere())clbLoad(CLB.page)}catch(e){}return r}}
if(typeof window!=="undefined"&&window.addEventListener){setInterval(clbLiveTick,20000);setTimeout(()=>{try{if(window.XQNet&&XQNet.on)XQNet.on("game",clbLiveTick)}catch(e){}},0)}
