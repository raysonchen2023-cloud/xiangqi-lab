/* ================= 🏺 我的角色收藏「棋鎮書齋珍藏牆」（42 案第 8 頁：Gemini 方案 1，Claude 依考究清單修正；考究說明 park/studymap/考究說明.md，史學顧問 11/9 核過）=================
   圖：park/studymap/study_day_v3.png（白天）、study_night_v1.png（夜景，加一盞油盞），都是 896×1200（3:4）→ tools/process_art.py MAPS「studymap」→ art/studymap/ → data/studymap/。
     灰階版不另外畫，由程式用 CSS 濾鏡從主圖轉。座標 MZ_* 都是照實際的圖（896×1200 像素）量的。
   包一層 Me(v)：上面的 3D 舞台（me-stage）照舊；舞台下面原本的官階／修為、提示棋等四格、四扇窗（棋盤、棋譜、秘境棋友、珍品）、
     園子棋友卡（園子棋友、棋史卡、輿圖遊歷、消寒圖）、千秋大百科卡全部藏起來（還在頁面裡），改成一面書齋珍藏牆（.shp-page.cq）；
     本命修行卡不藏，照回饋 828 跟著圖下其他內容一起收進頂欄「📜」面板（07w 的 xqSheetAuto 自動做）。
     點牆上的東西＝點原本那一顆（原本的冊子、清單、百科照舊打開）：
       亮格櫃下面的門＝珍品（亮格 12 格照收集比例一格一格從淡墨轉成彩色）；書格上疊的棋枰＝棋盤收藏；書格裡的函套書＝棋譜收藏；六扇小圍屏＝秘境棋友；
       書信匣＝園子棋友（有新信點朱點）；畫缸＝棋史卡；牆上輿圖＝輿圖遊歷（13 站逐站點亮）；空白立軸＝消寒圖（程式畫一枝素梅 81 瓣，逐瓣染紅）；
       一函類書＝千秋大百科；印匣（畫面上 6 方小印）＝千秋印譜（開發者 11/9 改；點了打開 07i2-seal.js sealBook，小字寫金印幾方／13）；木牌＝官階（寫官階名）；宣德爐式銅爐＝修為（爐煙高低）；
       青瓷蓋罐、漆盒＝棋罐、提示棋（寫數量）。
   角色：走路角色（07w shwMount，記憶名 "study"）在畫桌前、櫃子前的地板上走，左邊走道連前後；點收藏＝走過去、轉身揮手，那一類收滿＝歡呼；左下角是出口（07w SHW_EXITS.study，824）。
     走路角色沒出現時（prefers-reduced-motion、3D 載不到）改由舞台上的 3D 角色轉向揮手（mzAct）。
   點畫裡沒有標籤的東西（亮格 12 件器物、櫃身、書格、畫桌、夜裡的油盞）＝07w6 sciPage 說明小卡，說明取自考究說明。
   右下角的竹籤筒（07t3）只看標籤讓位（標籤加 data-hs），畫缸的標籤放在畫缸左邊，不會被籤筒蓋住；捲動時重算讓位。字最小 13px。
   開關 STUDYMAP_ON（false＝照舊）、MZ_WALK_ON（走路角色）；圖片網址帶 MZ_IMGV；前綴 mz */
const STUDYMAP_ON=true,MZ_WALK_ON=false;
const MZ_IMGV="2510";
const MZ_W=896,MZ_H=1200;
/* 亮格 12 格：直線 x、橫線 y（像素） */
const MZ_CX=[61,141,221,302,381],MZ_CY=[247,340,432,520];
const mzGrid=(X,Y)=>{const c=[];for(let r=0;r<3;r++)for(let k=0;k<4;k++)c.push([X[k],Y[r],X[k+1],Y[r+1]]);return c};
const MZ_CELLS=mzGrid(MZ_CX,MZ_CY);
/* hspx 開發者 11/13「有破圖，多一個藍色背景」：經典世界的書房會換成 study_*_classic.webp（07y xqClImg；768×1376、另一張畫，櫃子比較低），亮格淡墨格卻照原版 896×1200 的座標疊，
   整排往上錯位（最上一排落在櫃子上方的窗格上，淡墨後變成一塊藍灰色）。經典版另外量（圖片像素：直線 x 51、118、188、258、324，橫線 y 445、533、623、708），
   換算成原版座標（兩張圖都是撐滿同一個框），背景裁切、位置的算法不用改 */
const MZ_CELLS_CL=mzGrid([51,118,188,258,324].map(x=>x*MZ_W/768),[445,533,623,708].map(y=>y*MZ_H/1376));
/* 入口：[id, 左, 上, 右, 下, 標籤, 標籤錨點 x, y, a＝標籤在錨點上面／m＝置中／b＝在下面]（像素） */
const MZ_SPOTS=[["mzZhen",62,622,381,735,"珍品",221,668,"m"],["mzBoard",469,483,621,566,"棋盤",545,488,"a"],["mzSecret",637,429,832,560,"秘境棋友",735,494,"m"],
  ["mzKifu",445,580,860,712,"棋譜",540,668,"m"],["mzXh",457,15,589,422,"消寒圖",523,64,"m"],["mzYu",610,37,896,247,"輿圖",790,96,"m"],["mzRank",637,286,870,370,"官階",753,328,"m"],
  ["mzSeal",95,800,364,875,"千秋印譜",232,798,"a"],["mzXp",367,800,434,874,"修為",390,880,"b"],["mzLetter",444,806,512,874,"園子棋友",478,798,"a"],["mzCodex",512,780,618,874,"千秋大百科",555,880,"b"],
  ["mzJar",618,790,679,866,"棋罐",648,792,"a"],["mzBox",680,815,738,866,"提示棋",690,880,"b"],["mzHist",745,885,862,1010,"棋史卡",725,1045,"m"]];   /* hspx 11/10「排版怪怪的」：棋譜標籤移到左邊那疊藍書上（原本在棋罐正上方疊成一串）、提示棋往左讓開筆筒 */   /* 棋史卡的標籤放在畫缸左邊：右下角是竹籤筒，標籤放在畫缸上會被蓋住 */
