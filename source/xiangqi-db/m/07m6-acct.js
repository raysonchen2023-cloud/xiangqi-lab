/* W261（12/04）帳號登入・網頁前端：Apple／Google 登入、雲端存檔、訪客照舊（規格 #310，API 格式 v1 由 iMac Claude 1 貼在 #310）。
   ・XQ_ACCT_URL 空字串＝整個功能不出現（Worker xq-account 還沒部署前，合進 main 也不影響玩家）。網頁的 Apple／Google 登入另外要用戶端 ID（ACCT_APPLE_SID／ACCT_GOOGLE_CID），
     空的就不顯示網頁那兩顆；原生 App 靠 Capacitor 外掛 XQAuth（iOS 由 iMac Claude 1 做，Android 由 Windows Claude 1 做），沒有外掛也不顯示。
   ・本機只記 store("acct")＝{provider, uid, session, expiresAt, lastSync, version, hash}，不放進 JOURNEY_KEYS；也加進 XF_DROP，換手機轉移碼、雲端存檔都不帶 session。
   ・雲端存檔的 data 跟換手機轉移碼同一份內容（XQSave.dump＋存檔格＋棋譜），"z1:"＝gzip 後 base64、"j1:"＝原文 JSON（瀏覽器沒有 CompressionStream 時）。
   ・nonce：每次登入產生 16 bytes 亂數（hex）；交給 Apple／Google 的是 SHA-256(nonce) 的 hex，交給 Worker 的是原文（Worker 自己算雜湊再比）。
   ・兒童模式：不顯示登入卡片、不呼叫任何 /v1/*（帳號保留、暫停同步；關掉兒童模式後照常同步）。
   ・同步時機（規格 2.4）：下完一盤（xq-result）、App 進背景、每 10 分鐘；上傳前比對內容雜湊，沒變不傳。開 App 讀一次雲端，雲端版本比較新就照 2.3 出比較卡。
   ・409／登入時雲端已有存檔：比較卡「用雲端的」「用這支手機的」「先不要」；被取代的本機那份先備份到 IndexedDB「xqacct」（保留 7 天），設定裡可以「還原上一份」。
   ・401（session 過期或被撤銷）：安靜變回沒登入，不跳錯誤視窗。 */
const XQ_ACCT_URL="https://xq-account.preview-w36.workers.dev";
const ACCT_APPLE_SID="com.raysonchen.xiangqiqianqiu.signin",ACCT_GOOGLE_CID="179279074727-3ibkc07ivphim819oo1gsji4i848duta.apps.googleusercontent.com";
const ACCT_SYNC_MS=10*60000,ACCT_BAK_MS=7*864e5,ACCT_MAX=2e6;
try{XF_DROP.push("m_acct")}catch(e){}
let ACCT_BUSY=false,ACCT_ASKED=false;
const acctOn=()=>!!XQ_ACCT_URL;
function acctKid(){try{return(store.get("fmCfg",null)||{}).kid===true}catch(e){return false}}
function acctGet(){const a=store.get("acct",null);return a&&typeof a==="object"&&a.session?a:null}
function acctLive(){const a=acctGet();if(a&&!(+a.expiresAt>Date.now())){store.set("acct",null);return null}return a}
function acctSet(x){const a=acctGet();if(a)store.set("acct",Object.assign({},a,x))}
function acctPlat(){try{const C=window.Capacitor,p=C&&C.getPlatform&&C.getPlatform();if(p==="ios"||p==="android")return p}catch(e){}return"web"}
function acctNative(){try{let P=null;const N=window.XQNative;try{P=N&&typeof N.plug==="function"?N.plug("XQAuth"):null}catch(e){}if(!P){const C=window.Capacitor;P=C&&C.Plugins&&C.Plugins.XQAuth}return P&&(typeof P.signInApple==="function"||typeof P.signInGoogle==="function")?P:null}catch(e){return null}}
const ACCT_FN={apple:"signInApple",google:"signInGoogle"};   /* 原生外掛的方法名：signInXxx({nonceHash}) 回 {idToken,code}；失敗 reject busy／canceled／failed */
/* 這個平台能用的登入方式，照規格 2.1 排順序（iOS 先 Apple、Android 先 Google、網頁 Apple 在前） */
/* 12/10 建置 15 實走（iPad，送審前大盤查）：iOS 外掛只有 signInApple，畫面卻有 Google 鈕，按了一定失敗。Capacitor 的外掛物件是 Proxy，問任何方法名都回 function；
   真正有哪些方法寫在 Capacitor.PluginHeaders，有登記就照登記的算，沒有登記資料才退回看 typeof */
function acctHas(P,fn){try{const H=window.Capacitor&&window.Capacitor.PluginHeaders,h=Array.isArray(H)&&H.find(x=>x&&x.name==="XQAuth");if(h&&Array.isArray(h.methods))return h.methods.some(m=>m&&m.name===fn)}catch(e){}return typeof P[fn]==="function"}
function acctProviders(){const pl=acctPlat();
  if(pl!=="web"){const P=acctNative();return P?(pl==="android"?["google","apple"]:["apple","google"]).filter(p=>acctHas(P,ACCT_FN[p])):[]}
  return["apple","google"].filter(p=>p==="apple"?!!ACCT_APPLE_SID:!!ACCT_GOOGLE_CID)}
const acctReady=()=>acctOn()&&!acctKid()&&acctProviders().length>0;
const ACCT_NAME={apple:"Apple",google:"Google"};
const acctHex=u=>Array.from(u,x=>x.toString(16).padStart(2,"0")).join("");
async function acctSha(s){return acctHex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))))}
function acctNonce(){return acctHex(crypto.getRandomValues(new Uint8Array(16)))}

