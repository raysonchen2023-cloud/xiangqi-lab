/* ================= 🏞 首頁滿版水墨圖「楚河渡口棋鎮」（開發者 11/8 定案：Gemini 方案 1＋2 合體，史學顧問核過）=================
   規劃：story/gemini_app/36 號 md；圖：park/homemap/home_v5.png（Gemini 水墨重畫＋程式宣紙後製、石桌程式畫完整開局、左下西式小船抹掉）→ art/homemap/home.webp → data/homemap/。
   包一層 Home(v)（沒有 hub 的那一種）：原本的首頁照舊畫出來（今天的路、對戰卡的即時段位、新手卡…都照舊），只是藏起來；上面換成一張滿版圖：
     中間一條真的楚河，星槎停在河中（木棧道走到跳板＝⛵ 雲河星槎 #/adventure）；
     左岸（黑方）徽州巷口牌坊＝⚔ 對戰 #/hub/battle；右岸（紅方）書院山門＝📚 學習 #/hub/learn；
     青石拱橋中央廣場＝角色起點，廣場上的石桌＝⚡ 下一盤（跟 hQuick 一樣直接挑戰電腦）；完全沒下過棋的新手：石桌上有天光照下來，標籤改「🔰 第一次下象棋？」，點了開 #/camp；
     左岸橋頭告示牌＝📜 今日推薦：點了從下方拉出原本的「今天的路」卡（07l homePathHTML／homePathBind；沒有那個檔就用今日推薦 homeRecHTML）；
     點 3D 角色＝我的角色 #/me。標籤只有大字（開發者 11/8：小字都拿掉）。
   小帥（.xqbot）在這一頁照舊出現、照舊講棋語小教室（07w 有角色時會把小帥藏起來，這一頁例外：body.hm-on）。
   加到主畫面：圖下方一條浮動小條（原本首頁的提示卡藏起來了）。
   接 07w 走路（座標表 SHW_HOMEMAP）、07x 兩指縮放。圖片網址帶 HM_IMGV（data/homemap 在不跟版本走的快取裡，換圖要改這個數字）。
   開關 HOME_MAP_ON（false＝照舊卡片首頁）；樣式在 hmCss */
const HOME_MAP_ON=true;   /* 開發者 11/8 說打開 */
const HM_IMGV="26121601";   /* 圖的版本：同檔名換圖時改掉，手機才會重抓 */
/* 12/19 首頁畫風（開發者要首頁圖「目前／寫實」一鍵切換，預設目前）：寫實版 232 張跟 data/homemap/ 檔名一模一樣，放在 CDN 的 data/homemap-real/。
   所有組首頁圖網址的地方（本檔、07hmp 長卷、07w7 換季轉場、07y 石桌過場、07gc 小工具節氣圖）都問這裡，不准再寫死路徑（測試 test-home-art-toggle-1219.js）；
   store homeArt＝"real" 才換，沒設、別的值、讀不到一律原路徑。設定頁「首頁畫風」、首頁底部小膠囊（hmArtBtn）改的都是這個鍵 */
function hmDir(){try{return store.get("homeArt","now")==="real"?"data/homemap-real/":"data/homemap/"}catch(e){return"data/homemap/"}}
/* 現在是哪一種畫風（"real"／"now"）；切換＝存起來、toast 一句（設定頁 05-settings 也用同樣兩句，英文在 07i18n） */
const hmArtCur=()=>hmDir()==="data/homemap-real/"?"real":"now";
function hmArtSet(k){k=k==="real"?"real":"now";store.set("homeArt",k);try{toast(k==="real"?"🖼 首頁換成寫實畫風":"🖼 首頁換回目前的畫風")}catch(e){}return k}
/* 12/20 審查發現（P3）：寫實圖某一張載不到（404、斷線）時首頁那一塊空白。改成只退那一張回「目前」畫風的同名原圖，不改 homeArt 設定；
   同一張失敗過就記在 HM_REAL_BAD，這次開 App 期間直接用原圖、不再試寫實那張。
   順序：00-util 的擷取監聽先把同源網址改到 XQ_CDN（cdnTry）→ 這裡先等 CDN 那次；CDN 也失敗（或網址本來就不走 CDN 補抓）才退回。
   退回時標 _hmRealSwap，同一次事件接著輪到的 hmwFail 看到就不把寬版記成壞的（測試 test-home-real-fallback-1220.js） */
