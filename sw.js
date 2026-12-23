// Service worker：
// 1) 離線快取：App、古譜、引擎存在手機裡；神經網路檔（48 MB）放在另一個快取，更新 App 時不用重新下載
// 2) 多執行緒：幫每個回應加上 COOP/COEP 標頭（WebAssembly 多執行緒需要「跨來源隔離」，GitHub Pages 自己不能設）
const VERSION="20261223-2239";
const APP_CACHE="xqlab-app-"+VERSION,ENGINE_CACHE="xqlab-engine";
const APP_FILES=["./","index.html","core.js","engine.js","local.js","varengine.js","varengine-worker.js","manifest.json","icon.svg","icon-180.png","icon-512.png","icon-512-mask.png","qrcode.min.js","jsQR.min.js","net.js","zh.js","opencc-cn2t.js","opencc-t2cn.js","bot3d.js","park3d.js","engine/pikafish.js","engine/pikafish.wasm",
  "data/books.json","data/shiqingyaqu.json","data/juzhongmi.json","data/meihuapu.json","data/kaiju.json","data/canju.json","data/xuyinchuan.json","data/big-books.json","data/quiz.json","data/terms.json","data/gmbios.json","three.min.js","map3d.js","GLTFLoader.mjs","three-shim.mjs","BufferGeometryUtils.mjs","data/park-legend.json","data/park-novel.json","data/preload.json"];   /* 意見回饋 422：3D 程式和故事也一起先存 */
/* 回饋 853（開發者 11/9：圖和大檔改由 Cloudflare 提供，網址不變）：
   data/、engine/ 的檔改去 Cloudflare Pages（CDN）拿，快取鍵照舊用原本的同源網址——舊玩家手機裡已經存的檔全部繼續有效，不會重下載。
   CDN 失敗（網路錯、10 秒沒回應、404、5xx、內容指紋對不上）就退回原本的 GitHub 網址；CDN_ON=false 就完全照舊走 GitHub。
   不轉 CDN：data/banlist.json（回饋 852，停權名單要即時，一律直接上網、不快取）、data/preload.json、data/big-books.json（內容指紋的正本，拿來檢查 CDN 上的檔是不是舊的）。
   網址上的 ?v=、?pre=1、?fresh= 不帶去 CDN（CDN 只認路徑）；要不要繞過瀏覽器快取照原本的 cache 模式（no-cache／no-store／reload），CDN 回應一律 max-age=0 要重新確認。
   preload.json／big-books.json 有記指紋的檔（圖、音效、特級大師對局、比賽對局），CDN 抓到的內容指紋不同就當作 CDN 還沒同步，改抓 GitHub。
   超過 20 MB 的檔在 CDN 上切成幾塊（tools/cdn-deploy.js）：讀 <檔名>.parts.json，照順序把各塊接成一個回應，Content-Type、Content-Length 照整檔。 */
const CDN_ON=true,CDN="https://xiangqi-cdn.pages.dev/";
const BASE=new URL("./",self.location.href).pathname,GH_ONLY=/^data\/(banlist|preload|big-books)\.json$/,SPLIT=/^(data\/(gmgames|tour-[\d-]+)\.json|engine\/pikafish\.nnue)$/;
let cdnDown=0,FP=null;const cdnBad=new Map(),cdnSlow=new Map();
const relOf=u=>u.pathname.startsWith(BASE)?u.pathname.slice(BASE.length):"";
/* Range（分段）請求照舊走 GitHub */
/* W304（12/2）：PR 預覽站（Cloudflare Pages 專案 xiangqi-pr-preview，網域 <分支或部署代號>.xiangqi-pr-preview.pages.dev）上，
   原本 data/、engine/ 一律先問 CDN（CDN 放的是正式站的檔）、APP_FILES 和程式先拿快取，PR 改的 data、模組在預覽站看不到；
   同一支 PR 再部署時 sw.js 版號沒變，舊快取也不會換掉。預覽站改成：一律先問預覽站自己（分支的真檔），預覽站沒有的（大檔只放 CDN）才問 CDN；
   不預先存快取、不讀快取；跨來源隔離標頭照舊加（電腦棋手要多執行緒）。只看網域，正式站（github.io）、App 內建頁面完全不受影響 */