/* ---------- 跟 Worker 講話：回 {st, j}；帶 session 的請求收到 401＝變回沒登入 ---------- */
async function acctApi(method,path,body,auth){const h={"Content-Type":"application/json"},a=acctGet();if(auth){if(!a)return{st:401,j:{error:"no_session"}};h.Authorization="Bearer "+a.session}
  const r=await fetch(XQ_ACCT_URL.replace(/\/+$/,"")+path,{method,headers:h,body:body==null?undefined:JSON.stringify(body)});let j=null;try{j=await r.json()}catch(e){}
  if(auth&&r.status===401)store.set("acct",null);return{st:r.status,j:j&&typeof j==="object"?j:{}}}

/* ---------- 存檔內容：跟換手機轉移碼同一份，拿掉只屬於這支手機的鍵 ---------- */
function acctSortObj(o){const r={};Object.keys(o||{}).sort().forEach(k=>{r[k]=o[k]});return r}
async function acctPack(){let games={},slots={};try{games=await xfGamesAll()}catch(e){}try{slots=await slotAll()}catch(e){}
  const d=XQSave.dump();delete d.xqTtsBad;XF_DROP.forEach(k=>{delete d[k]});
  const body={data:acctSortObj(d),slots:acctSortObj(slots),games:acctSortObj(games)},raw=JSON.stringify(Object.assign({v:2,at:Date.now()},body));
  const hash=await acctSha(JSON.stringify(body));let s="j1:"+raw;
  if(window.CompressionStream)try{s="z1:"+xfB64(await xfZip(new TextEncoder().encode(raw)))}catch(e){}
  return{s,hash}}
async function acctUnpack(s){s=String(s||"");if(s.slice(0,3)==="j1:")return JSON.parse(s.slice(3));
  if(s.slice(0,3)==="z1:")return JSON.parse(new TextDecoder().decode(await xfZip(xfUnB64(s.slice(3)),true)));throw new Error("雲端存檔的格式看不懂")}
function acctSum(){let story=0,level=0;try{story=legendState().n|0}catch(e){}try{level=xpInfo().L|0}catch(e){}return{story,level}}
function acctHasLocal(){try{if(journey())return true}catch(e){}try{return!!(typeof tsmProgNow==="function"&&tsmProgNow().any)}catch(e){return false}}