/* 走路角色座標表（07w shwMount）：地板只有兩條——畫桌前（上 97.5%）、櫃子和書格前（上 64%，桌面後緣上面那一條），左邊走道（左 3.5%）連起來；不從桌下、畫缸後面穿過 */
const SHW_MZ={W:MZ_W,H:MZ_H,el:18,h:[.12,97,.0005],home:"home",look0:[47,120],
  N:{home:[47,97.5],lx:[3.5,97.5],fL:[14,97.5],fS:[27,97.5],fC:[56,97.5],fR:[65,97.5],fJ:[74,97.5],fH:[80.5,98],bl:[3.5,64],bCab:[22,64],bMid:[42,64],bShelf:[58,64],bS2:[74,64],bR:[90,64]},
  E:"lx-fL fL-fS fS-home home-fC fC-fR fR-fJ fJ-fH lx-bl bl-bCab bCab-bMid bMid-bShelf bShelf-bS2 bS2-bR",
  HS:{mzZhen:["bCab",24,44,"wave"],mzBoard:["bShelf",61,44,"wave"],mzSecret:["bS2",82,41,"wave"],mzKifu:["bS2",72,54,"wave"],mzXh:["bShelf",58,18,"wave"],mzYu:["bR",84,12,"wave"],mzRank:["bR",84,27,"bow"],
    mzSeal:["fS",26,70,"wave"],mzXp:["home",45,70,"bow"],mzLetter:["fC",54,70,"wave"],mzCodex:["fR",63,69,"wave"],mzJar:["fJ",72,69,"wave"],mzBox:["fJ",79,70,"wave"],mzHist:["fH",90,80,"wave"]}};
/* 出口（回饋 824）：左下角，從左邊走道往左走出去；點左下這一塊（左 0～9%、上 86～100%）＝出口 */
if(typeof SHW_EXITS!=="undefined"&&SHW_EXITS&&!("study" in SHW_EXITS))SHW_EXITS.study={at:"lx",out:[-9,97.5],r:[0,86,9,100]};
/* W107-L iPad 橫向專用圖（l1610，2560×1600；Windows Claude 1 11/25 量，output/w107-ipad/l1610/studymap/study_day_classic_l1610.json）：
   經典版、原圖版共用同一套座標（直式原本兩張圖構圖不同、各自一套；橫式統一成一套）；夜景沒有橫式圖＝照舊原圖。座標都是橫式圖像素：
   spots 入口（格式同 MZ_SPOTS，錨點是點選範圍上緣中間，對齊照原本）、cells 亮格 12 格、plum 消寒圖畫心、yu 輿圖畫心（原本 13 站照比例放進來）、
   smoke 修為小三足鼎口（爐煙）、dot 園子棋友新信朱點。新圖沒有香爐和秘境那件：修為＝多寶格第一排的小三足鼎、秘境棋友＝多寶格右下的太湖石擺件。
   W197（11/27 外部唯讀審核第 10 項；11/29 iMac Claude 1，hspass 照推薦）：這兩件同時也是亮格第 3、12 格的器物，原本熱區整塊蓋在器物上，點格子中央只開功能、看不到器物說明。
   改成熱區不蓋格子中央：修為從櫃頂（300）往下到鼎口上方（390，還包著爐煙 384），標籤從上緣往下長在鼎的上面；秘境棋友移到第 12 格下緣（848～882，櫃門上緣），標籤以上緣為中心；
   格子中央交給 07w6 跳器物說明。錨點在上緣、對齊方式跟直向一樣（test-scene-wide-study.js 的規矩）。
   爐煙照舊從鼎口冒（smoke），熱區高度變了，煙的高度照原本熱區的高（smokeH＝107，原本 379～486）換算，煙不會變短。
   書齋牆在 3D 舞台下面，不是整頁場景：橫向用橫式圖時滿寬、照圖原本的高、往下捲（跟直向回饋 885 同一套），不用 07fl 的 cover 填滿；
   選圖照整個畫面量（07sw scwPre 的量法：圖框當成在最上面），不照牆實際的位置量——iPad 直拿時舞台下面剩的空間比較寬，照實際位置量會在直向誤換成橫式圖（見 mzScwSync）。
   這一頁沒有走路角色（MZ_WALK_ON＝false），不給路網；07w6 物件說明在橫式圖上改用 wide 那份座標（W165：亮格 12 件器物；其他物件橫式還沒量，橫放時點不出說明） */
const MZ_L={W:2560,H:1600,
  spots:[["mzZhen",115,883,678,1254,"珍品",397,883,"m"],["mzBoard",947,952,1147,1062,"棋盤",1047,952,"a"],["mzSecret",568,848,671,882,"秘境棋友",619,848,"m"],["mzKifu",1157,942,1313,1070,"棋譜",1235,942,"m"],
    ["mzXh",1157,77,1395,819,"消寒圖",1276,77,"m"],["mzYu",1608,102,2419,538,"輿圖",2013,102,"m"],["mzRank",1800,594,2248,760,"官階",2024,594,"m"],["mzSeal",768,942,955,1062,"千秋印譜",861,942,"a"],
    ["mzXp",422,300,520,390,"修為",471,300,"b"],["mzLetter",1331,952,1462,1062,"園子棋友",1396,952,"a"],["mzCodex",1498,883,1651,1070,"千秋大百科",1574,883,"b"],["mzJar",1677,916,1792,1062,"棋罐",1734,916,"a"],
    ["mzBox",1836,952,1920,1055,"提示棋",1878,952,"b"],["mzHist",1966,960,2086,1062,"棋史卡",2026,960,"m"]],
  cells:[[120,333,256,499],[261,333,402,499],[402,333,543,499],[543,333,684,499],[120,504,256,671],[261,504,402,671],[402,504,543,671],[543,504,684,671],[120,676,256,845],[261,676,402,845],[402,676,543,845],[543,676,684,845]],
  plum:[1183,218,1370,768],yu:[1638,128,2386,512],smoke:[468,384],smokeH:107,dot:[1434,968]};
