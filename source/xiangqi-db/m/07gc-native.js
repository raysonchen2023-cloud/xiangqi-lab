/* ================= 🎮 原生 App：Game Center 成就與排行榜、今日茶單桌面小工具（11/17，story/上架原生App待辦.md 第 3、4 項）=================
   只在 iOS 原生 App 裡動（xqNat() 而且有 window.XQNative，由 xiangqi-ios/src/native-bridge.js 設）；網頁版這支檔整個不做事（不包函式、不掛事件、不碰存檔）。
   原生那邊：xiangqi-ios/native/ios/XQGameCenterPlugin.swift（外掛名 XQGameCenter）、XQWidgetDataPlugin.swift（XQWidgetData）、native/ios-widget/XQTodayWidget.swift（小工具）。
   ① 接線（gcnGlue）：native-bridge.js 沒有 XQNative.gc／XQNative.widget 時，這裡補上（都經 XQNative.plug 叫外掛；外掛沒裝、沒登入一律回 {ok:false}，不丟錯）。
      點小工具開 App：xqqianqiu://canju → #/canju（只認 GCN_LINKS 列的幾個）；App Store 活動「九九消寒圖」用 xqqianqiu://xiaohan。
   ② Game Center：開 App 載入完 4 秒後在背景問「登入了沒」（不跳登入畫面、不擋遊戲；玩家拒絕也照玩）。登入了就把存檔裡已有的進度全部補報一次（gcnReportAll），
      之後在下面這些時候重算、只報「比這次開 App 已報過的更多」的：存檔寫入 GCN_KEYS 裡的鍵（包一層 store.set）、換頁（hashchange）、回到前景。
      成就對應表 GCN_ACH（id 先用佔位 qianqiu.ach.*，App Store Connect 建好後只改 GCN_PRE 或個別 id）；每一項的 f(C) 回 0～100（多少件的成就回進度百分比）。
      C＝gcnCtx() 從既有的存檔鍵即時算，不新增任何存檔鍵：
        珍品  store "relics"＝{朝代:[珍品 id]}（07-legend.js relicDrop、07v relicSightDrop、07c cjRelic 等都寫這裡），稀有度看 data/relics/relics.json（relicsData()）；
             store "relicSolved"＝{珍品 id:{at,p}}（07c-canju.js 珍品藏局不看答案解開）；一朝 10 件都收到又都解開＝珍品冊朝代名變金色（relicBook 同一條件）。
        千秋印 07i2-seal.js 的 sealLitN()／sealGoldN()（從 shipLearn、xq_arenaStamps、battle*、yuRoute 即時算；鑄成金印時 sealGoldCheck 寫 store "sealGold"）。
        星門圍城 store "gsv"（07bhg-gatesiege.js gsvProg）：c[關].w>0 或 h[關].w>0＝破關（12/18 PA065：難度「難」記在 h）；章節照 GSV.CHP（序章 31～39、第一章 1～6、第二章 7～12）。
        一盞茶 store "cj".st（07c-canju.js）：best＝最長連續天數。修為 store "xp"、等級 xpInfo()（07-legend.js）。段位分 localStorage xq_cpuRate.pts（rankInfo()）。
      排行榜 GCN_LB：累積修為、段位分（Game Center 只留最高分）。
   ③ 今日茶單小工具：開 App、回到前景、茶單進度（store "cj"）變了，就把今天的節氣（tdTerm，07y5-todaymap.js）、茶單三題（cjToday，07c-canju.js）、
      完成幾題、連續天數，和節氣圖（首頁那一季的圖 data/homemap/home_<朝代_>季.webp，季節照 07w7-seasons.js SW7_HSEA）交給 XQNative.widget.setToday；內容沒變就不送。
   ④ 入口：千秋印譜（sealBook）、珍品冊（relicBook）最下面多一顆「🎮 Game Center 成就」（只有原生 App、外掛在才出現）。
   不收資料：這支檔不連網、不送任何東西到我們的伺服器（成就與分數只交給手機上的 Game Center，小工具資料只寫手機上的 App Group）。
   測試：xiangqi-lab/tools/test-gc-native-1117.js。前綴 gcn／GCN（11/17 grep 過沒撞名）。 */
const GCN_ON=true,GCN_LB_ON=false,GCN_PRE="qianqiu.ach.",GCN_LB_PRE="qianqiu.lb.",GCN_BOOT_MS=4000,GCN_KICK_MS=1500;
/* 成就對應表：k＝id 後半、pt＝Game Center 點數（全部加起來 ≤1000、每項 ≤100）、zh／en＝名稱、dzh／den＝說明、ev＝程式裡什麼時候會變（給人看的）、f(C)＝進度 0～100 */
const gcnPct=(n,N)=>N>0?Math.max(0,Math.min(100,Math.floor(n*100/N))):0;
const GCN_ACH=[
  {k:"relic_first",pt:10,zh:"初得珍品",en:"First Treasure",dzh:"收到第一件朝代珍品。",den:"Collect your first dynasty treasure.",ev:"store relics 第一次有東西（relicDrop／relicSightDrop／cjRelic…）",f:C=>C.rel>=1?100:0},
  {k:"relic_10",pt:20,zh:"珍品十件",en:"Ten Treasures",dzh:"收藏 10 件朝代珍品。",den:"Collect 10 dynasty treasures.",ev:"store relics 總件數",f:C=>gcnPct(C.rel,10)},
  {k:"relic_50",pt:40,zh:"珍品半百",en:"Fifty Treasures",dzh:"收藏 50 件朝代珍品。",den:"Collect 50 dynasty treasures.",ev:"store relics 總件數",f:C=>gcnPct(C.rel,50)},
  {k:"relic_all",pt:100,zh:"百寶齊全",en:"Every Treasure",dzh:"13 個朝代的 130 件珍品全部收齊。",den:"Collect all 130 treasures from the 13 dynasties.",ev:"store relics 總件數＝relics.json 全部",f:C=>gcnPct(C.rel,C.relN)},
  {k:"relic_legend",pt:30,zh:"傳說珍品",en:"A Legendary Find",dzh:"收到一件「傳說」等級的珍品。",den:"Find a treasure of Legendary rarity.",ev:"store relics 裡有 rarity＝legend 的",f:C=>C.relLeg>=1?100:0},
  {k:"relic_puzzle",pt:15,zh:"珍品藏局初解",en:"Hidden Puzzle Solved",dzh:"不看答案解開一局珍品藏局。",den:"Solve a treasure's hidden puzzle without viewing the answer.",ev:"store relicSolved 第一次有東西（07c-canju.js #/canju/z/）",f:C=>C.relSolved>=1?100:0},
  {k:"relic_era_gold",pt:60,zh:"一朝藏局全解",en:"A Dynasty Fully Solved",dzh:"一個朝代的 10 件珍品都收到、藏局也都解開。",den:"Collect all 10 treasures of one dynasty and solve every hidden puzzle.",ev:"珍品冊朝代名變金色的同一條件",f:C=>C.relEraGold>=1?100:0},
  {k:"seal_first",pt:10,zh:"千秋印初亮",en:"First Seal Edge",dzh:"千秋印亮起第一邊。",den:"Light the first edge of a Qianqiu seal.",ev:"sealLitN()≥1（棋理、擂台、古戰場、輿圖任一關）",f:C=>C.sealLit>=1?100:0},
  {k:"seal_gold",pt:30,zh:"鑄成金印",en:"First Gold Seal",dzh:"第一次鑄成金印。",den:"Forge your first gold seal.",ev:"sealGoldN()≥1（sealGoldCheck 寫 store sealGold）",f:C=>C.sealGold>=1?100:0},
  {k:"seal_gold_7",pt:60,zh:"金印七方",en:"Seven Gold Seals",dzh:"鑄成 7 方金印。",den:"Forge 7 gold seals.",ev:"sealGoldN()",f:C=>gcnPct(C.sealGold,7)},
  {k:"seal_master",pt:100,zh:"千秋印主",en:"Master of the Seals",dzh:"13 方千秋印都鑄成金印。",den:"Turn all 13 Qianqiu seals to gold.",ev:"sealGoldN()＝13（稱號「千秋印主」sealTitle）",f:C=>gcnPct(C.sealGold,C.sealN)},
  {k:"siege_prologue",pt:30,zh:"星槎序章結業",en:"Star Raft Graduate",dzh:"星門圍城：打贏序章全部 9 關。",den:"Star Gate Siege: win all 9 prologue stages.",ev:"store gsv.c 或 gsv.h [31～39].w>0（gsvResult、sg2End）",f:C=>gcnPct(C.sg[0][0],C.sg[0][1])},
  {k:"siege_ch1",pt:40,zh:"星門入侵",en:"Gate Invasion",dzh:"星門圍城：打贏易 5、中 1、中 6、中 7、中 8、難 3 這 6 關（原第一章；困難版打贏也算）。",den:"Star Gate Siege: win Easy 5, Medium 1, 6, 7, 8 and Hard 3 (the former Chapter 1; Hard-mode wins count).",ev:"store gsv.c 或 gsv.h [1～6].w>0（難度「難」記在 h）",f:C=>gcnPct(C.sg[1][0],C.sg[1][1])},
  {k:"siege_ch2",pt:50,zh:"俥路調度",en:"Chariot Maneuvers",dzh:"星門圍城：打贏易 1、易 2、易 8、中 4、難 7、難 8 這 6 關（原第二章；困難版打贏也算）。",den:"Star Gate Siege: win Easy 1, 2, 8, Medium 4 and Hard 7, 8 (the former Chapter 2; Hard-mode wins count).",ev:"store gsv.c 或 gsv.h [7～12].w>0（難度「難」記在 h）",f:C=>gcnPct(C.sg[2][0],C.sg[2][1])},
  {k:"tea_7",pt:20,zh:"七日茶香",en:"A Week of Tea",dzh:"一盞茶連續 7 天喝完今日茶單。",den:"Finish the daily tea menu 7 days in a row.",ev:"store cj.st.best（cjStreakHit）",f:C=>gcnPct(C.cjBest,7)},
  {k:"tea_30",pt:50,zh:"月月有茶",en:"A Month of Tea",dzh:"一盞茶連續 30 天喝完今日茶單。",den:"Finish the daily tea menu 30 days in a row.",ev:"store cj.st.best",f:C=>gcnPct(C.cjBest,30)},
  {k:"lv_10",pt:15,zh:"修為十級",en:"Level 10",dzh:"棋道修行升到 Lv 10。",den:"Reach cultivation level 10.",ev:"store xp → xpInfo().L（addXP）",f:C=>gcnPct(C.lv,10)},
  {k:"lv_50",pt:50,zh:"修為五十級",en:"Level 50",dzh:"棋道修行升到 Lv 50（棋豪）。",den:"Reach cultivation level 50.",ev:"store xp → xpInfo().L",f:C=>gcnPct(C.lv,50)}];