const PREVIEW=/(^|\.)xiangqi-pr-preview\.pages\.dev$/.test(self.location.hostname);
const cdnAble=(rel,req)=>!PREVIEW&&CDN_ON&&/^(data|engine)\//.test(rel)&&!GH_ONLY.test(rel)&&!(req&&req.headers.has("range"));
const useCdn=(rel,req)=>cdnAble(rel,req)&&!cdnPing&&Date.now()>cdnDown&&Date.now()>(cdnBad.get(rel)||0);
const hex=async b=>[...new Uint8Array(await crypto.subtle.digest("SHA-1",b))].map(x=>x.toString(16).padStart(2,"0")).join("");
/* 內容指紋（檔案路徑 → sha1 前 8 碼）：讀這一版快取裡的 preload.json、big-books.json（都在 GitHub 上） */
function fpLoad(){return FP||(FP=(async()=>{const m=new Map();try{const c=await caches.open(APP_CACHE);
    const get=async u=>{const k=new URL(u,self.location.href).href,r=(await c.match(k))||(await fetch(k,{cache:"no-cache"}));return r.ok?r.json():null};
    const P=await get("data/preload.json");if(P)for(const x of[...(P.items||[]),...(P.big||[])])if(x[2])m.set(x[0],x[2]);
    const B=await get("data/big-books.json");if(Array.isArray(B))for(const g of B)if(g.h)m.set("data/"+g.key+".json",g.h)}catch(e){FP=null}return m})())}
/* 12/23 W521（場景底圖整張空白）：以前任何一個檔網路錯、逾時或 5xx 一次，cdnDown 就讓「所有」檔 2 分鐘不問 CDN；大圖只放 CDN，這 2 分鐘 GitHub 一定 404，CSS 背景圖也不會自己重抓。改成分兩層：
   cdnBad＝這一個檔 2 分鐘內先問 GitHub（別的檔照舊問 CDN）；cdnDown＝整個 CDN 不通，要另外探測過才算：抓失敗時用 HEAD 問一個小檔（4 秒；馬上失敗的隔 0.7 秒再問一次），有回應（不是 5xx）就是 CDN 還活著。
   同時只有一個探測在跑，大家等同一個結果；探測失敗後一小段時間（馬上失敗 1 秒、逾時 10 秒）直接當不通、不再探，所以 CDN 真的全掛時不會每張圖都等滿逾時。
   探測還沒有結果時，新的請求先問 GitHub（useCdn 看 cdnPing），GitHub 也沒有才等探測結果，不去陪著等滿逾時。
   cdnSlow＝1 分鐘內逾時的檔（中間只要有一個檔整個收完就清空）：滿 3 個不同的檔，小檔有回應也不算數，還要真的 GET 其中一個檔、4 秒內拿到內容才算活著 */
let cdnPing=null,cdnPingAt=0;
function cdnAlive(){if(cdnPing)return cdnPing;if(Date.now()<cdnPingAt)return Promise.resolve(false);
  const one=async f=>{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),4000);try{const r=await fetch(CDN+(f||"data/books.json"),{method:f?"GET":"HEAD",mode:"cors",credentials:"omit",cache:"no-store",signal:ac.signal});if(f&&r.body)await r.body.getReader().read();return r.status<500}catch(e){return ac.signal.aborted?null:false}finally{clearTimeout(t);ac.abort()}};
  const slow=()=>{for(const[k,v]of cdnSlow)if(Date.now()-v[1]>60000)cdnSlow.delete(k);return cdnSlow.size>=3?[...cdnSlow.values()].pop()[0]:null};
  return cdnPing=(async()=>{let ok=await one();if(ok===false){await new Promise(f=>setTimeout(f,700));ok=await one()}
    const f=ok&&slow();if(f){ok=await one(f);if(ok)cdnSlow.clear()}
    if(ok)cdnDown=0;else{cdnDown=Date.now()+120000;cdnPingAt=Date.now()+(ok===null?10000:1000)}cdnPing=null;return!!ok})()}
