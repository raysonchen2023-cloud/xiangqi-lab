# Android 版本與原始碼對應表

依 GPL-3.0-or-later，每個散佈過的版本都要有完全對應的原始碼。這張表記錄 Google Play 測試軌上傳過的每一版（2026-11-21 從 Play Console「所有應用程式套件」核對，共 10 版），以及各版的原始碼在哪裡。

- **網頁基底**：原生版網頁所根據的公開倉庫提交，也就是安裝包 `native-build.json` 裡的 `sharedWebCommit`。
- **原生原始碼**：在 `source/xiangqi-android/`（共用建置鏈）加上 `source/xiangqi-android-variants/<版本>/`（該版差異）。組法見[變體說明](../source/xiangqi-android-variants/README.md)。
- 之後每次送審，送出前先在公開倉庫打 tag `android-<versionCode>`，並在這張表加一列。App 內的原始碼連結會改成指向該版的 tag（併入下一個發布版）。
  - **怎麼打（W69 流程盤點中 14，2026-11-23 起）：** 候選包通過 P0 閘門（`p0-gate.js` 全過）、送審前，建包的人跑：先把這一版的變體資料夾（含 `VARIANT-MANIFEST.json`）合併進 main，再跑 `gh workflow run tag-native.yml --ref main -f platform=android -f build=<versionCode> -f web=<網頁版號> -f variant_commit=<那個 main 提交，40 碼> -f pkg_sha256=<AAB 的 SHA-256>`。由 GitHub Actions 打在 `web-<網頁版號>` 的提交（網頁跟 AAB 一樣），並核對變體清單的 `webCommit`、`siteVersion`；變體提交與 AAB 雜湊寫進標籤說明。同號不覆寫。iOS 一樣，`platform=ios`、`build=<build>`、`pkg_sha256` 填 IPA 的雜湊。版本標籤受規則集保護，不准改、不准刪；打錯只能換新的建置號。
  - **產物比對也是送審閘門的一項（W91，2026-11-24 起）：** `p0-gate.js` 除了 P0-IMG、P0-UPD、P0-3D，還要收一份 `aab-diff.js` 的報告，缺了、或任一項不符就不能送審，也不能豁免。跑法（在 `source/xiangqi-android`）：
    ```
    node scripts/aab-diff.js <Play 現行版.aab> <要送審的.aab> --strict --old-code=<Play 現行版的 versionCode> --new-code=<這一版的 versionCode> [--expect-removed=… --expect-added=… --expect-shrunk=…] [--ack=<確認清單.json>] --json=aab-diff.json --md=aab-diff.md
    node scripts/p0-gate.js --aab <要送審的.aab> --build <網頁版號> --old-aab <Play 現行版.aab> [--ack <確認清單.json>] --diff-receipt aab-diff-receipt.json --reports img.json upd.json 3d-12.json 3d-16.json 3d-canary-12.json 3d-canary-16.json aab-diff.json
    ```
    - 閘門核對：新版雜湊＝要送審的 AAB、舊版寫明 versionCode 而且不是同一個檔、新版 versionCode 比舊版大、用 `--strict` 跑、`aab-diff.js` 跟 origin/main 那一版一樣（工具鎖定）。
    - **閘門自己重算（#102 起）：** 閘門用 `--old-aab` 那一包和送審的 AAB，自己用（跟 main 一樣的）`aab-diff.js` 重算紅黃項與金絲雀，不信報告裡的紅黃與 pass；報告比的舊版也要是 `--old-aab` 這一包。確認清單用閘門自己收的 `--ack`（人寫的那份）；放行參數照報告記的。舊版是不是真的 Play 現行版，閘門看不到 Play，只能核對報告有寫；跑的人要從 Play Console「所有應用程式套件」確認。
    - **版本碼（#102 第三、四輪）：** 閘門照 protobuf 結構讀兩包 manifest 裡 Android 真正用的整數（compiled_item），字串欄位要是純十進位而且跟整數相等，不然擋；新舊版本碼都要跟報告一樣，新的要比舊的大。新舊兩包不到 3 個檔不同也擋（正常發版 index.html、sw.js、manifest 都會變）。七種金絲雀逐項核對（第九輪起）。
    - **還擋不了的（#102 第六輪照實寫）：** 做一包假的「舊版」其實不難：從真的舊版拿出 manifest 等原檔，放進一個改過的包，版本碼、字串和整數就都對得上，再多改幾個檔就過了「變動不到 3 個檔」那一條。閘門現在只能確認新舊兩包彼此一致，**確認不了舊包真的是 Play 上那一包**。W91c（12/3）起由下一條「舊版綁標籤」擋。
    - **舊版綁標籤（W91c，12/3 起）：** 閘門照舊包 manifest 裡的 versionCode，從公開倉庫（origin）拿 `android-<舊版 versionCode>` 標籤（不信本機同名標籤），讀標籤說明記的安裝包 SHA-256（CI 打的寫「安裝包 SHA-256：…」，W32 手補的寫「AAB SHA-256 …」，兩種都認；一個都沒有或有兩個不同的都算讀不到）。`--old-aab` 這一包的 SHA-256 要剛好等於它；沒有標籤、不是附註標籤、沒記雜湊、對不上，一律不能送審、不能豁免。所以 26112104、26112604、26113006 這三個沒記雜湊的舊標籤不能拿來當舊版；26120201 起的標籤有記。舊版一律用從 Play 下載、或建包當時封存的原檔。
    - **檔名先正規化（W91b，12/2 起）：** 每條規則都比對兩次，一次用 zip 裡的原名、一次用正規化後的名字，有一次中就算。正規化是把反斜線換成 `/`、合併連續的 `//`、去掉 `./` 和 `..`。所以 `data/docs//verification-log.txt`、`data\docs\evidence\x.png` 這類寫法也會被擋。報告和確認碼照舊用原名。
    - **硬規則（任何放行參數、確認清單都放不過，#102 第九輪起）：**
      - 可能含金鑰的檔（`.jks`、`.env` 等）：帶著就紅。
      - 首頁素材：`data/homemap/` 底下，或在 P0-IMG 首頁離線必要素材名單上（`bundle-home-assets.js` 的 `required`，含各朝代的 icons、canying；#102 第十輪起）。拿掉，或**只要比舊版小**（W91d 起；原本縮到 60% 以上只算黃、確認後就過），就紅。首頁素材從 26112023 到 26113006 共 8 個真包一個都沒變過，所以變小幾乎都是壞圖；真的要重新壓縮首頁素材，要先改這條規則（計分規則 PR），不能用參數或確認碼過。變大或同大小不報。工具鎖定 AAB-DIFF 也鎖 `bundle-home-assets.js`，名單被改小會被擋。
      - 驗證紀錄（`verification-log*`，在哪一層都算；W91b 起）、證據頁（含 `data/docs/evidence/` 子資料夾，以及網頁根目錄、APK 根目錄的 `evidence*`，例如 `evidence.html`；大小寫不分）、說明文件（任何一層、檔名以 `AGENTS` 或 `CLAUDE` 開頭、副檔名 `.md` 或 `.txt`，不分大小寫，例如 `AGENTS.bak.md`、`agents-notes.md`、`CLAUDE_old.txt`；W91d 起，原本只認 `AGENTS.md`、`CLAUDE.md`）、`releases/`：新版帶著就紅，不管舊版有沒有（26112301 漏的就是舊版本來就帶著的這一類）。舊版帶著、新版拿掉的不算紅，列在報告「照規則不算」那一節，不用寫放行參數。
      - debug 檔（`.map`、`.log`、`.bak`、`tools/test-*.js` 等）：新版帶著就紅，不管舊版有沒有（W91d 起，比照金鑰規則；原本只查新增的）。只有 `BUNDLE-METADATA/` 和 GPL 重建紀錄 `build.log` 不算，而且要是原名（正規化後跟原名一樣）。舊版帶著、新版拿掉的列在「照規則不算」。
      - 程式、結構、引擎與 3D 模型檔（html、js、css、dex、so、pb、xml、arsc、wasm、nnue、glb、gltf）被截斷（W91d 起；#387 起從 js、css、html 擴到 json 以外的全部程式類，json 另外是縮到不到 2 位元組就紅，見本段最後）：縮到原本 10% 以下，或縮到 64 位元組以下而且不到原本一半，就紅，`--expect-shrunk` 放不過。10% 跟一般檔「大幅縮小」的門檻一樣；正常改版不會讓程式檔一次少九成（3D 模型減面、引擎換小一點也不會少到九成）。64 位元組是程式檔縮小判斷的下限（真包裡有 20 位元組的 `base/res/drawable/abc_ratingbar_*.xml`，新舊版一樣大，目前門檻下沒有誤報）。json 不套比例門檻（資料清單可能真的清空），照舊是縮到 60% 以下紅、可用參數放行；但從 2 位元組以上縮到 2 位元組以下（1 位元組）一律紅、參數放不過（#387 複審：清空至少是 `[]` 或 `{}`，真包最小的 json 是 3 位元組）。
      - **週四候選包要注意：** 網頁發布檔如果還帶著上面那類說明文件，候選包會直接紅，要先拿掉再建包。現行 26112401 帶著 `data/docs/evidence.md`（網頁版的「✅ 自動測試紀錄」頁，589 KB）。原生版設定頁本來就不開這份（`05-settings.js` 的 `XQDOC_NATOK` 白名單沒有它，11/17 App Store 審查定的），所以**它不該進安裝包**：週四建包的變體設定 `webRemove` 要加上 `data/docs/evidence.md`（26112401 只拿掉 `data/docs/evidence/` 資料夾）。拿掉後產物比對會把它列在「照規則不算」，不用寫放行參數。
    - 黃項：人看過後把報告裡的確認碼寫進 `--ack` 清單再跑（aab-diff 與閘門用同一份）；紅項不能確認。新增的檔不在現行包本來就有的位置（例如根目錄多了其他說明檔）算黃。zip 裡的檔名本身不正規（有反斜線、連續 `//`、`./` 或 `..`），又沒有被硬規則判紅的，也算黃（W91b）：Android 不會把它當成同一個路徑，素材可能其實沒到位。
    - 金絲雀：`aab-diff.js` 每次都從這個候選包自己做七種壞樣本，用同一套參數與確認清單判斷，少一種沒抓到，報告就 `pass: false`，閘門也逐項核對、擋下。七種分兩類：
      - **證明硬規則還活著**（放行參數動不了，應該永遠抓到）：刪一個首頁素材（home）、多帶一個 `.jks`（jks）、多帶一個 `.map`（debug）。
      - **偵測放太寬的參數**（參數蓋到一般素材或一般檔就失靈）：刪一張非首頁素材（media，對 `--expect-removed`）、把一張非首頁素材縮成 131 位元組（shrink，對 `--expect-shrunk`）、多一個沒確認的根目錄說明檔（yellow，對 `--expect-added` 和確認清單；W91d 起檔名改成 `stray-canary-*.md`，因為 `AGENTS*.md` 已經是硬規則紅）、把一個 js 縮成 0 位元組（zeroJs）。
      - 新增檔的那幾種，檔名新舊兩包都沒有。
      - **每種抽多個樣本（W91c，12/3 起）：** 每種金絲雀不再只抽排序第一的那個檔，改抽頭、中、尾三個（候選不到三個就全抽），每個樣本各做一包、各自比對，全部都抓到才算這種有效。新造檔名的 jks、debug 放在網頁根目錄、`data/`、`base/res/raw/` 三處，yellow 放在網頁根目錄、`base/assets/`、包的根目錄三處（`data/` 底下新增本來就允許，不會亮黃）。報告和收據逐筆列出每個樣本。
    - **還擋不了的（#102 複審照實寫）：** 一般素材（非首頁）用「窄的」參數放行，例如只放行某一張公園圖大幅縮小或拿掉；那張圖如果真的壞了，硬規則和金絲雀都看不出來。所以放行參數一律原樣印在閘門輸出與收據裡，參數的鍵名和值、檔名、確認碼裡的換行等控制字元會印成 `\u000a` 這種跳脫字元。**送審前要有人看過「放行」那一節**，不能只看金絲雀通過。
    - **還擋不了的（W91d 照實寫）：**
      - 首頁素材換成一樣大或更大的壞圖：只比大小和 CRC，看不出來（P0-IMG 逐項核對首頁必要素材的雜湊是第二道防線）。
      - json 截到 2 位元組以上的很小（例如 20000 → 2），配窄的 `--expect-shrunk` 照舊能放行；資料清單可能真的清空成 `[]`，所以不套比例門檻。截到 1 位元組、0 位元組不能放；dex、so、wasm 等 #387 起已改成硬規則紅。
    - 確認清單只用閘門自己收的 `--ack`；報告裡記的 ack 不算數。
    - 閘門會印出舊版 versionCode、放行參數、重算結果，確認過的黃項確認碼逐筆印出；通過時寫出 `--diff-receipt` 收據 JSON（送審 AAB、舊版、新版版本碼、放行參數原樣、確認碼逐筆、工具雜湊），送審收據附這份。W91c 起收據另外逐筆列：照參數放行的檔（`allowedFiles`：檔名、內容碼、原因）、新舊有差異的檔（`changedFiles`：拿掉／新增／改變）、金絲雀每種抽到的樣本（`canarySamples`）、舊版綁到的標籤（`oldTag`：名字、標籤物件、記的 SHA-256）；沒通過時，紅項、沒確認的黃項、照參數放行的檔逐筆印出。
  - **模擬器關機要確認 qemu 真的結束（W358，2026-12-07 起）：** 上面 P0-3D 的報告（`check-3d.js`）是在模擬器上跑的。跑完關模擬器時，`adb emu kill` 回 OK 不代表模擬器真的關了。2026-12-07 跑 P0-3D 時就是回了 OK，`qemu-system` 程序卻還在，後面卡了 17 分鐘。所以關機要這樣做：
    - `adb -s <序號> emu kill` 之後等 10 秒，再數 `qemu-system` 程序還剩幾個：
      - Windows（PowerShell）：`(Get-Process qemu-system* -ErrorAction SilentlyContinue | Measure-Object).Count` 要是 0。
      - macOS／Linux：`pgrep -f qemu-system` 要沒有輸出。
    - 等 10 秒還在，才強制結束（Windows 用 `Stop-Process -Force`，macOS／Linux 用 `kill -9`）。
    - 強制結束前，先確認那是自己開的那一台（例如命令列帶的 `-avd` 名稱、埠號對得上）。同一台機器一次只開一台模擬器，別人正在用的不要關。
    - 關完再數一次，是 0 才算關好；把剩幾個記進跑法紀錄。