if(typeof SCW!=="undefined"){const e={ready:true,f:"studymap/study_day_classic_l1610",w:2560,h:1600,safe:{l:.12,r:.12,t:.05,b:.10},fx:{mz:MZ_L}};
  SCW["studymap/study_day_classic"]=e;SCW["studymap/study_day"]=Object.assign({},e,{f:"studymap/study_day_l1610"})}
/* W262：書齋出口直式圖放牆外上方、橫式圖放回牆裡（說明見 mzMount 掛 07sw 的地方） */
function mzExitPlace(W){if(!W||!W.isConnected)return;const pv=W.previousElementSibling,row0=pv&&pv.classList&&pv.classList.contains("mz-exrow")?pv:null;
  const inW=W.querySelector(":scope>.ex-spot"),inR=row0&&row0.querySelector(".ex-spot");
  if(!W.dataset.scw){if(!inW)return;if(inR){inW.remove();return}const row=row0||document.createElement("div");if(!row0){row.className="mz-exrow";W.before(row)}inW.classList.add("mz-exout");row.append(inW);return}
  if(inR&&!inW){inR.classList.remove("mz-exout");W.append(inR);try{if(typeof exIn==="function")exIn(inR)}catch(e){}}else if(inR)inR.remove();if(row0&&!row0.children.length)row0.remove()}
/* 點畫裡的東西看說明（07w6 sciPage）：亮格 12 件器物照格子順序（上排左到右、中排、下排） */
const MZ_RELIC=[["青瓷玉壺春瓶","細頸、圓肚的青瓷瓶{{yuan:，宋元以來很常見的瓶形{{ming:，明代書齋常拿來插一兩枝花}}}}。"],["甜白瓷杯","{{ming:明代永樂年間景德鎮燒的白瓷，白得像糖霜一樣，所以叫「甜白」。}}{{<ming:這是一隻潔白的瓷杯，白得像一層糖霜，摸起來溫溫潤潤的。}}","{{ming:甜白}}{{<ming:白}}瓷杯"],
  ["仿古銅鼎","照商周青銅鼎的樣子鑄的小鼎。{{ming:明代文人喜歡收藏仿古的銅器，擺在架上賞玩。}}"],["玉璧","中間有圓孔的扁圓玉器，很早就有，古人當作禮器和佩玉；放在書齋裡是一件古玩。"],
  ["硯","磨墨用的石頭，文房四寶之一。墨條加一點清水在硯上磨，就有墨汁可以寫字。"],["竹筆筒","截一段粗竹子做成，用來插毛筆{{ming:，明代的書桌上很常見}}。"],
  ["香盒","放香料的小圓盒，要焚香的時候從這裡取，常常跟香爐擺在一起。"],["青瓷水盂","盛清水的小罐子，磨墨時用小匙舀一點水到硯台上。"],
  ["銅臥羊鎮紙","一隻四腳收在身下的小銅羊，底部平平的。寫字、畫畫時用它壓住紙，紙才不會被風吹動。{{ming:明代書房常用這種銅臥獸鎮紙。}}"],["漆盒","木胎上一層一層塗漆做成的小盒子，可以收小東西。"],
  ["白瓷小罐","素白、沒有花紋的小罐子，放在亮格裡當擺設。"],["供石（太湖石類）","顏色淺、到處是孔洞的石頭，放在小木座上欣賞它的形狀。{{ming:明代林有麟寫過一本專講石頭的《素園石譜》。}}"]];
const MZ_SCI=[{n:"明式亮格櫃",nd:"{{ming:明式}}亮格櫃",t:"上面開敞的格子擺東西給人看，下面有門可以收東西。{{ming:明代的亮格櫃通常只有一到兩層亮格，這裡為了放 12 件珍品改成 3 層 4 格。}}{{<ming:這裡為了放 12 件珍品，做成 3 層 4 格。}}點下面的櫃門，打開珍品冊。",
    s:[[[50,205],[422,205],[422,247],[50,247]],[[381,247],[426,247],[426,742],[381,742]],[[47,247],[61,247],[61,742],[47,742]]]},
  {n:"矮書格",t:"放書和棋具的木格子。上面擺著疊起來的棋枰和六扇折疊的小圍屏（桌屏），裡面是線裝書和藍布函套書。",s:[[[437,527],[867,527],[867,742],[437,742]]]},
  {n:"明式長畫桌",nd:"{{ming:明式}}長畫桌",t:"四條腿在四個角、腳是馬蹄足，還加了棖子。{{ming:照明式家具的分法，腿在四角的叫「桌」，腿縮進去的才叫「案」，所以}}這是一張畫桌。",
    s:[[[45,868],[800,868],[800,905],[45,905]],[[45,905],[78,905],[78,1150],[45,1150]],[[675,905],[708,905],[708,1150],[675,1150]]]},
  {n:"油盞",dn:"n",t:"小瓷盞裝油、放一根燈草點著，擱在矮木座上，沒有燈罩、也沒有玻璃。{{ming:宋到明的瓷油盞常帶一個小把手。}}",s:[[[414,740],[492,740],[492,802],[414,802]]]}];