/* 記一次失敗：q.rel＝整檔的路徑、e＝錯誤（AbortError＝我們自己的逾時）、raw＝實際去要的路徑（切塊時是某一塊） */
function cdnFail(q,e,raw){q.bad=true;cdnBad.set(q.rel,Date.now()+120000);if(e&&e.name==="AbortError"){cdnSlow.delete(q.rel);cdnSlow.set(q.rel,[raw||q.rel,Date.now()])}cdnAlive()}
/* 跟 CDN 要一個檔：10 秒內沒有回應就放棄（之後傳到一半卡住，由呼叫的地方用 r.xqAbort() 中斷）；網路錯、逾時或 5xx 就記 cdnFail(q)（q.rel＝整檔的路徑、q.ms＝逾時）。回傳 Response（可能是 404）或 null */
async function cdnRaw(rel,mode,sig,q){if(sig&&sig.aborted)return null;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),q.ms||10000);if(sig)sig.addEventListener("abort",()=>ac.abort(),{once:true});
  try{const r=await fetch(CDN+rel,{mode:"cors",credentials:"omit",cache:mode==="no-store"||mode==="reload"?mode:"no-cache",signal:ac.signal});clearTimeout(t);r.xqAbort=()=>ac.abort();if(r.status>=500)cdnFail(q);return r}
  catch(e){clearTimeout(t);if(!(sig&&sig.aborted))cdnFail(q,e,rel);return null}}
/* 切塊的大檔：先拿到第一塊才回應（拿不到就退回 GitHub）；中途斷掉時回應會出錯，這個檔接下來 2 分鐘先走 GitHub */
async function cdnParts(rel,mode,sig,want,q){const m=await cdnRaw(rel+".parts.json",mode,sig,q);if(!m)return null;if(m.status===404)return undefined;if(!m.ok)return null;
  let P;try{P=await m.json()}catch(e){return null}if(!P||!Array.isArray(P.parts)||!P.parts.length||(want&&String(P.sha1).slice(0,want.length)!==want))return null;
  const dir=rel.slice(0,rel.lastIndexOf("/")+1),first=await cdnRaw(dir+P.parts[0].f,mode,sig,q);if(!first||!first.ok||!first.body)return null;
  let i=0,pg=0,off=false,cur=first,rd=first.body.getReader();
  /* 某一塊 30 秒都沒有新資料就中斷（回應出錯，這個檔接下來 2 分鐘先走 GitHub）；畫面自己取消的（請求的 signal，或讀到一半不要了＝cancel）不算 CDN 失敗 */
  const body=new ReadableStream({async pull(ctl){try{for(;;){const st=setTimeout(()=>cur.xqAbort(),30000);let x;try{x=await rd.read()}finally{clearTimeout(st)}if(off)return;const{done,value}=x;if(!done){pg+=value.byteLength;ctl.enqueue(value);return}
        if(pg!==P.parts[i].size)throw new Error("CDN 塊大小不對 "+P.parts[i].f);if(++i>=P.parts.length){cdnSlow.clear();ctl.close();return}
        const r=await cdnRaw(dir+P.parts[i].f,mode,sig,q);if(off){if(r)r.xqAbort();return}if(!r||!r.ok||!r.body)throw new Error("CDN 抓不到 "+P.parts[i].f);cur=r;rd=r.body.getReader();pg=0}}
      catch(err){if(!off&&!(sig&&sig.aborted))cdnFail(q,err,dir+P.parts[Math.min(i,P.parts.length-1)].f);ctl.error(err)}},cancel(){off=true;try{rd.cancel()}catch(err){}}});
  const ty=/json/.test(P.type)?"application/json; charset=utf-8":P.type||"application/octet-stream";
  return new Response(body,{status:200,headers:{"content-type":ty,"content-length":String(P.size),"x-xq-cdn":"parts"}})}
/* 收完整個回應；30 秒都沒有新資料就中斷（傳到一半卡住時改抓 GitHub） */
async function readAll(r){const rd=r.body.getReader(),cs=[];let n=0;for(;;){const st=setTimeout(()=>r.xqAbort(),30000);let x;try{x=await rd.read()}finally{clearTimeout(st)}if(x.done)break;cs.push(x.value);n+=x.value.byteLength}
  const out=new Uint8Array(n);let o=0;for(const c of cs){out.set(c,o);o+=c.byteLength}return out.buffer}
