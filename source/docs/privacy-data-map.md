# 象棋千秋 隱私資料總表（W50）

最後核對：2026 年 12 月 23 日（1-9 網頁版登入照 `07m6-acct.js` 改寫：看得到登入鈕時載入 Apple 元件、Google 改成整頁轉過去；其他沒動）。上一次：2026 年 12 月 23 日（W520：新增 1-10 棋社，照 `tools/xq-account/club.js`、`migrations/0001、0002`、`m/07clb-club.js` 寫，行號 12/23 對照 main 41bd3b54 重找過；1-9 的「不登入就完全不連」改正；不一致清單補第 17～20 列；第 4 節補棋社和帳號；其他各節沒有重新核對）。上一次：2026 年 12 月 5 日（W261：新增 1-9 帳號登入與雲端存檔，照 `m/07m6-acct.js`、`tools/xq-account/worker.js` 寫；前一次 12 月 4 日：接上 main `3cb5705f` 後重新核對 1-3 補送那段，內容沒變）。12 月 3 日（W335：1-3 補送那段與不一致清單第 16 列照程式改正；1-3 照 W226（#432）改：檢舉、刪除請求改經收件處，多一個存放位置「回條紀錄」；其他各節沒動）。上一次：2026 年 11 月 29 日，對照 main `388cf1f`（W232 合併後）的程式。

這份是開發用的總表：把 App 對外送出的每一種資料，照程式實際寫的整理成一張表，再拿去對齊三份對外文件：

- 隱私清單：`source/xiangqi-ios/native/ios/PrivacyInfo.xcprivacy`（正本）、`source/xiangqi-ios/ios/App/App/PrivacyInfo.xcprivacy`（Xcode 專案裡那份，兩份要逐位元一樣）。
- 隱私政策：`source/xiangqi-lab/src/privacy.html`（原始碼）與根目錄 `privacy.html`（發布時從原始碼複製，兩份要一樣）、`data/docs/privacy.md`（App 內「🔒 隱私與資料使用」；正本在 Windows 的 `xiangqi-db/art/docs`）。
- 商店填報：App Store Connect「App 隱私權」、Google Play「資料安全」。**倉庫裡沒有填報紀錄**（見第 4 節）。

只寫程式查得到的事；查不到的寫「查不到」。行號以上面那個提交為準，程式改了行號會跑掉，用括號裡的 grep 字樣重找。

適用三個平台：網頁版、Android（Capacitor）、iOS（Capacitor）跑的是同一份網頁程式（`source/xiangqi-db/m/*.js`、`source/xiangqi-lab/src/*.js`）。
「原生版」＝ Android 和 iOS：`xqNat()`（`m/00-util.js:12`）看 `window.XQ_NATIVE` 或 UA 裡的 `XQQianqiuApp/`，兩個平台的 `capacitor.config.json` 都加了這個 UA，所以下面寫「原生版預設關」的，Android 和 iOS 都一樣。

## 1. 資料總表

欄位：送什麼｜送到哪｜什麼時候｜預設｜能不能關｜其他玩家看不看得到｜程式位置。

### 1-1 線上大廳（MQTT over WebSocket）

連線：主伺服器 EMQX Serverless（新加坡，`*.ala.asia-southeast1.emqxsl.com:8084/mqtt`），連不上改走開發者的 Cloudflare Worker 轉送（`xq-lobby-v6.preview-w36.workers.dev`）。`src/net.js:26`、`:32`（grep `const MQ=`、`const URLS=`）。
App 裡放的是公開的低權限帳號，訊息沒有端對端加密；連線的 clientId 是「xq＋裝置代號前 12 碼＋亂數」（`net.js:296`），所以伺服器看得到裝置代號和 IP。
開 App 就連；兒童模式或家長關掉線上大廳時開 App 不連（`m/02-shell.js:556-557`，grep `NET_KIDOFF`）。
送出意見回饋、檢舉、刪除請求時也不連：送表單成功後會呼叫 `XQNet.bell()`（`m/05-settings.js:523-524`），bell、putRetained、qSub 沒連線時會 `want=true;connect()`，但 `connect()` 每次先問 `window.XQ_NETOFF`（`m/07m5-family.js` 掛上的 `fmNetOff`），兒童模式或家長關大廳時不連、`want` 歸零（`net.js` 的 `netOff()`，W242／#296，11/29 合進 main）。W242 以前會連上並保持到 App 關掉（期間公開上線狀態與戰績、可能自動回絕配對邀請），iMac Claude 1 驗收 #294 時指出。

兒童模式的「換手機」例外（W158②＋W242，12/2）：家長答對確認題後產生轉移碼，走 `net.js` 的 `xfOpen`（XFPASS 區段）另開一條窄連線，`connect()` 照舊不連。這條沒有遺囑、客戶端代號是亂數（不帶玩家編號），只准發布 `x/<這組碼的 id>/…`、訂閱它的 `m`；許可由 `m/05b-save.js` 的 `xf4PassOk` 給（上傳最多 3 分鐘，傳完就斷；之後只能讀說明、送空的清掉，開 App 時只替家長確認過、`xq_xfOut` 有 `pg:1` 的那一筆做，到期限後 24 小時為止）。伺服器仍看得到 IP。兒童模式下輸入轉移碼不連線。

