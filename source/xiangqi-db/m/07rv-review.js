/* W347（P2，開發者 12/04 選單「兩個都加（推薦）」）：App 內評分邀請；W348：設定頁「分享給朋友」（05-settings 本來就有 #sh → 02-shell shareSheet，設定房間小鎖匣點得到；這次讓它照平台給商店連結、走原生分享表）。
   評分：只在原生 App 裡叫，網頁版不叫。原生外掛名 XQReview、方法 requestReview({lang})，兩平台做法不同（W343⑥，12/04 改正註解）：
     iOS 用系統的 SKStoreReviewController，系統決定要不要顯示，沒顯示也回 {ok:true}；
     Android 是 App 自己的小視窗＋按「去評分」開 Google Play 商店頁（不用閉源的 Play In-App Review 函式庫），回 {ok:true, action}，action＝rate／later／dismiss／busy；
     lang 帶 App 的語言（rvLang：zh 或 en，W343⑦），Android 小視窗照它顯示，不照手機語言；iOS 的系統視窗不讀。叫不到就 reject。網頁只用 XQNative.has("XQReview")／XQNative.plug("XQReview") 判斷和呼叫。
   時機：跟電腦下贏一盤（08b-cpugame 發 xq-result "win"）、當天的每日同題自己解出來（07dq dqRecord 新記一筆 w:1、不是補玩）之後，
     等 RV.WAIT（結果視窗先出來）；這段時間又開始走棋（xq-play）就不叫——對局中不跳。
   限頻（系統一年 3 次之外，App 自己再擋）：累積至少 RV.MIN 次好結果才第一次問（12/10 下載量 PDCA v4，開發者選單：3 次改 2 次）；兩次至少隔 RV.GAP；滾動一年最多 RV.MAX 次。
     存在 store "rvAsk"＝{n：好結果次數, at：問過的時間}。
   分享：xqShareApp() 照平台給連結（iOS App Store、Android Google Play；網頁版用手機分享給那種手機的商店頁，電腦給網頁公開網址，12/10）；先叫 XQNative.share({title,text,url})，
     沒有就 navigator.share，再沒有就複製連結；取消（AbortError）就停。設定頁「分享給朋友」、線上大廳📤都開 02-shell shareSheet，裡面的按鈕走這裡、QR code 用 rvShareUrl。 */
const RV={KEY:"rvAsk",MIN:2,GAP:60*864e5,YEAR:365*864e5,MAX:3,WAIT:2500,
  IOS:"https://apps.apple.com/tw/app/id6838687194",AND:"https://play.google.com/store/apps/details?id=com.raysonchen.xiangqiqianqiu"};
function rvPlat(){try{const C=window.Capacitor;const p=C&&typeof C.getPlatform==="function"?String(C.getPlatform()):"";return p==="ios"||p==="android"?p:"web"}catch(e){return"web"}}
/* W343⑦（12/04）：App 設繁中、手機是英文時，Android 評分小視窗原本跳英文；改成帶 App 自己的語言 */
function rvLang(){try{return typeof i18nLang==="function"&&i18nLang()==="en"?"en":"zh"}catch(e){return"zh"}}
/* 12/09 ASO 查證：兒童模式（家長設定 fmCfg.kid）不叫評分視窗，也不累計好結果次數（跟 07m6-acct.js acctKid 同一個判斷） */
function rvKid(){try{return(store.get("fmCfg",null)||{}).kid===true}catch(e){return false}}
function rvHas(){try{const N=window.XQNative;return!!(N&&typeof N.has==="function"&&typeof N.plug==="function"&&N.has("XQReview"))}catch(e){return false}}
function rvState(){let S=null;try{S=store.get(RV.KEY,null)}catch(e){}if(!S||typeof S!=="object")S={};
  return{n:Math.max(0,+S.n|0),at:Array.isArray(S.at)?S.at.map(Number).filter(t=>t>0):[]}}