/* 從 CDN 拿 rel；拿不到或內容不對回傳 null（呼叫的地方就照原本的方式抓 GitHub）。一般檔整個收完才回應：Content-Length 是真正的大小（App 用它比對手機裡的檔），順便核對指紋 */
async function cdnGet(rel,url,mode,sig,onStale,q={rel}){try{const fr=url&&url.searchParams.get("fresh"),want=(await fpLoad()).get(rel)||(/^[0-9a-f]{8}$/.test(fr||"")?fr:null);
    if(SPLIT.test(rel)){const p=await cdnParts(rel,mode,sig,want,q);if(p!==undefined)return p}
    const r=await cdnRaw(rel,mode,sig,q);if(!r)return null;
    if(r.status===404&&!SPLIT.test(rel))return(await cdnParts(rel,mode,sig,want,q))||null;
    if(!r.ok)return null;
    const buf=await readAll(r);cdnSlow.clear();if(want&&(await hex(buf)).slice(0,want.length)!==want){if(onStale){const h0=new Headers(r.headers);h0.delete("content-encoding");h0.set("content-length",String(buf.byteLength));h0.set("x-xq-cdn","stale");onStale(new Response(buf,{status:200,statusText:"OK",headers:h0}))}return null}
    const h=new Headers(r.headers);h.delete("content-encoding");h.set("content-length",String(buf.byteLength));h.set("x-xq-cdn","1");
    return new Response(buf,{status:200,statusText:"OK",headers:h})}catch(e){if(!(sig&&sig.aborted))cdnFail(q,e);return null}}
/* 先試 CDN，不行就照原本的方式（gh）抓 */
/* 11/13 開發者截圖「青石園環景壞了」：preload.json 指紋過期（換了圖忘了更新）時，CDN 的檔被丟掉、改走 GitHub，但大圖只放 CDN，GitHub 拿不到就整張空白。
   改成：指紋不符時先把 CDN 那份留著；GitHub 拿得到就照舊用 GitHub 的（小檔用 git 更新的做法不變），GitHub 也拿不到才改用 CDN 那份 */
/* 12/23 W521：GitHub 也沒有（只放 CDN 的大圖），而且 CDN 這次是失敗或還沒問（不是明確 404）：確認 CDN 活著才再問一次（逾時縮成 5 秒），不通就馬上回 GitHub 的結果。GitHub 拿得到的檔、離線（GitHub 也連不上）照舊 */
async function viaCdn(req,rel,url,mode,gh){let st=null;const sig=req&&req.signal,q={rel,bad:cdnAble(rel,req)},ask=()=>cdnGet(rel,url,mode,sig,o=>{st=o},q);if(useCdn(rel,req)){q.bad=false;const r=await ask();if(r)return r}
  if(!st){const g=await gh();if(!q.bad||!g||g.ok||(sig&&sig.aborted)||!(await cdnAlive()))return g;q.ms=5000;return(await ask())||st||g}
  try{const g=await gh();if(g&&g.ok)return g}catch(e){}return st}
/* W304：預覽站的抓法——先問預覽站自己（頁面 no-store、其他 no-cache，不拿瀏覽器的舊檔）；拿到就用（分支的真檔）。
   拿不到（404、網路錯）而且是 data/、engine/（banlist、preload、big-books 除外、分段請求除外）才問 CDN：預覽站沒放的大檔（.gitignore 的 data、超過 25 MB 被刪的 pikafish.nnue）照樣拿得到。
   CDN 也沒有，就回預覽站原本的回應（404），網路錯回 503 */
async function pvGet(req,rel,url){let r=null;
  try{r=req.mode==="navigate"?await fetch(req.url,{cache:"no-store",credentials:"same-origin"}):await fetch(req,{cache:"no-cache"})}catch(e){r=null}
  if(r&&r.ok)return r;
  if(CDN_ON&&/^(data|engine)\//.test(rel)&&!GH_ONLY.test(rel)&&!req.headers.has("range")){let st=null;const c=await cdnGet(rel,url,"no-cache",req.signal,o=>{st=o});if(c)return c;if(st)return st}
  return r||new Response("離線中，找不到 "+url.pathname,{status:503,headers:{"content-type":"text/plain; charset=utf-8"}})}
// 安裝新版時一律從網路抓最新檔案（cache:"reload"），不要拿到瀏覽器裡的舊檔
/* 意見回饋 593：每存好一個檔就告訴畫面「第幾個／共幾個」，更新提示才能顯示進度；任何一個檔失敗就整個重來（跟 addAll 一樣） */
const updTell=m=>self.clients.matchAll({includeUncontrolled:true,type:"window"}).then(cs=>cs.forEach(c=>c.postMessage(m))).catch(()=>{});
self.addEventListener("install",e=>{if(PREVIEW){e.waitUntil(caches.open(APP_CACHE).then(()=>self.skipWaiting()));return}   /* W304：預覽站不預先存檔；只開一個空的同名快取，首頁「版本」（appVer 看快取名稱）照樣讀得到版號 */let got=0;const total=APP_FILES.length;updTell({xqUpd:[0,total,VERSION]});
  e.waitUntil(caches.open(APP_CACHE).then(c=>Promise.all(APP_FILES.map(u=>{const q=new Request(u,{cache:"reload"});
    return viaCdn(null,u,null,"reload",()=>fetch(q)).then(r=>{if(!r.ok)throw new Error(u+" "+r.status);return c.put(q,r)}).then(()=>updTell({xqUpd:[++got,total,VERSION]}))}))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("xqlab-app-")&&k!==APP_CACHE).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim()))});