const HM_REAL_BAD={};
const hmRealFile=u=>{const m=String(u||"").match(/data\/homemap-real\/([^?#]+)(\?[^#]*)?/);return m?{f:m[1],q:m[2]||""}:null};
/* 網址是寫實圖、而且那一張這次開 App 載不到過＝換成同名原圖；其他照原樣 */
const hmRealNow=r=>("data/homemap-real/"+r.f+(r.q||(typeof HM_IMGV!=="undefined"?"?v="+HM_IMGV:""))).replace("homemap-real/","homemap/");   /* 同名原圖（相對路徑，原生包裡有的直接讀本機）；00-util 換 CDN 時丟掉了 ?v=，補回 HM_IMGV */
function hmRealFix(u){const r=hmRealFile(u);return r&&HM_REAL_BAD[r.f]?hmRealNow(r):u}
/* 圖片載入錯誤（掛在 window 的擷取監聽，排在 00-util 那一支後面）：寫實圖→等 CDN 補抓，CDN 也失敗就記壞、換原圖；回傳 true＝換了 */
function hmRealOnErr(t){if(!t||t.tagName!=="IMG")return false;const u=String(t.getAttribute("src")||t.src||""),r=hmRealFile(u);if(!r)return false;
  if(!HM_REAL_BAD[r.f]&&t.dataset&&t.dataset.cdnTry&&typeof XQ_CDN==="string"&&u.indexOf(XQ_CDN)===0&&t._hmRealCdn!==u){t._hmRealCdn=u;return false}
  HM_REAL_BAD[r.f]=1;t._hmRealSwap=1;t._hmRealCdn="";if(t.dataset)delete t.dataset.cdnTry;t.src=hmRealNow(r);return true}
/* 晚一拍才掛（setTimeout 0）：一定排在 00-util 那支後面；首頁圖要插進畫面後才會載、才會出錯，晚一拍來得及 */
if(typeof setTimeout==="function"&&typeof addEventListener==="function")setTimeout(()=>addEventListener("error",e=>{try{hmRealOnErr(e.target)}catch(err){}},true),0);
/* 首頁畫風切換鈕：顯示「要切去的那一種」，按一下切換、重跑路由重畫首頁（不整頁重新載入）。
   12/21 開發者（iOS 1.8 實機截圖圈起底部小膠囊，選單選「寫實放雲旁邊，雲保留」）：從底部「更多玩法」和「快速對局」中間搬到頂欄，
   放在帳號鈕（☁，07m6 acctChip，12/09 5.1.1(v) 退件後加的，不動）左邊。500 寬以上（iPad）跟帳號鈕一樣是有字的膠囊（「🖼 寫實」／「🖼 目前」）；
   窄一點只剩圓形圖示，要切去寫實是 🖼、要切回目前是 🖌（data-to），兩種狀態看得出來（12/21 466 寬英文有字會把角色卡擠出框，所以 500 以上才放字） */
function hmArtBtn(){const cur=hmArtCur(),b=document.createElement("button");b.type="button";b.className="hm-art";b.id="hmArt";
  b.textContent=cur==="real"?"🖼 目前":"🖼 寫實";b.setAttribute("data-to",cur==="real"?"now":"real");b.setAttribute("aria-label",cur==="real"?"首頁畫風：換回目前":"首頁畫風：換成寫實");
  b.onclick=e=>{e.stopPropagation();vibrate(5);hmArtSet(cur==="real"?"now":"real");try{if(typeof route==="function")route()}catch(err){}};return b}
/* 入口：[標籤 id（也是 07w 的入口代號）, 標籤左%, 上%, 大字]（量 768×1376 的 home_v5，標籤放在東西上方） */
/* 開發者 11/9「把首頁的學習和對戰用不同朝代的詞彙來表示」：照星槎停靠的朝代換說法（學習頁、對戰頁頂欄標題也用這個）；還沒登船、在雲河＝學習、對戰。
   學：秦學室（睡虎地秦簡）、漢與三國太學、魏晉國子學（西晉咸寧二年）、南北朝國學、隋國子寺、唐五代國子監、宋以後書院；
   弈：秦漢三國酒肆、魏晉酒壚（《世說新語》黃公酒壚）、南北朝隋酒肆、唐旗亭（旗亭畫壁）、五代茶肆、宋茶坊（《東京夢華錄》）、元茶肆、明茶樓、清茶館 */
const HUB_NAME={learn:{classic:"藏譜石窟",qin:"學室",han:"太學",sanguo:"太學",weijin:"國子學",nanbei:"國學",sui:"國子寺",tang:"國子監",wudai:"國子監",song:"書院",yuan:"書院",ming:"書院",qing:"書院"},
  quick:{qin:"博一局",han:"博一局",sanguo:"博一局",weijin:"博一局",nanbei:"象戲一局",sui:"象戲一局",tang:"象戲一局",wudai:"象戲一局",song:"著一局",yuan:"著一盤",ming:"下一盤",qing:"殺一盤"},   /* 11/9 開發者：「下一盤」也照朝代：秦漢到魏晉叫「博」（六博）；南北朝、隋用北周《象經》的「象戲」（11/10 開發者：圍棋用語「弈、手談、坐隱」都拿掉）；唐牛僧孺《玄怪錄》寶應象戲；宋元「著棋」；清俗話「殺一盤」 */
    battle:{classic:"雲弈閣",qin:"酒肆",han:"酒肆",sanguo:"酒肆",weijin:"酒壚",nanbei:"酒肆",sui:"酒肆",tang:"旗亭",wudai:"茶肆",song:"茶坊",yuan:"茶肆",ming:"茶樓",qing:"茶館"}};
function xqHubName(k){let e="";try{e=typeof shipAt==="function"&&typeof shipDockList==="function"&&shipDockList()?shipAt():""}catch(x){}try{if(!e&&typeof hbIsCl==="function"&&hbIsCl())e="classic"}catch(x){}const n=(HUB_NAME[k]||{})[e];   /* 11/10：還沒登船也是經典世界，頁名用藏譜石窟、觀星閣（原本顯示學習、對戰） */return(k==="quick"?"♟ ":k==="battle"?"⚔ ":"📚 ")+(n||(k==="quick"?"下一盤":k==="battle"?"對戰":"學習"))}
/* 11/9 開發者：「下一盤」前面的閃電跟水墨圖示融合不了，換成 ♟（e_piece 手繪棋子圖示） */
/* 11/12 ChatGPT UI 冗餘盤查（story/104 號）第 5 項：橋上石桌跟對戰頁同一個東西（#/pvp），統一叫「同桌對弈」（螢幕報讀另外說兩人共用這台裝置，畫面不加小字）；
   底部大按鈕第一次（hmNew）原本寫「立即開始」，其實是進新手訓練營，改成「學走第一手」；有下到一半的棋照舊「接著下」、回訪照舊「快速對局」 */
const HM_PVP_NM="👥 同桌對弈",HM_PVP_AL="同桌對弈：兩人共用這台裝置",hmAl=t=>String(t||"").replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u,"")||String(t||"")   /* 11/13 開發者實機旁白錄影：入口前面的圖示被念成「帆船」「交叉的劍」「羊皮紙卷」，語音標籤去掉開頭的圖示 */;
const HM_FIRST={go:"#/camp",t:"🔰 學走第一手",s:"從新手訓練營開始"};
const HM_SPOTS=[["hmShip",52,15,"⛵ 雲河星槎"],["hmBattle",14,25.5,"⚔ 對戰"],["hmLearn",86,26.5,"📚 學習"],["hmRec",12,44,"📜 今日推薦"],["hmQuick",52,47.5,"👥 同桌對弈"]];
/* 評比第 14 輪（開發者 11/13 iPhone 旁白錄影第 4 段）：旁白、鍵盤 Tab 的順序＝DOM 順序。入口按鈕照「由上到下、同一列由左到右」排（上% 差 HM_ROW_TOL 以內算同一列），
   畫面位置一點都不動（位置由 left／top 決定）；座標表以後改了也自動照新位置排。圖上方的主張紙條排最前面，角色、角色的小選單排在入口後面，
   底部那一條（加到主畫面、回報問題、快速對局）一律排最後（hmTail：別的模組之後再加進來的東西也插到它前面）。測試：xiangqi-lab/tools/test-home-order.js */
const HM_ROW_TOL=6;
/*HMORDER{*/
function hmFocusOrder(L,tol){tol=tol==null?HM_ROW_TOL:tol;const A=L.map((s,i)=>({s,i,x:+s[1],y:+s[2]})).sort((a,b)=>a.y-b.y||a.x-b.x||a.i-b.i),R=[];
  for(const a of A){const r=R[R.length-1];if(r&&a.y-r[0].y<=tol)r.push(a);else R.push([a])}
  return R.flatMap(r=>r.sort((a,b)=>a.x-b.x||a.i-b.i)).map(a=>a.s)}
/*}HMORDER*/
/* 開發者 11/11 選 ChatGPT 77 號方案一「地圖主路收斂版」（主張「看懂一步，敢下一盤」）。
   開發者 11/11 hspx「把首頁看棋譜和練一題改回之前的版本（學習），不然看棋譜這個入口太冗餘了」：1815 加的「📜 看棋譜」拿掉、「🧩 練一題」改回學習入口原名（藏譜石窟／書院…），
   棋譜庫照舊從學習入口進。只留下地圖上方一條宣紙主張紙條：完全沒下過棋的新手一直顯示；其他人每天第一次進首頁顯示 3 秒後淡出，之後當天不再出現 */
/* 07w 的座標表（腳底的位置）：起點在橋中央廣場（石桌左前方）；石桌四周繞著走，不穿過桌子；往後經廣場後緣走木棧道到星槎跳板；
   左右各從拱橋兩端的石階下到碼頭步道：左岸沿河岸步道上去到牌坊前、橋頭告示牌前；右岸過草地到書院山門石階下 */
const SHW_HOMEMAP={el:40,h:[.05,60,.0008],look0:[50,99],
  N:{home:[44,60.5],tbl:[44.5,58],pl:[33,55],plc:[37,51.6],pb:[51,50.5],pr:[67,55],prc:[64,51.6],j1:[52.5,44.5],ship:[60,38.5],
    ls:[22,57],brd:[13,56],lq:[24,47],arch:[18,41.5],rs:[78,57],rq:[80,49],gate:[84,45]},
  E:"home-tbl home-pl home-pr pl-plc plc-pb pr-prc prc-pb pb-j1 j1-ship pl-ls ls-brd ls-lq lq-arch pr-rs rs-rq rq-gate",
  HS:{hmShip:["ship",62,30,"wave"],hmBattle:["arch",12,36,"bow"],hmLearn:["gate",87,38,"bow"],hmRec:["brd",12,50,"wave"],hmQuick:["tbl",52,54,"bow"]}};
/* ---------- 11/13 開發者同意：iPad 寬版首頁圖（rounds/r15/devices/home-wide-coords.md）----------
   直版 home_p34（1536×2048，3:4）給 iPad 直向、Duo 攤開直拿；橫版 home_l1610（2560×1600，16:10）給 iPad 橫向、Duo 攤開橫拿。
   挑圖照 07fl 的判斷（可用寬 ÷ 可用高）：0.6～0.85 而且（寬 600 以上或比可用高度寬）＝直版；1.3 以上而且畫面短邊 600 以上＝橫版（手機橫放短邊不到 600，照舊圖靠左＋右側選單）；其他照舊原圖。
   只有「原圖」home.webp（停靠宋代或沒朝代圖、沒有季節／晨昏／夜景／雨雪圖、不是經典世界）有寬版：07w7 sw7HomeWx() 有回傳變體、或經典世界＝照舊原圖＋07fl 程式滿版。寬版載不到＝退回原圖（HMW_BAD）。
   換寬版時入口標籤、主張紙條、走路節點都換成寬版那一組（各自以母圖量的 %）；版面由 07fl xflHmw 用 cover 填滿，不再放大裁切、模糊延伸。
   轉向、改視窗大小：07fl 包的 r07Wide 每次先問 hmwSync，比例跨過門檻就原地換圖、換座標、重掛走路角色，圖載好再重排一次。
   純計算 hmwKind／hmwSpots／hmwSrc 不碰 DOM，自動測試 xiangqi-lab/tools/test-home-wide.js 用 vm 跑 */
const HMW_ON=true,HMW_IMGV="26121601";   /* 寬版圖的版本：同檔名換圖時改掉，手機才會重抓 */
const HMW_PORT=[0.6,0.89],HMW_LAND=1.3,HMW_LMIN=600;   /* 回饋 889：直版上限 0.85 → 0.89（HMW_LAND 已不用，留著給舊說明對照） */
/* 意見回饋 889（iPhone 主畫面 App 669×869，可用寬÷可用高約 0.87）：原本 0.85～1.3 這段「接近正方形」哪一種寬版都不用，退回原圖縮到等高置中＝中間一窄條、兩側模糊。
   改成：① 0.6～0.89 直版 p34（直版上下最多裁 16%＝安全區 t 6%＋b 10%，0.75÷0.84≈0.89 以下 cover 剛好蓋滿）；
     ② 0.89～1.04 用原圖（或季節／夜景／朝代變體），交給 07fl 首頁的直向填滿（XFL_HOME_MAX 1.04）：填滿寬度、上下裁，入口都留在看得到的範圍——直版在這段 cover 不滿（1.04 時只蓋 86% 寬）；
     ③ 1.04 以上橫版 l1610（短邊 600 以上才算，手機橫放照舊）：1.04～1.22 上下各留一點模糊（1.04 時約 86% 高），1.22 以上蓋滿。
   1.04＝直版、橫版用 cover 蓋到的比例一樣的那一點；原圖填滿寬度到 1.04 以上，最下面的入口會太靠近底部那條大按鈕，所以不再往上放寬 */
const HMW_SQ=1.04;
/* f 檔名、w/h 母圖尺寸、S 入口錨點（左%、上%；home-wide-coords.md，橫版大船太擠可改 53／14）、sl 主張紙條離看得到的上緣多少（圖高 %）、
   safe 最多裁掉多少（每邊，圖寬／圖高的比例：直版左右 6%、橫版上下 5%＝清單的安全區；另一個方向照錨點離邊多遠給寬一點，下緣都沒有地標） */
const HM_SPOTS_P34=[["hmShip",54,15],["hmBattle",25,26],["hmLearn",80,26],["hmRec",23,44],["hmQuick",53,47.5]];
const HM_SPOTS_L1610=[["hmShip",53,11],["hmBattle",30,26],["hmLearn",78.5,27],["hmRec",29,54],["hmQuick",50.5,61.5]];
/* 走路節點（腳底，%）：同一套節點名和路（起點在橋上石桌左前方、廣場四角、木棧道到星槎、左岸告示牌和牌坊、右岸書院山門），各自在母圖上重量（11/13 畫在圖上對過，臨時檔沒留）。
   身高照「石桌直徑佔圖高」換算：原圖 0.078、直版 0.085、橫版 0.081 */
const SHW_HOMEMAP_P34={W:1536,H:2048,el:40,h:[.054,59,.00087],look0:[50,99],
  N:{home:[46,59.6],tbl:[46.2,57.6],pl:[41,56],plc:[41,52.2],pb:[52.5,51.6],pr:[63.5,56],prc:[63.5,52.2],j1:[52.5,45],ship:[56.5,39],
    ls:[28,57.8],brd:[21.5,58.2],lq:[32,47],arch:[25,42.2],rs:[77,58],rq:[79,50],gate:[80,46.6]},
  E:SHW_HOMEMAP.E,
  HS:{hmShip:["ship",55,31,"wave"],hmBattle:["arch",23,35,"bow"],hmLearn:["gate",80,37,"bow"],hmRec:["brd",22,51,"wave"],hmQuick:["tbl",53,55,"bow"]}};
const SHW_HOMEMAP_L1610={W:2560,H:1600,el:40,h:[.052,70,.0008],look0:[50,99],
  N:{home:[47,74],tbl:[46.5,71.6],pl:[42.5,70],plc:[43,66.6],pb:[51.8,65.6],pr:[58.5,70],prc:[58,66.6],j1:[52,48.5],ship:[56,43],
    ls:[35,73.5],brd:[29,73.5],lq:[37,60],arch:[32,49.5],rs:[66.5,73.5],rq:[76,64],gate:[81,57.5]},
  E:SHW_HOMEMAP.E,
  HS:{hmShip:["ship",54,33,"wave"],hmBattle:["arch",31,38,"bow"],hmLearn:["gate",79,40,"bow"],hmRec:["brd",29,63,"wave"],hmQuick:["tbl",50,68,"bow"]}};
const HMW={p34:{f:"home_p34",w:1536,h:2048,S:HM_SPOTS_P34,sl:1.4,safe:{l:.06,r:.06,t:.06,b:.10},walk:SHW_HOMEMAP_P34},
  l1610:{f:"home_l1610",w:2560,h:1600,S:HM_SPOTS_L1610,sl:1.4,safe:{l:.12,r:.12,t:.05,b:.10},walk:SHW_HOMEMAP_L1610}};
/* 11/28 #255 第 4 項（開發者 iPad 實機：經典世界首頁橫向只有中間一條）：千秋時光之苑的四季日夜 8 張也有橫版 home_classic_<季>[_night]_l1610（2560×1600，Windows Claude 1 出圖，
   構圖對齊 home_l1610，所以入口、主張紙條、走路節點都沿用 l1610 那一組；只有秋夜的書院山門（hmLearn）畫偏了，往右 9、往上 22 像素＝x +0.35%、y −1.4%）。
   經典世界的 sw7HomeWx() 一定回傳 classic_<季>[_night]，在這 8 個裡面就換橫版；直版（p34）沒有經典世界的圖，照舊用直式變體。
   圖跟 home_l1610 一樣不在公開倉庫，照發布流程上 CDN；HMW_CL_CDN＝false 時正式玩家照舊，只有開發用開關（localStorage xqScwDev=1，跟 07sw 同一個）才用；上 CDN 的同一個 PR 改成 true */
let HMW_CL_CDN=true;
const HMW_CL=new Set(["classic_spring","classic_spring_night","classic_summer","classic_summer_night","classic_autumn","classic_autumn_night","classic_winter","classic_winter_night"]),HMW_CL_IMGV="26121601";
const HMW_CL_FIX={classic_autumn_night:{hmLearn:[.35,-1.4]}};
function hmwClOn(){if(HMW_CL_CDN)return true;try{return localStorage.getItem("xqScwDev")==="1"}catch(e){return false}}
function hmwWv(){try{return typeof sw7HomeWx==="function"?sw7HomeWx()||"":""}catch(e){return""}}
/* 現在這一刻首頁該用經典世界的哪張橫版（不是經典世界、沒開、或這張載不到過＝""） */
function hmwClWv(){const wv=hmwWv();return wv&&HMW_CL.has(wv)&&hmwClOn()&&!HMW_BAD.cl?wv:""}
const HMW_BAD={};   /* 這次開 App 載不到的寬版（退回原圖，不再試） */
/* W109（iMac Claude 2 審 #155 時發現，線上就有）：00-util 在 window 用擷取監聽，同源圖片載不到時先把 src 改成 XQ_CDN、記 cdnTry=1，
   同一次事件接著輪到這裡的 onerror。以前這裡馬上退回原圖，就把 CDN 補抓蓋掉了。現在（跟 PR #155 場景頁 07sw 的做法一樣）：src 已經指向 XQ_CDN、cdnTry 剛設好時
   記住正在等的網址、先不退回；CDN 那次也失敗（同一個網址再錯一次）才記 HMW_BAD、退回原圖 */
function hmwFail(P){let kk=P&&P.dataset.hmw;if(!kk||!HMW[kk])return;const im=P.querySelector(":scope>img"),u=im?String(im.getAttribute("src")||im.src||""):"";
  if(im&&im._hmRealSwap){im._hmRealSwap=0;return}   /* 12/20：寫實圖載不到、剛換成同名原圖（hmRealOnErr），不算寬版壞掉 */
  if(im&&im.dataset&&im.dataset.cdnTry&&typeof XQ_CDN==="string"&&u.indexOf(XQ_CDN)===0&&im._hmwCdn!==u){im._hmwCdn=u;return}
  if(kk==="l1610"&&HMW_CL.has(P._hmWv||""))kk="cl";   /* 11/28：經典世界的橫版載不到只關經典那 8 張，不連累原圖的 home_l1610 */
  HMW_BAD[kk]=1;hmwSet(P,"")}
/* 純計算：W 可用寬、av 可用高、vw #view 寬、vh 畫面高 → "p34"／"l1610"／""（原圖） */
function hmwKind(W,av,vw,vh){if(!HMW_ON||!(W>0&&av>=120))return"";const r=W/av;
  if(r>=HMW_PORT[0]&&r<=HMW_PORT[1]&&(vw>=600||vw>av))return HMW_BAD.p34?"":"p34";   /* 回饋 889：0.85～0.89 也用直版；0.89～1.04＝原圖交給 07fl 填滿寬度 */
  if(r>HMW_SQ&&Math.min(vw,vh)>=HMW_LMIN)return HMW_BAD.l1610?"":"l1610";return""}   /* 回饋 889：1.04～1.3 也用橫版（原本 HMW_LAND＝1.3 起） */
/* 現在這頁該用原圖（沒有變體）才有寬版：經典世界、季節／晨昏／夜景／雨雪圖都不換 */
function hmwBase(){try{return!(typeof sw7HomeWx==="function"&&sw7HomeWx())||!!hmwClWv()}catch(e){return true}}   /* 11/28：經典世界有橫版的變體也算 */   /* 開發者 11/15「首頁天氣的問題」→ 選「用四季長卷拼成寬版」：首頁有季節／夜景／雨雪變體（07w7 sw7HomeWx 有回傳）就用那張變體＋三屏長卷鋪滿 iPad，跟學習、對戰同一季；沒有變體才用寬版原圖。以下是 11/13 舊說明：開發者 11/13 選「iPad 先一律用寬版原圖」：寬版只有原圖（白天、預設世界）一張；原本經典世界、節氣天氣（季節、雨雪）時退回直式變體圖，iPad 上幾乎看不到寬版。改成 iPad／摺疊機寬版一律優先（暫時沒有季節、日夜變化），手機照舊 */
const hmwSrc=k=>{const cw=k==="l1610"?hmwClWv():"";if(cw)return`${hmDir()}home_${cw}_l1610.webp?v=${HMW_CL_IMGV}`;return HMW[k]?`${hmDir()}${HMW[k].f}.webp?v=${HMW_IMGV}`:`${hmDir()}home.webp?v=${HM_IMGV}`};
/* 入口座標表（含大字）：寬版用寬版那組座標，大字照 HM_SPOTS；經典世界橫版照 HMW_CL_FIX 微調（%） */
function hmwSpotsW(k){const F=k==="l1610"&&HMW_CL_FIX[hmwClWv()]||{};
  return HMW[k].S.map(([id,x,y])=>{const d=F[id]||[0,0];return[id,+(x+d[0]).toFixed(2),+(y+d[1]).toFixed(2),(HM_SPOTS.find(s=>s[0]===id)||[])[3]]})}
const hmwSpots=k=>HMW[k]?hmwSpotsW(k):HM_SPOTS;
const hmwWalkCfg=(k,P)=>{const c=Object.assign({},SHW_PG0,HMW[k]?HMW[k].walk:SHW_HOMEMAP);return!HMW[k]&&P&&P.dataset&&P.dataset.hmp&&typeof hmpWalk==="function"?hmpWalk(c):c};   /* 11/14 三屏長卷（07hmp-pano.js）：原圖、這一頁有長卷時，路網延伸到左邊西市、右邊觀星臺 */
/* 量 P 在 #view 裡的可用寬高（跟 07t3 r07Wide、07fl xflPort 同一套算法） */
function hmwMeasure(V,P){const vr=V.getBoundingClientRect(),pr=P.getBoundingClientRect(),pb=parseFloat(getComputedStyle(V).paddingBottom)||0;
  return{W:pr.width,av:V.clientHeight-pb-(pr.top-vr.top+V.scrollTop),vw:V.clientWidth,vh:document.documentElement.clientHeight||innerHeight}}
const hmwPick=m=>{if(!hmwBase())return"";const k=hmwKind(m.W,m.av,m.vw,m.vh);return k!=="l1610"&&hmwClWv()?"":k};   /* 11/28：經典世界只有橫版，直版那段照舊用直式變體 */
/* 原地換圖、換入口座標、主張紙條、走路角色；k＝""＝換回原圖 */
function hmwSet(P,k){const im=P.querySelector(":scope>img");if(!im)return;P.dataset.hmw=k;
  for(const[id,x,y]of hmwSpots(k)){const b=P.querySelector("#"+id);if(!b)continue;b.style.left=x+"%";b.style.top=y+"%";delete b.dataset.ttL;b.style.marginLeft=""}   /* ttL 是 07t3 記的原位，換座標要清掉，不然會被還原回舊位置 */
  if(HMW[k])P.style.setProperty("--hmSlT",HMW[k].sl+"%");else P.style.removeProperty("--hmSlT");
  const s0=!k&&P._hmSrc0?P._hmSrc0:hmwSrc(k),src=typeof hmRealFix==="function"?hmRealFix(s0):s0;   /* 12/20：載不到過的寫實圖直接用原圖（typeof：別的測試只抽 hmwSet 出來跑） */
  if(im.getAttribute("src")!==src){   /* 11/14：換回原圖＝換回這一頁原本那張（千秋時光之苑、季節／夜景變體），不是一律 home.webp（三屏長卷左右兩屏是照那張挑的） */
    im.onerror=()=>hmwFail(P);if(im.dataset)delete im.dataset.cdnTry;im._hmwCdn="";   /* 換網址就清掉 00-util 的 cdnTry，新網址載不到時它才會再去 CDN 補抓 */
    im.addEventListener("load",()=>{if(!P.isConnected)return;try{if(typeof ttFill==="function")ttFill()}catch(e){}try{if(typeof spfSoon==="function")spfSoon(0)}catch(e){}},{once:true});
    im.src=src}
  try{if(typeof hmpSet==="function")hmpSet(P,k)}catch(e){}   /* 11/14 三屏長卷：寬版圖沒有長卷，換寬版＝收掉左右兩屏；換回原圖＝有長卷就再打開（要在重掛走路角色之前） */
  hmwWalk(P,k)}
/* 走路角色掛的是哪一組節點（P._hmwW）跟現在不同＝收掉舊的（07w 的框一拿掉，畫面迴圈、3D 畫布自己收），用新的那組重掛 */
const hmwWKey=(P,k)=>k+(P.dataset.hmp?"|p":"");   /* 11/14：有沒有三屏長卷也算在「哪一組節點」裡 */
function hmwWalk(P,k){if(!P.dataset.shw||(P._hmwW||"")===hmwWKey(P,k))return;const V=P.parentNode;if(!V)return;
  P.querySelectorAll(":scope>.shw,:scope>.shw-me,:scope>.shw-hint,:scope>.shw-say,:scope>.shw-menu,:scope>.hm-me").forEach(e=>e.remove());delete P.dataset.shw;P.classList.remove("shw-iso");P._hmwW=hmwWKey(P,k);
  try{if(typeof shwPage==="function"&&SHIP_WALK_ON){shwPage(V,hmwWalkCfg(k,P),"home");hmMe(P)}}catch(e){}}
/* 07fl 包的 r07Wide 每次排版前問這裡：不是首頁＝null；比例跨過門檻＝原地換掉、回 "wait"（圖載好會再排一次）；其他＝目前用的那一種（""＝原圖） */
function hmwSync(V,P){if(!V||!P||!P.classList.contains("home-page")||P.dataset.hmw==null)return null;const k=hmwPick(hmwMeasure(V,P)),cur=P.dataset.hmw;
  if(k!==cur){hmwSet(P,k);return"wait"}
  if(k){const im=P.querySelector(":scope>img");if(!im||!im.complete||!im.naturalWidth)return"wait"}return k}
function hmCss(){if(document.getElementById("hmCss"))return;const s=document.createElement("style");s.id="hmCss";s.textContent=`
.home-page{margin:0 0 6px}.home-page .shp-spot{max-width:46%;padding:4px 11px}.home-page .shp-spot b{white-space:nowrap;font-size:14px}.home-page .shp-spot.hot{padding:5px 13px}.home-page .shp-spot.hot b{font-size:15px}
.hm-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.hm-sky{position:absolute;left:52%;top:22%;width:34%;height:36%;transform:translateX(-50%);background:linear-gradient(to bottom,rgba(255,244,200,0),rgba(255,236,170,.42) 70%,rgba(255,236,170,.55));clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);mix-blend-mode:screen;animation:hmSky 4.5s ease-in-out infinite}
.hm-sky::after{content:"";position:absolute;left:12%;right:12%;bottom:-4%;height:22%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,240,190,.75),rgba(255,230,160,0))}
@keyframes hmSky{0%,100%{opacity:.75}50%{opacity:1}}
.hm-me{position:absolute;z-index:3;background:transparent;border:0;padding:0;border-radius:40%;cursor:pointer;-webkit-tap-highlight-color:transparent}
.hm-go-bar{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;display:flex;flex-direction:column;align-items:center;gap:8px;width:max-content;max-width:calc(100vw - 32px);pointer-events:none}
.shw-iso>.hm-go-bar{z-index:160}   /* 11/17 iPhone 模擬器測試：走路角色站在「📖 第一章」上，角色身上的透明按鈕（07w .shw-me，z 150）蓋住它，點了跳「問問題／聽棋語」。有走路角色時（07w shwMount 給 P 加 shw-iso）底部那條墊到角色按鈕上面；入口標籤（z 200）、角色泡泡與小選單（210、211）照舊在它上面 */
.hm-go-bar>*{pointer-events:auto}.hm-go-bar .hm-inst{position:relative;left:auto;bottom:auto;transform:none}.hm-slogan{position:absolute;left:50%;top:1.4%;transform:translateX(-50%);z-index:5;padding:6px 18px;border-radius:6px;border:1px solid rgba(90,58,26,.35);background:rgba(246,238,220,.92);box-shadow:0 2px 10px rgba(0,0,0,.18);color:#3b2a1a;font:900 17px/1.3 var(--serif,serif);letter-spacing:.18em;white-space:nowrap;pointer-events:none;transition:opacity .8s}.hm-slogan.out{opacity:0}
.hm-pills{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}#hmArt{flex:none;border:1.5px solid currentColor;border-radius:999px;background:rgba(0,0,0,.18);color:inherit;font-size:0;padding:0;width:36px;min-height:36px;margin-right:2px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}#hmArt::before{content:"🖼";font-size:17px;line-height:1}#hmArt[data-to=now]::before{content:"🖌"}@media (min-width:500px){#hmArt{font-size:12.5px;font-weight:800;line-height:1;padding:7px 10px;width:auto;min-height:32px;margin-right:4px}#hmArt::before,#hmArt[data-to=now]::before{content:none}}#hmArtCol{display:contents}#hmArtCol>#hmArt,#hmArtCol>#acctChip{position:relative;z-index:2}#hmArtCol.hm-ic>#hmArt{font-size:0;padding:0;width:36px;min-height:36px}#hmArtCol.hm-ic>#hmArt::before{content:"🖼";font-size:17px}#hmArtCol.hm-ic>#hmArt[data-to=now]::before{content:"🖌"}#hmArtCol.hm-st{display:inline-flex;flex:none;flex-direction:column;align-self:flex-start;align-items:center;justify-content:center;gap:2px;margin-right:4px}#hmArtCol~#topRight{position:relative;z-index:2}#hmArtCol.hm-st~#topRight,#hmArtCol.hm-up,#hmArtCol.hm-up>#hmArt,#hmArtCol.hm-up>#acctChip,#hmArtCol.hm-up~#topRight{align-self:flex-start}#hmArtCol.hm-st>#hmArt,#hmArtCol.hm-st>#acctChip{font-size:0;padding:0;width:28px;height:28px;min-height:28px;margin:0;display:inline-flex;align-items:center;justify-content:center}#hmArtCol.hm-st>#hmArt::before{content:"🖼";font-size:13px}#hmArtCol.hm-st>#hmArt[data-to=now]::before{content:"🖌"}#hmArtCol.hm-st>#acctChip::before{content:"☁";font-size:14px;line-height:1}@media (max-width:440px){#hmArt{width:32px;min-height:32px;margin-right:1px}#hmArtCol>#acctChip{width:32px;min-height:32px;margin-right:1px}#hmArt::before{font-size:15px}}@media (max-width:400px){#hmArtCol{display:inline-flex;flex:none;flex-direction:column;align-items:center;justify-content:center;gap:2px;margin-right:4px}#hmArtCol>#hmArt,#hmArtCol>#acctChip{width:28px;height:28px;min-height:28px;margin:0}#hmArt::before{font-size:13px}#hmArtCol>#acctChip::before{font-size:14px}}
/* 12/22 W513：寬 360 以下首頁分兩排。第一排＝標題＋畫風鈕、帳號鈕、卷軸鈕，第二排＝星晷、小字、右邊角色牌（原本五樣擠一排：中文 320 標題折兩行、英文 360 以下標題被截成「Xiangqi」）。
   66px＝角色牌 40（或星晷 56）加上跟第一排的鈕（44 高）錯開；角色牌更高時（官階名長折三行、體力兩條）hmClkClear 量了把多的高度寫進 --nwx。class 由 hmArtFit 加、離開首頁由 hmArtTop 拿掉 */
html body #topbar.hm-nw.clk-on.hm-nw #title{padding-left:6px!important;padding-bottom:calc(66px + var(--nwx,0px))!important;white-space:nowrap!important}#topbar.hm-nw #hmArtCol{display:inline-flex;flex:none;flex-direction:row;align-self:flex-start;align-items:center;gap:2px;margin-right:2px;height:44px}#topbar.hm-nw #topRight{align-self:flex-start}#topbar.hm-nw #meChip{position:absolute;z-index:2;right:6px;bottom:3px;margin:0;max-width:calc(100% - 158px)}#topbar.hm-nw #meChip small{min-width:0;white-space:normal}
.hm-go-bar .hm-fb{display:flex;align-items:center;justify-content:center;gap:6px;min-width:220px;max-width:100%;min-height:44px;padding:8px 22px;border:2px solid #f2c94c;border-radius:var(--btn-r,10px);background:rgba(20,16,12,.72);color:#ffe08a;font:900 17px/1.2 var(--serif,serif);letter-spacing:.06em;box-shadow:0 4px 14px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent}
.hm-go-bar .hm-fb::before{content:none}.hm-go-bar .hm-fb:active{transform:translateY(1px);filter:brightness(.95)}
.hm-go-bar .hm-go{background:color-mix(in srgb,var(--btn-main,#A8321F) 78%,transparent)}.hm-go-bar .mnq-next{background:linear-gradient(rgba(248,240,220,.8),rgba(230,211,166,.8))}   /* 開發者 11/15「回報問題／快速對戰／更多玩法都用有透明度」：三顆的底都帶透明度，底下的首頁圖透得出來（快速對局原本的底色在 m.css、更多玩法在 07mnq，這裡蓋過去；不認得 color-mix 的舊瀏覽器照舊不透明） */
.hm-go{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:220px;max-width:100%;min-height:52px;padding:9px 26px;border:2px solid #f2c94c;border-radius:999px;background:linear-gradient(180deg,#b3261e,#7d1611);color:#fff6dc;box-shadow:0 4px 14px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.25);font:900 19px/1.15 var(--serif,serif);letter-spacing:.06em;cursor:pointer;-webkit-tap-highlight-color:transparent}
.hm-go small{font:700 12px/1.2 var(--serif,serif);letter-spacing:0;color:#ffe08a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.hm-go small:empty{display:none}
.hm-go:active{transform:translateY(1px);filter:brightness(.95)}
.hm-inst{position:absolute;left:50%;bottom:1.4%;transform:translateX(-50%);z-index:4;border:1.5px solid #f2c94c;border-radius:999px;background:rgba(20,16,12,.72);color:#ffe08a;font:800 13px/1 var(--serif,serif);padding:7px 14px;white-space:nowrap;cursor:pointer}
.hm-inst::before{content:"";position:absolute;left:-3px;right:-3px;top:50%;height:46px;transform:translateY(-50%);border-radius:999px}   /* 第 12 輪 F2：「加到主畫面」「回報問題」外觀不變（33 高），透明點選範圍撐到 46 高；上下各多 6.5px，跟大按鈕之間的 8px 空隙不重疊 */
${typeof WALK_BOT_MERGE!=="undefined"&&WALK_BOT_MERGE?"":"body.hm-on.shw-on .xqbot{visibility:visible}"}
@media (prefers-reduced-motion:reduce){.hm-sky{animation:none}}`;document.head.append(s)}
/* 開發者 11/11 hspx（規劃書方案 02「下棋不被其他系統打斷」，選了「底部固定大按鈕」）：首頁滿版圖底部固定一顆大按鈕，不用先認得石桌、朝代說法。
   平常＝「♟ 立即對局」直接挑戰電腦（跟石桌一樣 #/cpu）；有下到一半的棋＝「▶ 接著下」＋小字哪一盤、第幾手（判斷跟今日推薦同一個 homeRecGame，線上對局優先）；
   完全沒下過棋＝「🔰 立即開始」進新手訓練營（跟石桌一樣）。「📲 加到主畫面」原本在圖的底部，有這顆按鈕時搬進同一條，疊在上面不互相擋。
   按鈕放在 .home-page 裡（position:fixed），離開首頁跟著頁面一起拿掉 */
/* v5 改善單 R07（小標籤）：窄手機（390 寬）時滿版地圖比畫面寬、左右各裁掉約 20px，貼邊的標籤（觀星閣、今日推薦、右邊的學習入口）會被切掉一截；
   畫好後把超出畫面的標籤往內推回 8px（只動 marginLeft，不改座標表），轉向、縮放時重算 */
/* v5 改善單 R07（桌面／矮螢幕）：寬螢幕時 07t3 r07Wide 把地圖限寬置中（或靠左＋側欄選單），圖比畫面窄，貼邊標籤要推回「圖和畫面重疊的那一塊」裡（圖的框 overflow:hidden，推到畫面內還是會被圖切掉）；
   手機直向圖比畫面寬（左右各裁約 20px），重疊那一塊就是畫面本身，結果跟原本一樣。推完通知 r07HitSoon 重算點選範圍 */
/* 11/14 三屏長卷（07hmp-pano.js）：鏡頭是 P 的 style.left（左右平移），量的時候扣掉，一律照「鏡頭在中間」算；左右兩屏的標籤（.hmp-side）不在中間這一屏，不推 */
function hmClamp(P){if(P.dataset)P.dataset.hmc="1";const vw=document.documentElement.clientWidth,pad=8,ox=parseFloat(P.style&&P.style.left)||0,pr=P.getBoundingClientRect(),L=Math.max(pad,pr.left-ox+pad),R=Math.min(vw-pad,pr.right-ox-pad);P.querySelectorAll(".shp-spot").forEach(b=>{if(b.classList&&b.classList.contains("hmp-side"))return;const m0=parseFloat(b.style.marginLeft)||0,r=b.getBoundingClientRect();if(!r.width)return;
  /* 開發者 11/12 hspx「回棋鎮的時候，今日推薦都會左右抖一下」：原本先把 marginLeft 清掉再量、再推回去，貼邊的標籤會先彈出去再回來；改成從目前位置扣掉現在的推移量算出原位，值有變才改 */
  const l=r.left-ox-m0,rr=r.right-ox-m0,dx=l<L?L-l:rr>R?R-rr:0,nv=dx?Math.round(dx)+"px":"";if(b.style.marginLeft!==nv)b.style.marginLeft=nv});if(typeof r07HitSoon==="function")r07HitSoon()}
/* 首頁主張紙條（ChatGPT 77 號方案一）：新手一直顯示；其他人每天第一次 3 秒後淡出（store hmSloganDay）；不能點、不擋地圖標籤 */
function hmSlogan(P,nw){const d=typeof localDay==="function"?localDay():new Date().toDateString();if(!nw&&store.get("hmSloganDay","")===d)return;
  const s=document.createElement("div");s.className="hm-slogan";s.setAttribute("role","note");s.textContent="看懂一步，敢下一盤";const f=P.querySelector(":scope>.shp-spot");if(f)P.insertBefore(s,f);else P.append(s);if(nw)return;   /* 第 14 輪：紙條在圖最上方，旁白也先念它（排在入口前面） */
  store.set("hmSloganDay",d);setTimeout(()=>{s.classList.add("out");setTimeout(()=>s.remove(),900)},3000)}
function hmGoBar(P,nw){const bar=document.createElement("div");bar.className="hm-go-bar";const b=document.createElement("button");b.type="button";b.className="hm-go";b.id="hmGo";
  /* 開發者 11/11 選 ChatGPT 13 號方案 1「快下 vs 選場」：平常寫「♟ 快速對局」；上一盤是挑戰電腦而且下完了＝小字「用上次難度，馬上跟電腦下」，
     點了直接用那盤的等級和模式（晉級賽／練功房）開新局（fresh）——原本只會打開那盤已經結束的棋，要再按新局，不算「馬上」 */
  let R=nw?Object.assign({},HM_FIRST):{go:"#/cpu",t:"♟ 快速對局",s:"不用選・不算段位",fresh:{human:"r",lx:3,ranked:false}};   /* 11/11 方案 1：沒有下到一半的棋＝一律開一盤不算分的新局（原本會打開預設的晉級賽） */
  const set=r=>{R=r;b.innerHTML=`<span>${esc(r.t)}</span><small>${esc(r.s||"")}</small>`;b.setAttribute("aria-label",r.t+(r.s?"："+r.s:""))};set(R);
  const row=document.createElement("div");row.className="hm-pills";const ap=P.querySelector("#hmApp");if(ap)row.append(ap);const ib=P.querySelector("#hmInst");if(ib)row.append(ib);
  /* 開發者 11/11「把意見回饋放在明顯的首頁地方，讓玩家一眼看出可以回報問題」：大按鈕正上方固定一顆「💬 回報問題」（原本只在設定頁裡） */
  const fb=document.createElement("button");fb.type="button";fb.className="hm-inst hm-fb";fb.id="hmFb";fb.textContent="💬 回報問題";fb.setAttribute("aria-label","回報問題");fb.onclick=e=>{e.stopPropagation();vibrate(5);if(typeof feedbackSheet==="function")feedbackSheet();else location.hash="#/settings"};
  /* 開發者 11/15（截圖：回報問題夾在「更多玩法」和快速對局中間）「把回報問題移到快速對戰下面」「回報問題的按鈕也用快速對戰／更多玩法的 UI 風格」：
     回報問題排在大按鈕下面，外形跟上面兩顆同一家（一樣寬、一樣的圓角方塊、粗邊、大字；樣式 .hm-go-bar .hm-fb），用深底金字當第三顆，44 高、本身就夠點，不用再撐透明點選範圍；
     「加到主畫面」照舊是小膠囊、在大按鈕上面（沒有它的時候上面那列不放，免得多一段空隙） */
  if(ib)bar.append(row);bar.append(b);bar.append(fb);P.append(bar);
  /* ChatGPT 改善單 T01（開發者 11/11 核准）安全接續：按鈕一開始是「快下一盤」（fresh＝開新局），問完 /play/state 才知道有沒有下到一半的棋要改成「▶ 接著下」。
     這中間就按下去，/play/new 會把桌上那盤沒下完的挑戰電腦換掉（晉級賽還會算輸）——所以先等那一問（RD，最多 1.5 秒）再照最新的 R 走 */
  let RD=Promise.resolve();
  b.onclick=async e=>{e.stopPropagation();vibrate(5);try{await Promise.race([RD,new Promise(z=>setTimeout(z,1500))])}catch(err){}if(R.fresh)try{await api("/play/new",{...R.fresh});   /* hspx 開發者 11/12「笑面掌櫃只會在茶肆出現，橋上對戰是幻影」：首頁快速對局一律幻影棋客 */const s2=await api("/play/state");if(s2&&s2.id)store.set("hmQuickId",s2.id)}catch(err){}if(R.sw)try{await api("/play/switch",{kind:R.sw})}catch(err){}if(R.park)store.set("park3d",true);/* 11/11 第二輪模擬玩家：「接著下」回到晉級賽、練功房時不能帶「從首頁來」的記號，不然會被當成快速對局（標題、結算都錯）；只有回到首頁開的那盤快局才帶 */try{if(/接著下/.test(R.t)&&R.gid&&R.gid!==store.get("hmQuickId",""))sessionStorage.removeItem("xqFromHome");else sessionStorage.setItem("xqFromHome","1");if(/接著下/.test(R.t))sessionStorage.setItem("rsGoOnce","1")}catch(err){}location.hash=R.go};   /* 11/11：記下從首頁進來（07y hbFromHome） */
  /* 11/11 AI 模擬玩家：新手（還沒下完過一盤）也要先查有沒有下到一半的棋——原本新手直接 return，晉級賽、練功房下到一半重開網頁，首頁還是「立即開始」 */
  try{if(window.XQNet&&XQNet.playing&&XQNet.playing())return set({go:"#/pvp",t:"▶ 接著下",s:"線上對局"})}catch(e){}
  if(typeof homeRecGame!=="function")return;
  RD=api("/play/state").then(st=>{const g=homeRecGame(st);if(!b.isConnected)return;
    /* 開發者 11/11 選 ChatGPT 14 號方案 1「快局不留名、茶肆才算帳」：快局一律不算段位分（上一盤是晉級賽也一樣，只沿用它的強度）；算分、選級數都在茶肆 */
    /* ChatGPT 改善單 T01：主流程的「從這步重下」（練習，practice.t01）還沒下完＝「▶ 接著下」回那盤；下完了＝快下一盤沿用原本那盤的難度（不是預設第 3 級） */
    if(!g){if(nw)return;const T1=st&&st.kind==="practice"&&st.practice&&st.practice.t01;
      if(T1&&!st.result&&(st.moves||[]).length)return set({go:"#/redo/play",t:"▶ 接著下",s:`從這步重下・第 ${st.moves.length} 手`});
      if(st&&st.kind==="cpu"&&st.result&&!st.practice)set({go:"#/cpu",t:"♟ 快速對局",s:"沿用上次難度・不算段位",fresh:{human:st.human||"r",lx:typeof cgLastLx==="function"?cgLastLx(st):st.level,ranked:false}});   /* W494（PA059）：上一盤是晉級賽時 st.level 是 0，照段位找回同強度的級數（08b cgLastLx） */
      else if(T1&&T1.lx)set({go:"#/cpu",t:"♟ 快速對局",s:"沿用上次難度・不算段位",fresh:{human:st.human||"r",lx:T1.lx,ranked:false}});return}const o=g.sw&&(st.others||[]).find(z=>z&&z.kind===g.sw),n=o?+o.n:st&&st.moves?st.moves.length:0;
    set({gid:st&&st.id,go:g.go,sw:g.sw,park:g.park,t:"▶ 接著下",s:String(g.t).replace(/^.*：/,"")+(n>0?`・第 ${n} 手`:"")})}).catch(()=>{})}
/* 完全沒下過棋（跟原本首頁「🔰 第一次下象棋？」卡同一個判斷） */
const hmNew=()=>!store.get("campSeen",false)&&!Object.keys(store.get("record",{})).length&&!(typeof tsmProgNow==="function"&&tsmProgNow().any);   /* 11/11 第二輪問題 1：store "record"（m_record）其實沒有人寫，跟電腦下完的戰績在 xq_record——原本只要沒進過訓練營，下過幾十盤也是「🔰 立即開始」；改成也看 05b 狀態機的「有沒有任何進度」 */
/* 📜 今日推薦：從下方拉出原本首頁的「今天的路」卡 */
function hmRecSheet(){sheet("📜 今日推薦",b=>{if(typeof homePathHTML==="function"){b.innerHTML=homePathHTML();try{homePathBind(b)}catch(e){}b.querySelectorAll("button").forEach(x=>x.addEventListener("click",()=>setTimeout(()=>{if(location.hash!=="#/")closeSheet()},0),true))}
  else if(typeof homeRecHTML==="function"){b.innerHTML=homeRecHTML();try{homeRecBind(b)}catch(e){}b.querySelectorAll("[data-go]").forEach(x=>x.addEventListener("click",()=>closeSheet(),true))}
  else b.innerHTML='<p class="muted">今天先跟電腦下一盤吧！</p>'})}
/* 點 3D 角色＝我的角色：一顆透明按鈕跟著 07w 的角色（看它每格寫的 translate／scale 和畫布的大小） */
function hmMe(P){if(typeof WALK_BOT_MERGE!=="undefined"&&WALK_BOT_MERGE)return;   /* 回饋 802：角色兼小帥時，點角色由 07w 的小選單接手（裡面有「我的角色」） */const box=P.querySelector(".shw");if(!box)return;const btn=document.createElement("button");btn.type="button";btn.className="hm-me";btn.setAttribute("aria-label","我的角色");btn.style.display="none";P.append(btn);
  btn.onclick=e=>{e.stopPropagation();vibrate(5);location.hash="#/me"};
  const upd=()=>{if(!box.isConnected){mo.disconnect();return}const m=/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([\d.]+)\)/.exec(box.style.transform),cv=box.querySelector("canvas");
    if(!m||!cv||!box.classList.contains("on")||box.style.opacity==="0"){btn.style.display="none";return}
    const k=+m[3],cw=parseFloat(cv.style.width)||cv.clientWidth,ch=parseFloat(cv.style.height)||cv.clientHeight,L=parseFloat(cv.style.left)||0,T=parseFloat(cv.style.top)||0;
    Object.assign(btn.style,{display:"",left:(+m[1]+(L+cw*.28)*k).toFixed(1)+"px",top:(+m[2]+(T+ch*.12)*k).toFixed(1)+"px",width:(cw*.44*k).toFixed(1)+"px",height:(Math.max(0,-T-ch*.12)*k).toFixed(1)+"px"})};
  const mo=new MutationObserver(upd);mo.observe(box,{attributes:true,attributeFilter:["style","class"]});upd()}
/* 第 14 輪焦點順序：底部那一條（.hm-go-bar：position:fixed、z-index 30，畫面位置跟 DOM 順序無關）永遠是 P 的最後一個；
   之後才加進 P 的東西（07w 的角色按鈕、💬、角色小選單、我的角色…）都插到它前面。正在焦點上的東西不搬（搬了焦點會掉） */
function hmTail(P){const bar=P.querySelector(":scope>.hm-go-bar");if(!bar)return null;
  const fix=()=>{if(!P.isConnected||bar.parentNode!==P)return;const a=document.activeElement;let n=bar.nextSibling;while(n){const nx=n.nextSibling;if(!(a&&n.contains&&n.contains(a)))P.insertBefore(n,bar);n=nx}};
  fix();let mo=null;try{mo=new MutationObserver(()=>{if(!P.isConnected){mo.disconnect();return}fix()});mo.observe(P,{childList:true})}catch(e){}return mo}
function homeMap(v){const home=v.querySelector(".home");if(!home||v.querySelector(".home-page"))return;hmCss();
  const nw=hmNew(),standalone=isStandalone(),inst=OFF&&!standalone&&!(store.get("instAsk",null)||{}).no,app=OFF&&!standalone&&!xqNat()&&typeof xqGetApp==="function";   /* 12/10 下載量 PDCA v3（開發者選單「全做：商店優先」）：網頁版首頁多一顆「📲 下載 App」排在「加到主畫面」前面；原生 App 不出 */   /* 11/16 iMac 實機：原生 App 的 UA 有 XQQianqiuApp，自己判斷 display-mode 會漏掉、首頁出現「📲 加到主畫面」；改用 02-shell 的 isStandalone() */
  /* 開發者 11/11（截圖圈出石桌「著一盤」和底部「立即對局」重複，選「石桌改成同桌對弈」）：石桌旁本來就擺兩張石凳＝兩人面對面下（#/pvp）；
     跟電腦下、接著下、新手第一次都交給底部大按鈕（hmGoBar），石桌不再有新手天光和「第一次下象棋？」 */
  const lab=id=>id==="hmQuick"?HM_PVP_NM:id==="hmLearn"?xqHubName("learn"):id==="hmBattle"?xqHubName("battle"):HM_SPOTS.find(s=>s[0]===id)[3];
  const d=document.createElement("div");
  /* 11/13 寬版圖：先放一個空框量可用寬高，照比例挑圖（hmwPick），只載要用的那一張 */
  let hk="";try{if(HMW_ON&&hmwBase()){const t=document.createElement("div");t.className="shp-page cq home-page";v.insertBefore(t,home);hk=hmwPick(hmwMeasure(v,t));t.remove()}}catch(e){hk=""}
  const wv=typeof sw7HomeWx==="function"&&!hk?sw7HomeWx():"";   /* 11/14：季節／夜景變體先算好（三屏長卷要照這張挑左右兩屏） */
  d.innerHTML=`<div class="shp-page cq home-page" data-hmw="${hk}"${hk?` style="--hmSlT:${HMW[hk].sl}%"`:""}><img src="${hmRealFix(hk?hmwSrc(hk):`${hmDir()}${typeof hbIsCl==="function"&&hbIsCl()?"home_classic":"home"}.webp?v=${HM_IMGV}`)}" alt="${typeof hbIsCl==="function"&&hbIsCl()?"千秋時光之苑":"楚河渡口棋鎮"}"><div class="hm-fx" aria-hidden="true"></div>${hmFocusOrder(hmwSpots(hk)).map(([id,x,y])=>`<button class="shp-spot" id="${id}" style="left:${x}%;top:${y}%" aria-label="${esc(id==="hmQuick"?HM_PVP_AL:hmAl(lab(id)))}"><b>${esc(lab(id))}</b></button>`).join("")}${app?'<button class="hm-inst" id="hmApp" aria-label="下載 App">📲 下載 App</button>':""}${inst?'<button class="hm-inst" id="hmInst" aria-label="加到主畫面">📲 加到主畫面</button>':""}</div>`;
  const cw=hk==="l1610"?hmwClWv():"";   /* 11/28：經典世界用橫版＝記住是哪個變體；退回原圖時退回這個變體的直式圖 */
  const P=d.firstElementChild;v.insertBefore(P,home);home.classList.add("hb-hidden");P._hmSrc0=cw?`${hmDir()}home_${cw}.webp?v=${HM_IMGV}`:hk?`${hmDir()}${typeof hbIsCl==="function"&&hbIsCl()?"home_classic":"home"}.webp?v=${HM_IMGV}`:P.querySelector(":scope>img").getAttribute("src");if(cw)P._hmWv=cw;
  if(hk){const im1=P.querySelector(":scope>img");im1.onerror=()=>hmwFail(P)}   /* 寬版載不到＝先等 00-util 的 CDN 補抓，CDN 也失敗才退回原圖（W109） */if(typeof hbCss==="function")hbCss();else home.style.display="none";
  try{if(typeof hmpInit==="function")hmpInit(P,hk,wv)}catch(e){}   /* 11/14 三屏長卷（07hmp-pano.js）：千秋時光之苑、原圖、這個變體有長卷＝左右各接一屏 */
  {const im0=P.querySelector(":scope>img");if(wv&&im0){const pre=new Image();pre.onload=()=>{if(!im0.isConnected)return;P._hmSrc0=pre.src;try{if(typeof sw7SeaTurn==="function"&&sw7SeaTurn(P,im0,pre.src))return}catch(e){}im0.src=pre.src};pre.src=hmDir()+"home_"+wv+".webp?v="+HM_IMGV}}
  if(cw){const tm=setInterval(()=>{if(!P.isConnected){clearInterval(tm);return}try{hmWvRefresh(P)}catch(e){}},60000)}   /* 11/28：經典世界橫版也每分鐘問一次（跨入夜換下一張橫版，hmWvRefreshCl） */
  if(!hk){P._hmWv=wv;const tm=setInterval(()=>{if(!P.isConnected){clearInterval(tm);return}try{hmWvRefresh(P)}catch(e){}},60000)}   /* 11/17 第 28 輪 N28-1：首頁開著跨過入夜／天亮也換圖（hmWvRefresh） */   /* 回饋 811：下雪、下雨天換積雪版 home_snow／雨景版 home_rain（07w7-seasons.js 判斷；先載好再換，載不到留原圖） */
  const GO={hmShip:"#/adventure",hmBattle:"#/hub/battle",hmLearn:"#/hub/learn"};
  for(const[id]of HM_SPOTS){const b=P.querySelector("#"+id);if(!b)continue;   /* 寬版只換座標，id 跟點了去哪都一樣 */
    b.onclick=()=>{vibrate(5);if(GO[id]){location.hash=GO[id];return}if(id==="hmRec"){if(typeof TODAY_MAP_ON!=="undefined"&&TODAY_MAP_ON){location.hash="#/today";return}hmRecSheet();return}if(id==="hmQuick"){try{sessionStorage.setItem("xqFromHome","1")}catch(e){}try{if(window.XQNet&&XQNet.active&&XQNet.active()&&!XQNet.playing())XQNet.leave()}catch(e){}location.hash="#/pvp"}}}   /* 11/11：記下從首頁進來（07y hbFromHome：回首頁、不走後園） */
  {const ib=P.querySelector("#hmInst");if(ib)ib.onclick=e=>{e.stopPropagation();vibrate(5);installGuide(true)}}{const ap=P.querySelector("#hmApp");if(ap)ap.onclick=e=>{e.stopPropagation();vibrate(5);xqGetApp("web_home")}}
  hmGoBar(P,nw);try{hmSlogan(P,nw)}catch(e){}
  /* v5 改善單 R07：轉向／縮放時 07t3 ttFill 要 120ms 後才重排圖的寬度，這裡等 300ms 再推標籤（原本 resize 當下就推，量到的是還沒重排的舊圖） */
  {const cl=()=>{if(!P.isConnected)return;try{hmClamp(P)}catch(e){}},rs=()=>{if(!P.isConnected){removeEventListener("resize",rs);return}setTimeout(cl,300)};addEventListener("resize",rs);cl();requestAnimationFrame(cl);setTimeout(cl,60);setTimeout(cl,700);   /* 11/13 開發者截圖「今日推薦會左右抖一下」：原本 60 毫秒後才推回畫面內，第一幀先畫在超出畫面的位置；改成建好立刻推、下一幀前再推一次 */const im=P.querySelector(":scope>img");if(im)im.addEventListener("load",cl)}
  if(typeof shpFit==="function")shpFit(v);
  try{if(typeof shwPage==="function"&&SHIP_WALK_ON){P._hmwW=hmwWKey(P,hk);shwPage(v,hmwWalkCfg(hk,P),"home");hmMe(P)}}catch(e){}
  try{hmTail(P)}catch(e){}
  try{if(typeof zmPage==="function")zmPage(v,typeof hmpZoomOpt==="function"?hmpZoomOpt(P):null)}catch(e){}   /* 11/14：三屏長卷時放大後可以拖到左右兩屏 */
  document.body.classList.add("hm-on");const t=(typeof bgpEvery==="function"?bgpEvery:setInterval)(()=>{if(!P.isConnected){(typeof bgpStop==="function"?bgpStop:clearInterval)(t);if(!document.querySelector(".home-page"))document.body.classList.remove("hm-on")}},800)}
/* 12/21：頂欄放畫風切換鈕（只在首頁）。鈕跟帳號鈕（☁）包在同一個 #hmArtCol：寬螢幕 display:contents＝照常並排、畫風在左；
   400 寬以下上下疊成一欄（開發者選單選「窄螢幕寫實疊在雲上方」：中文 360、375 寬多一顆鈕會把標題擠到換行、英文 320 寬疊到時辰鐘）。
   帳號鈕由 07m6 acctChip 建（tr.before），比這裡早或晚都有：hmArtAdopt 把它收進來；離開首頁把它放回原位再拿掉這一欄。每次重畫首頁換新一顆（字樣跟著目前畫風） */
function hmArtHome(){let h="";try{h=location.hash||""}catch(e){}return h===""||h==="#"||h==="#/"}
function hmArtAdopt(){try{const col=document.getElementById("hmArtCol"),ac=document.getElementById("acctChip");if(col&&ac&&ac.parentNode!==col&&ac.parentNode===col.parentNode)col.append(ac)}catch(e){}hmArtFit()}
/* 12/22 複審：英文 441～594 寬標題「Xiangqi Qianqiu」被截、440 寬被擠到換行（main 不會）。放好後實量：先把畫風鈕藏起來量 main 的樣子（頂欄高、標題截不截），
   再依序試「照 CSS（500 以上有字）」→「只剩圖示 hm-ic」→「上下疊 hm-st」，挑第一個不比 main 差的；都不行就疊 */
function hmArtFit(){try{const col=document.getElementById("hmArtCol"),b=document.getElementById("hmArt"),tb=document.getElementById("topbar");if(!col||!b||!tb||!tb.getBoundingClientRect)return;
  const h1=tb.querySelector("h1"),pl=()=>{try{if(typeof clkPlace==="function")clkPlace()}catch(e){}},
    ol=()=>{const sm=tb.querySelector(".clk-box .clk-sm"),bx=sm&&sm.closest(".clk-box");if(!sm||!bx||!bx.getClientRects().length)return 0;const a=sm.getBoundingClientRect(),c=bx.getBoundingClientRect(),
      L=Math.max(a.left,c.left),R=Math.min(a.right,c.right),T=Math.max(a.top,c.top),B=Math.min(a.bottom,c.bottom);let n=0;
      for(const k of col.children){if(k.style&&k.style.display==="none")continue;const r=k.getBoundingClientRect();if(r.width&&Math.min(R,r.right)-Math.max(L,r.left)>2&&Math.min(B,r.bottom)-Math.max(T,r.top)>2)n++}return n},
    st=()=>(pl(),{h:Math.round(tb.getBoundingClientRect().height),ov:!!(h1&&h1.scrollWidth>h1.clientWidth+1),ol:ol()});
  /* W513：360 以下固定分兩排（標題、鈕一排，星晷、角色牌一排），不用再挑擺法 */
  const nw=(typeof innerWidth==="number"?innerWidth:999)<=360&&!!tb.classList&&tb.classList.contains("clk-on");if(tb.classList&&tb.classList.toggle)tb.classList.toggle("hm-nw",nw);if(nw){col.classList.remove("hm-ic","hm-st");b.style.display="";pl();hmArtFit.last={m:"hm-nw"};return}
  col.classList.remove("hm-ic","hm-st");b.style.display="none";const base=st();b.style.display="";let best=null;
  for(const m of ["","hm-ic","hm-st"]){col.classList.remove("hm-ic","hm-st");if(m)col.classList.add(m);const t=st();hmArtFit.last={base,t,m};
    if(t.h<=base.h+2&&(!t.ov||base.ov)&&t.ol<=base.ol){best=null;break}
    if(!best||t.ol<best.t.ol||(t.ol===best.t.ol&&(t.ov<best.t.ov||(t.ov===best.t.ov&&t.h<best.t.h))))best={m,t}}
  if(best){col.classList.remove("hm-ic","hm-st");if(best.m)col.classList.add(best.m);hmArtFit.last={base,t:best.t,m:best.m}}}catch(e){}
  try{if(typeof clkPlace==="function")clkPlace()}catch(e){}}   /* 每種擺法都先叫 clkPlace（07w8，星晷小字照真正的標題寬度重排、可能換兩行）再量，最後照選定的樣子再排一次。
   12/22 第三、四輪審查：星晷小字框（最少 160 寬、z-index 1）會蓋到鈕。ol＝這一欄有幾顆鈕跟小字重疊，不能比 main（藏起畫風鈕時帳號鈕）多；
   三種都不行就挑重疊最少、再來標題沒截、再來最矮的。鈕本身 z-index 2 疊在小字上面，一定點得到（窄螢幕小字被鈕擋一截是 main 帳號鈕原本就有的，另登工單） */
/* 12/22 iOS 建置 25 驗收（英文 iPhone 402 寬）：疊成一欄後 clkPlace 照真正的標題寬（137）把星晷小字框縮到最少 160，小字欄剩 96 寬、
   「Day 1 · Dongzhi」換兩行，小字往上長壓到標題「Qianqiu」。07w8 clkFitH 想加 #title 底下的留白，可是英文 ≤480 有 max-height:76px（07i18n），留白加不上去。
   建置 24 沒事是因為第一次開 App 量到的標題比較寬（帳號鈕還沒放進來），框有 244 寬。英文 440（並排）、中文 320（並排）也一樣疊。改法（首頁有畫風鈕時，三種擺法都做）：
   ⓪ 放寬後星晷框（z-index 1）橫向會蓋到 #topRight 的鈕下半截，所以首頁有這一欄時 #topRight 疊在框上面（z-index 2），點得到；
   ① 上下疊一欄時，這一欄和右邊的 #topRight 都靠上（align-self:flex-start），頂欄變高時鈕不跟著置中往下移、鈕在上排、小字在下排；
      並排（含 400 寬以下 media 預設疊一欄、沒有 hm-st 的那種）時先照 main 置中，小字疊到鈕才加 hm-up 讓這一欄、兩顆鈕和 #topRight 靠上，再量一次；
   ② clkFitH 前：小字框最寬放到 #topRight 右緣（小字在頂欄最底下，鈕在上面，不用擠在標題寬度裡）；
   ③ clkFitH 後：一行一行量小字（陸上那層和船上「✶」那層都量，兩層輪流淡入淡出），哪一行跟這一欄或 #topRight 的鈕上下左右疊到，
      就把 #title 底下的留白和 max-height 一起加到小字移到鈕的下面（最多 28px，頂欄跟著變高一點；英文 ≤360 的留白是 07i18n 的 60px!important，所以行內也要寫 important 才蓋得過）。沒疊到就不加；首頁沒有畫風鈕（別的頁）就什麼都不做，跟 main 一樣 */
function hmClkClear(pre){try{const col=document.getElementById("hmArtCol"),tb=document.getElementById("topbar"),h=document.getElementById("title"),bx=tb&&tb.querySelector(".clk-box"),sm=bx&&bx.querySelector(".clk-sm");
  if(pre&&col)col.classList.remove("hm-up");   /* 上次加的先拿掉（星晷關了也要拿掉，不然鈕一直靠上） */
  if(!hmArtHome())return;   /* 換頁時這一欄要 70ms 後才拿掉：別的頁不放寬、不量（審查 #876） */
  if(!col||!h||!sm||!tb.classList.contains("clk-on")||!bx.getClientRects().length||!tb.getBoundingClientRect)return;
  const T=tb.getBoundingClientRect(),tr=document.getElementById("topRight");
  if(pre&&tb.classList.contains("hm-nw")){const mc=document.getElementById("meChip");if(mc){const w=Math.floor(mc.getBoundingClientRect().left-T.left-bx.offsetLeft-6);if(w>0)bx.style.maxWidth=w+"px";tb.style.setProperty("--nwx",Math.max(0,Math.ceil(mc.getBoundingClientRect().height)-40)+"px")}return}   /* W513 分兩排：小字框到角色牌左邊為止 */
  if(pre){if(tr){const w=Math.floor(tr.getBoundingClientRect().right-T.left-bx.offsetLeft);if(w>(parseFloat(bx.style.maxWidth)||0))bx.style.maxWidth=w+"px"}return}
  const need=()=>{const btn=[...col.children,...(tr?tr.querySelectorAll("button,.ib,[role=button]"):[])].filter(k=>k.getClientRects().length).map(k=>k.getBoundingClientRect());
    const ln=[],w=document.createTreeWalker(sm,4);let n;while((n=w.nextNode())){if(!n.data.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const c of r.getClientRects())if(c.width)ln.push(c)}
    let d=0;for(const c of ln)for(const b of btn)if(Math.min(c.right,b.right)-Math.max(c.left,b.left)>1&&b.bottom>c.top&&b.top<c.bottom)d=Math.max(d,Math.ceil(b.bottom+2-c.top));return d};
  let dy=need();if(dy>0&&!col.classList.contains("hm-st")){col.classList.add("hm-up");dy=need()}
  if(dy>0){dy=Math.min(dy,28);const cs=getComputedStyle(h),pb=parseFloat(cs.paddingBottom)||0,mh=parseFloat(cs.maxHeight);h.style.setProperty("padding-bottom",(pb+dy)+"px","important");if(mh>0)h.style.setProperty("max-height",(mh+dy)+"px","important")}
  hmClkClear.last={dy,up:col.classList.contains("hm-up")}}catch(e){}}
if(typeof clkFitH==="function"){const f0=clkFitH;clkFitH=function(){try{const h=document.getElementById("title");if(h&&h.style)h.style.removeProperty("max-height")}catch(e){}
  try{hmClkClear(1)}catch(e){}const r=f0.apply(this,arguments);try{hmClkClear()}catch(e){}return r}}
function hmArtTop(){try{let col=document.getElementById("hmArtCol");const old=document.getElementById("hmArt");
  if(!hmArtHome()){try{document.getElementById("topbar").classList.remove("hm-nw")}catch(e){}if(old)old.remove();if(col){const ac=document.getElementById("acctChip");if(ac&&ac.parentNode===col)col.before(ac);col.remove()}return}
  const tr=document.getElementById("topRight");if(!tr||!tr.parentNode)return;if(!col){col=document.createElement("span");col.id="hmArtCol";tr.before(col)}
  const b=hmArtBtn();if(old)old.remove();col.prepend(b);hmArtAdopt();setTimeout(hmArtAdopt,60);setTimeout(hmArtAdopt,400)}catch(e){}}
if(typeof window!=="undefined"&&window.addEventListener){addEventListener("hashchange",()=>setTimeout(hmArtTop,70));addEventListener("resize",()=>{clearTimeout(hmArtFit.t);hmArtFit.t=setTimeout(hmArtFit,120)})}
if(typeof Home==="function"){const f0=Home;Home=function(v,hub){const r=f0.apply(this,arguments);try{if(HOME_MAP_ON&&!hub)homeMap(v)}catch(e){}try{if(!hub)hmArtTop()}catch(e){}return r}}
/* 開發者 11/11 選 ChatGPT UI 報告 UI-03：所有場景標籤（首頁、學習、對戰、設定、渡口…的 .shp-spot）上下各多 9px、左右各多 4px 的透明點選範圍，
   看起來一樣大，手指點偏一點也點得到（設定頁的小標籤原本只有約 24px 高）；::after 已經拿去做呼吸光，這裡用 ::before */
/* v5 改善單 R07（有效命中區）：上面那條「上下 9px、左右 4px」量出來不夠——::before 是從框線內緣往外擴，設定頁 23.6px 高的小標籤實際只有約 38.6px 高，也沒有管相鄰標籤的點選範圍會不會疊到。改成：
   ① 樣式（JS 還沒算之前的底線）：每個方向至少擴 4px，而且整塊至少 44×44（min() 算出要擴多少）；::before 不再跟著圓角（圓角的角落點不到），是方的。
   ② r07Hit：每頁標籤畫好、圖重排、字級改變、換頁後，量出同一個框裡所有場景標籤（首頁、學習、對戰、設定、棋譜庫、渡口的 .shp-spot，星槎的 .shp-hs，渡口景點 .po-sight），
      用 r07Solve 算每個標籤的點選範圍：先以標籤為中心擴成至少 44×44（每邊至少多 4px），超出圖（或畫面左右）就往內挪；兩個標籤的點選範圍疊到＝在兩個標籤之間的空隙正中間切開，
      切完不到 44 就往另一邊補；最後一輪只切不補，保證相鄰點選範圍不重疊。算好寫進每個標籤的 --r7l／--r7r／--r7t／--r7b。
      標籤本身就疊在一起、或兩個標籤中間空隙不夠各分 44 的，記在 r07HitReport()（瀏覽器主控台打 r07HitReport() 可以看這一頁每個標籤的點選範圍大小和問題）。
   ③ 高對比圖示（html[data-hicon]）的 .hot 標籤 ::before 是右上角的「！」徽章，原本被這裡的 inset 拉到左上角；這種標籤讓給徽章（left、bottom 改回 auto），不擴點選範圍。
   r07Solve 是純計算，tools/r07-hitcheck.js（工作區 r07\tools）用同一段程式在 390×844、375×667 換算各頁座標表檢查重疊；改這段要保留 R07SOLVE 標記 */
const R07_HIT_ON=true;
const R07_HIT_SEL=".shp-spot,.shp-hs,.po-sight";
/*R07SOLVE{*/
function r07Solve(L,o){o=o||{};const M=o.min||44,pd=o.pad==null?4:o.pad,B=o.b||{l:-1e9,t:-1e9,r:1e9,b:1e9},iss=[];
  const H=L.map(a=>{const w=Math.max(a.w+2*pd,M),h=Math.max(a.h+2*pd,M),cx=a.x+a.w/2,cy=a.y+a.h/2,q={l:cx-w/2,r:cx+w/2,t:cy-h/2,b:cy+h/2};
    if(q.l<B.l){const d=Math.max(0,Math.min(B.l-q.l,a.x-q.l));q.l+=d;q.r+=d}else if(q.r>B.r){const d=Math.max(0,Math.min(q.r-B.r,q.r-a.x-a.w));q.l-=d;q.r-=d}
    if(q.t<B.t){const d=Math.max(0,Math.min(B.t-q.t,a.y-q.t));q.t+=d;q.b+=d}else if(q.b>B.b){const d=Math.max(0,Math.min(q.b-B.b,q.b-a.y-a.h));q.t-=d;q.b-=d}
    return q});
  const ov=(p,q)=>Math.min(p.r,q.r)-Math.max(p.l,q.l)>.5&&Math.min(p.b,q.b)-Math.max(p.t,q.t)>.5,bad=new Set();
  const split=(i,j,grow)=>{const a=L[i],b=L[j],gx=Math.max(b.x-a.x-a.w,a.x-b.x-b.w),gy=Math.max(b.y-a.y-a.h,a.y-b.y-b.h);
    if(gx<-.5&&gy<-.5){bad.add(i+","+j);return false}   /* 兩個標籤本身疊超過半個像素：切不開，留給報告 */
    if(gx>=gy){const[p,A,q,C]=a.x<b.x?[H[i],a,H[j],b]:[H[j],b,H[i],a],m=(A.x+A.w+C.x)/2;p.r=Math.min(p.r,m);q.l=Math.max(q.l,m);
      if(grow){if(p.r-p.l<M)p.l=Math.max(B.l,p.r-M);if(q.r-q.l<M)q.r=Math.min(B.r,q.l+M)}}
    else{const[p,A,q,C]=a.y<b.y?[H[i],a,H[j],b]:[H[j],b,H[i],a],m=(A.y+A.h+C.y)/2;p.b=Math.min(p.b,m);q.t=Math.max(q.t,m);
      if(grow){if(p.b-p.t<M)p.t=Math.max(B.t,p.b-M);if(q.b-q.t<M)q.b=Math.min(B.b,q.t+M)}}
    return true};
  for(let it=0;it<10;it++){let ch=false;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(ov(H[i],H[j])&&split(i,j,it<7))ch=true;if(!ch&&it>=7)break;if(!ch&&it<7)it=6}
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){if(bad.has(i+","+j))iss.push({t:"label",i,j});else if(ov(H[i],H[j]))iss.push({t:"overlap",i,j})}
  H.forEach((q,i)=>{const w=Math.min(q.r,B.r)-Math.max(q.l,B.l),h=Math.min(q.b,B.b)-Math.max(q.t,B.t);if(w<M-.5||h<M-.5)iss.push({t:"small",i,w:Math.round(w*10)/10,h:Math.round(h*10)/10})});
  return{H,iss}}
/*}R07SOLVE*/
let R07_LAST=[];
function r07Hit(){if(!R07_HIT_ON)return;const G=new Map(),V=document.getElementById("view"),vr=V?V.getBoundingClientRect():null;R07_LAST=[];
  document.querySelectorAll(R07_HIT_SEL).forEach(e=>{if(!e.getClientRects().length||!e.offsetWidth)return;const C=e.offsetParent;if(!C)return;if(!G.has(C))G.set(C,[]);G.get(C).push(e)});
  G.forEach((E,C)=>{const cr=C.getBoundingClientRect(),k=C.offsetWidth?cr.width/C.offsetWidth:1;if(!k||!cr.width)return;
    const pano=!!(vr&&C.classList&&C.classList.contains("hmp-on")),E2=E.filter(e=>{if(getComputedStyle(e).visibility==="hidden")return false;if(!pano)return true;const q=e.getBoundingClientRect();return q.right>vr.left&&q.left<vr.right});if(!E2.length)return;   /* 11/14 首頁三屏長卷（07hmp）：鏡頭照不到的那兩屏標籤這次不算（照舊用樣式的 44×44 底線），鏡頭停好會再算一次 */
    const clip=getComputedStyle(C).overflowX!=="visible",W=cr.width/k,Hh=cr.height/k;let l=clip?0:-1e9,r=clip?W:1e9;
    if(vr&&V.contains(C)){l=Math.max(l,(vr.left-cr.left)/k);r=Math.min(r,(vr.right-cr.left)/k)}
    const L=E2.map(e=>{const q=e.getBoundingClientRect();return{x:(q.left-cr.left)/k,y:(q.top-cr.top)/k,w:q.width/k,h:q.height/k}});
    const S=r07Solve(L,{b:{l,r,t:clip?0:-1e9,b:clip?Hh:1e9}});
    E2.forEach((e,i)=>{const a=L[i],q=S.H[i],cs=getComputedStyle(e),own=a.w/(e.offsetWidth||a.w)||1,bl=parseFloat(cs.borderLeftWidth)||0,br=parseFloat(cs.borderRightWidth)||0,bt=parseFloat(cs.borderTopWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0;
      const f=v=>(Math.round(v*10)/10)+"px";e.style.setProperty("--r7l",f((q.l-a.x)/own-bl));e.style.setProperty("--r7r",f((a.x+a.w-q.r)/own-br));e.style.setProperty("--r7t",f((q.t-a.y)/own-bt));e.style.setProperty("--r7b",f((a.y+a.h-q.b)/own-bb))});
    const nm=i=>(E2[i].textContent||E2[i].id||"").trim().slice(0,16);
    R07_LAST.push({box:C.className||C.id,hit:S.H.map((q,i)=>({label:nm(i),w:Math.round(Math.min(q.r,r)-Math.max(q.l,l)),h:Math.round(Math.min(q.b,clip?Hh:1e9)-Math.max(q.t,clip?0:-1e9))})),
      issues:S.iss.map(z=>z.t==="small"?{t:"不足44",label:nm(z.i),w:z.w,h:z.h}:{t:z.t==="label"?"標籤本身相疊":"點選範圍相疊",a:nm(z.i),b:nm(z.j)})})});
  try{if(typeof r07MenuSync==="function")r07MenuSync()}catch(e){}}
function r07HitReport(){try{r07Hit()}catch(e){}return R07_LAST}
function r07HitSoon(d){if(r07HitSoon.t)return;r07HitSoon.t=setTimeout(()=>{r07HitSoon.t=0;requestAnimationFrame(()=>{try{r07Hit()}catch(e){}})},d||150)}
(()=>{try{const s=document.createElement("style");s.id="spotHit";s.textContent=`.shp-spot::before,.shp-hs::before,.po-sight::before{content:"";position:absolute;
  left:var(--r7l,min(-4px,calc((100% - 44px) / 2)));right:var(--r7r,min(-4px,calc((100% - 44px) / 2)));top:var(--r7t,min(-4px,calc((100% - 44px) / 2)));bottom:var(--r7b,min(-4px,calc((100% - 44px) / 2)))}
html[data-hicon] .shp-spot.hot::before,html[data-hicon] .shp-hs.hot::before{left:auto;bottom:auto}`;document.head.append(s)}catch(e){}
  try{if(!R07_HIT_ON)return;const go=()=>r07HitSoon();addEventListener("resize",()=>r07HitSoon(300));addEventListener("hashchange",()=>{r07HitSoon(450);setTimeout(go,1500);setTimeout(go,4500)});
    addEventListener("pointerup",()=>r07HitSoon(300),true);addEventListener("click",()=>r07HitSoon(300),true);
    document.addEventListener("load",e=>{if(e.target&&e.target.tagName==="IMG")r07HitSoon()},true);
    const V=document.getElementById("view");if(V)new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&(n.matches(R07_HIT_SEL)||n.querySelector(R07_HIT_SEL))){r07HitSoon();return}}).observe(V,{childList:true,subtree:true});
    new MutationObserver(go).observe(document.documentElement,{attributes:true,attributeFilter:["data-fz","data-hicon","class"]});
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(go);go()}catch(e){}})();
/* 11/17 第 28 輪 N28-1（測試員 B）：首頁開著跨過入夜（17:31）只蓋了月夜層，底圖還是白天那張，重新開首頁才是畫好的夜景圖；西市、觀星臺會當場換 →
   首頁每分鐘問一次 07w7 sw7HomeWx()（季節、晨昏、夜景、雨雪變體），跟開頁時挑的不一樣就換：先把新的中間那張、長卷左右兩屏（07hmp，有的話）都載好再一起換，不閃白；
   載不到就留原來那張。換好之後 07w7 重畫一次（月夜層只在沒換到夜景圖時才蓋，換到了就拿掉）。天亮、換季、晨昏同樣處理。寬版（07z hmw，沒有變體時才用）不在這裡換 */