/* 這一刻能不能問（S.n 已含這一次） */
function rvCan(S,now){if(S.n<RV.MIN)return false;const yr=S.at.filter(t=>now-t<RV.YEAR);if(yr.length>=RV.MAX)return false;const last=S.at.length?Math.max(...S.at):0;return!(last&&now-last<RV.GAP)}
let RV_PLAY=0,RV_T=null;
/* 好結果發生時叫：回 Promise<true＝叫了系統視窗／false＝沒叫> */
function xqReviewAsk(why){if(!rvHas())return Promise.resolve(false);if(rvKid())return Promise.resolve(false);const t0=Date.now();
  return new Promise(res=>{clearTimeout(RV_T);RV_T=setTimeout(()=>{RV_T=null;
    if(RV_PLAY>t0){res(false);return}   /* 又開始下了：對局中不跳 */
    const now=Date.now(),S=rvState();S.n++;const ok=rvCan(S,now);if(ok)S.at=S.at.filter(t=>now-t<RV.YEAR).concat([now]);
    try{store.set(RV.KEY,S)}catch(e){}if(!ok){res(false);return}
    let p=null;try{p=window.XQNative.plug("XQReview").requestReview({lang:rvLang()})}catch(e){res(false);return}
    Promise.resolve(p).then(()=>res(true),()=>res(false))},RV.WAIT)})}
try{addEventListener("xq-play",()=>{RV_PLAY=Date.now()})}catch(e){}
try{addEventListener("xq-result",e=>{if(e&&e.detail==="win")xqReviewAsk("win")})}catch(e){}
/* 每日同題：包一層 dqRecord，只有這次新記、自己解出來（w:1）、不是補玩（l:0）才算 */
try{if(typeof dqRecord==="function"&&!dqRecord.rv){const rv0=dqRecord;dqRecord=function(k){let had=false;try{had=!!(dqAll().d||{})[k]}catch(e){}const r=rv0.apply(this,arguments);
    try{if(!had&&r&&r.w===1&&!r.l)xqReviewAsk("daily")}catch(e){}return r};dqRecord.rv=1}}catch(e){}
/* W348：分享連結照平台 */
function rvShareUrl(){const p=rvPlat();if(p==="ios")return RV.IOS;if(p==="android")return RV.AND;
  /* 12/10 下載量 PDCA v3（開發者選單「手機給商店、電腦給網頁」）：網頁版用手機分享＝給自己這種手機的商店頁（歸因 app_share）；電腦分享照舊給網頁，朋友點了就能下 */
  try{if(typeof xqStorePlat==="function"&&!(typeof xqNat==="function"&&xqNat())){const s=xqStorePlat();if(s!=="both")return xqStoreUrl(s,"app_share")}}catch(e){}
  try{return(typeof OFF!=="undefined"&&OFF&&typeof xqShareBase==="function"?xqShareBase():APP_HOME)+"?openExternalBrowser=1"}catch(e){return APP_HOME}}
const rvAbort=e=>!!(e&&(e.name==="AbortError"||/cancel/i.test(String(e.message||""))));
function xqCanShare(){let N=null;try{N=window.XQNative}catch(e){}return!!(N&&typeof N.share==="function")||(typeof navigator!=="undefined"&&!!navigator.share)}   /* W343⑧：分享面板按鈕字樣跟 xqShareApp 用同一個判斷 */
async function xqShareApp(){const url=rvShareUrl(),zo=t=>{try{return window.XQ_ZH&&XQ_ZH.out?XQ_ZH.out(t):t}catch(e){return t}},d={title:zo("象棋千秋"),text:zo("一起來下象棋："),url};let N=null;try{N=window.XQNative}catch(e){}   /* 12/12 簡體模式：原生分享表也給簡體 */
  if(N&&typeof N.share==="function"){try{await N.share(d);return"native"}catch(e){if(rvAbort(e))return"abort"}}
  if(typeof navigator!=="undefined"&&navigator.share){try{await navigator.share(d);return"share"}catch(e){if(rvAbort(e))return"abort"}}
  try{await navigator.clipboard.writeText(url);toast("已複製連結");return"copy"}catch(e){try{prompt(typeof i18nUi==="function"?i18nUi("複製這個連結"):"複製這個連結",url)}catch(z){}return"prompt"}}
