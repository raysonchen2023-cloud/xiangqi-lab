// 測試分三類的統計工具（不是測試）：交接單要寫「幾項測試通過」時，請引用這支印出的三個數字，不要只寫總數。
//   行為　　：真的執行 App 的程式（vm 載入、抽出函式呼叫、假的 DOM／計時器／伺服器跑流程），檢查輸出或狀態。名稱不加標籤。
//   混合　　：一半執行程式、一半只比對原始碼文字。名稱開頭「〔混合〕」。
//   原始碼比對：只檢查原始碼裡有沒有某段字（includes、assert.match 原始碼、掃 CSS 規則）。只證明程式碼存在，不證明功能會動。名稱開頭「〔原始碼〕」。
// 測試由開發用的 AI 撰寫，不等於第三方驗證。
// 用法（在任何資料夾都可以）：
//   node xiangqi-lab/tools/testkinds.js           實際逐檔跑測試（node --test，TAP 輸出），印每檔三類各幾項與通過數
//   node xiangqi-lab/tools/testkinds.js --static  不跑測試，只數原始碼裡 test( 的呼叫處（迴圈產生的多項只算一次）
// 不跑 test-home-focus.js（它會開無頭 Chrome）。
// 新加的測試檔：逐項分類、改好名稱後，把檔名照檔名排序插進 CLASSIFIED（每個檔名後面都有逗號）；還沒分類的檔放 PENDING（統計會列為「待分類」，不算進三類）。
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process");
const DIR = __dirname;
/* 這支自己也叫 test-*.js：統計時跳過自己；被 node --test 一起跑到時什麼都不做（NODE_TEST_CONTEXT） */
const SKIP = new Set(["test-home-focus.js", "testkinds.js"]);
/* 11/12 已逐項分類（開發者稽核 story/102_評比灌水誠實稽核.md 第 3 項） */
const CLASSIFIED = new Set([
  /* 11/12 第 6 輪評比（ChatGPT 改善清單第 1 項）：本輪新增的 135 項逐項分類（行為 95、混合 25、原始碼 15；拿不準的都往原始碼那邊選） */
  "test-a11y-audio.js",
  "test-a11y-emoji.js",   /* 11/13 實機旁白：圖示、「・」不再被念出來 */
  "test-a11y-p16.js",
  "test-a11y.js",
  "test-aab-assets-check-1121.js",   /* 11/21 W41① 送審前安裝包內容檢查 xiangqi-android/scripts/check-aab-assets.js（封測 P0-IMG：W21 缺素材、W30 切塊大檔接不回、舊檔；行為 6） */
  "test-aab-diff-1123.js",   /* 11/23 W79 新舊 AAB 產物比對（開發者選單）：讀 zip 中央目錄、少檔／變 0 位元組／多 debug 檔是紅、暴增是黃、讀不到結束代碼 2 */
  "test-ai-levels.js",   /* 11/12 第 10 輪 F3：電腦對手透明頁（行為 2、混合 3、原始碼 2） */
  "test-ai-think.js",   /* 11/12 第 11 輪 F4 電腦思考節奏 */
  "test-analysis-cases.js",
  "test-android-back-1124.js",   /* 11/24 W100 Android 返回鍵先交給網頁回上一頁：BACK_JS 用 vm 實跑（行為 1）；XQBackHandler、共用版與 mini-26112401 的 MainActivity、變體雜湊（原始碼 2） */
  "test-android-build.js",   /* 11/13 第 15 輪 F3、F4 Android debug APK 編譯＋可重現檢查 repro-check.js、建置與工具鏈紀錄（行為 9、混合 2、原始碼 1）；11/13 Service Worker 標頭修法正式採用（混合 +1、原始碼 +1） */
  "test-android-oldwebview.js",   /* 11/13 Android 舊 WebView 降級提示、原生 App 不自動重整（m/02-shell.js 兩小段；行為 6、原始碼 1）；test-android-build.js 同日加外部可重建＋發布版（行為 3、混合 1、原始碼 1） */
  "test-android-roadmap.js",   /* 11/13 第 14 輪 F3 Android 路線圖＋可重現驗證包：verify-all.js、xiangqi-android 骨架檢查、F-Droid 草稿、make-www（行為 8、混合 1）；11/13 骨架檢查 native.swclient（行為 +1） */
  "test-app-assets-check-1122.js",   /* 11/22 W69② iOS 送審前安裝包素材檢查 xiangqi-ios/scripts/check-app-assets.js（對應 Android W41①：首頁必要素材、清單 SHA-1、缺圖與切塊大檔、跟 CDN 清單比對、.ipa；反測必紅；--gate 送審閘門沒核對 CDN 就擋、.ipa 出錯也清暫存（PR #41 審查）；行為 8、原始碼 1） */
  "test-asian-rules.js",
  "test-askbot-city.js",   /* 第 12 輪 X12：小幫手天氣「台北／臺北」都認得 */
  "test-battle-adv-pick-1213.js",   /* 12/13 古戰場改版第 2 期 優勢判勝中局候選篩選工具 tools/battle-adv-pick.js：假評分函式測回合切片、子力差、換視角、去重、範圍過濾（行為 6；含改壞驗證） */
  "test-battle-grade-1213.js",   /* 12/13 古戰場改版第 1 期 勝負分級＋多目標軍令（m/07g-battle.js、07c-canju.js 多交解題紀錄）：vm 跑真函式、真的 battles2.json；勝級三玩法邊界、軍令成立與否、舊印換算、g 只升不降與 od 聯集、修為只給一次、三種呼叫端、07u 包裝、改壞驗證（行為 10、混合 1） */
  "test-battle-adv-rear-1213.js",   /* 12/13 古戰場改版第 2 期 優勢判勝、殿後防守戰的判定純函式（m/07g-battle.js）：vm 跑真函式、假評分序列；+600 連兩次、N/2 完勝、走滿 +200 慘勝、mate、護送子被吃、突圍、反擊、勝級邊界、視角換算、改壞驗證（行為 6、混合 1） */
  "test-battle-adv-relay-1213.js",   /* 12/13 古戰場改版第 2 期 07-legend.js relay 自由段的每步判定掛鉤（g.watch）接 07g btg2Watch：真 core.js、真 relay、假引擎；潰退、相持重來、護送子被吃、殿後成功、藍框標護送子、沒 watch 照舊、中斷接續帶判定狀態、改壞驗證（行為 7、混合 1） */
  "test-onerror-cdn-1221.js",   /* 12/21 P3：元素 onerror 不吃掉 00-util 的 CDN 補抓：vm 跑 00-util 監聽與 xqImgCdnWait，把 07d、05b、06-cpu、07y 真的 onerror 拿來用假 img 實跑；掃 m/*.js 每個 onerror 屬性與九處 .onerror＝（行為 5、原始碼 4，含改壞驗證 2） */
  "test-tw-rebuild-1219.js",   /* 12/19 W346（PA019）臺灣棋規重新載入、悔棋後循環照 tw113 算，不變成第 3 次就待核：照 build-site 從裁判正本產生 core（行為 2；改壞 1） */
  "test-yishou-trial-1213.js",   /* 12/13 一手千秋三戰試玩 07g3-yishou.js：長坂、赤壁窮舉走法，定軍山各難度解數（照 Astra 原型），入口接線、不寫戰役進度、藏小帥，主線流程換頁後 cross／harbor 帶得過去，改壞驗證 4 處（行為 2、混合 3） */
  "test-yishou-chess-1216.js",   /* 12/16 一手千秋改版成真的下象棋 07g3-yishou.js＋07-legend.js 殺法題 g.alts：局面合法（含鏡像）、赤壁兩條三步殺窮舉（不靠引擎）、真的 relay 跑三關、跨關局面接上、長坂換子照 #798 兩個方向、重新整理後戰報、改壞驗證（行為 11、原始碼 1）；同一次改寫了 test-yishou-trial-1213.js 的內容（舊玩法拿掉），那一行登記沒動 */
  "test-beidou-lines.js",   /* 11/12 hspx 北斗斗柄連線 */
  "test-bgm-ios-resume-1129.js",   /* 11/29 開發者 TestFlight 回報切到別的 App 再回來背景音樂沒聲音：iPhone／iPad 從背景回來第一次點選一律重建播放器、從原本位置接著播，其他平台照舊；vm 跑真的點選監聽＋改壞驗證 */
  "test-bh-drift-raid-1115.js",   /* 11/15 開發者選「星槎偏航＝突發的星淵急襲短戰」（m/07bh-blackhole.js bhStart／bhOffer、m/07bht-td.js bhtdRaidDrift）：急襲已開直接開打、沒開照舊選關、觀星臺入口不受影響（行為 7、原始碼 1） */
  "test-bhmate.js",   /* 11/12 晚上逐項分類（第 8 輪證據頁） */
  "test-bhtd-select-1116.js",   /* 11/16 開發者「重新設計排版 太亂了 玩家不知道到底要玩哪個」「車輪戰和星門圍城也都能上線」：星淵遠征選關視窗改成一顆主按鈕（主卡＋關卡小格＋其他玩法＋收起來的出戰設定，m/07bht-td.js bhtdSelect）；觀星臺的黑洞車輪戰解鎖（m/07gxt-guanxing.js gxtWheel）（行為 1、原始碼 5） */
  "test-bhtd-view-1115.js",   /* 11/15 開發者「黑洞對戰 default 開成全局俯視」（m/07bht-td.js bhtdView）：記成臨陣斜角的重設回全局俯視一次，之後自己選的照舊記住（行為 5、原始碼 1） */
  "test-bhx-exit-stuck-1204.js",   /* 12/04 P1 新玩家卡在黑洞底幕：邀局卡被換頁拿掉、jStart 讀不到對局時重開邀局卡（m/07bh-blackhole.js bhxInvWatch；行為 6） */
  "test-bhx-pad-turn-1128.js",   /* 11/28 黑洞序局：「輪到你」標籤照搖桿上緣擺、不壓 ▲（Android 12 P0-3D bhx-back）；英文十字鍵用字（落子＝Move、三句提示） */
  "test-blackhole.js",
  "test-blitz.js",   /* 11/13 第 12 輪 F3 快棋模式、動畫最短化、預走（行為 14、混合 1、原始碼 2） */
  "test-camp-win-alt-1211.js",   /* 12/11 P3 點對卻被判錯：新手訓練營殘局題走出別的將死、困斃不記失誤（07-legend lvWinAlt 對 12 課全部著法實跑、tap 先後比對；行為 2、混合 1、原始碼 1） */
  "test-canju-count-1128.js",   /* 11/28 W206 一盞茶殘局題數與解過數（m/07c-canju.js cjSetCount／cjGoal／cjSolvedN／cjSolvedRec；讀懂地圖題數、困斃說明是 W160 #313 做的）：vm 載入整支 07c 用真的題庫實跑——古譜／大師、將死／困斃照題庫算，困斃題說明寫困斃，解過只算題庫裡不看答案解開、去重不超過題庫，茶單頁實際畫出的數字，英文（行為 6、混合 1） */
  "test-cdn-route-1123.js",   /* 11/23 W74～W76（開發者看外部評論後選「步驟 7 移到網頁上線前」「P0 加回退與開關測項」）：cdn-route.js 把 CDN／遠端開關改向，check-scenes --cdn-to／--flags-file／--flags-fail；探測檔讀不到＝測不成立；#74 實跑後補包外檔讀取輪（攔到 0 個 CDN 請求／驗不到包外檔＝2、空資料夾＝1；包裡要比內容；另挑 2～20 MB 包外大檔、至少驗到 3 個；讀取輪背景開跑、短呼叫取回、每檔記時間；包裡有沒有讀 --apk 的檔案清單）；行為 16、原始碼 2 */
  "test-censer-3d-1125.js",   /* 11/25 開發者 iPad 截圖「香爐看起來沒有平放在桌子上、會飄起來」：石桌香爐從往後仰的 2D 立牌換成 3D 青瓷三足爐（src/park3d.js censer3d），三隻腳踩桌面、不出桌緣、不進棋盤木框、白煙從香頭起 */
  "test-check-3d-1122.js",   /* 11/22 W67 封測 P0-3D 真實觸控檢查 xiangqi-android/scripts/check-3d.js 的判斷規則（九個情境、挑候選與安全區、黑洞只試正解、起點點在棋子身上、黑洞背面十字鍵、鏡頭停穩、座標換算、只看棋譜、WebView 位置、用法錯誤結束碼 2；流程盤點第 4、6 項：已知問題要在 .github/p0-known.json 且沒過期、合法落點被蓋住就不算過、同桌紅黑先驗上緣落點；行為 13） */
  "test-check-3d-eye-1130.js",   /* 11/30 W264 P0-3D check-3d 每個情境開局前把護眼／休息提醒計時歸零（EYE_RESET、eyeResetOk）：vm 載入真的 07m5-family.js，過門檻不歸零會跳護眼卡、歸零後不跳（含關掉重開接著算、卡已跳出、60 分鐘休息卡）；改壞版本反測會紅；〔混合〕1 項看 run() 開局前呼叫順序 */
  "test-check-3d-rvhold-1211.js",   /* 12/11 P0-3D check-3d 每個情境開局前把評分邀請 rvAsk 記成剛問過（RV_HOLD、rvHoldOk）：vm 載入真的 07rv-review.js，驗不記會跳、記了 10 盤不跳、60 天後又會跳，改壞會紅 */
  "test-check-flags-1123.js",   /* 11/23 W76 遠端開關真的關得掉：check-flags.js 照代號表一個一個關（冷啟、回前景），再試讀不到；全開時入口就不在、不認得的代號＝測不成立；行為 7、原始碼 1 */
  "test-check-flags-stale-1128.js",   /* 11/28 W76 實跑：check-flags ④ 冷啟到接上攔截之間 App 已讀到真開關檔、蓋掉上一次的「關」→ 接上攔截後、reload 前寫回；沒套上＝測不成立；原始碼 3 */
  "test-check-flags-stale2-1203.js",   /* 12/3 W289 check-flags ④：staleJudge 實跑（沒套上＝不成立、App 沒存 xqFlags＝不通過、沒沿用＝不通過）＋原始碼鎖讀不到兩段流程；改壞驗證 5 種 */
  "test-classic-sky.js",   /* 11/13 開發者 iPhone 經典世界：環景毛筆擦掉、Gemini 水墨雲（載不到退回 canvas）、俯視圖七星全標名、經典不放大筆架立牌（行為 9、原始碼 3） */
  "test-clock-pv.js",
  "test-club-api-1223.js",   /* 12/23 W520 棋社第一階段後端（帳號 Worker 的 /v1/club/*，預設關）：node 內建 sqlite 真跑 D1 建表與每句 SQL；開關關著與 D1 壞掉時登入、存檔、刪帳號照舊；非社員讀名單、社員踢人、過期或撤銷的邀請碼、冒充別人掛盤、搶超過 30 人、刪帳殘留、兒童鎖、代號夾帶文字、停權、檢舉搶刪帳、排程壞一筆、重複動作不寫；改壞驗證 32 種（行為 35） */
  "test-club-ui-1223.js",   /* 12/23 W520 棋社第二階段前端：vm 跑真的 m/07clb-club.js，net.js 走假 MQTT；拿自己的金鑰掛別人的盤不顯示、兒童模式零請求、meta 404 沒有入口且只問一次、被移除清名單、認不得的代號不進畫面、背景停輪詢、503 不影響登入；每一項都改壞驗過會紅 */
  "test-club-preopen-1223.js",   /* 12/23 W520 棋社開放前小修：英文說明四份補棋社（跟伺服器數字對）、宋朝燈籠圖示換完整的那張、視窗標題放不下就縮字；真的函式放進 vm 跑，每項改壞驗過會紅 */
  "test-doc-fence.js",   /* 12/23 說明文件清理不能丟掉程式區塊的收尾（隱私說明後半露出原始碼）：真的 xqDocClean 放進 vm，掃全部 data/docs；拿掉修正驗過會紅 */
  "test-club-rules-1223.js",   /* 12/23 W520 棋社規範頁的資料說明：vm 跑真的 clbRules 取文字，核對伺服器存的項目與檢舉紀錄刪帳號後留下的項目（中英文），附改壞驗證 */
  "test-club-api2-1223.js",   /* 12/23 W520 棋社後端複驗：每日次數用完時退出、拿下掛盤、檢舉、封鎖、移除照常，官方社停權退出不冷卻，千秋盃代號格式；改壞驗證 8 種（行為 4） */
  "test-club-admin-1223.js",   /* 12/23 W520 棋社檢舉管理：密鑰驗權與次數、棋社關著也能處理、檢舉清單、停權、移出、停用帳號、撤薦譜、結案、復原、刪帳號清身分、競態、本機工具沒加 --yes 不執行；改壞驗證 25 種（行為 12） */
  "test-coach.js",
  "test-colorblind.js",   /* 11/12 第 11 輪 F3 色弱模式（m/07cb-colorblind.js；掃描 tools/qa/colorblind-scan.js） */
  "test-coop-goal-cap-1211.js",   /* 12/11 P3 點對卻被判錯：合作殘譜目標視窗，要吃子的兩題不再說「不是互相吃」（切出 goalBox 對 7 題中英各跑；行為 2） */
  "test-core-perft-1123.js",   /* 11/23 W79 主規則 Perft 對 Pikafish（16 個局面 1～3 層）＋左右鏡射、紅黑互換不變式＋走一步再退回 */
  "test-cpuroom-copy.js",
  "test-cpu-lose-store-1210.js",   /* 12/10 下載量 PDCA v4：電腦對弈輸了、和局的結果視窗多一行小字下載（來源 cpu_lose、cpu_draw），贏棋照舊、原生 App 不出；含改壞驗證 */
  "test-endpage-trim-1211.js",   /* 12/11 開發者「對戰結束後頁面文字太多」選 A：電腦對弈結算錯步一卡（第幾步、哪一手、後果、該走哪一手）＋成績一行，下一盤目標照舊存；含改壞驗證 */
  "test-noperp-draw-1212.js",   /* 12/12 玩法盤查 PA018：石桌往事 noPerpetual 的關長將循環第三次判和，不再丟掉裁決、永遠不結束；一般關照舊判負；含改壞驗證 */
  "test-pa020-021-1212.js",   /* 12/12 玩法盤查 PA020（電腦在想時悔棋改走，不下舊回應）、PA021（終局後不能悔棋）：local.js 沙盒實跑（行為 3、原始碼 1；含改壞驗證） */
  "test-pvp-noundo-1212.js",   /* 12/12 PA016-b：線上對戰的 /pvp/undo 不送悔棋、回「線上對戰不能悔棋」（原始碼 3，含改壞驗證） */
  "test-prelude-off-1212.js",   /* 12/12 開發者拿掉楔子：下一步不帶去楔子、授印禮只剩收下且禮照發、叫 mnqChapter 不播不跳即將開放、首頁與更多玩法沒有楔子（行為 3、原始碼 1；含改壞驗證） */
  "test-redo-still-1211.js",   /* 12/11 錯棋重練評分那一行：同一級才說「還是」、敗著→失著說好一點但還不夠、變差說沒有比上次好（中英文）；含改壞驗證 */
  "test-redo-ice-1212.js",   /* 12/12 錯棋重練冬天池面不畫冰裂折線（開發者截圖圈出四道灰白線），只留淡霜和柔和反光；含改壞驗證 */
  "test-redo-keep-level-1213.js",   /* 12/13 玩法盤查 PA068／PA070／PA072／PA073：章回棋路對局步驟、今日異象、十三星系、守中宮、黑洞類重下這一盤照原樣重開（同局面、同一方、同一級、塔防規則、jPending 標記），沒辦法安全重開不給鍵、標準開局下贏不算過關；local.js＋畫面端原文沙盒實跑（行為 23、原始碼 2；含改壞驗證） */
  "test-cup-sign.js",   /* 第 9 輪評審：千秋盃報名與賽程廣播簽名（行為 6、原始碼 1） */
  "test-daily-norepeat-1128.js",   /* 11/28 W208 每日同題真的一個月內不重複（m/07dq-daily.js 挑題規則第 2 版，要不要生效、從哪天起看公開名冊檔 data/daily-roster.json 的 nr，沒有 nr＝第 1 版）：vm 實跑名冊有 nr 時 400 天以上任兩次同題隔 ≥30 天、同一天多算幾次一樣、跨年閏年、題少輪完才重複；沒有 nr 跟獨立重算的舊規則逐日一樣、網頁載 nr；verify-daily.js 配沒有 nr 的公開名冊檔全綠、--write --nr（行為 6） */
  "test-daily-pages-1210.js",   /* 12/10 下載量 PDCA v4：每日殘局獨立網頁的產生器（每天一頁、不放答案與未來的題、棋盤跟 FEN 一樣、重產一致）與 sw.js 放行；含改壞驗證 */
  "test-ep4-knight-1211.js",   /* 12/11 開發者 iPhone 回報：星夜茶話會「傌的將軍點」點對卻被判錯；答案只看那隻傌踩不踩得到黑將（馬腳要空），黑子格子也算、炮架不算，盤上有紅傌的題不出；含改壞驗證 */
  "test-dq-store-1209.js",   /* 12/09 下載量 PDCA 第一輪：每日同題結算的「下載 App，離線解題」照平台給商店連結（Android 帶 UTM）、原生 App 不顯示；含改壞驗證 */
  "test-web-seo-1210.js",   /* 12/10 下載量 PDCA v4：網頁標題、說明、分享預覽（og）各一份、圖真的在而且尺寸對；README 的級數、課數、商店連結跟程式一致；含改壞驗證 */
  "test-web-store-first-1210.js",   /* 12/10 下載量 PDCA v3：網頁版商店優先（手機自動問先推商店、首頁大卡、對弈贏了、重看每日成績都給下載列，Google Play 帶 UTM pdca3）、原生 App 不顯示；含改壞驗證 */
  "test-en-missing-1207.js",   /* 12/07 英文漏翻盤查（iOS 模擬器切英文走 72 個畫面）：盤查到的介面字串用 07i18n 純函式區實跑都翻得出、回目只換 Chapter N 標題留中文；07-legend 目錄回數、07i2-seal 千秋印譜英文分支；含改壞驗證 */
  "test-en-missing2-1207.js",   /* 12/07 英文漏翻盤查第二輪（彈窗、選單、對局中）：盤查到的字串用 07i18n 純函式區實跑都翻得出；帶中文的 prompt／confirm／alert 都先過 i18nUi、i18nUi 實跑；含改壞驗證 */
  "test-acct-findable-1209.js",   /* 12/09 App Store 1.1 5.1.1(v) 第二次退件（P1）：刪除帳號獨立一區＋紅底、高對比例外、首頁頂欄「☁ 帳號／☁ 登入」小牌直達帳號段；含改壞驗證 */
  "test-entries-findable-1209.js",   /* 12/09 退件後盤查入口：隱私卡最上面的刪除與聯絡快捷列（點了就點原本那顆）、伺服器刪除鈕紅框、關於文牒補開源授權；含改壞驗證 */
  "test-acct-guest-delete-1210.js",   /* 12/10 App Store 1.2 第三次 5.1.1(v)（W78）：訪客的帳號段也看得到「刪除帳號」，點了帶去登入、不呼叫刪除；含改壞驗證 */
  "test-acct-title-entry-1210.js",   /* 12/10 建置 14 驗收（W78）：登入、選訪客後，開頭畫面留著「☁ 帳號・刪除帳號」，點開就能刪除；含改壞驗證 */
  "test-acct-title-width-1211.js",   /* 12/11 開發者 iPhone 截圖：開頭畫面「☁ 帳號・刪除帳號」比上面按鈕窄、往內縮（#accTitle、.acc-card 另外限寬 360）；含改壞驗證 */
  "test-acct-delete-done-1210.js",   /* 12/10 建置 15 驗收（W78）：刪除帳號完成有視窗、失敗有提示，開頭畫面的提示不被面板蓋住；含改壞驗證 */
  "test-review-audit-1210.js",   /* 12/10 送審前大盤查（W78）：iOS 不列 Google、刪除帳號入口、英文說明文件、漏翻；含改壞驗證 */
  "test-w78-ipad-resume-1210.js",   /* 12/10 建置 16 iPad 實機（W78）：切到別的 App 再回來整頁停在放大、100vw 卡在 490；iOS App 固定最大倍數（07x zmNatLock）、量到卡住就把 vw 換成 lvw（zmVuFix），網頁版、Android 不動；含改壞驗證 */
  "test-p3-en-1210.js",   /* 12/10 英文掃頁 P3：小帥閒聊、猜著法／每週回顧／驛站小字、茶杯與驛站預習卷的英文，棋友寫 their，圓棋子字不翻，登入卡對比；含改壞驗證 */
  "test-acct-scroll-1210.js",   /* 12/10 建置 12 驗收（iPad 橫向）：點首頁「☁ 帳號」後 smooth 捲動沒生效，補捲直接設捲動層 scrollTop；含改壞驗證 */
  "test-no-alcohol-tobacco.js",   /* 12/23 年齡分級「酒、菸、藥品提及」填沒有：程式與原生字串裡玩家看得到的文字不准有菸酒毒品字眼，例外逐條寫理由；棋譜庫賽事冠名 adName 實跑；含改壞驗證 */
  "test-noalc-followup-1224.js",   /* 12/24 看棋頁頂欄標題、打字時面板頂到狀態列、聲音提示蓋到鈕、棋譜庫簡體搜尋；每項含改壞驗證 */
  "test-team-names-1224.js",   /* 12/24 菸酒企業隊名讀出時換成地名：7 種寫法全部轉對、別隊不動、原名搜得到但不顯示；設 XQ_CDN_DATA 時全庫比對剛好 189 盤；含改壞驗證 */
  "test-no-alcohol-tobacco-data.js",   /* 12/24 W523 資料版：網站 data/ 的題庫、棋譜、劇情、珍品等文字不准有菸酒毒品字眼，例外逐條寫理由、用不到的例外也會紅；含改壞驗證 */
  "test-noalc-residual-1224.js",   /* 12/24 商店分級候選包驗收殘留：珍品冊露出程式碼、挑戰電腦漢組換圖版本、英文截字折行；含改壞驗證 */
  "test-support-delete-1210.js",   /* 12/10 支援頁（W78 審查後續）：中英文都有刪除帳號步驟，按鈕字跟 App 一樣，不能寫回「沒有帳號」；含改壞驗證 */
  "test-en-long-1208.js",   /* 12/08 W360 長篇英文：長篇字典區塊每條實跑翻得出、千秋印名稱句型、古詩對照表跟 poems.json 對上、悔棋符與古戰場英文分支沒有中文；含改壞驗證 */
  "test-look-theme-scroll-1205.js",   /* 12/05 P3（iMac Claude 1，#563 預驗發現）設定 → 外觀棋盤風格：剛畫出來還沒排版時，下一格畫面再捲到選中那張；vm 跑真的那段，拿掉下一格再捲要被抓到 */
  "test-w107e-phone-landscape-1205.js",   /* 12/05 W107-E 手機橫放酒肆等場景頁右半邊空白：07sw scwKindPh 讓手機橫放也用場景頁橫式圖（scwPre／scwPick），scwKind 不變、書齋牆用 SCW_PH_NO 排除照舊；vm 跑真的 07sw */
  "test-w215-hufu-1202.js",   /* 12/2 W215 第一支 杜虎符合符（m/07v2-hufu.js）：vm 跑真的 battleMarkId、07v-relicdrop 整支、relicsData；攻下長平之戰得左半、邯鄲之戰得右半，兩半合符才收進珍品冊；看答案、別場不給；舊存檔不收回；照戰役印補發；景點掉寶（含烽火台緣分）、07c cjRelic、07q bdGift 都拿不到；改壞驗證 10 種 */
  "test-w224-vault-more-1202.js",   /* 12/2 W224 迷宮密室再補兩種情境（m/07z9m-vault.js；#263 第四輪審查選做）：開過自己那一派的門後撞別派的門照樣擋（12 組配對）、三派都拿到鑰匙時第四派照樣擋（只拿鑰匙、都開過門兩種）；vm 跑真程式＋改壞驗證 2 種（行為 3） */
  "test-w261-android-auth-1205.js",   /* 12/05 W261 Android 帳號登入外掛 XQAuthPlugin：共用與離線變體都註冊（缺口 0）、錯誤碼只有 busy／canceled／failed、state 與 nonce 核對、沒加閉源相依、Manifest 收 xqqianqiu://auth、Worker 的 android 回程實打 303；含改壞驗證 */
  "test-w261-client-ids-1205.js",   /* 12/05 W261 #569 審查不擋①：網頁版、Android 的 Apple／Google 用戶端 ID 要在 Worker wrangler.toml 的 APPLE_AUDS／GOOGLE_AUDS 裡、Apple Services ID 一致；改錯一個字要被抓到 */
  "test-legend-bookmark-en-1207.js",   /* 12/07 W63 英文截圖：石桌往事書籤卡「讀到第X回」切英文翻成 Bookmark: Chapter N（07i18n 純函式區實跑 1～36 回，CNUM 取自 07-legend.js）；含改壞驗證 */
  "test-w361-duo-dodge-1208.js",   /* 12/08 W361 Duo 外螢幕首頁「同桌對弈」壓「楔子」：底部那條掛 ResizeObserver＋fonts.ready 再讓位；vm 實跑 mnqHit／mnqDodge／mnqHomeBtn（假 DOM 模擬 760ms 後長高）；含改壞驗證 */
  "test-w361-en-place-1208.js",   /* 12/08 W361② iOS 建置 9 Duo 英文：Pass and play 往上讓會撞 Today's picks；mnqPlace 純函式挑不撞底部那排、不撞其他標籤、不出頁面的最小位移（可左右挪）；改壞驗證：不看其他標籤、不看頁面邊界 */
  "test-w361-en-settle-1209.js",   /* 12/09 W361③ iOS 建置 10 Duo 英文冷啟：讓位量到標籤還在挪的中間位置後沒再量（450ms 後補量）；Today's picks 被標 mnq-dg 後出頁面（mnqPlace 先算 x0 拉回）；vm 實跑 mnqHomeBtn 假計時器；改壞驗證：拿掉補量、拿掉 x0 */
  "test-w365-say-bar-1208.js",   /* 12/08 W365 首頁小帥提示泡泡疊在「楔子」上：07w shwSayFit 也避開 .hm-go-bar>button、往上撞到標籤再跨一層；vm 實跑 shwSayFit（假 DOM 466×678）；含改壞驗證 */
  "test-w365-cpu-bar-1208.js",   /* 12/08 W365③ 英文快速對局頂欄擠：「回棋鎮」英文縮成 Back to town，檢查字典值 14 字以內、08b 返回鈕仍用「回棋鎮」；含改壞驗證；12/08 W365④ 加估算前提檢查（07i18n 英文窄螢幕 #back 仍是 40% 寬、沒另設字級）與改壞驗證 */
  "test-w367-settle-1209.js",   /* 12/09 W367 net-harness settle 改用真實時限：慢的 WebCrypto（3 秒）等得到、卡死的照樣丟錯；含改壞驗證（換回只數 tick 的舊版要抓到）；12/09 W367② 每項 120 秒逾時、補時限已到仍等滿 tick 下限一項與拿掉下限的改壞驗證 */
  "test-w367c-verify-all-pipe-1209.js",   /* 12/09 W367③ 第 2 步：verify-all 紀錄接到讀得慢的管線要整份送完（12/08 guard-base 紀錄停在 65536 位元組、失敗明細不見）；最小假倉庫實跑；〔原始碼〕寫出紀錄後不再 process.exit；改壞驗證：換回 process.exit 要被原始碼檢查抓到（Linux 重現不了截斷） */
  "test-title-quote-fit-1209.js",   /* 12/09 建置 11 驗收 P3：開頭畫面引文碰到大標就藏起來（09b ldFit；Duo 外螢幕） */
  "test-w367c-base-guard-pipe-1209.js",   /* 12/09 W367③ 補測（#626 審查 P3）：base-guard.cjs 結尾不用 process.exit；實跑 base-guard（空暫存倉庫、約 10 萬位元組的 base 名讓它印長錯誤）接讀得慢的管線，輸出整份收到、結束代碼 2；〔原始碼〕檔尾兩條路都設 exitCode；改壞驗證：換回 process.exit 要被抓到 */
  "test-w368-home-rec-bounty-1209.js",   /* 12/09 W368 首頁今日推薦茶單之後接十州懸賞（Gemini 留存文案①縮小版）：vm 實跑 07f-ship homeRecBty 與 pick；贏過的不算、英文 btyL、懸賞程式沒載入略過、順序；改壞驗證：pick 拿掉懸賞、不看贏過的 */
  "test-w261-ios-origin-1207.js",   /* 12/07 W261 iPhone 建置 8 登入被 CORS 擋（#593）：iOS 本機伺服器埠號組出的來源要在 Worker ALLOW_ORIGINS 裡、Worker 實跑預檢 204／403、xq-account/.gitignore 擋 .wrangler/；含改壞驗證 */
  "test-acct-set-btn-1208.js",   /* 12/08 P2 設定鎖匣「☁ 帳號」四顆按鈕套 btn 樣式（刪除帳號紅框）；同步失敗記 HTTP 代碼並顯示在設定頁、提示分出登入過期／正在同步／帶代碼；英文字典翻得出（vm 實跑 07m6-acct.js；含改壞驗證） */
  "test-acct-when-en-1209.js",   /* 12/09 建置 11 驗收 P3：系統中文、App 英文時帳號區同步時間照 App 語言排（acctWhen） */
  "test-board-tap-snap-1211.js",   /* 12/11 盤查判對錯：點到有子的格子不吸、空格只吸 0.7 格內；已選子後按在可吃的格子上抖一下不直接吃（不繞過落子前再確認）；含改壞驗證 */
  "test-canju-fit-n-1211.js",   /* 12/11 判對錯盤查：一盞茶殘局正解樹有一支超過 n 步（sq162），載入時 cjFitN 移到 tree.s；不改題庫、不動每日名冊雜湊；含改壞驗證 */
  "test-web-login-1223.js",   /* 12/23 開發者 iPhone Chrome：網頁版登入一律顯示「登入取消了」。先載元件、同一手勢開視窗、Google 走轉頁、失敗分開講、原生不變、提示不蓋按鈕（vm 實跑 07m6-acct.js） */
  "test-w261-title-card-1207.js",   /* 12/07 W261 iPhone 建置 8 實機：登入成功後開頭畫面的「保存你的進度」卡片要拿掉、登入失敗要留著（vm 實跑 07m6-acct.js；含改壞驗證） */
  "test-w268-simul-busy-1202.js",   /* 12/2 W268：車輪戰算對局中（07m5 fmBusy），不跳護眼、休息卡片 */
  "test-w28-upd-btn-1202.js",   /* 12/2 W28 原生 App 檢查更新鈕畫出來就寫「新版由 App Store／應用程式商店更新」並停用，網頁版照舊；vm 跑真的樣板運算式＋改壞驗證 */
  "test-w288-dqxm-nr-1202.js",   /* 12/02 W288② 直接打開 #/canju/dq/<日期>/<題號> 時名冊 nr 還沒載，第 2 版正確題號被誤判對不上（m/07dq-daily.js dqXM）：vm 實跑還沒載先等名冊再重畫放行、載過後改過的題號照擋、換頁不重畫、離線只試一次、本來對得上不用等（行為 6） */
  "test-w178-try-1203.js",   /* 12/03 W178 一盞茶／每日同題「🔭 試走 3 步」（開發者 12/2 選單：每次 5 修為、每題 2 次、只扣本級餘額不掉級、用過算提示）：vm 實跑 xpSpend 不掉級不分給夥伴、只有 cjRun／DQ.RK 有按鈕、先檢查再扣再記次數、另外問引擎不讀解答樹不寫 R.path、每日同題記 🟦、新字串翻得出英文（行為 6） */
  "test-daily.js",   /* 11/13 第 13 輪 F1 每日同題＋無雷分享（m/07dq-daily.js；行為 11、原始碼 2）；第 14 輪 X4 題庫改版名冊＋邊界（行為 +13） */
  "test-delay-reward-1125.js",   /* 11/25 W119 延遲執行稽核的 4 處高風險：古戰場、千秋殘局、漕運殘局、千秋起手式的修為和珍品不再延後才發（addXP 的 chipDelay、chdGiveRelic 的 fxDelay）；鏡像關卡電腦走子比對同一盤、步數、合法（src/local.js）。3 項行為（vm 跑 addXP）、3 項〔原始碼〕 */
  "test-delete-focus-1126.js",   /* 11/26 W156 外部複審：刪除本機資料第二層確認，報讀模式先聚焦「不要刪」（ax-first）；vm 跑 11b-a11y.js 的 axmDlgAdd，含改壞驗證 */
  "test-device-checks-1121.js",   /* 11/21 W41②③ 升級測試 check-upgrade.js 與 44 畫面破圖掃描 check-scenes.js 的判斷規則（P0-UPD、P0-IMG；離線只算看得到的破圖；測不成立回 2；只准模擬器；更新視窗看 20 秒；行為 12、原始碼 3） */
  "test-devmode-native-1124.js",   /* 11/24 D1 送審前（App Store 2.3.1）：原生 App 一律不是開發者模式，存檔帶來的 devMode 不生效；手機網頁、電腦網頁照舊（m/02-shell.js DEVMODE；行為 3） */
  "test-devview-1116.js",   /* 11/16 開發者「除了意見回饋欄的按鈕，其他都要讓開發者的視角和玩家一樣，要看開發者的內容要到開發者測試台」：DEVUNLOCK／DEVTOOLS／devNote、測試台「👁 開發者視角」 */
  "test-dgl-off-1116.js",   /* 11/16 開發者「先直接拿掉人間的體力靈力設定，太亂了」「不能在任何地方寫上限」：DGL_HUMAN 關掉、角色卡與黑洞裡的你用卡冊四條、二十八宿照星門圍城勝場點亮 */
  "test-docbtns.js",   /* 11/13 說明清單按鈕字超出框 */
  "test-docs-md.js",   /* 11/12 晚上逐項分類（第 8 輪證據頁） */
  "test-emu-ready-1127.js",   /* 11/27 W190 Android P0 開跑前的模擬器預檢 emu-ready.js：每一項壞掉都擋在那一項、後面不再跑；健康的不誤擋；不合格時照 --retries 重開再檢查；用法錯誤回 2；改壞驗證 */
  "test-emu-ready-kill-1128.js",   /* 11/28 W218 emu-ready --restart-avd 遇到卡死的模擬器：emu kill 後這個 AVD 的程序還在就強制結束、關不掉不開新的；挑程序只挑剛好這個 AVD 的 emulator／qemu-system；改壞驗證 4 種（行為 5） */
  "test-en-gaps-1212.js",   /* 12/12 英文盤查：zh.js 繁體模式不轉主程式 <script> 的文字節點（假 DOM＋真 OpenCC，含改壞）、07i18n 補漏翻字串與句型實跑翻得出、挑戰電腦分頁鈕英文短標籤 Practice、320 寬英文按鈕列與分頁鈕的窄螢幕樣式（行為 6、原始碼比對 1，含改壞驗證） */
  "test-en-fold-1212.js",   /* 12/12 P3 雜項英文按鈕折行（版面規則）：擂台卡「⚔ Challenge champion／🏮 Qianqiu seal album」、解題頁動作列「🔭 Try 3 moves (−5 XP, 2 left)」；照 m.css＋I18N_CSS 算層疊（320、375 × 繁中、英文）不折、不縮到比字窄、整列可換行，含改壞（原始碼 3） */
  "test-en-park3d-hints-1212.js",   /* 12/12 iPad 實機英文：3D 園子地圖提示 MH（小帥「咦？這圓石台底下好像畫著什麼？」、〇〇到〇〇有多遠、星樞／幻影棋客想棋、朱印標籤）與同檔其他畫面字串補內建英文；從 park3d.js 抽字串＋城市表代入實跑翻譯、假 DOM 跑 i18nApply、改壞（拿掉補的段落就翻不出）、簡體模式 zh.js 照轉（行為 4、混合 1） */
  "test-emu-ready-avd-1202.js",   /* 12/02 W296 emu-ready --restart-avd 核對這個埠跑的 AVD（emu avd name）：錯台或讀不到就交給重開、--expect-android 版本不符就擋；重開時等原本那台結束、不強制結束；讀不到版本、名稱多尾巴或大小寫不同、版本前綴相同都要擋；改壞驗證 6 種（行為 14） */
  "test-engine-budget-pgn.js",   /* 11/15 引擎預算敏感度 PGN 版 tools/engine-budget-pgn.js（用 App 匯出的帶評語棋譜重做＋手機評語 vs 電腦各檔；自編棋譜與假的評估函式，不啟動引擎；行為 8、原始碼 1） */
  "test-engine-ios-threads.js",   /* 11/25 iPad Air 4 實機 Pikafish 多執行緒記憶體越界、電腦不回棋：真正原因是共享記憶體算到一半加大，iPhone／iPad 一開始就給 384 MB、執行緒恢復最多 4 條（src/engine.js）。6 項行為（vm 載入 engine.js、看記憶體大小、建不起 384 MB 的退路和送出的 setoption） */
  "test-engine-start.js",   /* 11/13 hspx P0 章回棋路殘局開局送錯局面給引擎（不合法著法 g3g4／c3c4、電腦卡住） */
  "test-engine-timeout.js",   /* 11/12 開發者截圖「思考有點久」：引擎沒回應不再永遠等 */
  "test-ep4-ck-discover-1211.js",   /* 12/11 P3 點對卻被判錯：茶話會「一步將軍」說明寫明讓路閃擊也算（ep4Pos 實跑閃擊局面、中英說明；行為 1、混合 1） */
  "test-era-lang.js",   /* 11/14 評比第 17、18 輪 B3 朝代（07-legend storyBookOf／storyEraSync）、B5 英文介面主線（07mnq、07mnf、07t、07bhtl 介面字、首頁下一步、語言範圍說明）、第 18 輪第 4 項舊 8 碼轉移碼停收；11/14 晚加英文頂欄（時辰、登船、節氣、官階、修為）與禮包 Accept 鍵（行為 14、混合 3、原始碼 1） */
  "test-evidence-shots.js",   /* 11/13 第 15 輪 F1／F2／X2 可重現畫面證據包＋英文防爆版檢查（tools/qa/evidence-shots.js 的純函式；行為 16、原始碼 1） */
  "test-eye-3d-1125.js",   /* 11/25 W121 真人視角第一輪 P3（3D）：玩家碰過畫面或按過鍵就不再跳「拖曳轉身」教學（m/06-cpu.js）、3D 操作提示抬到按鈕和小紙條上方（src/park3d.js）。7 項行為、3 項〔原始碼〕 */
  "test-eye-p3-1125.js",   /* 11/25 W121 真人視角第一輪 P3（平面）：隨行小人不站上棋盤（src/bot3d.js）、輪到電腦時狀態列不寫「輪到你」（m/08b-cpugame.js）、評等說明泡泡自己跳出時不蓋棋盤（m/01-board.js tmxBub av）。14 項行為、2 項〔原始碼〕 */
  "test-family.js",
  "test-fb-todo.js",   /* 11/15 開發者：管理頁（tools/feedback-api.gs）多「📝 待辦事項」分頁——試算表「開發者待辦」分頁 H1 貼一份 JSON，每一批插在最上面、舊的不洗掉，管理頁照日期分批顯示（假試算表跑伺服端函式：行為 6、原始碼 1） */
  "test-fb871.js",
  "test-fb888.js",   /* 11/15 意見回饋 888 iPad 首頁兩指放大縮不回（07x 整頁放大救援、回首頁回 1 倍）、889 669×869 首頁一窄條（07z HMW_PORT 0.89／HMW_SQ、07fl XFL_HOME_MAX）、890 插曲全螢幕頁讓開狀態列（07t .ep-ov）（行為 11、原始碼 3） */
  "test-fb897-1115.js",   /* 11/15 意見回饋 897：黑洞對局頁的返回鈕照來源回去（不再一律「回星槎」；m/07gxt-guanxing.js gxtBhBack、m/07-legend.js jBack）；楚河漢界改深色粗邊＋亮字、盤底那面補河界與自發光（src/park3d.js）（行為 8、原始碼 3） */
  "test-fdroid-evidence.js",   /* 11/13 第 13 輪 F2 F-Droid 可建置證據：pikafish-verify.js、release-verify.js（行為 8、原始碼 1） */
  "test-figview-ghost-1115.js",   /* 11/15 開發者「這個也要一致用有透明度的設定」「13 星系的幻影棋手一樣」：點對手頭像開的 3D 檢視視窗裡，幻影棋客半透明、慢慢呼吸（m/06-cpu.js fig3d 的 FGH／fgGhost，跟 park3d oppGhost 同一組數字）；別的角色不受影響（行為 5、原始碼 2） */
  "test-flags-1123.js",   /* 11/23 W72 遠端開關（開發者選單「先做遠端開關，分版先盤點」）：沒列＝開、設定檔到了就關、離線用上一次的、從沒抓到就全開、格式不對不採用、請求不帶身分不走快取 */
  "test-flags-vm-1203.js",   /* 12/3 W289 遠端開關 00f-flags.js 用 vm 實跑：存下「關」重開仍關、從沒抓到全開、壞清單整份不採用、60 秒內不重抓、舊回應晚到不採用；改壞驗證 5 種 */
  "test-focus-modes.js",   /* 11/13 第 12 輪 F4 純淨畫面、X10 老闆鍵＋中斷恢復（行為 15、原始碼 2） */
  "test-foss-audit.js",   /* 11/12 第 11 輪 F2 漏斗報告（行為 11、原始碼 1）、X7 開源授權檢查（行為 7、原始碼 1）、X3 匿名健康摘要（行為 12、原始碼 2） */
  "test-galaxy.js",
  "test-gate-siege-3d.js",   /* 11/15 星門圍城切 3D 星盤（m/07bhg-gatesiege.js 檔尾 gsvFlat 那一段）：視角三態與記住、不再一律平面、舊版塔防與車輪戰不受影響、記號 3D 分類（貼地／直立／頭頂）、gsvFrame 兩種座標、「更多」那顆（06-cpu parkBtn）、3D 開不起來退回平面；DOM 與 park3d 都是假的，3D 畫面本身沒有實機驗收（行為 19、混合 3、原始碼 3） */
  "test-gate-siege.js",   /* 11/15 黑洞・星門圍城 gate-siege-v1 候選（m/07bhg-gatesiege.js 的 GSV 純規則、local.js tdRebuild 部署換手、接線原始碼；第 1、3、6 關） */
  "test-gatesiege-raid-tips-1211.js",   /* 12/11 星門圍城急襲關第 13～24 關開局吐司拿掉「星樞性格」說法（文字盤查 C-2）：v2 沒有性格選步、say／tip 不再寫性格、提到的落子回合真的有波次、新句子在 I18N_EN 有英文（行為 4） */
  "test-gatesiege-tips-1211.js",   /* 12/11 星門圍城第 1～12 關開局吐司、輸了的提示照 v2 規則改寫（文字盤查 C-1）：不再提舊招式與舊機制、提到的招式都在 v2 招式表、新句子在 I18N_EN 有英文（行為 4） */
  "test-grade-wording.js",
  "test-growth.js",   /* 11/15 對戰後的角色成長（m/07grw-growth.js）：快照比對只列有變化的、升級那句、體力只比同一次開 App、結果視窗插入時機（延後、逾時）、減少動態不跳數字；遠征令拿掉、配樂收藏與再看第一章搬到設定聲音頁（07mnq）；08b／07bhw／05b／m.html 接點（行為 9、混合 1、原始碼 4） */
  "test-gx-gatepano.js",   /* 11/15 開發者選星頁截圖「重新繪製滿版環景的幻譜星門讓玩家選」「觀星臺有什麼神秘的力量」：直式整個畫面是一圈水墨環景、星球各自去背疊上去、左右拖曳繞一圈（m/07gxp-gatepano.js）；說明卡兩版共用與星碑共鳴文案（m/07gx-galaxy.js）；從星圖石碑進星門的過場（m/07gxt-guanxing.js gxtGate）（行為 9、混合 1、原始碼 3） */
  "test-gx-parkinfo-1115.js",   /* 11/15 開發者紫淵對局截圖「修正」：幻譜星門的星系裡點遠方，跳那個星系自己的說明卡，不再跳玩家主題的遠景（山水亭橋）、也不撿朝代珍品（m/07gx-galaxy.js gxParkInfo、m/06-cpu.js parkInfo）（行為 4、原始碼 1） */
  "test-gxt-fx-1116.js",   /* 11/16 開發者（觀星臺）「點擊這一頁每一個入口後，可以先有個動畫過場…不然玩家會覺得怎麼進來的」：渾儀、天頂黑洞、右側星空各一段短過場與一句話（m/07gxt-guanxing.js gxtFx、gxtFxPlan）（行為 4、原始碼 1） */
  "test-gxt-unlock-1116.js",   /* 11/16 出入口盤查：黑洞只剩星門圍城後，打贏只寫 gsv，觀星臺解鎖原本只看 bhWin／bhtd，新玩家永遠看不到觀星臺；gxtOpen 加看 gsv 勝場 */
  "test-handoff-facts.js",   /* 11/13 交接單事實段自動產生＋核對公開連結 review_loop/handoff-facts.js（行為 10、原始碼 1；評比工具不在公開副本時整檔跳過；11/15 加 evidence.md 四欄格式） */
  "test-haptics.js",   /* 11/12 第 11 輪 X2 觸覺回饋（行為 11、混合 1、原始碼 1）、X1 棋譜變著（行為 8、原始碼 1） */
  "test-health-funnel.js",   /* 11/12 第 11 輪 F2 漏斗報告（行為 11、原始碼 1）、X7 開源授權檢查（行為 7、原始碼 1）、X3 匿名健康摘要（行為 12、原始碼 2） */
  "test-health.js",   /* 11/12 第 10 輪 F2、效能浮標 */
  "test-home-bar-1115.js",   /* 11/15 開發者首頁截圖：回報問題移到快速對局下面、改成跟快速對局／更多玩法同一種大按鈕，三顆的底都帶透明度（m/07z-homemap.js hmGoBar 與樣式）（原始碼 3） */
  "test-home-order.js",   /* 11/13 第 14 輪 X2 星槎傾斜權限不自動問（行為 6、原始碼 1）、首頁焦點順序（行為 5、原始碼 1） */
  "test-home-wide-classic-1128.js",   /* 11/28 #255 第 4 項 經典世界首頁四季日夜 8 張 iPad 橫版（07z HMW_CL）：上 CDN 前預設關、直版照舊、座標沿用 l1610 只修秋夜山門、載不到只關經典、跨入夜先載好再換（vm 實跑） */
  "test-home-wide.js",   /* 11/13 首頁接 iPad 寬版圖 home_p34／home_l1610：挑圖、退回原圖、座標表、走路節點、網址版本、cover 填滿（07z HMW、07fl xflCover；行為 8、混合 1） */
  "test-homeclamp.js",
  "test-human-ai.js",
  "test-human-p1.js",
  "test-i18n.js",   /* 11/13 第 14 輪 F1 英文介面架構（m/07i18n.js；行為 31、混合 2、原始碼 4） */
  "test-icon-onerror-1126.js",   /* 11/26 W152 圖示載不到時的備援（m/02-shell.js ETIMG）：組出 onerror 拿去 new Function 編譯並用假 img 實際跑（改抓經典版、換舊圖、換表情文字）；掃所有 m/*.js 的 onerror 不能有反斜線 */
  "test-ipad-3d-landscape-1127.js",   /* 11/27 #255 iPad 橫向對局頁 3D 撐滿左欄高度（room() 只扣同一欄）、左欄把寬度讓給 3D（m.css；平面棋盤照舊） */
  "test-ipad-fill.js",   /* 11/13 遊戲畫面都要滿版：iPad／Duo 直向填滿寬度、橫向兩側模糊底（07fl；行為 8、原始碼 1） */
  "test-ipad-scene-review-1126.js",   /* 11/26 W164、W165 外部複審：營地橫式結業路線補上環線最後一段（vm 跑 cpCfgL＋shwPath 量長度）、書齋橫式點亮格器物照 D.wide 跳說明（vm 跑 sciMount），含改壞驗證 */
  "test-jh-canal-1122.js",   /* 11/22 W46 十州漕運殘局（門派任務版）：運河四州、時辰換州、真題庫挑題（一～三步殺、殺法標籤）、點船挑題、殘局頁外掛模式驗證、每天每州修為只給一次、漕船圖與退路；11/22 停靠點避開長卷原有的船與岸、船貼水面（行為 7、混合 1、原始碼 2） */
  "test-jh-central2-1126.js",   /* 11/26 W87-2 中炮門地底迷宮第二層（m/07z9m-central2.js）：vm 跑雙炮衛看 3 格、另一個炮衛擋住就看不到、前衛不踩水窪（含改壞驗證）；淺水窪多耗一回合、自動走繞開；地圖 BFS、必經走廊、任一炮衛慢 1～7 回合都走得過；兩段題庫 core.js 獨立重算 */
  "test-jh-central3-1126.js",   /* 11/26 W87-3 中炮門地底迷宮第三層（m/07z9m-central3.js）：滾動糧桶（滾到底、停在不是空地或有守衛的前一格、擋路擋光擋視線）、車衛＋雙炮衛、地圖與安全路線、題庫 core.js 重算（行為 7、原始碼 1） */
  "test-jh-corner-1126.js",   /* 11/26 W87-2 仕角炮地底迷宮（m/07z9m-corner.js）：vm 跑朝奉機關只在那一間斜走、只看正在走的那一條斜線（另一條、每邊正中間、出了那一間都看不到、擋光）（含改壞驗證）；銅鏡照亮整條直線；地圖 BFS 與 512 種步調錯開都有不被抓的路；兩段題庫 core.js 獨立重算 */
  "test-jh-corner2-1126.js",   /* 11/26 W87-2 仕角炮地底迷宮第二層（m/07z9m-corner2.js）：vm 跑可轉銅鏡（順時針轉、算一回合、光束照亮、照到的朝奉眩暈 2 回合、走到旁邊只照亮）（含改壞驗證）；地圖 BFS、任一朝奉慢 1～7 回合都走得過；兩段題庫 core.js 獨立重算 */
  "test-jh-corner3-1126.js",   /* 11/26 W87-3 仕角炮門地底迷宮第三層（m/07z9m-corner3.js）：鐵柵踏板（封九宮兩角、只做一次、擋路不擋光）、朝奉跳過封住的角＋外圍車衛、地圖與安全路線、題庫 core.js 重算（行為 7、原始碼 1） */
  "test-jh-cross-1124.js",   /* 11/24 W87 過宮炮地底迷宮（m/07z9m-cross.js）：vm 跑炮型護院視線、走法、地圖 BFS 與不被看到的路線搜尋、碑刻；題庫用 core.js 獨立重算 */
  "test-jh-cross2-1126.js",   /* 11/26 W87-2 過宮炮地底迷宮第二層（m/07z9m-cross2.js）：vm 跑間歇蒸氣（奇數回合噴、擋光擋炮衛視線不擋路、走一步原地等都會換）、炮衛照第一層隔紙架看（含改壞驗證）；蒸氣永遠不噴走不過；地圖 BFS、任一炮衛慢 1～7 回合都走得過；兩段題庫 core.js 獨立重算 */
  "test-jh-cross3-1126.js",   /* 11/26 W87-3 過宮炮門地底迷宮第三層（m/07z9m-cross3.js）：油布（垂著是炮架、掀起來照亮四周、花一回合）、兩個炮衛、地圖與安全路線、題庫 core.js 重算（行為 7、原始碼 1） */
  "test-jh-elephant2-1126.js",   /* 11/26 W87-2 飛相地底迷宮第二層「淤泥闈場」（m/07z9m-elephant2.js、jhMzStep 的 afterMove）：vm 跑淤泥一路滑到底、考箱推進淤泥當煞車與還原、自動走不踩淤泥、用真的 jhMzStep 搜尋走得過、題庫（馬收尾殺題＋解殺題）與改壞驗證 */
  "test-jh-elephant3-1126.js",   /* 11/26 W87-2 飛相地底迷宮第三層「絕密號舍」（m/07z9m-elephant3.js）：vm 跑小水坑走不過、破桌推進水坑填平、自動走不走水坑、雙相在上半場、用真的 jhMzStep 搜尋走得過、題庫（兵收尾殺題＋解殺題）與改壞驗證 */
  "test-jh-fanggong-1122.js",   /* 11/22 W48-S4 反宮馬門「活字排局陣」（開發者「門派分給三位平行做完」；選單「照主線次序才算對」）：m/07z9g-fanggong.js 課程主線取出與合法、三級出題（初中只打散黑方、高級紅黑都打散）、照主線次序判對錯並指出第幾步、走不下去指出原因、每天修為只給一次（行為 5、原始碼 1） */
  "test-jh-feixiang-1122.js",   /* 11/22 W48-S8 飛相門「築堤擺陣形」（擺陣，193 第 5 節）：三級子數與步數、出題局面合法且同一天固定、最少步數由模組 IDA* 與測試另寫的雙向 BFS 兩套對得上、走法不吃子帥不動、提示最近的子、每天一次修為（行為 6、原始碼 1） */
  "test-jh-fxqm-legal-1123.js",   /* 11/23 W73 飛相、起馬題目局面合法（Pikafish 棋理驗證：飛相 36% 過河相／出九宮仕、起馬約 5% 黑子超量）：獨立合法檢查、日期模擬 */
  "test-jh-gong-1122.js",   /* 11/22 W48 過宮炮門「宣紙蓋子位」（記位，193 第一批）：三級難度、真殘局題庫出題池與有炮優先、一輪三題固定與換日、抽子規則、同種互換算對、每天一次修為（行為 5、原始碼 1） */
  "test-jh-halls8-1123.js",   /* W48 其餘八派門內頁：JH_HALL、玩法入口（m/07z9l-halls.js） */
  "test-jh-horse-1126.js",   /* 11/26 W87-2 起馬地底迷宮（m/07z9m-horse.js）：vm 跑無韁野馬循足跡追（慢 LAG 步、不會越追越遠）、蹩馬腿困住、地圖 BFS 與不被撞倒的路線搜尋（狀態含足跡）；題庫用 core.js 獨立重算（最後一步是馬）；〔原始碼〕LF、include 排在屏風馬後面、搖桿說法 */
  "test-jh-horse2-1126.js",   /* 11/26 W87-2 起馬地底迷宮第二層「烽火暗驛」（m/07z9m-horse2.js）：vm 跑追跡野馬只慢 2 步、碎瓦片踩碎＋野馬那一回合多跳一步＋stop、自動走不踩瓦片、用真的 jhMzStep 搜尋走得過、題庫與改壞驗證 */
  "test-jh-horse3-1126.js",   /* 11/26 W87-2 起馬地底迷宮第三層「急遞暗房」（m/07z9m-horse3.js）：vm 跑單向驛門照方向、自動走照驛門找路、野馬不能落在驛門也不能把馬腿踩在驛門、兩匹野馬慢 2／4 步、用真的 jhMzStep 搜尋走得過、題庫與改壞驗證 */
  "test-jh-kick-1122.js",   /* 11/22 W45② 十州踢館令（開發者選單：相剋表、印記＋棋譜＋修為 30、程式畫的戰書旗）：相剋表、定式合法且局面對得上、解鎖條件、開局參數、結算只給一次、再下一盤、小卡內容；W65 戰書段連結字色對比（行為 11、原始碼 2） */
  "test-jh-liepao-1122.js",   /* 11/22 W48-S5 列炮門「擊板記譜局」（開發者「門派分給三位平行做完」）：m/07z9h-liepao.js 課程主線取出與合法、三級步數 4／6／8 與分段 3～4 步、同一輪 3 題開頭不同、判一步分「動錯子／落點錯」、每天修為只給一次（行為 5、原始碼 1） */
  "test-jh-maze-1123.js",   /* 11/23 W71 中炮門地底迷宮第一層（m/07z9m-maze.js）：vm 跑真的走路、暗匪、光、殘局判斷；兩題殘局用 core.js 獨立重算唯一一步殺 */
  "test-jh-maze-a11y-1128.js",   /* 11/28 W198／W128／W162 迷宮殘局報讀棋盤（07z9m-maze.js draw）：90 格 role=button、名稱各不相同、一次一格 tabindex=0、選取／剛走到／提示後綴、格線棋子虛線框 aria-hidden；方向鍵、Enter；屏風馬女塾 ‹ › 名稱（07z9c-screen.js）；改壞驗證 5 種（行為 3、原始碼 2） */
  "test-jh-maze-again-hint-1128.js",   /* 11/28 W195 迷宮「再走一次」開的新一趟第一次提示免費（07z9m-maze jhMzNew 明寫 hintUsed:false；照畫面的 Object.assign 重播，改回原本 3 項紅） */
  "test-jh-maze-again-state-1128.js",   /* 11/28 W225 迷宮「再走一次」不帶上一趟的機關狀態（jhMzNew 明寫 flare、mir、mudIn、dropN、gateN、caughtBy、hintOn 初值）；通用守門：07z9m-*.js 寫進 S 的欄位都要有初值或寫明另有地方重設 */
  "test-jh-maze-fall-1124.js",   /* 11/24 開發者「做一個掉入迷宮的轉場」：從大廳進迷宮才播、該派牆面材質（同源載不到改 CDN）、標題卡、1.2 秒落地／2.4 秒收掉、點一下跳過、減少動態只淡入標題（m/07z9m-fall.js；行為 5） */
  "test-jh-maze-helper-1130.js",   /* 11/30 #202 迷宮提示人照這一派的掌門（07z9m-maze jhMzMaster 讀 OSC.MST），不再寫死葛青禾：vm 跑十派＋不認得的派退回；JhMaze 的 HELP 用 jhMzMaster〔原始碼〕1 項、〔混合〕1 項 */
  "test-jh-maze-layers-1126.js",   /* 11/26 W87-2 地底迷宮換層（m/07z9m-maze.js jhMzLayer／jhMzDeep／jhMzPick、07z9m-fall.js 層數標題、07z9m-central2.js 中炮門第二層示範）：vm 跑登記多層不動第一層、存檔分層、最深層含舊存檔、選層鎖住、門內頁入口、轉場何時播（含改壞驗證） */
  "test-jh-maze-lore-content-1124.js",   /* 11/24 兵卒、飛相迷宮的碑刻內容與像素材質：件數跟地圖 L 一致、中英文齊、走過去讀得到、順序對（m/07z9m-pawn.js、07z9m-elephant.js；行為，每派 1 項） */
  "test-jh-maze-multisol-1126.js",   /* 11/26 W87-2 迷宮殘局接受所有最快殺法（m/07z9m-maze.js jhMzTry／jhMzReply／jhMzNow 照 alt、maze-puzzles.js --multi）：vm 跑第二種殺法也算對、不是最快殺不算、舊題相容；core.js 獨立重算 alt 樹（含改壞驗證） */
  "test-jh-maze-render-1124.js",   /* 11/24 W87c 迷宮回味感：vm 跑閃爍、材質載入（假 three）、斜向方向鈕、W97 提示限次、ptr 防呆、迷路版地圖 BFS；斜俯視、W99 逃跑的介面用原始碼比對（標〔原始碼〕〔混合〕） */
  "test-jh-maze-sack-1124.js",   /* 11/24 W71e① 迷宮：撞到跳不過的糧袋（兩袋並排、後面是牆或石門）回傳 block:"jump"，畫面說「炮只能隔一個子跳」；一般牆不帶、跳得過的照跳（vm 跑 m/07z9m-maze.js；行為 3） */
  "test-jh-maze-save-1126.js",   /* 11/26 W87-2 地底迷宮存檔跟旅程走（m/05b-save.js JOURNEY_KEYS 加 jhMaze*、各層、題目指標）：vm 跑真的 saveSnap／saveApply＋jhMzGet／jhMzSave，十派每層都在清單、兩段旅程互不影響、舊存檔升上來（含改壞驗證） */
  "test-jh-maze-vault-1127.js",   /* 11/27 W172 漕運鑰匙開地底迷宮的隱藏密室（m/07z9m-vault.js、07z9b-jianghu.js jhCanalMark）：只發給第二層有密室的派、只發一次；銅鎖門沒鑰匙打不開、開過永久開；殘譜架第一次給修為；鑰匙不開石門、不改水窪；改壞驗證四種 */
  "test-jh-opp-1126.js",   /* 11/26 W87-2 列炮地底迷宮（m/07z9m-opp.js）：vm 跑淨面戲軸繞九宮外圈、緊鄰四格＋飛將（隔水溝也看得到、戲箱擋住）（含改壞驗證）；冷光柱點亮整欄；地圖 BFS 與兩種步調差都有不被抓的路；兩段題庫 core.js 獨立重算 */
  "test-jh-opp2-1126.js",   /* 11/26 W87-2 列炮地底迷宮第二層（m/07z9m-opp2.js）：vm 跑墜落布景（繩扣觸發、擋路擋光、有守衛不落、截斷車衛視線、拖回還原）（含改壞驗證）；自動走繞開繩扣；地圖 BFS、長廊必經、任一守衛慢 1～7 回合都走得過；兩段題庫 core.js 獨立重算 */
  "test-jh-opp3-1126.js",   /* 11/26 W87-3 列炮門地底迷宮第三層（m/07z9m-opp3.js）：機關戲帳（踩踏板整排放下或收起、放下擋光不擋路）、兩將衛＋車衛、地圖與安全路線、題庫 core.js 重算（行為 7、原始碼 1） */
  "test-jh-palace-1126.js",   /* 11/26 W87-2 反宮馬地底迷宮（m/07z9m-palace.js）：vm 跑墨工傀儡跳日字、反宮挑離工坊中心最遠的落點、蹩馬腿、墨池裡看不到也抓不到（含改壞驗證）；墨池擋光；地圖 BFS 與任一傀儡慢 1～7 回合都有不被抓的路；兩段題庫 core.js 獨立重算 */
  "test-jh-palace2-1126.js",   /* 11/26 W87-2 反宮馬地底迷宮第二層（m/07z9m-palace2.js）：vm 跑墨閘踏板切換閘墨池（漲滿擋路擋光、乾涸平地、原地等不切換、有傀儡不漲、拖回還原）（含改壞驗證）；傀儡路線跟著變；地圖 BFS、任一傀儡慢 1～7 回合都走得過；兩段題庫 core.js 獨立重算 */
  "test-jh-palace3-1126.js",   /* 11/26 W87-3 反宮馬門地底迷宮第三層（m/07z9m-palace3.js）：連通墨口（人或傀儡冒到另一頭、另一頭有人冒不出來、傀儡換工坊）、一快一慢兩隻傀儡、地圖與安全路線、題庫 core.js 重算（行為 7、原始碼 1） */
  "test-jh-pawn2-1126.js",   /* 11/26 W87-2 仙人指路地底迷宮第二層「漏月迷陣」（m/07z9m-pawn2.js、jhMzPath 的 lv.canMove）：vm 跑竹林只能上下直走（onStep 與自動走）、巡竹兵卒過河加左右視線、逐回合模擬走得過（守衛慢 1～7 回合也一樣）、題庫與改壞驗證 */
  "test-jh-pawn3-1126.js",   /* 11/26 W87-2 仙人指路地底迷宮第三層「聽泉幽窟」（m/07z9m-pawn3.js）：vm 跑流水石階把人往下沖一格＋stop、往上游被沖回、自動走不踩、三隻兵卒、用真的 jhMzStep 搜尋走得過、題庫與改壞驗證 */
  "test-jh-qima-1122.js",   /* 11/22 W48 起馬門「驛馬繞險路」（找路，193 第一批）：傌照真走法（蹩馬腿、不吃子）、險格＝黑方不動能直接吃到、最短安全路線、三級出題（黑子數、步數、起終點安全、沒被將軍、同一天固定）、每天一次修為（行為 5、原始碼 1） */
  "test-jh-same-1126.js",   /* 11/26 W87-2 順炮地底迷宮（m/07z9m-same.js）：vm 跑鹽道暗哨一回合衝兩格、撞牆花一回合轉身、只看正前方、衝到玩家就停（含改壞驗證）；鹽灶點亮與擋視線；地圖 BFS 與不被抓的路；題庫 core.js 獨立重算 */
  "test-jh-same2-1126.js",   /* 11/26 W87-2 順炮地底迷宮第二層（m/07z9m-same2.js）：vm 跑灰燼激起火星（照亮 5 格、亮 2 回合）、衝刺暗哨同一直線轉向朝火星衝（含改壞驗證）；自動走繞開灰燼；地圖 BFS、任一暗哨慢 1～7 回合都走得過；兩段題庫 core.js 獨立重算 */
  "test-jh-same3-1126.js",   /* 11/26 W87-3 順炮門地底迷宮第三層（m/07z9m-same3.js）：推移鹽箱（推一格、後面要空地沒守衛、擋路擋光擋暗哨視線）、三個衝刺暗哨、地圖與安全路線、題庫 core.js 重算（行為 7、原始碼 1） */
  "test-jh-screen-1122.js",   /* 11/22 W48 屏風馬門門內（開發者：要跟中炮門不同玩法；三種都做、前院不站門人）：守中宮起始局面合法、開局參數、大子淨虧計算、走滿 10 步過關且修為只給一次、淨虧當場失敗、別的對局照舊、挑錯著與算帳每天一次修為、門內設定與 3D 路網；PR #39 審查：換子途中不判失敗；11/22 先棄後取：淨虧後寬限 2 步、取回就清掉、走滿 10 步還虧算輸（行為 13、原始碼 1） */
  "test-jh-screen-1126.js",   /* 11/26 W87-2 屏風馬地底迷宮（m/07z9m-screen.js）：vm 跑馬型銅人的日字落點、蹩馬腿（石鼓、玩家站在馬腿）、巡邏範圍、地圖 BFS 與不被逮到的路線搜尋；題庫用 core.js 獨立重算（最後一步是馬）；〔原始碼〕LF、include 順序、搖桿說法 */
  "test-jh-screen2-1126.js",   /* 11/26 W87-2 屏風馬地底迷宮第二層（m/07z9m-screen2.js）：vm 跑銅人馬衛地裂不擋馬腿、落不到地裂、石鼓蹩腿、玩家站馬腿、不出廳（含改壞驗證）；地裂擋人不擋光；地圖 BFS、石橋必經、任一銅人慢 1～7 回合都走得過；兩段題庫 core.js 獨立重算 */
  "test-jh-screen3-1126.js",   /* 11/26 W87-3 屏風馬門地底迷宮第三層（m/07z9m-screen3.js）：轉向石鼓（轉 90 度花一回合、凸起蓋住的格子蹩馬腿、人照樣能走）、連環馬衛（兩隻同方向跳、蹩住一隻一起換方向）、地圖與安全路線、題庫 core.js 重算（行為 7、原始碼 1） */
  "test-jh-screen3-again-1128.js",   /* 11/28 W196 屏風馬第三層「再走一次」石鼓回到原本方向（07z9m-screen3.js 包住 jhMzReset）：照畫面真實做法 Object.assign(S, jhMzNew) 開新一趟、被拖回入口照舊、其他層不受影響、密室包裝照樣有效；改壞驗證 3 種（行為 4、原始碼 1） */
  "test-jh-shunpao-1122.js",   /* 11/22 W48-S6 順炮門「搶攻算殺步」（計步）：連將殺步數手算案例、60 題題庫用獨立搜尋重算（少一步殺不了）、示範殺法逐步重放、一輪 3 題、修為一天一次與連對數（行為 6、原始碼 1；PR #53 後改問最快幾步殺、獨立重算） */
  "test-jh-xianren-1122.js",   /* 11/22 W48-S7 仙人指路門「探路猜陣勢」（推測，193 第 4 節）：課程第 7～16 課主線合法且布局分類跟黑方第一步動的子一致、三級選項組成、同一天固定、答錯指出第一個分岔、提示最特別的一步、每天一次修為與探路紀錄（行為 5、原始碼 1） */
  "test-jh-zm-engine-1123.js",   /* 11/23 W73 順炮、仕角炮、反宮馬棋理修正（Windows Claude 1 用 Pikafish 驗出）：順炮 90 題局面合法（獨立檢查子數、九宮、仕相兵、照面）、引擎最短殺等於答案；仕角炮 60 題引擎條件（吃差 50 cp 內／不吃好 100 cp 以上）、13 題舊題不在；反宮馬 palace_horse_06 例題 b 不出（行為 5、原始碼 1） */
  "test-jianghu-wind-1121.js",   /* 11/21 W45 十州棋館風向標（m/07z9b-jianghu.js：照共用天氣挑 2～3 派順風、旗號金光、上課與掌門修為多給、每派每天一次；行為 8、原始碼 1）；PR #15 審查後續：掌門盤照開局時記下的順風算、+30 說明（行為 +1、原始碼 +1）；PR #16 審查：有 zmCur 沒有 jw（下到一半）照現在的天氣算 */
  "test-jinju-pick-1213.js",   /* 12/13 #772 預驗：棋譜庫「選一本棋譜」的今局新篇（m/10b-libmap.js LB_PICK_MORE）只在 api("/db/books") 書目有 jinju 時才列；原檔擷取 vm 跑，書目沒有、有、還沒回來三種；改壞驗證（行為 4） */
  "test-jret-1123.js",   /* 11/23 W80 開局的來處：從門派開的棋局返回門派（門下棋友、挑戰掌門、踢館、守中宮）；再下一盤仍回門派、從渡口驛站開局照舊、12 小時失效；W81 來處依代號分開存（繼續那一盤不被蓋掉）、掌門局標題 */
  "test-kaiju-late-1125.js",   /* 11/25 開發者截圖：練功房下到第 5、6 步才跳出開局「紅先」特效。kaijuFx 多 ok 參數，真正要播時（含等過場的重試）再問「同一盤、還沒走子」；練功房、線上對局都帶（m/01-board.js、08b-cpugame.js、09b-preload.js）。6 項行為（vm 跑 kaijuFx）、1 項〔原始碼〕 */
  "test-kid-time-maze-1125.js",   /* 11/25 唯讀審核：兒童模式／家長關大廳啟動不連大廳（m/02-shell.js NET_KIDOFF）、切背景照算家長時間（m/05-settings.js useTick(1)）、迷宮判負後不再接受落子（m/07z9m-maze.js lost） */
  "test-kill-layout-1127.js",   /* 11/27 W192 殺棋動畫三塊位置（m/00-util.js kxLayout）：vm 跑真函式，手機直式、iPad、3D 公園 × kill.json 三組 10 版高寬比都不重疊、夠高不出界；改壞驗證換回固定百分比要抓到重疊；kxPick 隨機挑字跳過潦草的版 3、版 7（行為 4、原始碼 1） */
  "test-km-master-1211.js",   /* 12/11 開發者選單：幻影棋客十種大師棋風（開局庫＋擬合權重）：照 T.w 換步、只在第 10～16 級校準過的格子生效、權重與校準表形狀、開局庫每步合法、十位彼此明顯不同、練功房十個按鈕中英文且不寫本名（行為 7，含三處改壞驗證） */
  "test-land3d.js",   /* 11/12 晚上逐項分類（第 8 輪證據頁） */
  "test-layout-r16.js",   /* 11/13 第 16 輪版面缺陷清零：棋譜庫、大廳、44×44 點選範圍、殘影讓開、量測誤報排除（tools/qa/device-fit.js）（行為 5、混合 1、原始碼 5） */
  "test-layout-gate.js",   /* 12/11 版面閘門 layout-gate.js 自我測試（開發者 12/11 版面規則的自動把關）：練功房分組標題三種＋12/11 盤查 9 處從原始檔切得到、切不到寫出案例並結束代碼 2；judge 判定折行（行數、高度 1.3 倍）、超框、重疊、溢出；找 Chrome 順序與找不到回 2（實跑 CLI）；金絲雀沒被判錯回 2；量測 html 只放暫存資料夾。用假 Chrome 不開瀏覽器，實跑在 verify.yml（行為 6，改壞驗證 6 種） */
  "test-lefty.js",   /* 11/13 第 12 輪 F1 左撇子單手模式＋F2 剩餘小目標（行為 10、原始碼 2） */
  "test-legend-keep-1126.js",   /* 11/26 W157 外部複審：古戰場自由段保護任務（函谷關）提早結束時也要檢查保護的子；vm 跑 07-legend.js 的判斷，含改壞驗證 */
  "test-legend-wording-1124.js",   /* 11/24 開發者截圖：石桌往事第二回「她去掰」和三題記盤題（第 4、7、10 步，寫明是哪一步吃掉的那顆）改寫；正本放 source/xiangqi-db/park-legend.json（混合 1） */
  "test-mainquest.js",   /* 11/13 新手體驗第一波：主線電影播放器 07mnf、星槎遠征令／下一步／大禮包 07mnq、殘局解開儀式、電影中通知排隊（行為 8、原始碼 3） */
  "test-make-evidence.js",   /* 11/22 W60-A2 證據同次重產：讀驗證紀錄、同一次執行才產生、evidence.md 格式與發布標記、跟 check-evidence.cjs 比對、分類報表、verify-all 執行編號傳遞、指令拒絕不同次（行為 7、原始碼 1） */
  "test-mate-retry-king-1130.js",   /* 11/30 開發者實機：星門圍城輸了馬上「再打一次」帥不見——park3d mateFx 換盤就還原帥、不藏（CAPKEY）〔原始碼〕1 項、〔混合〕1 項 */
  "test-mathmodel-1046.js",   /* 11/15 意見表 1046 數學模型（三方審查第一步＋第二步）：影子模式必改 1～4（存檔還原、送殺漏殺、輸棋上限 MXS.lose、k 與門檻）、K 48／32、升段保護、一般棋友 100 人門控、建議先練三級信心、talentCache6（行為 17、混合 4、原始碼 1） */
  "test-mathmodel-79.js",   /* 11/15 數學模型驗證閉環（ChatGPT 第二次重評第 2～4 項）：本機影子紀錄與開發者匯出、匿名欄位不變、離線比較 mx-compare.js（完整盤、截斷長局）、Lichess 固定版本的數值與殺棋分界整點、用語統一、階段差異配對估計＋選擇效應修正與模擬（行為 20、混合 1、原始碼 3） */
  "test-mathmodel-80.js",   /* 11/15 數學模型（ChatGPT 第三次重評的改善單）：離線工具的資料資格篩選與共同有效盤集合（重現的 score＝999、full:0 兩個漏洞）、模擬比例的 Monte Carlo 區間與固定情境／判定、HAC／區塊重抽離線對照、SK.PICK 與版本雜湊紀錄 mx-manifest、預先驗證方案 v1.1（行為 13、原始碼 2） */
  "test-mathmodel-81.js",   /* 11/15 數學模型（ChatGPT 第四次重評的改善單＋開發者決定）：離線工具原始格式先驗再轉型（null、字串、缺識別欄位不進分母；真正的 0 分留著）、新舊配對盤數、弱項建議的放行條件 SK.PICKOK（沒有基準時畫面不變）、三種對照算法與算法三角對照、本機紀錄多存標準開局與提示悔棋、Wilson 完整精度、方案 v1.2／外部公式參考 v2／manifest 說明（行為 14、混合 3、原始碼 4） */
  "test-mathmodel-82.js",   /* 11/15 數學模型（ChatGPT 第五次重評的改善單＋引擎預算敏感度）：算法對照每一對各自算人數與來源（單人 120 盤不能借別人的人數）、探索性的標籤與「可比較的 k／3 項」、方案 v1.3、引擎預算敏感度工具 engine-budget-check.js 的抽樣／續跑／比較（用假的評估函式，不啟動引擎）（行為 6、混合 1、原始碼 2） */
  "test-maze-chars-1126.js",   /* 11/26 迷宮地圖字元不跨檔撞名：依序載入全部 m/07z9m-*.js，每載一個就比對 JH_MZ_OBJ／JH_MZ_TILE 有沒有被後面的檔蓋掉；含改壞驗證 */
  "test-maze-illegal-1125.js",   /* 11/25 第 22 輪評比 P2：地底迷宮殘局點到不合棋規的位置不算答錯（m/07z9m-maze.js jhMzLegal 用 XQCore 核對），合法但不是正解才算一次 */
  "test-maze-review-1126.js",   /* 11/26 W153～W155 外部複審：迷宮過關那句話有下一層就說通到下一層（jhMzDoneText）、飛相第二層石門紅方要有相、多解題題面不寫死最後一步、反宮馬不標馬後炮；vm 跑十派第一、二層，含改壞驗證 */
  "test-mp-p2.js",   /* 11/13 Android 三方實測 P2：訊號膠囊不壓棋盤（07hs nsgPos）、網路恢復 5 秒內連回（net.js netBack／FAST_WIN／連線逾時）、觀眾進場棋鐘（obsTk）（行為 7、原始碼 1） */
  "test-mvt-hold.js",
  "test-name-safe.js",   /* 11/13 紅藍隊 r15 R05（威脅模型 I6）名字安全顯示 m/07x4 lbnBad／lbnShow：惡意名字換稱號、正常名字 0 誤擋、兒童看別人一律稱號（行為 6、原始碼 2）；11/13 不雅字詞清單＋誤擋測試、不合格名字對外改送稱號、稱號三選一（行為 +3、原始碼 +2） */
  "test-net-chaos.js",   /* 11/12 晚上逐項分類（第 8 輪證據頁） */
  "test-net-draw-decline.js",   /* 12/13 玩法盤查第 2 輪 G4（P1）線上對戰對方提和時按「拒絕」不再變成雙方同意和棋（netPvp 看 side） */
  "test-net-failover-1122.js",   /* 11/22 W53 大廳連線「連不上換下一個網址」：沒備援照舊只連主網址、主網址連不上換備援並記住、重開從記住的開始、連上後才斷不換、兩個都不通輪流試、記住的不在清單從頭、正式版備援清單是空的（行為 6、原始碼 1） */
  "test-net-guard.js",
  "test-net-invite-stale-1213.js",   /* 12/13 玩法盤查 PA061（P1）＋PA063（P2）送出的邀請晚到的接受：接受別人的邀請、觀戰、改邀請別人、改按隨機配對時先撤掉還掛著的邀請（net.js dropPend）；晚到的接受不開局、回 cancel（busy），等開局的一方 3 秒內收到「對方已經在下別盤／已經撤回邀請」；隨機配對配得到；冒名的接受、cancel 不理；matchfail 字句有英文；改壞驗證 9 種（行為 16、混合 1） */
  "test-net-leave-confirm-1213.js",   /* 12/13 玩法盤查 PA048（P1）對局中會離開這盤的鈕先確認：對手在跟我下的這盤，棋友卡（oppCard、playerCard）不出觀戰鈕；看別盤、千秋盃兩顆觀戰鈕、邀請視窗接受先跳確認（寫明算輸），婉拒＝婉拒邀請；下完了照舊直接走；兩句確認有英文；UI 從 m/*.js 原檔擷取、XQNet 用真的 net.js；改壞驗證 7 種（行為 13、原始碼 1） */
  "test-net-link.js",   /* 11/13 第 12 輪 X11 連線同步頻道（行為 15、原始碼 1）、換手機轉移碼補強（行為 11、原始碼 1） */
  "test-net-linksig.js",   /* 11/13 第 13 輪 X2 同步頻道簽名、防重放、除錯小卡（行為 11、原始碼 1） */
  "test-net-notes.js",   /* 11/13 開發者選「只記在對局紀錄」：晚到推翻、千秋盃擋下沒簽名的動作寫進賽後紀錄（net.js notes()、m/07hs-netsig.js nsgNotes、09b 結果視窗、10-db 檢討頁 ℹ；行為 5、原始碼 1） */
  "test-net-p2-r10-1213.js",   /* 12/13 玩法盤查第 10 輪線上對戰 PA047（P1）再來一局對方沒同意不計分、PA055 斷線中認輸／同意和收斂、PA062、PA064、PA076、PA077、PA078、PA104；每條改壞驗證（行為 37） */
  "test-net-pin.js",   /* 11/13 第 14 輪 F2 開局公開金鑰驗證、千秋盃 k 簽名（行為 13、原始碼 1） */
  "test-net-reconnect.js",
  "test-net-rematch-race-1213.js",   /* 12/13 玩法盤查 PA075（P1）兩邊幾乎同時按「再來一局」（相差 5、30 毫秒，同一秒同 id、跨秒不同 id）收斂成同一份新局（net.js revTie 看 hcStr、revPick 同 gKey 時比 hcStr）：新紅方第一步黑方收得到、3 分鐘超時兩邊同記紅勝黑敗、沒有可疑事件；200 毫秒對照照常；改壞驗證 3 種（行為 8） */
  "test-net-rematch-turn-1213.js",   /* 12/13 玩法盤查 PA046（P1）再來一局的新局每步 3 分鐘從新局開始起算（net.js turnNew：換了對局 id、或結果從有變沒有也重設 arr）：上一盤 0 步認輸停 4 分鐘再按不會馬上判超時、3 分鐘沒走照樣判；停 1 分鐘不扣上一盤的時間；0 步超時後再來一局照常下；改壞驗證 4 種（行為 7） */
  "test-net-restart-1212.js",   /* 12/12 玩法盤查 PA016-a（P1）App 重開後收到的第一份對局也跟手機裡存的那份比對（xq_netSnap，最近 30 盤）：關著 App 時對方悔棋、改前面的棋步都不收、記可疑事件；正常往下走、快照比伺服器新、沒快照或壞掉、再來一局、觀眾照收；改壞驗證 6 種（行為 10） */
  "test-net-restart-flag-1213.js",   /* 12/13 玩法盤查 PA045（P1）App 重開接回快照（xq_netSnap）時這一手的起算時間沿用快照記的那一刻：關 App 超過 3 分鐘、對方已判超時，重開照收、記一負；關不到 3 分鐘每步剩餘照實扣；重開後走的那步 lft 照實；PA016 少一步照樣不收；改壞驗證 4 種（行為 8） */
  "test-net-sign.js",
  "test-net-start.js",   /* 11/13 開局那一方第一步之前的每步 3 分鐘：每步剩餘照走、判超時不分岔、坐黑判得出紅方超時、重抓不往後挪（net.js arr／ackTurn myStart；行為 4） */
  "test-net-unilateral-1212.js",   /* 12/12 玩法盤查 PA017（P1）線上對戰不收單方面的中止（只有不到 2 步、舊棋規、自己剛從斷線回來才收）；正常落子、認輸、開局取消、斷線後判和照舊；改壞驗證 3 種（行為 7） */
  "test-net-undo-1212.js",   /* 12/12 玩法盤查 PA016（P1）線上對戰不收單方面的悔棋（步數比手上少一律不收、簽成悔棋誰簽都不收、記可疑事件）；落子、提和、同意和、跳號補齊照舊；改壞驗證 4 種（行為 10、原始碼 1） */
  "test-newjourney-entry-1116.js",   /* 11/16 開發者「目前已經沒辦法新的旅程了嗎 假設有其他玩家想重玩的話 應該還是要跟存檔讀檔的格子」：存檔與讀檔面板最下面補一顆不管幾格有存檔都在的「開始新的旅程」，開選格頁（m/05b-save.js saveList）（行為 4、原始碼 2；11/16 加「回開頭畫面」） */
  "test-notation-samefile-1212.js",   /* 12/12 玩法盤查 G7（PA011 等）中文記譜：同一路兩個相仕用路數寫讀得到、兩路各有重兵加路數、四兵同路認前兵後兵、七本書中文來回、改壞驗證（行為 6） */
  "test-omen-engpos-1213.js",   /* 12/13 玩法盤查第 5 輪 G3（P1）：今日異象起始局面子數超額、吃回正常後送給 Pikafish 的局面 */
  "test-osc-en0.js",   /* 11/22 W62 門派英文內建 OSC_EN0：門派資料要翻的字串都有英譯、外掛字典還沒下載時派名定式名門人都是英文、中文模式不受影響（行為 3、原始碼 1） */
  "test-osc-err-pace-1124.js",   /* 11/24 開發者截圖（看懂失誤）「棋子動太快，玩家看不清楚」：lsnPlay 加節奏參數；修行課常見錯法先停 1.2 秒、每步 1.6 秒、可重看，走錯後反駁每步 1.4 秒；其他課照舊（m/07z7-lesson.js、m/07z9-school.js；行為 3、原始碼 1） */
  "test-osc-fellows-en-1124.js",   /* 11/24 #107 審查後續：修行頁英文「師友」句 oscFellows(sid)[1]——沒找到的秘境人物不列、名單跟中文一一對應並翻譯、全空用英文空句（m/07z9-school.js；行為 2） */
  "test-osc-formation-1128.js",   /* 11/28 W166 門派陣法連線純函式（07z9n-formation：十派陣型 OSC_FORM、formFind 左右／上下翻轉、順列炮與過宮／仕角炮照炮的來處分、formStep 狀態機、效能）；局面用 core.js 實際走出來 */
  "test-w166-form-2d-1205.js",   /* 12/05 W166 第 3 期 2D 陣法連線：formTick 擺成只響一次、對方打散有「啪」、自己走開不響、悔棋與接續不響、超過 30 手淡出、擂台／練習／盲棋／沒入派不畫、英文報讀、音效開關；formSvg 不擋點選、斷開裂兩段、色弱虛線、減少動態；01-board／08b 有接上（行為 9、原始碼 1、改壞驗證 4） */
  "test-w166-form-3d-1205.js",   /* 12/05 W166 第 4 期 3D 陣法連線（park3d fm3Sync）：帶子兩層＋金環、位置跟棋子同一套 pos()、只在內容／翻盤／格距／色弱變了才重建、斷開裂兩段淡出後拿掉、減少動態、黑洞巨盤放大；draw() 翻盤後才呼叫（行為 6、改壞驗證 4） */
  "test-oss-scan.js",   /* 11/13 原始碼公開前的機密與個資掃描 tools/oss-scan.js（行為 7） */
  "test-p0-aab-bound-1122.js",   /* 11/22 W69 流程盤點第 3 項：P0 證據綁住送審 AAB（p0-gate 三份報告同一個 AAB 雜湊、P0-IMG 要 --cdn 且 0、P0-UPD 不准 --no-old-worker）、包裡素材跟 CDN 現行版交叉核對、建包只換清單內舊副本、簽章密碼不上命令列、建包腳本 --home-art 必填；PR #42 審查：版號要等於送審版號、P0-3D Android 12／16 各一份且完整跑、已知問題清單用倉庫那份（行為 7、原始碼 1） */
  "test-p0-canary-1123.js",   /* 11/23 AGENTS.md「P0 出口驗證要難作假」：P0 工具鎖定 tool-pin.js（報告記工具雜湊、閘門比 origin/main）、三項金絲雀（破圖拿掉首頁素材／改雜湊／CDN 404、更新檢查假視窗、3D 自我反測遮罩）、閘門收 Android 12／16 金絲雀；行為 36、混合 2、原始碼 6 */
  "test-p0-regress.js",   /* 11/13 三個 P0 發布版完整流程回歸 tools/qa/p0-regress.js 的純函式（行為 12、原始碼 1） */
  "test-p0-waiver-cap-1203.js",   /* 12/3 W289 P0 豁免到期日最晚決定日＋14 天、決定日不能在未來；寫 full 的 3D 報告每一輪要九個情境 */
  "test-p0-waiver-expires-1201.js",   /* 12/1 W269 P0 豁免的 expires 有程式效力：沒填、不是日期、過期都不算數 */
  "test-p0-waiver-scope-1202.js",   /* 12/2 W235 P0 豁免的範圍：P0-3D 要寫 android 且跟報告相同、partial 要寫 scenarios 且跟實際跑的剛好一樣、code 不同不放行、今天的日期不吃環境變數 */
  "test-p3-en-layout-1208.js",   /* 12/08 P3 英文版面小修（m/00-util.js TAP44_CSS，只掛 html[lang^=en]）：開頭畫面引文縮字限行、頂欄船程可換兩行不截、千秋石盤朝代石縮字置中；含改壞驗證（原始碼 2） */
  "test-p3-judge-1211.js",   /* 12/11 判對錯盤查 P3 七項：築堤擺陣形提示照當下盤面、雙馬守中宮走滿也給寬限、挑錯著用詞、算盤子力算法、術語例局題意、猜著法比最佳著法、舊塔防兩招擋下（行為 6、混合 1、原始碼 3）；含改壞驗證；12/11 #685 審查 P3 加術語例局英文題意不夾中文（行為 1）*/
  "test-cr-pick-title-1211.js",   /* 12/11 練功房選難度分組標題「宗師之境」被說明擠成兩行：標題不折行、說明換行平均分（原始碼 4，版面另用無頭 Chrome 量） */
  "test-cr-pick-confirm-1212.js",   /* 12/12 開發者截圖：練功房選難度點了級數先選起來、按確定才存才收起；分組不再淡掉（行為 1、改壞 1） */
  "test-flex-title-1211.js",   /* 12/11 版面盤查 9 處標題列（背景下載、讀懂地圖、每月變化、對陣表、擂主碑、正在對戰、大百科、一盞茶前幾天、星淵星塵）：標題不折行、旁段換行平均分、英文標題可換行（原始碼 5，版面另用無頭 Chrome 量）；含改壞驗證 */
  "test-p3-misc-1211.js",   /* 12/11 PR #685 審查發現的 P3：雙馬守中宮過關吐司照實際步數、拿掉跑不到的判輸；築堤提示路擋死時指出擋路的子；舊塔防兩招不帶上場（行為 7）；含改壞驗證 */
  "test-p3-zh-narrow-1210.js",   /* 12/10 P3 中文窄螢幕：頂欄船程小字可換兩行不截（07w8-shichen.js，「第 N 天」不斷行空白）、驛路文牒標題列 ≤480 兩顆按鈕不換行（00-util.js TAP44_CSS）；含改壞驗證（原始碼 3） */
  "test-pad-pointerup-1128.js",   /* 11/28 W219 黑洞背面十字鍵在 Android 12 慢機 pointerup 晚到、沒有 click：park3d.js p3TapBtn 改成 pointerup 就動作、略過之後的合成 click，鍵盤照舊；vm 跑真函式九種事件順序＋改壞驗證 */
  "test-park-firstflat.js",
  "test-park-garden-1115.js",   /* 11/15 開發者園子三個回報（park3d.js）：俯視時遮篷屋脊墨線收掉、香爐挪到棋盤木框外、幻影棋客半透明（行為 1、混合 1、原始碼 2） */
  "test-park-weather.js",   /* 意見回饋 878 雲跑到地面、雨範圍太小 */
  "test-park3d-bench.js",   /* 11/12 晚上逐項分類（第 8 輪證據頁） */
  "test-park3d-cbfx.js",   /* 11/13 第 13 輪 F3 線上預走＋F4 3D 預走與快棋 3D 動畫（行為 12、原始碼 3）、X6 3D 色弱特效補完（行為 7、原始碼 1） */
  "test-park3d-colorblind.js",   /* 11/13 第 12 輪 X1／X6 色弱模式套到 3D 園子（park3d.js PKCB；行為 11、原始碼 2） */
  "test-park3d-power.js",
  "test-park3d-river-1116.js",   /* 11/16 黑洞大棋盤全局俯視：放手一律回正面、鏡像河界層照仰角淡出（正面楚河漢界不重影） */
  "test-park3d-stack-1122.js",   /* 11/22 W68 黑洞背面視角前排擋住後排（開發者選「點重疊處跳選單」）：背面從被點的子往後找正後方的疊子、正面不找、疊住跳只有自己子的按鈕且按了＝點那一顆、沒疊／正面／已選子照舊；PR #38 審查：自己的子只有一顆就直接選、點空白處收選單（行為 5、原始碼 2） */
  "test-park3d-tap.js",
  "test-party-battle.js",   /* 11/15 七星各自等級的黑洞戰鬥規則（07bhg GSV、07bht BHTD 的 squad：擒子看吃子那顆、被擒看被吃那顆、元氣七種平均、成長放大；07pty squadOf）；本機未發布，test-party- 前綴排除（行為 6、原始碼 1） */
  "test-party-core.js",   /* 11/15 七星陸續加入與各自等級（m/07pty-party.js 的 PTY 純規則、存檔層、接線原始碼；本機未發布，公開證據用 test-party- 前綴排除）（行為 15、原始碼 2） */
  "test-party-hero.js",   /* 11/15 齊轍換新造型（3D 調色版、立繪、預覽圖、對話立繪、DISK、tasks.json、大棋盤背牌、點物件）；本機未發布 */
  "test-party-novel.js",   /* 11/15 聽書正文前九章換成「六顆星散落」改寫定稿（yunhe-novel.json、重點句 yunhe-keylines.json、匯出工具）；本機未發布 */
  "test-party-prologue.js",   /* 11/15 星槎序章 9 關（m/07bhg-gatesiege.js 31～39：擺法、引擎驗過的殘局、吃光卒／援軍擋完過關、解鎖看加入、第 1 關要破 C1、隊長換人）；本機未發布 */
  "test-party-wood.js",   /* 11/15 木棋靈（還沒加入的紅子在黑洞巨盤用的木雕棋子人）：x_wood.glb 骨架與五動作、park3d gntWood 切換、DISK；本機未發布 */
  "test-perfhud.js",   /* 11/12 第 10 輪 F2、效能浮標 */
  "test-pgn-variations.js",   /* 11/12 第 11 輪 X2 觸覺回饋（行為 11、混合 1、原始碼 1）、X1 棋譜變著（行為 8、原始碼 1） */
  "test-preload-bg.js",   /* 11/14 評比第 17、18 輪第 5 項背景暫停與按需預載：00-util bgpEvery／bgpOn、09b 預載前景／背景／恢復三段、分區 z:<分區>、別朝代先不下載、閒置才補選讀、省流量、preload-list --retier（行為 12、混合 1、原始碼 1） */
  "test-premove-online3d.js",   /* 11/13 第 13 輪 F3 線上預走＋F4 3D 預走與快棋 3D 動畫（行為 12、原始碼 3）、X6 3D 色弱特效補完（行為 7、原始碼 1） */
  "test-preview-build-1121.js",   /* 11/21 W43 Cloudflare PR 預覽建置 source/preview-build.js（版號跟 sw.js 一致、刪超過 25 MB 的檔、寫 404.html；行為 5） */
  "test-preview-sync-1129.js",   /* 11/29 W238 PR 預覽建置第 0 步 syncSrc：src 跟根目錄同名不同內容的檔複製到根目錄（sw.js 不碰、根目錄沒有的不放）；暫存假倉庫跑真函式＋改壞驗證；行為 4、原始碼 1 */
  "test-provenance.js",
  "test-pty-capsay-1116.js",   /* 11/16 開發者「角色等級不能超過修為，這句話玩家看不懂」：雲河七星隊伍頁同一條規則的三處文字改成講結果（m/07pty-party.js ptyCapSay、練滿的註記與提示）（行為 1、原始碼 2） */
  "test-pty-statbar-1116.js",   /* 11/16 開發者「找rpg參考煙雨江湖的排版然後優化」「靈力隨著等級上升，顯示當前等級的靈力」，選單「資源條＋攻防一行」：卡冊數值區改成體力條、靈力條＋攻防一行 */   /* 11/16 開發者（雲河七星卡冊截圖）「讓這頁也能看到角色的體力/靈力/攻擊力/防禦力/天賦/招式」：每張卡多一排四格（每位自己的黑洞數值）與可以點的招式列，卡冊最上面一列全隊共用的天賦；天賦樹的返回鈕照從哪裡進來的寫（m/07pty-party.js ptyStatHTML、ptySkills、ptyTalHTML；07bht-td.js bhtdTal；07dgl-stamina.js）（行為 5、原始碼 1） */
  "test-pty-stats-1116.js",
  "test-pv-stepper.js",
  "test-qixing.js",
  "test-quiz-check-exit.js",
  "test-quiz-dedup-1128.js",   /* 11/28 W207 棋力測驗：題庫重複題載入時去掉（實際 quiz.json 去 4 題，q60／q80 只留一題）；首頁入口說明改成「約 8～20 題」，跟自適應的結束條件一致 */
  "test-raid-label-1116.js",   /* 11/16 黑洞選關的星淵急襲卡：戰績寫「贏 N 次／還沒打過」，不再只放閃電加數字 */
  "test-redblue-public.js",   /* 11/13 第 17 輪 F3 公開紅藍隊攻擊重現：tools/redblue-cases.js 逐案攻擊＋正常對照；還沒修的用 todo 保持失敗；11/15 第 19 輪第 3 項 R05-bypass、R05-wire 修好改一般測試，另補名字送出端、正常名字、舊版相容（行為 33、原始碼 1；公開副本沒有舊版 net.js 複本，少 4 項） */
  "test-redblue.js",   /* 11/13 紅藍隊 R02 晚到推翻不給好處＋影子鐘（T11）、R01 千秋盃玩家動作簽名（T9）（行為 8、原始碼 1） */
  "test-release-sync.js",   /* 11/13 第 17 輪 F1 同版閘門 tools/release-sync-check.js：版本不一致、刻意不發布的行、不該公開的檔都要擋 */
  "test-reload-guard.js",   /* 11/13 開發者 P1 iPhone 3D 絕殺後頁面重載又直接開第二盤：更新延後、對局頁網址改寫、重載後不開新局、勝負先寫入、賽後分析等特效、異常重載紀錄（m/02r-reloadguard.js；行為 8、混合 2、原始碼 2） */
  "test-reply-risk.js",
  "test-report-id.js",
  "test-repwarn.js",
  "test-resume-state.js",
  "test-retention.js",
  "test-review-kidmode-1209.js",   /* 12/09 ASO 查證：兒童模式不叫 App 內評分視窗（07rv-review.js rvKid；vm 實跑，行為 2：檢查＋改壞驗證） */
  "test-rule-handshake.js",
  "test-ruleset-cases.js",
  "test-ruleset.js",
  "test-save-file.js",   /* 11/12 晚上逐項分類（第 8 輪證據頁） */
  "test-scene-poems.js",
  "test-scene-wide-camp.js",   /* 11/25 W107-L 第 1 批：新手訓練營沙盤（07y2）iPad 橫向橫式圖——兩個條目共用座標、13 面旗與 31 個路線點落點、旗腳偏移 ×2560/768 找最近路線點、這一課起點照原本規則、出口記憶名 campL（左下營寨）、原圖照舊（行為 4、〔混合〕1） */
  "test-scene-wide-gm.js",   /* 11/25 W107-L 第 2 批：特級大師畫像長廊（07y6）iPad 橫向橫式圖——經典／原圖／漢／魏晉四個條目、畫心 7／7／6 幅照量好的四角（凸、越深越小）、gm2G 原圖照 GM2_Q、入口在第三幅前、漢版走路另一套、魏晉共用（行為 3、〔混合〕2） */
  "test-scene-wide-l1610.js",   /* 11/25 W107-L 場景頁 iPad 橫向專用橫式圖（07sw，第一頁錯棋重練經典白天）：選圖門檻、鍵與條目、座標範圍、天氣範圍、原地換圖與退回（含開頁就是橫式圖、00-util CDN 補抓）、手機不動標籤、走路設定；〔混合〕原始碼接線 */
  "test-scene-wide-open.js",   /* 11/25 W107-L 第 1 批：我的開局（07z3）iPad 橫向橫式圖——兩個條目共用座標、入口／棋枰紙籤四角／兩冊手卷落點、走路節點與動作照原本、原圖照 KJ2_*（朱印、待補籤位置不變）、橫式圖偏移 ×(2560/768)（行為 4、〔混合〕1） */
  "test-scene-wide-stat.js",   /* 11/25 W107-L 第 1 批：我的戰績（07z2）iPad 橫向橫式圖——兩個條目共用座標、榜面比例／棋桌四角／熱區／紗燈落點、走路節點與動作照原本、原圖照 JZ2_*（榜面、棋桌熱區位置不變）（行為 4、〔混合〕1） */
  "test-scene-wide-study.js",   /* 11/25 W107-L 第 1 批：我的角色書齋牆（07z4）iPad 橫向橫式圖——經典版、原圖版共用座標的兩個條目、14 入口／亮格／消寒圖／輿圖／爐煙／朱點落點、原圖消寒圖與輿圖畫法不變、選圖照整個畫面量（直向不誤換）、07fl 問 scwSync 時滿寬不 cover、載不到退回（行為 6、〔混合〕1） */
  "test-scene-wide-xsm.js",   /* 11/25 W107-L 第 4 批：西市（07xsm）iPad 橫向橫式圖——外景、冬景、茶坊、茶坊冬景四個條目、座標整組照量好的值、藏點與茶坊禁區照當下的圖、日夜換季換圖照 07sw 的鍵重選、開頁就是橫式圖與換圖失敗實跑真的 07sw、開頁 xsmPre／xsmPageScw 實跑、00-util 補抓 CDN 後每分鐘換圖（行為 8、〔混合〕1、〔原始碼〕1） */
  "test-scene-wide-yz.js",   /* 11/25 W107-L 第 3 批：驛站（07m）iPad 橫向橫式圖——13 朝條目、入口（經典點將台／其他景點）與量好的點、走路節點與動作、07m 最上層不碰 SHW_YZ（暫時死區）、記憶名 yzL、07p 橫式圖不播水墨、13 朝座標整組寫死、開頁 yzScwTag 實跑、yzScwO 的 key／src0 與載不到退回原圖（行為 8、〔混合〕1、〔原始碼〕1） */
  "test-secret-friends-1124.js",   /* 11/24 W96 秘境棋友吸引力第一組：vm 跑 07-legend.js 的尋訪錄集滿保底、散佚手稿撿拾與換線索；畫面接線用原始碼比對（標〔原始碼〕） */
  "test-secret-friends2-1128.js",   /* 11/28 W96 秘境棋友第二、三組（m/07sfz-secret2.js）：vm 跑常遇春破陣先鋒（每天換一派、古譜二～三步殺用真題庫＋core.js 驗、一天一陣、修為去重）、張三丰太極借力（包 07f undoFreeLeft 真函式）、沈萬三聚寶匯率（每次進驛站一次）、英文、存檔鍵；接線用原始碼比對（標〔原始碼〕）；改壞驗證 5 種 */
  "test-sg2-talsheet-1116.js",   /* 11/16 開發者「這一頁的排版你重新設計」「點某個角色的天賦 只會出現那個角色的天賦描述」：天賦頁改底部面板、只看一位 */
  "test-ship-map-l1610-1128.js",   /* 11/28 #255 第 2 項 星槎主畫面 iPad 橫向橫式圖 ship_map_l1610（07f SHPM_L1610、shpLKind、shpLMount；07w shipWalk 照 shpWalkCfg）：條目 ready:false、量好的點寫死、13／11 吋不被裁、路網連通、真的 07sw scwKind 判斷、載不到等 CDN 再退回、晚掛標籤換位置、改壞驗證（行為 7、原始碼 1、混合 1） */
  "test-ship-tasklist-1116.js",   /* hspx 11/16 開發者（手機截圖「還不能起航」）「修正，然後剛剛我完成兩題千秋殘局 在啟航清單上卻沒有更新 還是顯示0/2」：清單一列兩行、「去」不再佔滿整列；那兩題是在船艙站解的，清單標題和解局那一項寫出站名；看答案走完的題不算，清單會講有幾題（m/07f-ship.js shipTaskList、shipTasks、shipGateSay）（行為 4、混合 1、原始碼 1） */
  "test-ship-tilt.js",   /* 11/13 第 14 輪 X2 星槎傾斜權限不自動問（行為 6、原始碼 1）、首頁焦點順序（行為 5、原始碼 1） */
  "test-siege-wheel-bench.js",   /* 11/15 第 19 輪評審第 8 項：星門圍城＋車輪戰真引擎基準工具 tools/siege-wheel-bench.js（載 App 原檔、同種子兩次相同、每局欄位齊全、覆寫只改記憶體、摘要與倒掛算法、合併報表；真引擎那幾項在 Node 裡跑 App 的 Pikafish，載不了就略過；行為 9、原始碼 1） */
  "test-simul3d.js",
  "test-sound-mix.js",
  "test-spotfit.js",   /* 11/13 hspx 1098 場景標籤英文疊在一起、聲音提示蓋頂欄 */
  "test-starter.js",   /* 11/15 新手練習「先走再學」（m/07stq-starter.js）：六任務題目合法、第 4、5 題一步殺照規則判斷、跳過補齊不重複、老玩家判定、存檔版本、電腦退路、05b／07mnq／m.html 接點（行為 5、混合 3、原始碼 4） */
  "test-stat-policy.js",
  "test-stats-kill.js",
  "test-still-here-1125.js",   /* 11/25 W120 延遲執行稽核中、低約 40 處：m/00-util.js 共用 stillHere(ms,fn,ok)（到時還在原頁、ok 成立才做），各處接上；七星加入過場換頁時記下來到安全頁補播。5 項行為（vm 跑 stillHere）、1 項〔原始碼〕 */
  "test-stk-emu-web-1203.js",   /* 12/03 W336：Android 模擬器的 Chrome 開正式站不送卡住紀錄（網頁版問 userAgentData 機型），真機與沒有 userAgentData 的瀏覽器照舊 */
  "test-stk-testenv-1124.js",   /* 11/24 開發者「開工單從程式上擋」：測試流量（本機、區網、預覽站、測試房、iOS／Android 模擬器）不送卡住紀錄，正式站與真機照舊（m/05b-save.js stkTestEnv、XQBridgeViewController XQSim/1；行為 2、原始碼 1） */
  "test-story0.js",   /* 11/12 晚上逐項分類（第 8 輪證據頁） */
  "test-stq-stalemate-1211.js",   /* 12/11 P3 點對卻被判錯：新手練習任務 4、5 困斃也算答對（07stq stqJudge 全部著法實跑、提示仍給將死；行為 2、混合 1） */
  "test-style-loop.js",
  "test-sw-offline.js",   /* 11/15 hspx 離線 3D 角色變小帥：sw.js 安裝時先存 3D 模型載入器（GLTFLoader.mjs 和它 import 的 .mjs），一般檔案也存 .mjs */
  "test-w521-sw-cdndown-1223.js",   /* 12/23 W521 一個檔 CDN 失敗不再讓全部檔 2 分鐘不問 CDN：vm 實跑 src/sw.js（503、斷線、逾時、傳一半斷、404、CDN 全掛、恢復、離線、預先下載、切塊、取消、安裝、小檔通但其他檔全卡住、探測空窗），虛擬時鐘；行為 19＋改壞 14 處 */
  "test-td-orbit.js",   /* 11/15 開發者：黑洞塔防一指拖曳改成跟開場黑洞對戰一樣繞整球（gntUp、上下不設限），放手回近的正面或盤底 */
  "test-telemetry.js",   /* 11/12 第 11 輪 F2 漏斗報告（行為 11、原始碼 1）、X7 開源授權檢查（行為 7、原始碼 1）、X3 匿名健康摘要（行為 12、原始碼 2） */
  "test-terms-en-1211.js",   /* 12/11 英文術語卡（03-home-quiz 術語分頁）：59 個術語英文名與說明不含中文、例局英文名跟卡片標題一致、長名縮字不截（行為 4、原始碼 1；含改壞驗證） */
  "test-resign-word-1211.js",   /* 12/11 線上對戰認輸、超時、離線的結束動畫大字不再寫「絕殺」，改「獲勝」「落敗」，將死照舊（行為 3；含改壞驗證） */
  "test-terms-demo-en-1212.js",   /* 12/12 W346 術語示範英文（03-home-quiz 術語分頁）：31 個示範英文說明不夾中文、沒對照的退回通用句、示範與開局著法轉英文記譜、中文介面去掉重複著法前綴（行為 3、原始碼 1；含改壞驗證） */
  "test-prelude-off-ship-1212.js",   /* 12/12 #732 審查 P3①：楔子拿掉後主線做完不帶去開往第一章；開關打開照舊（行為 2；含改壞驗證） */
  "test-theme-note-1124.js",   /* 11/24 開發者截圖：主題訓練等對局頁的說明框不再跟空白 div 平分高度、不用捲（m/07-legend.js；原始碼 1，版面在瀏覽器量過） */
  "test-threat-weaknet.js",   /* 11/13 第 15 輪 X4 威脅模型＋弱網長測（行為 11、原始碼 3）、X5 每日同題公開名冊對照工具（行為 9、原始碼 1） */
  "test-tk-pool-1128.js",   /* 11/28 W189 第二步① 同時跑測試檔的工作池 tk-pool.js（runPool、testJobs；testkinds.js 下一支才接上）：完成順序打亂照清單排回、計數跟 tally 規則一樣、同時數量上限、每支檔各自的千秋盃金鑰暫存資料夾、XQ_TEST_JOBS 只收正整數、參數不齊報錯、tapParse 規則、跟 testkinds.js runFile 跑同一支真測試檔對答案；改壞驗證 6 種（行為 8） */
  "test-touch-fixes.js",   /* 11/12 第 11 輪 F1 小螢幕觸控修正（行為 5、混合 2、原始碼 4） */
  "test-ui-1113.js",   /* 11/13 hspx：看我的棋力沒反應（P0）、toast 換行規矩、幻影台詞、漂浮畫卷 */
  "test-ui-chatgpt.js",
  "test-ui-redundancy.js",
  "test-varengine.js",   /* 11/13 黑洞超展開新引擎 src/varengine.js＋worker：走法、擺棋規則、非標準陣容、將死困斃、今日異象、level／weaken；11/13 定案點數＋堆疊加價＋沈方庭九宮優惠（行為 20） */
  "test-verify-daily.js",   /* 11/13 第 15 輪 X4 威脅模型＋弱網長測（行為 11、原始碼 3）、X5 每日同題公開名冊對照工具（行為 9、原始碼 1） */
  "test-w101-first-move-1124.js",   /* 11/24 W101 開發者截圖「還沒切到棋盤，掌門就先落子了」：電腦先手的第一步等棋盤真的看得到（3D 建好、開場封面 pk-veil 收掉）再走（src/local.js）〔混合：等待時間 vm 行為 2（含慢機器封面 23 秒）、接線與就緒判斷、park3d 訊號原始碼 2〕 */
  "test-w102-master-gate-1124.js",   /* 11/24 W102 開發者選「改成中炮門的場景」＋ChatGPT 場景盤點 A、B、L：掌門局封面改門派場景（m/07z9-school.js zmGate／zmPlace），驛站旅人、秘境棋友、門下棋友改園子封面與英文（08b-cpugame.js cgGardenGate）〔混合：vm 行為 6、接線原始碼 1〕 */
  "test-w104-jhgate-1124.js",   /* 11/24 W104 開發者選 ChatGPT 場景盤點 K：十州棋館晚明轉場（m/07z9n-jhgate.js）；在明朝只用簡單淡入〔混合：播不播、文字、星線棋盤格數 vm 行為 3、包裝與載入順序原始碼 1〕 */
  "test-jhgate-noreplay-1212.js",   /* 12/12 開發者回報十州棋館進出門派偶爾重播過場：門派、懸賞、殘局對局下完回十州棋館不播，從首頁、星槎進來照播，重新整理在對局頁不播（行為 3、原始碼 1；含改壞驗證） */
  "test-w106-maze-tex-cdn-1124.js",   /* 11/24 W106 迷宮像素材質同源載不到時改向 CDN 要一次（m/07z9m-maze.js jhMzTexLoad；iMac Claude 2 預驗 #139 發現）〔行為：vm 配假的 TextureLoader 4 項〕 */
  "test-w107-cupmap-l1610.js",   /* 11/25 W107-L 第 2 批：千秋盃頁（07y7）iPad 橫向橫式圖：5 張條目、屏風掛板英雄帖燈綵球座標、燈掛在掛環下、量好的點寫死、cp2Geo、走路（行為 5、混合 1、原始碼 1） */
  "test-w107-feedback-l1610.js",   /* 11/25 W107-L 第 1 批：意見回饋頁（07s3）iPad 橫向橫式圖：條目、銅匭順序、疊圖座標、走路、橫式不飛鴿、座標組 GEO、出口 fbpL（行為 6、混合 1、原始碼 1） */
  "test-w107-hall-l1610.js",   /* 11/25 W107-L 第 5 批：江湖會館十派門內頁（07z9b／07z9l／07z9c／07z9m）iPad 橫向橫式圖：十派條目與量好的點、jhHallUse 整套換與還原、迷宮入口位置（行為 3、原始碼 1） */
  "test-w107-libmap-l1610.js",   /* 11/25 W107-L 第 3 批：棋譜庫（10b）iPad 橫向橫式圖：書閣＋11 朝、石窟兩套條目、量好的點寫死、石窟 10 片玉冊分法、走路、出口 libL／libCL、lbGeo（行為 6、原始碼 1） */
  "test-w107-night-l1610.js",   /* 11/25 W107-L 夜景、四季 218 張 iPad 橫式圖（07sw scwVarList／scwVarInit）：清單逐類寫死、日間晚登記接得上、各類對應、夏季夏夜、scwPre／scwSw7、不蓋掉已有條目（行為 4、混合 1） */
  "test-w107-port-l1610.js",   /* 11/25 W107-L 第 3 批：渡口（07f）iPad 橫向橫式圖：13 朝條目、門景點碼頭格式（多朝寫死）、路網與小動作、明朝繞開內湖、出口上橫式的船、上色過場不換回直圖、各模組接法（行為 6、原始碼 1） */
  "test-w107-setmap-l1610.js",   /* 11/25 W107-L 第 1 批：設定頁（07s2）iPad 橫向橫式圖：條目、入口與走路、疊圖座標、smScene 橫式不換日夜圖且疊圖照條目（行為 7、原始碼 1） */
  "test-w107-shippages-l1610.js",   /* 11/25 W107-L 第 4 批：星槎船上各頁（07f 起航、書架、棋話、行囊、幻影指導局）iPad 橫向橫式圖：5 頁條目、量好的點寫死、shpScw 用真的 07sw（開頁、轉向、載不到退回）、大字木牌、石桌棋盤頁換圖、CDN 補抓（00-util 真監聽）、resize 不累積、橫式字級（行為 1、混合 6、原始碼 1） */
  "test-w107-tablet-board-1125.js",   /* 11/25 W107 開發者「為大螢幕好好設計」第一步：對局頁 iPad 直向放大、橫向兩欄；手機與分割畫面不受影響（m.css；行為 3、原始碼 1） */
  "test-w107-termsmap-l1610.js",   /* 11/25 W107-L 第 1 批：名詞頁（07y4）iPad 橫向橫式圖：條目、三通碑格式與順序、標題牌與小動作從 stele 算、tbGeo（行為 4、原始碼 1） */
  "test-w107-thememap-l1610.js",   /* 11/25 W107-L 第 1 批：主題訓練頁（07y3）iPad 橫向橫式圖：條目、8 塊牌順序、小牌與小動作從 tmq 算、走路、天氣範圍（行為 4、原始碼 1） */
  "test-w107b-battle-portrait-1203.js",   /* 12/3 W107-B 古戰場 iPad 直放改成上下排：07g btWide 只看方向、m.css 寬 ≥820 直式排回下方抽屜、直式戰役圖 36vh；假 matchMedia 跑真 btWide＋照來源順序疊 CSS 算各尺寸，改壞驗證 */
  "test-w108-sel-glow-1125.js",   /* 11/25 W108 玩家回饋：選中的棋子底下加柔和光暈（主題強調色、不擋點擊、不動畫；01-board.js；原始碼 3） */
  "test-w109-home-cdn.js",   /* 11/25 W109 首頁寬版圖同源 404 時先等 00-util 的 CDN 補抓、CDN 也失敗才退回原圖（07z hmwFail；載入 07z 和 00-util 真正的監聽，行為 3、〔混合〕2） */
  "test-w121-pk2d-tip-1202.js",   /* 12/2 W121-④ 3D 點偏提示（.pk2d-tip）不壓右下 ＋／－ 和「▦ 平面棋盤」、橫向放按鈕下面、選到棋子就收：解析 m.css 實算位置、vm 跑真 pkSwUi／pkSwTap、改壞驗證 */
  "test-w121-toast-place-1130.js",   /* 11/30 W121-8 真人視角第二輪：有確認框或場景頁有出口時，提示改到上方，不蓋框裡主按鈕和左下出口（m.css）；只比對 CSS，畫面證據在 PR 描述 */
  "test-w122-grade-tap-1202.js",   /* 12/2 W122 評等教學在手機直向不出現：第一次點評等字出完整說明一次（tmxTap），之後照舊；vm 跑真的 tmxBub、tmxFirst、點擊監聽，三種直向版面算位置、改壞驗證 */
  "test-w115-ld-landscape-1202.js",   /* 12/2 W115 載入畫面滿版：iPad 橫向載入卡改用 data/loading/<名>_l1610.webp、載不到先等 CDN 再退回直式圖；vm 跑真 ldShow＋00-util CDN 補抓、改壞驗證 */
  "test-w126-ipcompat.js",   /* 11/26 W126 iPhone 版在 iPadOS 26 相容視窗裡頂欄讓出視窗鈕（00-util xqIpCompatOf、m.css #topbar 左內距）〔行為 2：vm 跑判斷與 resize 重算；原始碼 1：CSS 規則〕 */
  "test-w127-hguard-no-1202.js",   /* 12/2 W127 仕角炮、過宮炮第 4 課「跳馬護中兵」走了別的棋：七路的馬腿被自己六路的炮塞住時，回饋改說只有三路的馬護得到、哪顆子塞住（m/07z9-school.js oscHgNo；vm 跑真函式＋真 core.js＋真課程資料，行為 5、原始碼 1；改壞驗證 5 項都紅） */
  "test-w131b-hub-fill.js",   /* 11/26 W131b iPad 直向：對戰、學習大廳的朝代殘影（.cy）算可以裁，大廳照樣填滿寬度、不留模糊底 */
  "test-w134-maze-joy.js",   /* 11/26 W134 開發者「重新設計地底迷宮的方向鍵」選虛擬搖桿：推的方向對到格子方向（平面上下左右、斜俯視四個斜角）、死區、換方向黏性、橫畫面放右下；迷宮頁掛上搖桿、方向鈕與鍵盤照舊 */
  "test-w135-hold-fell-1130.js",   /* 11/30 W135 ① 古戰場守城局結算照史實：襄陽、虎牢、壽州、揚州城最後沒守住不說「城守住了」（07g-battle battleFell／battleHoldOutro，真 battles2.json）〔混合〕2 項、〔原始碼〕1 項 */
  "test-w136-odds-boards-1130.js",   /* 11/30 W136／W159 讓子對弈起始盤：24 場都有指定、每檔 4～6 種、全部合法、換難度照同一套規則、等級不動；用真的 battles2.json 跑 07g-battle.js 的 battleOddsCfg〔混合〕4 項 */
  "test-w140-relic-text-1129.js",   /* 11/29 W140 珍品與地名說明史實修正：隋五銖 581 即位就鑄、富春山居圖火殉在清順治七年 1650、趙州橋兩肩各兩個小拱；讀真 JSON */
  "test-w149-siege-refit-1130.js",   /* 11/30 W149（P0）星門圍城俯視選子後下方資訊多一行、3D 框變矮，park3d 最慢約 2 秒才重算，期間落點錯一格：框的父層一變就讓下一格跑版面檢查並喚醒繪製 */
  "test-w151-ph06b-unskip-1203.js",   /* 12/03 W151 後續：反宮馬 06 例 b 資料隨 20261203-1526 換成新走序，07z9g JH_FG_SKIP 清空；新走序進課程主線、舊漏中卒走序不在，改壞驗證放回略過清單新走序就消失（行為 3） */
  "test-w158a-report-1128.js",   /* 11/28 W158① App Store 1.2、5.1.1：檢舉、刪除請求在線但傳輸全部失敗不說已送出（postForm 帶 rid 兩條路都失敗就丟錯），待送佇列不讓檢舉、刪除請求被擠掉、真的擠掉照實標沒送出；vm 跑真程式＋改壞驗證 */
  "test-w158b-xfer-1128.js",   /* 11/28 W158② 換機兩端一致（按取消不用掉碼、寫完才寫回條）、產碼 5-5＝書箱認得出、兒童模式產碼要家長確認、開機 9 秒不替沒確認的那筆連線；vm 跑真模組＋改壞驗證 */
  "test-w158c-kidtext-1128.js",   /* 11/28 W158③ 兒童模式說明文字跟實際行為一致（不連線上大廳、不送使用資料；換手機要家長驗證、公開檔案照常下載），中英文都在內建字典 */
  "test-w158d-kid-xfer-1202.js",   /* 12/2 W158②＋W242 兒童模式家長確認後的換手機上傳：net.js xfOpen 窄連線只碰自己的 x/<id>，許可有時限、用完就收、別的功能借不到，收完或過期會清；vm 跑真 net.js＋轉移碼程式、改壞驗證 */
  "test-home-rec-sway-1203.js",   /* 12/3 W327 首頁今日推薦 iPhone 左右晃：07t3 ttSpotIn 碰到 data-hmc（首頁）的 .shp-spot 還原原位不推、交給 07z hmClamp；版面模型跑真的 ttSpotIn＋hmClamp 輪流，改壞驗證 */
  "test-w159-battle-fixed-1203.js",   /* 12/3 W159 古戰場殘局仗換難度不換題：07g battlePicks 一律照入局（BTL_PK_DN）挑，五檔同一題＝修前入局的題；07o-shipmore 照固定鍵避題；vm 跑真函式、合成題庫，改壞驗證 */
  "test-w169-night-1203.js",   /* 12/3 W169 古戰場夜戰版：07gnt-night 4 場可開關、電腦降 2 級（最低 1）、Board 包一層暗處敵子畫黑影（只改畫面）、讓子 bhtlFlat 鎖平面、夜戰標記；真 XQCore，改壞驗證 */
  "test-w160-number-copy-1130.js",   /* 11/30 W160 數字文案：一盞茶 621＝古譜 511＋大師實戰 110、讀懂地圖題數從索引數不寫死、親手讀懂只數題庫內（不會 622／621）、困斃題不統稱將死（英文跟著）、README 18 級、測驗約 8～20 題、大師抽樣 409 盤沒關鍵手照實寫；改壞驗證 8 項都紅 */
  "test-w129-wenshi-1202.js",   /* 12/02 W129 文史：北周載入卡「帝制」照《周書》、唐代前院老樹補《太平廣記》「係」異文、魏晉那句《象經》跟今天象棋不同 */
  "test-w260-lib-filter-1202.js",   /* 12/02 W260 棋譜庫：年代晶片（年份取第一個四位數、取整到十位）、棋手面板最近選過的 5 位置頂 */
  "test-w300-relic-n-1203.js",   /* 12/3 W300 還沒收杜虎符時秦朝珍品開箱卡 n／N 的 N 少 1：07v relicSightDrop、07c cjRelic、07q bdGift 分母在第一個 await 後重讀完整清單；vm 跑真程式＋真 relics.json、改壞驗證 3 種 */
  "test-w310-bcst-fix-1203.js",   /* 12/3 W310＋W311 古戰場冠名名牌（m/07g2-bcst.js）：3D 入園封面還在就藏名牌（不只看 pk-veil）；名牌組合變動只增刪變動的、新建的第一幀不帶 transition（不從左上角飛入）；vm＋小假 DOM 跑真 bcstFrame＋改壞驗證 */
  "test-w313-passmap-narrow-1203.js",   /* 12/3 W313「驛路文牒・換手機」分割畫面 375 寬文牒左緣與新手機券右緣被裁：07s4 直式 k 再限制文牒到券整段放得下；手機直式、iPad 直向 k 不變、橫式分支不動；vm 跑真 hqBuild 的 _fit、改壞驗證 */
  "test-w314-db-load-race-1203.js",   /* 12/03 W314 棋譜庫快速切冊：晚到的那一冊（成功或失敗）不蓋掉目前這冊的資料與畫面；vm 跑 Library＋可控 api，含改壞驗證 */
  "test-w315-db-count-en-1203.js",   /* 12/03 W315 棋譜庫筆數那行英文：找到 N 局・共 M 局＋年代／執紅黑／勝負／冊子說明都翻得出、單複數；含改壞驗證 */
  "test-w161-yunhe-pics-1130.js",   /* 11/30 W161／W210 雲河七星：跟正文不符的 ch01_2、ch02_2、ch04_1、ch06_3 先從 YUNHE_PICS 拿掉，其餘 38 張照舊 */
  "test-w168-bcst-1202.js",   /* 12/2 W168 古戰場棋子冠人名＋吃子旁白（m/07g2-bcst.js，真的 core.js、battles2.json）：名牌放得上起始子、跟著走、吃子旁白、讓子重播冪等、守城接續讀存檔、過關結局；relay 掛點、m.html 順序 */
  "test-w170-teacard-1202.js",   /* 12/2 W170 第二支 借勢帖・開局前「這派的應法」小卡（m/07sfz-teacard.js）：vm 跑真的 OSC、jhIntelSch、JH_KICK、core.js、npc-book 與課本，跳不跳（那一派帖＋掌門盤或踢館、同一盤一次）、十派主修副修與十組踢館的開局名和兩步跟資料一致、不扣提示棋不改掌門、中英文與旁白（行為 5）；接線（原始碼 1）；改壞驗證 5 種 */
  "test-w170-teawind-1202.js",   /* 12/2 W170 茶館聽風・借勢帖（m/07sfz-teawind.js）：vm 跑今日聽風挑派（照 07z9b jhWind 真程式、同一天一樣、跨日會換）、一壺不看答案解開才發帖（一天一張）、24 小時邊界、包 hintInfo／useHint 只在那一派掌門盤或踢館免費一次（OSC、JH_KICK 真程式）、英文與旁白；接線用原始碼比對（標〔原始碼〕）；改壞驗證 6 種 */
  "test-w170-redraw-1203.js",   /* 12/3 W170 補：解完發帖後茶單頁還開著，900／2600 毫秒重畫借勢帖小卡（07sfz-teawind twAfterSolve→twDeco）；茶單頁不在不畫；改壞驗證 */
  "test-w170-finale-tags-1203.js",   /* 12/3 W170② 茶單一壺改從今日聽風那一派的殺法標籤挑：07c cjToday 一壺掛鉤 twPotPool、07sfz-teawind twTh（JH_CANAL 的 th，順炮列炮照中炮）；真的 cjToday＋canju-set，改壞驗證 */
  "test-w174-borrow-1203.js",   /* 12/3 W174 第二支 星門圍城強敵關借將（m/07sgbr-borrow.js）：vm 跑真的 07bhg／07sg2／07bhg-elite＋全部 07z9m-*.js＋07z9r-rank 總帳，只有強敵關、開局扣 3 點留紀錄、貢獻不夠不能借、每局 1 次、只那一局、弟子等級＝修為−2、英文；改壞驗證 9 種（行為 8、〔原始碼〕1） */
  "test-w171-lore-tell-1203.js",   /* 12/3 W171① 門派迷宮碑刻讀到時碑文後接說書人講解（JH_MZ_LORE_TELL，史學顧問複核後才填）：vm 跑真的 07z9m-lore.js，中英各接一段、跳脫 HTML、格式不對或別的 sid／鍵不算、沒 id 的件用 jhMzLoreKey 算出的鍵；改壞驗證 */
  "test-w174-siege-elite-1202.js",   /* 12/2 W174 星門圍城強敵關第一支（m/07bhg-elite.js）：vm 對照 main 的行為，第 5／10／15／20 關強將、伏兵、急援、鐵壁，伏兵盤面用 core.js 驗、開局吐司與英文、改壞驗證 5 種（行為 8、原始碼 1） */
  "test-w239-pk2d-lift-1202.js",   /* 12/2 W239：巨盤左下「平面棋盤」鈕往上讓開格點（park3d p3PkUp、--pk2d-up） */
  "test-w167-ghost-1202.js",   /* 12/2 W167 第一支古譜顯靈（m/07gp-ghost.js）：vm 用真的三本古譜跑索引（只收標準開局、局數獨立重算）、挑法（最長→書序→局號）、第 6～12 手才顯靈且一盤一次、不啟用的盤、沒輸才收 gpSeen、評註（comments）不准出現；接線用原始碼比對（標〔原始碼〕）；改壞驗證 6 種 */
  "test-w175-port-l1610-1128.js",   /* 11/28 #175 渡口 iPad 橫式圖後續：13 朝座標整組寫死、開頁換橫式圖、.ph4-pz；4:3 邊緣往內推（07f portEdge）；轉向重掛不累積監聽（07w、07w4）；旅伴「！」即時跟著新點擊區、計數歸零 */
  "test-w193-lore-key-1130.js",   /* 11/30 W193 碑刻讀過紀錄撞鍵（m/07z9m-lore.js jhMzLoreKey）：vm 照 m.html 載入十派三層、走到 34 塊碑前讀，鍵同派不重複、34 次首次發現、第二層讀過第三層照樣第一次、通用碑分層記、舊存檔 undefined／l1 舊鍵不壞；改壞驗證（行為 4） */
  "test-w197-study-wide-1129.js",   /* 11/29 W197 書齋 iPad 橫向：亮格 12 格中央都開器物（修為、秘境棋友熱區和標籤讓開格子中央，入口都還在）；讀螢幕清單和「還有幾件沒看」照橫式那份、轉向會重排、夜裡沒有油盞；vm 跑真 07z4／07w6＋改壞驗證 */
  "test-w199-ipcompat-safe-1202.js",   /* 12/2 W199 原生 iPad 窄視窗 375 寬頂欄切字：m.css xq-ipcompat 內距看安全區上緣；解析 clamp 實算 0～90px、改壞驗證 */
  "test-w301-duo-narrow-1203.js",   /* 12/3 W301／W303 iPhone Duo 內螢幕右欄窄：3D 同桌 6 顆動作鈕擠成直排 → 排兩列；3D 場景鈕壓到本局棋規膠囊 → 往下一行。m.css 具名容器查詢 xqacts（<346px）、xq3db（<400px）只在兩欄版面設；照尺寸實算 Duo 進、iPad 不進，改壞驗證 */
  "test-w302-xfer-after-splash-1203.js",   /* 12/3 W302 舊機冷開機讀到回條，「進度已經轉到新手機」等開頭畫面（xqt-on）、載入畫面（#preov）關掉才跳：05b-save xf2Moved；vm 跑真 xf2Watch、假計時器，改壞驗證 */
  "test-w304-preview-site-1202.js",   /* 12/2 W304＋W253 PR 預覽站：vm 實跑 src/sw.js（預覽網域先問自己、沒有才問 CDN、不讀快取；正式站拿掉 W304 段落跟修正前逐字相同）、preview-build syncSw、02-shell nwvKind（預覽站不跳 WebView 太舊）；改壞驗證 */
  "test-preview-test-room-1205.js",   /* 12/05 開發者 hard rule「測試不可以跑進真實大廳」：src/net.js PR 預覽站（*.pages.dev）沒設 xq_netRoot 一律進測試房；vm 跑真的 ROOT 那段，正式站、原生 App 對照，拿掉那一行要被抓到 */
  "test-km-style-1205.js",   /* 12/05 開發者選單：幻影棋客第 10～16 級六種棋風（STYLE2）：特徵、安全（被將軍／殺棋／殘局／門檻）、只在挑戰電腦校準過的格子生效、練功房帶 sty；三處改壞要被抓到 */
  "test-pty-stale-join-1205.js",   /* 12/05 開發者回報漢朝沒解 xs-han-0、青石園下完棋卻跳「駱躍梅加入了！」：07pty 補播加入卡前對隊伍、新旅程清佇列、ptyJoinPend 跟存檔格走；三處各自改壞要被抓到 */
  "test-w202-plan-edge-1201.js",   /* 12/1 W202 古戰場軍師三策第幾次選對的開局優勢（07g battleEdge／battleEdgeHold／battleEdgeOdds，真的 battles2.json；假畫面實跑 battleCouncil）、07c 送 1 次提示；守城 53、讓子 24 場五檔都不同 */
  "test-w288-battle-edge-v2-1202.js",   /* 12/2 W288① 古戰場軍師三策舊紀錄（W202 前 Math.min 壓成 0）不可信：07g battleEdge 只認 v:2，沒帶 v 的舊紀錄不加不減；真的 battles2.json、假畫面實跑 battleCouncil */
  "test-w334-widget-cold-1205.js",   /* 12/05 W334 驗收 P3：冷啟動點小工具，開頭畫面「繼續」「之後再選」不洗掉 #/canju（07gc gcnGoLink 記 GCN.link、gcnLinkTake 拿一次；05b tsmLink）；vm 跑真函式、2 分鐘與白名單、對照組、改壞驗證 1 */
  "test-w288-miss-lock-1205.js",   /* 12/05 W288①後續（#474 審查不擋第 3 點）07g battleEdge 的 typeof miss 關：帶 v:2 但 miss 不是數字（沒有、字串、null、陣列、布林）照原樣；vm 跑真 battleEdge＋battleKey；行為 2（含對照組）、改壞驗證 1（拿掉 typeof 那一關要抓到） */
  "test-w204-battle-src-1202.js",   /* 12/2 W204（外部審核第 18 項）古戰場 300 張戰役卡都有出處（flag.src 或 histSrc）、正史和《資治通鑑》要寫到篇名或卷次；W204 待查 3 張列白名單；正本放 xiangqi-db/art/canju/battles2.json，跟網站那份比只多出處；改壞驗證（原始碼 3） */
  "test-w203-map-same-1128.js",   /* 11/28 W203 古戰場地圖兩場座標完全一樣（邯鄲）時推不開：07g-battle.js btPushApart 重疊給固定方向；vm 跑真函式＋改壞驗證 */
  "test-w209-about-sizes-1130.js",   /* 11/30 W209「關於」預載容量跟實際不符：05-settings.js 的 XQ_SIZES 原始碼要是佔位、fill-sizes.js 用真的 preload.json 填 pre＝每筆加總、填過再填報錯〔原始碼〕1 項、〔混合〕1 項 */
  "test-w213-guiling-1203.js",   /* 12/3 W213 古戰場桂陵之戰特製局（07g btspOf／btspWrong＋07c 解題樹判定，vm 整檔載入、假畫面點棋盤；core.js 獨立重算盤面；改壞 7 種都抓得到；行為 5） */
  "test-w214-letter-1202.js",   /* 12/2 W214 驛站附殘局的信第一支、第二支（m/07yzl-letter.js）：vm 跑 5 封信資料（秦、漢、三國、唐、宋；src 三選一、根據、宋以前說明用真的 ERA_PRE_XQ）、附題用真的 canju-set／battles／tags＋core.js 驗、收信只在那一朝、看答案不算解開、舊存檔、朝代字型缺字、英文、接線；改壞驗證 9 種（混合 1、行為 9） */
  "test-w216-guopu-half-1203.js",   /* 12/3 W216 古譜補半頁：《適情雅趣》第 165 局〈遇水疊橋〉遮最後 4 步紅著（兵六進一→俥四平六→俥八進一→俥八平七），vm 跑 07z8b-guopu 的 gpbSplit／gpbOk／gpbReply／gpbChip（古譜解法判過、撕頁處完整窮舉核對第一步查表、錯著不過、英文晶片），路由與入口〔原始碼〕，改壞驗證 5 種 */
  "test-w226-receipt-followup-1203.js",   /* 12/3 W226 後續：刪除請求、檢舉送出中按鈕停用防連點、送完或出錯恢復、英文；補送遇到斷線／逾時／離線就停止這一輪、回錯誤內容的照舊留著；收件處回 500 不算送出；收件網址不回 20 秒中斷（假計時器）；vm 跑真程式（行為 14 含改壞驗證 9 種） */
  "test-w319-scene-progress-1204.js",   /* 12/04 W319 第一次進場景的等待畫面有百分比＋進度條（每下載完一個檔往前走，超過 512KB 另附 MB）、這頁的檔都在手機裡不蓋畫面；背景音樂下載慢或失敗各提示一次（toast 不擋操作），很快就好、音樂關著、在背景不提示（vm 實跑 preGate、bgmBlob；行為 8，含改壞驗證） */
  "test-w322-cpz-core-1204.js",   /* 12/04 W322 自訂殘局題 cpz-core（10f-cpz.js）：網址來回、只收 v／f／n／s 白名單、正解合法且最後殺、題目文字只用固定字串、判對錯（正解不問電腦、剩餘步數扣已走、電腦不能用只比對正解）、守方應法、出題前驗證；真 core.js 實跑＋改壞驗證 5 種（行為 9） */
  "test-w322-cpz-ui-1204.js",   /* 12/04 W322 自訂殘局題第二步畫面接線：m.html 組進 10f、局面還原頁入口 typeof 防護與不合法停用、#/pz 路由、網址被改過只顯示固定字串、看過答案不說解開了；〔原始碼〕5 項，各配改壞驗證 */
  "test-w335-fbq-stall-1203.js",   /* 12/03 W335（#449 審查建議）：補送一筆一直連線錯誤時排到最後、不卡住後面；收件處限流（太多了）帶 limit、停這一輪那筆留原位；別的錯誤照舊接著送；刪除申請送出中再按不開確認框；改壞驗證 4 種（行為 5） */
  "test-w226-report-receipt-1202.js",   /* 12/2 W226 檢舉、刪除請求改走收件網址、收到回條才算送出：05-settings rcptPost；vm 跑真 postForm、假 fetch，回條錯、斷線、編號對不上都丟錯，改壞驗證 */
  "test-w226-retention-receipt-1203.js",   /* 12/3 W226 收件處的「回條紀錄」分頁：sheet-retention.gs 收件後一年進待刪預覽、RET_APPLY 才刪（vm 跑真的 .gs，行為 2 含改壞驗證 6 種）；privacy.html 中英文寫到回條紀錄、期限跟檢舉／刪除請求一致（原始碼 2 含改壞驗證 5 種） */
  "test-w340-game-retention-1204.js",   /* 12/4 W340 線上對局棋譜「最多 30 天、空間不夠最短 7 天」：privacy.html 中英、設定頁與翻譯抽數字比對；mqtt-prune.js 的 judge 跟 --g-days 實跑（7～30 以外拒絕），含改壞 8 種 */
  "test-w227-settings-spots-1130.js",   /* 11/30 W227 設定房間「字體」「本命棋子」太近：iPhone 402、iPad 820 直、1180 橫三種尺寸中心 ≥48px、44px 點選範圍不疊；全部入口標籤不疊、真的 07z r07Solve 排完無相疊；橫式兩點還在筆筒、刻刀匣上；改壞驗證（混合 8） */
  "test-w228-passmap-landscape-1202.js",   /* 12/2 W228「驛路文牒・換手機」iPad 橫向改用橫式圖與 HQ_L 座標：選圖門檻、經典世界與載不到退回直式、座標對照另量的冊子／書笈／香爐框、走路表、直式逐值不變；vm 跑真 hqBuild 的 _fit／_mode、改壞驗證 */
  "test-w232-pano-variant-1128.js",   /* 11/28 W232 iPad 橫向開首頁再轉直向，長卷變回白天：07hmp hmpWvOf 補上真正的季節／夜景變體；vm 跑真函式＋改壞驗證 */
  "test-w233-actions-fit-1129.js",   /* 11/29 W233 11 吋 iPad 橫向 3D 同桌右欄「新局」擠成兩行：橫排時主按鈕圓圈 30→24px；解析 m.css 媒體查詢實算寬度 */
  "test-w237-tk-add-1204.js",   /* 12/04 W237 tk-add.js 照檔名字母順序把新測試登記進 CLASSIFIED：接在字母順序上的前一支後面、亂序行不影響、只多一行、擋重複與不合格輸入、真的 testkinds.js 插完 CLASSIFIED 只多那一支、兩支 PR 各登記不衝突（git merge-file），對照組加在最後就衝突（行為 6，含改壞驗證） */
  "test-w241-doc-platform-1202.js",   /* 12/2 W241 說明文件加 android-only、ios-only 標記：Android App 不再顯示 Apple／App Store 的寫法；05-settings xqDocPlat（Capacitor.getPlatform → XQNative → UA）、xqDocVar 各標記分開計數；vm 跑真函式，網頁／Android／iOS、巢狀、沒關好、改壞驗證（行為 7、原始碼 1） */
  "test-w242-kid-bell-1129.js",   /* 11/29 W242 P0（Apple 1.2、5.1）兒童模式送回饋、檢舉、刪除請求不再連線：net.js connect 先問 window.XQ_NETOFF（07m5 fmNetOff）；假 MQTT＋vm 跑真 net.js、改壞驗證 */
  "test-w245-master-goal-1202.js",   /* 12/2 W245 開局門派 22 課全過：掌門卡移到課程列表下方、加「課修完了：下一步挑戰掌門」、按鈕整列寬放大，沒修完照舊；vm 跑真 oscHome、照 CSS 實算、改壞驗證 */
  "test-w25-boss-hit-sound-1130.js",   /* 11/30 W25 太虛星尊三招打到棋盤有音效：bossfx3d 在隕星落地、虛空鎖、星河震那一下叫 api.snd，07bhf 接到 07bh bhHitSnd 合成重擊聲〔原始碼〕1 項、〔混合〕2 項 */
  "test-w251-rec-fallback-1129.js",   /* 11/29 W251 開發者 iPhone 回報：我的開局點推薦對局只跳「正在挑…」沒下文。04-stats recommendGames 挑不到退回中炮、棋庫讀不到也放說明；07z3 排好自動打開；vm 跑真函式、改壞驗證 */
  "test-w317-test-room-harden-1203.js",   /* 12/03 W317 #380 審查 5 點：test-room.js 先清再另連一次數（訂閱被拒也清得掉）、讀回確認主題已不在才算清、公開伺服器改比主機名稱；check-flags.js 走 catch 也清；假 MQTT 伺服器跑真的 test-room、check-flags 整支子行程照實際流程跑；改壞驗證 7 項 9 種（行為 14）；同日後續：check-scenes.js 過了裝置檢查後走 catch 也清、不是模擬器不碰，子行程情境＋改壞驗證 2 種（行為 16） */
  "test-w324-ios-oldwv-key-1203.js",   /* 12/3 W324 iOS 電腦棋手啟動失敗時完整說明視窗永遠不跳（「不再跳出」的鍵用 WebView 版號，iOS 是空字串）：改成 iOS 用系統版本／App 版號、Android 用 WebView 版號（讀不到改用 App 版號）、空鍵不算按過；vm 跑 02-shell 真的那段、真的按「這個版本不再跳出」再重開，改壞驗證 */
  "test-w254-oldwv-en-1203.js",   /* 12/03 W254 英文模式電腦棋手啟動失敗視窗（02-shell NATIVE_OLDWV／NWV_SITE／NWV_FAIL／coiWarn）：07i18n 字典新增詞條；vm 實跑 02-shell 那段（iOS、Android 舊／新 WebView、預覽站、網頁版）＋07i18n 純函式逐個文字節點翻，不留中文；中文跟改之前雜湊相同；改壞驗證 4 種（行為 4、原始碼 1） */
  "test-w255-spot-jitter-1129.js",   /* 11/29 W255 TestFlight 回饋：藏譜石窟貼邊標籤左右跳。07t3 ttSpotIn 同一份原位、同一個邊界、同步還原→量→推；ttFill、r07Push、07f shpFit 都叫它。vm 跑假版面 */
  "test-w256-stat-rack-1129.js",   /* 11/29 W256 開發者 iPhone 回報我的戰績朱紅榜「再 N 分升」和朱線被經典版夜景的卷軸架蓋住：07z2 jz2Rack 認出那張圖、jz2BoardSVG 段位整組上移；量自圖的架子位置當獨立對照、改壞驗證 */
  "test-w257-wheel-maphint-1129.js",   /* 11/29 W257 開發者 iPhone 回報車輪戰寫「南京到北京有多遠」：park3d 室內（opt.indoor）一開始就當地圖看過，三種提示、朱印、載地名都不跑；vm 跑真的 mhTick、室外對照組、改壞驗證 */
  "test-w258-rec-en-1203.js",   /* 12/3 W258 英文模式我的開局推薦練習說明中英夾雜：04-stats recommendGames 英文整句（REC_OPEN_EN 開局名），八種情境無中文、中文模式跟改之前逐字相同；vm 跑真函式＋改壞驗證 */
  "test-w26-preov-first-1203.js",   /* 12/3 W26 開頭畫面「繼續」點了沒反應：09b 預載的下載畫面 #preov 提到第一個 await 之前蓋上（清單或快取打不開先拿掉再放行、「先進去逛」不撞未宣告常數）、m.css #preov.out 不吃點擊；vm 實跑四種情境＋改壞驗證〔行為〕6 項、〔原始碼〕1 項 */
  "test-w262-study-exit-1130.js",   /* 11/30 W262 書齋牆直向：珍品熱區不壓亮格（一般版、經典版）、出口直式圖搬到牆外上方、橫式圖放回牆裡（07z4 mzExitPlace） */
  "test-w266-op-bgm-handoff-1130.js",   /* 11/30 W266 開頭（序章）導入對局時背景音樂斷續：開場配樂淡出期間一般配樂不起播（OP.fade）、序章落地淡完只切一次歌（opStop 第二參數） */
  "test-w27-siege-jname-1130.js",   /* 11/30 W27 星門圍城未下完提示的棋局名稱：jName 認得 bh:gs */
  "test-w275-sizes-order-1201.js",   /* 12/1 W275 fill-sizes.js 欄位順序：all 在最後，跟 check-build.js 的忽略規則對得上 */
  "test-w276-odds-s7-1202.js",   /* 12/2 W276 讓子 s 檔第 7 種起始盤給順昌：資料 bk m／s 兩種都千秋 ≥16、聽書 ≥10，順昌的盤不跟別場重複且合法，其他 23 場的盤一個不變；真 battles2.json 跑 battleOddsCfg＋改壞驗證〔混合〕4 項 */
  "test-w277-giant-anim-cut-1202.js",   /* 12/2 W277 黑洞巨盤走完立刻重開，上一盤動畫把重用的角色放回舊格：park3d animCut；vm 跑真的 animCut 與換盤判斷、改壞驗證 */
  "test-w280-quiz-ranks-1202.js",   /* 12/2 W280 13 吋 iPad 直向題名榜級名被裁掉：07y9 級名另放一層 ex2-rk，被裁多少往下移多少；vm 跑真 ex2BoardSVG、照 CSS 實算、改壞驗證 */
  "test-w281-scene-portrait-1202.js",   /* 12/2 W281 棋力測驗角色起點離開「回學室」標籤；W282 窄而很高的視窗直式場景圖補滿高度，iPhone 尺寸釘住 */
  "test-w285-mate-skip-1202.js",   /* 12/2 W285 序局將死動畫 iOS 點一下跳不過：07bh bhxLock 加 touchend 跳過；vm 跑真 bhxLock＋modalSkip、照瀏覽器規則派送觸控，改壞對照（行為 4） */
  "test-w29-ambient-audio-1129.js",   /* 11/29 W29 iOS 原生 App 配樂當背景音效：01-board xqAmbSess 原生設 audioSession ambient（跟著靜音鍵）、清 Media Session 資訊與按鈕（鎖定畫面不出播放控制），網頁版照舊 playback；vm 跑真函式＋對照組＋改壞驗證 */
  "test-w291-test-room-1202.js",   /* 12/02 W291③ Android 測試工具跑完清掉自己在測試房留的 h/、u/ 保留訊息、數整台伺服器總數（xiangqi-android/scripts/test-room.js；行為 8、原始碼 1） */
  "test-w293-live-site-1202.js",   /* 12/2 W293 Android 小包 LIVE 名單（fixes、banlist、daily-roster、preload、big-books）改向正式網站抓：新變體 mini-26120301 的 XQCdnFallback 在 inPackage 之前判斷 LIVE、用 SITE 不用 CDN；照 Java 判斷順序組路由實跑、舊變體對照組、變體雜湊、改壞驗證〔原始碼〕1 項、〔混合〕4 項 */
  "test-w297-xfer-old-cold-1202.js",   /* 12/2 W297 換手機舊機關著、冷開機第一次讀回條在連上前逾時被誤判作廢：05b-save xf2Check 連上後再讀一次；vm 跑真函式、假 XQNet，改壞驗證 */
  "test-w307-yz-mail-en-1203.js",   /* 12/3 W307 英文介面驛站信箱：07m-yizhan yzMail 標題與還沒有信的說明照語言給英文（朝代名用 08b CG_ERA_EN），vm 跑真函式，改壞驗證 */
  "test-w318-build-offline-1203.js",   /* 12/03 W318 Google Play 正式版離線整包：build-variant.js --offline-stage（沒給時 gradlew 參數逐值不變、給了才 -PxqOffline=true、分包在 capacitor sync 之前、缺檔就停、不記本機路徑）＋make-offline-packs 實跑分四包、切塊接回；套完變體 Gradle 沒有 xqOffline 就停；離線變體 offline-26120302 跟 mini-26120301 原生逐位元相同、不放兩個 Gradle 檔；改壞驗證 */
  "test-inkfx-layer-cdn-1203.js",   /* 12/03 W283 上線前 W74 抓到：分層圖不在包裡時本機 404，00-util 改抓 CDN 那一次以前沒人等、整組被拿掉；ifxLayerWait 實跑載好、已載好、CDN 補抓成功、沒換、CDN 也 404 五種＋layers 改用它＋改壞驗證（混合 1、行為 2） */
  "test-legend-judge-after-1211.js",   /* 12/11 盤查判對錯：傳說看盤問答 after 答錯也要擺，第三十四回第 4 題點子題的答案格才有子；含改壞驗證 */
  "test-w318-offline-gprop-1204.js",   /* 12/04 W318 重建離線整包 signReleaseBundle 又失敗：Android 專案從網頁 tag 複製，source 的 6g 吃不到；離線變體自帶 android/gradle.properties（只差 jvmargs -Xmx6g），manifest gradleProperties 雜湊、套變體後是 6g（行為 2） */
  "test-w318-offline-never-1204.js",   /* 12/04 W318 驗離線整包 AAB-DIFF 抓到紅項：verification-log.txt 從 CDN manifest 分進 xq_art；make-offline-packs 的 ONLINE_ONLY 補驗證紀錄、證據頁、AGENTS／CLAUDE 說明、releases/，實跑 makePacks 五種檔都留在線上、一般圖照進 xq_art，改壞驗證（行為 1） */
  "test-w111-cdn-release-1204.js",   /* 12/04 W111 CDN 上傳一個指令：cdn-release.js 只帶 --only 的改動、其他換回或先不帶、不准刪 CDN 現有檔、切塊大檔接回核對；假 CDN／假 wrangler 實跑整套、dry-run、逾時、內容壞掉、wrangler 失敗、找不到 cdn-deploy（行為 8） */
  "test-w504-cdn-gate-1216.js",   /* 12/16 W504 PDCA CDN 部署閘門：cdn-release.js 上傳前 checkStage 逐檔核對 stage（缺檔、指紋、清單外、切塊少一塊、檔數下限、清單完整但檔案被清空），run() 少檔停在上傳前不呼叫 wrangler、--min-files 預設 4000、改壞驗證 5 處（行為 4） */
  "test-w318-offline-dup-1203.js",   /* 12/03 W318 預演抓到離線整包 bundletool 拒絕「base 與 xq_art 都有同一檔」：make-offline-packs 給 www 就把 www/ 已有的（--home-art 首頁素材）留基本模組；實跑 makePacks 四種情境＋CLI --www＋build-variant 有傳 www（混合 1、行為 4） */
  "test-w330-slip-en-1203.js",   /* 12/03 W330 英文介面「我的開局」：中局著法紙籤（SVG 在翻譯跳過名單裡）照語言出字、04-stats 沒評過等的兩句字典補上；實跑 kj2SlipSVG 中英、i18nText 翻原句、改壞驗證（行為 5） */
  "test-w298-mnt-avoid-1203.js",   /* 12/3 W298 iPad 橫向關鍵步講解卡被小帥蓋：07z9o mntCard 建卡標 data-bot-avoid（vm 跑真 mntCard）、bot3d KO_T 認這個屬性〔原始碼〕、改壞驗證 1 種 */
  "test-w299-yunhe-picv-1204.js",   /* 12/04 W299 雲河七星 14 張重畫插圖（齊轍新造型）網址帶 ?v=1204（vm 跑真的 yunhePics） */
  "test-w171-allusions-1205.js",   /* 12/05 W171② 雲河七星「📜 引經據典」開關：vm 跑真 yunheALW／yunheALon（預設關、沒資料段落不變、跟重點句疊加）＋ShipRead 接線原始碼檢查＋資料檔句子都在正文 */
  "test-w316-pikafish-credit-1203.js",   /* 12/03 W316 Pikafish 回信後署名照原信：關於頁中文（05、07x4）、英文（07x4）引擎介紹都連 pikafish.org；〔原始碼〕＋改壞驗證（換回 main 的 05 或 07x4 各紅 2 項） */
  "test-w308-avd-report-1203.js",   /* 12/3 W308 P0-3D、P0-UPD 報告記下 avdName、androidRelease（0947「Android 12」其實跑在 16）：假 adb（環境變數 ADB）實跑兩支工具主流程，讀 summary.json、upgrade.json 的欄位（一般、getprop 回空、emu 失敗、只回 OK 四種）；README emu-ready 範例帶 --expect-android；改壞後實跑要紅（#420 審查） */
  "test-w32-src-tag-1130.js",   /* 11/30 W32（GPL）App 內原始碼與授權連結指向這一版的 tag：05-settings aboutRef（正式版號→web-<版號>，其他→main）、05／07x4 不寫死 main；vm 跑真函式＋改壞驗證 */
  "test-w320-last-game-1203.js",   /* 12/03 W320 首頁一鍵「📊 看上一盤」賽後報告（AppConsoleLab 封測報告 PDCA）：下過電腦才出現、開最新那盤（openReport＋#/db/play/<編號>）、沒下過或讀取失敗不出現、英文介面；vm 跑真函式＋改壞驗證 */
  "test-w326-canju-note-en-1203.js",   /* 12/3 W326 英文介面解題頁走錯說明逐行翻：07c cjNoteEn 換標籤、全形空白切段交給真的 i18nText（07i18n 純函式區段），中文不動，改壞驗證 */
  "test-w321-opening-tree-1203.js",   /* 12/03 W321 開局樹第一版（m/10e-otree.js）：每層 3 種、文字＋長條不顯示數字、點到才算、6 層上限、將死不呼叫引擎、換頁丟結果、英文；vm 跑真樹與假 /an/engine，入口〔原始碼〕1 項，改壞驗證 */
  "test-w33-native-nodev-1128.js",   /* 11/28 W33（App Store 2.3.1）：原生 App 打不開開發者模式——存檔寫成 devMode 也一樣（vm 實跑 DEVMODE／DEVUNLOCK／DEVTOOLS，網頁版對照組）；設定頁開關只在網頁離線版、#/fbadmin 原生回首頁、devMode 只在登入回呼設 true */
  "test-w331-batch-merge-1203.js",   /* 12/03 W331 整批一起測再合 batch-merge.js：假 gh／git 實跑 build、status——衝突跳過、testkinds.js 只新增登記行才自動合、fork／release／非 main 不收、預設不推送、--push 才推送開草稿 PR、紅燈二分找出那一支並印退出後重跑、綠燈只印合併指令不執行、main 動過判過期 */
  "test-w337-transfer-time-1204.js",   /* 12/04 W337 換手機取代確認視窗的產生時間照 App 介面語言（i18nLang）、固定臺灣時間：vm 跑 xf4Recv 到跳視窗，行程時區設紐約，中英文各看一次、跨日跨年、壞時間戳、換回 toLocaleString 會紅（行為 7） */
  "test-w338-rid-year-1204.js",   /* W338：回條編號帶年份、舊格式照認 */
  "test-w344f-statmap-en-1204.js",   /* 12/04 W344（f）英文介面「我的戰績」朱紅榜 SVG（07z2-statmap jz2BoardSVG）照語言出字：軸名、段位標籤、段位名、分數勝負和、再 N 分升、建議先練、沒資料兩句；vm 跑真函式＋07i18n 純函式區段，五種情境、繁中原句不變、英文字級縮小、改壞驗證（行為 4） */
  "test-w344h-xfer-en-1205.js",   /* 12/05 W344(h) 換機收資料確認視窗「收到 N 筆資料、M 盤棋譜（時間 產生）。」英文句型（m/07i18n.js I18N_PAT）：照 05b-save.js 樣板組句、純函式區實跑 i18nText，有棋譜／沒棋譜／單數 */
  "test-w344i-gate-oldtag-1204.js",   /* 12/04 W344（i）#500 審查建議：--old-aab 綁標籤的檢查搬進 gate()（直接呼叫也查、不能豁免）、閘門重算金絲雀每個樣本都要抓到有原因（直接跑真的 gate()） */
  "test-w344k2-gate-pool-1205.js",   /* 12/05 W344（k）② #508 審查建議：p0-gate 閘門重算的金絲雀樣本數要等於 min(上限, pool)、pool 正整數、檔名不重複；上限跟 aab-diff.js 一致（直接跑真的 gate()） */
  "test-w344k508-gate-1205.js",   /* 12/05 W344（k）#508 審查不擋建議①③：p0-gate gate() 沒有 AAB-DIFF 報告、只有閘門重算時照樣查舊版標籤；有報告沒重算時「閘門沒有自己重算」那條要擋（只加測試，不改閘門） */
  "test-w344o-prune-cli-1205.js",   /* 12/05 W344（o）#535 審查意見：mqtt-prune.js 命令列 --id／--g-days／--root 漏值要報錯（parseCli），--g-days 真的傳進 judge（judgeAll），直接執行漏值在連線前結束 */
  "test-w344q-batch-tk-addonly-1205.js",   /* 12/05 W344（q）batch-merge.js：testkinds.js 只新增登記行的 PR 不標計分規則（照 AGENTS.md），有刪改、讀不到舊版、.github 照樣標；tkAdded 單元＋假 gh／git 實跑 build */
  "test-w347-android-review-share-1204.js",   /* 12/04 W347／W348 Android 原生：評分邀請用自己的小視窗＋開商店頁（不加 Google 閉源函式庫）、XQNative.share 走系統分享表、沒選 App＝AbortError；NATIVE_BRIDGE_JS 用 vm 實跑（行為 1）；兩個外掛、MainActivity 註冊、建置設定、字元（原始碼 4） */
  "test-w347-variant-native-gap-1204.js",   /* 12/04 W347／W348 build-variant.js 套完變體後，MainActivity 少了共用版的 registerPlugin／XQNative 方法就停（#476 預驗抓到 mini-26120301 蓋掉評分、分享），--allow-native-gap 才放行；用真共用版與真變體檔實跑、含改壞驗證（行為 5） */
  "test-w261-wipe-all-dbs-1205.js",   /* 12/05 W261 帳號：m/*.js 開過的每個 IndexedDB（含帳號本機備份 xqacct）都在「刪除這支手機的全部資料」的清單和 WIPE_NAME 裡；含改壞驗證（行為 2） */
  "test-w349-roster-msg-1204.js",   /* 12/04 W349 客簿書頁說明文字（目前只有你在線上…）手機窄頁被切掉：mfMsgRows 照書頁寬度與字數算真正需要的列數、英文照英文算、lay 照列數換頁；第二版放不下一頁就截斷＋點一下或按 Enter 開小視窗看全文（預驗量到的 66×60、73×65 書頁）；取出真程式實跑＋原始碼，6 項，含改壞驗證 */
  "test-w343-roster-share-1204.js",   /* 12/04 W343⑩ 名冊客簿那句的 📤 被 mfTx 濾掉會缺字：先換成「分享鈕」／「tap the share button」（取出真 mfTx 跑中英原文） */
  "test-w353-offline-variant-1205.js",   /* 12/05 W353 下一版離線整包變體 offline-26120901：MainActivity 對共用建置鏈缺口 0（評分邀請、分享）、設定檔雜湊一致、index.html.patch 照 W324 後的 wvKey 重做第 4 段；含改壞驗證 */
  "test-w51-qqev-words-1128.js",   /* 11/28 W51 攔路棋客「押」改「借」：畫面字串沒有押賭、內建字典有英文、句型實跑、改壞驗證 */
  "test-w54-widget-privacy-1129.js",   /* 11/29 W54 小工具（XQTodayWidget）自己的隱私清單：不追蹤、不收資料、用到的 Required Reason API 都有申報；add-widget-target.rb 複製並放進小工具 target 的資源；改壞驗證 */
  "test-w55-voice-deny-1130.js",   /* 11/30 W55（iMac P-7）聲控走棋權限被拒、沒網路等錯誤：提示說清楚可以直接點棋盤、不丟錯誤碼、不重試，英文字典有翻譯；vm 跑真 voiceMove＋改壞驗證 */
  "test-w63-duo-safe-1202.js",   /* 12/02 W63 iPhone Duo 內螢幕：寬版對局頁左右內距＝12px＋安全區（行為 1、改壞驗證 1） */
  "test-roster-bottom-strip-1205.js",   /* 12/05 iPhone 名冊頁底部露出一條：沒有底欄時滿版面板貼到底（--xqBF），條款面板讓出 safe-area（原始碼 5、改壞驗證 1） */
  "test-sheet-swap-lv-1205.js",   /* 12/05 門派小遊戲換難度、篩法換一題：sheetRe 原位換卡片，不再收起再彈出（行為 1、原始碼 10、改壞驗證 2；含仙人指路門最後一題「回園子」收起卡片） */
  "test-w66-cdn-recheck-1126.js",   /* 11/26 W66 P0-IMG check-aab-assets.js 問 CDN：全部問完後沒確認到的低並行再問一輪（askCdn）；只有 404／410 算 ✘、還是連不上照樣 △（行為 2、原始碼 1） */
  "test-w69-runtests-gitignore-1203.js",   /* 12/03 W69 後續（#251 審查建議 2）run-tests.js 複製 source/ 照 .gitignore 過濾、非 git 環境全複製退路：真的 run-tests.js 跑迷你倉庫（行為 2、改壞驗證 1） */
  "test-w69-fail-detail-1205.js",   /* 12/05 W69 後續第 2 步：tk-pool tapFailDetail 單元測試（同名、子測試、多行、截斷、TODO、控制字元、反引號，加一支真的 node --test；行為 6、改壞驗證 1（控制字元、反引號、子測試兩處，#554 審查）） */
  "test-w69-fail-detail-2c-1205.js",   /* 12/05 W69 第 2 步之三（#575 審查建議）tk-pool tapFailDetail：C1 控制字元、單／雙／反引號跳脫還原、子測試名稱行數上限 maxLines＋10；每段新程式各自拿掉要被抓到 */
  "test-w66d-cdn-giveup-1202.js",   /* 12/2 W66d #238 審查建議：askCdn 提早停到門檻先等並行的另一邊、連續遇 404／429 等歸零、全部 5xx 也提早停、拿到過 404 不提早停；manifest 讀得到時提早停只會是結束代碼 4；改壞驗證（行為 2、原始碼 1） */
  "test-w70-pzoom-lift-1128.js",   /* 11/28 W70 黑洞巨盤右下按鈕列蓋住落點：park3d p3PzLift 沿右邊往上讓開棋格；vm 跑真函式＋改壞驗證 */
  "test-w86-bank-build-1202.js",   /* 12/2 W86c 仕角炮當鋪算兌子出題條件：兌換帳淨得失不到 1 分的題不出（shijiao-build 的 fit）；用模組的 jhSjSee 重算原題庫 10 題 0.5 分的帳（標〔原始碼〕1 項） */
  "test-w86-bank-rounds-1202.js",   /* 12/2 W86b 反宮馬活字排局陣同一輪三題要玩家排的步互不相同、前 4 步不全一樣（vm 跑真模組一年＋改壞驗證）；W86c 仕角炮題庫每題帳差至少 1 分 */
  "test-w87-mazeprize-1204.js",   /* 12/04 W87（開發者選單「先做『看得到』」）九派地底迷宮 24 張外觀圖（m/07z9p-mazeprize.js）：vm 跑真的程式查表與檔名、三十層寶箱開完每項都拿得到、補的箱子走得到、舊存檔、圖先等 CDN 再退回、地底珍藏頁拿過才出圖；改壞驗證七種 */
  "test-w89-mentor-1124.js",   /* 11/24 W89 開發者選 Gemini 文案 2「掌門覆盤」：關鍵步由主修門派掌門（沒拜師用隨行夥伴）講一句，十派四組中英台詞、輸棋不嘲諷（m/07z9o-mentor.js；行為 5、原始碼 1） */
  "test-w89-reader-else-1202.js",   /* 12/2 W89 後續：10-db 檢討頁一般步說明框的 else 被掌門那一行接走；vm 跑真的那一段、改壞驗證 */
  "test-w90-bounty-1202.js",   /* 12/2 W90 第一支十州棋館懸賞（m/07sfz-bounty.js）：vm 跑每天 1～2 個懸賞照日期決定、避開常遇春那一派、讓子盤面用 core.js 驗、每個懸賞一天一次修為、輸和離開不給、讓子盤不動掌門強度、再下一盤；山門小卡含英文；接線用原始碼比對（標〔原始碼〕）；改壞驗證 6 種 */
  "test-w91c-aab-followup-1203.js",   /* 12/3 W91c 產物比對後續：p0-gate --old-aab 綁 android-<舊版> 標籤記的安裝包 SHA-256（暫存 git 倉庫打真標籤、真跑閘門）、aab-diff 金絲雀抽頭中尾多個樣本、收據逐筆列檔名、maze-puzzles 出處帶 src.part 與 --check 缺引擎紀錄報錯；每項附改壞驗證 */
  "test-w92-oldwv-fallback-1124.js",   /* 11/24 W92 舊 WebView 沒有多執行緒時對局改用 Magellan：vm 跑 02-shell 降級那一段；local.js 那一行用原始碼比對（標〔原始碼〕） */
  "test-w93-oldwv-page-1129.js",   /* 11/29 W93 Android 原廠舊 WebView（Chrome < 80）開機安全網改顯示「請更新 Android System WebView」、不放沒用的修復鈕：vm 跑 m.html 真的安全網＋改壞驗證；行為 3、原始碼 1 */
  "test-w98-rank-1202.js",   /* 12/2 W98 第一支 門派貢獻總帳＋升階頭銜（m/07z9r-rank.js）：vm 跑 05b JOURNEY_KEYS＋全部 07z9m-*.js＋真的 jhMzSave／jhMzUseHint，各層加總、舊存檔照算、只吐最高一階一次、門檻差 1 點、花掉不降、20 句指點中英文；改壞驗證 5 種 */
  "test-w98b-vault-1205.js",   /* 12/5 W98b 門派庫房＋拜訪別派名帖（m/07z9s-vault.js）：vm 跑 05b JOURNEY_KEYS＋01-board BOARD_THEMES／boardTheme＋全部 07z9m-*.js＋07z9p＋07z9r 總帳，貢獻不夠不能換、跨層扣款、花掉不降階、換上配色讀得到、名帖不能給自己派、印記只給一次、20 句客座指點中英文、入口不被鎖；改壞驗證 5 種 */
  "test-watcher-sway-1115.js",   /* 11/15 開發者線上觀戰截圖「紅圈處會一直旋轉」：圍觀小人待機時身體不再左右晃（從上面看腰帶那根深色直條像蹺蹺板一直轉），改成只有頭微微歪（src/park3d.js 每格動作）（原始碼 3） */
  "test-weather-align-1116.js",   /* 11/16 開發者「這邊的天氣錯了，要跟首頁對齊天氣」：雲河的地方（船艙、驛站、航線圖、甲板）跟首頁同一個天氣地區 */
  "test-wheel-3d.js",   /* 11/15 車輪戰 3D（m/07bhw-wheel.js 的 ③；park3d.js 新增 ex.bkey／setTdPad／busy）：視角三態與記住、預設平面、整場一個 3D 實例、換盤直接擺好、哪張完整哪兩張簡化、簡化棋盤的棋子與狀態、點簡化棋盤換盤、鏡頭飛行、3D 開不起來退回平面、離開後資源與畫面收乾淨；DOM、three、park3d 都是假的，3D 畫面本身沒有實機驗收（行為 17、混合 3、原始碼 3） */
  "test-wheel.js",   /* 11/15 黑洞車輪戰 wheel-v1（m/07bhw-wheel.js 的 WHL 純規則：共用靈力、一輪一招、陣眼封招、總輪、引擎佇列與退路、過關判定、結算、存檔接續；三盤版：輪轉、兩勝／兩敗／和局、危險預警、跳盤、舊存檔相容、決定性、縮圖字串；接線原始碼） */
  "test-xfer.js",
  "test-xfer2.js",   /* 11/13 第 12 輪 X11 連線同步頻道（行為 15、原始碼 1）、換手機轉移碼補強（行為 11、原始碼 1） */
  "test-xfer4.js",   /* 11/13 紅藍隊 r15 R03（威脅模型 I5）轉移碼 v4：錯碼、過期、重放、竄改分段和說明、舊 8 碼警告（行為 10、原始碼 1） */
  "test-xiaohan-link-1212.js",   /* 12/12 App Store 活動九九消寒圖 xqqianqiu://xiaohan：網址對頁、壞連結不算、熱啟換頁、冷啟開頭畫面留在消寒圖（行為 3；含改壞驗證） */
  "test-xiu-scene-1116.js",   /* 11/16 開發者「找gemini繪製環景圖 關於這一頁，按照天文專家的判斷」：二十八宿星圖頁改滿版圖＋程式畫的二十八宿 */
  "test-xq-account-1204.js",   /* 12/04 W261 第 1 期帳號綁定 Worker tools/xq-account：id_token 驗證、工作階段、雲端存檔版本衝突、刪帳號撤銷 Apple token（行為 12、原始碼 1） */
  "test-xqs-tb.js",
  "test-zh-canvas-1124.js",   /* 11/24 W94b 簡體模式：平面棋盤（SVG）與畫布（3D 棋子貼圖、河界）上的字也轉簡體，紅子寫「马」「车」不變罕見字（src/zh.js；朝代圖片棋子組改底圖＋文字：m/01-board.js、m/06-cpu.js；行為 5、混合 1） */
  "test-zh-cn-full-1212.js",   /* 12/12 開發者「盤查簡體支援是否 100%」：簡體模式畫布／輸入框的 aria-label、placeholder 也轉，分享、複製、prompt、原生分享、每日提醒、小工具資料給簡體（src/zh.js、m/07gc-native.js、m/07rv-review.js；行為 3、原始碼 1） */
  "test-zh-lint.js",   /* 11/13 第 12 輪 X12 繁中用字一致性檢查 tools/zh-lint.js（行為 12、原始碼 1） */
  "test-zhanggui.js",
  "test-zm-hall-1121.js",   /* 11/21 W48 十派門內場景頁 JhHall（先做中炮門：設定範圍、百分比座標、前院門人、路由順序、圖讀不到退回小卡、立繪疊主位；前院門下棋友：資料、站位、請教與打聽、切磋只指定一次；PR #21 審查兩輪：指定用掉就清、45 秒時限與到期計時器、選單之後才開新局仍坐指定的人、外部指定優先、前院能下的優先（雜湊排前也一樣）；行為 13、原始碼 4，其中原圖檢查在公開副本略過；11/22 掌門立繪裁掉桌面以下＝坐在桌子後面，原始碼 +1） */
  "test-zm-intel-1121.js",   /* 11/21 W48 門內玩法首發：案 4 掌門暗樁（引擎與 App 同一套主修／副修算法、贏門人才解鎖、一天一次）、案 9 掌門盤接關鍵步重練（行為 5、原始碼 3） */
  "test-zm-screen-data-1122.js",   /* 11/22 W48-S2 屏風馬門兩套題庫資料（開發者選單：課堂挑錯著、算盤算帳）：xiangqi-db/art/zmhall/ 兩份題庫（發布時帶到 data/zmhall/）的格式、每手用 core.js 重走合法、壞著是黑方、ok 含 best、答案與分數門檻與子力一致（不跑引擎；引擎分數由 tools/screen-quiz-build.js 產生；行為 7：含網站副本與原始資料一致） */
  "test-zm-shijiao-1122.js",   /* 11/22 W48-S3 仕角炮門「當鋪算兌子」（開發者選單：193 八派第一批）：m/07z9e-shijiao.js 互吃窮舉 7 個手算案例（含雙方停手、過河卒、牽制）、60 題題庫用同一支程式重算、答錯說明、一輪 3 題不重複且打散、每天修為只給一次（行為 8） */
  "test-w323-canju-cold-1203.js",   /* 12/03 W323（P1）冷開每日同題解題網址 #/canju/dq/<日期>/<題號>：02-shell.js 的 canju 路由前先摸 07dq 的 const DQ，還沒初始化就等整支程式跑完再排一次（只排一次），原本那行不動（行為 5） */
  "test-w318-dumpsys-bounds-1204.js",   /* 12/04 W318 P0-3D 在 Android 12 量 WebView 位置的備援：uiautomator dump 回 could not get idle state（3D 一直重繪）時，check-3d.js 改用 dumpsys activity top 的視圖樹算，只看本 App、照縮排累加祖先位移；本 App 沒有視圖樹不往下量、寬高 0 不算、報告記量法（行為 6，含改壞驗證） */
  "test-w347-review-share-1204.js",   /* 12/04 W347／W348（開發者選單：兩個都加）網頁層 07rv-review.js：評分邀請只在原生、贏棋或當天每日同題自己解出來後 2.5 秒、又走棋不叫，至少 3 次才第一次問、隔 60 天、一年最多 3 次；分享照平台給 App Store／Google Play／公開網址，原生→navigator.share→複製、取消就停；m.html、shareSheet、設定頁接線（行為 5，含改壞驗證） */
  "test-w343-review-lang-1204.js",   /* 12/04 W343⑥⑦ 評分邀請帶 App 語言（requestReview({lang})、rvLang 照 i18nLang，沒有就 zh）、07rv 檔頭照實寫兩平台做法；vm 跑整支 07rv＋假 XQNative，行為 2＋〔原始碼〕1，含改壞驗證 2 種 */
  "test-w347-foss-hosts-1204.js",   /* 12/04 W347／W348 m.html、m/*.js 寫死的外部網域都要在 foss-audit HOSTS 分類過（照 build-site 拿掉 Google 字型那行）；商店頁兩個網域是 link；改壞驗證拿掉分類會抓到 07rv 兩個網域（行為 3） */
  "test-w333-test-mark-1204.js",   /* 12/04 W333 第二步 測試房、本機、PR 預覽站送出的回饋、檢舉、刪除請求內容自動加「測試：」，正式站、原生不加、不重複加、不改呼叫端紀錄；vm 跑真 postForm＋改壞驗證（行為 5） */
  "test-w341-rcpt-slow-1204.js",   /* 12/04 W341 檢舉、刪除請求第一次送收件處冷啟動逾時：照 W226 排隊補送，回條改說「收件處回得慢，App 會自動再確認」不說「現在送不出去」；斷線、回 500 照舊；送成功就拿掉（vm 實跑 sendRecord、lbsReportDone、srvDelGo，字典翻得出；行為 6，含改壞驗證） */
  "test-w177-zhenyin-1204.js",   /* 12/04 W177（開發者選單：星門圍城每局一次「鎮印」）：有金印的正式關才有、序章沒有；選一顆己子，它和周圍 3×3 的己子防禦 +10 兩回合；不花靈力、算這回合的招、每局一次；難組 8 關各自第一次打贏送 1 件珍品、同關不送第二次；招式列與規則說明接線（行為 5，含改壞驗證） */
  "test-w173-relic-glow-1203.js",   /* 12/03 W173（開發者 12/2 選單：只做靈韻特效，不換棋子材質）：07-legend.js ryEraOn 照 relicSolved 的珍品 id 朝代開頭判斷、ryFx 可關、壞存檔不丟錯；01-board.js kaijuFx 有靈韻才多 .ryg 光圈和「🏺 珍品靈韻」；設定開關、m.css、英文字典〔原始碼〕；relics.json 每件 id 都是朝代開頭（行為 3、原始碼 1） */
  "test-w179-yinguo-1203.js",   /* 12/3 W179 說書人因果錄（m/07yzy-yinguo.js）：vm 跑每天從已開放的玩法挑 3 件（同一天固定、沒開放的不挑、遠端開關）、三件都完成才送修為 20 一天一次、各玩法完成的保守定義、英文；接線〔混合〕1 項、原始碼〔原始碼〕1 項；改壞驗證 13 種（行為 6、混合 1、原始碼 1） */
  "test-w71e-maze-1203.js",   /* 12/03 W71e ②④⑤（#97 審查低-1、低-3、低-4）中炮門地底迷宮：每個箱子記住給過哪一種（丟回原箱再開同一種、先開別箱拿沒給過的）、起點→跳上踏板→石門整條用 jhMzStep 走得通、暗匪暈倒被推開直接放到不滑過中間格（行為 4） */
  "test-w350-askbot-1204.js",   /* 12/04 W350 問小帥答非所問：場景提示不進建議問題、維基只採用跟問句有關的條目（vm 跑真的程式＋假維基） */
  "test-w288c-feedback-chunk-1203.js",   /* 12/03 W288③（開發者選單：切小段送＋編號）一般意見回饋：小筆 sendBeacon 被拒退回 fetch、有網路時 fetch 丟錯不算失敗（不擋後面的 R-／D-）；大筆切成 64KB 內小段逐段 sendBeacon（被拒等額度釋放再試、約 8 秒放棄，切段不用 fetch）、同一個 F- 編號第 i／n 段、接回等於原文、截圖自己一段、每段最多 44000 字；送不完整筆排回佇列、編號不變、從沒送到的段接著送；flushFeedback 不被大筆拖住、R-／D- 照送；帶 rid 的照原本那一行（行為 6） */
  "test-w176-tactic-1205.js",   /* 12/05 W176 實戰觸發門派絕學第一塊（07z9n-formation 的 osc-tac）：十派戰術表、tacFind 每派觸發與差一個條件不觸發（局面用 core.js 檢查合規）、執黑翻轉、著法格式、效能；oscDengtang 用真 osc-core 走完入門六課；改壞驗證 11 種（行為 16、原始碼 1） */
  "test-w176-ui-1205.js",   /* 12/05 W176 第 5 期畫面（07z9n osc-tac-ui）：登堂才觸發、只看自己剛走的那一步、cpu／旅程以外不算、接續存檔不回頭判、一盤一次；題字卡、報讀、英文、減少動態；結算加倍一派一天一次；08b 有接上；5 種改壞 */
  "test-w261-acct-web-1204.js",   /* 12/04 W261 帳號登入網頁前端（07m6-acct.js）：網址常數空的不出現、nonce 雜湊給平台原文給 Worker、兒童模式不呼叫、內容沒變不傳、409 比較卡、401 安靜登出、session 不進雲端存檔與轉移碼、套用雲端保留登入、刪帳號兩次確認；含改壞驗證；12/04 W341 檢舉、刪除請求第一次送收件處冷啟動逾時：照 W226 排隊補送，回條改說「收件處回得慢，App 會自動再確認」不說「現在送不出去」；斷線、回 500 照舊；送成功就拿掉（vm 實跑 sendRecord、lbsReportDone、srvDelGo，字典翻得出；行為 6，含改壞驗證） */
  "test-w346-bhx-inv-close-1205.js",   /* 12/05 W346 #501 後續：jStart 超過 12 秒才回來時，進場把看門機制重開的邀局卡收掉（m/07bh-blackhole.js bhxGo；行為 3） */
  "test-w346-feedback-flush-lock-1205.js",   /* 12/05 W346 #509①②③ 意見回饋補送：flushFeedback 互斥、舊紀錄先寫回 F- 編號、手動送大筆不被補送縮短等待（m/05-settings.js；行為 10） */
  "test-w354-preload-sync-1207.js",   /* 12/07 W354 preload-sync.js：preload.json 照倉庫的檔優先、其次 CDN 清單補正大小與指紋，重算 v、bytes、first0；--check 不寫、兩邊都沒有不刪；改壞驗證（只看 CDN 會被抓） */
  "test-w358-pad-grid-1207.js",   /* 12/07 W358① P0-3D check-3d.js 黑洞背面十字鍵改照格線位置找（PAD_GRID、padKeys），英文模式 aria-label 翻成英文也找得到；缺鍵、重複回 null；PAD_GRID 跟 park3d.js padUI 實際位置一致；12/08 W358③④ 缺鍵判斷抽成 padMissing 直接測、改壞驗證改成在記憶體裡真的改壞 check-3d.js 三處（行為 5 含兩項改壞驗證；〔原始碼〕2：PAD_GRID 對 park3d.js、check-3d.js 改用 padKeys 並呼叫 padMissing）；12/08 W365② 〔原始碼〕2 加：padMissing(G) 呼叫只能一處且不在註解裡、不能遮蔽或重新指定 padMissing、不能把 G 的鍵補成假值（字串比對，模板字串、死函式、Reflect.set 騙得過） */
  "test-rpn-name-report-1213.js",   /* 12/13 開發者選單「取名後當場補送一筆」：05-settings.js rpn 段，名字、稱號、段位、裝置代號變了補送玩家登記，不重送、離線不疊、兒童模式與關登記不送（vm 載入真的 reportPlayer；行為 8） */
  "test-sg2-dep-stalemate-1216.js",   /* 12/16 W482（PA023）星門圍城部署後備後黑方沒步：cast 當場判困斃、回 end（行為 2） */
  "test-sg2-safe-chk-1216.js",   /* 12/16 W483（PA024）星門圍城 SG2.safe 沒帶 chk 照預設 all：被將軍不能靠部署換手、回營與飛燕還巢不把帥放成被將（行為 4） */
  "test-arena-again-1216.js",   /* 12/16 W490（PA042）擂台「再挑戰一次」傳 arenaLevel，擂主不再一次比一次強：真的 local.js＋08b／06 原文（行為 2） */
  "test-arena-cpulevel-1216.js",   /* 12/16 W491（PA043）打擂台不再把擂主級數記成練功房選的級數 cpuLevel：真的 local.js＋08b／07z5 原文（行為 2） */
  "test-quick-after-ranked-1216.js",   /* 12/16 W494（PA059）晉級賽後首頁快速對局、快速對局選單沿用那一段的強度（08b cgLastLx）：真的 local.js＋07z／08b 原文（行為 2） */
  "test-simul-resign-table-1216b.js",   /* 12/16 W503（PA103）車輪戰「這桌認輸」開視窗時記下桌號，視窗開著時自動換桌也認視窗寫的那一桌：vm 跑 08s-simul.js 認輸鈕原文（行為 3） */
  "test-gxd-again-level-1216b.js",   /* 12/16 W496（PA071）今日異象／自由擺陣「再挑戰一次」改傳加航行難度前的基準級數，破陣、聽書不再一盤比一盤強／弱：真的 local.js＋05b／07-legend／07gxd 原文（行為 4） */
  "test-classify-lt-1216b.js",   /* 12/16 W500（PA095）檢討頁評等帶對方上一步落點 lt，被迫回吃不再評成妙著：真的 local.js＋core.js，替身引擎（行為 4、〔原始碼〕1：10-db.js 四處 /an/classify 都帶 lt） */
  "test-cj-park-run-1216b.js",   /* 12/16 W488（PA038）一盞茶、每日同題換題時把手上那一題的進度收進 pk、回來拿回，走錯次數與看過答案不再被洗掉：vm 跑 07c-canju.js cjPkSwap 與開題、finish 原文（行為 4） */
  "test-duet-incense-race-1216b.js",   /* 12/16 W487（PA035）第二集第 11 回兩手一方香燒完當場鎖棋盤、替走回來時盤面變了就作廢，不再同一方連走兩步：vm 跑 07-legend.js B2_CN、b2Eng、jStepsB2、lvBoard 原文（行為 2） */
  "test-duet-entry-draw-1217.js",   /* 12/17 W499（PA087）第二集第 33 回第 3 步兩手一方玩家先走、沒有 lock：duet() 進場一律先畫一次，不再停在上一步局面或空棋盤：vm 跑 07-legend.js B2_CN、b2Eng、jStepsB2、lvBoard 原文（行為 3） */
  "test-legend-qq-fair-1216d.js",   /* 12/16 W497（PA079）第一百盤用車馬將死不算過、W501（PA097）守相仕車換相不算丟子、W502（PA101）攔路棋客玩家接輪到走的一方：vm 跑 07-legend.js journeyGameEnd、自由段 lost()、07h-qqev.js qqBlock 原文（行為 6） */
  "test-cr-stash-live-1216c.js",   /* 12/16 W484（PA027）雅間 crLiveG 認得收在收納格的人機盤、繼續上一盤先 /play/switch；主線「贏第一盤」有沒下完的人機盤先接回：真的 local.js＋07z5／07mnq 原文（行為 3） */
  "test-kick-resume-1216c.js",   /* 12/16 W486（PA032）踢館下到一半離開再按接下戰書／挑戰掌門接回同一盤，zmCur 留著那盤開局的 kick，贏了記破陣、給 30 修為：真的 local.js＋05b／07-legend／07z9／07z9b／07sfz 原文（行為 3） */
  "test-bty-resume-1216c.js",   /* 12/16 W489（PA040）懸賞下到一半離開再按接下懸賞／挑戰掌門接回同一盤，zmCur 留著 bty，贏了給懸賞、不算第一勝：真的 local.js＋05b／07-legend／07z9／07z9b／07sfz 原文（行為 4） */
  "test-zm-cross-1216c.js",   /* 12/16 W492（PA053）跟甲掌門下到一半按挑戰乙掌門／乙派戰書、視窗按取消或繼續那一盤，zmCur 不換，回來贏了甲掌門照記戰績：真的 local.js＋05b／07-legend／07z9／07z9b／07sfz 原文（行為 4） */
  "test-gx-resume-1216c.js",   /* 12/16 W493（PA056）十三星系 gxStart 開了新盤才寫 gxRun，接回同一盤時檔位、北辰第 2 盤照開局：真的 local.js＋05b／07-legend／07gx 原文（行為 4） */
  "test-lv-play-ask-1216c.js",   /* 12/16 W495（PA066）章回「開始對局」改傳 force="own"，手上是驛站等別的盤先跳「還有一盤沒下完」：真的 local.js＋05b／07-legend 原文、開始對局那句 jStart 從原文切出來跑（行為 3） */
  "test-yishou-hidden-1216.js",   /* 12/16 開發者說一手千秋玩法莫名其妙、選「先藏入口」：vm 跑 07g-battle.js 三國清單試玩入口那一句原文，確認 display:none、aria-hidden、網址不變（行為 2） */
  "test-cpu-sty-keep-1216e.js",   /* 12/16 W485（PA028）棋風 sty 跟著存檔、收納格走（local.js keepStart），結算視窗再來一局、晉級賽再挑戰一盤帶 sty（08b cgStyArg）：真的 local.js＋08b／07m3 原文，含改壞驗證（行為 3） */
  "test-canju-w477-1217.js",   /* 12/17 W477（PA001）古譜校錯 fx-zx150-0-17 俥四退一 f9f8 是 16 回合殺卻標 w 判走錯：07c-canju.js 載入時 cjWSlow 把 Pikafish 證實是殺的 w 步移到 tree.s（不算走錯、說也能贏），不改題庫；vm 跑真函式、真題庫（行為 4、原始碼 1） */
  "test-route-trunc-1217.js",   /* 12/17 W346（PA099）分享網址截在 % 編碼中間，route 不再丟 URIError：vm 跑 02-shell.js routeSeg 和算路徑那一行（行為 2：截斷不丟、完整照常、改壞驗證；〔原始碼〕1：route() 與 OuyuPage 沒有裸的 decodeURIComponent） */
  "test-canju-try-lock-1217.js",   /* 12/17 W346（PA039）一盞茶試走 3 步走滿後鎖住棋盤：vm 跑 07c-canju.js CanjuPlay 原文、假引擎（行為 2） */
  "test-grade-lookup-g2-1217.js",   /* 12/17 W346（PA096）檢討頁讀回評等查新鍵 g2:：真的 local.js＋core.js，假 IndexedDB、替身引擎（行為 2；〔原始碼〕1：10-db.js loadGrades 吃子步帶 ltAt） */
  "test-hint-fail-refund-1217.js",   /* 12/17 PA022 提示棋引擎丟錯不扣今天的次數、庫存，也不記 hintmark、jPending.hint：07-legend.js jBattleHint 先看 hintInfo 有沒有次數，引擎算出來才 useHint；vm 跑 localDay、hintInfo、useHint、jBattleHint 原文（行為 6） */
  "test-gxd-daily-retry-1217.js",   /* 12/17 PA006 今日異象 2028-11-28、2033-07-31 擺不出騎兵陣：varengine.js dailySetup 改用 dailyGen，擺不出來才照固定順序換種子、換風格；vm 跑 src/varengine.js 原文，core.js 驗合法、前 3000 天跟 main 版只差那兩天，含改壞驗證（行為 3） */
  "test-gx-yuxiu-nodraw-1217.js",   /* 12/17 W479（PA008）玉宿・殘星局題池不抽古譜校錯「有救」題（紅方最好只能和）：vm 跑 07gx-galaxy.js gxCanjuPick，13～18 級各抽 400 輪（行為 2） */
  "test-book-illegal-cut-1217.js",   /* 12/17 W480（PA013）棋譜庫有不合規則的一步：local.js dbItem 讀出時 cutBad 停在那一步、寫註解；真的 core.js fullItem＋data/canju.json 盤查列的 6 盤實跑（行為 3；〔原始碼〕1） */
  "test-jh-wind-min-moves-1217.js",   /* 12/17 W346（PA051）十州順風：掌門盤不到 10 手就認輸不送順風禮；vm 載入 osc-core＋風向標，假天氣、假 addXP（行為 2；〔原始碼〕1；改壞 1） */
  "test-lsn-check-why-1217.js",   /* 12/17 W346（PA085）主題解題走錯但有將軍的說明：墊到中間才說擋住、炮架走開說少了炮架；vm 跑 07z7-lesson.js lsnCheckWhy＋真的 core.js（行為 2；改壞 1） */
  "test-jh-screen-mate-full-1217.js",   /* 12/17 W346（PA033）雙馬守中宮走滿 10 步（含寬限期）那一步將死照守住結算：vm 跑 07z9c-screen.js journeyGameEnd 包裝（行為 3；改壞 1） */
  "test-ship-game-once-1217.js",   /* 12/17 W346（PA091）同桌對弈同一盤再進頁不重複算歷練盤數：vm 跑 07f-ship.js shipGameDone（行為 2；改壞 1） */
  "test-blind-new-game-1217.js",   /* 12/17 W346（PA081）盲棋按「＋ 新局」再開一盤盲棋，不跳練功房選單：vm 跑 08b-cpugame.js newSheet（行為 3；改壞 1） */
  "test-legend-guide-1217.js",   /* 12/17 W498（PA086）第一集第 17 回「指導棋」前 20 回合不准將死、吃子不超過 6 顆，贏了還要覆盤指出對手錯的那一步：07-legend.js journeyGameEnd 讀 rule.noMateWithin／maxCaptures、新增 review 步驟 lvReview、LV_FIX1 載入時補資料；vm 跑原文、真資料（行為 9） */
  "test-legend-jia-puzzle-1217.js",   /* 12/17 W478（PA007）第一集第 30 回第 2 步玩家執黑：LV_FIX1.h30 把紅方試殺放進 auto、玩家走黑方的解，puzzle() 亮出自動走的那一手；vm 跑 jLevel 的 puzzle() 原文、真資料（行為 4） */
  "test-undo-free-per-game-1218.js",   /* 12/18 W346（PA044）航行難度的免費悔棋每一盤各記各的，切到別盤再回來不會又滿：vm 跑 07f-ship.js undoFreeLeft／undoFreeUse（行為 2；改壞 1） */
  "test-zgx-record-rkdrop-1218.js",   /* 12/18 W346（PA029、PA060）掌櫃真功夫戰績另記 record.zgx；晉級賽 /play/state 帶 rk，掉寶照段位算：真的 local.js＋07-legend.js undoDrop（行為 3；改壞 1） */
  "test-canju-hint-box-resume-1218.js",   /* 12/18 W346（PA034）一盞茶花提示棋亮過的藍框，接續同一題時亮回來：vm 跑 07c-canju.js rebuild 與還原那一句（行為 2；改壞 1） */
  "test-osc-bad-help-1218.js",   /* 12/18 W346（PA057）開局門派上課走了吃虧著、反駁線播完後按提示／示範：先退回這一步再給提示或示範，不再按了沒反應；vm 跑 07z7-lesson.js＋07z9-school.js oscPlay 原文、真的 data/opening-school/central.json（行為 2；改壞 1） */
  "test-gc-siege-hard-1218.js",   /* 12/18 W346（PA065）星門圍城用難度「難」打贏的關也算 Game Center 成就進度：07gc-native.js gcnSiege 數 gsv.c 或 gsv.h 的勝場；vm 跑原文（行為 3；改壞 1） */
  "test-gxd-free-keep-1218.js",   /* 12/18 W346（PA074）自由擺陣下到一半、改選難度再開戰後選「繼續那一盤」或「取消」，結算視窗照實際那一盤寫難度、電腦陣名：07gxd-daily.js gxdFreeStart 開了新的一盤才把這一盤的 m、opp 記在 gxdFree.g[journey]，gxdResultModal／gxdAgain 用 gxdFreeOf 讀；真的 local.js＋05b、07-legend、07gxd 原文（行為 4；改壞 1） */
  "test-maze-gong-layers-1218.js",   /* 12/18 W346（PA054、PA100）地底迷宮掌門提示的門派貢獻照各層加總；換過提示的那點被拖回時不丟回箱子：vm 跑 07z9m-maze.js 帳務函式（行為 4；改壞 1） */
  "test-zm-wind-resume-1218.js",   /* 12/18 W346（PA058）掌門盤接回同一盤時順風照開局那一刻算：vm 跑 07z9-school.js zmStart／zmCurOpen 與 07z9b 包裝（行為 2；改壞 1） */
  "test-park-adj-1218.js",   /* 12/18 W346（PA067）園子路人照輸贏微調難度真的會動：07-legend.js journeyGameEnd 在 jPending 檢查之前照 journey 調 parkAdj（贏 +1 最多 +2、輸 −1 最少 −2、同一盤只調一次）；vm 跑 parkLv、jStart、journeyGameEnd 原文（行為 2；改壞 1） */
  "test-canju-stale-anim-1218.js",   /* 12/18 W346（PA094）一盞茶解題頁反駁動畫還在播時返回又點回同一題，舊頁的動畫停下、不再改新頁的說明和動作列：07c-canju.js CanjuPlay 記頁號（v.cjPg），here() 比頁號，anim 每一步看 here()；vm 跑原文＋真的 core.js（行為 3；改壞 1） */
  "test-lv-blind-peek-1218.js",   /* 12/18 W346（PA089）章回盲棋關有偷看（照資料 peek，沒寫 3 次）、擺盤藏起來，三星 noPeek 照這一盤有沒有偷看判：08b-cpugame.js blindNow／peekMax、07-legend.js lvp.peek、journeyGameEnd 記 fs.pk、b2StarOk；vm 跑原文＋真的 park-legend 資料（行為 4；改壞 1） */
  "test-mygames-pvp-side-1218.js",   /* 12/18 W346（PA031）我的開局、錯棋重練認得改名前、伺服器補回的線上對局：vm 跑 04-stats.js myGames／pvpMySide（行為 1；改壞 1） */
  "test-watch-view-newgame-1218.js",   /* 12/18 W346（PA105）線上觀戰換了一盤就回到看最新：vm 跑 09b-preload.js render 開頭（行為 1；改壞 1） */
  "test-net-result-revoked-1218.js",   /* 12/18 W346（PA106）超時判決撤銷後，真人對局拿掉先前存的那一筆、下完再存：真的 local.js＋假 XQNet（行為 1；改壞 1） */
  "test-yinguo-quiz-end-1218.js",   /* 12/18 W346（PA041 B 半）因果錄的測驗、猜著法照做完時間（end）判斷是不是今天：vm 跑 07yzy-yinguo.js YG_TASKS、03-home-quiz 記 end（行為 3；改壞 1） */
  "test-net-invite-tc-1218.js",   /* 12/18 W346（PA093）線上邀請開局照邀請送出時講好的時制，不是接受那一刻：net-harness 跑真的 src/net.js（行為 1；改壞 1） */
  "test-teacard-handicap-1218.js",   /* 12/18 W346（PA037）借勢帖照譜小卡：起始局面不是標準開局（懸賞讓子、掌門少子）就不出：vm 跑 07sfz-teacard.js twcInfo，資料用真的（行為 1；改壞 1） */
  "test-gsv-diff-ask-1218.js",   /* 12/18 W346（PA049）星門圍城同一關下到一半、改選別的難度或按了借將再出戰：先問接著下原本那盤（寫出原本難度）還是照新選的重開，取消不吃掉回航記號；vm 跑 07bhg gsvStart／gsvAsk、07-legend jStart、07sgbr 原文（行為 6；改壞 1） */
  "test-drift-ask-1218.js",   /* 12/18 W346（PA050）星槎偏航按接受打星門圍城、手上有沒下完的盤：先問繼續那一盤／放棄開新的／取消，取消＝照常回星槎停靠；vm 跑 07bhg gsvStart、07sg2 sg2Drift、07-legend jStart、07bh bhReturn 原文（行為 5；改壞 1） */
  "test-drift-gxt-return-1218.js",   /* 12/18 W346（PA052）偏航那盤中途去過觀星臺（gxtFrom）打完按星槎回航：照常回星槎出停靠封面；真的從觀星臺來的盤回觀星臺時欠著的停靠留給 bhDockLate；vm 跑 07bh、07gxt、07sg2 原文（行為 3；改壞 1） */
  "test-duet-undo-relay-timer-1218.js",   /* 12/18 W346（PA090）兩手一方讀 st.undo 出悔棋鈕、接香讀 st.timer 點香：vm 跑 07-legend.js jStepsB2 的 duet、relay（行為 2；改壞 1） */
  "test-lv-draw-limit-1218.js",   /* 12/18 W346（PA080）石桌往事 goal＝draw 下滿步數就判和過關（跟 survive 一樣）、吐司英文：vm 跑 07-legend.js lvWatch（行為 3；改壞 1） */
  "test-sg2-spawn-selfchk-1218.js",   /* 12/18 W346（PA025）星門圍城第二期星門落子不能讓黑方自己被將（卒落成紅炮的炮架）：被將就晚一回合、晚滿 3 回合不來；vm 跑 07bhg＋07sg2 spawn 原文（行為 3；改壞 1） */
  "test-sg2-pv-cq-1218.js",   /* 12/18 W346（PA082）星門圍城第二期攻擊預覽 pv 跟 play 同一套加攻：天賦長驅（俥直走 3 格以上 +6）也算，預覽扣的跟實際一樣；vm 跑 07bhg＋07sg2 pv、play 原文（行為 3；改壞 1） */
  "test-sg2-fall-notake-1218.js",   /* 12/18 W346（PA083）星門圍城第二期星樞星落不選這回合受煙幕護耳保護（ctl.noTake）的子：中、難都改打別顆，沒保護照常；vm 跑 07bhg＋07sg2 cast lei5、play、enemySkill 原文（行為 3；改壞 1） */
  "test-sg2-hurt-skill-1218.js",   /* 12/18 W346（PA084）星門圍城第二期招式傷害（hit，星樞星落）也記進 td.hurt：紅方上一回合被星落扣體力，盾陣回靈放得出來；vm 跑 07bhg＋07sg2 play、enemySkill、roundEnd、why、cast 原文（行為 2；改壞 1） */
  "test-net-mutual-invite-1218.js",   /* 12/18 W346（PA092）雙方互邀都按接受開成一盤（代號小的算數）、不跳撤回：net-harness 跑真的 src/net.js（行為 2；改壞 1） */
  "test-var-perp-avoid-1218.js",   /* 12/18 W346（PA098）備用棋手 Magellan 落後時不再長將到被判負（local.js 照裁判試走、varengine bestMove avoid 避開）：真的 core＋local＋varengine（行為 2；改壞 local、varengine 各紅） */
  "test-yinguo-dq-dawn-1218.js",   /* 12/18 W346（PA041 A 半）因果錄每日同題：凌晨 0～4 點解的新題 4 點後照算、昨天那題凌晨照算；原文取 07yzy＋07dq，Date 照臺灣時間（行為 3；改壞 1） */
  "test-lv-rewind-1218.js",   /* 12/18 W497 剩下的（PA079）第 35 回第一百盤用車馬將死：提示後從三步前重下（jRedo 開法、限步扣已走步數）；沒紀錄照舊回關卡；vm 跑 07-legend 原文（行為 3；改壞 1） */
  "test-sg2-why-path-1218.js",   /* 12/18（#795 預驗發現）星門圍城第二期兩步招第二步沒目標時 why 說不能用（tgPath）；vm 跑 07bhg＋07sg2 第 4 關局面（行為 2；改壞 1） */
  "test-gc-siege-text-1218.js",   /* 12/18 W346（PA065 說明那半，開發者選單選改說明）Game Center 成就「星門入侵」「俥路調度」說明改列選關畫面上那 6 關的名稱；vm 跑 07bhg＋07sg2 算名稱比對（行為 1；改壞 1） */
  "test-rep-warn-route-1218.js",   /* 12/18 W346（PA026）長將方每圈換路線回到同一局面時也先預警：repetitionWarning 補看眼前每個合法著法、交給同一個 judgeState 判，判我輸才預警；core 用 xiangqi-referee.js 現場組（行為 5；改壞 1） */
  "test-gx-shuffle-fair-1218.js",   /* 12/18 W346（PA009）勾陳・亂陣局排法不讓任一方第一步白吃子：gxShuffleOk 用 core 走法產生器算「最便宜的子輪流吃回」淨賺超過一兵就照同一個 rnd 重抽（最多 200 次，不行退回第一次）；core 現場組、vm 跑 07gx-galaxy 原文（行為 5；改壞 1） */
  "test-lv-fwbad-fx-1218.js",   /* 12/18（#814 預驗發現）關卡規定最後一將用兵、用俥將死時不放「絕殺・你贏了」：07-legend lvFwBad＋journeyGameEnd 記代號、08b 兩處先問、石桌往事結算改開「這一步沒過」；vm 跑 07-legend 原文（行為 2、原始碼 2；改壞 1） */
  "test-canju-wx-1219.js",   /* 12/19 W509（PA003 後半、PA004）名冊裡的題載入時改說明代碼 x、困斃題補「將死也算」：真的 canju-set，vm 跑 07c、07i18n（行為 3；改壞 1） */
  "test-home-gate-imgv-1216.js",   /* 12/16 #790 審查 A：vm 跑 07y-hubmap.js hbHomeGate 原文，首頁石桌過場圖帶 ?v=HM_IMGV，並過得了 park3d.js 原文的過場圖篩選（行為 3） */
  "test-home-art-toggle-1219.js",   /* 12/19 首頁畫風「目前／寫實」一鍵切換：vm 跑 07z hmDir／hmwSrc／hmArtBtn、07hmp hmpSrc、07y hbHomeGate、07gc gcnTermImg、05-settings 首頁畫風事件、07i18n 新字串；靜態掃 m/*.js、src/*.js 不准寫死首頁圖目錄；審查 B1 寫實入夜色調照開（07w7 sw7Fill）、朝代殘影／物件卡／夜景詩句刻意關閉，B2 sw.js 外觀快取收 homemap-real（行為 8、混合 3、原始碼 2；改壞 6 處＋hmDir＋設定頁＋sw7Fill＋sw.js＋cyPage） */
  "test-home-top-1222.js",   /* 12/22 首頁頂欄方案 A：vm 跑 07z6b hmaTexts／hmaPick／hmaFit／hmaSync；靜態查樣式與 m.html 順序；改壞驗證 */
  "test-home-menu-back-1222.js",   /* 12/22 W516 首頁選單、地圖的返回鍵：vm 跑 07z6b 全文、07z6 xqHomeNav／stmClose、07w xqPanelNav、00-util popstate 與 Android BACK_JS，配假的瀏覽紀錄；點外面只收選單、Esc、選單內兩顆鈕（行為 5、混合 1、原始碼 1；改壞 10） */
  "test-w521-cdn-img-retry-1223.js",   /* 12/23 W521 場景底圖破圖：vm 實跑 00-util 補抓段（<img>、SVG <image> 退回 CDN 帶 crossorigin、CDN 也失敗隔 3～60 秒再要、換圖不動它、原生 App 照舊）；行為 7（含改壞 4 處） */
  "test-w515-levels-1222.js",   /* 12/22 W515 難度重配：RLV 業4 以上寫死；業1～業3 擬人選步用假引擎驗漏看、貪吃、一步殺、送車逐級變好（行為 3，其中改壞 6） */
  "test-ios-sim-testroom-1220.js",   /* 12/20 iOS 模擬器版 App（UA 帶 XQSim/1）沒設 xq_netRoot 只進測試房：從 net.js 抽出強制測試房那一句在 vm 實跑，模擬器進測試房、實機和一般瀏覽器照舊、已設的房不被改；改壞（拿掉 XQSim）要回到正式大廳 */
  "test-home-real-fallback-1220.js",   /* 12/20（P3）寫實首頁圖載不到時只退那一張回同名原圖：vm 跑 00-util 圖片錯誤監聽、xqCdnRel 與 07z 寫實退回段、hmwFail 原文，先等 CDN、CDN 也失敗才換原圖並記住，原圖不插手、不動 homeArt（行為 4；改壞 1） */
  "test-art-real-642-1220.js",   /* 12/20 寫實開關擴到學習、對戰、大廳、渡口場景（642 張）：vm 跑 07ar 全文、07z hmDir／hmArtCur、00-util CDN 補抓監聽與 07x2 LM_IMG、07y hbCupSrc／hbGate、07sw scwKey／scwSrc、07f shpPage／shpPxHtml 原文，預設網址不變、寫實有的換 -real 沒有的不換、載不到先等 CDN 再退原圖並記住；靜態掃 m/*.js、src/*.js 組四個資料夾網址都經過 artReal（行為 4、原始碼 1；改壞 5） */
  "test-era-real-op2-1220.js",   /* 12/20 寫實開關接十二朝環景、五式遮篷、黑洞與《七星歸槎》第二段：vm 跑 park3d 的 pkRealSet～loadImg（假 Image）與 07bh 全文（假 DOM），目前畫風網址、畫布、遮篷與第二段原版不變、寫實讀 -real 與 story0-real、缺圖退原圖、第一段兩種畫風相同、bhxAfter 接續各分支；附九項改壞驗證（行為） */
  "test-salon13-real-1220.js",   /* 12/20 寫實開關接 Astra 十三棋席（經典站＋十二朝 3D 棋桌、棋盤及周邊，data/park3d-real/）：vm 跑 park3d.js 的 XQRealSalon 全段（假 Three、假載圖）與 useSalon、drawLocalBoard 判斷；目前畫風不建、寫實 13 站各讀 12 張、缺圖退原、排除巨盤／室內／橋上／星空／高對比／色弱／自選棋盤，附改壞驗證（行為 4、原始碼 1） */
  "test-salon-river-1220.js",   /* 12/20 寫實棋席的楚河漢界沿用平面各朝代字圖（RIVER_IMG）、字形（riverGlyphs），經典照原字樣：vm 跑 06-cpu.js parkRiver、park3d.js XQRealSalon.board（假畫布記座標）與 salonRiver、drawLocalBoard、翻面重畫；平面河界與目前畫風 drawBoard0 比 main 雜湊，附改壞驗證（行為 3、原始碼 2） */
  "test-op-cap-skip-1220.js",   /* 12/20 P3：第二段電影頂端說明字（.fm-cap／分頁版 .bx-cap）矮螢幕疊到右上略過鈕：從 07bh CSS 讀略過鈕底與說明字最小 top，568／640／667 高都要讓開（行為 2） */
  "test-classic-river-flip-1220.js",   /* 12/20 #842 驗收：經典站「跟著朝代」的 SVG 棋盤也走寫實棋盤（河界照平面翻面）：取 park3d drawLocalBoard 判斷實跑，自選風格、其他圖照舊（行為 2） */
  "test-chibi3d-1220.js",   /* 12/20 ASTRA-CHIBI-3D-2：赤壁 3D 軍議，真的 relay 跑棋局事件→周瑜、魯肅動作的順序、舞台出錯不擋棋、預設關、解碼器逐位元同交件版，含改壞驗證 */
  "test-textaudit-1220.js",   /* 12/20 全站文字盤查（一畫面 80 字內）：vm 跑 07i-codex cxCard 與 07i18n 純函式區，大百科短句、新句英文、典故棋理收折疊（行為 3；改壞 1） */
  "test-textaudit2-1221.js",   /* 12/21 全站文字盤查第二批：vm 跑 07v rdBookTop、07q chdChalHTML 與 07i18n 純函式區，珍品冊頂部與圖例、本命挑戰小字（含已經有了的英文）（行為） */
  "test-real-board-switch-1221.js",   /* 12/21 0453 模擬器 P0 破圖（3D 棋盤、棋面沿對角線黑一半）：vm 跑 park3d.js 的 C2D＋cv() 原文，一般、黑洞巨盤分段畫兩條路徑第一次取 2d 都帶 willReadFrequently:true，棋盤、棋面、木紋都走 cv（行為） */
  "test-rear12-1222.js",   /* 12/22 古戰場殿後 12 場：局面用 core.js 逐一驗合法（對臉、將軍、護送子第一步不會被吃），併卡、開放條件、步數設定用真的函式跑（行為 5、原始碼 2、改壞 1） */
  "test-p3-en-battle-1223.js",   /* 12/23 英文進度／結算句型、古戰場地圖卷分頁不蓋進度字與選中標記：真的翻譯函式和真的 bar()、pan() 用假版面跑（行為 8、原始碼 1、改壞 1） */
  "test-bot-bubble-1222.js",   /* 12/22 P3 小帥泡泡不蓋標題、字牌、按鈕：切出 bot3d.js 的 koScan～say 實跑，用 320 寬英文書齋牆實量座標逐站位、逐段捲動量，讓不開就收起、BOT.say 改用 toast、捲動中不量版面、有棋盤或對話框照舊、散步路線不穿過字牌（行為 6、原始碼 1；改壞 6） */
  "test-oldwv-seg-1224.js",   /* 12/24 挑戰電腦分頁鈕：舊 WebView 不認得 color-mix 時選中的分頁字色不等於底色、375 寬返回鈕字長時不折行（行為 2、原始碼 2；含改壞 3 處） */
  "test-panel-scroll-1224.js",   /* 12/24 iPad 橫向帳號面板空白（W526）：面板剛出現時設的捲動系統會漏掉，用假的系統捲動元件跑真的 xqSheet（行為 3、原始碼 1；含改壞 5 種） */
  "test-board-tex-1224.js",   /* 12/24 平面棋盤紋路不用 pattern（W525，Android 16 標題列沒畫出來）：真的 boardBG 逐風格跑、Android 棋盤獨立一層（行為 3；含改壞 4 種） */
  "test-jh-portrait-ld-1221.js",   /* 12/21 P3 十州棋館灰框：vm 跑 07z9b jhPortraits／jhWarm 原文（假 Image），組出牌旗立繪 HTML、onload／onerror 用假 img 實跑（行為 4、混合 1、原始碼 1；立繪 404 先讓 CDN 補抓） */
]);
/* 還沒逐項分類的檔（統計列為「待分類」）；新測試檔先放這裡，分好類再移到 CLASSIFIED */
const PENDING = new Set([]);
const KINDS = ["行為", "混合", "原始碼", "待分類"];