const mzDark=()=>{const t=store.get("pageTheme","auto"),h=new Date().getHours();return t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)||(typeof xqNight==="function"?xqNight():h>=19||h<5)};   /* 11/17 開發者選單「日夜全部照實際日落」：原本固定 19～5 點，改問 00-util xqNight（跟首頁同一個判斷）；深色主題照舊 */
let MZ_FIG=null;   /* 舞台上 3D 角色（fig3d 回傳的 {B,r}），走路角色沒出現時揮手、歡呼用 */
function mzCss(){if(document.getElementById("mzCss"))return;const s=document.createElement("style");s.id="mzCss";s.textContent=`
.mz-exrow{display:flex;justify-content:center;margin:10px 0 -2px}.mz-exrow>.shp-spot.ex-spot.mz-exout{position:relative!important;left:auto!important;top:auto!important;transform:none!important;max-width:92%}.shp-page.mz-wall{position:relative;margin:10px 0 6px;border-radius:6px;user-select:none;-webkit-user-select:none}
.mz-wall>img{display:block;width:100%;height:auto}
.mz-g{position:absolute;inset:0;pointer-events:none}
.mz-ov{position:absolute;inset:0;pointer-events:none}.mz-ov .mz-hs{pointer-events:auto}
.mz-cell{position:absolute;background-repeat:no-repeat;filter:grayscale(1) brightness(1.06) contrast(.92);transition:opacity .6s}
.mz-dk .mz-cell{filter:grayscale(1) brightness(.92) contrast(.92)}
.mz-cell.on{opacity:0}
.mz-hs{position:absolute;border:0;padding:0;margin:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
/* 回饋 834：熱區不再用 z-index 自成一層，標籤（.mz-lb z-index:3）才能疊在所有熱區上面；不然窄螢幕（375 寬）「棋盤」標籤中間會被後面的消寒圖熱區蓋住，點了開錯 */
.mz-hs:focus-visible{outline:2px solid #b23a26;outline-offset:2px}
.mz-lb{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;background:rgba(243,234,210,.94);border:1px solid #8a6a3a;color:#3a2618;border-radius:3px;padding:2px 4px 3px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.3);pointer-events:auto;cursor:pointer;z-index:3}
.mz-lb.m{transform:translate(-50%,-50%)}.mz-lb.b{transform:translate(-50%,0)}
.mz-lb b{font:800 13px/1.2 var(--kai,var(--serif,serif))}
.mz-lb small{font:700 13px/1.15 var(--serif,serif);color:#8a2a18}.mz-lb small:empty{display:none}
.mz-dot{position:absolute;right:-5px;top:-5px;width:10px;height:10px;border-radius:50%;background:#b23a26;box-shadow:0 0 0 2px #f3ead2}
.mz-svg{position:absolute;pointer-events:none;overflow:visible}
.mz-smoke{position:absolute;width:12px;margin-left:-6px;border-radius:50%;background:linear-gradient(rgba(210,210,210,0),rgba(210,210,210,.55));pointer-events:none;animation:mzSmoke 4s ease-in-out infinite;transform-origin:50% 100%}
@keyframes mzSmoke{0%,100%{transform:skewX(0) scaleX(1)}50%{transform:skewX(8deg) scaleX(1.3)}}
.mz-rank{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 15px/1 var(--kai,var(--serif,serif));color:#2a1f15;letter-spacing:2px;pointer-events:none}
.mz-dk .mz-rank{color:#efe3c8;text-shadow:0 0 3px rgba(0,0,0,.6)}
.mz-dk .mz-lb{background:rgba(233,223,196,.94)}
@media (prefers-reduced-motion:reduce){.mz-smoke{animation:none}.mz-cell{transition:none}}`;document.head.append(s)}
/* 舞台角色轉向揮手／歡呼：fig3d 的畫面迴圈不播動作，這裡另外推一段動作（有動作檔就播，沒有就舉手） */
function mzAct(kind,dir){const R=MZ_FIG;if(!R||!R.B||!R.B.bot||!document.body.contains(R.r&&R.r.domElement))return;const B=R.B,clips=B.mixer&&B.clips||null,name=kind==="cheer"?"cheer":"wave_goodbye_01";
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const y0=B.bot.rotation.y,yT=(dir||0)*.55,T=1.6;let t0=performance.now(),last=t0,a=null,arm=B.arms&&B.arms[1],z0=arm?arm.rotation.z:0;
  if(clips&&clips[name]){a=clips[name];a.reset().fadeIn(.12).play();if(clips.idle)clips.idle.fadeOut(.12)}
  const step=now=>{const t=(now-t0)/1000,dt=Math.min(.05,(now-last)/1000);last=now;const k=t<.25?t/.25:t>T-.35?Math.max(0,(T-t)/.35):1;B.bot.rotation.y=y0+(yT-y0)*k;
    if(a)B.mixer.update(dt);else if(arm)arm.rotation.z=z0+Math.min(1,t*3)*(kind==="cheer"?2.6:2.2)*k+(kind==="wave"?Math.sin(t*12)*.25*k:0);
    if(t<T)requestAnimationFrame(step);else{B.bot.rotation.y=y0;if(arm&&!a)arm.rotation.z=z0;if(a){a.fadeOut(.2);if(clips.idle){clips.idle.reset().play()}B.mixer.update(.3)}}};requestAnimationFrame(step)}
if(typeof fig3d==="function"){const f0=fig3d;fig3d=async function(host){const res=await f0.apply(this,arguments);try{if(STUDYMAP_ON&&res&&host&&host.closest&&host.closest("#meFig2"))MZ_FIG=res}catch(e){}return res}}
/* 回饋 834（開發者 11/9：棋史卡沒反應、盤查入口點選）：
   1. 牆上的標籤（.mz-lb）原本 pointer-events:none，而棋史卡、修為、千秋大百科、棋罐、提示棋、園子棋友、棋盤、千秋印譜的標籤都放在熱區外面（畫缸的標籤在畫缸左邊），
      點標籤會穿過去點到底圖，什麼都不開；標籤是按鈕的子元素，改成可以點（點標籤＝點那個入口）。
   2. 青瓷蓋罐（棋罐）、漆盒（提示棋）原本叫 cxMe("items")，可是我的角色頁沒有 .mw[data-c="items"]，點了沒反應；改成打開下面這張寶物小卡。 */