| versionCode | versionName | 種類 | 網頁基底 | 原生原始碼 | 對應程度 |
|---|---|---|---|---|---|
| 26122402 | 20261224-0918 | 全離線（Google Play 正式版） | `1a62240` | `variants/offline-26122402`（main 提交 `97a0fca`） | 驗收中，尚未送 Play（iMac 建包，P0 閘門還沒跑完；26122301、26122401 沒有送，由這版取代）；AAB SHA-256 `88474a854f84d34e…` |
| 26122203 | 20261222-1115 | 全離線（Google Play 正式版） | `24d7812` | `variants/offline-26122203`（在 `android-26122203` 標籤說明的提交 `37b575e`） | 12/22 14:36 送 Play 正式軌（iMac 建包，P0 閘門通過）；AAB SHA-256 `753c7df34f1516d4…` |
| 26122102 | 20261221-1123 | 全離線（Google Play 正式版） | `19f91ae` | `variants/offline-26122102`（在 `android-26122102` 標籤說明的提交 `eb6628d`） | 12/21 13:41 送 Play 正式軌審查（iMac 建包，P0 閘門通過；26122101 因 3D 黑半邊沒送、由這版取代）；AAB SHA-256 `c0b4532d7110ca3d…` |
| 26120802 | 20261208-2113 | 全離線（Google Play 正式版） | `9b5ece7` | `variants/offline-26120901` | ✅ 已推出（12/21 用 Play API 讀到它是正式軌現行版，之後由 26122102 取代）；AAB SHA-256 `de8958de2a2733f2…` |
| 26120801 | 20261208-0520 | 全離線（Google Play 正式版） | `3cbcad2` | `variants/offline-26120901`（在 `android-26120801` 標籤的提交 `7da65e5`） | ✅ 12/08 送審、當天推出；AAB SHA-256 `51ec23f20115113d…` |
| 26120701 | 20261207-0127 | 全離線（Google Play 正式版） | `53027fb` | `variants/offline-26120901`（在 `android-26120701` 標籤的提交 `183a15e`） | ✅ 12/07 送審、當天推出；AAB SHA-256 `a3845553bc855ffa…` |
| 26120302 | 20261203-1526-offline | 全離線（Google Play 正式版） | `62f414d` | `variants/offline-26120302` | ✅ 完整：建包用的變體檔跟 main 逐位元相同；AAB SHA-256 `852403cc8a5766a3…`；12/07 補 `android-26120302` 標籤 |
| 26112104 | 20261121-0643-mini | 封測小包 | `2ca12e1` | `variants/mini-26112104` | ✅ 完整：網頁套差異後與 AAB 逐位元相同；原生檔建置後未改 |
| 26112103 | 20261121-0133-mini-w30 | 封測小包 | `fff2b9f` | `variants/mini-26112103` | ✅ 完整：同上（原生檔與 26112104 相同） |
| 26112102 | 20261121-0133-mini | 封測小包 | `fff2b9f` | `variants/mini-26112102` | ⚠️ 缺 1 檔：`XQCdnFallback.java` 舊版（之後被 W30 改寫，沒有另外留存）；其餘完整 |
| 26112023 | 20261120-1902 | 全離線 | `dc04ae4` | `variants/offline-26112023` | ✅ 完整（網頁逐位元相同；原生檔建置後未改） |
| 26112021 | 20261120-1406-w21 | 全離線 | `3355041` | `variants/offline-26112021` | ✅ 完整（同上） |
| 26112016 | 20261120-1406 | 瘦身版 | `3355041` | 網頁同 `variants/offline-26112021` 的 `web-overlay`；原生 — | ⚠️ 部分：iMac 留存的 AAB（SHA-256 `43d9b848a1ab1747…`）拆包核對，網頁用 `3355041` 套 `offline-26112021/web-overlay/index.html.patch` 後逐位元相同；原生 Java 原始碼沒有留存，只剩編譯後的 dex（原生修正 3 項：retire-pwa-cache-recheck、no-cold-start-webview-prompt、local-3d-board-controls-docked） |
| 26112007 | 20261120-0260 | 待查 | 待查 | — | ❌ 缺口：Windows、iMac 都沒有留存 AAB 與建置資料夾 |
| 26111922 | 20261119-2251 | 待查 | 待查 | — | ❌ 缺口：Windows、iMac 都沒有留存 AAB 與建置資料夾 |
| 26111817 | 20261118-1740 | 瘦身版 | 待查 | 推定為公開倉庫 11/18 匯出的 `source/xiangqi-android`（未驗證） | ❌ 缺口：未驗證 |
| 26111814 | 20261118-1423 | 瘦身版 | 待查 | 同上（未驗證） | ❌ 缺口：未驗證 |

**缺口的後續處理**：其餘缺口版本可以從 Play Console 下載原始 AAB，把網頁拆出來核對，原生 Java 則只剩編譯後的形式。目前測試軌上只開放最新的 26112104，較早的版本都已被取代。