/* 11/28：經典世界橫版開著跨過入夜／天亮：先載好下一張橫版，再原地換圖和入口（秋夜的山門位置不同）；載不到就留著現在這張 */
function hmWvRefreshCl(P){const wv=hmwClWv();if(!wv||wv===P._hmWv)return false;const s0=hmwSrc("l1610"),s=typeof hmRealFix==="function"?hmRealFix(s0):s0,im=new Image();P._hmWvBusy=true;
  im.onload=()=>{P._hmWvBusy=false;if(!P.isConnected||P.dataset.hmw!=="l1610")return;P._hmWv=wv;P._hmSrc0=`${hmDir()}home_${wv}.webp?v=${HM_IMGV}`;hmwSet(P,"l1610");   /* 退回直式時退回新的這個變體（iMac Claude 2 驗 #256：原本退回開頁時那張白天圖） */try{if(typeof sw7Tick==="function")sw7Tick()}catch(e){}};
  im.onerror=()=>{P._hmWvBusy=false};im.src=s;return true}
function hmWvRefresh(P){if(P&&P.isConnected&&!P._hmWvBusy&&P.dataset.hmw==="l1610"&&HMW_CL.has(P._hmWv||""))return hmWvRefreshCl(P);
  if(!P||!P.isConnected||P.dataset.hmw||P._hmWvBusy)return false;const wv=typeof sw7HomeWx==="function"?sw7HomeWx():"";if(!wv||wv===P._hmWv)return false;
  const im0=P.querySelector(":scope>img");if(!im0)return false;let cl=false;try{cl=typeof hbIsCl==="function"&&hbIsCl()}catch(e){}
  const pv=typeof hmpVar==="function"?hmpVar("",wv,cl):"",srcs=[hmDir()+"home_"+wv+".webp?v="+HM_IMGV].concat(pv&&typeof hmpSrc==="function"?[hmpSrc(pv,"l"),hmpSrc(pv,"r")]:[]);
  P._hmWvBusy=true;let left=srcs.length,fail=false;const done=()=>{if(--left)return;P._hmWvBusy=false;if(fail||!P.isConnected)return;
    im0.src=srcs[0];P._hmSrc0=srcs[0];P._hmWv=wv;P._hmpWv=wv;try{if(typeof hmpSet==="function")hmpSet(P,P.dataset.hmw||"")}catch(e){}try{if(typeof sw7Tick==="function")sw7Tick()}catch(e){}};
  for(const s of srcs){const im=new Image();im.onload=done;im.onerror=()=>{fail=true;done()};im.src=s}return true}