function mzItemSheet(k){const T=(f,d)=>{try{return f()}catch(e){return d}};const H=T(()=>hintInfo(),{left:0,bonus:0}),hn=(H.left||0)+(H.bonus||0),un=T(()=>undoLeft(),0),ln=T(()=>lingN(),0),jn=T(()=>jarN(),0),MS=T(()=>JAR_MS,[]);
  /* 回饋 860（入口盤查後續）：文案跟千秋大百科「寶物」卡對齊、縮短（開發者嫌字太多）；補上預習卷，大百科的寶物卡也改開這張 */
  const pn=T(()=>Object.keys(prevOwn()||{}).length,0);
  const jar=`<div class="sec-t">🫙 棋罐 ${jn}／${T(()=>JAR_MAX,216)} 子</div><p class="muted" style="font-size:13px;line-height:1.6;margin:0 0 6px">石桌往事每關收兵、馬、車放進棋罐，集到門檻換寶物和稱號。</p>
    <div class="items" style="padding:0">${MS.map(([n,lb])=>`<div class="item"${jn>=n?"":' style="opacity:.6"'}><span class="lb" style="font-size:20px">${jn>=n?"✅":"🔒"}</span><span class="tx"><b>${n} 子</b><span>${esc(lb)}</span></span></div>`).join("")}</div>`;
  const bag=`${k==="jar"?`<div class="sec-t">🎒 寶物</div>`:""}<div class="items" style="padding:0">${[["💡","提示棋",hn,"對局時按「🎒 寶物」用；修為越高，每天送越多。"],["↶","悔棋符",un,"對局時按「🎒 寶物」用，退回一步。"],["🪙","將令",ln,"拿去驛站的點將台換東西。"],["📜","預習卷",pn,"附在石桌往事的關卡裡。"]]
    .map(([ic,nm,n,t])=>`<div class="item"><span class="lb" style="font-size:22px">${ic}</span><span class="tx"><b>${nm} ${n}</b><span>${t}</span></span></div>`).join("")}</div><p class="muted" style="font-size:12.5px;margin:6px 2px 0">每盤棋下完都有機會掉提示棋、悔棋符。</p>`;
  sheet(k==="jar"?"🫙 棋罐":"🎒 寶物",b=>{b.innerHTML=k==="jar"?jar+`<div style="height:8px"></div>`+bag:bag+`<div style="height:8px"></div>`+jar})}
/* 打開千秋印譜：有 sealBook 就用；沒有就退回舊的集章簿，再不行開千秋大百科 */
function mzSealOpen(){if(typeof sealBook==="function")return sealBook();if(typeof stampBook==="function")return stampBook();location.hash="#/codex"}
/* 這一頁現在用哪一套座標：l＝橫式圖（MZ_L），不然照原圖（cells＝原圖的亮格：經典版另外量的 MZ_CELLS_CL 或 MZ_CELLS） */
const MZ_YU_BOX=[668,64,896,219];   /* 原圖輿圖畫心（MZ_YU 13 站在這一框裡） */
function mzGeo(l,cells){if(l){const[a,b,c,d]=MZ_L.yu,[A,B,C,D]=MZ_YU_BOX,k=(c-a)/(C-A);
    return{W:MZ_L.W,H:MZ_L.H,cells:MZ_L.cells,spots:MZ_L.spots,plum:MZ_L.plum,smokeH:MZ_L.smokeH,yu:MZ_YU.map(([x,y])=>[+(a+(x-A)*k).toFixed(1),+(b+(y-B)*(d-b)/(D-B)).toFixed(1)]),yuK:k,smoke:MZ_L.smoke,dot:MZ_L.dot}}
  return{W:MZ_W,H:MZ_H,cells,spots:MZ_SPOTS,plum:null,yu:MZ_YU,yuK:1,smoke:null,dot:null}}
/* W107-L：書齋牆的選圖照整個畫面量（07sw scwMeasure 不給圖框＝當成在最上面），要換就原地換（07sw scwSet，換完 apply 重畫疊圖）；
   回 "wait"＝剛換、等圖載好、"l1610"＝用橫式圖、null＝原圖（交回 07fl／07t3 照原本排） */
function mzScwSync(V,P){const o=P&&P._scw;if(!o||!V||typeof scwEntry!=="function")return null;let k="";if(scwEntry(o.key)){const m=scwMeasure(V,null);k=scwKind(m.W,m.av,m.vw,m.vh)}
  if(k!==(P.dataset.scw||"")){scwSet(P,k);return"wait"}if(!k)return null;const im=P.querySelector(":scope>img");
  if(im&&im.complete&&!im.naturalWidth&&im.getAttribute("src")){scwFail(P);return"wait"}return k}
/* 07fl 包的 r07Wide 每次排版會問 07sw scwSync（照圖框實際位置量）；書齋牆改問 mzScwSync（照整個畫面量）：
   用橫式圖（或剛換、在等）回 "wait"＝07fl 不排、還原成滿寬照圖的高往下捲（跟直向回饋 885 同一套，不用 cover 填滿）；原圖回 null＝照原本排。
   在這裡包 scwSync（07sw 先載入）而不是包 r07Wide：直接開 #/me 時開頁比 07fl 載入早，那時包 r07Wide 會被 07fl 包在裡面 */