| 項目 | 送什麼 | 什麼時候 | 預設 | 能不能關 | 其他玩家看得到 | 程式位置 |
|---|---|---|---|---|---|---|
| 上線狀態 `u/<代號>`（保留訊息） | 裝置代號、大廳名字（新玩家預設是系統稱號）、狀態（閒置／找人／下棋／觀戰）、正在看的對局代號、積分、慣用時制、勝負和、裝置種類（iPhone／iPad／Android／Windows／Mac）、**城市**、小帥外觀、稱號、簽章公開金鑰 | 連上、狀態有變時；另外每 30 分鐘補一次 | 連線就送 | 兒童模式、家長關大廳、停權時不送（並清掉） | **看得到**（公開大廳名單） | `net.js:257-261`（grep `function presence`） |
| 城市 | 玩家在設定「隱私」下拉選單**自己選**的城市名（台灣縣市等清單） | 跟上線狀態一起 | **空白＝不顯示**（`store myCity` 預設 `""`）；用系統稱號當名字時也不送（`!titled()`） | 隨時改回空白 | **看得到** | 來源 `m/00-util.js:99-101`（grep `fetchCity`）；寫入 `m/05-settings.js:457`（grep `myCityS`）；選單 `m/07x4-lobbysafe.js:454`。11/9 起不再用 IP 查城市（註解在 `00-util.js:100`） |
| 戰績摘要 `h/<代號>`（保留） | 代號、名字、最近 30 盤（對局代號、對手名字和代號、勝負、原因、手數、時間）、戰力五角形和天賦摘要 | 每盤線上對局結束 | 連線就送 | 同上 | **看得到**（點名字看戰績） | `net.js:248`（grep `` ${ROOT}/h/ ``） |
| 邀請、接受、婉拒 `i/<對方代號>` | 自己的代號、名字、積分、時制、棋規、公開金鑰、簽名 | 按邀請／回覆時 | — | 不邀請就不送 | 對方看得到 | `net.js:588`（grep `function iSend`）、`:346`、`:353` |
| 對局狀態 `g/<對局>/s`（保留） | 雙方代號和名字、棋步、棋鐘、結果、簽名 | 每走一步 | — | — | **看得到**（觀戰） | `net.js:947`（grep `function pubGame`） |
| 表情、快捷語 `g/<對局>/e` | 快捷語或表情代號、代號、名字 | 按快捷語時 | — | 不按就不送；只能用內建快捷語 | 對局雙方和觀眾 | `net.js:1068-1069` |
| 千秋盃報名 `cup/req` | 代號、名字、積分、公開金鑰、簽名 | 報名／取消／報到 | — | 不報名就不送 | 報名名單公開 | `net.js:1013-1014`（grep `cupReq(t)`） |
| 殘篇閣（合作殘譜）`q/…` | 代號、名字、偏好、邀請、棋局狀態、暗語 | 進殘篇閣配對時 | — | 不進就不送 | 配對的對方 | `m/07q2-coop.js:110-185` |
| 換手機 `x…`（保留，加密） | 整份存檔和棋譜庫，用 10 碼轉移碼 AES-GCM 加密後分段 | 玩家按「🎒 換手機」產生轉移碼 | — | 不產生就不送；30 分鐘失效、收到或作廢就刪 | 看不到內容（加密） | `m/05b-save.js:239-274`（grep `xf2Put`）、`m/05-settings.js:30-36` |
| 回饋提醒 `fb` | 回饋類型、有沒有附圖、身分（玩家／開發者）、時間；**不含內容** | 意見回饋、檢舉、刪除請求送出成功後 | — | 不送（沒連線就不連；W242 修正，見上） | 看不到（只有開發者監看程式訂閱） | `net.js:1067`（grep `bell(o)`） |
| 刪資料時清伺服器 | 送空的保留訊息清掉 `u/`、`h/` | 刪除本機資料、申請刪除伺服器資料時 | — | — | — | `net.js:1058`（grep `forget()`） |

### 1-2 匿名統計（經大廳伺服器送到開發者電腦，主題 `irt`）

全部走 `XQNet.shareIRT` → `net.js:998`、`:254`（grep `function flushIRT`），排隊最多 20 筆；家長關大廳、兒童模式、停權時不送不排隊（`net.js:250-252`、`m/07m5-family.js:78`）。
預設值：網頁版開；**原生版全新安裝關**、原生版 11/17 以前就有存檔的照舊開（`m/05b-save.js:723-728`，grep `anonNatDefault`）。開發者電腦的收件程式：`source/xiangqi-lab/tools/collect-anon.js`。

| 項目 | 送什麼 | 開關（store 鍵） | 程式位置 |
|---|---|---|---|
| 📍 卡關訊號 `t:"stk"` | 每次開 App 換一組亂數、走過的頁和秒數、卡住訊號、版本、裝置類型 | `stkOff` | `m/05b-save.js:667`、`:685` |
| 📊 對局評分 `t:"cpu"` | 每步評分與評語、總分、電腦級數、勝負、手數、提示悔棋次數、段位積分、版本、裝置類型、匿名碼（同一支手機固定） | `cpuAnonOff` | `m/05b-save.js:716`、`:738` |
| 📈 學習進度：作答 `t:"rd"`／殘局 `t:"cj"`／測驗 | 題號、對錯、提示層數、秒數、能力估計值、匿名碼 | `learnAnonOff` | `m/03-home-quiz.js:134`、`:199`；`m/04-stats.js:643`；`m/07c-canju.js:292` |
| 📈 學習進度：成長曲線 `t:"tal"` | 段位、練習量、每步準確度、對手級數、匿名碼；最多每兩天一次 | `learnAnonOff` | `m/04-stats.js:783` |
| 📈 學習進度：新手流程 `t:"fun"` | 安裝碼（另一組亂數）、新手每一步秒數、版本、裝置類型 | `learnAnonOff` | `m/05b-save.js:602` |
| 🩺 匿名健康摘要 `t:"hlt"` | 錯誤次數、最多 5 筆錯誤訊息（前 80 字，名字、代號、網址遮掉）、檔名行號、卡頓、啟動時間中位數、載入失敗數、版本、裝置類型；沒有任何編號 | `teleOptIn`，**三平台都預設關**；關掉學習進度時也不送 | `m/05d-telemetry.js:15-39` |

其他玩家看不到：`irt` 主題 App 不訂閱，只有開發者的收件程式收。

### 1-3 Google 表單（意見回饋、玩家登記、檢舉、刪除請求共用一張表）