/* 排行榜：v(C)＝要送的分數（0＝不送） */
const GCN_LB=[
  {k:"xp",zh:"累積修為",en:"Total Cultivation",ev:"store xp（addXP）",v:C=>C.xp},
  {k:"rank",zh:"段位分",en:"Rank Points",ev:"localStorage xq_cpuRate.pts（晉級賽，local.js 寫）",v:C=>C.rank}];
/* 存檔寫入這些鍵時重算成就（"cj" 另外會更新小工具） */
const GCN_KEYS=new Set(["relics","relicSolved","sealGold","gsv","cj","xp","yuRoute","shipLearn","shipSolved","eraOpen","battleSeal","battleTitle","battleVol","battleVolY","battleGrand","battleVolLegacy","chd"]);
/* 12/12 App Store 活動「九九消寒圖」按「打開」只到首頁（iOS 沒有關聯網域，https 連結開不進 App）：加 xqqianqiu://xiaohan，
   活動的 deepLink 改成這個（App 要帶 --gc-widget 建，Info.plist 才有 xqqianqiu） */
const GCN_LINKS={"":"#/","home":"#/","canju":"#/canju","today":"#/today"};
GCN_LINKS.xiaohan="#/xiaohan";   /* 另起一行：iOS 原生金絲雀的壞樣本 webScheme 改上面那一行、行為鎖記的是整行，上面那行不動 */
/* 小工具的英文（跟 07i18n.js 同一套譯名） */
const GCN_TERM_EN={"小寒":"Minor Cold","大寒":"Major Cold","立春":"Start of Spring","雨水":"Rain Water","驚蟄":"Awakening of Insects","春分":"Spring Equinox","清明":"Clear and Bright","穀雨":"Grain Rain",
  "立夏":"Start of Summer","小滿":"Grain Buds","芒種":"Grain in Ear","夏至":"Summer Solstice","小暑":"Minor Heat","大暑":"Major Heat","立秋":"Start of Autumn","處暑":"End of Heat",
  "白露":"White Dew","秋分":"Autumn Equinox","寒露":"Cold Dew","霜降":"Frost's Descent","立冬":"Start of Winter","小雪":"Minor Snow","大雪":"Major Snow","冬至":"Winter Solstice"};
const GCN_SLOT={sip:["☕","一口","One sip"],cup:["🍵","一盞","One cup"],pot:["🫖","一壺","One pot"]};
const GCN_TYPE_EN={"一步定勝負":"One move decides","短殺":"Short mate","中殺":"Medium mate","大師收官":"Master finish","古譜校錯":"Old manual corrections"};
const GCN_LV_EN={"入門":"Beginner","初級":"Elementary","中級":"Intermediate","中高級":"Upper intermediate","高級":"Advanced"};
const GCN={inst:false,auth:false,done:{},lb:{},busy:false,again:false,kickT:0,wDirty:false,wLast:"",R:null,rAsk:false,link:null};

function gcnNat(){try{return GCN_ON&&typeof xqNat==="function"&&!!xqNat()&&!!window.XQNative&&typeof window.XQNative.plug==="function"}catch(e){return false}}
const gcnLang=()=>{try{return typeof i18nLang==="function"&&i18nLang()==="en"?"en":"zh"}catch(e){return"zh"}};
/* 12/12 開發者「盤查簡體支援是否 100%」：簡體模式下，送到原生那邊的字（小工具、每日提醒通知、分享）也轉簡體；OpenCC 還沒載好就照原字 */
const gcnCn=()=>{try{return gcnLang()!=="en"&&!!window.XQ_ZH&&XQ_ZH.mode()==="cn"}catch(e){return false}},gcnOut=t=>{try{return gcnCn()&&typeof t==="string"?XQ_ZH.cnText(t):t}catch(e){return t}};
const gcnId=a=>GCN_PRE+a.k,gcnLbId=b=>GCN_LB_PRE+b.k;

/* ---------- ① 接線 ---------- */
function gcnCall(name,m,o){const N=window.XQNative;try{if(!N||typeof N.plug!=="function"||(typeof N.has==="function"&&!N.has(name)))return Promise.resolve({ok:false,reason:"unavailable"});
    const P=N.plug(name);if(!P||typeof P[m]!=="function")return Promise.resolve({ok:false,reason:"unavailable"});
    return Promise.resolve(P[m](o||{})).then(r=>r||{ok:true},e=>({ok:false,reason:String((e&&(e.message||e.errorMessage))||e||"error")}))}catch(e){return Promise.resolve({ok:false,reason:"error"})}}