if(typeof scwSync==="function"){const f0=scwSync;scwSync=function(V,P){if(P&&P._scw&&P.classList&&P.classList.contains("mz-wall"))return mzScwSync(V,P)?"wait":null;return f0.apply(this,arguments)}}
function mzWall(v){const pad=v.querySelector(".pad"),me2=pad&&pad.querySelector(".me2");if(!me2||pad.querySelector(".mz-wall"))return;mzCss();
  const dk=mzDark(),src=xqClImg(`data/studymap/${dk?"study_night":"study_day"}.webp?v=${MZ_IMGV}`),CELLS0=/_classic\.webp/.test(src)?MZ_CELLS_CL:MZ_CELLS,pc=(a,b)=>((a/b)*100).toFixed(2)+"%";
  /* W107-L：iPad 橫向有書齋橫式圖（07sw SCW，條目在上面 MZ_L）就一開始載那張 */
  const pre=typeof scwPre==="function"?scwPre(v,src):{src,k:""};
  /* 原本的東西：藏起來、留著給牆上的東西按 */
  const q=s=>pad.querySelector(s),hide=e=>{if(e)e.style.display="none"};
  ["section.mr","section.mx","section.mwall"].forEach(s=>hide(me2.querySelector(s)));const gd=q(".gd-me"),cx=q("#cxMe")&&q("#cxMe").closest(".card");
  [gd,cx].forEach(hide);   /* 11/9：印匣改代表千秋印譜，本命修行卡留著（828 收進 📜 面板） */
  const W=document.createElement("div");W.className="shp-page cq mz-wall"+(dk?" mz-dk":"");if(pre.k){W.dataset.scw=pre.k;W.classList.add("scw-l")}
  const txt=e=>e?e.textContent.replace(/\s+/g," ").trim():"",num=(e,re)=>{const m=txt(e).match(re||/(\d+)\s*／\s*(\d+)/);return m?[+m[1],+(m[2]||0)]:null};
  /* 各類收集數（照原本畫面上的字讀，原本的算法一改這裡就跟著） */
  const C={b:num(q('.mw[data-c="b"]'),/(\d+)/),r:num(q('.mw[data-c="r"]'),/(\d+)/),s:num(q('.mw[data-c="s"]')),z:num(q('.mw[data-c="z"]')),hist:num(q("#gdMeH")),yu:num(q("#gdMeY")),xh:num(q("#gdMeX")),
    cx:(txt(q("#cxMeS")).match(/(\d+)%/)||[])[1],rank:txt(q("#meRk .me-seal")),xp:(txt(q("#meXp")).match(/Lv\s*(\d+)/)||[])[1],letter:/新信/.test(txt(q("#gdMeB"))),
    hx:[...me2.querySelectorAll(".mx .hx b")].map(b=>txt(b))};
  const zOn=C.z&&C.z[0]?Math.max(1,Math.round(12*C.z[0]/(C.z[1]||130))):0;
  const lb=(x0,y0,x1,y1,t,ax,ay,al)=>`<span class="mz-lb ${al}" data-hs="1" style="left:${pc(ax-x0,x1-x0)};top:${pc(ay-y0,y1-y0)}"><b>${esc(t)}</b><small></small></span>`;
  const full={mzSecret:C.s&&C.s[0]>=C.s[1],mzHist:C.hist&&C.hist[0]>=C.hist[1],mzYu:C.yu&&C.yu[0]>=C.yu[1],mzXh:C.xh&&C.xh[0]>=C.xh[1],mzZhen:C.z&&C.z[0]>=C.z[1],mzSeal:typeof sealGoldN==="function"&&sealGoldN()>=13};
  const GO={mzBoard:'.mw[data-c="b"]',mzKifu:'.mw[data-c="r"]',mzSecret:'.mw[data-c="s"]',mzZhen:'.mw[data-c="z"]',mzLetter:"#gdMeB",mzHist:"#gdMeH",mzYu:"#gdMeY",mzXh:"#gdMeX",mzCodex:"#cxMe",mzRank:"#meRk",mzXp:"#meXp"};
  W.innerHTML=`<img src="${pre.src}" alt="棋鎮書齋：亮格櫃、書格、輿圖、立軸和畫桌上的收藏"><div class="mz-ov"></div>`;
  me2.after(W);
  const im=W.querySelector(":scope>img");
  /* 亮格淡墨格的底圖要用「現在真的載到的那張」（經典版、橫式圖只在 CDN：00-util 會把 src 改去 CDN 補抓，照最早的網址疊會是空的） */
  const cellBg=()=>{const u=im.currentSrc||im.getAttribute("src")||"";W.querySelectorAll(".mz-cell").forEach(c=>{c.style.backgroundImage=`url("${u}")`})};
  im.addEventListener("load",cellBg);
  /* 疊在圖上的東西（亮格、消寒圖、輿圖、入口）照現在這套座標畫；換圖（07sw scwSet）時整層重畫 */
  const paint=()=>{const G=mzGeo(!!W.dataset.scw,CELLS0),CELLS=G.cells,R4=r=>`left:${pc(r[0],G.W)};top:${pc(r[1],G.H)};width:${pc(r[2]-r[0],G.W)};height:${pc(r[3]-r[1],G.H)}`;
    W.querySelector(".mz-ov").innerHTML=`<div class="mz-g">${CELLS.map((c,i)=>`<i class="mz-cell${i<zOn?" on":""}" style="${R4(c)};background-size:${(G.W/(c[2]-c[0])*100).toFixed(2)}% ${(G.H/(c[3]-c[1])*100).toFixed(2)}%;background-position:${(c[0]/(G.W-(c[2]-c[0]))*100).toFixed(2)}% ${(c[1]/(G.H-(c[3]-c[1]))*100).toFixed(2)}%"></i>`).join("")}
      ${mzPlum(C.xh,G)}${mzMap(C.yu,G)}</div>
    ${G.spots.map(([id,x0,y0,x1,y1,t,ax,ay,al])=>`<button type="button" class="mz-hs" id="${id}" style="${R4([x0,y0,x1,y1])}" aria-label="${esc(t)}">${lb(x0,y0,x1,y1,t,ax,ay,al)}</button>`).join("")}`;
    cellBg();
    const lbl=(id,t)=>{const s=W.querySelector(`#${id} small`);if(s)s.textContent=t==null?"":String(t);const b=W.querySelector("#"+id);if(b)b.setAttribute("aria-label",(b.querySelector(".mz-lb b")||b).textContent+(t!=null&&t!==""?" "+t:""))};
    if(C.b)lbl("mzBoard",C.b[0]);if(C.r)lbl("mzKifu",C.r[0]);if(C.s)lbl("mzSecret",C.s.join("／"));if(C.z)lbl("mzZhen",C.z.join("／"));
    if(C.hist)lbl("mzHist",C.hist.join("／"));if(C.yu)lbl("mzYu",C.yu.join("／"));if(C.xh)lbl("mzXh",C.xh.join("／"));else{const m=txt(q("#gdMeX")).match(/冬至還有\s*\d+\s*天/);if(m)lbl("mzXh",m[0])}
    if(C.cx)lbl("mzCodex",C.cx+"%");else setTimeout(()=>{const m=txt(q("#cxMeS")).match(/(\d+)%/);if(m&&W.isConnected)lbl("mzCodex",m[1]+"%")},1500);   /* 百科完成度是非同步算的 */
    if(C.xp)lbl("mzXp","Lv "+C.xp);if(C.hx[2])lbl("mzJar",C.hx[2].replace(/\D+$/,""));if(C.hx[0])lbl("mzBox",C.hx[0].replace(/\D+$/,""));
    if(C.letter){const b=G.dot?W.querySelector("#mzLetter"):W.querySelector("#mzLetter .mz-lb"),sp=G.spots.find(x=>x[0]==="mzLetter");
      if(b)b.insertAdjacentHTML("beforeend",G.dot&&sp?`<i class="mz-dot" aria-hidden="true" style="right:auto;top:${pc(G.dot[1]-sp[2],sp[4]-sp[2])};left:${pc(G.dot[0]-sp[1],sp[3]-sp[1])};margin:-5px 0 0 -5px"></i>`:'<i class="mz-dot" aria-hidden="true"></i>')}
    {const b=W.querySelector("#mzRank");if(b&&C.rank){b.insertAdjacentHTML("beforeend",`<span class="mz-rank">${esc(C.rank)}</span>`);b.querySelector(".mz-lb").remove();b.setAttribute("aria-label","官階 "+C.rank)}}
    {const b=W.querySelector("#mzXp"),sp=G.spots.find(x=>x[0]==="mzXp");if(b&&C.xp){const at=G.smoke&&sp?`left:${pc(G.smoke[0]-sp[1],sp[3]-sp[1])};bottom:${pc(sp[4]-G.smoke[1],sp[4]-sp[2])}`:"left:50%;bottom:62%";
      b.insertAdjacentHTML("afterbegin",`<i class="mz-smoke" style="${at};height:${(Math.min(160,30+(+C.xp)*6)*(G.smokeH&&sp?G.smokeH/(sp[4]-sp[2]):1)).toFixed(1)}%"></i>`)}}
    if(typeof sealGoldN==="function")lbl("mzSeal",`金印 ${sealGoldN()}／13`);
    /* 點了＝按原本那一顆；角色走過去、轉身揮手，收滿的那一類歡呼 */
    W.querySelectorAll(".mz-hs").forEach(b=>b.onclick=()=>{vibrate(5);if(!document.body.classList.contains("shw-on")){const r=b.getBoundingClientRect(),x=(r.left+r.width/2)/innerWidth;try{mzAct(full[b.id]?"cheer":"wave",x<.4?-1:x>.6?1:0)}catch(e){}}
      if(b.id==="mzSeal"){mzSealOpen();return}
      if(b.id==="mzJar"||b.id==="mzBox"){mzItemSheet(b.id==="mzJar"?"jar":"bag");return}
      const o=GO[b.id]&&q(GO[b.id]);if(o)o.click()});
    try{if(typeof ttAvoid==="function")ttAvoid()}catch(e){}};
  paint();
  /* W107-L：掛上 07sw（換圖、載不到退回原圖）；選圖由 mzScwSync 照整個畫面量（上面包了 scwSync）。
     直拿時 07fl 走回饋 885 那條、不會問 scwSync，轉向就在這裡自己問一次（橫轉直才換得回原圖） */
  if(typeof scwMount==="function"){try{scwMount(W,{key:scwKey(src),src0:src,ids:[],apply:()=>paint()});let t=0;
    const rs=()=>{clearTimeout(t);t=setTimeout(()=>{if(!W.isConnected){removeEventListener("resize",rs);return}try{mzScwSync(document.getElementById("view"),W)}catch(e){}},200)};addEventListener("resize",rs)}catch(e){}}
  /* W262（11/30 iMac Claude 1，開發者選「出口移到牆外上方」）：直式圖時 07w9 的出口「回時光之苑」被 exInY 往上推到第一屏下緣，壓在亮格第 8 格上；
     直式牆上沒有兩張圖（經典版、一般版）都不壓入口的空位，所以直式圖時把出口整顆搬到牆外上方一列（.mz-exrow），橫式圖（iPad 橫向）放回牆裡照 07w9 的 [50,87]。
     07w9 之後可能又在牆裡補一顆：牆外已經有就把新的拿掉 */
  try{mzExitPlace(W);const mo=new MutationObserver(()=>{if(!W.isConnected){mo.disconnect();return}mzExitPlace(W)});mo.observe(W,{childList:true,attributes:true,attributeFilter:["data-scw"]})}catch(e){}
  /* 走路角色（07w）：入口是 .mz-hs（id），收滿的那一類改成歡呼；座標是原圖的，用橫式圖時不掛 */
  if(MZ_WALK_ON&&!W.dataset.scw&&typeof shwMount==="function"&&typeof SHIP_WALK_ON!=="undefined"&&SHIP_WALK_ON){try{const HS={};for(const k in SHW_MZ.HS){HS[k]=SHW_MZ.HS[k].slice();if(full[k])HS[k][3]="cheer"}
    shwMount({v,cfg:Object.assign({},SHW_MZ,{HS}),root:W,frame:W,layer:W,before:W.querySelector(".mz-hs"),sel:".mz-hs",keyOf:b=>b.id,find:h=>W.querySelector("#"+h),mem:"study"})}catch(e){}}
  /* 點畫裡的東西看說明（07w6）：it 是原圖座標；換成橫式圖時 07w6 改用下面 wide 那份（W165）；亮格各格還是淡墨的，說明後面補一句 */
  if(typeof sciPage==="function"){try{const CELLS=/_classic\.webp/.test(src)?MZ_CELLS_CL:MZ_CELLS,it=MZ_RELIC.map(([n,t,nd],i)=>{const c=CELLS[i];return{n,nd,t:t+(i<zOn?"":"（這一格還是淡墨的，多收幾件珍品就會變成彩色。）"),s:[[[c[0]+3,c[1]+3],[c[2]-3,c[1]+3],[c[2]-3,c[3]-3],[c[0]+3,c[3]-3]]]}});
    /* W165：橫式圖（MZ_L，2560×1600）另給一份 12 件亮格器物的座標，換成橫式圖時 07w6 改用這份；其他說明（亮格櫃等）只有直向座標，橫式先不給 */
    const itW=MZ_RELIC.map(([n,t,nd],i)=>{const c=MZ_L.cells[i];return{n,nd,t:it[i].t,s:[[[c[0]+6,c[1]+6],[c[2]-6,c[1]+6],[c[2]-6,c[3]-6],[c[0]+6,c[3]-6]]]}});
    sciPage(v,{k:"study",nm:"書齋",W:MZ_W,H:MZ_H,it:it.concat(MZ_SCI),wide:{W:MZ_L.W,H:MZ_L.H,it:itW}})}catch(e){}}
  if(typeof shpFit==="function")try{shpFit(v)}catch(e){}
  try{if(typeof zmPage==="function")zmPage(v)}catch(e){}}