/* 12/10 下載量 PDCA v3（開發者選單「全做：商店優先」）：網頁版各處的「下載 App」共用這一段；原生 App（xqNat() 為真）一律不出。
   xqStorePlat：iPhone／iPad（含 iPad 桌面模式：Macintosh＋觸控）→ ios，Android → and，其他（桌面）→ both；跟 07dq dqStorePlat 同一套判斷。
   xqStoreUrl(p,med)：Google Play 用 referrer 帶 utm_source=web、utm_medium=<med>、utm_campaign=pdca3（Play Console「取得管道」分得出來）；
     App Store 的活動連結要 pt（App Store Connect 的提供者代碼），RV_PT 有值才加 pt＋ct（照 v3：分享＝app_share，其他網頁入口＝web_cta_pdca3），空的就給正式網址。
     12/10 從 App Store Connect「分析 › 宣傳活動」讀到，公開連結本來就帶這個數字，不是金鑰；同一個活動滿 5 個 Apple 帳號安裝後台才看得到。
   med 只會是（12/10 照 v3 第 44 行對齊名稱）：web_home（首頁）、guide（手機網頁自動問）、shared（朋友點分享連結進來）、cpu_result（電腦對弈贏了）、daily_result（重看每日成績）、app_share（網頁版手機分享）。
   商店名稱只在 RV_NAME 出現一次（App Store 2.3.10：m/*.js 的字串常值不能隨便出現 Android／Google Play，test-review-e-1117 5d 有白名單）。 */
const RV_PT="129859185";
const RV_NAME={ios:"App Store",and:"Google Play"};
function xqStorePlat(){let ua="",tp=0;try{ua=String(navigator.userAgent||"");tp=+navigator.maxTouchPoints||0}catch(e){}
  if(/Android/i.test(ua))return"and";if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&tp>1))return"ios";return"both"}
function xqStoreUrl(p,med){const m=String(med||"web").replace(/[^a-z0-9_]/gi,"")||"web";
  if(p==="ios")return RV.IOS+(RV_PT?"?pt="+RV_PT+"&ct="+(m==="app_share"?"app_share":"web_cta_pdca3")+"&mt=8":"");
  return RV.AND+"&referrer="+encodeURIComponent("utm_source=web&utm_medium="+m+"&utm_campaign=pdca3")}
function xqStoreRowHTML(med,lead){if(typeof xqNat==="function"&&xqNat())return"";const p=xqStorePlat(),
  a=q=>`<a class="btn ghost" style="text-decoration:none" href="${xqStoreUrl(q,med)}" target="_blank" rel="noopener" data-xq-store="${q}">${RV_NAME[q]}</a>`;
  return`<div class="xq-store"><p class="muted" style="font-size:13px;margin:8px 0 4px;text-align:center">${lead||"📲 下載 App，離線也能下"}</p><div class="cj-row">${p!=="and"?a("ios"):""}${p!=="ios"?a("and"):""}</div></div>`}
/* 手機只有一家，直接開商店頁；桌面兩家都列出來讓玩家選 */
function xqGetApp(med){if(typeof xqNat==="function"&&xqNat())return"";const p=xqStorePlat();
  if(p!=="both"){const u=xqStoreUrl(p,med);let w=null;try{w=window.open(u,"_blank")}catch(e){}if(!w){const a=document.createElement("a");a.href=u;a.target="_blank";a.rel="noopener";document.body.append(a);a.click();a.remove()}return p}   /* 擋了彈出視窗就點一個暫時的連結（這檔不用 location，test-w347 chkWire） */
  modal(`<div class="em">📲</div><h2>下載象棋千秋 App</h2>${xqStoreRowHTML(med,"免費、沒有廣告、離線也能下")}`,[["關閉",()=>{},true]]);return"both"}
/* 12/10 下載量 PDCA v4（開發者選單「輸棋、和局都顯示」）：電腦對弈輸了（cpu_lose）、和局（cpu_draw）的結果說明下面放一行小字，來源跟贏棋的 cpu_result 分開記。
   手機整行就是自己這種手機的商店連結；桌面後面列兩家。連結上下留白，手指按得到（至少 44px 高）；原生 App 不出。 */
function xqStoreLineHTML(med){if(typeof xqNat==="function"&&xqNat())return"";const p=xqStorePlat(),t="📲 裝 App，離線再練一盤",
  a=(q,x)=>`<a style="display:inline-flex;align-items:center;min-height:44px;padding:0 8px;color:inherit;text-decoration:underline;text-underline-offset:3px" href="${xqStoreUrl(q,med)}" target="_blank" rel="noopener" data-xq-store="${q}">${x}</a>`;
  return`<div class="xq-store-line muted" style="font-size:13px;margin:4px 0;text-align:center">${p==="both"?`<span>${t}</span>${a("ios",RV_NAME.ios)}${a("and",RV_NAME.and)}`:a(p,t)}</div>`}