function gcnGlue(){const N=window.XQNative;if(!N)return;const has=n=>{try{return typeof N.has==="function"?!!N.has(n):!!N.plug(n)}catch(e){return false}};
  if(!N.gc)N.gc={available:()=>has("XQGameCenter"),
    authenticate:()=>gcnCall("XQGameCenter","authenticate",{}),
    reportAchievement:(id,p)=>gcnCall("XQGameCenter","reportAchievement",{id:String(id||""),percent:Math.max(0,Math.min(100,+p||0))}),
    submitScore:(lb,v)=>gcnCall("XQGameCenter","submitScore",{leaderboardId:String(lb||""),value:Math.max(0,Math.floor(+v||0))}),
    showDashboard:(view,lb)=>gcnCall("XQGameCenter","showDashboard",lb?{view:String(view||"dashboard"),leaderboardId:String(lb)}:{view:String(view||"dashboard")}),
    onAuth:cb=>{try{const P=has("XQGameCenter")&&N.plug("XQGameCenter");if(P&&typeof P.addListener==="function")P.addListener("authChange",st=>{try{cb(st||{})}catch(e){}})}catch(e){}}};
  if(!N.widget)N.widget={available:()=>has("XQWidgetData"),
    setToday:(json,img)=>gcnCall("XQWidgetData","setToday",{json:typeof json==="string"?json:JSON.stringify(json||{}),imagePath:String(img||"")})}}