/* 消寒圖：一枝素梅 9 朵、每朵 9 瓣，共 81 瓣；染了幾瓣就幾瓣朱紅（原圖畫在立軸畫心 474～573 × 118～350 裡；
   W107-L 橫式圖照 G.plum 那一框，枝、花的大小照框的寬高等比放大，原圖照舊） */
function mzPlum(xh,G){const n=xh?xh[0]:0,box=G&&G.plum||[480,126,567,342],s=(box[2]-box[0])/87,hs=(box[3]-box[1])/216,VW=G?G.W:MZ_W,VH=G?G.H:MZ_H,cx=(box[0]+box[2])/2,F=[];let k=0;
  for(let i=0;i<9;i++){const y=box[3]-16*hs-i*(box[3]-box[1]-34*hs)/8,x=cx+(i%2?20:-20)*s+Math.sin(i)*3*s;let p="";
    for(let j=0;j<9;j++){const a=j/9*Math.PI*2,px=x+Math.cos(a)*6.5*s,py=y+Math.sin(a)*6.5*s;p+=`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${+(3.4*s).toFixed(2)}" fill="${k<n?"#c0392b":"rgba(255,255,255,.35)"}" stroke="#5a4630" stroke-width="${+(.8*s).toFixed(2)}"/>`;k++}
    F.push(`<path d="M${cx.toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}" stroke="#4a3a28" stroke-width="${+(1.2*s).toFixed(2)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${+(1.6*s).toFixed(2)}" fill="#5a4630"/>`+p)}
  return`<svg class="mz-svg" viewBox="0 0 ${VW} ${VH}" style="inset:0;width:100%;height:100%" aria-hidden="true"><path d="M${cx} ${box[3]}C${cx-10*s} ${box[1]+150*hs} ${cx+10*s} ${box[1]+80*hs} ${cx-2*s} ${box[1]+4*hs}" stroke="#4a3a28" stroke-width="${+(2.2*s).toFixed(2)}" fill="none"/>${F.join("")}</svg>`}