送到：`docs.google.com/forms/…/formResponse`（grep `FEEDBACK_FORM`）。
- 意見回饋、玩家登記：直接送表單，用 `sendBeacon`，失敗改 `fetch no-cors`。
- 🚩 檢舉、🗑 刪除請求（帶 R-／D- 編號；W226，12/03 起）：改用一般 CORS `fetch` 送到開發者的收件處 `script.google.com/macros/s/…/exec`（grep `RCPT_URL`、`rcptPost`），欄位跟表單一樣，**多帶一格編號 `rid`**。收件處是開發者帳號下的 Apps Script，轉送同一張表單，表單回 200 才回 `{ok:true,no:編號}`；手機拿到回條、編號對得上才標「已送出」，沒拿到就排隊補送。收件處**另外存**：同一份試算表的「回條紀錄」分頁（只有編號、收件時間、表單回應碼，給補送去重），以及 Apps Script 快取裡的裝置代號計數（同一台裝置一小時最多 30 筆，1 小時後自動消失）。收件程式只為去重和限流讀自己的回條紀錄、計數，不讀表單答案，也不回傳任何表單答案或試算表內容；程式放在開發者本機、不進公開倉庫（裡面有試算表代號）。
- 沒網路、逾時（20 秒）或沒送成先排在手機（`fbQueue`）之後補送；補送遇到連線錯誤就停、這一輪不再往下送，失敗的那一筆排到佇列最後（不會一直擋在最前面）；收件處回「太多了」（一小時 30 筆上限）也停這一輪、那筆留在原位；收件處回其他錯誤內容的那筆留在佇列、接著送下一筆（grep `fbqNetErr`、`limit`；W335）。收件處回非 2xx 時就算內容寫 ok 也不算送出，照編號去重，重送不會變兩筆。存進開發者的 Google 試算表；保留期限的清理程式 `source/xiangqi-lab/tools/sheet-retention.gs`：表單回應那一頁照原規則清空，「回條紀錄」分頁（只有編號、收件時間、回應碼，不含裝置代號或內容）收件後一年整列刪除（`RET_RECEIPT_DAYS`，跟 `RET_APPLY` 同一個開關）；限流用的每小時筆數放在 Apps Script 暫存區，1 小時自動消失。
表單欄位：類型、內容、聯絡方式、裝置代號、名字、段位、版本、裝置、頁面、圖片、身分。`feedbackInfo()`（`:514-516`）自動帶的「裝置」是「裝置種類・原生 App／主畫面 App／瀏覽器・畫面寬×高」。

| 項目 | 送什麼 | 什麼時候 | 預設 | 能不能關 | 其他玩家 | 程式位置 |
|---|---|---|---|---|---|---|
| 💬 意見回饋 | 玩家寫的內容；**選填**的截圖或拍照（最多 4 張，縮成 JPEG）；**選填**的文字檔附件（程式碼、紀錄檔等，內容接在回饋後面）；**選填**的「聯絡方式」（自由輸入 80 字，提示字是「例如 LINE ID，方便回覆你」）；加上 `feedbackInfo()` 全部 | 玩家按送出 | — | 不送就沒有 | 看不到 | `m/05-settings.js:590-622`（附件 grep `📎 附件`；聯絡 grep `id="fc"`） |
| 👤 玩家登記 | `feedbackInfo()`（代號、名字、段位戰績、版本、裝置；**頁面不帶**，`reportPlayer` 裡 `i.page=""`）、使用時間摘要（總時間和最常待的三處）、**🔑 驗證碼**（手機裡隨機祕密值的 SHA-256 前 16 碼，給刪除請求核對本人用） | 名字或段位有變、超過 7 天、或超過一天又多用 30 分鐘 | **原生版關**（`repOff` 預設＝`setNat()`）、網頁版開 | 設定「📨 送出玩家登記給開發者」；家長關大廳不送 | 看不到 | `m/05-settings.js:635-638`（grep `function reportPlayer`）；驗證碼 `:474-476` |
| 🚩 檢舉 | 檢舉編號、對方名字和代號、原因、補充說明、在哪裡、時間、**對方的段位積分、城市、裝置種類**（從大廳公開資料抓）、對方最近 5 句快捷語、有沒有同時封鎖；加上檢舉人的 `feedbackInfo()` | 按送出 | — | — | 被檢舉的人看不到是誰檢舉 | `m/07x4-lobbysafe.js:115-124` |
| 🗑 刪除請求 | 請求編號、裝置代號、版本、身分、**本人證明**（祕密值本身） | 玩家按「申請刪除我在伺服器上的資料」 | — | — | 看不到 | `m/05-settings.js:474-491`（grep `srvDelRec`） |
| 兒童模式 | 意見回饋只送文字、版本、裝置類型；代號、名字、段位、聯絡、圖、頁面清空（檢舉、刪除請求照原樣） | — | — | — | — | `m/07m5-family.js:74` |

### 1-4 下載公開檔案（只下載、不帶玩家資料）

| 項目 | 送到 | 什麼時候 | 兒童模式／家長關大廳 | 程式位置 |
|---|---|---|---|---|
| 功能開關清單 `flags.json` | `raw.githubusercontent.com`（main 分支） | 開 App、從背景切回（一分鐘內不重複） | 照樣下載 | `m/00f-flags.js:17`、`:42` |
| 停權名單 `banlist.json` | 網頁：本站；原生：GitHub Pages | 進線上大廳／千秋盃／觀戰，每次開 App 一次 | 不下載 | `m/07x4-lobbysafe.js:38`；原生改向 `source/xiangqi-ios/src/native-bridge.js:104-105` |
| 修正清單 `fixes.json` | 網頁：本站；原生：Cloudflare Pages（`xiangqi-cdn.pages.dev`），抓不到用安裝包 | 送過回饋的開 App 時一次；沒送過的打開意見回饋時；設定「修正紀錄」手動打開時 | 開 App 自動那次不下載；手動打開「修正紀錄」時程式沒有擋（兒童模式下這顆按鈕看不看得到沒查） | 下載函式 `m/05-settings.js:555`（grep `async function myFixes`），呼叫處 `:561`（`fixHistory`）、`:562`（`checkFixes`）、`m/07s3-feedback.js:283`；觸發 `m/07x4-lobbysafe.js:90`、`m/07s3-feedback.js:327`；原生改向 `native-bridge.js:107-109` |
| 網站、圖片、音樂、引擎 | 網頁：GitHub Pages＋Cloudflare Pages（`sw.js:15`、`:29`）；iOS：全在安裝包，缺 `data/` 檔才向 Cloudflare 補抓（`native-bridge.js:110-118`，`engine/` 不補）；Android 封測小包：用到才從 Cloudflare 下載 | 用到時 | 照樣 | 見左 |

