# 象棋千秋 iOS 版本與原始碼對應表

整理：iMac Claude（W32-B，2026-11-21）

## 散佈狀況

**2026-11-26 起有第一個 TestFlight 建置：** `20261126-0626`（建置號 1），只給 TestFlight 內部測試群組，還沒上 App Store、沒有外部測試。從這一版起 GPL 的原始碼提供義務開始，下表每一版都要寫「TestFlight 建置號」和對應的公開提交。

在那之前的建置都只用開發簽章，裝在開發者自己的 iPhone 和模擬器上做驗收，沒有對外散佈。

## 開發者 iPhone 裝過的版本

| App 內版號 | TestFlight 建置號 | 網頁基底（本倉庫提交） | 原生專案提交 | 能不能從本倉庫重建 |
| --- | --- | --- | --- | --- |
| `20261118-1909` | 無（開發簽章） | `f990368` | 未記錄 | 網頁可以；原生部分沒有公開 |
| `20261120-1557` | 無（開發簽章） | `7457bd6` | `4ca2ded`（未公開） | 網頁可以；原生部分和原生覆蓋沒有公開 |
| `20261120-1902` | 無（開發簽章） | `dc04ae4` | `4ca2ded`（未公開） | 同上 |
| `20261121-0102` | 無（開發簽章） | `ecc26e3` | `4ca2ded`（未公開） | 同上 |
| `20261121-0133` | 無（開發簽章） | `fff2b9f` | `4ca2ded`（未公開） | 同上；另外原生線修正當時還沒進網頁 |
| `20261121-0643` | 無（開發簽章） | `2ca12e1` | 本資料夾（`9d821d3` 起） | 可以：照當時的 REBUILD.md（`9d821d3`），index.html 逐位元相同 |
| `20261122-0804` | 無（開發簽章） | `6f85af4`（標籤 `web-20261122-0804`） | 本資料夾 | 可以：照當時的 REBUILD.md 從標籤建，index.html 是 `0b3d774b…` |
| `20261123-1652` | 無（開發簽章） | `c1ecf3f`（標籤 `web-20261123-1652`） | `58e0de2` | 可以：照當時的 REBUILD.md 從標籤建，index.html 是 `7b899589…` |
| `20261124-0528` | 無（開發簽章） | `10a532a`（標籤 `web-20261124-0528`） | `10a532a`（同一個標籤） | 可以：照當時的 REBUILD.md 從標籤建，index.html 是 `b4e018c1…`（候選紀錄原在 #101，12/07 開發者選單「關 #101，0528 補進 VERSIONS」） |
| **`20261126-0626`** | **1**（2026-11-26 上傳，TestFlight 內部） | **`8cf6464`**（標籤 `web-20261126-0626`） | **`8cf6464`**（同一個標籤） | **可以**：照 [REBUILD.md](REBUILD.md) 從標籤建，index.html 是 `234487ab…` |
| `20261127-1641` | 2（只封存，**沒有上傳**，沒有對外散佈） | `96fc4f3`（標籤 `web-20261127-1641`） | `96fc4f3`（同一個標籤） | 可以：照當時的 REBUILD.md 從標籤建，index.html 是 `a1abcf24…` |
| **`20261128-1712`** | **3**（2026-11-28 上傳，TestFlight 內部） | **`c9c6839`**（標籤 `web-20261128-1712`） | **`c9c6839`**（同一個標籤） | **可以**：照 [REBUILD.md](REBUILD.md) 從標籤建，index.html 是 `6fcee49e…`；ipa SHA-256 `5d918aac…` |
| **`20261130-0638`** | **4**（2026-11-30 上傳，TestFlight 內部） | **`1c5f4be`**（標籤 `web-20261130-0638`） | **`1c5f4be`**（同一個標籤） | **可以**：照 [REBUILD.md](REBUILD.md) 從標籤建，index.html 是 `e7be2945…`；ipa SHA-256 `9d85f987…`。4 個 data 檔用 CDN 版，見下面「建置 4 的 data 檔」 |
| **`20261201-2304`** | **5**（2026-12-02 上傳，TestFlight 內部） | **`3faeae4`**（標籤 `web-20261201-2304`） | **`3faeae4`**（同一個標籤） | **可以**：照 [REBUILD.md](REBUILD.md) 從標籤建，index.html 是 `abacde02…`；ipa SHA-256 `1fc6b2d6…`。建置 4 那 4 個 data 檔，這版包、標籤、CDN 三邊一致 |
| **`20261202-0947`** | **6**（2026-12-02 上傳，TestFlight 內部） | **`9b90c3c`**（標籤 `web-20261202-0947`） | **`9b90c3c`**（同一個標籤） | **可以**：照 [REBUILD.md](REBUILD.md) 從標籤建，index.html 是 `a4e4cd72…`；ipa SHA-256 `7e8186d2…` |
| **`20261203-1526`** | **7**（2026-12-03 上傳，TestFlight 內部；送 App Store 審查用） | **`62f414d`**（標籤 `web-20261203-1526`） | **`1153edf`**（標籤 `ios-7`＝網頁標籤＋iOS web-overlay 補丁一筆，#448） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-7` 建（原生來源＝`ios-7`），index.html 是 `4265e3ab…`；ipa SHA-256 `2c450879…` |
| **`20261207-0127`** | **8**（App 版號 **1.1**；2026-12-07 上傳，TestFlight 內部） | **`53027fb`**（標籤 `web-20261207-0127`） | **`5a7819b`**（標籤 `ios-8`＝網頁標籤＋iOS web-overlay 補丁與 `.www-files.json`，#588） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-8` 建（原生來源＝`ios-8`），index.html 是 `8a6a2649…`；ipa SHA-256 `c67f96c1…`。版號 1.1、建置號 8 在封存時用 xcodebuild 參數帶（倉庫 pbxproj 寫 1.0／1）；手動簽（W261） |
| **`20261208-0520`** | **9**（App 版號 1.1；2026-12-08 上傳，TestFlight 內部） | **`3cbcad2`**（標籤 `web-20261208-0520`） | **`3cbcad2`**（標籤 `ios-9`，同一個提交；`.www-files.json` 在 main `601aa2c`，#609） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-9` 建，index.html 是 `6ea5cb2a…`；ipa SHA-256 `c72a7d89…`；手動簽（W261） |
| **`20261208-2113`** | **10**（App 版號 1.1；2026-12-09 上傳，TestFlight 內部） | **`9b5ece7`**（標籤 `web-20261208-2113`） | **`9b5ece7`**（標籤 `ios-10`，同一個提交；`.www-files.json` 在 main `47cdc10`，#618） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-10` 建，index.html 是 `c92c9813…`；ipa SHA-256 `d47798d8…`；手動簽（W261） |
| **`20261209-1614`** | **11**（App 版號 **1.2**；2026-12-09 上傳，TestFlight 內部） | **`1049929`**（標籤 `web-20261209-1614`） | **`1049929`**（標籤 `ios-11`，同一個提交；`.www-files.json` 在 main `cea3bd6`，#634） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-11` 建，index.html 是 `3c6cda18…`；ipa SHA-256 `109de917…`；手動簽（W261） |
| **`20261209-2120`** | **12**（App 版號 **1.2**；2026-12-10 上傳，TestFlight 內部；不送 App Store：iPad 橫向帳號段沒捲到，#648 修） | **`6a1d749`**（標籤 `web-20261209-2120`） | **`6a1d749`**（標籤 `ios-12`，同一個提交；`.www-files.json` 在 main `93f2124`，#647） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-12` 建，index.html 是 `39aee433…`；ipa SHA-256 `ba09abe3…`；手動簽（W261）；foss.md、evidence.md 先上 CDN 再建 |
| **`20261210-0141`** | **13**（App 版號 **1.2**；2026-12-10 上傳，TestFlight 內部；App Store 1.1 重送用） | **`455afca`**（標籤 `web-20261210-0141`） | **`455afca`**（標籤 `ios-13`，同一個提交；`.www-files.json` 在 main `8a5585d`，#650） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-13` 建，index.html 是 `0acfed91…`；ipa SHA-256 `cd1aa764…`；手動簽（W261）；foss.md、evidence.md 先上 CDN 再建 |
| **`20261210-2312`** | **17**（App 版號 **1.2**；2026-12-11 上傳，TestFlight 內部；修 iPad 切回 App 破版 #675，App Store 1.2 重送候選） | **`4a3f5e3`**（標籤 `web-20261210-2312`） | **`4a3f5e3`**（標籤 `ios-17`，同一個提交；`.www-files.json` 在 main `ac88e8b`，#660） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-17` 建，index.html 是 `25d32d12…`；ipa SHA-256 `851d8918…`；手動簽（W261）；foss.md、evidence.md 先上 CDN 再建 |
| **`20261211-0957`** | **18**（App 版號 **1.3**；2026-12-11 上傳，TestFlight 內部；12/11 送 App Store 1.3 審查，審過自動上架） | **`c603262`**（標籤 `web-20261211-0957`） | **`c603262`**（標籤 `ios-18`，同一個提交；建包專案的 9 個 Swift／plist 檔和這個提交逐位元相同，pbxproj 只差簽章與建置號） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-18` 建；包裡 index.html（插橋接後）是 `6760c1e3…`，標籤裡的是 `a2455f52…`；ipa SHA-256 `ad00392a…`；手動簽（W261） |
| **`20261212-1237`** | **19**（App 版號 **1.4**；2026-12-12 上傳，TestFlight 內部；送 App Store 1.4 審查，12/13 審過自動上架） | **`ea91f77`**（標籤 `web-20261212-1237`） | **`ea91f77`**（標籤 `ios-19`，同一個提交） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-19` 建；包裡 index.html（插橋接後）是 `f54e218a…`，標籤裡的是 `d577793e…`；ipa SHA-256 `52a64b4e…`；手動簽（W261）。這一列 12/19 才補（當時漏記） |
| **`20261216-0734`** | **20**（App 版號 **1.5**；2026-12-16 上傳，TestFlight 內部；送 App Store 1.5 審查，審過自動上架） | **`5597f7a`**（標籤 `web-20261216-0734`） | **`5597f7a`**（標籤 `ios-20`，同一個提交；`.www-files.json` 在 main `37919be`，#796） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-20` 建；包裡 index.html（插橋接後）是 `c0c5ec1e…`，標籤裡的是 `e6202f0c…`；ipa SHA-256 `468984a9…`；手動簽（W261）。這一列和 `ios-20` 標籤 12/19 才補（當時漏記） |
| **`20261218-2353`** | **21**（App 版號 **1.6**；2026-12-19 上傳，TestFlight 內部） | **`7f6b154`**（標籤 `web-20261218-2353`） | **`7f6b154`**（標籤 `ios-21`，同一個提交；`.www-files.json` 在 main `a954a30`，#821） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-21` 建；包裡 index.html（插橋接後）是 `a93042f0…`，標籤裡的是 `44b75d21…`；ipa SHA-256 `a5323054…`；手動簽（W261） |
| **`20261219-0406`** | **22**（App 版號 **1.7**；2026-12-19 上傳，TestFlight 內部） | **`b5745e3`**（標籤 `web-20261219-0406`） | **`b5745e3`**（標籤 `ios-22`，同一個提交；`.www-files.json` 在 main `840f193`，#825） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-22` 建；包裡 index.html（插橋接後）是 `4efbfb14…`，標籤裡的是 `6132dfc2…`；ipa SHA-256 `883f7784…`；手動簽（W261） |
| **`20261221-1123`** | **24**（App 版號 **1.8**；2026-12-21 上傳，送 App Store 1.8 審查，審過自動上架；建置 23 建好未上傳，被 3D 黑半邊修正 #861 取代） | **`19f91ae`**（標籤 `web-20261221-1123`） | **`19f91ae`**（標籤 `ios-24`，同一個提交；`.www-files.json` 在 main `556ab8b`，#863） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-24` 建；包裡 index.html（插橋接後）是 `976386a4…`，標籤裡的是 `08b68786…`；ipa SHA-256 `30c530b2…`；手動簽（W261） |
| **`20261222-1115`** | **27**（App 版號 **1.8.1**；2026-12-22 上傳，送 App Store 1.8.1 審查，審過自動上架；建置 25、26 建好未上傳，被首頁頂欄改版 #883 取代） | **`24d7812`**（標籤 `web-20261222-1115`） | **`24d7812`**（標籤 `ios-27`，同一個提交；`.www-files.json` 在 main `3c1c8f5`，#887） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-27` 建；包裡 index.html（插橋接後）是 `8798228a…`，標籤裡的是 `1c3b47c9…`；ipa SHA-256 `f4c3c9d9…`；手動簽（W261） |
| **`20261223-1347`** | **28**（App 版號 **1.9.0**；2026-12-23 上傳 TestFlight，沒有送 App Store 審查，由建置 30 取代） | **`3dfe1ce`**（標籤 `web-20261223-1347`） | **`3dfe1ce`**（標籤 `ios-28`，同一個提交；`.www-files.json` 在 main `0e628df`，#919） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-28` 建；包裡 index.html（插橋接後）是 `cf0b034d…`，標籤裡的是 `a578270f…`；ipa SHA-256 `f5e57ad8…`；手動簽（W261） |
| **`20261224-0918`** | **30**（App 版號 **1.9.0**；2026-12-24 19:18 上傳 TestFlight，準備送 App Store 審查；建置 28 只上 TestFlight、建置 29 沒有上傳，由這版取代） | **`1a62240`**（標籤 `web-20261224-0918`） | **`1a62240`**（標籤 `ios-30`，同一個提交；`.www-files.json` 在 main `97a0fca`，#941） | **可以**：照 [REBUILD.md](REBUILD.md) 從 `ios-30` 建；包裡 index.html（插橋接後）SHA-1 是 `7610be09…`，標籤裡的是 `8960383a…`；ipa SHA-256 `b3cdded4…`；手動簽（W261） |