const gcnGC=()=>{try{return window.XQNative&&window.XQNative.gc||null}catch(e){return null}};
const gcnWG=()=>{try{return window.XQNative&&window.XQNative.widget||null}catch(e){return null}};
/* 小工具網址 → 頁面（只認 GCN_LINKS） */
function gcnLinkHash(u){const m=/^xqqianqiu:\/\/([a-z]*)\/?(?:[?#].*)?$/i.exec(String(u||""));if(!m)return"";const k=m[1].toLowerCase();return Object.prototype.hasOwnProperty.call(GCN_LINKS,k)?GCN_LINKS[k]:""}
function gcnGoLink(u){const h=gcnLinkHash(u);if(!h)return"";GCN.link={h,t:Date.now()};const run=()=>{try{if(location.hash!==h)location.hash=h}catch(e){}};
  if(document.readyState==="complete")setTimeout(run,300);else addEventListener("load",()=>setTimeout(run,800));return h}
/* W334 驗收 P3：App 關著時點小工具，開頭畫面會蓋在上面，按「繼續」原本會 goHome 把 #/canju 洗掉。
   gcnGoLink 先把要去的頁記在 GCN.link（只放記憶體，不寫存檔：這支檔「不新增存檔鍵」）；冷啟動時開頭畫面跟小工具網址在同一次載入裡，
   所以開頭畫面的「繼續」「之後再選」用 gcnLinkTake 拿得到（拿了就清），2 分鐘內、而且是 GCN_LINKS 裡的頁才算 */
function gcnLinkTake(){const o=GCN.link;GCN.link=null;
  return o&&typeof o.h==="string"&&Date.now()-(+o.t||0)<120000&&Object.keys(GCN_LINKS).some(k=>GCN_LINKS[k]===o.h)?o.h:""}
function gcnLinks(){try{const A=window.XQNative.plug("App");if(A&&typeof A.addListener==="function")A.addListener("appUrlOpen",ev=>gcnGoLink(ev&&ev.url))}catch(e){}}

/* ---------- ② Game Center ---------- */
function gcnSiege(){const D=[[31,32,33,34,35,36,37,38,39],[1,2,3,4,5,6],[7,8,9,10,11,12]];let L=D;
  try{if(typeof GSV!=="undefined"&&GSV&&Array.isArray(GSV.CHP))L=[0,1,2].map(n=>{const c=GSV.CHP.find(x=>x.n===n);return c&&Array.isArray(c.lv)&&c.lv.length?c.lv:D[n]})}catch(e){}
  let P=null;try{P=store.get("gsv",null)}catch(e){}const mode=typeof GSV!=="undefined"&&GSV&&GSV.MODE?GSV.MODE:"gate-siege-v1";
  const ok=P&&typeof P==="object"&&P.mv===mode,c=ok&&P.c&&typeof P.c==="object"?P.c:{},h=ok&&P.h&&typeof P.h==="object"?P.h:{};
  /* 12/18 PA065：sg2End 把難度「難」的勝場記在 gsv.h（易、中記在 c），原本只數 c，用「難」打贏的關不算；改成 c、h 哪邊有勝場都算（跟解鎖下一關、星芒一樣） */
  return L.map(lv=>[lv.filter(k=>(c[k]&&c[k].w>0)||(h[k]&&h[k].w>0)).length,lv.length])}
function gcnCtx(){const C={rel:0,relN:130,relLeg:0,relSolved:0,relEraGold:0,sealLit:0,sealGold:0,sealN:13,lv:1,xp:0,cjBest:0,rank:0,sg:[[0,9],[0,6],[0,6]]};
  let M={},Z={};try{M=store.get("relics",{})||{};for(const e in M)C.rel+=Array.isArray(M[e])?M[e].length:0}catch(e){}
  try{Z=store.get("relicSolved",{})||{};C.relSolved=Object.keys(Z).length}catch(e){}
  const R=GCN.R;if(R&&typeof R==="object"){try{let n=0;for(const e of Object.keys(R)){const L=Array.isArray(R[e])?R[e]:[],h=Array.isArray(M[e])?M[e]:[];n+=L.length;
      C.relLeg+=L.filter(x=>x&&x.rarity==="legend"&&h.includes(x.id)).length;if(L.length&&L.every(x=>x&&Z[x.id]&&h.includes(x.id)))C.relEraGold++}if(n)C.relN=n}catch(e){}}
  try{if(typeof sealAll==="function"){const L=sealAll()||[];C.sealLit=L.reduce((a,S)=>a+(+S.n||0),0);C.sealGold=L.filter(S=>S&&S.gold).length;C.sealN=L.length||13}   /* 等於 sealLitN()／sealGoldN()，只算一次 */
    else{if(typeof sealLitN==="function")C.sealLit=+sealLitN()||0;if(typeof sealGoldN==="function")C.sealGold=+sealGoldN()||0}}catch(e){}
  try{C.xp=Math.max(0,+store.get("xp",0)||0);C.lv=typeof xpInfo==="function"?(+xpInfo(C.xp).L||1):1}catch(e){}
  try{const T=(store.get("cj",null)||{}).st||{};C.cjBest=Math.max(+T.best||0,+T.n||0)}catch(e){}
  try{C.rank=typeof rankInfo==="function"?Math.max(0,+rankInfo().p||0):Math.max(0,+((JSON.parse(localStorage.getItem("xq_cpuRate")||"null")||{}).pts)||0)}catch(e){}
  try{C.sg=gcnSiege()}catch(e){}
  return C}
/* 每一項成就現在的進度：[[id,百分比]]，只列 >0 的 */
function gcnEval(C){C=C||gcnCtx();const out=[];for(const a of GCN_ACH){let p=0;try{p=Math.max(0,Math.min(100,Math.floor(+a.f(C)||0)))}catch(e){p=0}if(p>0)out.push([gcnId(a),p])}return out}
/* 稀有度、一朝全解要 relics.json：第一次用到時讀（安裝包裡的本機檔），讀好再算一次 */
function gcnRelicData(){if(GCN.R||GCN.rAsk||typeof relicsData!=="function")return;GCN.rAsk=true;
  try{Promise.resolve(relicsData()).then(R=>{GCN.R=R&&typeof R==="object"?R:{};gcnKick()},()=>{})}catch(e){}}
/* 補報＋新進度：只報比這次開 App 已報過的更多的（同一項已經 100％ 的，原生那邊也會跳過，不會一直跳橫幅） */
function gcnKid(){try{return typeof fmKid==="function"&&!!fmKid()}catch(e){return false}}   /* 兒童模式：不回報成就（E 第 19 輪 N2，跟家長說明「一次關掉所有資料上傳」一致） */
async function gcnReportAll(){const G=gcnGC();if(!gcnNat()||!G||!GCN.auth||gcnKid())return 0;if(GCN.busy){GCN.again=true;return 0}GCN.busy=true;let n=0;
  try{gcnRelicData();const C=gcnCtx();
    for(const[id,p]of gcnEval(C)){if(p<=(GCN.done[id]||0))continue;let r=null;try{r=await G.reportAchievement(id,p)}catch(e){r=null}
      if(r&&r.ok){GCN.done[id]=p;n++}else if(r&&r.reason==="notAuthenticated"){GCN.auth=false;break}}
    if(GCN_LB_ON&&GCN.auth)for(const b of GCN_LB){let v=0;try{v=Math.floor(+b.v(C)||0)}catch(e){}const id=gcnLbId(b);if(v<=0||v<=(GCN.lb[id]||0))continue;
      let r=null;try{r=await G.submitScore(id,v)}catch(e){r=null}if(r&&r.ok){GCN.lb[id]=v;n++}}}
  finally{GCN.busy=false}
  if(GCN.again){GCN.again=false;gcnKick()}return n}
function gcnAuth(){const G=gcnGC();if(!gcnNat()||!G||gcnKid())return Promise.resolve(false);   /* E 第 20 輪 N20-5：兒童模式不登入 Game Center（登入畫面、儀表板有社交功能） */
  return Promise.resolve(G.authenticate()).then(r=>{GCN.auth=!!(r&&(r.authenticated||r.ok));if(GCN.auth)gcnKick();return GCN.auth},()=>false)}
function gcnRun(){gcnReportAll();if(GCN.wDirty){GCN.wDirty=false;gcnWidgetPush()}}
function gcnKick(k){if(!GCN.inst)return;if(k==="cj")GCN.wDirty=true;clearTimeout(GCN.kickT);GCN.kickT=setTimeout(gcnRun,GCN_KICK_MS)}
/* 包一層 store.set：寫到 GCN_KEYS 的鍵就排一次重算（原本的寫入照舊、先做） */
function gcnHookStore(){if(GCN.hooked||typeof store!=="object"||!store||typeof store.set!=="function")return;GCN.hooked=true;const s0=store.set;
  store.set=function(k){const r=s0.apply(this,arguments);try{if(GCN_KEYS.has(k))gcnKick(k)}catch(e){}try{if(k==="fmCfg")setTimeout(gcnFmChanged,0)}catch(e){}return r}}
/* 11/17 iMac 測試員 V P3-4：在設定頁改禁玩時間、每日提醒被改排時，設定頁本身沒有提示（要到每日同題頁才看得到）→ 改排了就當場 toast 一句 */
function gcnFmChanged(){try{const p=gcnDqFix();if(p&&typeof p.then==="function")p.then(t=>{if(t&&typeof toast==="function")toast(gcnLang()==="en"?"🔔 Daily reminder moved to "+t:"🔔 每日提醒已改到 "+t)}).catch(()=>{})}catch(e){}try{if(gcnKid()){const x=document.querySelector("#gcnBtn");if(x&&x.remove)x.remove()}else if(!GCN.auth)gcnAuth()}catch(e){}}

/* ---------- ③ 今日茶單小工具 ---------- */
function gcnTermImg(t){const sea=(typeof SW7_HSEA!=="undefined"&&SW7_HSEA&&SW7_HSEA[t])||"spring";let pre="";
  try{if(typeof hbIsCl==="function"&&hbIsCl())pre="classic_";else if(typeof sw7HomeEra==="function")pre=sw7HomeEra()?sw7HomeEra()+"_":""}catch(e){pre=""}
  return hmDir()+"home_"+pre+sea+".webp"}   /* 12/19 首頁畫風：小工具的節氣圖跟首頁同一種畫風（07z hmDir） */
async function gcnWidgetData(){const term=(()=>{try{return typeof tdTerm==="function"?tdTerm(new Date()):""}catch(e){return""}})();
  const o={v:1,day:"",lang:gcnCn()?"cn":gcnLang(),termZh:gcnOut(term),termEn:GCN_TERM_EN[term]||term,items:[],doneN:0,streak:0};
  try{o.day=typeof cjDay==="function"?cjDay():""}catch(e){}
  try{if(typeof cjData==="function"&&typeof cjState==="function"){const D=await cjData(),S=cjState();
      const L=S.day===o.day&&Array.isArray(S.list)&&S.list.length?S.list:(typeof cjToday==="function"?cjToday(D,S):[]);
      o.items=(L||[]).slice(0,3).map(x=>{const P=(D&&D.byId&&D.byId[x.id])||{},s=GCN_SLOT[x.slot]||["🍵",String(x.slot||""),String(x.slot||"")],t=String(P.t||"");let lv="";
        try{lv=P.d!=null&&typeof cjLv==="function"?String(cjLv(P.d)||""):""}catch(e){lv=""}
        return{ic:s[0],zh:gcnOut(s[1]+(t?"・"+t:"")+(lv?"・"+lv:"")),en:s[2]+(t?" · "+(GCN_TYPE_EN[t]||t):"")+(lv?" · "+(GCN_LV_EN[lv]||lv):""),done:x.st==="done"||x.st==="skip"}});
      o.doneN=o.items.filter(x=>x.done).length;try{o.streak=typeof cjStreakNow==="function"?(cjStreakNow(S).n|0):0}catch(e){}}}catch(e){}
  return o}
async function gcnWidgetPush(force){const W=gcnWG();if(!gcnNat()||!W||typeof W.setToday!=="function")return null;let o;try{o=await gcnWidgetData()}catch(e){return null}
  const img=gcnTermImg(o.termZh),js=JSON.stringify(o),key=js+"|"+img;if(!force&&key===GCN.wLast)return null;
  let r=null;try{r=await W.setToday(js,img)}catch(e){r=null}if(r&&r.ok)GCN.wLast=key;return r}

/* ---------- ④ 入口：千秋印譜、珍品冊最下面 ---------- */
function gcnSheetBtn(){try{const b=document.querySelector("#sheet .sh-b"),G=gcnGC();if(gcnKid()||!b||b.querySelector("#gcnBtn")||!G||(typeof G.available==="function"&&!G.available()))return;
    const en=gcnLang()==="en",x=document.createElement("button");x.type="button";x.className="btn ghost";x.id="gcnBtn";x.style.cssText="width:100%;margin-top:8px";
    x.textContent=en?"🎮 Game Center achievements":"🎮 Game Center 成就";
    x.onclick=()=>{Promise.resolve(G.showDashboard("achievements")).then(r=>{if(!r||!r.ok){try{toast(en?"Game Center isn't available. Sign in under Settings → Game Center.":"Game Center 現在用不了：可以到 iPhone「設定 → Game Center」登入")}catch(e){}}})};
    b.append(x)}catch(e){}}
function gcnWrapUI(){try{if(typeof sealBook==="function"){const f0=sealBook;sealBook=function(){const r=f0.apply(this,arguments);setTimeout(gcnSheetBtn,0);return r}}}catch(e){}
  try{if(typeof relicBook==="function"){const f1=relicBook;relicBook=function(){const r=f1.apply(this,arguments);Promise.resolve(r).then(()=>setTimeout(gcnSheetBtn,0),()=>{});return r}}}catch(e){}}

/* ---------- 上架原生 App 待辦 N3：鑄成金印的觸覺回饋（11/17） ---------- */
const GCN_GOLD_BUZZ=[40,60,40,60,160];
function gcnGoldBuzz(){try{if(typeof hapOn==="function"&&!hapOn())return false;if(typeof navigator==="undefined"||typeof navigator.vibrate!=="function")return false;navigator.vibrate(GCN_GOLD_BUZZ.slice());return true}catch(e){return false}}
function gcnWrapGold(){try{if(typeof sealGoldCheck!=="function"||sealGoldCheck.__gcn)return;const f0=sealGoldCheck;sealGoldCheck=function(o){const r=f0.apply(this,arguments);try{if(Array.isArray(r)&&r.length&&o&&o.fx)gcnGoldBuzz()}catch(e){}return r};sealGoldCheck.__gcn=1}catch(e){}}

/* ---------- 上架原生 App 待辦 N4：每日同題提醒開關（11/17；原生 XQNative.daily 早就有，缺開關） ---------- */
const GCN_DQ_DEF={on:false,h:19,m:30};   /* 不新增存檔鍵：狀態一律看系統裡排定的通知 */
function gcnDqApi(){try{return window.XQNative&&XQNative.daily&&typeof XQNative.daily.enable==="function"?XQNative.daily:null}catch(e){return null}}
function gcnDqOf(st){const S=Object.assign({},GCN_DQ_DEF);try{const on=st&&st.schedule&&st.schedule.on;if(st&&st.on){S.on=true;if(on){S.h=Math.max(0,Math.min(23,on.hour|0));S.m=Math.max(0,Math.min(59,on.minute|0))}}}catch(e){}return S}
function gcnDqCard(){try{const D=gcnDqApi(),v=document.getElementById("view");if(!D||!v||v.querySelector("#gcnDq")||!/^#\/daily(\/|$)/.test(location.hash||""))return;
  const box=document.createElement("div");box.id="gcnDq";box.className="card";box.setAttribute("data-noi18n","");box.style.cssText="margin:10px 12px calc(14px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:10px;flex-wrap:wrap";   /* E 第 19 輪 P3-1：讓開 Home 指示條 */v.append(box);
  gcnDqFix().then(moved=>Promise.resolve(typeof D.status==="function"?D.status():null).then(st=>gcnDqPaint(box,D,gcnDqOf(st),moved),()=>gcnDqPaint(box,D,gcnDqOf(null),moved)))}catch(e){}}
/* 提醒時間不能落在家長的禁玩時段（E 第 19 輪 N3）：晚上「幾點以後不能玩」late、兒童模式「提醒早點睡」night 以後，以及早上 FM_WAKE 點以前 */
function gcnDqEnd(){let end=23*60;try{if(typeof fmCfg==="function"){const c=fmCfg(),mn=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||"");return m?(+m[1])*60+(+m[2]):null};const a=mn(c.late),b=c.kid?mn(c.night):null;for(const x of[a,b])if(x!=null&&x>0)end=Math.min(end,x)}}catch(e){}return end}
function gcnDqWake(){try{return typeof FM_WAKE==="number"?FM_WAKE*60:360}catch(e){return 360}}
function gcnDqOpts(){const pad=n=>String(n).padStart(2,"0"),o=[],end=gcnDqEnd(),wake=gcnDqWake();for(let h=6;h<=22;h++)for(const m of [0,30]){const t=h*60+m;if(t>=wake&&t<end)o.push(pad(h)+":"+pad(m))}
  if(!o.length)o.push(pad(Math.floor(wake/60))+":"+pad(wake%60));return o}
/* 已排好的提醒落在禁玩時段（家長事後改了時間、或舊版排的）：改排到還允許的最後一格；回傳改成的「hh:mm」，沒改回傳 ""（E 第 20 輪 N20-4）。開機、改設定同時觸發時排隊一個一個查（GCN.dqP），不會重複排 */
function gcnDqFix(){const D=gcnDqApi();if(!gcnNat()||!D||typeof D.status!=="function")return Promise.resolve("");
  return GCN.dqP=(GCN.dqP||Promise.resolve()).catch(()=>{}).then(()=>D.status()).then(st=>{const S=gcnDqOf(st),pad=n=>String(n).padStart(2,"0"),O=gcnDqOpts();if(!S.on||O.includes(pad(S.h)+":"+pad(S.m)))return"";
    const t=O[O.length-1],[h,m]=t.split(":").map(Number);return Promise.resolve(D.enable(h,m)).then(r=>{if(!(r&&r.ok))return"";if(gcnLang()==="en")gcnDqEn(h,m);else if(gcnCn())gcnDqCn(h,m);GCN.dqMoved=t;return t})}).catch(()=>"")}
function gcnDqPaint(box,D,S,moved){try{if(!moved&&S.on&&GCN.dqMoved)moved=GCN.dqMoved;   /* E 第 21 輪 R21-1：改排過就一直寫「已改到」，直到有人動了提醒 */
  const en=gcnLang()==="en",pad=n=>String(n).padStart(2,"0"),opts=gcnDqOpts();
  let cur=pad(S.h)+":"+pad(S.m);const bad=!opts.includes(cur);if(bad)cur=opts[opts.length-1];
  box.innerHTML=`<label style="display:flex;align-items:center;gap:8px;min-height:44px;flex:1 1 200px"><input type="checkbox" id="gcnDqOn" ${S.on?"checked":""} style="width:22px;height:22px"><span>${en?"🔔 Remind me about the Daily Puzzle":"🔔 每天提醒我做每日同題"}</span></label><select id="gcnDqT" style="min-height:44px;height:44px;min-width:96px;padding:0 8px;font-size:16px" aria-label="${en?"Reminder time":"提醒時間"}">${opts.map(t=>`<option value="${t}"${t===cur?" selected":""}>${t}</option>`).join("")}</select>${S.on&&(bad||moved)?`<p style="flex-basis:100%;margin:0;font-size:13px;color:#b03a2e">${moved?(en?"The reminder fell in the parental rest hours, so it was moved to "+moved+".":"提醒時間落在家長設定的休息時段，已改到 "+moved+"。"):(en?"The current reminder time falls in the parental rest hours. Pick an earlier time.":"現在的提醒時間落在家長設定的休息時段，請改早一點。")}</p>`:""}`;
  const cb=box.querySelector("#gcnDqOn"),sel=box.querySelector("#gcnDqT");
  const apply=()=>{GCN.dqMoved="";try{const pm=box.querySelector("p");if(pm&&typeof pm.remove==="function")pm.remove()}catch(e){}   /* E 第 22 輪 R22-1：動了提醒就當場拿掉「已改到」那行，不用離開再回來 */
    const on=cb.checked,[h,m]=sel.value.split(":").map(Number);
    Promise.resolve(on?D.enable(h,m):D.disable()).then(r=>{if(on&&!(r&&r.ok)){cb.checked=false;try{toast(en?"Notifications are off for this app. Turn them on in the Settings app → Notifications.":String((r&&r.why)||"沒有通知權限，可到「設定」App → 通知 打開").replace(/iPhone ?設定/g,"「設定」App"))   /* 11/17 iMac G P3-4：iPad（含相容模式）也會跑，不寫死 iPhone */}catch(e){}return}
      if(on){if(en)gcnDqEn(h,m);else if(gcnCn())gcnDqCn(h,m);try{toast(en?"Reminder set for "+pad(h)+":"+pad(m)+" every day":"每天 "+pad(h)+":"+pad(m)+" 提醒你")}catch(e){}}},()=>{cb.checked=false})};
  cb.onchange=apply;sel.onchange=()=>{if(cb.checked)apply()}}catch(e){}}
/* 英文介面：bridge 排的通知內容寫死中文，排好之後用同一個 id（1001）重排一次英文內容（E 第 19 輪 P3-2） */
function gcnDqEn(h,m){try{const N=window.XQNative.plug("LocalNotifications");if(!N||typeof N.schedule!=="function")return;Promise.resolve(N.cancel({notifications:[{id:1001}]})).catch(()=>{}).then(()=>N.schedule({notifications:[{id:1001,title:"Xiangqi Qianqiu · Daily Puzzle",body:"Today's puzzles are ready. Pick a sip, a cup or a pot and solve them!",schedule:{on:{hour:h,minute:m},allowWhileIdle:true},extra:{hash:"#/daily"}}]})).catch(()=>{})}catch(e){}}
/* 簡體模式：同一個 id（1001）重排簡體內容（橋接排的是繁體）；OpenCC 沒載好轉不出來就不重排 */
function gcnDqCn(h,m){try{const N=window.XQNative.plug("LocalNotifications");if(!N||typeof N.schedule!=="function")return;const t0="象棋千秋・每日同題",b0="今天的題目出來了，挑一口、一盞或一壺來解吧。",t=gcnOut(t0),b=gcnOut(b0);if(t===t0&&b===b0)return;
  Promise.resolve(N.cancel({notifications:[{id:1001}]})).catch(()=>{}).then(()=>N.schedule({notifications:[{id:1001,title:t,body:b,schedule:{on:{hour:h,minute:m},allowWhileIdle:true},extra:{hash:"#/daily"}}]})).catch(()=>{})}catch(e){}}
function gcnWrapDaily(){try{if(typeof DailyPage!=="function"||DailyPage.__gcn)return;const f0=DailyPage;DailyPage=function(){const r=f0.apply(this,arguments);setTimeout(gcnDqCard,0);setTimeout(gcnDqCard,600);return r};DailyPage.__gcn=1}catch(e){}}

/* ---------- 開機 ---------- */
function gcnInstall(){if(GCN.inst)return false;GCN.inst=true;gcnGlue();gcnHookStore();gcnWrapUI();gcnLinks();gcnWrapGold();gcnWrapDaily();
  const G=gcnGC();try{if(G&&typeof G.onAuth==="function")G.onAuth(st=>{GCN.auth=!!(st&&st.authenticated);if(GCN.auth)gcnKick()})}catch(e){}
  addEventListener("hashchange",()=>gcnKick());
  addEventListener("xq-native-resume",()=>{gcnAuth();gcnWidgetPush();gcnDqFix()});
  const go=()=>setTimeout(()=>{gcnAuth();gcnWidgetPush();gcnDqFix()},GCN_BOOT_MS);
  if(document.readyState==="complete")go();else addEventListener("load",go);return true}
if(gcnNat())gcnInstall();

/* ---------- 11/17 iMac 測試員 G-4（準則 5.1.1、2.3）：文件裡的 Game Center、桌面小工具，只在這個建置真的有那個外掛時才寫 ----------
   隱私、家長文件（data/docs/privacy.md、family.md）第 13 項等處用兩種註解標記包起來：gc-only（Game Center，外掛 XQGameCenter）、widget-only（今日茶單小工具，外掛 XQWidgetData）；
   原生 App 而且 XQNative.has(外掛) 才留，沒有就整段拿掉（Apple 帳號還沒通過、沒裝 --gc-widget 的建置就不會寫成有這兩個功能）。網頁版本來就看不到（包在 app-only 裡）。
   做法：包一層 05-settings 的 xqDocVar（文件顯示前都經過它），先處理這兩種標記，再交給原本的 web-only／app-only；標記獨佔一行時連那一行一起拿掉（跟 xqDocVar 同一套） */
function gcnHasPlug(n){try{const N=window.XQNative;return!!(gcnNat()&&N&&typeof N.has==="function"&&N.has(n))}catch(e){return false}}
function gcnDocFeat(t,keep){keep=keep||{gc:gcnHasPlug("XQGameCenter"),widget:gcnHasPlug("XQWidgetData")};const out=[];let sk=0;
  for(const l of String(t==null?"":t).split("\n")){const M=/<!--(\/?)(gc|widget)-only-->/g;let r="",i=0,m,had=false;
    while((m=M.exec(l))){had=true;if(!sk)r+=l.slice(i,m.index);i=m.index+m[0].length;if(!keep[m[2]])sk=Math.max(0,sk+(m[1]?-1:1))}
    if(!sk)r+=l.slice(i);if(had){if(r.trim())out.push(r)}else if(!sk)out.push(l)}
  return out.join("\n")}
/* 11/17 iMac 測試員 I P1-3（準則 2.1、2.3）：App 裡顯示的說明文件（棋規與裁決、已知限制、畫面證據、素材與授權…，網頁版、原生版都一樣）藏起開發用內容——
   測試檔名（test-*.js）和「主要自動測試／相關測試／測試：」那幾行、跑測試的紀錄行、原始碼檔名與行號（m/07xx.js、xxx.js:123）、「沒有真人試玩」這類驗證狀態。
   正本 md 不動（GitHub 上的原文照舊給要查的人看）；App 內顯示前經過 xqDocClean */
const XQDOC_DROP=[/^\s*(?:[-*]\s+)?(?:\*\*)?(?:主要自動測試|相關測試|裁判測試局例|純函式的測試|自動測試|測試)(?:（[^）]*）)?(?:\*\*)?\s*[:：]/,/^\s*[-*]\s+\d{1,2}\/\d{1,2}\s*跑[:：]/,/^\s*[-*]\s+\*\*沒有真人試玩\*\*/,/^\s*[-*]\s+\*\*程式[:：]\*\*/,/〔原始碼〕/,/^\s*[-*]\s+規則核心[:：]\s*`/,/^\s*`?(?:node\s+--test\s+)?xiangqi-lab\/tools\/test-[\w-]+\.js`?\s*逐一驗證[:：]?\s*$/,/~~[^~\n]+~~/];   /* 11/18 iMac R P1：~~刪除線~~（做完、劃掉的待辦）App 的說明文件不會畫刪除線，原樣露出兩個波浪號 → 整行不顯示 */
/* 11/17 測試員 D Y7：說明文件只有中文正本（設計如此）。英文介面打開時，標題下面先一句英文說明，不讓人以為翻譯壞了 */
function xqDocEnNote(t){try{if(!(typeof i18nLang==="function"&&i18nLang()==="en"))return t;const N="> This document is available in Chinese only. The rest of the app is in English; questions are welcome via Feedback.\n\n";
  t=String(t||"");if(/^\s*#/.test(t)){const i=t.indexOf("\n");return i<0?t+"\n\n"+N:t.slice(0,i+1)+"\n"+N+t.slice(i+1)}return N+t}catch(e){return t}}
function xqDocClean(t){try{const out=[];for(const l of String(t||"").split("\n")){if(XQDOC_DROP.some(r=>r.test(l)))continue;
    let x=l.replace(/\*\*[^*\n]*沒有真人試玩[^*\n]*\*\*/g,"").replace(/[，、；]?[^，。；\n]*沒有真人試玩[^，。；\n]*[。]?/g,"")
      .replace(/[；;，,]?\s*測試\s*`[^`\n]+`(?:（[^）\n]*）)?(?:\s*[、，]\s*`[^`\n]+`(?:（[^）\n]*）)?)*/g,"")
      .replace(/(?:程式|關卡資料在|判斷規則寫在)\s*`[^`\n]+\.js`(?:（[^）\n]*）)?\s*[，、；]?/g,"")
      .replace(/`[^`\n]*\.js` 的\s*/g,"").replace(/（第\s*\d+\s*行起?）/g,"").replace(/第\s*\d+\s*行起?[，、]?\s*/g,"")
      .replace(/（[^（）\n]*`[^`\n]*\.js(?::\d+)?`[^（）\n]*）/g,"")
      .replace(/`(?:node\s+--test\s+)?[^`\n]*\.js(?::\d+)?`(?:（[^）\n]*項）)?/g,"")
      .replace(/`[^`\n]*\.(?:css|html)(?::\d+)?`/g,"").replace(/\b[\w./-]+\.(?:css|html):\d+/g,"").replace(/（[^（）\n]*真人測試[^（）\n]*）/g,"").replace(/(?:不改\s*)?\bm\.html\s*[：:]\s*/g,"")   /* 11/17 測試員 D Y7：a11y 的「m.css:行號」、音效設計的「（給真人測試用，還沒做過）」、i18n 的「m.html：…」 */
      .replace(/\b[\w./-]+\.js:\d+/g,"").replace(/\btest-[\w-]+\.js\b/g,"")
      .replace(/(?:\s*[、，；])+(?=\s*[。；|]|\s*$)/g,"").replace(/^(\s*[-*]\s+)[、，；]\s*/,"$1").replace(/（\s*）/g,"").replace(/\*\*【程式已實作】\*\*\s*\|/g,"**【程式已實作】** |").replace(/[ 　]{2,}/g," ").replace(/。{2,}/g,"。").replace(/待開發者確認/g,"資料補齊中");   /* I P1-4：「待開發者確認」不在 App 裡出現（素材與授權頁的正本已改寫；其他文件的殘留在這裡換成中性說法） */
    if(x!==l)x=xqDocTidy(x);   /* 11/18 第 33 輪 N33-5：拿掉檔名後留下的「、、」「（、」「、 等」「的 （」「- ：」整理通順（只動被拿過字的那一行）；11/18 測試員驗 1545（P3）：驗證紀錄 139 行「跳過（；沒有 …）」——括號開頭的「；」也收掉 */
    if(l.trim()&&!/^\s*```/.test(l)&&!x.replace(/[\s\-*|、，。；：:`]/g,""))continue;out.push(x)}return out.join("\n")}catch(e){return t}}