### 1-5 問小帥（玩家打字查詢，直接從玩家手機送到第三方）

| 項目 | 送什麼 | 送到 | 兒童模式 | 程式位置 |
|---|---|---|---|---|
| 天氣 | 地名；沒說地名用設定裡選的城市（沒選就不查） | `geocoding-api.open-meteo.com`、`api.open-meteo.com` | 不查 | `m/09-askbot.js:211-216` |
| 百科 | 玩家打的問題 | `zh.wikipedia.org` | 不查 | `m/09-askbot.js:243-244`、`:269-270` |
| Google AI／Gemini 按鈕 | — | **不會送**：`ASK_EXT_AI_WEB=false`，原生版也一律關 | — | `m/09-askbot.js:290-291` |

### 1-6 手機本機、交給系統的（App 不送到我們的伺服器）

| 項目 | 去哪裡 | 程式位置 |
|---|---|---|
| 🎤 聲控走棋 | 系統語音辨識（iOS：Apple；網頁 Chrome、Android：Google），App 只拿辨識文字 | `source/xiangqi-ios/native/ios/XQSpeechPlugin.swift`；Info.plist `NSMicrophoneUsageDescription`、`NSSpeechRecognitionUsageDescription` |
| 相機 | 只在意見回饋附圖選「拍照」；照片隨回饋送出（歸在 1-3） | Info.plist `NSCameraUsageDescription` |
| 存圖到相簿 | 只寫入，不讀 | Info.plist `NSPhotoLibraryAddUsageDescription` |
| 分享成績、存檔、週報圖 | 系統分享面板，玩家自己決定給誰 | `native-bridge.js` 第 5 點 |
| Game Center、桌面小工具、每日提醒 | Apple Game Center／本機 App Group／本機通知（只有 `--gc-widget` 建置才有前兩項） | `native/ios/XQGameCenterPlugin.swift`、`XQWidgetDataPlugin.swift` |
| 本機使用與健康紀錄 | 只存在手機；玩家自己複製、匯出 | `m/05c-health.js` |

### 1-7 開發者才用得到的（一般玩家碰不到）

| 項目 | 說明 | 程式位置 |
|---|---|---|
| 連到開發者的電腦 | 掃電腦上的 QR（`#connect=…&k=…`）後，向 `*.trycloudflare.com` 送請求，標頭帶裝置代號和名字；網址換了會查 `ntfy.sh` 的祕密頻道。設定裡的入口只在開發者模式（`DEVMODE()`），原生版開發者模式一律關（`m/02-shell.js:583`） | `src/local.js:808-848`；入口 `m/05-settings.js:356` |
| 意見回饋管理頁 | 開 Apps Script 網頁；原生版一律擋 | `m/02-shell.js:161`、`:603-604` |
| 重置指令 `ctl` | 開發者簽名的指令 | `m/05-settings.js:450`、`net.js:1004` |

### 1-8 「電話號碼」查證

- **程式裡沒有電話欄位**：全部程式只有意見回饋的「聯絡方式（選填）」一格自由輸入（`m/05-settings.js:596`，`maxlength="80"`，提示字只寫「例如 LINE ID」）。App 不讀通訊錄、不問電話。
- **它是從哪裡冒出來的**：
  1. 隱私清單 `PrivacyInfo.xcprivacy:65` 宣告了 `NSPrivacyCollectedDataTypePhoneNumber`。檔頭註解說依據是 `xiangqi-ios/appstore/app-privacy.md`（**不在公開倉庫**，只在開發者電腦），那份 App 隱私權填答草稿的表格寫「聯絡資訊 → 電話號碼 ✔：同上（聯絡方式可能填電話）」，也就是因為「聯絡方式」自由輸入、玩家可能自己填電話，保守起見勾了。
  2. 隱私政策 `privacy.md`（第 6 項）、`privacy.html` 在 11/25 補了「聯絡方式（選填，例如 LINE ID、Email 或電話）」（privacy.md 最後核對那行寫「11 月 25 日補…聯絡方式可填電話」）。
- 結論：不是程式蒐集電話，是「自由輸入欄可能被填電話」的保守申報。要不要留，見第 3 節 D2。

### 1-9 帳號登入與雲端存檔（W261，玩家選擇登入才有）

送到開發者的 Cloudflare Worker `xq-account.preview-w36.workers.dev`（`m/07m6-acct.js` 的 `XQ_ACCT_URL`；原始碼 `source/xiangqi-lab/tools/xq-account/worker.js`），存在 Cloudflare R2（`wrangler.toml` 的 `SAVES`）。不登入就不送帳號和存檔；W520 起，沒登入的人打開線上大廳會匿名問一次棋社開了沒（1-10）。