const listFiles = () => fs.readdirSync(DIR).filter(f => /^test-.*\.js$/.test(f) && !SKIP.has(f)).sort();
const classified = f => CLASSIFIED.has(f) && !PENDING.has(f);
/* 一項測試的類別：檔案還沒分類＝待分類；名稱開頭〔原始碼〕／〔混合〕；其餘＝行為 */
function kindOf(file, name) {
  if (!classified(file)) return "待分類";
  const n = String(name).trim();
  if (n.startsWith("〔原始碼〕")) return "原始碼";
  if (n.startsWith("〔混合〕")) return "混合";
  return "行為";
}
/* 實際跑一個檔：回傳 [{name, ok}]（只取最上層的測試；TAP 的 \# 與 \\ 還原） */
function runFile(file) {
  let out = "";
  try { out = cp.execFileSync(process.execPath, ["--test", "--test-reporter=tap", file], { cwd: DIR, encoding: "utf8", maxBuffer: 64e6 }) }
  catch (e) { out = (e.stdout || "") + "" }
  const res = [];
  for (const line of out.split(/\r?\n/)) {
    const m = /^(not ok|ok) \d+ - (.*)$/.exec(line);
    if (!m) continue;
    const name = m[2].replace(/\s+# (SKIP|TODO)\b.*$/i, "").replace(/\\#/g, "#").replace(/\\\\/g, "\\");
    const sk = /\s# SKIP\b\s*(.*)$/i.exec(m[2]);   /* 11/14：SKIP＝略過（TAP 裡是 ok，但沒有跑），另外統計、不算通過 */
    res.push({ name, ok: m[1] === "ok", todo: /\s# TODO\b/i.test(m[2]), skip: !!sk, why: sk ? sk[1].replace(/\\#/g, "#").replace(/\\\\/g, "\\") : undefined });   /* 第 17 輪 F3：todo＝還沒修的漏洞（預期失敗），另外統計 */
  }
  /* W69 流程盤點第 18 項（11/23）：檔裡一項 test() 都沒跑時，node --test 會把「這支檔本身」報成一項通過（名稱＝檔名），
     等於沒測試卻算 1 項通過；還原成 0 項，下面判失敗。載入就壞的檔是「not ok - 檔名」，照常算失敗 */
  if (res.length === 1 && res[0].ok && !res[0].skip && !res[0].todo && res[0].name === file) return [];
  return res;
}
/* 不跑測試：數 test( 呼叫處的名稱（第一段字面字串） */
function staticFile(file) {
  const s = fs.readFileSync(path.join(DIR, file), "utf8"), res = [];
  for (const m of s.matchAll(/(?:^|[^\w$.])(?:test|it)\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) res.push({ name: m[2], ok: null });
  return res;
}
/* 統計：{ files:[{file, items:[{name,ok,kind}], n:{行為:{all,pass},...}}], total:{...} } */
function tally(mode) {
  const z = () => Object.assign(Object.fromEntries(KINDS.map(k => [k, { all: 0, pass: 0, skip: 0 }])), { todo: { all: 0, xpass: 0 } });
  const total = z(), files = [];
  for (const file of listFiles()) {
    const t0 = Date.now();
    const items = (mode === "static" ? staticFile(file) : runFile(file)).map(x => ({ ...x, kind: kindOf(file, x.name) }));
    const n = z();
    for (const it of items) for (const o of [n, total]) { if (it.todo) { o.todo.all++; if (it.ok) o.todo.xpass++; continue } o[it.kind].all++; if (it.skip) o[it.kind].skip++; else if (it.ok) o[it.kind].pass++ }
    /* W189 第一步（11/27）：實際跑的時候記下這支檔花了幾毫秒（ms），只寫進 XQ_TALLY_OUT 的逐項結果，畫面輸出不變
       （驗證紀錄要跟 CI 重跑逐字比對，秒數每次不同，不能印出來）。下一步照這些秒數決定怎麼同時跑；判斷紅綠的規則都沒動 */
    files.push(mode === "static" ? { file, items, n } : { file, items, n, ms: Date.now() - t0 });
  }
  return { files, total };
}
module.exports = { kindOf, runFile, staticFile, tally, listFiles, CLASSIFIED, PENDING, KINDS, SKIP };

/* W69 後續（12/05）：「✖ 有測試沒過」那一行後面，逐支印沒過的是哪幾項、斷言訊息前幾行（tk-pool.js tapFailDetail 從 TAP 的 YAML 區塊取）。
   起因：CI 的 guard-base 兩次只看到 test-w158d-kid-xfer-1202.js 19/20，查不到是哪一項。只在有測試沒過時印；計數、結束代碼都不經過這裡 */
function failDetail(files, bad, tapOut, pool) {
  for (const file of bad) {
    const f = files.find(x => x.file === file); if (!f) continue;
    const det = pool.tapFailDetail(tapOut.get(file) || "");
    const fails = f.items.filter(x => !x.ok && !x.todo && !x.skip), xp = f.items.filter(x => x.ok && x.todo);
    console.log(`  ✖ ${file}：沒過 ${fails.length} 項` + (xp.length ? `、預期失敗卻通過 ${xp.length} 項` : ""));
    for (const it of fails) {
      console.log(`    not ok － ${it.name}`);
      const di = det.findIndex(x => x.name === it.name), d = di < 0 ? null : det.splice(di, 1)[0];   /* 同名的項目照順序一項配一段 */
      for (const line of d ? d.lines : []) console.log("      │ " + line);
    }
    for (const it of xp) console.log(`    預期失敗卻通過 － ${it.name}（漏洞可能修好了，要把 todo 改成一般測試）`);
  }
}

/* W189 第二步②（11/28）：直接執行時，實際跑（run）改成照核心數同時跑（tk-pool.js 的 runPool；同時跑幾支看 XQ_TEST_JOBS，設 1＝一支一支跑）。
   結果照 listFiles() 的順序排回；一支檔怎麼跑、TAP 怎麼解析跟 runFile 一樣（test-tk-pool-1128 拿 runFile 當標準答案比對）；
   有 XQ_CUP_KEY_DIR 時每支檔各用一個子資料夾。只數呼叫處（--static）照舊用 tally。下面印表、判紅綠的程式都沒動。 */
if (require.main === module && !process.env.NODE_TEST_CONTEXT) (async () => {
  const mode = process.argv.includes("--static") ? "static" : "run";
  const pool = mode === "run" ? require("./tk-pool.js") : null;
  const tapOut = new Map();   /* W69 後續（12/05）：有 not ok 的檔留下 TAP 原文，最後「有測試沒過」時印明細用；全過的檔不留，輸出也不變 */
  const { files, total } = mode === "run"
    ? await pool.runPool({ list: listFiles(), jobs: pool.testJobs(), run: (file, env) => pool.runFileAsync(file, env, DIR, process.stderr, (out) => { if (/^\s*not ok /m.test(out)) tapOut.set(file, out) }), kindOf, KINDS })
    : tally(mode);
  /* W60-A2 證據同次重產：verify-all.js 給了 XQ_TALLY_OUT 就把這一次的逐項結果存成 JSON（帶同一個執行編號 XQ_RUN_ID），
     make-evidence.js 只讀這份、不再自己重跑測試，所以 evidence.md、驗證紀錄、分類報表一定是同一次執行的結果 */
  if (mode === "run" && process.env.XQ_TALLY_OUT) {
    try { fs.writeFileSync(process.env.XQ_TALLY_OUT, JSON.stringify({ runId: process.env.XQ_RUN_ID || null, node: process.version, kinds: KINDS, files, total }) + "\n") }
    catch (e) { console.log("✖ 逐項結果寫不出來（XQ_TALLY_OUT）：" + e.message); process.exitCode = 1 }
  }
  const cell = o => mode === "static" ? String(o.all) : `${o.pass}/${o.all}` + (o.skip ? `（略過 ${o.skip}）` : "");   /* 略過的不算通過，另外標 */
  const head = mode === "static" ? "（只數呼叫處，沒有跑測試；迴圈產生的多項只算一次）" : "（實際跑過；格式＝通過／項數，略過的另外標、不算通過）";
  console.log("測試三類統計" + head);
  console.log(["檔案", ...KINDS].join("\t"));
  for (const f of files) console.log([f.file, ...KINDS.map(k => cell(f.n[k]))].join("\t"));
  console.log(["合計", ...KINDS.map(k => cell(total[k]))].join("\t"));
  const sum = KINDS.reduce((a, k) => a + total[k].all, 0);
  console.log(`\n交接單引用：行為 ${cell(total["行為"])}、混合 ${cell(total["混合"])}、原始碼比對 ${cell(total["原始碼"])}` +
    (total["待分類"].all ? `、待分類 ${cell(total["待分類"])}` : "") + `，共 ${sum} 項。`);
  const pend = files.filter(f => !classified(f.file)).map(f => f.file);
  if (pend.length) console.log("待分類的檔：" + pend.join("、"));
  if (mode === "run") {   /* 11/14：通過、失敗、略過、預期失敗四欄分開，總數不再把略過算成通過 */
    const sm = k => KINDS.reduce((a, x) => a + total[x][k], 0), P = sm("pass"), S = sm("skip");
    console.log(`四欄合計：通過 ${P}、失敗 ${sum - P - S}、略過 ${S}、預期失敗 ${total.todo.all}（其中預期失敗卻通過 ${total.todo.xpass}）；三類項數合計 ${sum}（含略過），預期失敗另計。`);
    const sk = files.flatMap(f => f.items.filter(x => x.skip && !x.todo).map(x => `  ﹣ ${f.file}：${x.name}${x.why ? "（" + x.why + "）" : ""}`));
    if (sk.length) console.log("略過的項目（這個環境跑不了、沒有執行，不算通過）：\n" + sk.join("\n"));
  }
  if (total.todo.all) console.log(`預期失敗（還沒修的漏洞，node:test todo；不算進上面三類）：${total.todo.all} 項，其中「預期失敗卻通過」${total.todo.xpass} 項（${files.filter(f => f.n.todo.all).map(f => f.file + " " + f.n.todo.all).join("、")}）`);
  console.log("說明：原始碼比對只證明程式碼存在，不證明功能會動；測試由開發用的 AI 撰寫，不等於第三方驗證。");
  /* 11/13：有任何一項沒過就回報失敗（結束代碼 1），source/run-tests.js、verify-all.js 才不會把沒過的當成通過 */
  /* W69 流程盤點第 18 項（11/23）：一項都沒跑出來的檔（0/0）也算沒過，不然 test() 被包進條件、整段註解掉，CI 照樣綠 */
  if (mode === "run") { const zero = files.filter(f => !f.items.length).map(f => f.file); if (zero.length) { console.log("✖ 測試檔一項都沒跑出來：" + zero.join("、") + "（如果那支檔只有一項、名稱剛好跟檔名一樣，跟「沒跑」分不出來，請把那一項改名）"); process.exitCode = 1 } }
  if (mode === "run") { const bad = files.filter(f => KINDS.some(k => f.n[k].pass + f.n[k].skip < f.n[k].all) || f.n.todo.xpass).map(f => f.file);   /* 預期失敗卻通過也算：漏洞可能修好了，要把 todo 改成一般測試 */ if (bad.length) { console.log("✖ 有測試沒過：" + bad.join("、")); process.exitCode = 1; failDetail(files, bad, tapOut, pool) } }
})().catch(e => { console.log("✖ testkinds.js 跑不完：" + (e && e.stack || e)); process.exitCode = 1 });