function xqDocTidy(x){return String(x).replace(/、(?:\s*、)+/g,"、").replace(/、\s*（[^（）\n]*）(?=\s*(?:、|等))/g,"").replace(/([㐀-鿿])\s+、\s*(?=[㐀-鿿])/g,"$1").replace(/([㐀-鿿])\s+(?=[㐀-鿿])/g,"$1").replace(/([（(：:|])\s*[、，；;]\s*/g,"$1").replace(/\s*、\s*(?=[）)]|等)/g,"").replace(/\s*的\s*(?=（|[，。；]|$)/g,"").replace(/，(?:\s*，)+/g,"，")
  .replace(/^(\s*[-*]\s+)[：:]\s*/,"$1").replace(/(\S)\s+([，。、；：）])/g,"$1$2").replace(/（\s*）/g,"").replace(/[ 　]{2,}/g," ")}
try{if(typeof xqDocVar==="function"&&!xqDocVar.__gcn){const f0=xqDocVar;xqDocVar=function(t,nat){return xqDocEnNote(f0(xqDocClean(gcnDocFeat(t)),nat))};xqDocVar.__gcn=1}}catch(e){}
/* 12/10 送審前大盤查（建置 15，iPad、英文）：審查員打開「聯絡與支援」「隱私」，內文全是中文。玩家和審查員最常開的四份，英文介面直接給英文內容（05-settings xqDocSheet 叫 xqDocEn）；其他文件照舊中文正本加一句英文說明。
   內容照 data/docs 同名正本和 privacy.html 英文版寫；正本改了做法，這裡要一起改 */