| 項目 | 送什麼 | 什麼時候 | 預設 | 能不能關 | 其他玩家 | 程式位置 |
|---|---|---|---|---|---|---|
| 登入 `POST /v1/login` | Apple 或 Google 的 id_token（伺服器只取 `sub`。Apple 不帶 scope，不申請名字和 email。Google 分平台：Android 只要 `openid`（`XQAuthPlugin.java:84`）；iPhone 這一期沒有 Google 登入（`XQAuthPlugin.swift:9`）；網頁版只要 `openid`，按了才整頁轉到 Google、不載入 Google 元件（`acctWebGo`）；Apple 的元件在登入鈕看得到時就先載入，還沒按，Apple 就看得到 IP（`acctPrepSeen`）；Google 交回的 id_token 照它的做法會附上 email 和名字——**Worker 只取 `sub`，email、名字不用、不存**（`worker.js:4`）。privacy.html「帳號與雲端存檔」同樣寫法）、原始 nonce、平台（web／ios／android）；Apple 另帶一次性授權碼 | 玩家按「用 Apple／Google 登入」 | 沒登入 | 不登入就不送 | 看不到 | `07m6-acct.js:99`（grep `/v1/login`）、`worker.js:181` |
| 帳號紀錄 `a/<uid>.json` | uid＝SHA-256(平台商＋`sub`＋伺服器端的 pepper)，看不出原本的帳號；平台商、建立時間、gen；Apple 帳號另存 refresh token（刪帳號時拿去撤銷） | 第一次登入 | — | 刪帳號就清 | 看不到 | `worker.js:2`、`:186` |
| 雲端存檔 `PUT /v1/save` | **整份存檔**（等於這支手機的 localStorage 存檔，含暱稱、家長設定、裝置代號等）＋摘要（故事第幾回、修為等級）；**沒有另外加密**，靠 HTTPS 和 R2 存放 | 登入後存檔變動時 | 登入才有 | 登出或刪帳號 | 看不到 | `07m6-acct.js:67`、`:49`（grep `acctSum`）、`worker.js:215` |
| 本機備份 IndexedDB `xqacct` | 被雲端存檔取代前的那份，留在這支手機 7 天可還原；**不送出** | 選「用雲端的」時 | — | 「🗑 刪除這支手機的全部資料」會清（12/05 補進清單） | — | `07m6-acct.js:52-53`、`m/05-settings.js`（grep `xqacct`） |
| 刪帳號 `DELETE /v1/account` | 工作階段 token | 玩家按「刪除雲端帳號」並再確認一次 | — | — | — | `07m6-acct.js:107`、`worker.js:235-236`（刪 `s/`、`a/` 兩個檔；Apple 帳號同時向 Apple 撤銷） |

- 伺服器看得到連線 IP：只拿來做登入次數限制（每個 IP 10 次，存在 Worker 記憶體），不寫進 R2（`worker.js:176-177`）。
- 兒童模式：不顯示登入卡片、不呼叫任何 `/v1/*`（W520 起，開啟的那一刻可能送一次棋社上鎖，見 1-10）；開兒童模式前登入過的帳號保留、暫停同步（`07m6-acct.js:7`、`:17`）。
- 對外文件：`privacy.html` 新增「帳號與雲端存檔」段（`#zh-account`、`#en-account`），`privacy.md` 第 14 項、`family.md` 兒童模式那條，都是 12 月 5 日。商店填報（App Store「App 隱私權」、Play「資料安全」）要不要加「使用者 ID」「遊戲內容」，倉庫裡沒有填報紀錄，等開發者在後台核對（見第 6 節）。

### 1-10 棋社（W520，登入後才能用；伺服器開關 `CLUB_ON` 預設關）

跟 1-9 同一個 Worker，路徑 `/v1/club/*`，存在 Cloudflare D1（`CLUB_DB`，資料庫名 `xq-club`）。前端 `m/07clb-club.js`，後端 `source/xiangqi-lab/tools/xq-account/club.js`。開關沒開時全部回 404，不會寫任何資料；唯一會碰到 D1 的是刪帳號：清棋社資料照跑，D1 連不上時會留待辦（見下面「刪帳號」）。人一律用 `acct`＝SHA-256("club|"＋uid＋gen＋pepper)（`club.js:145`），刪帳號重新登入會換一個。

| 項目 | 送什麼 | 什麼時候 | 預設 | 能不能關 | 其他玩家 | 留多久 |
|---|---|---|---|---|---|---|
| 問開了沒 `GET meta` | 什麼都不帶（不用登入）；Cloudflare 看得到 IP | 打開線上大廳或棋社頁；每次開 App 自動問最多一次；問到沒開，這支手機同一版一天內不再自動問（`07clb-club.js:59-66`） | 會送 | 兒童模式、家長關大廳、大廳停權時不送 | 看不到 | 不存 |
| 同意規範、兒童鎖 `PUT me` | 規範版本、有沒有鎖；伺服器記時間 | 按「我同意，進棋社」；家長開兒童模式那一刻（已登入，而且這支手機問到過棋社有開）；按「家長解鎖」 | 不送 | 不進棋社就沒有 | 看不到 | 到刪帳號 |
| 社籍、稱號 | 社號、社員代號、稱號代碼、編號、加入時間、誰是社長 | 建社、加入 | 沒有 | 離開棋社 | 同社看得到稱號、編號、誰是社長 | 到離開、棋社解散或刪帳號 |
| 推薦 `c/<cid>/post` | 哪一本、哪一盤（只收官方棋譜庫的代號）、評語代碼 | 棋譜頁按「推薦給棋社」 | 沒有 | 自己可以收下來 | 同社看得到 | 30 天 |
| 給社員看 `c/<cid>/live` | 對局代號 gid、rid、執紅執黑、對局簽名公開金鑰 | 對局頁按「給社員看」並選一間；開著時每 8 分鐘續一次 | 沒有 | 再按一次、下完、離開就撤 | 同社看得到；觀戰走 MQTT，看得到**雙方大廳名字** | 10 分鐘 |
| 封鎖 `block` | 對方的 acct、稱號、編號、哪一社 | 客簿按「封鎖」 | 沒有 | 封鎖名單解除 | 對方不會被通知 | 到解除，或任一方刪帳號；棋社解散不會刪 |
| 檢舉 `report` | 種類、對象代號、理由代碼；伺服器記稱號與編號、薦譜或對局代號、雙方 acct | 按「檢舉」選理由 | 沒有 | 不按就不送 | 看不到 | 180 天 |
| 邀請碼 | 只存雜湊 | 社長產生 | 沒有 | 作廢、換一組 | 拿到碼的人看得到社名、人數 | 7 天有效，過期再留 7 天 |
| 停用紀錄 `club_banned` | acct、起訖時間 | 開發者停用帳號 | 沒有 | — | 看不到 | 1～365 天，到期刪 |
| 管理紀錄 `club_log` | 時間、處理的人、動作、對象、復原用的原本內容 | 開發者每次處理 | 沒有 | — | 看不到 | 180 天 |
| 次數限制 `club_limit` | acct、種類、次數、時間 | 推薦、猜邀請碼、離開官方社、解散等 | — | — | 看不到 | 最後一次記錄後 30 天 |