/* 輿圖：13 站沿著畫裡的河往右上的山一站一站點亮（原圖畫心 668～896 × 64～219；W107-L 橫式圖的 13 站照比例放進 MZ_L.yu 那一框，圈也等比放大） */
const MZ_YU=[[678,163],[698,167],[716,173],[734,179],[752,184],[770,188],[788,186],[806,176],[818,163],[830,150],[845,140],[862,132],[880,124]];
function mzMap(yu,G){const n=yu?yu[0]:0,pts=G&&G.yu||MZ_YU,k=G&&G.yuK||1,VW=G?G.W:MZ_W,VH=G?G.H:MZ_H,f=v=>+(v*k).toFixed(2),P=pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${f(i<n?6:4.5)}" fill="${i<n?"#c0392b":"#f3ead2"}" stroke="#5a1a10" stroke-width="${f(1.4)}"/>`);
  return`<svg class="mz-svg" viewBox="0 0 ${VW} ${VH}" style="inset:0;width:100%;height:100%" aria-hidden="true"><path d="M${pts.map(p=>p.join(" ")).join("L")}" stroke="#7a2a18" stroke-width="${f(1.2)}" stroke-dasharray="${f(3)} ${f(3)}" fill="none" opacity=".55"/>${P.join("")}</svg>`}
if(typeof Me==="function"){const f0=Me;Me=function(v){const r=f0.apply(this,arguments);try{if(STUDYMAP_ON)mzWall(v)}catch(e){}return r}}
/* 籤筒（07t3）讓位只在換頁時算一次；這頁的牆在舞台下面，捲動後再算一次，免得籤筒蓋到畫缸、書格的標籤 */
{let t=0;document.addEventListener("scroll",()=>{clearTimeout(t);t=setTimeout(()=>{try{if(STUDYMAP_ON&&document.querySelector("#view .mz-wall")&&typeof ttAvoid==="function")ttAvoid()}catch(e){}},150)},{capture:true,passive:true})}