const XQDOC_EN={"support": "Xiangqi Qianqiu is a free xiangqi (Chinese chess) app made by one developer, Hung-Sheng Chen. No ads, no in-app purchases.\n\n## Contact email\n\n**{mail}**\n\n- Write in with problems, suggestions, licensing or privacy questions. Replies may take a few days; for urgent issues such as the app not opening or a lost save, put \"Urgent\" in the subject.\n- Please include the app version (Settings → About), your device model, the screen you were on and what you did before the problem. Screenshots help.\n- The fastest way is \"Report a problem\" on the home screen, or \"Feedback\" in Settings.\n\n## Delete your account\n\n- Tap \"☁ Account · Delete account\" on the title screen. On the home screen, tap \"Menu\" (the fan icon) at the top right, then \"☁ Account\" (\"☁ Sign in\" while signed out).\n- Tap \"Delete account\" → \"Continue\" → \"Delete account\". Your account and cloud save are deleted right away. If you have used Clubs, your club titles, recommendations and block list are deleted too. Progress on this device stays, and you become a guest.\n- Signed out? Sign in to that account first, then delete it in the same place.\n- Own a club? Hand it over or close it first. Otherwise its other members have 30 days to take over.\n\n## Delete other data\n\n- Feedback, reports, player registration and lobby records: Settings → \"Privacy\" → \"Delete my server data\". The developer handles it within 30 days. You can also email the address above with the subject \"Delete data\" and your device ID. This does not cover your account, cloud save or club data; for those, delete your account.\n- Everything on this device: Settings → \"Privacy\" → \"Delete data on this device\".\n\n## Frequently asked questions\n\n- **Does it cost anything?** No. It is free, with no ads and no in-app purchases.\n- **Do I need an account?** No. You can play as a guest. Signing in is optional and keeps your progress in the cloud. Only Clubs need you to sign in, once they are open.\n- **How do I move my save to a new phone?** Settings → \"Move to a new phone\": the old phone creates a transfer code, and the new phone enters it.\n- **Someone in the lobby is bothering you?** Tap their name, then \"Report\" or \"Block\".\n- **Where are Clubs?** Clubs are switched on by our server; if you don't see them, they aren't open yet. Once they open, a \"🏮 Clubs\" sign appears in the online lobby. They stay closed in Kids mode or when a parent turns off the lobby.\n- **How do I report someone in a club?** Tap their title in the guest book, then \"Report\" or \"Block\". Recommendations and shared games have their own \"Report\" button, and \"Report this club\" is at the bottom of the club page.\n- **Where is the source code?** It is published on GitHub under GPL-3.0-or-later.", "privacy": "This is a summary. The full policy in English: [Xiangqi Qianqiu Privacy Policy](https://raysonchen2023-cloud.github.io/xiangqi-lab/privacy.html#en)\n\n## In short\n\n- You can play without an account. Signing in is optional; only Clubs need it, once they are open.\n- No ads, no in-app purchases, and no analytics, tracking or advertising SDKs. Your data is not sold, and you are not tracked across apps.\n- Most data stays on your device: games, progress, saves, settings and your block list.\n\n## What can be sent\n\n- **Online lobby:** the name or title you show, a random device ID, rank, game summary and moves, through a messaging server in Singapore rented by the developer.\n- **Player registration and anonymous statistics:** you can turn each of them on or off in Settings → \"Privacy\".\n- **Feedback and reports:** only when you tap send. They go to the developer's Google Form.\n- **Account and cloud save:** only if you sign in. The account server (Cloudflare) keeps an account number, the sign-in provider, the creation time and your cloud save. It does not keep your email or name. For Sign in with Apple, it also keeps the token needed to revoke access when you delete your account.\n- **Checking whether Clubs are open:** Clubs are switched on by our server; if you don't see them, they aren't open yet. When you open the online lobby or the Clubs page, the app asks the account server. This request carries no account, name or device ID, and is sent automatically at most once each time you open the app. As with any connection, Cloudflare can see your IP address.\n- **Clubs:** only if you sign in and use them. The account server keeps an account number used only for Clubs, when you accepted the club rules, whether a parent locked Clubs, your clubs, your title and number, the games you recommend, a game you share with \"Show my club\", your blocks and reports, and usage counts. It does not keep your name, email or device ID. Members see your title and number. If you share a game, they also see both players' lobby names.\n\n## How long it is kept\n\n- Account and cloud save: until you delete the account.\n- Feedback and reports: one year after they are resolved. Reports that led to a suspension are kept until it ends.\n- Lobby summaries: 90 days without updates. Online game records: at most 30 days.\n- Clubs: membership and title until you leave, blocks until you remove them, and rule acceptance until you delete your account. Recommendations and usage counts: 30 days. A shared game: at most 10 minutes. Reports and admin records: 180 days. An account suspension: until it ends.\n\n## How to delete your data\n\n- **Account and cloud save:** \"☁ Account\" → \"Delete account\", confirmed twice. Both are deleted right away, and access is revoked with Apple if you signed in with Apple.\n- **Clubs:** deleting your account also deletes your club membership, title, recommendations, shared game, blocks and usage counts. Reports lose your account number but keep the title and number until their 180 days end. A \"deleted\" marker with your club account number is kept for 30 days.\n- **Other server data:** Settings → \"Privacy\" → \"Delete my server data\". The developer handles it within 30 days. This does not cover your account, cloud save or Clubs.\n- **This device:** Settings → \"Privacy\" → \"Delete data on this device\". Request server deletion first, because the device ID changes afterwards.\n\n## Kids mode\n\nKids mode closes the online lobby and Clubs, stops player registration and anonymous statistics, and hides sign-in. Turning it on or off needs a parent check question. If you are signed in and Clubs are open, turning it on also sends one request that locks Clubs for that account on every device.\n\n## Contact\n\n**{mail}**", "family": "## Turning on Kids mode\n\n1. Open Settings → \"Privacy\" → \"Parents and eye breaks\".\n2. Tap \"Turn on Kids mode (parent)\" and answer the parent check question.\n3. Choose \"On\", pick the break reminder, daily limit and bedtime reminder, then tap \"Save\".\n\nChanging or turning it off needs the same parent check.\n\n## What Kids mode does\n\n- **No contact with strangers:** the online lobby, Clubs, Qianqiu Cup and watching games are closed. Pass and play on one device still works.\n- **No usage data:** player registration and anonymous statistics are not sent, and anything waiting to be sent is discarded.\n- **No sign-in:** sign-in is hidden and cloud sync is paused. To delete an account, a parent turns off Kids mode first.\n- **No outside sites:** links to other websites do not open, and Xiao Shuai answers only from the app's own content.\n- **Feedback sends text only,** with the app version and device type.\n- Voice moves still work if your child taps the microphone. You can turn them off in Settings.\n\n## Play time\n\n- Break reminders every 20, 30, 45 or 60 minutes, and an optional daily limit of 20 to 120 minutes.\n- Reminders wait until the current game or puzzle is finished.\n- A parent can answer a question to add 15 or 30 minutes.\n\n## Online lobby safety (Kids mode off)\n\n- Players can only use built-in quick phrases and emotes; they can't type.\n- New players appear under a title given by the app, not a name they typed.\n- Tap a player's name to \"Report\" or \"Block\" them. They won't know who reported them.\n- \"Parent controls\" can close the lobby without turning on Kids mode.\n\n## Clubs\n\n- Clubs are switched on by our server; if you don't see them, they aren't open yet. Once open, they need an account.\n- There is no chat. Club names, titles and comments come from fixed lists.\n- Anyone can join the official club, Qianqiu Gathering, so your child may meet people they don't know. Other clubs need an invite code.\n- If your child taps \"Show my club\" during a game, members can watch it and see both players' lobby names.\n- Kids mode closes Clubs. If this device is signed in and Clubs are open, turning it on also locks Clubs for that account on every device.\n- To unlock, turn off Kids mode, sign out and sign in again, then open Clubs and tap \"Unlock (parent)\" within 10 minutes.\n- Turning off only the online lobby closes Clubs on this device but does not lock the account.", "report": "## How to report\n\n- Tap the player's name. \"Report\" and \"Block\" are at the bottom of their card.\n- Choose a reason: inappropriate name, harassment, cheating or other. You can add details and tick \"Also block them\".\n- You can report the same player once every 30 minutes.\n\n## What is sent\n\n- The other player's name, ID and rank, the reason, where and when it happened, and their last 5 quick phrases in that game.\n- Your device ID, name, rank, app version and device.\n- The other player won't know who reported them. If you are offline, the report is sent later.\n\n## What happens next\n\n- You get a report number and can follow its status in \"My reports\".\n- The developer reviews every report personally, within 7 days of receiving it.\n- A player who breaks the rules can be suspended from the online lobby. Offline features still work for them.\n- Suspended by mistake? Use \"Feedback\" on the suspension page or email the address in \"Contact and support\".\n\n## Blocking\n\nThis is for the online lobby. Clubs have their own block list; see below.\n\n- Blocking takes effect right away and is stored on this device. The other player is not told.\n- You no longer see them in the lobby, their invitations are declined, and their emotes and chat are hidden.\n\n## Reports in Clubs\n\n- Clubs are switched on by our server; if you don't see them, they aren't open yet.\n- Tap a member's title in the guest book, then \"Report\" or \"Block\". Recommendations and shared games have their own \"Report\" button. \"Report this club\" is at the bottom of the club page.\n- Choose a reason; there is nothing to type. You can send up to 10 reports a day, and the same report counts once in 30 days.\n- It goes to our account server with what you reported and your club account number, not your name, email or device ID. The other person won't know who reported them.\n- You don't get a report number, and it isn't listed in \"My reports\". The developer reviews every report personally, aiming for within 7 days. To ask about one, use the email address in \"Contact and support\".\n- The developer can take down a recommendation, remove a member, suspend a club, or suspend an account from Clubs for up to 365 days.\n- When you block a member, you no longer see each other's recommendations or shared games in any club. To undo it, open \"Blocked members\" at the bottom of the Clubs page.\n- Club reports are deleted after 180 days.\n\n## Staying safe\n\n- If someone threatens you, asks to meet, or asks for your phone number, address or photos, don't reply. Tell a parent or a trusted adult, then report and block them. In an emergency, call your local emergency number."};
/* t＝讀到的中文正本：聯絡信箱只寫在 data/docs，這裡從正本取（{mail}）；正本讀不到就回 null，照舊顯示「現在讀不到」 */
function xqDocEn(k,t){try{if(!(typeof i18nLang==="function"&&i18nLang()==="en"&&Object.prototype.hasOwnProperty.call(XQDOC_EN,k)))return null;const s=XQDOC_EN[k];if(!s.includes("{mail}"))return s;const m=/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(t||"");return m?s.split("{mail}").join(m[0]):null}catch(e){return null}}