- 沒有自由輸入：除了邀請碼，前端沒有輸入框；後端只收詞庫代碼和固定格式的代號。
- 手機本機：`m_clbOn`、`m_clbLive`（`07clb-club.js:20` 推進 `XF_DROP`）。雲端存檔不帶（`07m6-acct.js:45`）；換手機的加密存檔在匯出時就刪掉（`05b-save.js:358`）；舊版 App 匯出的，新手機收到時丟掉（`05-settings.js:49`）。
- IP：帳號端點的次數限制用 acct 算（含 Cloudflare 的 `CLUB_RL`，每分鐘 60 次）；管理端點用 IP 算錯誤次數，只在記憶體 15 分鐘。都不寫進 D1。
- 刪帳號（`club.js:619-654`）：社籍、薦譜、掛盤、封鎖（雙向）、次數、停用、同意紀錄全刪；檢舉的 reporter、target 清成 NULL，稱號、編號、社員代號、薦譜代號、對局代號留到 180 天；管理紀錄的 acct、subj、data 清掉；`club_gone` 記號留 30 天，只有兩天內有人用過棋社（`club_limit` 的 `#`／`open` 記號）才寫，開關關著時不會有。D1 連不上時在 R2 留待辦 `cd/<acct>.json`（uid、gen、時間），每小時補做。
- 對局代號在大廳伺服器的棋譜清掉以前（最多 30 天）還對得到雙方名字，所以「檢舉拿掉身分」不等於完全認不出來。
- D1 的還原功能一直開著，免費方案回得到 7 天前，付費方案 30 天。還原會把已刪帳號的資料帶回來，還原後要重新清一次。

## 2. 不一致清單

✔＝這次已改；△＝開發者決定（第 3 節，11/29 都決定照舊）；→＝建議另開工單。

| # | 哪裡 | 現況 | 程式實際 | 處理 |
|---|---|---|---|---|
| 1 | `privacy.html` 線上大廳、兒童與家長段（中英） | 寫「打開 App 就會連線」；家長關大廳時「App 目前仍會連上伺服器收新版通知」 | 兒童模式或家長關大廳時開 App 不連（`02-shell.js:556-557`）；`privacy.md`、`family.md` 11/25 晚上已改，`privacy.html` 沒跟上 | ✔ 照 privacy.md 改 |
| 2 | `privacy.html`、`privacy.md` 意見回饋 | 只寫截圖、照片、聯絡方式 | 還可以附**文字檔**（程式碼、紀錄檔），內容整段送出（`05-settings.js:594`、`:615`） | ✔ 補上 |
| 3 | `privacy.html`、`privacy.md` 檢舉 | 寫對方代號、名字、快捷語，加上你的裝置代號 | 另外帶**對方的段位積分、城市、裝置種類**，以及檢舉人的名字、段位、版本、裝置、頁面（`07x4-lobbysafe.js:121`、`:124`） | ✔ 補上 |
| 4 | `privacy.html`、`privacy.md` 玩家登記、刪除 | 沒寫驗證碼和本人證明 | 登記帶 🔑 驗證碼（祕密值雜湊），刪除請求帶本人證明（祕密值本身）（`05-settings.js:474-478`、`:637`） | ✔ 補上 |
| 5 | `privacy.html`、`privacy.md` 線上大廳內容 | 「最近 30 盤的戰績摘要和戰力圖」（像是 30 盤的曲線） | 戰績摘要只有最近 30 盤的結果清單；另外附的是**戰力五角形（五項數值、標籤、局數）和進步速度摘要（天賦）**（`net.js:248` 的 `prof`，內容來自 `m/04-stats.js:483`、`:778` 的 `setProf`），不是 30 盤的曲線 | ✔ 改正（iMac Claude 1 驗收指出；privacy.md 交發布 PR 同步） |
| 6 | 城市（三份文件） | 寫「你自己選的城市（預設不顯示）」 | 對；另外用系統稱號當名字時不送城市（`net.js:259` 的 `!titled()`，`titled` 在 `net.js:157`） | ✔ 補一句 |
| 7 | `privacy.html` 適用範圍（中英） | 「iPhone；也能在 iPad 上以相容模式執行」 | main 的 Xcode 專案 `TARGETED_DEVICE_FAMILY = "1,2"`（#152 已合），iPad 是原生版面 | ✔ 改成「iPhone 和 iPad」 |
| 8 | 隱私清單「電話號碼」 | 宣告 | 沒有電話欄位，只有自由輸入的聯絡方式（1-8） | 維持宣告（D2，11/29 開發者決定） |
| 9 | 隱私清單「概略位置」 | 宣告 | 玩家手選城市、預設不顯示；不用 GPS、IP（1-1） | 維持宣告（D1，11/29 開發者決定） |
| 10 | 隱私清單 檔頭註解 | 依據寫 `xiangqi-db/story/上架_隱私資料盤點.md`、`site/data/docs/privacy.md`（11-12 核對版）、`xiangqi-ios/appstore/app-privacy.md` | 前兩個路徑在公開倉庫不存在；第三個只在開發者電腦 | ✔ 改指向這份總表（兩份 xcprivacy 一起改，資料類型不動） |
| 11 | 隱私清單 vs App Store 填答草稿 | 一致（10 類） | W34（#281，11/29 開發者選「照 W50，拿掉照片」）再補效能資料（PerformanceData，不連結）、其他聯絡資訊（OtherUserContactInfo），共 12 類 | App Store Connect「App 隱私權」要補這兩類（只有開發者能登入） |
| 12 | `privacy.html` 不涵蓋 Android | 適用範圍只寫 App Store 的 App 和網頁版 | Android 封測版在 Google Play；Google Play 要的隱私權政策網址也要涵蓋 Android | ✔ W240（12/2）：適用範圍加 Google Play 封閉測試的 Android App；下載和更新、裝置裡的素材、麥克風和相機權限、每日提醒／Game Center／小工具各補 Android 的寫法（依據：小包 `XQCdnFallback.java`、`AndroidManifest.xml`、`xiangqi-android/package.json`） |
| 13 | `privacy.md` 在 Android 上顯示的是 App 版文字 | App 版段落寫「從 App Store 下載」「圖片、音樂都在安裝包裡」「Apple 的 Siri 與聽寫」「裝置設定 → 象棋千秋」 | `xqDocVar()`（`05-settings.js:157`）只分網頁版／原生版；Android 封測小包用到才從 CDN 下載，語音辨識是 Google | ✔ W241（12/2）：`xqDocVar` 加 `android-only`、`ios-only`，平台由 `xqDocPlat` 判斷（`Capacitor.getPlatform()` → `XQNative` → UA）；正本 privacy.md、family.md 的 iOS 段落改標 `ios-only`，交發布 PR 同步 |
| 15 | `privacy.html`、`privacy.md` 兒童模式、家長關大廳 | 「打開 App 時也不連線上大廳伺服器」 | 開 App 不連是對的；W242 以前送出意見回饋、檢舉、刪除請求後會連上並保持到 App 關掉（1-1） | ✔ W242（#296）修好：送出時也不連；政策寫「送出時也不會連上」 |
| 14 | 商店填報 | 倉庫裡沒有 App Store「App 隱私權」、Google Play「資料安全」的填報紀錄 | — | → 第 4 節列建議內容；草稿 `app-privacy.md` 只在開發者電腦 |
| 16 | `privacy.html`、`privacy.md` 第 6 節與保留期限一覽 | 檢舉、刪除請求「送到開發者的 Google 表單」，存進 Google 試算表 | W226（12/03）起經收件處轉送，同一份試算表另有「回條紀錄」分頁（編號、收件時間、表單回應碼）；`sheet-retention.gs` 收件後一年整列刪除（1-3）。（12/03 #432 合併時原本寫「不在清理範圍、還沒有保留期限」，W226 後續 #449 補上，W335 改正這一欄） | ✅ W226 後續（12/03）：privacy.html 第 6 節與保留期限一覽補「回條紀錄」（收件後一年）與每小時筆數（1 小時消失），`sheet-retention.gs` 一起清；privacy.md 隨發布 PR 同步 |
| 17 | `privacy.html`、`privacy.md`、`architecture.md`、這份 1-9 | 「不登入就不連帳號伺服器」 | 沒登入的人打開大廳會送一次匿名 `GET /v1/club/meta` | W520 改寫，跟 12/23 發布一起上 |
| 18 | `privacy.html`、`privacy.md`、`family.md` | 「兒童模式不連帳號伺服器」 | 開啟的那一刻可能送一次 `PUT /v1/club/me {kid:true}` | W520 補例外 |
| 19 | 棋社規範頁（`07clb-club.js:242-250`） | 原本寫「檢舉紀錄會拿掉你的身分」，沒提停用紀錄、管理紀錄、使用次數 | 清掉的是帳號編號，稱號、編號、對局代號還在；另外存那三樣 | 已改（#901、#911） |
| 20 | `05b-save.js:358` | 棋社的兩樣本機記錄只屬於這支手機 | 原本加密存檔匯出時會帶到，新手機才丟掉 | 已改成匯出時就拿掉（#901） |