- **原始碼標籤**（W32，開發者 2026-11-30 授權「全部補，舊版記例外」）：有散佈過的 TestFlight 建置都有附註標籤：`ios-1` → `8cf6464`、`ios-3` → `c9c6839`、`ios-4` → `1c5f4be`、`ios-5` → `3faeae4`（12/2 開發者授權）、`ios-6` → `9b90c3c`、`ios-7` → `1153edf`（web-20261203-1526 的 index.html 在 web-overlay 補丁第 6 段上下文多一句，補丁重產後進 #448；#448 是 squash 合併，所以標籤指分支上那一筆）、`ios-8` → `5a7819b`（#588 squash 合併後的 main 提交；建置 8 封存用的原生來源就是這一筆）、`ios-9` → `3cbcad2`、`ios-10` → `9b5ece7`（由 tag-native.yml 打，標籤說明寫原生差異提交和 ipa 雜湊）、`ios-11` → `1049929`（同樣由 tag-native.yml 打，12/09）、`ios-12` → `6a1d749`、`ios-13` → `455afca`（同樣由 tag-native.yml 打，12/10）、`ios-17` → `4a3f5e3`（同樣由 tag-native.yml 打，12/11）。建置 2 沒有上傳，不打標籤；11/23 以前的開發簽章版只裝開發者的 iPhone，沒有對外散佈，記成例外。TestFlight 建置號經 App Store Connect 核對（2026-12-03，API 列出全部建置）：只有 1、3、4、5、6，都是 VALID；建置 7 於 12/03 23:11 上傳；建置 8（版號 1.1，1.0 已上架、版號已關）於 12/07 上傳。建置 9 於 12/08 上傳；建置 10 於 12/09 上傳；建置 11（版號 1.2）於 12/09 上傳。`ios-18` → `c603262`、`ios-19` → `ea91f77`（tag-native.yml 打）；`ios-20` → `5597f7a`、`ios-21` → `7f6b154`（12/19 由 tag-native.yml 打，`ios-20` 當時漏打、這次補）、`ios-22` → `b5745e3`（12/19 上傳後當場由 tag-native.yml 打）、`ios-24` → `19f91ae`（12/21 上傳後由 tag-native.yml 打；建置 23 沒有上傳，不打標籤）、`ios-27` → `24d7812`（12/22 上傳時由 tag-native.yml 打；建置 25、26、29 沒有上傳，不打標籤）、`ios-28` → `3dfe1ce`、`ios-30` → `1a62240`（都由 tag-native.yml 打）。
- `4ca2ded` 是開發者本機的原生線提交，沒有推到公開倉庫。原生線的程式修正已經在 `2ca12e1`（20261121-0643）合進公開網頁，所以 0643 起不再依賴它。
- 0643 以前的版本都沒有對外散佈，GPL 的原始碼提供義務還沒開始。缺口留在這裡記錄，不另外補。