/* ---------- 被取代的那份：備份在 IndexedDB「xqacct」，保留 7 天（XQSave.load 只清 localStorage，不會動到這裡） ---------- */
function acctIdb(){return new Promise((ok,no)=>{let r;try{r=indexedDB.open("xqacct",1)}catch(e){return no(e)}r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function acctIdbDo(mode,fn){const db=await acctIdb();try{return await new Promise((ok,no)=>{const t=db.transaction("kv",mode),q=fn(t.objectStore("kv"));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}finally{db.close()}}
async function acctBackup(){const p=await acctPack();await acctIdbDo("readwrite",o=>o.put({at:Date.now(),s:p.s,sum:acctSum()},"bak"))}
async function acctBak(){try{const b=await acctIdbDo("readonly",o=>o.get("bak"));if(b&&Date.now()-b.at<ACCT_BAK_MS)return b;if(b)await acctIdbDo("readwrite",o=>o.delete("bak"))}catch(e){}return null}

/* ---------- 套用一份存檔（雲端的、或備份的）：保留這支手機的裝置代號與登入狀態，寫完重新開啟 ---------- */
async function acctApply(s,ver){const D=await acctUnpack(s);if(!D||typeof D.data!=="object")throw new Error("雲端存檔的內容不完整");
  const L=xfLocalize(D.data,meInfo().id),a=acctGet();if(a)L.data.m_acct=JSON.stringify(Object.assign({},a,{version:ver==null?a.version:ver,lastSync:Date.now(),hash:""}));
  try{await xfGamesPut(D.games||{})}catch(e){}
  XQSave.load(L.data,async()=>{try{await slotPutAll(D.slots||{})}catch(e){}location.replace(location.pathname+"#/");setTimeout(()=>location.reload(),80)})}

/* ---------- 同步 ---------- */
async function acctPush(base,force){const a=acctLive();if(!a)return"none";const p=await acctPack();if(!force&&p.hash===a.hash)return"same";
  if(p.s.length>ACCT_MAX)return"big";
  const r=await acctApi("PUT","/v1/save",{baseVersion:base==null?(a.version|0):base,summary:acctSum(),data:p.s},true);
  if(r.st===200){acctSet({version:r.j.version|0,lastSync:Date.now(),hash:p.hash});return"ok"}
  if(r.st===409){acctCompare(r.j,"conflict");return"conflict"}if(r.st!==413)acctSet({lastErr:{at:Date.now(),code:r.st|0}});return r.st===413?"big":"fail"}
async function acctSync(why){if(!acctOn()||acctKid()||ACCT_BUSY||!acctLive())return"skip";if(typeof navigator!=="undefined"&&navigator.onLine===false)return"offline";
  ACCT_BUSY=true;try{return await acctPush(null,why==="force")}catch(e){acctSet({lastErr:{at:Date.now(),code:0}});return"fail"}finally{ACCT_BUSY=false}}
/* 開 App 讀一次雲端：雲端版本比這支手機記得的新＝別支手機玩過，照 2.3 問 */
async function acctPull(){if(!acctOn()||acctKid()||ACCT_BUSY||!acctLive())return"skip";ACCT_BUSY=true;
  try{const r=await acctApi("GET","/v1/save",null,true);if(r.st===404)return"empty";if(r.st!==200)return"fail";
    const a=acctGet();if((r.j.version|0)>(a&&a.version|0)){acctCompare(r.j,"pull");return"newer"}return"same"}catch(e){return"fail"}finally{ACCT_BUSY=false}}

/* ---------- 比較卡（規格 2.3）：c＝雲端那份的 {version, updatedAt, summary, data?} ---------- */
/* 12/09 建置 11 驗收（iMac Claude 2，P3）：原本 toLocaleString() 照手機系統語言排時間，系統中文、App 切英文時排出「下午5:27」，07i18n 的「上次同步」正則只認 AM/PM、翻不到；改成照 App 內語言指定 en-US／zh-TW */
function acctWhen(t){if(!(+t>0))return"—";const d=new Date(+t),en=typeof i18nLang==="function"&&i18nLang()==="en";try{return d.toLocaleString(en?"en-US":"zh-TW")}catch(e){return d.toLocaleString()}}
function acctSumHTML(s){s=s||{};return`<div>故事第 ${s.story|0} 回</div><div>修為 Lv ${s.level|0}</div>`}
function acctCompare(c,why){if(ACCT_ASKED&&why==="pull")return;ACCT_ASKED=true;c=c||{};const L=acctSum(),cv=c.version|0;
  modal(`<div class="em">☁</div><h2>雲端和這支手機的進度不一樣</h2><div class="acc-cmp"><div><b>這支手機</b>${acctSumHTML(L)}<small>現在</small></div><div><b>雲端</b>${acctSumHTML(c.summary)}<small>${esc(acctWhen(c.updatedAt))}</small></div></div><p class="muted">被取代的那一份會先在這支手機備份 7 天，可以從「設定 → 帳號 → 還原上一份」救回。</p>`,
    [["用雲端的（這支手機的進度會被取代）",async()=>{try{await acctBackup();let s=c.data;if(!s){const r=await acctApi("GET","/v1/save",null,true);if(r.st!==200)throw new Error("讀不到雲端存檔，等一下再試");s=r.j.data}await acctApply(s,cv)}catch(e){toast("沒有換成："+(e&&e.message||e))}}],
     ["用這支手機的（雲端會被取代）",async()=>{const x=await acctPush(cv,true).catch(()=>"fail");toast(x==="ok"?"☁ 已經用這支手機的進度蓋過雲端":"沒有上傳成功，等一下會再試")}],
     ["先不要",null,true]])}

/* ---------- 登入、登出、刪除帳號 ---------- */
/* 載入外部元件：同一個網址只載一次，還在載就等同一個 Promise；失敗或 15 秒沒回應就清掉，下次重載（12/23 前：第二次按直接當成載好了，元件其實不在） */
const ACCT_JS=new Map();
function acctLoadJs(src){let p=ACCT_JS.get(src);if(p)return p;p=new Promise((ok,no)=>{const s=document.createElement("script"),bad=()=>{clearTimeout(t);ACCT_JS.delete(src);try{s.remove()}catch(e){}no(new Error("登入元件載入失敗"))},t=setTimeout(bad,15000);
  s.src=src;s.async=true;s.onload=()=>{clearTimeout(t);ok()};s.onerror=bad;document.head.append(s)});ACCT_JS.set(src,p);return p}
/* ---------- 網頁版登入（12/23 重做；原生 App 不走這一段） ----------
   開發者 iPhone 的 Chrome 按登入一律顯示「登入取消了」：原本不管什麼原因都寫取消；Apple 要等元件載完才開視窗（離開手勢，會被擋）；Google 用 One Tap，iPhone 上常常不出現。
   ・Apple：登入鈕看得到時就先載元件、備好 nonce，按下那一刻直接開視窗。元件還沒載好、視窗被擋或被關掉，改在這一頁登入。
   ・Google：整頁轉過去再轉回來（Google 文件寫 iOS 一律要用轉頁）。兩家轉頁都用帳號伺服器現成的回呼 /v1/<provider>/callback，state＝"web.亂數"，跟 Android 同一條路；不載入 Google 的元件。
   ・原始 nonce、state 只放 sessionStorage（這個分頁），用一次就刪，30 分鐘過期。回呼只會轉回正式網站，所以預覽站、本機網頁不能登入，也不會被帶去正式站 */
const ACCT_WEB_HOME="https://raysonchen2023-cloud.github.io/xiangqi-lab/",ACCT_WEB_KEY="xqAcctWeb",ACCT_WEB_MS=30*60000,ACCT_APPLE_JS="https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
let ACCT_PRE=null,ACCT_PREP=null,ACCT_JSBAD=false;
function acctAtHome(){try{return(location.origin+location.pathname).startsWith(ACCT_WEB_HOME)}catch(e){return false}}
/* App 裡的內建瀏覽器（LINE、FB、IG…）：Google 不准登入，也開不了 Apple 的視窗。iPhone 的內建瀏覽器 UA 沒有 Safari/；加到主畫面的也沒有，要排除 */
function acctInApp(){const u=navigator.userAgent||"";return/FBAN|FBAV|FB_IAB|Instagram| Line\/|MicroMessenger|; ?wv\)/i.test(u)||/iPhone|iPad|iPod/.test(u)&&!/Safari\//.test(u)&&!navigator.standalone}
async function acctWebNew(){const raw=acctNonce();return{raw,nh:await acctSha(raw),st:"web."+acctNonce()}}
function acctPrep(){try{if(acctPlat()!=="web"||!acctReady()||acctGet()||!acctAtHome()||acctInApp()||navigator.onLine===false)return;
  if(!ACCT_PRE&&!ACCT_PREP)ACCT_PREP=acctWebNew().then(k=>{ACCT_PRE=k},()=>{}).then(()=>{ACCT_PREP=null});
  if(acctProviders().includes("apple"))acctLoadJs(ACCT_APPLE_JS).then(()=>{ACCT_JSBAD=false},()=>{ACCT_JSBAD=true})}catch(e){}}
/* 登入鈕真的看得到才準備：設定頁一打開就會畫帳號那一節，但收在面板裡，還沒看到就不載第三方元件 */
function acctPrepSeen(root){if(acctPlat()!=="web")return;const b=root.querySelector('[data-acc="apple"],[data-acc="google"]');if(!b)return;if(typeof IntersectionObserver!=="function")return acctPrep();
  const o=new IntersectionObserver(L=>{if(L.some(x=>x.isIntersecting)){o.disconnect();acctPrep()}});o.observe(b)}
function acctWebNo(){modal(`<div class="em">🔒</div><h2>這個瀏覽器不能登入</h2><p>請用 Safari 或 Chrome 打開象棋千秋的網頁，或在《象棋千秋》App 裡登入。</p>`,[["知道了",null]])}
function acctWebAsk(h,p){modal(`<div class="em">🔑</div><h2>${h}</h2><p>${p}</p>`,[["改在這一頁登入",()=>acctWebGo("apple")],["先不要",null,true]])}
async function acctWebGo(prov,k){try{k=k||await acctWebNew();sessionStorage.setItem(ACCT_WEB_KEY,JSON.stringify({p:prov,raw:k.raw,st:k.st,at:Date.now(),h:location.hash||"#/"}))}catch(e){return acctWebNo()}
  const q=prov==="apple"?{client_id:ACCT_APPLE_SID,response_type:"code id_token"}:{client_id:ACCT_GOOGLE_CID,response_type:"id_token",scope:"openid",prompt:"select_account"};
  Object.assign(q,{redirect_uri:XQ_ACCT_URL.replace(/\/+$/,"")+"/v1/"+prov+"/callback",response_mode:"form_post",nonce:k.nh,state:k.st});
  location.assign((prov==="apple"?"https://appleid.apple.com/auth/authorize?":"https://accounts.google.com/o/oauth2/v2/auth?")+Object.keys(q).map(x=>x+"="+encodeURIComponent(q[x])).join("&"))}
/* 這一支到 signIn() 為止不能有 await：iPhone 的瀏覽器只准在手勢裡開視窗 */
function acctApplePop(k){let p;try{AppleID.auth.init({clientId:ACCT_APPLE_SID,scope:"",redirectURI:ACCT_WEB_HOME,nonce:k.nh,state:k.st,usePopup:true});p=AppleID.auth.signIn()}catch(e){p=Promise.reject(e)}
  acctPrep();   /* nonce 只用一次：馬上備下一組 */
  return Promise.resolve(p).then(r=>{const a=r&&r.authorization;if(!a||!a.id_token||a.state&&a.state!==k.st)return toast("登入沒有成功，請再試一次");return acctFinish("apple",a.id_token,a.code||"",k.raw)},acctWebErr)}
function acctWebErr(e){const c=String(e&&(e.error||e.code)||"");
  if(c==="user_trigger_new_signin_flow")return;   /* 又按了一次，前一個視窗由元件自己關掉 */
  if(c==="user_cancelled_authorize")return toast("登入取消了");
  if(c==="popup_blocked_by_browser")return acctWebAsk("登入視窗被瀏覽器擋住了","可以改在這一頁登入。想用視窗的話，到瀏覽器的設定關掉「封鎖彈出式視窗」，再按一次登入。");
  if(c==="popup_closed_by_user")return acctWebAsk("登入視窗關掉了","還沒有登入。如果不是你關的，可以改在這一頁登入。");
  return toast("登入沒有成功，請再試一次")}
function acctWebLogin(prov){if(navigator.onLine===false)return toast("現在沒有網路，連上網路再登入");if(!acctAtHome())return toast("這個網址不能登入，請到正式網站");if(acctInApp()||!(crypto&&crypto.subtle))return acctWebNo();
  const k=ACCT_PRE;ACCT_PRE=null;
  if(prov==="apple"){if(k&&window.AppleID&&AppleID.auth)return acctApplePop(k);
    if(ACCT_JSBAD){acctPrep();return acctWebAsk("連不上 Apple 的登入服務","可能是網路不穩，或瀏覽器擋住了登入元件。等一下再試，或改在這一頁登入。")}}
  return acctWebGo(prov,k)}
/* 轉頁登入回來：00-util.js 一開機就把網址裡的憑證收進 ACCT_BACK。等載入畫面收掉再做，提示和比較卡才看得到 */
function acctBackRun(){if(typeof ACCT_BACK!=="string"||acctPlat()!=="web")return;if(document.getElementById("preov")){setTimeout(acctBackRun,300);return}
  const q=new URLSearchParams(ACCT_BACK);ACCT_BACK=null;let w=null;try{w=JSON.parse(sessionStorage.getItem(ACCT_WEB_KEY)||"null");sessionStorage.removeItem(ACCT_WEB_KEY)}catch(e){}if(!acctReady())return;
  const ok=w&&w.p===q.get("provider")&&w.st===q.get("state")&&Date.now()-w.at<ACCT_WEB_MS;if(ok&&q.get("error"))return acctWebErr({error:/cancel|denied/.test(q.get("error"))?"user_cancelled_authorize":""});
  if(!ok||!q.get("id_token"))return toast("登入沒有成功，請再試一次");toast("登入中…");return acctFinish(w.p,q.get("id_token"),q.get("code")||"",w.raw)}
if(typeof ACCT_BACK==="string")setTimeout(acctBackRun,0);
async function acctLogin(prov){if(!acctReady())return toast("這裡還不能登入");if(!acctNative())return acctWebLogin(prov);const raw=acctNonce(),nh=await acctSha(raw);let tok="",code="";const P=acctNative();
  try{const r=await P[ACCT_FN[prov]]({nonceHash:nh});if(r&&typeof r==="object"){tok=r.idToken||"";code=r.code||""}else tok=r||""}
  catch(e){const c=String(e&&e.code||"");return toast(c==="busy"?"上一次登入還沒結束，等一下再試":P&&c!=="canceled"?"登入沒有成功，請再試一次":"登入取消了")}   /* 原生只認 e.code（#517：busy／canceled／failed）；其他代碼當 failed，不把錯誤原文給玩家看 */
  if(!tok)return toast("登入取消了");
  return acctFinish(prov,tok,code,raw)}
/* 拿到平台的 id_token 之後：換工作階段、記下登入、接雲端存檔。原生和網頁共用 */
async function acctFinish(prov,tok,code,raw){
  let r;try{r=await acctApi("POST","/v1/login",Object.assign({provider:prov,id_token:tok,nonce:raw,platform:acctPlat()},code?{code}:{}),false)}catch(e){return toast("連不上帳號伺服器，等一下再試")}
  if(r.st===429)return toast("登入太頻繁，等一下再試");if(r.st!==200||!r.j.session)return toast("登入沒有成功，請再試一次");
  store.set("acct",{provider:prov,uid:String(r.j.uid||""),session:r.j.session,expiresAt:+r.j.expiresAt||0,lastSync:0,version:0,hash:""});store.set("acctPick","login");
  toast("✔ 已用 "+ACCT_NAME[prov]+" 登入");acctRepaint();
  if(r.j.hasSave){const c=r.j.save||{};if(!acctHasLocal()){try{await acctBackup()}catch(e){}const g=await acctApi("GET","/v1/save",null,true);if(g.st===200)return acctApply(g.j.data,g.j.version|0)}else return acctCompare(c,"login")}
  return acctSync("force")}
function acctLogout(){store.set("acct",null);toast("已登出：這支手機的進度還在，現在是訪客");acctRepaint()}
function acctDelete(){modal(`<div class="em">⚠</div><h2>刪除帳號？</h2><p>雲端的帳號和存檔會刪掉，無法復原。這支手機的進度會保留，之後變回訪客。</p>`,
  [["繼續",()=>setTimeout(()=>modal(`<div class="em">⚠</div><h2>再確認一次</h2><p>真的要刪除雲端的帳號和存檔嗎？</p>`,[["刪除帳號",async()=>{let r;try{r=await acctApi("DELETE","/v1/account",null,true)}catch(e){return toast("連不上帳號伺服器，等一下再試")}
    if(r.st===200&&r.j.deleted){store.set("acct",null);acctRepaint();/* 12/10 建置 15 驗收：提示只閃 2 秒，容易漏看；刪除完成用要按掉的視窗講清楚 */modal(`<div class="em">✔</div><h2>帳號已刪除</h2><p>雲端的帳號和存檔已經刪掉。這支手機的進度還在，現在是訪客。</p>`,[["好",null]])}else if(r.st===401)toast("登入已過期，請重新登入後再刪除");else toast("沒有刪除成功，等一下再試")}],["取消",null,true]]),60)],["取消",null,true]])}
async function acctRestore(){const b=await acctBak();if(!b)return toast("沒有可以還原的備份（只保留 7 天）");
  modal(`<div class="em">↩</div><h2>還原上一份？</h2><p>換回 ${esc(acctWhen(b.at))} 被取代的那一份（${acctSumHTML(b.sum).replace(/<\/?div>/g," ")}）。現在這份會被取代。</p>`,[["還原",()=>acctApply(b.s,null).catch(e=>toast("沒有還原成功："+(e&&e.message||e)))],["取消",null,true]])}

/* ---------- 畫面：按鈕、開頭畫面卡片、設定的帳號那一節 ---------- */
/* 12/23 網頁版 Google 鈕照 Google 品牌規範的淺色款：白底、#747775 框、#1F1F1F 字、標準彩色 G，G 後面空 10px，只套網頁版（原生版的鈕不動） */
const ACCT_GCSS=`.acc-b.google,.modal .mb .btn.accm-google{display:flex;align-items:center;justify-content:center;gap:10px;padding:0 12px;background:#fff;color:#1F1F1F;border:1px solid #747775;font-family:"Google Sans",Roboto,Arial,sans-serif;font-weight:500;letter-spacing:0;white-space:nowrap}
.acc-b.google::before,.modal .mb .btn.accm-google::before{content:"";flex:none;width:20px;height:20px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%23EA4335' d='M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z'/%3E%3Cpath fill='%234285F4' d='M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z'/%3E%3Cpath fill='%23FBBC05' d='M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z'/%3E%3Cpath fill='%2334A853' d='M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z'/%3E%3C/svg%3E") center/contain no-repeat}`;
function acctCss(){if(document.getElementById("accCss"))return;const s=document.createElement("style");s.id="accCss";
  s.textContent=`.acc-card{margin:0;padding:12px;border-radius:12px;background:rgba(255,248,236,.94);color:#2A1F15;text-align:center}.acc-card p{margin:0 0 10px;font-size:13.5px}.acc-card p.muted{color:#5A4632}
.acc-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin:6px 0;border-radius:10px;font-size:15px;font-weight:600;border:1px solid #888;background:#fff;color:#111}
.acc-b.apple{background:#000;color:#fff;border-color:#000}.acc-b.guest{background:transparent;color:inherit;border-style:dashed}
.acc-cmp{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.acc-cmp>div{padding:8px;border:1px solid rgba(128,128,128,.4);border-radius:10px}.acc-cmp small{display:block;opacity:.7}
#acSet .acc-ab{display:block;width:100%;margin-top:8px}#acSet .acc-ab.del{color:var(--red);border-color:var(--red)}#acSet .acc-err{font-size:12.5px;margin:6px 0 0}
#acSet .acc-dz{margin-top:16px;padding-top:12px;border-top:1px solid rgba(128,128,128,.45)}#acSet .acc-dz-t{margin:0 0 4px;font-weight:800;color:var(--red)}#acSet .acc-dz p.muted{margin:0;font-size:13px}#acSet .acc-dz .acc-ab.del{background:var(--red);color:#fff;border-color:var(--red);font-weight:700}html[data-hct] #acSet .acc-dz .acc-ab.del{background:#B00020!important;color:#FFFFFF!important;border:2px solid #000000!important}
.modal .mb .btn.accm-apple{background:#000;color:#fff;border:1px solid #888}.acc-b.apple.apw,.modal .mb .btn.accm-apple.apw{background:#fff;color:#000;border-color:#fff}.acc-b.apple.apw::before,.modal .mb .btn.accm-apple.apw::before{filter:invert(1)}.modal .mb .btn.accm-google{background:#fff;color:#111;border:1px solid #888}
.acc-b.apple::before,.modal .mb .btn.accm-apple::before{content:"";display:inline-block;width:17px;height:17px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'/%3E%3C/svg%3E") center/contain no-repeat}.modal .mb .btn.accm-apple::before{margin-right:8px;vertical-align:-2px}
.acc-dl{display:block;width:100%;min-height:44px;margin:2px 0 -6px;border:0;background:none;color:inherit;font-size:13.5px;text-decoration:underline;cursor:pointer}
#acctChip{flex:none;border:1.5px solid currentColor;border-radius:999px;background:rgba(0,0,0,.18);color:inherit;font:800 12.5px/1 inherit;padding:7px 10px;margin-right:4px;white-space:nowrap;cursor:pointer;min-height:32px}
@media (max-width:440px){#acctChip{font-size:0;padding:0;width:36px;min-height:36px;display:inline-flex;align-items:center;justify-content:center}#acctChip::before{content:"☁";font-size:17px;line-height:1}}${acctPlat()==="web"?ACCT_GCSS:""}`;document.head.append(s)}
function acctBtns(guest){return acctProviders().map(p=>`<button type="button" class="acc-b ${p}" data-acc="${p}">${p==="apple"?"以 Apple 登入":"以 Google 登入"}</button>`).join("")+(guest?`<button type="button" class="acc-b guest" data-acc="guest">訪客遊玩</button>`:"")}
function acctWire(root){root.querySelectorAll("[data-acc]").forEach(x=>x.onclick=()=>{vibrate(6);const p=x.dataset.acc;if(p==="guest"){store.set("acctPick","guest");const c=x.closest(".acc-card");if(c)c.remove();acctTitleEntry();return}acctLogin(p)});acctPrepSeen(root)}
/* 開頭畫面：還沒選過（沒登入、也沒按過訪客）才出現；兒童模式不出現 */
function acctTitleCard(b){if(!b||!acctReady()||acctGet()||store.get("acctPick",""))return;if(b.querySelector(".acc-card"))return;acctCss();
  const c=document.createElement("div");c.className="acc-card";c.innerHTML=`<p>☁ 保存你的進度</p><p class="muted">登入後進度存在雲端，換手機也接得上；訪客的進度只在這支手機。</p>${acctBtns(true)}<button type="button" class="acc-dl">☁ 帳號・刪除帳號</button>`;b.append(c);acctWire(c);const d=c.querySelector(".acc-dl");if(d)d.onclick=()=>{vibrate(6);acctPanel()}}   /* 12/10 大盤查 A4：還沒選登入或訪客時，卡片裡也看得到刪除帳號 */
/* 12/10 建置 14 驗收（iPad 11 吋、英文、全新安裝）：在開頭畫面登入或選訪客後，上面那張卡就拿掉；首頁的「☁」小牌要過完開場殘局才看得到，中間整段沒有帳號、也沒有刪除帳號的入口。
   卡片不在時，開頭畫面固定留一顆「☁ 帳號・刪除帳號」，點開是跟設定同一份的帳號內容（#acSet），登入、登出、刪除後當場更新。兒童模式、沒有登入方式又沒登入時不出現 */
function acctTitleEntry(){const b=typeof TITLE!=="undefined"&&TITLE?TITLE.querySelector(".xqt-b"):null;if(!b||!/^(xu|menu)$/.test(TITLE.dataset.v||"")||!acctChipOn()||b.querySelector(".acc-card")||b.querySelector("#accTitle"))return;acctCss();
  const e=document.createElement("button");e.type="button";e.id="accTitle";e.className="btn ghost";e.textContent="☁ 帳號・刪除帳號";e.onclick=()=>{vibrate(6);acctPanel()};b.append(e)}
function acctPanel(){try{MODAL_HOLD=0}catch(e){}/* 殺棋動畫剛播完，modal 會延後開、回傳 null，面板就是空的；玩家自己點的不延後 */const m=modal(`<h2>☁ 帳號</h2><div id="acSet" class="acc-tp"></div>`,[["關閉",null,true]]);const c=m&&m.querySelector("#acSet");if(c)acctSetFill(c)}
/* 12/10 App Store 1.2（建置 13）第三次 5.1.1(v)：刪除區原本只在登入後才畫，訪客、登入沒成功、登入過期的人在整個 App 裡看不到「刪除帳號」。
   訪客也畫出同一區；點了說明要先登入（伺服器要靠登入確認是本人），視窗裡直接給登入鈕。這顆不會呼叫刪除，登入後的刪除流程不變。
   視窗裡的 Apple 登入鈕照 Apple 規範用黑底白字，不套主題紅色（accm-apple） */
const ACCT_DZ_GUEST=`<div class="acc-dz" id="accDzG" role="group" aria-label="刪除帳號"><p class="acc-dz-t">🗑 刪除帳號</p><p class="muted">訪客沒有雲端帳號。之前登入過的話，先登入同一個帳號，再刪除。</p><button type="button" class="btn ghost acc-ab del" id="accDelG">刪除帳號</button></div>`;
/* 12/10 W346：Apple 規範深色背景用白色款。暗色主題的視窗、帳號卡接近黑色，黑鈕看不出邊界：往外找第一個不透明的底色，深色就換白底黑字（apw） */
function acctAppleDark(bg){const c=(String(bg).match(/[\d.]+/g)||[]).map(Number);if(c.length<3||(c.length>3&&c[3]<.5))return null;return(c[0]*.299+c[1]*.587+c[2]*.114)<110}
function acctAppleTone(){try{document.querySelectorAll(".acc-b.apple,.btn.accm-apple").forEach(b=>{let d=null;for(let e=b.parentElement;e&&d===null;e=e.parentElement)d=acctAppleDark(getComputedStyle(e).backgroundColor);b.classList.toggle("apw",d===true)})}catch(e){}}
function acctDeleteGuest(){acctPrep();setTimeout(acctAppleTone,0);modal(`<div class="em">🗑</div><h2>先登入，再刪除帳號</h2><p>你現在是訪客。請用之前的帳號登入，登入後在同一個地方按「刪除帳號」。</p>`,
  [...acctProviders().map(p=>[p==="apple"?"以 Apple 登入":"以 Google 登入",()=>acctLogin(p),"accm-"+p]),["取消",null,true]])}
function acctSetBody(){const a=acctLive();
  if(!a)return`<p>訪客（進度只在這支手機）</p>${acctBtns(false)}<button type="button" class="btn ghost acc-ab" id="accRs">↩ 還原上一份</button>${acctProviders().length?ACCT_DZ_GUEST:""}`;
  return`<p>已用 ${ACCT_NAME[a.provider]||a.provider} 登入</p><p class="muted">上次同步：${a.lastSync?esc(acctWhen(a.lastSync)):"還沒同步"}</p>${acctErrHTML(a)}
<button type="button" class="btn acc-ab" id="accSy">☁ 立即同步</button><button type="button" class="btn ghost acc-ab" id="accRs">↩ 還原上一份</button><button type="button" class="btn ghost acc-ab" id="accOut">登出</button><div class="acc-dz" role="group" aria-label="刪除帳號"><p class="acc-dz-t">🗑 刪除帳號</p><p class="muted">刪除雲端的帳號和存檔，無法復原。這支手機的進度會保留，之後變回訪客。</p><button type="button" class="btn ghost acc-ab del" id="accDel">刪除帳號</button></div>`}
/* 12/08 開發者手機跳「沒有同步成功」，看不出原因：失敗時記下時間和 HTTP 代碼（0＝連不上），比上次成功晚才顯示 */
function acctErrHTML(a){const e=a&&a.lastErr;return e&&+e.at>(+a.lastSync||0)?`<p class="muted acc-err">上次同步失敗：${esc(acctWhen(e.at))}（${e.code?"代碼 "+(e.code|0):"連不上伺服器"}）</p>`:""}
/* 「立即同步」的提示：skip／fail 再分清楚是哪一種 */
function acctSyncMsg(x,busy){if(x==="ok"||x==="same")return"☁ 同步好了";if(x==="offline")return"現在沒有網路，等一下再試";if(x==="big")return"存檔太大（超過 2 MB），沒辦法上傳";if(x==="conflict")return"雲端比較新，請選要用哪一份";
  if(!acctGet())return"登入已過期，請重新登入";if(x==="skip"&&busy)return"正在同步，等一下再看";const e=acctGet().lastErr;return e&&e.code?"沒有同步成功（代碼 "+(e.code|0)+"），等一下再試":"沒有同步成功，等一下再試"}
function acctSetFill(card){acctCss();if(acctKid()){card.innerHTML=`<p class="muted">兒童模式開著：帳號同步暫停。要登入、同步或刪除帳號，請家長先關掉兒童模式。</p>`;return}card.innerHTML=acctSetBody();setTimeout(acctAppleTone,0);acctWire(card);
  const on=(id,fn)=>{const e=card.querySelector(id);if(e)e.onclick=()=>{vibrate(5);fn()}};
  on("#accSy",async()=>{const busy=ACCT_BUSY,x=await acctSync("force");toast(acctSyncMsg(x,busy));acctRepaint()});
  on("#accRs",acctRestore);on("#accOut",acctLogout);on("#accDel",acctDelete);on("#accDelG",acctDeleteGuest)}
function acctSetMount(v){if(!acctOn()||!acctProviders().length&&!acctGet())return;const pane=v.querySelector('[data-pane="more"]');if(!pane||pane.querySelector("#acSet"))return;
  const t=document.createElement("div");t.className="sec-t";t.id="acSecT";t.textContent="☁ 帳號";const card=document.createElement("div");card.className="card";card.id="acSet";acctSetFill(card);
  const priv=[...pane.querySelectorAll(".sec-t")].find(x=>x.textContent.trim()==="隱私");if(priv)priv.before(t,card);else pane.append(t,card)}
/* 設定房間小鎖匣（07s2 SM_EP.smLock）把「☁ 帳號」整段（#acSet）搬進面板，排在「隱私」前面。07s2 比這個檔晚載入，又有既有測試逐字比對 smLock 清單，所以不改 07s2，等整段程式跑完再插進去（只插一次） */
function acctSmLock(){try{const L=SM_EP.smLock;if(!Array.isArray(L)||L.includes("sec:#acSet"))return false;const i=L.indexOf("title:隱私");L.splice(i<0?L.length:i,0,"sec:#acSet");return true}catch(e){return false}}
setTimeout(acctSmLock,0);
/* 12/07 iPhone 建置 8 實機：登入成功後開頭畫面的「保存你的進度」卡片還留著。登入了就把開頭畫面的卡片拿掉（之後重畫時 acctTitleCard 也不會再加） */
function acctRepaint(){try{acctChip()}catch(e){}try{const c=document.getElementById("acSet");if(c)acctSetFill(c)}catch(e){}try{if(acctGet())document.querySelectorAll(".acc-card").forEach(x=>x.remove())}catch(e){}try{document.querySelectorAll("#acSet.acc-tp").forEach(acctSetFill);acctTitleEntry()}catch(e){}}
if(typeof Settings==="function"){const f0=Settings;Settings=function(v){const r=f0.apply(this,arguments);try{acctSetMount(v)}catch(e){}return r}}
if(typeof titlePaint==="function"){const t0=titlePaint;titlePaint=function(view){const r=t0.apply(this,arguments);try{if(view==="xu"||view==="menu"){acctTitleCard(TITLE&&TITLE.querySelector(".xqt-b"));acctTitleEntry()}}catch(e){}return r}}

/* 12/09 App Store 1.1（建置 9）5.1.1(v) 第二次退件：評審在 iPad 上找不到刪除帳號。真正原因：①送審備註寫「首頁的齒輪」，首頁沒有齒輪、也沒有「設定」字樣（設定房間在雲河星槎裡）；
   ②設定房間的物件只寫「🔒 隱私・家長」，看不出帳號在裡面；③刪除帳號跟登出、還原長得一樣。
   修法：首頁頂欄掛一顆看得到字的「☁ 帳號」（沒登入時「☁ 登入」），點了直接進設定、打開小鎖匣面板、捲到帳號段；刪除帳號獨立一區（標題＋說明＋紅底按鈕）。
   小牌掛在 #topRight 前面（跟 05-settings 的離線小牌同一種做法，setTop 清空 #topRight 也不會被丟掉）；只在首頁出現，離開首頁就拿掉；兒童模式、沒有登入方式又沒登入時不出現 */
function acctChipOn(){try{return acctOn()&&!acctKid()&&(acctProviders().length>0||!!acctGet())}catch(e){return false}}
function acctHomeNow(){let h="";try{h=location.hash||""}catch(e){}return h===""||h==="#"||h==="#/"}
function acctOpenSet(){try{sessionStorage.setItem("smReopen","smLock")}catch(e){}
  /* 12/10 建置 12 驗收（iMac Claude 2，iPad 13 吋橫向）：面板還在打開的動畫中就 smooth 捲，4 次有 3 次停在最上面（#acSet 在視窗下面約 1100pt）。
     捲完 400、900、1500ms 各看一次：帳號段頂端不在畫面上半部，就找會捲的那一層（例如 .xqs-b）直接設 scrollTop，不再靠 smooth */
  const seen=c=>{const r=c.getBoundingClientRect(),h=window.innerHeight||document.documentElement.clientHeight||800;return r.top>=-4&&r.top<=h*0.6};
  const hard=c=>{try{const X=c.closest&&c.closest(".xqs");if(X&&X._S){X._S.go(c);return}   /* W526：在面板裡一律走面板自己的捲動，它會等面板畫出來；這裡直接設，iPad 會空白 */
    let p=c.parentElement;while(p&&p!==document.body){const cs=getComputedStyle(p);if(/(auto|scroll)/.test(cs.overflowY)&&p.scrollHeight>p.clientHeight+1){p.scrollTop+=c.getBoundingClientRect().top-p.getBoundingClientRect().top-8;return}p=p.parentElement}c.scrollIntoView({block:"start"})}catch(e){}};
  const go=()=>{let n=0;const t=setInterval(()=>{const c=document.getElementById("acSet");if(c&&c.getBoundingClientRect().width>0){clearInterval(t);try{c.scrollIntoView({block:"start",behavior:"smooth"})}catch(e){c.scrollIntoView()}[400,900,1500].forEach(ms=>setTimeout(()=>{const d=document.getElementById("acSet");if(d&&!seen(d))hard(d)},ms))}else if(++n>40)clearInterval(t)},100)};
  if(/^#\/settings/.test(location.hash||"")){try{const b=document.getElementById("smLock");if(b)b.click()}catch(e){}go();return}
  location.hash="#/settings";go()}
function acctChip(){try{let c=document.getElementById("acctChip");if(!acctHomeNow()||!acctChipOn()){if(c)c.remove();return}
  const tr=document.getElementById("topRight");if(!tr)return;const inn=!!acctLive(),txt=inn?"☁ 帳號":"☁ 登入";
  if(!c){acctCss();c=document.createElement("button");c.id="acctChip";c.type="button";c.onclick=()=>{try{vibrate(5)}catch(e){}acctOpenSet()};tr.before(c)}
  if(c.textContent!==txt)c.textContent=txt;c.setAttribute("aria-label",inn?"帳號：同步、登出、刪除帳號":"登入：保存進度到雲端")}catch(e){}}
if(typeof window!=="undefined"&&window.addEventListener){addEventListener("hashchange",()=>setTimeout(acctChip,60));setTimeout(acctChip,300)}
if(typeof Home==="function"){const h0=Home;Home=function(){const r=h0.apply(this,arguments);setTimeout(acctChip,0);return r}}

/* ---------- 掛同步的時機 ---------- */
if(acctOn()&&typeof window!=="undefined"&&window.addEventListener){
  addEventListener("xq-result",()=>setTimeout(()=>acctSync("game"),1500));
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")acctSync("bg")});
  setInterval(()=>acctSync("tick"),ACCT_SYNC_MS);setTimeout(()=>acctPull(),6000)}