## 3. 開發者決定（2026-11-29 選單）

開發者 11/29 在 iMac Claude 2 那邊選單選：**D1 照舊宣告概略位置；D2 照舊宣告電話號碼與電子郵件；D3 截圖、照片不另報，算客戶支援**。三項都維持現況，隱私清單與 App Store 填報不用改。下面保留當時列的選項與影響，供日後資料流變動時重新判斷。

**D1「概略位置」要不要宣告**（隱私清單 `NSPrivacyCollectedDataTypeCoarseLocation`、App Store 填報「位置 → 概略位置」）

- 事實：城市是玩家從下拉選單自己選的，預設不顯示；選了才放進大廳上線狀態給其他玩家看；檢舉時也會帶被檢舉人的城市。App 不用 GPS、不用 IP 定位。
- 做法 A（現況，保守）：照舊宣告「概略位置」，用途 App 功能、連結使用者。影響：商店頁會多顯示「位置」；多報不會被退件，跟政策裡「這是大致位置」的說法一致。
- 做法 B：拿掉「概略位置」，把城市歸到「其他使用者內容」。影響：商店頁少一類；Apple 的「位置」比較是指裝置定位，說得通，但審查若把手選城市當成位置，有被要求補報的風險。兩份 xcprivacy、App Store 填報、政策裡「這是大致位置」那句要一起改。

**D2「電話號碼」要不要宣告**（`NSPrivacyCollectedDataTypePhoneNumber`）

- 事實：見 1-8。沒有電話欄位；聯絡方式是自由輸入，提示字只寫 LINE ID；政策文字的例子寫了「Email 或電話」。
- 做法 A（現況，保守）：照舊宣告電話、電子郵件。影響：商店頁「聯絡資訊」照舊；玩家真的填了電話也有報到。
- 做法 B：拿掉電話（電子郵件照舊），政策的例子改成「例如 LINE ID 或 Email」。影響：申報跟提示字比較貼近；玩家自己填了電話時，嚴格說算少報。
- 做法 C：電話、電子郵件都拿掉，聯絡方式整格歸到「客戶支援」。影響：跟 B 一樣的風險，範圍更大。

**D3 回饋的截圖、照片要不要另報「相片或影片」**

- 事實：截圖或拍照只在玩家自己附上並按送出時隨回饋送出；草稿 `app-privacy.md` 決定算在「客戶支援」、不另報。
- 做法 A（現況）：不另報。做法 B：另報「相片或影片」（App 功能、連結使用者）。B 比較保守，商店頁多一類。