## 建置 4 的 data 檔（W42）

建置 4 的包照 REBUILD.md「跟 CDN 不同的檔依 cdn-manifest 從 CDN 拿」，有 4 個 data 檔用的是 CDN 版，跟標籤 `web-20261130-0638` 裡的檔不同：
| 檔 | 包裡（CDN 版）sha1 | 標籤裡的 sha1 |
| --- | --- | --- |
| data/docs/ai-levels.md | `96870f79` | `e7def34a` |
| data/docs/blitz.md | `9d97e5bf` | `3f0f0650` |
| data/fixes.json | `c7214561` | `2bc2de02` |
| data/quiz-calib.json | `3f2f6d84` | `04e3889e` |

這 4 個是資料檔，不是程式；建置 3 也是同樣情況。W42「公開倉庫與 CDN data 不一致」排在送 App Store 正式審查前補齊，讓標籤、CDN、安裝包三邊一致。

## 0626 重建核對（TestFlight 建置 1）

2026-11-27 iMac Claude 1 拿上傳的 `App.ipa` 和建包目錄，跟標籤 `web-20261126-0626` 的 `source/xiangqi-ios` 比：
- `App.ipa`：SHA-256 `bf2677b16f17eec0142202ac08b60ae14590e35595c2c7b1ea86453da9d6f1da`；`CFBundleVersion` 1、`CFBundleShortVersionString` 1.0。
- 包裡 `public/index.html` 的 SHA-256 `234487ab5c58c91544931db83cd30ff5084f221144b8b04b17503327acb454ca`（`XQ_BUILD="20261126-0626"`），跟建包目錄的 `www` 相同。
- 原生部分（`ios/App/App`、`project.pbxproj`、`native/`、`patches/`、`capacitor.config.json`）跟標籤相同，只差兩處，都不是原始碼：
  - `project.pbxproj` 的 `DEVELOPMENT_TEAM`：公開版刻意留空，建包時填開發者自己的 Team（見 REBUILD.md「簽章要自己填」）。
  - `ios/App/App/capacitor.config.json`、`config.xml`：`npx cap sync` 產生，已列在 `ios/.gitignore`。

## 0643 重建核對

- 套用 `web-overlay/index.html.patch` 後，`www/index.html` 的 SHA-256 是 `e6f2c861…5233e`，和開發者 iPhone 上實際載入的 index 相同。
- 已知差異：`park3d.js` 只差換行（安裝包是 CRLF），見 [REBUILD.md](REBUILD.md) 第四節。

## 以後每一版

送 TestFlight 或 App Store 前，在上表加一行，寫上：
- App 內版號
- TestFlight 建置號
- 網頁基底提交
- 本資料夾的提交

並確認照 REBUILD.md 能重建。