// 回報實際接管頁面的版本，並允許網頁要求已等候的新版接管。
self.addEventListener("message",e=>{
  if(e.data?.xqActivate===true)e.waitUntil(self.skipWaiting());
  if(e.data?.xqGetVersion===true&&e.ports[0])e.ports[0].postMessage({xqVersion:VERSION});
});
// 加上跨來源隔離標頭
function isolate(res){
  if(!res||res.status===0||res.type==="opaque")return res;
  const h=new Headers(res.headers);
  h.set("Cross-Origin-Embedder-Policy","require-corp");h.set("Cross-Origin-Opener-Policy","same-origin");h.set("Cross-Origin-Resource-Policy","same-origin");
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h})}
self.addEventListener("fetch",e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==self.location.origin)return;
  if(url.pathname.endsWith("/sw.js"))return;   // 版本檔一律直接問網路，不能拿快取（不然永遠以為沒有新版）   // 連電腦的請求、外站一律不攔
  const rel=relOf(url);
  /* 回饋 852：停權名單一律直接上網（GitHub），不快取、不轉 CDN */
  if(rel==="data/banlist.json")return;
  /* 11/17：support.html、privacy.html（App Store Connect 的支援網址、隱私權政策網址；不帶 .html 的 /support、/privacy 也算）是獨立網頁，
     直接問網路，不能被下面「頁面一律給快取裡的 index.html」換成 App */
  if(/\/(support|privacy)(\.html)?\/?$/.test(url.pathname))return;
  /* 12/10 下載量 PDCA v4：每日殘局的獨立網頁（daily/ 目錄和 daily/日期.html，tools/daily-pages.js 產生）也一樣，直接問網路 */
  if(/^daily(\/(index\.html|\d{4}-\d{2}-\d{2}\.html)?)?$/.test(rel))return;
  const isNnue=url.pathname.endsWith("/pikafish.nnue"),isPage=req.mode==="navigate",isBig=/\/data\/gmgames\.json$/.test(url.pathname);
  // 比賽對局分包（20 多 MB）：App 下載後自己存在手機資料庫，這裡不再另存一份
  /* 回饋 853：照樣不存，但改從 CDN 拿（CDN 不通就退回 GitHub） */
  if(/\/data\/tour-[\d-]+\.json$/.test(url.pathname)){if(cdnAble(rel,req))e.respondWith(viaCdn(req,rel,url,req.cache,()=>fetch(req)).then(isolate));return}
  /* 意見回饋 605：開 App 預先下載的請求帶 ?pre=1，直接走網路（App 自己存進 xqlab-look），不要在這裡再存一次、也不用等整個檔存完才回應 */
  /* 回饋 853：照樣不存（App 自己存），但 data/、engine/ 改從 CDN 拿；CDN 不通就退回 GitHub */
  if(url.searchParams.has("pre")){if(cdnAble(rel,req))e.respondWith(viaCdn(req,rel,url,req.cache,()=>fetch(req)).then(isolate));return}
  /* 意見回饋 689：背景音樂（mp3）不經過 service worker，讓 iPhone 自己用分段下載（Range）直接跟網站要，避免轉手後播不出來 */
  if(/\/data\/bgm\/.+\.mp3$/.test(url.pathname))return;
  if(PREVIEW){e.respondWith(pvGet(req,rel,url).then(isolate));return}   /* W304：預覽站先問自己，沒有才問 CDN，不碰快取 */
  e.respondWith((async()=>{
    // 神經網路檔：有存就用存的；沒有就直接從網路拿（不在這裡邊下載邊存，48 MB 邊傳邊存容易中斷，改由 engine.js 下載完整後自己存）
    // 特級大師對局（33 MB）：存在不跟版本走的快取，發新版不用重新下載
    if(isBig){const c=await caches.open("xqlab-data"),hit=await c.match(req.url);if(hit)return isolate(hit);
      /* 回饋 853：CDN 拼好的整檔存進快取；中途斷掉（存不進去）就改抓 GitHub */
      if(useCdn(rel,req)){const r=await cdnGet(rel,url,"no-cache",req.signal);if(r)try{await c.put(req.url,r.clone());return isolate(r)}catch(err){}}
      const res=await viaCdn(req,rel,url,"no-cache",()=>fetch(req.url,{cache:"no-cache"}));if(res.ok)await c.put(req.url,res.clone());return isolate(res)}
    // 外觀圖（朝代棋盤、棋子、字形）：存在獨立快取，改版也不用重抓
    // 12/19 首頁畫風「寫實」：data/homemap-real/（跟 data/homemap/ 同檔名，07z hmDir）也進這個快取，切過去看過一次之後改版不用重抓
    if(/\/data\/(boards|pieces|glyphs|sfx|voice|qa|park|park3d|pika|pika2|path|inn|map|stonetable|treasure|legend|champ|stones|seat|pano|pieceset|journey|xs|people|icons|arenagate|parkgate|pset|map3d|levels|npc|loading|blind|actors|tripo_app|eramap|relics|lines|fonts|canju|qianqiu|shipmap|battles|yizhan|hubmap|homemap|homemap-real|lobbymap|setmap|libmap|tabink|feedback|campmap|canjumap|thememap|termsmap|todaymap|gmmap|cupmap|redomap|exammap|statmap|studymap|openmap|deskmap|rostermap|passmap|seasonbox|tabtube|gxground|guanxing|gxgate)\//.test(url.pathname)&&!url.searchParams.has("fresh")){const c=await caches.open("xqlab-look");
      /* 意見回饋 507：清單檔（tripo.json、xs.json、faces.json…）一律先抓網路上最新的，沒網路才用存的——之前 tripo.json 第一次存下來（只有 5 個角色）就永遠不更新，手機上大部分角色都退回 Q 版 */
      if(/\.json$/.test(url.pathname)){try{const res=await viaCdn(req,rel,url,"no-cache",()=>fetch(req.url,{cache:"no-cache"}));if(res.ok){await c.put(req.url,res.clone());return isolate(res)}}catch(err){}const old=await c.match(req.url);if(old)return isolate(old)}
      const hit=await c.match(req.url);if(hit)return isolate(hit);const res=await viaCdn(req,rel,url,"no-cache",()=>fetch(req.url,{cache:"no-cache"}));if(res.ok)await c.put(req.url,res.clone());return isolate(res)}
    if(isNnue){const c=await caches.open(ENGINE_CACHE),hit=await c.match(req.url);if(hit)return isolate(hit);return isolate(await viaCdn(req,rel,url,req.cache,()=>fetch(req)))}
    const c=await caches.open(APP_CACHE);
    // 頁面：用這一版快取裡的（跟 JS 檔同一版，不會新頁面配舊程式）；新版由 App 檢查更新後重新載入
    if(isPage){const hit=(await c.match("index.html"))||(await c.match("./"));if(hit)return isolate(hit);
      try{return isolate(await fetch(req.url,{cache:"no-store",credentials:"same-origin"}))}catch(err){return new Response("離線中",{status:503})}}
    const hit=await c.match(req,{ignoreSearch:true});if(hit)return isolate(hit);
    // 一般的 js／json 檔：抓到就存進這一版的快取（特級大師對局上面已經另外存了）
    try{const res=await viaCdn(req,rel,url,"no-cache",()=>fetch(req,{cache:"no-cache"}));if(res.ok&&url.pathname.match(/\.(m?js|json|svg|wasm)$/)&&!isBig)c.put(req,res.clone());return isolate(res)}
    catch(err){return new Response("離線中，找不到 "+url.pathname,{status:503,headers:{"content-type":"text/plain; charset=utf-8"}})}})())});