## 4. 商店填報建議

倉庫裡**沒有**填報紀錄（grep「資料安全」「App Privacy」「隱私標籤」「nutrition」「app-privacy」只找到測試引用 `xiangqi-ios/appstore/app-privacy.md`，那個資料夾只在開發者電腦，測試在公開副本會略過）。

**App Store「App 隱私權」**：照現在的隱私清單 12 類填（W34 補了效能資料、其他聯絡資訊），追蹤一律「否」、一律「連結到使用者」（理由：玩家登記把代號、名字、使用摘要、裝置資訊放在同一筆）：

| 類別 → 類型 | 對應（本表） | 用途 |
|---|---|---|
| 聯絡資訊 → 名稱 | 大廳名字、玩家登記、回饋（1-1、1-3） | App 功能 |
| 聯絡資訊 → 電子郵件位址 | 回饋聯絡方式（1-3） | App 功能 |
| 聯絡資訊 → 電話號碼 | 同上（D2） | App 功能 |
| 位置 → 概略位置 | 手選城市（D1） | App 功能 |
| 使用者內容 → 遊戲內容 | 線上棋步、戰績摘要、對局評分、換手機加密存檔 | App 功能、分析 |
| 使用者內容 → 客戶支援 | 回饋文字、截圖、照片、文字檔附件 | App 功能 |
| 使用者內容 → 其他使用者內容 | 檢舉內容、快捷語；棋社的推薦、評語、封鎖、檢舉 | App 功能 |
| 識別碼 → 使用者 ID | 帳號編號 uid、棋社帳號編號 acct、稱號和編號（1-9、1-10） | App 功能 |
| 識別碼 → 裝置 ID | 裝置代號、匿名碼、簽章公開金鑰 | App 功能、分析 |
| 使用資料 → 產品互動 | 使用時間摘要、卡關訊號、作答、成長曲線、新手流程 | 分析、App 功能 |
| 診斷 → 其他診斷資料 | 版本、裝置種類、畫面大小、健康摘要 | App 功能、分析 |

不報：Open-Meteo、維基百科（玩家手機直接查、即時回答）、功能開關清單、停權名單、修正清單（只下載）、聲控走棋（系統辨識、App 不留）、Game Center（Apple 處理）。

**Google Play「資料安全」**（Android 程式跟 iOS 同一份，資料流一樣）：

- 是否收集或分享：收集「是」；分享給第三方「否」（EMQX、Cloudflare、Google 表單是開發者租用的服務供應商）。
- 傳輸加密：是（wss、https）。
- 玩家可以要求刪除：是（App 內「刪除帳號」刪帳號、雲端存檔和棋社；「申請刪除我在伺服器上的資料」刪裝置代號送過的；信箱）。
- 收集的類型：個人資訊 → 名稱、電子郵件、電話（同 D2）；個人資訊 → 使用者 ID（帳號編號、棋社帳號編號）；位置 → 大概位置（同 D1）；App 活動 → App 互動、其他使用者產生的內容（檢舉、快捷語、棋社的推薦與檢舉）、其他動作（棋社社籍、封鎖）；App 資訊與效能 → 診斷；裝置或其他 ID；訊息 → 不勾（沒有自由文字聊天）；相片和影片 → 同 D3。
- 選擇性：玩家登記、三種匿名統計、健康摘要在 App 版預設關，可填「使用者可以選擇是否提供」；線上大廳的名字、代號、棋步是功能必要。
- 隱私權政策網址：`privacy.html` 12/2 起涵蓋 Android 封閉測試版（不一致 #12，W240）；轉成正式版、改成一整包離線版時，「下載和更新」那段要跟著改。

## 5. 這次改了什麼

分成兩個提交，因為功能 PR 只准改 `source/`、`.github/`、`releases/`（`.github/scripts/guard-release-files.cjs`），根目錄和 `data/` 要走發布 PR：

- 提交一（功能 PR 可以帶）：
  - `source/xiangqi-lab/src/privacy.html`（中英）：#1～#7，最後更新改成 2026 年 11 月 29 日。
  - 兩份 `PrivacyInfo.xcprivacy`：只改檔頭註解（#10），宣告的資料類型不動（D1～D3 開發者 11/29 決定維持現況）。
  - 這份總表。
- 提交二（發布 PR 或說明文件正本用，**不能放進功能 PR**）：
  - 根目錄 `privacy.html`：照 src 那份複製（發布時 build-site.js 本來就會整包複製）。
  - `data/docs/privacy.md`：#2、#3、#4、#6；最後核對改成 2026 年 11 月 29 日。
  - `data/docs/family.md`：內容沒變，最後核對改成「2026 年 11 月 29 日（重新核對，內容沒變）」；測試 `test-r20-dbe-1117.js` 要求兩份 md 跟根目錄 privacy.html 同一天。
  - 說明文件的正本在 Windows 的 `xiangqi-db/art/docs`（不在公開倉庫），發布 PR 的 `data/docs/*.md` 要跟 CDN 清單一樣（`guard-release-pr.cjs` 規則 D）。所以這兩份 md 的改動要由維護正本的人照抄進正本、上 CDN，再跟發布 PR 一起進來；只合提交一時，根目錄、`data/` 維持 11/25 版，日期測試照樣一致。

## 6. 查不到的

- App Store Connect、Google Play Console 實際送出的填報內容：倉庫裡沒有，要開發者在後台看。
- 伺服器端實際保留多久：EMQX 保留訊息、Google 試算表的清理靠 `tools/mqtt-prune.js`、`tools/sheet-retention.gs`，有沒有照排程跑，倉庫裡查不到執行紀錄。
- Cloudflare Worker 轉送「不記錄內容」：原始碼 `source/xiangqi-lab/tools/mq-alt-worker/` 沒有寫入紀錄的程式，但 Cloudflare 平台本身的連線紀錄照它的規則，倉庫查不到。
