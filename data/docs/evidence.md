# 驗證紀錄（版本 20261224-0918）

這一頁讓任何人核對：這一版的程式跑過下面這些自動測試，以及每一項測試到底驗了什麼。

- 執行編號：gh-51482562939-2（Node.js v24.24.0；這一頁、驗證紀錄 verify-all.js、測試分類報表是同一次執行產生的；比對時這一行與下一行不算）
- 產生時間：2026-12-24 09:30:14（臺灣時間）
- 結果（四欄分開，不要只看總數）：共 6306 項＝**通過 6165**、**失敗 0**、**略過 141**（這個環境跑不了、沒有執行，不算通過；逐項原因見〈略過〉）；另有**預期失敗 0**
- 測試對象：公開倉庫的 `source/`（1491 個檔，樹雜湊 SHA-256 `c0b2e431702c177619c48850ce899bc78dc4deb5d31360f62a20208812683c80`），對應的發布版：`20261224-0918`。開發者電腦上還沒發布的修改不在這份測試裡。
- `source/` 沒放的測試檔有 37 個（要讀不公開的資料、要接不公開的營運程式，或指令排除），原因逐檔寫在 `source/STAGE-MANIFEST.json` 的 excludedTests。

## 略過（沒有執行，不算通過）

下面這幾項在這份環境裡跑不了（要讀只在開發者電腦的素材、工具或網路），測試自己判斷後略過；不算進通過數，也不算失敗。

- ﹣ 〔原始碼〕11/13 0452 驗證紀錄：4 步全過、沒有使用者資料夾路徑或 CR（test-android-roadmap.js；0452 驗證紀錄只在開發者電腦的 opensource-stage/，公開副本沒有）
- ﹣ 配樂檔 bh_6～10 與新曲名都在（配樂只放 CDN）（test-bh-sg-bgm-1116.js；沒有 data/bgm/blackhole 配樂與新曲名（只放 CDN，公開副本沒有））
- ﹣ ④ 載入量：一般首頁不載 bossfx3d.js、不預載 data/bhtd；素材都放在 art/bhtd（build-site 複製到 data/bhtd）（test-bhfx.js；要讀只在開發者電腦的素材 art/bhtd（魔王模型、特效圖只放 CDN；公開副本沒有，開發者電腦上照跑））
- ﹣ 冬季圖、長卷都在（換季只是換哪一張，沒有新圖要畫）；載不到有退路（test-daynight-1117.js；沒有季節首頁圖（只放 CDN，公開副本沒有））
- ﹣ 07s4-passmap（禁改檔）的改動寫在 reps-next.json，以線上 pub.html 為底每組只命中 1 次（test-daynight-1117.js；公開副本：這項檢查開發者電腦上的發版暫存檔，不在公開副本跑（11/17 1757 證據補））
- ﹣ 配樂檔與新曲名都在（配樂只放 CDN）（test-extra-bgm-1116.js；沒有 data/bgm 配樂與新曲名（只放 CDN，公開副本沒有））
- ﹣ Pikafish 跟建置紀錄一致（W57：原本寫在上一支裡，沒有紀錄時直接 return 會被算成通過，拆出來明列略過）（test-fdroid-evidence.js；沒有 xiangqi-wasm/build-record.json（Pikafish 重編紀錄只在開發者電腦））
- ﹣ 〔混合〕去背圖的尺寸跟出圖工具記的一樣（位置表是照這些尺寸排的）（test-gx-gatepano.js；去背圖只在開發者電腦與 CDN，公開副本沒有 art/gxgate）
- ﹣ 評比循環工具不在這個副本，跳過（test-handoff-facts.js；沒有 handoff-facts.js）
- ﹣ 登記的每個變體都有左右兩屏的圖（864×1376＝一屏 768＋多蓋中間那屏 96），中間那屏也在；而且工具的 BAND 跟樣式的 112.5% 對得上（test-home-pano.js；要讀只在開發者電腦的出圖工具 tools/homemap_pano.py 和 art/homemap 原圖（公開副本沒有；開發者電腦上照跑））
- ﹣ 樂棚：103 首曲名都翻得出（加《》也是），英文各不相同、首字大寫；內建原有的 3 首照內建（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 雲河七星卡冊：最上面兩行（換數字）、每張卡的副標（七種棋子 × 十三個朝代 × 練滿沒練滿）、帶她／他／他們出門（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 星塵天賦樹：全隊共用；每位最多點亮 N 個、（🔒）Lv N 解鎖，換數字都翻得出（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 內建翻得出的照內建；單獨一個棋子字不翻（黑洞頭像圈、星槎棋子章放不下英文）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 起航頁與「還不能起航」：說書人每一站的預告、本站歷練（換數字、各站）、五件事的勾、按鈕與說明（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 棋話一頁：13 站＋終章的三行棋理、口訣、主場角色的話、章名、星槎小知識、這一朝的棋；入口與頁名同一個英文（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 七星來訪：七位每一句台詞、請託的三句（{名} 換七位小名、{你} 換你／妳）都翻得出；🚪 來串門子／🎁 回來了（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 設定頁：本命棋子那一句（七種棋子 × 夥伴名字）、旅途插曲說明（換次數）；官階是保留字不翻（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 星門圍城 11/17 新字串：資料卡（原本／被打降／天賦／護帥）、攻擊預覽「防 D→D1」、跳字、短提示（七種棋子）、序章教學句（兩種結尾）、缺資料的舊句（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 3 批（候選版 0239）：官階說明（秦、漢）、星門圍城選關（21 招鎖住的、序章 C3、天賦、目標首字大寫）、對局頁（回合數、靈、開局教學句、1～12 關的話與提示）、書架、園子地名（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 4 批：星門圍城規則內文（小標後面那段）、選關卡名與目標列（易／中／難 1～8）、天賦鈕、下一波（門、棋種）、加到主畫面、結算（首破、打了 N 回合、看星盤）、幻譜星門（十三星的勝利條件與台詞）、回園子對局（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 5 批：星門預告（門・棋、延遲過／入侵）、齊轍木棋靈那句、書架小人的動作台詞與長按提示、對局頁（18 級電腦說明、棋規摺疊列與說明、3D 操作提示）、幻譜星門結果第一行、引擎下載提示（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 用詞統一：星輝＝Starshine（不跟內建 星芒＝Starglow 撞）、修為＝XP、星塵＝Stardust；天賦樹分號後小寫；外掛裡城子＝Chengzi（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 6 批（測試員 B 第 6 輪 N6-2）：快速對局 3D 園子縮放提示「A到B有多遠？往外看就知道！」（park3d.js MH_CITY 十二朝每一對）、小字「一直按右下角的「－」」、第一次拉遠的「原來我們在這裡・城」；星門圍城開局 toast（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 7 批 P2-2／P2-3：3D 封面名言的白話說明與出處（名言本身照古文）、「點一下畫面就進園子」、進園子 toast（各種 BOTN 名字）、3D 走棋提示整句（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 7 批 P2-4：星樞棋局封面副標、黑洞偏航視窗（星門圍城／急襲／星樞棋局、第一次必定偏航）、七星全名說話（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 7 批 P2-5：我的角色——七星的「朝代・出生年・幾歲上船」（pat，各朝代、公元前後）、金印 N／13、官階、書齋可點物件（各朝顯示名）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 7 批 P2-6：古戰場大標（各朝）、地圖地名（labels.json 全部）、戰役名（battles2.json 全部）、地圖上的短名（btMapName：去掉 Battle of／Siege of／Campaign、（約）＝(approx.)）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 8 批 P2-1：我的角色視窗「？」細則（黑洞裡的數值兩句）、我的角色頁「黑洞裡的你」底下那句（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 8 批 P2-2：設定 → 棋盤 3D 效能紀錄（目前／上次在園子、每秒幾幀、省電開關、原因、上次進場幾秒、園子沒開著）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 8 批 P3-1：3D 走棋提示裡的按鈕名跟 3D 畫面左下那顆按鈕一樣（▦ 2D board）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 8 批 P3-3：雲河七星一律叫 Cloud River Seven Stars（我的角色視窗的按鈕、卡冊標題、返回鈕、小說書名），不再有 Seven Stars of (the) Cloud River；只有「七星」的照舊（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 8 批（測試員 B）古戰場地圖：直式手機每朝每卷的英文戰役名、地名都在取景框裡（太長的戰役名折行、靠邊往內收）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 9 批 P2-2：3D 效能紀錄的幀數、秒數、記憶體有小數也翻得出（park3d perf fps＝四捨五入到 0.1）；#pkPwNow 是單一文字節點（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ N9-1 古戰場（星槎還沒停靠）：「船艙沒有古戰場。…擂台旁邊就有「⚔ 古戰場」。」整句翻（台／臺兩種寫法），不再半中半英（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 9 批 古戰場滿版地圖：英文時地名、戰役名不放進上緣被頁名條和「卷」分頁蓋住的那一條（約 104px）；左右也還在框裡（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 10 批 N10-3 古戰場戰役清單：「N・戰役名（⭐）」、年代各種寫法、「年代・狀態」、卷的開放條件、卷標頭——每朝每卷整組翻得出（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 10 批 N10-4 古戰場英文戰役名：直式、橫式每朝每卷，標籤互相不重疊（估計的字框）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 10 批 C-7 官階＝Rank：說明句、讀螢幕名稱「官階 X」（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 12 批 古戰場：直式 375×812、390×844，橫式 812×375、844×390，中英文——標籤（地名＋戰役名）不重疊、戰役點完整在看得到的範圍（不在頁名條／卷分頁、清單鈕底下）、清單鈕在畫面內、字級跟直式差不多（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 13 批 古戰場（保守估算）：直式 375×812、390×844，橫式 812×375、844×390，中英文——標籤不壓任何戰役點的外圈（含自己）、不壓別的標籤、不進分頁列和清單鈕；秦卷一的桂陵／伊闕、第 4 場四行標籤特別點名（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 14 批 古戰場：秦卷一、漢卷一、隋卷二（加上每朝每卷）直式兩種、橫式兩種尺寸，中英文——戰役名中心離自己的點比離別的點都近、離自己的點不超過 2.5 個字高；做不到的有細引線連回自己的點（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 15 批 古戰場橫式（812×375、844×390 抽屜開／沒開）每朝每卷、中英文：不輸出戰役名、引線，只有編號（字至少 11px）；點與編號不進分頁列、清單鈕；地名不壓點、不互壓；同一卷排兩次一樣（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 第 15 批 N15-1 古戰場抽屜：計謀、道理、殘局題、難度各自一個節點翻得出；「年代・甲 對 乙（人）」組合格式（pat，名字翻不出照原文）（test-i18n-ext-1117.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 〔重現〕測試員看到的三個 404：漢朝 🎉、經典 🎉、漢朝 📱 都改要有畫的那一朝（test-icon-gap-1117.js；沒有 data/icons 圖示（只放 CDN，公開副本沒有））
- ﹣ 〔全部對檔〕每個圖示名 × 每一朝：icoSrc 要的檔都在（不再先 404 才借）（test-icon-gap-1117.js；沒有 data/icons 圖示（只放 CDN，公開副本沒有））
- ﹣ 〔對照〕拿掉修補（舊 icoSrc）就會要到不存在的檔（test-icon-gap-1117.js；沒有 data/icons 圖示（只放 CDN，公開副本沒有））
- ﹣ 〔原始碼〕G-2（P1）：App 隱私申報 app-privacy.md 也照實際用途寫相機（拍照附圖），沒有掃 QR 的舊說法（test-imac-g1514.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ G-4：審查備註、App 隱私申報照建置內容：Notes 不寫 Game Center、小工具（另外放「裝了 --gc-widget 才換上」那一段）；申報表標註只有那種建置才有（test-imac-g1514.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 〔原始碼〕D1：App Store 上架文案（metadata.md、app-privacy.md）也沒有 hungshengc（test-imac-g1514.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 〔原始碼〕D2：App 隱私申報保留三個匿名開關並寫理由；商店描述也寫了（appstore/）（test-imac-g1514.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ H P2（準則 2.3）：商店描述照畫面寫 18 級（新手～專3・全力），不再寫「入門到大師共八個難度」；其他數字對過（test-imac-h1514.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ K P2-5：全站地圖、今日推薦、棋理頁不再寫「小實驗：」；英文同步；功能（網址）不動（test-imac-hfk-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 〔原始碼〕iOS 隱私申報 app-privacy.md 也寫了問小帥的 Google／Gemini 按鈕已經拿掉（test-imac-hfk-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 〔原始碼〕App Store 審查備註 metadata.md：檢舉 7 天的待勾項目勾掉、英文也寫（test-imac-hfk-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ I P2：英文誤譯（家長設定「分」→ min、存好 → Save）、音效圖鑑與換手機說明、3D 泡泡、驛路文牒字太小、官印英文直排、首頁頂欄英文換行、狀態列跟著畫面亮暗（test-imac-i1757.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ P2：商店描述照實寫「錯棋重練」只收跟電腦對局裡走錯的步（中英）（test-imac-j1757.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ P2-1：術語碑介面英文——分類鈕（含「棋形」「俗語」）、搜尋提示；「目前選哪個」看 data-c 不看鈕上的字；示範鈕（test-imac-v1514.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 〔混合〕漕船圖（開發者 11/22「這船太醜了 找gemini畫圖」）：原檔 webp、大小合理；讀不到退回程式畫的 SVG（test-jh-canal-1122.js；沒有 xiangqi-db/art/canal/barge.webp（美術原檔只在開發者電腦，公開副本沒有））
- ﹣ 審查備註：改成「照手機系統語言、要看中文到設定切換」，中英都有；CRLF 也在 4000 字內（test-lang-default-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 必改 1：真實引擎資料（xiangqi-db/analysis-cache.json）裡走進殺棋的步，還原後都不是正著、穩著（test-mathmodel-1046.js；沒有 analysis-cache.json）
- ﹣ 必改 4：calibrate-grades.js 只用最新 MXS 版本的盤（v1、v2 的新總分算法不同，不混算）（test-mathmodel-1046.js；沒有 calibrate-grades.js（校正工具只在開發者電腦，公開副本沒有））
- ﹣ ChatGPT 重評 ②：calibrate-grades.js 遇到同分堆積（80 盤 79 分、20 盤 95 分）門檻不重疊——原本 [95,79,79,79]，現在強制各差 1 分並警告不可靠（test-mathmodel-1046.js；沒有 calibrate-grades.js（校正工具只在開發者電腦，公開副本沒有））
- ﹣ 〔原始碼〕第 3 項：外部公式參考文件寫著固定的 commit、檔案路徑與 blob 雜湊、取用日期，逐條列自訂差異（test-mathmodel-79.js；沒有 story/數學模型_外部公式參考.md（文件只在開發者電腦，公開副本沒有））
- ﹣ 〔原始碼〕P1：預先驗證方案 v1.1 補了重評指出的五處——三種結果與 5～8 灰區、ρ／κ 的用途理由與量表、等頻分箱、反推缺漏不是隨機、盲評的資料路徑與洩漏；修訂紀錄有 v1.1；v1 保留（test-mathmodel-80.js；沒有 story/數學模型_預先驗證方案_v1.1.md（文件只在開發者電腦，公開副本沒有））
- ﹣ 〔原始碼〕預先驗證方案 v1.2：B1 差 1 級的規則、截點的敏感度與適用範圍、上下界只對單調統計量有效、已決定的事、算法三角對照能回答與不能回答什麼；v1.1、v1 保留（test-mathmodel-81.js；沒有 story/數學模型_預先驗證方案_v1.2.md（文件只在開發者電腦，公開副本沒有））
- ﹣ 〔原始碼〕外部公式參考 v2：殺棋整點寫成跟 Lichess 相同、封頂維持 ±2000；三種對照算法各有定義、固定的出處與適用限制（test-mathmodel-81.js；沒有 story/數學模型_外部公式參考.md（文件只在開發者電腦，公開副本沒有））
- ﹣ 〔原始碼〕預先驗證方案 v1.3：三類證據分開、分流數字不是通過條件、mm 的名稱、便利樣本、總結的精確規格、併入開發者決定；v1.2 凍結不動（雜湊跟紀錄一樣）（test-mathmodel-82.js；沒有 story/數學模型_預先驗證方案_v1.3.md（文件只在開發者電腦，公開副本沒有））
- ﹣ 預算敏感度的結果文件寫明它只檢查分析可靠性（W57：從上一支拆出，沒有文件時明列略過）（test-mathmodel-82.js；沒有 story/數學模型_引擎預算敏感度_1115.md（故事稿資料夾不公開））
- ﹣ 〔原始碼〕App 隱私申報 app-privacy.md 跟 privacy.md 同一套說法（送過意見回饋才在開 App 時下載修正清單；隱私標籤不另外勾選）（test-netfetch-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 千秋盃虛擬棋客由裁判台代簽：開局寫棋客座位的一次性公開金鑰（sv 2）；棋客的棋步、認輸有簽名，真人、觀眾、裁判台都收；簽好名的盤照常計分（test-noscore.js；要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））
- ﹣ 冒充棋客、重放：沒簽名的棋客認輸、用自己的金鑰冒簽、把棋客在別盤的真簽名搬過來、把棋客舊的那步換更大的 rev 重送——真人、觀眾、裁判台都不收，積分和賽果都不變（test-noscore.js；要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））
- ﹣ 簽署完成前禁止計分入口：舊裁判台（sv 1）開的盤、棋客座位沒有金鑰——棋客沒簽名的認輸照舊收（相容），但這盤不進正式積分（test-noscore.js；要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））
- ﹣ 〔原始碼〕棋客程式交給裁判台代簽；裁判台開局寫 sv 2、棋客金鑰只在記憶體；App 的計分入口有三道門（test-noscore.js；要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））
- ﹣ 外掛字典只放 CDN，公開副本沒有：這支檢查略過（test-osc-en-1118.js；沒有 xiangqi-db/i18n-en.json（只放 CDN，公開副本沒有））
- ﹣ 過場圖檔都在（art 原圖與 site/data 成品；圖只放 CDN）（test-pjc-joincut-1116.js；沒有 art/ptyjoin 過場圖（只放 CDN，公開副本沒有））
- ﹣ 渡口上色圖都在（場景圖只放 CDN）（test-port-yz-color-1116.js；沒有 data/shipmap 場景圖（只放 CDN，公開副本沒有））
- ﹣ D P2-1：開場、選格、存檔讀檔畫面的字都翻得出（組合字串用 pat）（test-r18-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ D P3-2：大廳「📜 名冊 N」每個數字都翻成 Roster N（test-r18-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ E-1：審查備註照實際畫面（沒有底部分頁列、🗺 地圖、新手練習），Notes 不超過 4000 字（test-r18-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ D P2-2：開場電影字幕（OP_FILM1／2、分頁版、標題、序局提示）、序局視窗的操作說明全部翻得出（test-r19-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ D P2-3：省電模式、四顆靜音鈕的 aria-label 有英文（test-r19-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ D P2-4：我的角色牆上的東西（名稱＋會變的數字）、快速對局視角鈕、古戰場的 aria-label 都翻得出（test-r19-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ D P2-4：主要頁面的 aria-label／title 純文字值，英文介面都翻得出（07i18n 外掛字典合起來掃）（test-r19-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ E19-2／E19-3：審查備註 Native 段寫 Game Center、每日提醒、今日茶單的位置；設定標籤點兩下、對局中換頁確認；Notes 在 4000 字內（test-r19-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ E19-5：每日同題題頭（編號、一口／一盞／一壺、再解一次／補玩）和古譜出處（書名＋局號）都翻成英文（test-r19-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ D N4：測試員 D 畫面掃描抓到的動態 aria-label，英文都翻得出（名字、古譜題名照原文的除外）（test-r20-dbe-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ D N5：codex、guess、coop、arena、xiaohan、weekly、返回鈕、大廳取名、today 的介面文字有英文（test-r20-dbe-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ B N20-3／N20-4：卡冊 Lv 100 寫「已滿級」不寫分數；＋星輝、陪你走按鈕 44 高（test-r20-dbe-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ B N20-6：星門圍城第一次破關的結算分開標首勝獎勵（成長列另含闖關星）；獎勵邏輯不動（test-r20-dbe-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ E N20-2／N20-6：審查備註照實際行為寫（點一下就走過去、選了目的地才問、取名視窗）；CRLF 算也 ≤4000（test-r20-dbe-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 77：組起來的讀螢幕名稱分段翻（翻不出的局名留原文，旁邊是中文用「，」）；canvas 的 aria 也翻；字典晚到時重算 axm 名字（test-r21-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 78：#/pos 擺局頁說明整句有英文（test-r21-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 74：合作殘譜英文：說明、7 題目標、殘篇閣標題（🧩 換成圖之後）；粗體後面接的字前面有空格（test-r21-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ S7：錯棋重練每一題的提示行（前面有「🔁 第 N 步：」）整行英文；棋評用語（妙著、正著、穩著、緩著、失著、敗著）都有英文（test-r22-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ S5／R22-3：殘篇閣 AI 按鈕、7 題開場泡泡有英文；R22-5 擂主卡主按鈕和擂台提示（test-r22-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ S1：#/theme 清單的說明列（說明・N 題・正確率 N%）英文（test-r22-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ T1：錯棋重練其他幾句（開頭那行、評分中、練會了）中文樣板英文介面都翻得出；中文版的「・再錯一次就給提示」也有句型（test-r23-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ T2：電腦棋手出問題時狀態列的三種訊息、src/local.js 其他給玩家看的訊息，英文介面翻得出（放進 DOM 的字只補字典、不改 src）（test-r23-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ T5：擂台 3D 入場過場的兩行字（park3d.js 放進 DOM 的）英文介面翻得出，不用改 src（test-r23-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ R23-2：系統給的預設名字「棋友＋4 碼」（net.js、舊版預設名）英文介面顯示 Player ＋4 碼；玩家自己取的名字不動；不改 src/net.js（test-r23-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ U1：斷網提示、說明視窗英文（冒號後有空格）；頂欄離線牌疊在時辰鐘上面、窄螢幕英文只留 📴（test-r24-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ U2：評語泡泡「⚠ 這手讓對方下一手可以吃你的…（著法）。」整句英文、著法 WXF；結算「先看這一步」英文整句（不黏字）、按鈕 View ›；分析中提示（test-r24-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ U4：讀螢幕播報區的固定句（載入中／完成、象棋引擎、靜音切換、棋鐘提醒）英文（test-r24-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ V1：結算視窗的分析中（📈 正在評這盤、還有 N 步在分析、還有 N 步還沒分析完）英文（test-r25-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 系統稱號（07x4 LBS_PLACE×LBS_ROLE，576 種）英文介面顯示成「地名 角色」；24 個角色英文不重複；傳出去的名字（07x4 原始碼）不變（test-r25-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ N25-3：棋譜頁、#/db 的對局標題「紅方 對 黑方」英文（你、石桌往事・、Pikafish 第 N 級、積分挑戰、獎勵都翻；玩家自取的名字照原文）；N25-4 只剩 1 步用單數（test-r25-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ W2：關鍵一步解說英文版（34 個真實局面）——每一行都是英文、著法 WXF、評等用現有六個英文詞；有分析中的那行也翻（test-r26-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ W2：「為什麼不好」（05-settings mflWhy）每一種句型 × 每一種棋子都翻得出（棋子名英文、著法 WXF），外掛字典的 p 型（test-r26-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ W2：一般步的評語（gradeNote、⚠ 後果、建議走法、實際走的箭頭）英文時一行一行翻；評等說明泡泡（tmxPlainEn）英文（test-r26-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ W2：中文照舊——mkNote、tmxPlain、記譜提示泡泡的中文原文沒動；英文分支只在 i18nLang()=="en" 時走（test-r26-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ X4：英文頁名「Dynasty Arena」大寫（專有名詞，跟「How does the Dynasty Arena work?」一致）（test-r27-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ X1：英文檢討頁逐步看棋的狀態列整句英文——著法 WXF、評等半形方括號、局面句英文；可以換行不截斷；中文照舊（test-r27-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ Y1：自由走棋（推演）的著法紀錄英文：「1. Red C8.5 [Attacks Soldier] Best」——方別、戰術標籤全套、評語、WXF；推演來源也英文（test-r28-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ Y1（P1）：序幕卡（降落後「齊轍登船」那張）英文介面三段都是英文；七位角色、經典和各朝代都一樣；按鈕「入局」＝Enter the game（test-r29d-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ Y1：整條開場路線（開頭畫面、電影字幕、邀局卡、序局、星盤暫合、第 2 段電影、降落、序幕、練習六課、畢業、降落後的回家任務）英文介面沒有中文殘留（test-r29d-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ Y4、Y5、Y13、Y14、Z5：3D 鈕讀螢幕名稱、太虛星尊台詞、修為小籤、羈絆冊說明、場景圖 alt、晉級等級卡（test-r29d-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ Y9：練功房英文——說明、分組小字（不再 No. 1-Lv 4）、練習卡片、名牌和開始鈕的讀螢幕名稱（test-r29d-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ R30-2：英文序局走對那一步的提示、小帥勝負和泡泡、齊轍台詞都翻得出（內建字典，外掛字典還沒到也有）（test-r30-1118.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ R30-2、R30-3：英文介面小帥閒聊翻不成整句英文就不冒（xq-bot-said 攔下、小帥自己的泡泡藏起來），翻得出的照常（test-r30-1118.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ iMac P3：preload.json 四個七星模型（x_bing、x_martialgirl、x_spiritgirl、x_swordboy.glb）的大小、指紋照 site 實際的檔；v 照全部項目重算（test-r31-1118.js；沒有 xiangqi-lab/site/data/tripo_app/x_bing.glb（公開副本不含））
- ﹣ 同步：語音 12 檔三處都刪了；preload.json 沒有 data/voice、四張經典圖示是新指紋、v／bytes 照算法；sw.js 不再列 voice（test-r33-1118.js；沒有 xiangqi-lab/site/data/icons/classic/e_save.webp（公開副本不含））
- ﹣ N33-1 射線：真的棋子人模型（x_bing、x_shuai 有骨架、擺過姿勢；xs_zu 黑卒沒骨架）每條射線結果相同，而且快很多（沒有模型檔＝略過）（test-r35-1118.js；沒有模型檔（只在 CDN））
- ﹣ 真實模型＋墨線開著：每條射線新舊結果相同；每一面牌子 glyPzCalc＝改之前 mk 的算法（x_bing、x_shuai、xs_zu、x_wood 全格掃；黑洞巨盤 15 種棋子人兩面都比）（test-r37-1118.js；沒有模型原檔或 src（只在開發者電腦上；公開副本不含））
- ﹣ 先算好的深度 glydepth.json：跟現在的模型檔（SHA-1）、bot3d 程式、牌子參數重算出來的一模一樣（tools/gly-depth.js --check）；黑洞巨盤 15 種兩面都在（test-r37-1118.js；沒有模型原檔或 src（只在開發者電腦上；公開副本不含））
- ﹣ 快照跟工作區這輪改的段落一字不差（工作區另外多了下一版的滿版 FULLV，不在這些段落裡；暖機 WS 那段 11/18 第 36 輪又改過，不比）（test-r40-1118.js；沒有 1010 快照（只在這台電腦的暫存區））
- ﹣ 8b native-bridge.js：本機抓不到時，data/ 改抓 CDN，engine/ 照原本的錯誤回報、不向網路要；三份副本一樣（test-review-e-1117.js；沒有 iOS 建置產物 xiangqi-ios/www、ios/App/App/public、capacitor.config.json（cap sync 產生，.gitignore 不進倉庫））
- ﹣ 10 原生設定：loggingBehavior＝none、CFBundleLocalizations 有 en、CAPACITOR_DEBUG 只在 Debug 設定檔（test-review-e-1117.js；沒有 iOS 建置產物 xiangqi-ios/www、ios/App/App/public、capacitor.config.json（cap sync 產生，.gitignore 不進倉庫））
- ﹣ 11 審查備註：檢舉封鎖、入口名稱照實際畫面，中英都有，4000 字以內（test-review-e-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 13 大廳安全須知寫實際的按鈕名稱；系統分頁隱私卡片直接有「刪除這支手機的全部資料」（兩版都有，沿用兩次確認）（test-review-e-1117.js；沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 〔原始碼〕檢舉時限跟 App Store 審查備註同一個數字（appstore/metadata.md）（test-support-pages-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 〔原始碼〕iOS 隱私申報 app-privacy.md 也有同一句修正清單說明（test-support-pages-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ metadata.md：支援網址、隱私權政策網址換成新網頁；聯絡人姓名、信箱；電話留給開發者本人填；賣家名稱（test-support-pages-1117.js；沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ﹣ 7 個檔都在（art 來源、site/data、iOS www 三處內容一樣）、尺寸跟原圖一樣；原圖沒動（test-winter-scenes-1117.js；沒有 xiangqi-db/art 原圖和 xiangqi-ios（公開副本不含；三處比對只在開發者電腦跑））
- ﹣ preload.json：7 張都在、大小和內容指紋對，版本 v 照全部項目重算（手機看到新指紋才會下載）（test-winter-scenes-1117.js；沒有 xiangqi-lab/site/data/ximarket/xm_day_winter.webp（公開副本不含））
- ﹣ iOS：scripts/.www-files.json 有 7 張、大小對；www/native-build.json 的資料夾大小算進去（test-winter-scenes-1117.js；沒有 iOS 建置產物 xiangqi-ios/www、ios/App/App/public、capacitor.config.json（cap sync 產生，.gitignore 不進倉庫））
- ﹣ 英文：櫃坊新字串併進外掛字典後都翻得出（掌櫃、七星的信照 {你}／{名} 換過的樣子）（test-xsm-counter-1116.js；沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 西市借的三首配樂檔都在（mp3 只放 CDN）（test-xsm-stalls-1116.js；沒有 data/bgm 的 mp3（只放 CDN，公開副本沒有））
- ﹣ 門內圖原檔（只在開發者電腦；發布時才放上 CDN）：尺寸 768×1376、大小合理（test-zm-hall-1121.js；沒有 xiangqi-db/art/zmhall/central.webp（美術原檔只在開發者電腦，公開副本沒有））
- ﹣ ring3d.json 素材原始資料跟網站那一份一致（test-zm-medallion-1118.js；沒有素材原始資料 tripo_app/ring3d.json（公開副本只有網站那一份，兩份一致只在開發者電腦驗））
- ﹣ 深度表 glydepth.json 也算過十位掌門（W57：從上一支拆出）（test-zm-medallion-1118.js；沒有 tripo_app/glydepth.json（只放 CDN））

## 先看這三個數字（不要只看總數）

| 類別 | 項數 | 這類測試證明了什麼 |
|---|---:|---|
| 行為 | 4544 項（通過 4537、略過 7） | 真的把 App 的程式跑起來（載入網站上的模組、抽出函式呼叫、用假的畫面／計時器／伺服器走一遍流程），再檢查結果對不對。 |
| 混合 | 203 項（通過 201、略過 2） | 一半真的執行程式，一半只是檢查原始碼裡有沒有某段字。 |
| 原始碼比對 | 505 項（通過 499、略過 6） | 只檢查原始碼裡有沒有某段字（例如某個按鈕的程式碼、某條樣式規則）。**只證明程式碼存在，不證明功能會動。** |
| 待分類 | 1054 項（通過 928、略過 126） | `test-bh-loading-1117.js`、`test-bh-sg-bgm-1116.js`、`test-bh-sg-bgm-1117b.js`、`test-bhfx.js`、`test-bhtd-combo.js`、`test-bhtd-r2.js`、`test-bhtd-rules.js`、`test-bhtl.js`、`test-bhx-allstars-1116.js`、`test-bhx-hold-1116.js`、`test-bhx-refit-1118.js`、`test-bhx-resume-1116.js`、`test-bhx-skip-1116.js`、`test-cap-crop-1117.js`、`test-cdn-svg-1117.js`、`test-daynight-1117.js`、`test-dgl.js`、`test-eng-over-1116.js`、`test-extra-bgm-1116.js`、`test-film-tap-1118.js`、`test-gc-native-1117.js`、`test-ghost-game-1116.js`、`test-grw-lv-1117.js`、`test-gsv-rules-1117.js`、`test-gxd-daily-1116.js`、`test-gxt-exit-1117.js`、`test-gxt-where-1117.js`、`test-home-c1-tap-1117.js`、`test-home-pano.js`、`test-i18n-ext-1117.js`、`test-i18n-select-1117.js`、`test-i18n-story.js`、`test-icon-gap-1117.js`、`test-imac-g1514.js`、`test-imac-h1514.js`、`test-imac-hfk-1117.js`、`test-imac-i1757.js`、`test-imac-j1757.js`、`test-imac-v1514.js`、`test-inst-stq-1117.js`、`test-ios-capsync-1118.js`、`test-ios-native-1116.js`、`test-jh-fade-1118.js`、`test-jianghu-1118.js`、`test-lang-default-1117.js`、`test-mnq-at-1117.js`、`test-mnq-skipall-1117.js`、`test-n33-warm-1118.js`、`test-netfetch-1117.js`、`test-noscore.js`、`test-opening-order-1117.js`、`test-osc-en-1118.js`、`test-park3d-capbase.js`、`test-park3d-ghostptr-1116.js`、`test-pjc-joincut-1116.js`、`test-port-yz-color-1116.js`、`test-pty-events-1116.js`、`test-pty-hint-wait-1117.js`、`test-pty-join-1117.js`、`test-pvp-faceoff-1121.js`、`test-r11-1117.js`、`test-r17-qa.js`、`test-r18-1117.js`、`test-r19-1117.js`、`test-r20-1117.js`、`test-r20-dbe-1117.js`、`test-r21-1117.js`、`test-r22-1117.js`、`test-r23-1117.js`、`test-r24-1117.js`、`test-r25-1117.js`、`test-r26-1117.js`、`test-r27-1117.js`、`test-r28-1117.js`、`test-r29b-1117.js`、`test-r29d-1117.js`、`test-r29e-1117.js`、`test-r30-1118.js`、`test-r31-1118.js`、`test-r32-1118.js`、`test-r33-1118.js`、`test-r34-1118.js`、`test-r35-1118.js`、`test-r36-1118.js`、`test-r37-1118.js`、`test-r38-1118.js`、`test-r39-1118.js`、`test-r4-1117.js`、`test-r40-1118.js`、`test-review-e-1117.js`、`test-season-card-1117.js`、`test-season-queue-1117.js`、`test-season-say-1117.js`、`test-sg2-def-1117b.js`、`test-sg2-drift-result-1117.js`、`test-sg2-edge-1117b.js`、`test-sg2-hud-1117.js`、`test-sg2-layout-1117b.js`、`test-sg2-premove-1117.js`、`test-sg2-select-1117.js`、`test-sg2-title-1117b.js`、`test-siege2-local.js`、`test-siege2.js`、`test-sitemap-places-1116.js`、`test-slot-msg-1117.js`、`test-support-pages-1117.js`、`test-toast-pass-1117.js`、`test-upd-notitle-1116.js`、`test-visit-place-1117.js`、`test-winter-scenes-1117.js`、`test-xsm-counter-1116.js`、`test-xsm-dark.js`、`test-xsm-stalls-1116.js`、`test-zm-medallion-1118.js` 這幾個檔還沒逐項分類，暫不算進上面三類。 |

- 測試名稱開頭有〔原始碼〕〔混合〕就是那一類；沒有標籤的是行為類（下面的索引另外標〔行為〕）。
- **測試由開發用的 AI 撰寫，不等於第三方驗證；原始碼比對只證明程式碼存在。**
- 行為類測試也只在 Node.js 裡跑程式片段，沒有開瀏覽器、沒有真的手機，畫面長什麼樣要看截圖與手動步驟。

## 怎麼自己重做一次

在公開倉庫根目錄：
1. `node source/xiangqi-lab/tools/verify-all.js --out verify.txt --tally-out tally.json`：四步核對（組版、發布雜湊、Pikafish、重跑全部測試），紀錄與逐項結果是同一次執行。
2. `node source/xiangqi-lab/tools/make-evidence.js --verify verify.txt --tally tally.json --out evidence.md`：從這兩份產生這一頁（不再另外跑測試）。
3. 跟 `data/docs/evidence.md` 比：`node .github/scripts/check-evidence.cjs data/docs/evidence.md evidence.md`（只忽略執行編號與產生時間兩行）。在不同作業系統跑，「略過」的項目可能不一樣（有些測試只在特定環境略過）；這一頁是 GitHub Actions 的 Linux 環境產生的。
4. 只看三類各幾項：`node source/run-tests.js`。

## 逐項證據索引

每一項都寫了：從哪一版開始、對應的自動測試（每項標類別）、截圖、在正式站怎麼操作、預期結果。截圖放在 `/data/docs/evidence/`。

### E01 棋鐘邊界：剩 +1 ms 算及時，0／−1 ms 判超時負、不加秒

- 從哪一版：2230（修正 2200 之前就上線，測試 2230 補）
- 自動測試：17 項（行為 17）
  - ✔ 〔行為〕同機棋鐘：黑方剩 +1 ms 落子＝及時，這手算數、拿到 5 秒加秒
  - ✔ 〔行為〕同機棋鐘：黑方剩 0 ms 落子＝已落旗，判超時負、著數不增、不加秒
  - ✔ 〔行為〕同機棋鐘：黑方剩 -1 ms 落子＝已落旗，判超時負、著數不增、不加秒
  - ✔ 〔行為〕同機棋鐘：紅方（第二次輪到）剩 1 ms 落子
  - ✔ 〔行為〕同機棋鐘：紅方（第二次輪到）剩 0 ms 落子
  - ✔ 〔行為〕同機棋鐘：紅方（第二次輪到）剩 -1 ms 落子
  - ✔ 〔行為〕同機棋鐘：每 250 ms 的檢查、讀狀態也用同一條界線（+1 ms 還在走，0 ms 落旗）
  - ✔ 〔行為〕同機棋鐘：落旗（剩 0 ms）還沒被偵測到時按認輸、同意和棋、悔棋，結果都是超時判負
  - ✔ 〔行為〕同機棋鐘：落旗（剩 -1 ms）還沒被偵測到時按認輸、同意和棋、悔棋，結果都是超時判負
  - ✔ 〔行為〕同機棋鐘：已經判超時後再認輸、提和、悔棋、落子，結果不變
  - ✔ 〔行為〕線上棋鐘 tickMove：剩 1 ms
  - ✔ 〔行為〕線上棋鐘 tickMove：剩 0 ms
  - ✔ 〔行為〕線上棋鐘 tickMove：剩 -1 ms
  - ✔ 〔行為〕線上棋鐘 tickMove：剩 1 ms、每步加 5 秒
  - ✔ 〔行為〕線上棋鐘 tickMove：剩 0 ms、每步加 5 秒
  - ✔ 〔行為〕線上棋鐘 tickMove：剩 -1 ms、每步加 5 秒
  - ✔ 〔行為〕線上棋鐘 tickMove：紅方同樣的邊界；沒有棋鐘的對局不判逾時
- 截圖：（無）
- 怎麼操作：同機對弈選有棋鐘的局，讓一方用完時間：時間到就判超時負，之後不能再落子、也拿不到加秒。
- 預期結果：0 ms、−1 ms 落子不會被接受；+1 ms 會。

### E02 悔棋不保留加秒、重開 App 後結果與雙鐘不變

- 從哪一版：2230
- 自動測試：3 項（行為 3）
  - ✔ 〔行為〕同機悔棋：快走拿加秒→悔棋→重走，可用時間不會變多（雙鐘快照 cs）
  - ✔ 〔行為〕同機重開：進行中的棋局存檔讀回後（tick＝null），著數、雙鐘、結果不變；鐘先停；續局第一手不扣時不加秒，走完才開始計時
  - ✔ 〔行為〕同機重開：超時判負的棋局讀回後，結果、雙鐘、著數不變，也不能再落子或悔棋
- 截圖：（無）
- 怎麼操作：同機對弈快走拿加秒 → 悔棋 → 重走，看時間；關掉 App 再開，看結果與雙鐘。
- 預期結果：可用時間不會因悔棋變多；重開後一致。

### E03 引擎缺 PV 保持「未評」可重試，不會變成「正著、損失 0」

- 從哪一版：2230（走之前缺 PV 2230 補修）
- 自動測試：9 項（行為 9）
  - ✔ 〔行為〕帶對方上一步落點：被迫回吃評「正著」，不是妙著（跟對局中 analyzeList 一樣）
  - ✔ 〔行為〕引擎空結果（紅方）：第二查非終局又缺 PV，重查一次還是空 → 丟 e.retry，不能變成正著 loss＝0
  - ✔ 〔行為〕引擎空結果（紅方）：第一查（走之前）非終局卻缺 PV → 也是 e.retry，不能變成「—」
  - ✔ 〔行為〕引擎空結果（黑方）：第二查非終局又缺 PV，重查一次還是空 → 丟 e.retry，不能變成正著 loss＝0
  - ✔ 〔行為〕引擎空結果（黑方）：第一查（走之前）非終局卻缺 PV → 也是 e.retry，不能變成「—」
  - ✔ 〔行為〕analyzeList（local.js 同機對局）：缺 PV 的那步保持未評、別步照評；之後重跑補上
  - ✔ 〔行為〕analyzeList（local.js）：第一查缺 PV 也保持未評（不寫「—」），重跑補上
  - ✔ 〔行為〕預算敏感度：用 App 真正的 classifyRaw 與賽後報告算一盤（假的評估函式，不啟動引擎）——每一步有評語、首選、殺棋欄位，雙方各有舊總分、影子 base／score、三種對照算法；中斷續跑的結果跟一次跑完一模一樣
  - ✔ 〔行為〕下完才評好的步、缺 PV 之後重評好的步，都補進存起來的棋譜（gamePatch）；缺 PV 會再排一次重評
- 截圖：（無）
- 怎麼操作：（只能用測試重現：需要注入引擎空結果）
- 預期結果：那一步維持未評，下一次分析補上。

### E04 「錯過殺棋」只在引擎真的給出殺棋訊號時才說

- 從哪一版：2230
- 自動測試：25 項（行為 22、混合 1、原始碼比對 2）
  - ✔ 〔行為〕lossAbout：loss ≥ 2000（殺棋夾值）一律「差很多」，其他跟 pawnAbout 同一個數字
  - ✔ 〔行為〕③ 評分換成紅方視角：輪黑取負號、殺棋換算、沒有結果回 null
  - ✔ 〔行為〕題數照題庫實際算：總數、古譜／大師實戰、殺棋題分將死和困斃（加起來對得上）
  - ✔ 〔行為〕賽後講解（紅方）：普通分 +1950、實走 +1450、損失 500，新存檔沒有殺棋訊號 → 不說錯過殺棋
  - ✔ 〔行為〕賽後講解（紅方）：只有 bv（今天稍早的存檔）、+1950 不到殺棋分界 → 不說錯過殺棋
  - ✔ 〔行為〕賽後講解（紅方）：引擎說最佳著是殺棋（bmt＞0）、實走不是 → 才說錯過殺棋
  - ✔ 〔行為〕賽後講解（黑方）：普通分 +1950、實走 +1450、損失 500，新存檔沒有殺棋訊號 → 不說錯過殺棋
  - ✔ 〔行為〕賽後講解（黑方）：只有 bv（今天稍早的存檔）、+1950 不到殺棋分界 → 不說錯過殺棋
  - ✔ 〔行為〕賽後講解（黑方）：引擎說最佳著是殺棋（bmt＞0）、實走不是 → 才說錯過殺棋
  - ✔ 〔行為〕殺棋動畫延後的結果視窗（modal 回傳 null）等真的畫出來才插；過了 GRW_TTL 沒有結果視窗＝不插、快照不動（下一盤一起算）
  - ✔ 〔行為〕剛震過這裡的節奏 0.45 秒內，舊的 vibrate()（將軍印章、殺棋動畫）不蓋掉；之後照常
  - ✔ 〔行為〕題庫（真的 canju-set.json）：每一州都有題；全是殺棋、一～三步殺、帶這一州的殺法標籤
  - ✔ 〔行為〕Pikafish 盤整 P1（11/24）：標「殺棋」但主變走完沒將死的題不收（gm2010-p491R1AKA3r 是保勝題）；沒有規則核心時題庫是空的，不能當成全收
  - ✔ 〔行為〕② 安全：被將軍、有殺棋、殘局、超出門檻、強度 0，一律走基準步
  - ✔ 〔行為〕必改 1：沒有 bv 的舊存檔走進殺棋（均勢 → −29990），還原後是敗著、勝率掉約 50%，不是「正著、100 分」
  - ﹣ 略過 〔行為〕必改 1：真實引擎資料（xiangqi-db/analysis-cache.json）裡走進殺棋的步，還原後都不是正著、穩著（略過原因：沒有 analysis-cache.json）
  - ✔ 〔行為〕必改 2：審查的例子——局面 −213 時走進殺棋：不能只算緩著（是敗著、標送殺）
  - ﹣ 略過 〔原始碼〕外部公式參考 v2：殺棋整點寫成跟 Lichess 相同、封頂維持 ±2000；三種對照算法各有定義、固定的出處與適用限制（略過原因：沒有 story/數學模型_外部公式參考.md（文件只在開發者電腦，公開副本沒有））
  - ✔ 〔行為〕預算敏感度：用 App 真正的 classifyRaw 與賽後報告算一盤（假的評估函式，不啟動引擎）——每一步有評語、首選、殺棋欄位，雙方各有舊總分、影子 base／score、三種對照算法；中斷續跑的結果跟一次跑完一模一樣
  - ✔ 〔行為〕更新延後條件：對局結束 60 秒內、結果視窗或底部視窗開著、殺棋特效中都算在忙；60 秒後放行
  - ✔ 〔行為〕勝負先寫入：絕殺那一步在 xq-play 通知畫面（之後才畫結果、放殺棋特效）之前，晉級賽積分、這一級戰績、帶 result 的桌上那盤都已經寫進 localStorage
  - ✔ 〔行為〕賽後分析等殺棋特效播完：XQ_fxBusy 為真時不開始（每 0.5 秒再看），播完才分析；最多等 20 秒；沒有 XQ_fxBusy（舊頁面、測試）照舊馬上分析
  - ✔ 〔原始碼〕殺棋特效蓋在 3D 園子上（P3）：不對 WebGL 畫面套灰階濾鏡、只震一下，金光不用混色，墨點／金星／彩紙減量；白閃播完就拿掉
  - ✔ 〔混合〕數得出棋力測驗裡的殺法、戰術題（含舊紀錄沒有類別的殺棋題）
  - ✔ 〔行為〕一步殺：level 7 一定找到 a0d0 殺棋
- 截圖：（無）
- 怎麼操作：（測試重現）
- 預期結果：普通分 +1950／實走 +1450 不說錯過殺棋。

### E05 失著說出分析線支持的具體後果

- 從哪一版：2300
- 自動測試：60 項（行為 50、混合 1、原始碼比對 6、待分類 3）
  - ✔ 〔行為〕原生 App、有隔離但沒有 SharedArrayBuffer 也算太舊；引擎的 load／search／prefetch 都直接回那句話（不再叫人關掉重開、不抓引擎檔）
  - ✔ 〔行為〕(c) 寫實圖載不到：先讓 00-util 去 CDN 補抓，CDN 也失敗才換回原圖（補回 ?v=）、記住不再試，頁面自己的 onerror 不會當成原圖壞了
  - ✔ 〔行為〕讀取輪分段跑（#74 Android 12 第三次重跑：一次 evaluate 超過 cdp.js 的 30 秒）：背景開跑、短呼叫取回；做完回結果、逾時回 error＋做到一半的；每個檔記時間
  - ✔ 〔待分類〕監聽在捕獲階段（error 不冒泡，SVG <image> 的錯誤也要抓得到）
  - ✔ 〔行為〕Android 只給 Google Play，帶 UTM referrer
  - ✔ 〔行為〕參數：用法錯誤要回 err；預設值合理；--restart-avd 只准模擬器
  - ✔ 〔行為〕〔行為〕失著後果縮成幾個字（中英文、紅黑、不怪被殺的局面、沒有 rr 不說）
  - ✔ 〔行為〕〔行為〕錯步卡：第幾步、哪一手、後果、該走哪一手都在，30 字內
  - ✔ 〔行為〕退路：iPhone 一次建不起 384 MB（建構子丟 RangeError）→ 退回 192 MB 起跳＋1 條執行緒，引擎照樣啟動、建構子有換回
  - ✔ 〔原始碼〕挑戰電腦落子、提示都用 engPos；畫面訊息不放 e.message，細節留在 P.engErr
  - ✔ 〔行為〕ETIMG 組出來的 onerror 編譯得過（不是語法錯誤）
  - ✔ 〔行為〕所有 m/*.js 的 onerror 都沒有反斜線（寫在字串裡會被當成跳脫吃掉）
  - ✔ 〔行為〕牌旗立繪：先帶 ld，onload 拿掉 ld；onerror 交給 jhImgBad
  - ✔ 〔行為〕第 4 項：t 臨界值（Cornish–Fisher）跟精確值對照——df 9 以上差 < 0.005、df 4 差 < 0.08；df 無限大＝常態值；Bonferroni 的常態值 3 組 2.394／2.128、6 組 2.638／2.394
  - ✔ 〔原始碼〕P2：HAC、重抽、區塊重抽只在離線模擬裡；App 的 skillPick 仍然是配對估計＋Bonferroni＋t（這一輪沒有換）
  - ✔ 〔行為〕同源 data/ 的圖載不到：00-util 改去 CDN 時 onerror 先不拿掉，CDN 也失敗才拿掉（07d-garden 真的 onerror）
  - ✔ 〔原始碼〕m/*.js 每個 onerror 屬性都先過 xqImgCdnWait（07z9b 由 #866 修、07z9p 自己處理）
  - ✔ 〔原始碼〕掛在畫面上的九處 .onerror＝ 都先過 xqImgCdnWait
  - ✔ 〔原始碼〕改壞驗證：某處 onerror 改回 this.remove()、某處 JS 拿掉判斷，掃描要抓得到
  - ✔ 〔行為〕鏡像河界層 BRV：仰角 40° 以上不畫（全局俯視不重影）、20° 以下照舊 .95（低角度看倒影時還在），中間漸變；只在 gntMirror 每幀調
  - ✔ 〔原始碼〕09b 四個掛勾＋pmvArrive＋線上將死動畫問 blzSkip；送出走 post("/pvp/move")；net.js、07hs-netsig.js 沒有被動到預走
  - ﹣ 略過 〔待分類〕W2：一般步的評語（gradeNote、⚠ 後果、建議走法、實際走的箭頭）英文時一行一行翻；評等說明泡泡（tmxPlainEn）英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
  - ✔ 〔待分類〕Y2：返回鈕的字（英文 ‹Back to Ferry）晚換上去時也重算標題寬度（斷網時照樣縮成只留 ‹）
  - ✔ 〔行為〕十三星系「mirror」下到一半重下：同一個起始局面／讓子／執哪一方
  - ✔ 〔行為〕失著的後果（紅方）：對方最佳回應吃子 → rr 記下吃到「俥」、中文記譜、沒將軍
  - ✔ 〔行為〕失著的後果（紅方）：對方最佳回應是將軍、沒吃子 → x＝null、k＝true
  - ✔ 〔行為〕失著的後果（紅方）：引擎說對方 3 步殺 → rr.mt＝3、pmt＝−3
  - ✔ 〔行為〕失著的後果（紅方）：引擎給的回應在規則上不合法 → rr＝null（不猜），評等照舊
  - ✔ 〔行為〕失著的後果（紅方）：走的就是最佳著 → 只查一次、rr＝null
  - ✔ 〔行為〕失著的後果（黑方）：對方最佳回應吃子 → rr 記下吃到「車」、中文記譜、沒將軍
  - ✔ 〔行為〕失著的後果（黑方）：對方最佳回應是將軍、沒吃子 → x＝null、k＝true
  - ✔ 〔行為〕失著的後果（黑方）：引擎說對方 3 步殺 → rr.mt＝3、pmt＝−3
  - ✔ 〔行為〕失著的後果（黑方）：引擎給的回應在規則上不合法 → rr＝null（不猜），評等照舊
  - ✔ 〔行為〕失著的後果（黑方）：走的就是最佳著 → 只查一次、rr＝null
  - ✔ 〔行為〕stateRebuild（存檔讀回）保留 rr；舊存檔沒有 rr 也照常重建
  - ✔ 〔行為〕gameItem（存起來的棋譜）帶出 rr；舊存檔沒有 rr 是 undefined
  - ✔ 〔行為〕後果文字（紅方）：分析線吃子才說「可以吃你的俥」，帶對方那手的記譜
  - ✔ 〔行為〕後果文字（紅方）：沒有吃子、沒將軍、沒殺 → 不說；舊存檔沒有 rr → 不說
  - ✔ 〔行為〕後果文字（紅方）：有盤面就用規則重驗——rr 說吃子但盤面沒吃到、或那手不合法，都不說
  - ✔ 〔行為〕後果文字（紅方）：將軍、將死
  - ✔ 〔行為〕後果文字（黑方）：分析線吃子才說「可以吃你的車」，帶對方那手的記譜
  - ✔ 〔行為〕後果文字（黑方）：沒有吃子、沒將軍、沒殺 → 不說；舊存檔沒有 rr → 不說
  - ✔ 〔行為〕後果文字（黑方）：有盤面就用規則重驗——rr 說吃子但盤面沒吃到、或那手不合法，都不說
  - ✔ 〔行為〕後果文字（黑方）：將軍、將死
  - ✔ 〔行為〕對局紀錄清單：pend＝我方還有幾步沒評（對方的步不算）；舊存檔沒有 rr 照常讀
  - ✔ 〔行為〕/db/grades：後來評好的補進存檔（帶 rr）；f、t 對不上的不補、已經有評等的不動；補完清單的 pend 跟著少
  - ✔ 〔行為〕改壞驗證：route 改回 map(decodeURIComponent)，截斷的網址就丟 URIError
  - ✔ 〔行為〕canju 路由（12/20 收尾）：題號那段第一次解成 % 開頭的殘段，第二次解碼不丟 URIError、照原字交給 CanjuPlay；改回 decodeURIComponent 就丟
  - ✔ 〔行為〕審查 #155：開頁時就是橫式圖（scwPre），圖載不到要退回原圖；onerror 沒接到、scwSync 看到載完沒寬也一樣退回
  - ✔ 〔混合〕開頁就是寬版（07z Home 開頁那條路）：onerror 也走 hmwFail，一樣先等 CDN
  - ✔ 〔行為〕b：fetch 本身斷線（TypeError）→ 丟出帶 net 的錯；收件處回錯誤內容 → 不帶 net
  - ✔ 〔行為〕b：補送遇到斷線（TypeError） → 這一輪停下，後面的不再送、留在佇列；失敗那筆排到最後（W335）
  - ✔ 〔行為〕b：補送遇到逾時（AbortError） → 這一輪停下，後面的不再送、留在佇列；失敗那筆排到最後（W335）
  - ✔ 〔行為〕② 跨網域隔離（no-cors fetch 送到了但丟 TypeError）：切段不走 fetch，不會卡在第 1 段
  - ✔ 〔行為〕〔行為〕整台超過 1500 則：回 notice 要通知；連線出錯只記 error、不丟出去（不改原本測試的結束代碼）
  - ✔ 〔行為〕〔行為〕沒有專用伺服器設定（會落到公開伺服器 broker.emqx.io）就停下，不連、不清；cleanAfterRun 只記 error
  - ✔ 〔行為〕〔行為〕① 清理連上就發空的保留訊息、不先訂閱整台；之後數的時候訂閱被拒，也已經清掉（cleanAfterRun 記 error、不記成已清）
  - ✔ 〔行為〕〔行為〕NATIVE_BRIDGE_JS 的 XQNative.share：轉給 XQShare 外掛；沒選 App＝AbortError；別的錯照丟；沒有外掛就 reject；has／plug 照舊
  - ✔ 〔行為〕一般 not ok：取 error（引號還原），沒有 error 用 message
  - ✔ 〔行為〕改壞驗證：外觀補不進原位、某層少一個箱子、圖一失敗就拿掉、onerror 直接 replaceWith、沒拿過也出圖，都抓得到（對照組不報錯）
- 截圖：[06_結算說出失著具體後果.png](evidence/06_%E7%B5%90%E7%AE%97%E8%AA%AA%E5%87%BA%E5%A4%B1%E8%91%97%E5%85%B7%E9%AB%94%E5%BE%8C%E6%9E%9C.png)
- 怎麼操作：挑戰電腦第 1 級，故意把子送到對方吃得到的地方，下 3 步以上認輸。
- 預期結果：結算出現「⚠ 第 N 步『…』：這手讓對方下一手可以吃你的○（…）」；分析線沒有吃子就不說。

### E06 還沒評完的盤顯示「還有 N 步在分析」，評好寫回存檔

- 從哪一版：2300
- 自動測試：19 項（行為 16、原始碼比對 2、待分類 1）
  - ✔ 〔行為〕breaking the cycle clears pending adjudication
  - ✔ 〔行為〕different routes with idle moves on one side stay pending
  - ✔ 〔行為〕battleMarkId：舊印（沒有 g）先只顯示不寫回；重打 g 只升不降、od 取聯集；修為 +15／+5／+10 都只給一次
  - ✔ 〔原始碼〕cold()：寫回上一次的 xqFlags 在接上攔截之後、重新載入之前
  - ✔ 〔行為〕返回鍵的去處 bkTo：前院小卡留下 ~ 紀錄、在對局頁按上一頁回到門內頁時，跳過卡片和門內頁自己，字寫「回十州棋館」（#76 第四輪審查：原本找到自己，寫回中炮門卻去 #/jianghu）
  - ✔ 〔行為〕改壞驗證：整個修正前：respond 不撤邀請、收到接受只看 pending（甲被拉去跟乙開局） → 對應情境要失敗
  - ✔ 〔行為〕對局紀錄清單：pend＝我方還有幾步沒評（對方的步不算）；舊存檔沒有 rr 照常讀
  - ✔ 〔行為〕/db/grades：後來評好的補進存檔（帶 rr）；f、t 對不上的不補、已經有評等的不動；補完清單的 pend 跟著少
  - ✔ 〔行為〕崩潰：xq_play 壞掉（JSON 斷在一半）＝重開改讀 xq_playPrev（上一個完整存檔）、寫回去，紀錄有「改讀上一份完整存檔」；兩份都壞＝開新的、不當掉
  - ✔ 〔原始碼〕開頭畫面 menu 照 tsmMenu 排、fwNeed 走 tsmFirst、journeyStart 只在 had 或沒進度時清、local.js 舊分頁不寫回
  - ✔ 〔待分類〕〔原始碼〕小籤一出來就掛上 .sw7-slip（P.append），所以加到主畫面看得到它
  - ✔ 〔行為〕覆寫數值 --set／--patch：只改這個程序記憶體裡那一份，不寫回 App 的檔；不合法的擋下來
  - ✔ 〔行為〕補送的時候又排進新的一筆：寫回佇列不會把它蓋掉
  - ✔ 〔行為〕取消取代：碼不用掉、分段不清、不寫回條、新手機不記收過，舊手機不顯示搬完；取消後同一組碼還能再輸入
  - ✔ 〔行為〕確認取代：資料寫完（XQSave.load）之後才用掉碼、寫回條，舊手機這時才看到「已轉到新手機」
  - ✔ 〔行為〕① xpSpend：本級餘額夠才扣、等級不變；不夠就不扣；不分給夥伴
  - ✔ 〔行為〕③ fbqSave：已送完的大筆（FBS.done）不寫回佇列
  - ✔ 〔行為〕② 沒有編號的舊紀錄：開始送之前就寫回編號，送到一半中斷也沿用同一個 F- 編號
  - ✔ 〔行為〕改壞驗證：拿掉先寫回編號，② 那項要紅
- 截圖：（無）
- 怎麼操作：下完一盤立刻看結算與我的戰績清單。
- 預期結果：顯示還有幾步在分析，數字會減少到消失。

### E07 新手、晉級賽、練功房下到一半重開，首頁「▶ 接著下」直接回原盤、模式正確

- 從哪一版：2230／2330
- 自動測試：7 項（行為 4、原始碼比對 2、待分類 1）
  - ✔ 〔行為〕W76：回到前景重讀失敗（離線）：維持手上那份，不會因為讀不到就把關掉的又打開；iOS 的 Capacitor resume 也會重讀
  - ✔ 〔待分類〕回到前景（xq-native-resume）重問登入，登入了就補報
  - ✔ 〔原始碼〕開頭畫面 menu 照 tsmMenu 排、fwNeed 走 tsmFirst、journeyStart 只在 had 或沒進度時清、local.js 舊分頁不寫回
  - ✔ 〔行為〕new client does not timeout or rate a resumed legacy game
  - ✔ 〔原始碼〕fresh 跟首頁 hmNew 同一套（campSeen／record／tsmProgNow）；不動 hbBridge 區塊
  - ✔ 〔行為〕改壞驗證：拿掉 tsmGoOn 開頭的 tsmLink 那一關，冷啟動那條要抓到
  - ✔ 〔行為〕改壞驗證：#tGo、#tXm 各自拿掉 tsmLink 那一關都要抓到
- 截圖：[01_首頁接著下_新手.png](evidence/01_%E9%A6%96%E9%A0%81%E6%8E%A5%E8%91%97%E4%B8%8B_%E6%96%B0%E6%89%8B.png)、[02_接著下直接回原盤_3D有平面鈕_白話優勢.png](evidence/02_%E6%8E%A5%E8%91%97%E4%B8%8B%E7%9B%B4%E6%8E%A5%E5%9B%9E%E5%8E%9F%E7%9B%A4_3D%E6%9C%89%E5%B9%B3%E9%9D%A2%E9%88%95_%E7%99%BD%E8%A9%B1%E5%84%AA%E5%8B%A2.png)
- 怎麼操作：新安裝 → 練功房下 2 手 → 重新整理 → 看首頁大按鈕 → 按下去。
- 預期結果：首頁大按鈕「▶ 接著下 挑戰電腦・第 N 手」，按了回原盤不再重問，晉級賽標題仍是晉級賽。

### E08 沒選角色也能在開頭畫面接著下；選角不清掉進度

- 從哪一版：2345
- 自動測試：3 項（原始碼比對 1、待分類 2）
  - ✔ 〔待分類〕已落地（bhxLand）、沒在開新旅程：不接回；05b saveBoot 只在不是 xqPrologue（journeyStart 重開）的路上問 bhxResume
  - ✔ 〔待分類〕07bh 那一條鏈還接得上：新的旅程 → 電影〈天河初裂〉→ 邀局 → 序局（bh:xu）→ 星盤暫合 → 第 2 段電影 → journeyStart（齊轍）→ 降落 → 序幕
  - ✔ 〔原始碼〕開頭畫面 menu 照 tsmMenu 排、fwNeed 走 tsmFirst、journeyStart 只在 had 或沒進度時清、local.js 舊分頁不寫回
- 截圖：[07_沒選角色也能接著下.png](evidence/07_%E6%B2%92%E9%81%B8%E8%A7%92%E8%89%B2%E4%B9%9F%E8%83%BD%E6%8E%A5%E8%91%97%E4%B8%8B.png)
- 怎麼操作：清掉 m_journey、m_slotMeta，下幾步晉級賽，開新分頁打開。
- 預期結果：開頭畫面主按鈕「▶ 接著下 和幻影棋客（晉級賽）的棋・第 N 回合」。

### E09 一般對局結算主按鈕「看懂這盤最關鍵的一步」→ 停在那步之前 → 從這步重下

- 從哪一版：2230
- 自動測試：（沒有自動測試，靠截圖與手動步驟）
- 截圖：[04_結算主按鈕看關鍵一步.png](evidence/04_%E7%B5%90%E7%AE%97%E4%B8%BB%E6%8C%89%E9%88%95%E7%9C%8B%E9%97%9C%E9%8D%B5%E4%B8%80%E6%AD%A5.png)、[05_關鍵步頁_從這步重下_白話.png](evidence/05_%E9%97%9C%E9%8D%B5%E6%AD%A5%E9%A0%81_%E5%BE%9E%E9%80%99%E6%AD%A5%E9%87%8D%E4%B8%8B_%E7%99%BD%E8%A9%B1.png)
- 怎麼操作：挑戰電腦下 3 步以上認輸，按主按鈕。
- 預期結果：停在關鍵步之前，有「↻ 從這步重下」「練一題」。

### E10 評等字與局面句分清楚、兵數一致、錯過白吃說原因

- 從哪一版：2345
- 自動測試：9 項（行為 8、待分類 1）
  - ✔ 〔行為〕r06 紅 傌二進三【失著】：一致性
  - ✔ 〔行為〕不會平白送車：車走到沒人捉、卻會被白吃的格子，新手 <1%、業1 幾乎 0
  - ﹣ 略過 〔行為〕必改 4：calibrate-grades.js 只用最新 MXS 版本的盤（v1、v2 的新總分算法不同，不混算）（略過原因：沒有 calibrate-grades.js（校正工具只在開發者電腦，公開副本沒有））
  - ﹣ 略過 〔行為〕ChatGPT 重評 ②：calibrate-grades.js 遇到同分堆積（80 盤 79 分、20 盤 95 分）門檻不重疊——原本 [95,79,79,79]，現在強制各差 1 分並警告不可靠（略過原因：沒有 calibrate-grades.js（校正工具只在開發者電腦，公開副本沒有））
  - ﹣ 略過 〔待分類〕W2：一般步的評語（gradeNote、⚠ 後果、建議走法、實際走的箭頭）英文時一行一行翻；評等說明泡泡（tmxPlainEn）英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
  - ✔ 〔行為〕/db/grades：後來評好的補進存檔（帶 rr）；f、t 對不上的不補、已經有評等的不動；補完清單的 pend 跟著少
  - ✔ 〔行為〕貪心吃子的下法：能吃就吃基礎值最大的；沒子可吃就不白送子
  - ✔ 〔行為〕P0-UPD：不是模擬器時走 fail() → save()，upgrade.json 的 device 有 android、androidRelease、avdName（四種情況）
  - ✔ 〔行為〕業1→業2→業3：漏看、貪吃逐級變少但還會犯，一步殺逐級看得更清楚，不會平白送車
- 截圖：[05_關鍵步頁_從這步重下_白話.png](evidence/05_%E9%97%9C%E9%8D%B5%E6%AD%A5%E9%A0%81_%E5%BE%9E%E9%80%99%E6%AD%A5%E9%87%8D%E4%B8%8B_%E7%99%BD%E8%A9%B1.png)
- 怎麼操作：看任一盤的檢討頁關鍵步說明。
- 預期結果：「這步比建議的○少了約 N 個兵的價值（失著）；不過走完整盤還是紅方稍好…」，同一步各處兵數一致。

### E11 白話：優勢句、評等字第一次解釋、點著法講怎麼走

- 從哪一版：2230
- 自動測試：（沒有自動測試，靠截圖與手動步驟）
- 截圖：[02_接著下直接回原盤_3D有平面鈕_白話優勢.png](evidence/02_%E6%8E%A5%E8%91%97%E4%B8%8B%E7%9B%B4%E6%8E%A5%E5%9B%9E%E5%8E%9F%E7%9B%A4_3D%E6%9C%89%E5%B9%B3%E9%9D%A2%E9%88%95_%E7%99%BD%E8%A9%B1%E5%84%AA%E5%8B%A2.png)、[03_平面棋盤_回園子鈕_點著法講白話.png](evidence/03_%E5%B9%B3%E9%9D%A2%E6%A3%8B%E7%9B%A4_%E5%9B%9E%E5%9C%92%E5%AD%90%E9%88%95_%E9%BB%9E%E8%91%97%E6%B3%95%E8%AC%9B%E7%99%BD%E8%A9%B1.png)
- 怎麼操作：開一盤，看狀態列；點著法條上的一步。
- 預期結果：「黑方稍好，約領先半個兵」；「兵九進一＝紅方第 9 路的兵，往前走 1 格」。

### E12 3D 點選吸附與手機俯視拉近預設視角

- 從哪一版：2345
- 自動測試：7 項（行為 2、原始碼比對 2、待分類 3）
  - ✔ 〔原始碼〕吃子分鏡照 ChatGPT 141：將死那一步亮相 0.6 秒、物件 1.35 倍、命中停格 0.2 秒
  - ✔ 〔原始碼〕命中照真正撞到的時間觸發（cineHit 在 impact 裡）
  - ﹣ 略過 〔待分類〕07s4-passmap（禁改檔）的改動寫在 reps-next.json，以線上 pub.html 為底每組只命中 1 次（略過原因：公開副本：這項檢查開發者電腦上的發版暫存檔，不在公開副本跑（11/17 1757 證據補））
  - ✔ 〔待分類〕手指放開吸附：拖超過一屏寬 18% 或甩一下才換屏；往右拖＝看左邊；最多到兩邊
  - ✔ 〔待分類〕各區的道路、石階和橋可點；山壁、河面與屋頂不吸附
  - ✔ 〔行為〕fitZoom：找最小可行距離、放不下就維持 1
  - ✔ 〔行為〕模擬真人手指（誤差 σ＝6px）點己方棋子：新算法（topfit＋吸附）命中率明顯比舊算法（舊預設視角）高
- 截圖：[08_3D俯視拉近預設視角.png](evidence/08_3D%E4%BF%AF%E8%A6%96%E6%8B%89%E8%BF%91%E9%A0%90%E8%A8%AD%E8%A6%96%E8%A7%92.png)
- 怎麼操作：手機直式清掉 m_parkView 進挑戰電腦 3D 園子，點棋子邊緣、點兩顆中間。
- 預期結果：點偏仍選到最近的己方棋子；兩顆一樣近時閃黃圈請再點；模擬 σ=6px 命中 99.4%、0 次選錯。

### E13 平面棋盤切換鈕與點偏提示

- 從哪一版：2230
- 自動測試：（沒有自動測試，靠截圖與手動步驟）
- 截圖：[02_接著下直接回原盤_3D有平面鈕_白話優勢.png](evidence/02_%E6%8E%A5%E8%91%97%E4%B8%8B%E7%9B%B4%E6%8E%A5%E5%9B%9E%E5%8E%9F%E7%9B%A4_3D%E6%9C%89%E5%B9%B3%E9%9D%A2%E9%88%95_%E7%99%BD%E8%A9%B1%E5%84%AA%E5%8B%A2.png)、[03_平面棋盤_回園子鈕_點著法講白話.png](evidence/03_%E5%B9%B3%E9%9D%A2%E6%A3%8B%E7%9B%A4_%E5%9B%9E%E5%9C%92%E5%AD%90%E9%88%95_%E9%BB%9E%E8%91%97%E6%B3%95%E8%AC%9B%E7%99%BD%E8%A9%B1.png)
- 怎麼操作：3D 園子左下按「▦ 平面棋盤」，平面右側按「🌳 回園子」。
- 預期結果：兩邊可切換並記住。

### E14 檢舉追蹤編號與狀態

- 從哪一版：2330
- 自動測試：87 項（行為 70、原始碼比對 6、待分類 11）
  - ✔ 〔原始碼〕01-board 的格子說明用 axmCellLabel（翻轉時用畫面上的格子編號 k）
  - ✔ 〔行為〕棋社關著也能處理檢舉；D1 壞掉只回 503
  - ✔ 〔行為〕檢舉清單：現況、累計、翻頁、結案與重開
  - ✔ 〔行為〕壞樣本：檢舉送到一半對方刪帳號，不留下他的識別
  - ✔ 〔行為〕被移除的人 7 天內還能檢舉、封鎖那一社的人
  - ✔ 〔行為〕封鎖：雙方互相看不到薦譜和掛盤，被封鎖的人看不出來；解除後恢復。檢舉：同一件只收一次、只有邀請碼也能檢舉
  - ✔ 〔行為〕每日 200 次用完：退出、拿下掛盤、檢舉、封鎖、移除照常，另有每分鐘 30 次；空的收回移交不計次
  - ✔ 〔行為〕規範頁：伺服器存的有家長鎖；刪帳號後檢舉紀錄還留社員代號、推薦代號、稱號、編號、對局代號（中英文）
  - ✔ 〔行為〕③ 名冊有 nr：跨月、跨年、閏年：日期一天接一天、編號接著算、份量照星期、每天都有題；臺灣時間 0:00 換日
  - ✔ 〔行為〕清單齊全：英文六個畫面＋繁中六個功能、編號不重複、每項都寫要證明什麼與評審細項
  - ✔ 〔行為〕檔名：B<編號>-<id>-<尺寸>.png，符合 manifest 的檔名規則；防爆版頁面都有名字
  - ✔ 〔行為〕fmKidPurge：丟掉排隊中的匿名資料和玩家登記，意見回饋拿掉 ID／名字／段位／聯絡方式／截圖／頁面，檢舉和刪除請求原樣
  - ✔ 〔行為〕玩家登記：reportPlayer 平常會送，兒童模式（或家長關大廳）完全不送
  - ✔ 〔行為〕意見回饋：兒童模式時 postForm 只送文字；玩家登記直接吞掉不送；檢舉照送
  - ﹣ 略過 〔待分類〕第 15 批 古戰場橫式（812×375、844×390 抽屜開／沒開）每朝每卷、中英文：不輸出戰役名、引線，只有編號（字至少 11px）；點與編號不進分頁列、清單鈕；地名不壓點、不互壓；同一卷排兩次一樣（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ✔ 〔待分類〕G-1（P1）：名帖的「🚩 檢舉」「🚫 封鎖」「解除封鎖」鈕自帶深底淺字＋框線，不管名帖底色都看得清楚（對比 ≥ 4.5:1）、高 44；網頁版同一支程式
  - ✔ 〔待分類〕檢舉 7 天內處理：limits.md、支援頁同一個說法（審核備註那一半拆到下一項）
  - ﹣ 略過 〔待分類〕〔原始碼〕App Store 審查備註 metadata.md：檢舉 7 天的待勾項目勾掉、英文也寫（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
  - ✔ 〔待分類〕N2 reportPlayer：本機網址不送的判斷要排除 App
  - ✔ 〔行為〕讀驗證紀錄：執行編號、時間、版本、source/ 樹雜湊、run-tests 狀態
  - ✔ 〔行為〕同一次執行才產生：執行編號不同、缺編號、run-tests 沒跑都拒絕
  - ✔ 〔行為〕evidence.md：標題與「對應的發布版」照 release-sync-check 的格式；檔頭寫同一個執行編號、source/ 樹雜湊；四欄數字分開
  - ✔ 〔行為〕跟 check-evidence.cjs 接起來：同一份結果、不同次執行（編號、時間、Node 小版本不同）→ 算同一份；有一項結果不同 → 不算
  - ✔ 〔行為〕測試分類報表跟 evidence.md 同一個執行編號、同一個 source/ 樹雜湊
  - ✔ 〔行為〕verify-all.js：執行編號寫進紀錄，也傳給「重跑測試」那一步（XQ_RUN_ID、XQ_TALLY_OUT）
  - ✔ 〔原始碼〕第 2 項：匯出鈕只接在開發者模式才畫的影子區塊（reportSheet 只有 DEVMODE 才算 SH、才呼叫 mxShHtml）；mxShExport 裡沒有任何送出
  - ✔ 〔待分類〕送出成功（stub sendBeacon 回 true，不真的送）後重開 App：開 App 時 fixes.json 出現一次（修正通知、飛鴿、檢舉進度共用）
  - ✔ 〔待分類〕舊存檔（這版以前送過，沒有 fbSentAt）：有 fbMine 且不是全部在排隊、或有已送出的檢舉 → 當送過，開 App 抓一次；只有排隊中的 → 不算
  - ﹣ 略過 〔待分類〕E19-5：每日同題題頭（編號、一口／一盞／一壺、再解一次／補玩）和古譜出處（書名＋局號）都翻成英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
  - ✔ 〔待分類〕第 15 批 古戰場橫式只標編號：fit 照橫式／寬螢幕傳 land；地圖上不畫戰役名、引線；打下的點也標編號；編號至少 11.5px；直式照舊
  - ✔ 〔行為〕編號格式：R-年月日-四碼（W338），四碼不含 0 O 1 I L
  - ✔ 〔行為〕編號不重複：跟手機裡已有的撞到就重抽
  - ✔ 〔行為〕有網路、收件處回條對得上：狀態是「已送出」，收件處收到 [編號] 開頭的內容，rid 另外一格給收件處去重（不是表單欄位）
  - ✔ 〔行為〕W226：連得上網卻到不了收件處、或收件處回 ok:false → 留在排隊中、不標已送出；之後補送、重送同編號回 dup 也算送出
  - ✔ 〔行為〕一般意見回饋（沒有 rid）照舊：走 sendBeacon，不碰收件網址，不受檢舉的離線判斷影響
  - ✔ 〔行為〕回推：fixes.json 的 reports 標 done／seen，只通知一次
  - ✔ 〔行為〕匯出：已處理／不處理＝done（日期取版本號）、核准＝seen、沒決定或沒編號的不列；修正紀錄照舊
  - ✔ 〔行為〕刪除請求編號：D-年月日-四碼（W338），四碼不含 0 O 1 I L
  - ✔ 〔行為〕刪除請求：送一筆「🗑 刪除請求」（編號＋裝置代號）、清掉大廳上線狀態與戰績摘要、關掉玩家登記、手機記住編號
  - ✔ 〔行為〕sheet-retention.gs：RET_APPLY＝true 整列清空（列號不動）；停權名單讀不到就不清檢舉
  - ✔ 〔行為〕sheet-retention.gs：刪除請求依裝置代號清（刪除請求那列留著、標成處理完；別人檢舉他的不清）
  - ﹣ 略過 〔待分類〕11 審查備註：檢舉封鎖、入口名稱照實際畫面，中英都有，4000 字以內（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
  - ✔ 〔行為〕③ reportPlayer 出錯不卡住；送的過程中又變了，送完下一輪再補
  - ✔ 〔行為〕④ 真的 reportPlayer：開 App 送一筆沒名字的，取名後補一筆有名字的
  - ✔ 〔行為〕--report：把資料夾裡的結果合併出總表（同一局不重複算）
  - ✔ 〔行為〕支援頁：刪除帳號步驟、手機圖示、刪 App 不等於刪帳號、檢舉編號
  - ﹣ 略過 〔待分類〕〔原始碼〕檢舉時限跟 App Store 審查備註同一個數字（appstore/metadata.md）（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
  - ✔ 〔原始碼〕threat-model.md 的對照表：每一列都有編號、寫到的 net.js 名稱都存在、測試檔都存在
  - ✔ 〔原始碼〕defs 和畫棋子用的是同一個編號（boardBG 收到的就是 uid）
  - ✔ 〔行為〕檢舉：在線但到不了收件處（sendBeacon 照收也不算）→ 不說「已送出」，排進佇列、我的檢舉是排隊中，回條說還沒送出
  - ✔ 〔行為〕檢舉在送出前就失敗（讀不到自己的資料、沒排進佇列）→ 回條說「沒送出」請再檢舉一次，也不記 30 分鐘防重複
  - ✔ 〔行為〕佇列滿了：排隊中的刪除請求、檢舉不會被後面 40 則意見回饋擠掉；一般回饋照舊最多 30 則
  - ✔ 〔行為〕成功才顯示成功：有網路、收件處回條對得上 → 檢舉回條「已送出」、刪除請求「已申請刪除」
  - ✔ 〔行為〕改壞驗證（W226）：拿掉轉向收件網址 → 到不了 Google 時 sendBeacon 照收，檢舉、刪除請求又顯示已送出
  - ✔ 〔行為〕改壞驗證（W226）：rcptPost 沒拿到回條也當成功 → 檢舉、刪除請求又顯示已送出
  - ✔ 〔行為〕改壞驗證（沒部署時的舊路）：postForm 拿掉 rid 判斷 → 傳輸全部失敗時檢舉、刪除請求又顯示已送出
  - ✔ 〔行為〕改壞驗證：佇列換回 slice(-30) → 刪除請求、檢舉被擠掉
  - ✔ 〔行為〕改壞驗證：回條換回只看 ok → 沒送出的檢舉講成「會自動再試」
  - ✔ 〔行為〕家長確認後上傳成功：只開一條連線、只碰自己的 x/<id>，沒有遺囑、不帶玩家編號、不送在線狀態與排隊資料，傳完就斷
  - ✔ 〔行為〕許可不能被借用：上傳前、中、後送回饋、檢舉、大廳、殘篇閣、千秋盃、觀戰都不連
  - ✔ 〔行為〕c：收件處回 HTTP 500、內容卻是 {ok:true,no:編號} → 不算送出（丟錯、不是連線錯誤，留在佇列重送）
  - ✔ 〔行為〕a：檢舉送出中按鈕停用；送到一半出錯時按鈕恢復成「送出檢舉」、可再按，並說送不出去
  - ✔ 〔行為〕a：英文模式「送出中…」「刪除申請送出中…」「送出檢舉失敗」都有英文
  - ✔ 〔行為〕改壞驗證：拿掉停止補送、拿掉 net 標記、不看 HTTP 狀態、拿掉逾時、拿掉送出中鎖、拿掉檢舉恢復，都會被抓到
  - ✔ 〔行為〕沒設收件網址（模擬沒部署）：檢舉照舊走 sendBeacon 送表單，不碰收件網址
  - ✔ 〔行為〕有收件網址：檢舉送到收件網址、帶編號，回條編號對得上才算送出
  - ✔ 〔行為〕收過的編號（dup）也算送出，但 dup 的編號也要對得上
  - ✔ 〔行為〕一般意見回饋（沒有編號）不走收件網址，照舊送表單
  - ✔ 〔行為〕刪除請求（D- 編號）也走收件網址
  - ✔ 〔行為〕改壞驗證：拿掉編號比對、改成不看 ok、拿掉轉向那一行、網址被清空，都會被抓到
  - ✔ 〔原始碼〕privacy.html：中英文都寫到回條紀錄存什麼、為什麼、存多久，期限跟檢舉／刪除請求一致，也跟 sheet-retention.gs 一致
  - ✔ 〔原始碼〕privacy.html 改壞驗證：回條期限比檢舉長、只改中文、拿掉限流說明都會被抓到
  - ✔ 〔行為〕兒童模式：送意見回饋、檢舉、刪除請求（三次 bell）都不連線，status 是 off、沒開任何連線
  - ✔ 〔行為〕① 小筆：sendBeacon 收下＝送出，文字開頭帶「［F-編號］」，原文接在後面；只送一次
  - ✔ 〔行為〕③ 額度一直不釋放：約 8 秒後放棄，整筆丟錯排回佇列、編號不變、記下送到第幾段
  - ✔ 〔行為〕③ 補送從上次沒送到的那一段接著送、編號不變（已送到的不重送）
  - ✔ 〔行為〕③ 佇列裡沒有編號的舊紀錄：補送失敗留回佇列時帶上編號，下次補送編號不變
  - ✔ 〔行為〕③ fbqSave：同一個 F- 編號只留最後一份
  - ✔ 〔行為〕④ 帶 rid 的檢舉不走這條：W226 收件網址照舊（不加 F- 編號、不用 sendBeacon），收不到回條就丟錯
  - ✔ 〔行為〕改壞驗證：fbqSave 同編號改成留第一份，那項要紅
  - ✔ 〔行為〕點下去：記 openReport＝play/<最新那盤>，轉到 #/db/play/<編號>（開的是 items[0]，不是別盤）
  - ✔ 〔行為〕沒下過電腦、讀取失敗、沒有編號：都不出現，也不丟錯
  - ✔ 〔行為〕新產的編號帶四位年份：R-／D-年月日-四碼
  - ✔ 〔行為〕檢舉回條：slow 說「收件處回得慢」、不說「現在送不出去」；q、sent、lost 照舊
  - ✔ 〔行為〕② 沒有編號的舊紀錄：開始送之前就寫回編號，送到一半中斷也沿用同一個 F- 編號
  - ✔ 〔行為〕② 兩輪補送重疊（沒有編號的舊紀錄）：送出去的段落都是同一個 F- 編號
  - ✔ 〔行為〕改壞驗證：拿掉先寫回編號，② 那項要紅
- 截圖：（無）
- 怎麼操作：線上大廳點棋友 → 檢舉 → 送出（可先離線）；設定 → 角色 → 線上大廳 → 我的檢舉。
- 預期結果：跳出 R-月日-四碼 編號；離線時「📮 排隊中」，連線後開發者收件處回了回條才標「✅ 已送出」；已處理要開發者後台標記。

### E15 家長關閉線上大廳時匿名資料也不送

- 從哪一版：2330
- 自動測試：（沒有自動測試，靠截圖與手動步驟）
- 截圖：（無）
- 怎麼操作：設定 → 家長 → 關閉線上大廳，觸發卡關訊號。
- 預期結果：irt 匿名資料不排隊、不送（net.js shareIRT／flushIRT 先檢查）。

### E16 隱私、素材授權、版本、已知限制、驗證紀錄五份文件

- 從哪一版：2330／2345
- 自動測試：（沒有自動測試，靠截圖與手動步驟）
- 截圖：（無）
- 怎麼操作：設定 → 隱私卡片最下面的按鈕；或直接開 /data/docs/privacy.md 等。
- 預期結果：內容與程式行為一致；拿不準的標「待開發者確認」。

### E17 版本可追溯：release.json 雜湊與刻意未發布差異

- 從哪一版：2230
- 自動測試：（沒有自動測試，靠截圖與手動步驟）
- 截圖：（無）
- 怎麼操作：開 /release.json，對照 /index.html、/sw.js 的 SHA-1 前 12 碼。
- 預期結果：一致；intentionalDiffs 說明 07y 那 5 行。

### E18 分析一致性案例庫：34 個真實局面，評等字、兵數、局面句、原因句互相一致

- 從哪一版：2400（下一版）
- 自動測試：62 項（行為 57、混合 3、待分類 2）
  - ✔ 〔行為〕棋盤格念的路數跟著法一致：開局紅炮在 h2＝炮二、紅傌在 b0＝傌八
  - ✔ 〔行為〕案例庫：至少 24 個、紅黑各半左右、該有的情況都有
  - ✔ 〔行為〕r01 紅 炮二平五【正著】：一致性
  - ✔ 〔行為〕r02 紅 仕四進五【穩著】：一致性
  - ✔ 〔行為〕r03 紅 兵五進一【緩著】：一致性
  - ✔ 〔行為〕r04 紅 炮二進七【失著】：一致性
  - ✔ 〔行為〕r05 紅 炮五進四【妙著】：一致性
  - ✔ 〔行為〕r06 紅 傌二進三【失著】：一致性
  - ✔ 〔行為〕r07 紅 俥一平二【敗著】：一致性
  - ✔ 〔行為〕r08 紅 炮八進五【敗著】：一致性
  - ✔ 〔行為〕r09 紅 俥八進二【緩著】：一致性
  - ✔ 〔行為〕r10 紅 炮二平一【失著】：一致性
  - ✔ 〔行為〕r11 紅 傌四進三【穩著】：一致性
  - ✔ 〔行為〕r12 紅 俥七進五【敗著】：一致性
  - ✔ 〔行為〕r13 紅 俥六進五【敗著】：一致性
  - ✔ 〔行為〕r14 紅 俥三進一【正著】：一致性
  - ✔ 〔行為〕r15 紅 俥三平六【敗著】：一致性
  - ✔ 〔行為〕r16 紅 俥三退一【敗著】：一致性
  - ✔ 〔行為〕r17 紅 兵一進一【敗著】：一致性
  - ✔ 〔行為〕r18 紅 俥八進八【正著】：一致性
  - ✔ 〔行為〕b01 黑 馬8進7【正著】：一致性
  - ✔ 〔行為〕b02 黑 士6進5【穩著】：一致性
  - ✔ 〔行為〕b03 黑 砲2進1【緩著】：一致性
  - ✔ 〔行為〕b04 黑 卒3進1【失著】：一致性
  - ✔ 〔行為〕b05 黑 卒5進1【敗著】：一致性
  - ✔ 〔行為〕b06 黑 砲8進5【敗著】：一致性
  - ✔ 〔行為〕b07 黑 馬8進7【失著】：一致性
  - ✔ 〔行為〕b08 黑 砲5進4【妙著】：一致性
  - ✔ 〔行為〕b09 黑 車9平8【敗著】：一致性
  - ✔ 〔行為〕b10 黑 車8進5【緩著】：一致性
  - ✔ 〔行為〕b11 黑 車8進1【敗著】：一致性
  - ✔ 〔行為〕b12 黑 卒5進1【失著】：一致性
  - ✔ 〔行為〕b13 黑 車3進1【正著】：一致性
  - ✔ 〔行為〕b14 黑 車3平6【敗著】：一致性
  - ✔ 〔行為〕b15 黑 車2進7【妙著】：一致性
  - ✔ 〔行為〕b16 黑 車2進1【敗著】：一致性
  - ✔ 〔行為〕穩著不講錯過吃子：b10 同一個局面，loss 改成 57（穩著）就不說「白吃對方的相」，71（緩著）才說
  - ✔ 〔行為〕快照：全部案例的完整文字跟 analysis-cases.snap.md 一樣
  - ✔ 〔行為〕存檔 hl=3（子和落點都亮過）重進：藍框是這一步正解 b0c2 的起點和落點
  - ✔ 〔行為〕入口貼著圖的最上和最下：退回整張圖完整顯示（等於原本 r07-fit），不裁
  - ✔ 〔行為〕包裝：手機直向（402×874）照原本的 r07Wide 走、圖框樣式不動；iPad 直向（820×1180）由 07fl 接手、填滿寬度
  - ✔ 〔行為〕意見回饋 885：「我的角色」書齋牆（.mz-wall）在 iPad 直向不縮成一屏、照手機滿寬往下捲；橫向照原本的 r07Wide
  - ✔ 〔行為〕巡法固定案例（#196 審查第 1 點：銅人不動、改成逆時針都要抓得到）：空房間照目前方向跳；馬腿被蹩就順時針換下一個方向；上廳銅人的巡場路線固定
  - ✔ 〔行為〕① 案例從現在的原始檔都切得到：練功房三種分組標題＋9 處；中英文、7 種寬度；英文用 App 的翻譯、data-noi18n 不翻
  - ✔ 〔行為〕② 樣板改了切不到：說出是哪個案例，結束代碼 2、不開 Chrome
  - ﹣ 略過 〔行為〕必改 1：真實引擎資料（xiangqi-db/analysis-cache.json）裡走進殺棋的步，還原後都不是正著、穩著（略過原因：沒有 analysis-cache.json）
  - ✔ 〔行為〕P1：重評重現的案例——score＝999、base＝80 的紀錄：工具標「不一致」，而且任何統計都沒有算進去（有它、沒有它，驗證母體的每一個數字都一樣）
  - ✔ 〔行為〕P1：重評重現的案例——full:0（我方沒有每一步都評完）的紀錄：標出來，而且不計入驗證母體的 base.n、score.n；只在「描述」那一段出現
  - ✔ 〔行為〕P2：重評重現的案例——ACPL 對 base 的 120 盤全來自同一個匿名碼、另外 20 個匿名碼只有失誤率：ACPL 那一對是 1 人，標「單人探索」，不能借別人的人數算成跨玩家
  - ✔ 〔行為〕① 惡意名字案例庫：每一個都判不合格（原因照預期），顯示時換成系統稱號，轉義後沒有 < > "
  - ✔ 〔待分類〕device-fit rulesBoth：同一格同時算舊規則與新規則，r1／r2／r3 各自歸因
  - ✔ 〔待分類〕點擊區：設定房間、線上大廳的場景標籤（.shp-spot）外框小，但 07z spotHit＋r07Solve 撐出 ≥44×44、不互疊
  - ✔ 〔行為〕案例表：每一案都有攻擊、對照、預期；還沒修的寫了為什麼；R05-bypass、R05-wire 已修（blocked），預期裡照實寫了擋不住的部分
  - ✔ 〔行為〕蹩馬腿：b0 傌前面 b1 有子，只剩 b0d1
  - ✔ 〔混合〕iPhone 402×874（直式圖）：所有入口的標籤兩兩不疊，真的 r07Solve 排完沒有相疊、都撐到 44
  - ✔ 〔混合〕iPad 820×1180 直（直式圖）：所有入口的標籤兩兩不疊，真的 r07Solve 排完沒有相疊、都撐到 44
  - ✔ 〔混合〕iPad 1180×820 橫（橫式圖）：所有入口的標籤兩兩不疊，真的 r07Solve 排完沒有相疊、都撐到 44
  - ✔ 〔行為〕〔接線〕ttFill、r07Push、07f shpFit 都改叫 ttSpotIn；shpFit 不再照目前的 left 往上加
  - ✔ 〔行為〕手算案例 1～3：沒人保護白吃、有保護吃了虧本、大換小賺
  - ✔ 〔行為〕手算案例 4：自己停手比較好（再吃回去會被反吃一俥）
  - ✔ 〔行為〕手算案例 5：對方停手比較好（吃回來會被吃車）
  - ✔ 〔行為〕手算案例 6～7：過河卒算 2 分；被牽制的俥不能吃
- 截圖：（無）
- 怎麼操作：看公開文件 /data/docs/analysis-cases.md：每個案例的局面、評等、兵值、局面句、原因句與判定理由；本機可跑 node --test tools/test-analysis-cases.js 重現。
- 預期結果：7 條一致性規則全部成立（同一步各處兵數相同、白送只在吃不回時說、錯過殺棋只在有殺棋訊號時說…）。

### E19 續局與分頁衝突：Web Locks 讓會改盤面的動作排隊、版本號防覆蓋、換盤備份可救回、存檔壞掉改讀上一份、看得到的對局保存紀錄

- 從哪一版：2400（下一版）
- 自動測試：62 項（行為 34、混合 3、原始碼比對 4、待分類 21）
  - ✔ 〔行為〕優勢判勝：+600 要連兩次；+590／+610 交錯不算；null 跳過不打斷
  - ✔ 〔行為〕改壞驗證：「連兩次」改成一次就算，+590／+610 交錯那一項要抓到
  - ✔ 〔待分類〕〔原始碼〕接線：設定頁角色分頁呼叫 dglSetRow；觀星臺 gxtSky 開 dglXiuSheet；包一層 setTop 放兩條；角色卡寫到星圖；新字有英文
  - ✔ 〔行為〕桌面（沒有觸控的 Mac、Windows）兩家都給，連結另開分頁
  - ✔ 〔行為〕③ 挑戰電腦分頁鈕：練功房那顆帶 data-i18n="cpu.segFree"，英文是一個字的 Practice；別處的「練功房」照舊 Practice room
  - ✔ 〔行為〕④ 窄螢幕英文：對局按鈕列（#acts）flex:1 1 auto＋min-width:0＋12px；分頁鈕 .cpu-seg 12px（版面規則最小 12px）；只在 359px 以下、只在英文
  - ✔ 〔原始碼〕只開一個瀏覽器、finally 一定關、每個分頁都設測試房 xq_test、檔名不是 test- 開頭
  - ✔ 〔行為〕開 App 時能不能直接回去：6 小時內、同一盤還在還沒下完；過期、換盤、下完、已過關、網址怪的都不行
  - ✔ 〔行為〕冷啟動要不要直接回去：只在這個分頁第一次打開、網址是首頁、不是自動化瀏覽器
  - ✔ 〔行為〕中斷恢復：分頁第一次打開、網址是首頁、6 小時內被打斷的那盤還在 → 直接回去、不再問；同分頁重開、過期、深連結都不動
  - ✔ 〔混合〕選關分章：分頁兩顆（章名照提案二）、每章只列自己的六關、每關只有「第 n 關・關名」加一排星；開打前一行寫這一關的三個目標；新關的獎勵照舊（journey 開頭 bh:gs＝不給修為、不回定軌力）
  - ﹣ 略過 〔待分類〕第 9 批 古戰場滿版地圖：英文時地名、戰役名不放進上緣被頁名條和「卷」分頁蓋住的那一條（約 104px）；左右也還在框裡（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ﹣ 略過 〔待分類〕第 12 批 古戰場：直式 375×812、390×844，橫式 812×375、844×390，中英文——標籤（地名＋戰役名）不重疊、戰役點完整在看得到的範圍（不在頁名條／卷分頁、清單鈕底下）、清單鈕在畫面內、字級跟直式差不多（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ﹣ 略過 〔待分類〕第 13 批 古戰場（保守估算）：直式 375×812、390×844，橫式 812×375、844×390，中英文——標籤不壓任何戰役點的外圈（含自己）、不壓別的標籤、不進分頁列和清單鈕；秦卷一的桂陵／伊闕、第 4 場四行標籤特別點名（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ﹣ 略過 〔待分類〕第 15 批 古戰場橫式（812×375、844×390 抽屜開／沒開）每朝每卷、中英文：不輸出戰役名、引線，只有編號（字至少 11px）；點與編號不進分頁列、清單鈕；地名不壓點、不互壓；同一卷排兩次一樣（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ✔ 〔行為〕設定頁：四個分頁、各段標題、開關名稱都翻得出英文
  - ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：05 設定頁四個分頁（含開關底下的說明小字）
  - ✔ 〔行為〕鍵值化：data-i18n 的元素原文改字也換得對（設定分頁、標題、結果視窗、開新局選單、線上結果帶名字），切回繁中一字不差，繁中模式不動
  - ✔ 〔原始碼〕mateFx 記下開始時是哪一盤；逐格消融、hide、減少動態三處換盤都還原、不藏
  - ✔ 〔行為〕舊引擎不認得 color-mix：選中的分頁字色跟底色不同（經典、漢、魏晉、秦）；新引擎照舊用原本的紙色
  - ✔ 〔行為〕375 寬中文「‹回我的角色」：兩顆分頁鈕折行就把返回鈕縮成「‹」，縮完一行；放得下不動；沒有分頁鈕的頁拿掉
  - ✔ 〔行為〕改壞驗證：電影版、分頁版說明字 top 各自改回 8vh 都要紅
  - ✔ 〔原始碼〕只開一個瀏覽器、開之前先等別的無頭瀏覽器、每個分頁設測試房、finally 一定關、有失敗結束碼 1、檔名不是 test- 開頭
  - ✔ 〔行為〕〔行為〕②頁名條變高時卷分頁往下排，不蓋住進度字；標題放不下先縮字（最小 12px）再收起來
  - ✔ 〔行為〕〔行為〕②打開卡片：選中的標記和名稱在卷分頁下緣到抽屜上緣之間；別的標記、地名壓到就先藏，收起抽屜都回來
  - ✔ 〔待分類〕〔原始碼〕對局頁傳 ex.start；桌邊排法、巨盤星軌都用 CAPBASE；換盤（gid／開局不同）就重算
  - ✔ 〔行為〕九關都在序章（第一個分頁）、關名 A1～C3、擺法合法；主線第 1～12 關沒動
  - ✔ 〔待分類〕D P3-1：英文時設定分頁縮字不切、清單小字可以換行（只在 html[lang=en]）
  - ✔ 〔待分類〕點擊區 CSS：設定分頁、開關、開關列、說明文件鈕、怎麼判、檢查更新、城市選單、收起畫軸、文牒、存檔鈕、規則、＋星輝、平面棋盤、鏡頭鈕
  - ﹣ 略過 〔待分類〕E-1：審查備註照實際畫面（沒有底部分頁列、🗺 地圖、新手練習），Notes 不超過 4000 字（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
  - ﹣ 略過 〔待分類〕D P2-2：開場電影字幕（OP_FILM1／2、分頁版、標題、序局提示）、序局視窗的操作說明全部翻得出（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
  - ✔ 〔待分類〕N27-1：標題裡有按鈕／分頁鈕（挑戰電腦 .cpu-seg）不限高——照 CSS 算鈕實際露出的高度：320／375／393／430 寬、中英都是完整 44px（斷網只影響寬度、不影響高度；畫面上實際能點的高度仍請瀏覽器複驗）
  - ✔ 〔待分類〕N27-2：挑戰電腦的兩顆分頁鈕放不下就拿掉小圖示、縮字（12px，再不行 11px 換行）；標題字和返回鈕不動；放得下不縮
  - ✔ 〔待分類〕R28-2：360 寬以下標題是分頁鈕的頁（挑戰電腦）不放離線牌，分頁鈕拿回寬度；其他頁照常有牌子
  - ✔ 〔待分類〕N31-3：冷開會出開頭畫面時，m.html 在畫頂欄、分頁鈕之前就蓋上底幕（跟 05b 同一套判斷）；05b 跑完拿掉，保險 6 秒
  - ✔ 〔待分類〕第 10 批 N10-4／D-6：英文標籤每個候選位置先往框內收再挑（不壓到別的標籤）；上緣讓開的高度照頁名條＋卷分頁實際量到的（op.top）
  - ✔ 〔待分類〕第 11 批 N10-2 古戰場橫式：取景框往上多留被頁名條＋卷分頁蓋住的那一條，戰役點都在它下面（中英文一樣）；沒量到上緣（op.top）照舊
  - ✔ 〔待分類〕第 11 批 N10-2 古戰場寬螢幕（橫式手機 844 寬也算）：抽屜沒開時地圖、ⓘ、卷分頁撐到右邊；抽屜打開時重排；寬螢幕一開始就先當抽屜開著排（不排兩次）
  - ✔ 〔待分類〕第 13 批 古戰場排版：每個戰役點照實際外圈＋光暈當障礙（含自己）；字寬 .64、行高 1.25；分頁列中英文的字都不進去（擠不下縮字）；四個位置都不行不再挑「只壓到光暈」的
  - ✔ 〔待分類〕第 13 批 (b) 畫完再量一次（btFix）：字型載完、等平移動畫走完才量；壓到戰役點圖形、分頁、按鈕、前面的字＝第 1 次挪開，第 2 次縮字；不算看不見的點選熱區
  - ✔ 〔待分類〕第 14 批 btFix 實測：戰役名先調（只讓戰役點、按鈕、分頁、別的戰役名，挪動最多 2.5 個字高，再遠就縮字）；地名最後調，讓所有東西，挪一次還壓到就不畫；戰役名不為地名移動
  - ✔ 〔行為〕模擬玩家情境：沒選角色、晉級賽下到一半，新分頁打開＝不出教學、主按鈕 ▶ 接著下
  - ✔ 〔行為〕多分頁：兩個分頁都掛 storage 事件；存檔最前面是 seq、tab（各分頁代號不同），每寫一次 seq +1
  - ✔ 〔行為〕多分頁：兩分頁交錯落子（A 走、B 接著走、A 再走…）不會互蓋：步數一路增加、兩邊看到同一盤
  - ✔ 〔行為〕多分頁：兩分頁幾乎同時落子（B 還沒收到 storage 事件）＝B 那一步不算、不覆蓋，提示「另一個分頁剛下了一步」並改看最新
  - ✔ 〔行為〕多分頁：事件已經到了但 B 畫面還是舊的（還沒重新讀）＝一樣不算那一步
  - ✔ 〔行為〕多分頁：兩個分頁都替電腦算了一步（寫入的那一刻才撞）＝後寫的不覆蓋（版本號擋下），丟掉自己那份
  - ✔ 〔行為〕多分頁：另一個分頁在同一盤走了一步＝不提示換盤；開了別盤（同一種）＝提示一次、原本那盤留備份、紀錄有「被另一個分頁換盤」可以 ↩ 回去
  - ✔ 〔行為〕多分頁：另一個分頁開了別種棋＝原本那盤收進 xq_play2（不另存備份），一樣可以 ↩ 回去
  - ✔ 〔行為〕多分頁：被清掉（讀檔、開新旅程、localStorage.clear）＝提示、記「清掉了」，不留備份；別的鍵、sessionStorage 的事件、本來就沒載入的分頁都不動
  - ✔ 〔行為〕崩潰：寫入時 setItem 丟例外（空間不足）＝舊的那版原封不動；重開回到最後一個完整存檔，紀錄有「存檔失敗」「重開後接續」
  - ✔ 〔行為〕崩潰：xq_play 壞掉（JSON 斷在一半）＝重開改讀 xq_playPrev（上一個完整存檔）、寫回去，紀錄有「改讀上一份完整存檔」；兩份都壞＝開新的、不當掉
  - ✔ 〔行為〕保存紀錄：事件順序（新的在前）、連續自動存檔合成一筆、最多 20 筆、不存棋譜
  - ✔ 〔原始碼〕開頭畫面 menu 照 tsmMenu 排、fwNeed 走 tsmFirst、journeyStart 只在 had 或沒進度時清、local.js 舊分頁不寫回
  - ﹣ 略過 〔待分類〕13 大廳安全須知寫實際的按鈕名稱；系統分頁隱私卡片直接有「刪除這支手機的全部資料」（兩版都有，沿用兩次確認）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
  - ✔ 〔行為〕8 塊牌：四角在圖內、左上右上右下左下；順序照 TM_Q（近到遠、左右交錯：偶數在左、奇數在右，越遠越小）
  - ✔ 〔行為〕改壞驗證：拿掉換盤重設那一句，新局還停在第 2 步
  - ✔ 〔混合〕整場只有一個 3D 實例：開 3D 時先把對局頁那個收掉；之後重畫、換盤、換視角、再開一場都不再建；3D 開著時 whl3dOn＝true（對局頁的 parkDraw 不建新的）
  - ✔ 〔行為〕換盤：park3d 拿到的是新那一盤的局面，ex.bkey 換成那一盤的（同一盤重畫不變）；被吃子、開局照那一盤算；選取不帶過去
  - ✔ 〔混合〕park3d 換盤直接擺好：bkey 變了＝不拿上一盤比對（prevB 清掉 → 整盤重擺，不會把碰巧對得上的子當成走過去）、進行中的動畫當場收尾、拖到一半的子放下；第一次給 bkey、同一盤都不動
  - ✔ 〔行為〕哪一張完整、哪兩張簡化：目前這盤交給 park3d（完整角色），另外兩盤照盤號一左一右交給簡化棋盤；換盤後跟著換；兩盤的舊存檔只有一張簡化
  - ✔ 〔行為〕換盤（點縮圖、「先救」、自動跳盤、點簡化棋盤都走 whlGo）在 3D：鏡頭先飛、飛到了才換內容；飛的時候不收點擊；park3d 還在播走子動畫就先等；飛太久直接換
- 截圖：（無）
- 怎麼操作：同一網址開兩個分頁輪流或幾乎同時落子；或在一個分頁下到一半，另一個分頁開新盤；設定 →「💾 存檔」→「🧾 對局保存紀錄」。步驟詳見公開文件 /data/docs/resume-state.md 第 9 節。
- 預期結果：同一瞬間兩個分頁落子也會排隊處理（支援 Web Locks 的瀏覽器）；舊分頁不會蓋掉新盤並提示「已切換到最新」；被換掉的盤可「↩ 回到那一盤」；存檔斷一半時回到上一份完整存檔。

### E20 3D 入座運鏡（先看到對面角色再拉近）與省電模式（自動／開／關、閒置降幀）

- 從哪一版：2400（下一版）
- 自動測試：23 項（行為 15、原始碼比對 5、待分類 3）
  - ✔ 〔原始碼〕減少動態：不運鏡、不震、不閃
  - ✔ 〔行為〕871：parkDraw 跑車輪戰（quietMate）→ 沒有入座運鏡、小帥不打招呼；換一盤也不補播
  - ✔ 〔行為〕871：一般挑戰電腦（沒有 quietMate）照舊有入座運鏡和小帥招呼（沒有被一起關掉）
  - ﹣ 略過 〔待分類〕第 8 批 P2-2：設定 → 棋盤 3D 效能紀錄（目前／上次在園子、每秒幾幀、省電開關、原因、上次進場幾秒、園子沒開著）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ﹣ 略過 〔待分類〕第 9 批 P2-2：3D 效能紀錄的幀數、秒數、記憶體有小數也翻得出（park3d perf fps＝四捨五入到 0.1）；#pkPwNow 是單一文字節點（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ✔ 〔原始碼〕一般走子落地才叫 landFx（吃子不叫）；黑洞走子用 gntMove 的落地回呼；減少動態、省電只出聲
  - ✔ 〔原始碼〕幻影棋客半透明：只有 k:pika／k:pika2 會進來；材質複製後透明、照寫深度、不投影；每格更新；2D 立牌一樣淡；省電停住、減少動態不呼吸
  - ✔ 〔原始碼〕量測接進動畫迴圈；動態解析度；省電時黑洞略過鏡像角色
  - ✔ 〔行為〕入座運鏡時間曲線：前 1.8 秒停在坐著看、之後 0.8 秒 ease 到 topfit
  - ✔ 〔行為〕坐著看（運鏡起點）看得到對面的人和小帥；topfit（終點）看不到對面的人——所以才要先停一下
  - ✔ 〔行為〕運鏡路徑：俯角 0→0.5、距離 1→topfit，中途棋盤框一直在畫面裡
  - ✔ 〔行為〕自動：一般手機不省電
  - ✔ 〔行為〕自動：沒充電而且電量低於 20% 才省電；在充電不算
  - ✔ 〔行為〕pwGap：沒省電每格都畫；省電但在動每格都畫；閒置 3 秒內每秒 10 格，之後每秒 2 格
  - ✔ 〔行為〕閒置 60 秒（60Hz）：一般模式畫 3600 次，省電只畫約 144 次（前 3 秒每秒 10 格、之後每秒 2 格，少 95% 以上）
  - ✔ 〔行為〕閒置 10 分鐘（60Hz、120Hz）：省電每秒約 2 格
  - ✔ 〔行為〕拖曳、走子時省電也照樣每格都畫（不會卡）
  - ✔ 〔行為〕一盤棋的節奏（每 20 秒走一步，每步動 1.5 秒）：省電少畫 85% 以上
  - ✔ 〔行為〕fpsWin：滿 5 秒回平均；中間斷超過 1 秒就重來
  - ✔ 〔原始碼〕原始碼：park3d 省電、運鏡、計數接進動畫迴圈
  - ✔ 〔行為〕開發者模式＋打開：右上角一個不擋點選、避開瀏海的小框；整頁 60 fps
  - ✔ 〔行為〕3D：顯示 3D 幀數、省電模式開關和原因、畫素比、抗鋸齒；3D 沒在畫時照實說
  - ﹣ 略過 〔待分類〕D P2-3：省電模式、四顆靜音鈕的 aria-label 有英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- 截圖：（無）
- 怎麼操作：手機直式清掉 m_parkView 進挑戰電腦；Console 看 __PK.perf；設定 → 棋盤 → 更多設定 → 省電模式。實機溫度與耗電 A／B 步驟見 /data/docs/power.md 第三節。
- 預期結果：先坐著看約 1.8 秒再拉到俯視；省電開時閒置每秒約 2 格、拖曳時照常順；模擬閒置 10 分鐘少畫約 97%。

### E21 無障礙：螢幕報讀與鍵盤模式、高對比主題（對比 ≥7:1）、字級最大 2 倍與跟著系統字級、靜態稽核

- 從哪一版：0100（下一版）
- 自動測試：73 項（行為 39、混合 5、原始碼比對 11、待分類 18）
  - ✔ 〔行為〕axsPan：翻轉棋盤（執黑）左右對調；路數跟 11b axmPos 念的一樣（一路在右）
  - ✔ 〔行為〕axsLoadStep：超過 0.8 秒才念「載入中…」，好了念「載入完成」；很快就好不念；標籤跟著工作
  - ✔ 〔原始碼〕空間導覽：XQDOC 有 tour；a11y-tour.md 兩邊一樣、寫到首頁、茶肆、大廳、棋譜庫、園子和園子地點清單；不含會被當成載入提示的字
  - ✔ 〔行為〕棋盤格念的路數跟著法一致：開局紅炮在 h2＝炮二、紅傌在 b0＝傌八
  - ✔ 〔行為〕對比計算：黑白 21:1、#777 對白 4.48:1、同色 1:1（app 與稽核腳本一致）
  - ✔ 〔行為〕高對比主題：文字、按鈕、棋盤線、棋子字都 7:1 以上
  - ✔ 〔混合〕m.css 的高對比段跟 axmHcv() 同一組色碼，而且標註 11/12 無障礙
  - ✔ 〔行為〕字級：多超大 1.6、最大 2.0；系統字級換算與最接近的檔位
  - ✔ 〔混合〕跟著系統字級（11/12 開發者：自動跟著）：沒選過字級、沒動過開關就算開著；選了字級或關掉就照玩家的
  - ✔ 〔原始碼〕放大後貼邊的場景標籤推回畫面內（11/12 iPhone 實測官階、棋子聲被切掉；已在正式站注入驗證 440 寬、最大字級全在 2～438px）
  - ✔ 〔行為〕棋鐘：跨過 5 分、1 分、30 秒、10 秒才念
  - ✔ 〔原始碼〕接線：m.html include 11b-a11y.js；螢幕報讀模式讓 focusOn() 打開；設定頁有開關；名稱不撞
  - ✔ 〔行為〕②CSS：紅底刪除鈕、高對比例外、首頁小牌
  - ✔ 〔原始碼〕關卡是小格（手機一列三格）：關號＋星數；讀屏照舊念完整的關名、狀態與數值；鎖住的關照舊擋
  - ✔ 〔行為〕③改壞：不縮、最小字級拿掉、不還原
  - ✔ 〔行為〕文字：畫面字級都不小於 12px；沒有聊天、自由輸入只有邀請碼一格
  - ✔ 〔行為〕高對比棋子（hiCon）或高對比主題開著：不重複畫黑環和將字牌，只把上一步改朱橘
  - ✔ 〔行為〕WCAG 對比公式：黑白 21:1、#777 對白約 4.48:1；全色盲模擬只剩亮度
  - ✔ 〔混合〕段位牌寫「差 N 分升段」，螢幕報讀念出分數與下一段
  - ✔ 〔待分類〕角色卡五項：頭部名字＋修為 Lv（大字）、紅血、藍血（卡面不寫定軌力、星芒，細則裡才有）、攻擊力與防禦兩格、我的角色頁；讀屏照順序念「體力 30／30」
  - ✔ 〔行為〕W121-6 park3d.js 建立操作提示那一行實跑：抬高、可換行置中、不超出園子寬；字級顏色淡出照舊
  - ✔ 〔行為〕〔行為〕邊夠深、字夠亮、邊夠粗（對比至少 0.6；邊寬不小於字高的 15%）
  - ✔ 〔行為〕主張紙條（圖最上方）排在入口前面，旁白先念它
  - ✔ 〔待分類〕〔原始碼〕11/14 開發者：長卷開著時中間橋頭「← 西市」「觀星臺 →」藏起來（太佔版面），只靠兩側 ‹ › 指引；藏起來時兩側箭頭不再當成重複、旁白照念
  - ✔ 〔行為〕m.html 收進來，排在 07z（hmArtTop）和 07z6（地圖鈕）後面；高對比時頂欄是黑字
  - ✔ 〔原始碼〕新手課下棋頁加 camp-lv；說明 17px、講解 16px，跟著 App 字級放大
  - ﹣ 略過 〔待分類〕第 12 批 古戰場：直式 375×812、390×844，橫式 812×375、844×390，中英文——標籤（地名＋戰役名）不重疊、戰役點完整在看得到的範圍（不在頁名條／卷分頁、清單鈕底下）、清單鈕在畫面內、字級跟直式差不多（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
  - ✔ 〔行為〕每步念法：你走／電腦走、吃子、將軍、將死、輪到你；看棋譜用 Red／Black；格子念法
  - ✔ 〔混合〕英文開機：html lang＝en、標題、讀螢幕念法換成英文；axSay 先翻再念；結果視窗念的是換好的英文
  - ✔ 〔行為〕繁中開機：什麼都不裝（沒有 MutationObserver、念法照舊）；簡體模式 html lang＝zh-Hans
  - ✔ 〔待分類〕G-1（P1）：名帖的「🚩 檢舉」「🚫 封鎖」「解除封鎖」鈕自帶深底淺字＋框線，不管名帖底色都看得清楚（對比 ≥ 4.5:1）、高 44；網頁版同一支程式
  - ✔ 〔待分類〕H P2-3：3D 園子按「＋」放大後點棋子不會被當成「點兩下回全盤」——點到棋盤格一律照常選子、走子，只有點在棋盤外的兩下才回正
  - ✔ 〔待分類〕K P3-5、H P3-8：字級變大——沒設 text-size-adjust，iOS 轉向／摺疊後會自動放大文字（Text Autosizing），版面跟著被撐開；補上 100%
  - ✔ 〔待分類〕I P3：換手機產生轉移碼前先確認（照實際規則）、點擊區、朝代配色提示看得到、面板高度跟內容、簡體用詞、彈窗避開動態島、護眼文案、冷啟動字級、最大字級版面、音效圖鑑不寫平台名、裝置代號看得到、切開關後面板留著
  - ✔ 〔原始碼〕W65：戰書段的連結（看破陣那一盤）固定深色字，不跟深色主題的 --ink 變淺；跟淺米底的對比夠
  - ✔ 〔行為〕播的內容：該派的牆面材質、標題卡（拿掉開頭圖示、中英文）、跳過提示；不讓讀螢幕軟體念
  - ✔ 〔行為〕頂欄「更多」與返回鍵的念法
  - ✔ 〔行為〕〔行為〕英文頁名剛好折兩行：縮到一行（最小 12px）；縮了還是兩行就回原字級
  - ✔ 〔原始碼〕segb 只縮返回鈕的字、不拿掉（旁白照念）；舊引擎英文返回鈕看 hasseg，不靠 :has()
  - ✔ 〔行為〕〔行為〕頂欄英文標題：兩行內放得下的維持原本字級，超過兩行才縮、最小 12px；中文、寬螢幕、標題是按鈕的不動
  - ✔ 〔行為〕〔行為〕②十二朝每一卷、中英文：卡片開關 8 次，戰役名、地名的字級、y、行距、藏不藏跟第一次一模一樣
  - ✔ 〔原始碼〕②按鈕、標題不折行；英文用短字；標題有圖示時高度上限放寬，字級只在超過兩行時才縮
  - ✔ 〔行為〕車輪戰別桌 3D 小棋子（simPMesh 實跑）：關＝原本米色棋面、紅黑只差字色；高對比／色弱模式＝紅子白底紅字、黑子黑底白字、側邊深淺分得開；換設定清掉重建
  - ✔ 〔行為〕高對比（hiCon／高對比主題）：可走＝黃點黑邊、可吃＝四角瞄準框、將軍＝加粗紅圈＋「將」字牌；上一步、建議維持原色
  - ✔ 〔行為〕色弱模式：上一步朱橘＋黑白兩圈（由外而內 白→黑→朱橘，疊的順序也一樣）、建議改藍色虛線框、其他同高對比
  - ✔ 〔行為〕高對比棋面：黑子＝黑底、白圈、白字；紅子＝白底、紅圈、紅字（跟平面棋盤「黑子反白」一致）
  - ✔ 〔行為〕06-cpu parkLook：色弱模式併進 hc（棋子換高對比、不用整套朝代圖）並另給 cb；跟高對比棋子共存
  - ✔ 〔原始碼〕park3d：draw 用 pkcbMarks 畫提示、look 的 hc／cb 換了會重畫棋面、新記號不經色調映射、高對比棋面與側邊用 PKCB
  - ✔ 〔原始碼〕06-cpu：hc 含 cbMode、parkLook 只在高對比棋子時才不畫風格底圖；07cb：cbApply 呼叫 cbPark；說明文件兩份一樣、3D 已套用
  - ✔ 〔待分類〕D P2-2：英文字幕可以換行（字級照中文字數算、原本不換行）；只在 html[lang=en]
  - ✔ 〔待分類〕T3：棋盤格讀螢幕名稱的後綴（已選取、預定落點、可以吃、可以走到這裡、被將軍、剛走到這裡）英文介面直接英文；11b 找選中格子兩種都認
  - ﹣ 略過 〔待分類〕U4：讀螢幕播報區的固定句（載入中／完成、象棋引擎、靜音切換、棋鐘提醒）英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
  - ✔ 〔待分類〕語音：程式不再讀 data/voice，組版不再複製、預存清單不列；設定頁試聽直接念；音效圖鑑、關於頁照實寫
  - ✔ 〔待分類〕語音：原生 App 有 XQSpeech 外掛就用它（不碰 speechSynthesis）；網頁版第一次排到空檔、挑不到語音不念、3 秒沒開始就記住這支手機的系統語音不可靠
  - ✔ 〔待分類〕N6-6 讀螢幕播報區：視窗的字在第 160 字是空白時也對得上，念英文；英文時 modal 先翻再念
  - ✔ 〔待分類〕N7-1 英文 480px 以下返回鈕最多佔頂欄 40%、放不下刪節號（字留在按鈕裡，讀螢幕念全文）；星門圍城只留「‹」的規則比它具體；中文不套用
  - ✔ 〔待分類〕P3-3 讀螢幕播報區：同一句 3 秒內只寫一次；視窗按鈕關掉時把那個視窗念過的那一行拿掉；英文包一層也回傳實際寫進去的那句
  - ✔ 〔待分類〕N8-2 英文模式開機就跳的視窗（序局邀局）：播報區念的中文等外掛字典載完換成英文；中文模式、視窗已關、本來就是英文都不動；換頁清掉舊句子
  - ✔ 〔待分類〕第 10 批 D-5 播報區：英文、視窗的字還有中文（外掛字典還沒載完）先不念，載完翻好只念一次；英文的直接念一次；任何一顆按鈕關視窗清掉念過的每一句；3 秒內同一句（去掉圖示）不管中間插了什麼都不再寫
  - ✔ 〔待分類〕第 12 批 古戰場字級照實際像素：橫式（829、490 寬）的戰役名、地名、戰役點跟直式（390 寬）差不多大，不再大一倍
  - ✔ 〔行為〕(d) 排除：黑洞巨盤、室內、橋上、星空環景、沒設計的朝代不建；高對比、色弱、自選棋盤、自訂棋盤圖照原本棋盤
  - ✔ 〔行為〕拉滑桿（sxmApply）：每條匯流排平滑換到新音量（setTargetAtTime 15ms）、背景音樂播放器音量跟著、語音 0 就停念
  - ✔ 〔行為〕smScene 用橫式圖：琴囊、棋盤框、高對比描金照條目；原圖照 SM_BOARD 的像素
  - ✔ 〔混合〕大字模式：橫式木牌以板面中心為準、寬度放大 58/45、top 寫中心、高度交回 CSS；一般字級照條目；m.css 字級照 --fz 放大
  - ✔ 〔原始碼〕5 頁都掛 shpScw；m.css 橫式字級縮小
  - ✔ 〔行為〕畫出來的線：不擋點選、報讀器不念；擺成整條、斷開從中間裂成兩段；色弱模式加虛線；減少動態不放動畫
  - ✔ 〔行為〕《梅花譜》第 1 局主變走 8 手、第 9 手走偏：第 9 手才顯靈（第 6 手以後）、只顯靈一次，念「古譜顯靈：《梅花譜》局名」
  - ✔ 〔行為〕④ 開局吐司：強敵關開局 1.6 秒跳「⚔ 強敵關：○○」並交給 axSay 念；已經離開這一盤就不跳；不是強敵關不排計時器
  - ✔ 〔行為〕③ 英文段位名較長時字級縮小、不超過原本
  - ✔ 〔行為〕字數估算的前提還在：英文窄螢幕 #back 最多 40% 寬、沒有另設字級
  - ✔ 〔行為〕改壞驗證：#back 最大寬度改掉、或另設字級，前提檢查要抓到
  - ✔ 〔行為〕〔行為〕每一宿都有星官示意、點選範圍；點亮的有 on、選取的有 sel；讀屏念宿名
  - ✔ 〔行為〕簡體模式：畫布、輸入框的內容不動，但 aria-label、placeholder 要轉（學習週報畫布讀螢幕念的字）
- 截圖：（無）
- 怎麼操作：設定 → 系統 → ♿ 無障礙：開螢幕報讀與鍵盤模式；對局按 B 跳到棋盤、方向鍵移動、Enter 選子落子、R 讀盤面；開高對比主題；字級選「最大」。稽核報告見 /data/docs/a11y.md。
- 預期結果：每步念「你走…；電腦走…；輪到你」；高對比白底黑線；靜態稽核 12 個問題修掉 10 個，剩 2 個在執行時補上。VoiceOver 實機待開發者驗證。

### E22 教練功能：PGN／中文記譜匯出、殘局 621 題戰術主題標籤與依主題選題、作業連結（不收集資料）

- 從哪一版：0100（下一版）
- 自動測試：37 項（行為 22、混合 1、原始碼比對 9、待分類 5）
  - ✔ 〔行為〕高對比主題：文字、按鈕、棋盤線、棋子字都 7:1 以上
  - ✔ 〔行為〕高對比棋子（hiCon）或高對比主題開著：不重複畫黑環和將字牌，只把上一步改朱橘
  - ✔ 〔待分類〕全部經過同一個判斷（改 07w7 一處全部一起變）；退路；深色主題照舊；時辰鐘、黑洞檔沒動
  - ✔ 〔行為〕讀 PGN：標籤（含跳脫的引號）、ICCS 著法（大小寫、有沒有連字號）、評語貼在對的那一步、開頭的說明、變著整段跳過、兩盤分開；不合規則的著法記下來不硬讀
  - ✔ 〔行為〕讀 PGN：有 [FEN] 的盤從那個局面開始（黑先也可以），不是標準開局；FEN 缺將帥的盤記成讀不懂
  - ✔ 〔行為〕讀評語：評等、建議著法、差約幾個兵、走完後的形勢（均勢、半個兵、幾個兵、領先非常多、有殺）；舊名字翻成新的；App 真正的 pgnNote 寫出來的字讀得回來
  - ✔ 〔原始碼〕PGN 版工具只讀 App 的檔、不連網、不內嵌任何棋譜；沿用 engine-budget-check.js 的引擎與評等；寫檔只寫到 --out 與使用者指定的報表
  - ✔ 〔行為〕舊 8 碼：下載直接回停用提示，不讀不寫不訂閱任何主題；畫面 xfRecv 看到 8 碼也直接顯示停用提示、不呼叫下載；這支手機的存檔一個字都不動；停用提示有英文
  - ✔ 〔原始碼〕接點：08b 結算先 grwArm（一般對電腦、黑洞塔防、星門圍城、黑洞星樞都從這裡出）；07bhw 車輪戰結算 grwArm 後開結果視窗；05b JOURNEY_KEYS 有 grw；m.html 在 07mnq 後面 include；07i18n 翻得出升級那句
  - ✔ 〔待分類〕〔接點〕shw-iso 加在首頁 P（shwMount 的 root），底部那條是 P 的直接子元素、「📖 第一章」在底部那條裡
  - ✔ 〔原始碼〕W65：戰書段的連結（看破陣那一盤）固定深色字，不跟深色主題的 --ink 變淺；跟淺米底的對比夠
  - ✔ 〔原始碼〕小人頭上的 💬 是裝飾 span（aria-hidden），點的是包住它的 .shw-me；320 寬頂欄晉級賽／練功房改兩行
  - ✔ 〔行為〕高對比（hiCon／高對比主題）：可走＝黃點黑邊、可吃＝四角瞄準框、將軍＝加粗紅圈＋「將」字牌；上一步、建議維持原色
  - ✔ 〔行為〕匯出 PGN：變著寫在被取代的那一步後面，用 ( ) 巢狀；黑方那步「1...」、變著後輪到黑方補「1...」
  - ✔ 〔行為〕往返：PGN 匯出 → 匯入，變著樹（含巢狀、註解）一樣；中文記譜匯出 → 匯入也一樣
  - ✔ 〔原始碼〕接線：檢討頁匯出把其他分支和自由走棋一起交給 pgnAltsOf；匯出視窗有「附上變著」勾選（store pgnVar）；匯入視窗寫幾段變著
  - ✔ 〔待分類〕D N5：#/hw 卡片英文跟每日同題一致（"書名" No. 局號），子項目橫排不再一項一行
  - ✔ 〔待分類〕N28-2：原本只看深色主題的六頁都有夜版圖，改成也照實際日落（xqNight）；深色主題照舊
  - ✔ 〔行為〕解到一半的殘局、關卡、主題訓練、棋力測驗＝run；解完的不算
  - ✔ 〔待分類〕m.html：07sg2 在 07bhg、07bhw 之後載入（包 XQ_TD 要在最外層）；圍城畫面看到 v2 交給 sg2*
  - ✔ 〔原始碼〕殺法沒分數時按鈕改「做棋力測驗」，有分數才去主題訓練
  - ✔ 〔原始碼〕對局頁（主題訓練、古戰場…共用的 boardPage）：說明 #note 後面的空白 div 是 flex-grow .001，不再跟說明平分高度
  - ✔ 〔原始碼〕初次提示改成讓真的出口外框亮起（shwXHi/.ex-hi），不再放像按鈕的假「出去」提示
  - ✔ 〔行為〕主題小牌、走路小動作：照原本的算法從 tmq 算（小牌離牌緣 53px，閃擊、牽制在下方）；都在安全區內
  - ✔ 〔行為〕窄連線本身：別的主題、別的 id 都不准；clean 只准送空的；收回或滿 3 分鐘馬上斷線
  - ✔ 〔混合〕shwMount 重掛（iPad 轉向）時拿掉上一次的點擊監聽，只留一個；shwBotHook 的 pointerdown 也換掉舊的
  - ✔ 〔行為〕〔行為〕topicsFor：測試房＋合法玩家 id 才給 h/、u/ 兩個主題；正式房或 id 不對就丟錯（寧可不清）
  - ✔ 〔行為〕〔行為〕② 另開一條連線數，讀回確認兩個主題已經不在才記成已清；伺服器沒刪就記清理失敗、列出還在的主題
  - ✔ 〔行為〕〔行為〕④ clear() 第二層防護：混了正式房、v2、名稱太短、別的根的主題，整批不清、連線都不開
  - ✔ 〔行為〕〔行為〕改壞驗證②：數的時候不確認主題還在不在、或還在也不記失敗 → 情境要紅（兩種）
  - ✔ 〔行為〕〔行為〕改壞驗證④：拿掉 clear() 逐主題的第二層防護 → 情境要紅
  - ✔ 〔行為〕原始碼：避開清單有 .hm-go-bar>button，而且只出現在 shwSayFit 一次
  - ✔ 〔行為〕名稱不撞：07bhw-wheel.js 宣告的頂層名字，m/ 和 src/ 其他檔都沒有宣告
  - ✔ 〔行為〕e mqtt-prune judgeX：過期（加 10 分鐘寬限）、沒有期限、只剩分段的整組清；期限內的、其他主題不動
  - ✔ 〔行為〕主題 id、回條不能再用一次 SHA-256 反推：跟 v3 算法不同，而且是 PBKDF2-SHA512 30 萬次以上導出
  - ✔ 〔行為〕舊 v3 的 8 碼已停收：伺服器上真的有舊手機傳的 v3 資料也不收；不讀、不訂閱任何主題，直接提示「已經停用、請重新產生」；這支手機的存檔不動
  - ✔ 〔原始碼〕門內走路：圖載好才掛 shwMount；地點、門人、掌門都是入口（data-k）；立繪不跟標籤淡掉；名牌在角色上面
- 截圖：（無）
- 怎麼操作：檢討頁右上 📤 匯出棋譜；一盞茶殘局 → 依主題選題；#/hw 挑題產生作業連結，學生做完複製成績。說明見 /data/docs/coach.md。
- 預期結果：PGN 可被解析器讀回、照規則重走局面一致；作業連結編碼解碼一致。

### E23 文史考據（史實／傳說／演義／遊戲創作分層）、素材授權台帳、棋規裁決追溯與臺灣規則差異

- 從哪一版：0100（下一版）
- 自動測試：（沒有自動測試，靠截圖與手動步驟）
- 截圖：（無）
- 怎麼操作：設定 → 隱私卡片的文件按鈕：📜 文史考據、⚖️ 棋規與裁決追溯、🎨 素材與授權；或直接開 /data/docs/history.md、rules.md、credits.md。
- 預期結果：每項附出處連結；查不到的照實寫「未查證」或「待確認」；考據建議修正 S1～S8 已逐項標處理結果。

### E24 低段電腦擬人：新手～業1 的失誤像人類新手（漏看、貪吃、只看一步），幾乎不平白送車；分級有感

- 從哪一版：下一版
- 自動測試：6 項（行為 6）
  - ✔ 〔行為〕見子就吃：有白吃的大子，新手 ≥60%、業1 ≥90% 會吃
  - ✔ 〔行為〕不會平白送車：車走到沒人捉、卻會被白吃的格子，新手 <1%、業1 幾乎 0
  - ✔ 〔行為〕漏看你的威脅：車被捉著，新手常常沒看到（≥8%，而且是送車率的 5 倍以上）、等級越高越少
  - ✔ 〔行為〕貪吃被反吃：吃有人守的卒，新手常吃（≥20%），業1 少一半以上
  - ✔ 〔行為〕不看比分：同一個局面，雙方子力差多少（引擎分數整體平移 ±800，沒碰到 ±2500 夾值）選的著法都一樣——不會因為你快輸了就突然下出好棋
  - ✔ 〔行為〕業1→業2→業3：漏看、貪吃逐級變少但還會犯，一步殺逐級看得更清楚，不會平白送車
- 截圖：（無）
- 怎麼操作：挑戰電腦選「新手」或「入門1」，故意拿車去捉它的馬、或放一顆有人守的兵給它吃；看說明 /data/docs/ai-levels.md。本機可跑 node --test xiangqi-lab/tools/test-human-ai.js、node xiangqi-lab/tools/human-ai-match.js 重現數據。
- 預期結果：它常常沒看到你捉它的子、愛吃有人守的兵；但很少把車走到沒人捉卻會被白吃的格子；等級越高越少犯。

## 各組測試

| 檔案 | 測什麼 | 行為 | 混合 | 原始碼比對 | 待分類 | 通過 |
|---|---|---:|---:|---:|---:|---:|
| test-a11y-audio.js | — | 15 | 0 | 3 |  | 18／18 |
| test-a11y-emoji.js | — | 4 | 0 | 1 |  | 5／5 |
| test-a11y.js | — | 11 | 2 | 3 |  | 16／16 |
| test-aab-assets-check-1121.js | — | 9 | 0 | 0 |  | 9／9 |
| test-aab-diff-1123.js | — | 74 | 0 | 2 |  | 76／76 |
| test-acct-delete-done-1210.js | — | 5 | 0 | 0 |  | 5／5 |
| test-acct-findable-1209.js | — | 8 | 0 | 0 |  | 8／8 |
| test-acct-guest-delete-1210.js | — | 5 | 0 | 0 |  | 5／5 |
| test-acct-scroll-1210.js | — | 3 | 0 | 0 |  | 3／3 |
| test-acct-set-btn-1208.js | — | 8 | 0 | 0 |  | 8／8 |
| test-acct-title-entry-1210.js | — | 4 | 0 | 0 |  | 4／4 |
| test-acct-title-width-1211.js | — | 3 | 0 | 0 |  | 3／3 |
| test-acct-when-en-1209.js | — | 3 | 0 | 0 |  | 3／3 |
| test-ai-think.js | — | 6 | 0 | 2 |  | 8／8 |
| test-analysis-cases.js | — | 38 | 0 | 0 |  | 38／38 |
| test-android-back-1124.js | — | 1 | 0 | 2 |  | 3／3 |
| test-android-build.js | — | 12 | 5 | 4 |  | 21／21 |
| test-android-oldwebview.js | — | 6 | 0 | 1 |  | 7／7 |
| test-android-roadmap.js | — | 9 | 1 | 1 |  | 10／11（略過 1） |
| test-app-assets-check-1122.js | — | 8 | 0 | 1 |  | 9／9 |
| test-arena-again-1216.js | — | 2 | 0 | 0 |  | 2／2 |
| test-arena-cpulevel-1216.js | — | 2 | 0 | 0 |  | 2／2 |
| test-art-real-642-1220.js | — | 8 | 0 | 0 |  | 8／8 |
| test-asian-rules.js | 棋規（長將、長捉、閒著、循環待核、限著、困斃） | 30 | 0 | 0 |  | 30／30 |
| test-askbot-city.js | — | 3 | 1 | 1 |  | 5／5 |
| test-battle-adv-pick-1213.js | — | 6 | 0 | 0 |  | 6／6 |
| test-battle-adv-rear-1213.js | — | 7 | 0 | 0 |  | 7／7 |
| test-battle-adv-relay-1213.js | — | 8 | 0 | 0 |  | 8／8 |
| test-battle-grade-1213.js | — | 10 | 1 | 0 |  | 11／11 |
| test-bgm-ios-resume-1129.js | — | 4 | 0 | 0 |  | 4／4 |
| test-bh-drift-raid-1115.js | — | 7 | 0 | 1 |  | 8／8 |
| test-bh-loading-1117.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-bh-sg-bgm-1116.js | — | 0 | 0 | 0 | 6 | 5／6（略過 1） |
| test-bh-sg-bgm-1117b.js | — | 0 | 0 | 0 | 2 | 2／2 |
| test-bhfx.js | — | 0 | 0 | 0 | 24 | 23／24（略過 1） |
| test-bhmate.js | — | 0 | 0 | 8 |  | 8／8 |
| test-bhtd-combo.js | — | 0 | 0 | 0 | 9 | 9／9 |
| test-bhtd-r2.js | — | 0 | 0 | 0 | 22 | 22／22 |
| test-bhtd-rules.js | — | 0 | 0 | 0 | 57 | 57／57 |
| test-bhtd-select-1116.js | — | 1 | 0 | 5 |  | 6／6 |
| test-bhtd-view-1115.js | — | 5 | 0 | 1 |  | 6／6 |
| test-bhtl.js | — | 0 | 0 | 0 | 18 | 18／18 |
| test-bhx-allstars-1116.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-bhx-exit-stuck-1204.js | — | 6 | 0 | 0 |  | 6／6 |
| test-bhx-hold-1116.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-bhx-pad-turn-1128.js | — | 4 | 0 | 0 |  | 4／4 |
| test-bhx-refit-1118.js | — | 0 | 0 | 0 | 1 | 1／1 |
| test-bhx-resume-1116.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-bhx-skip-1116.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-blind-new-game-1217.js | — | 4 | 0 | 0 |  | 4／4 |
| test-blitz.js | — | 14 | 1 | 3 |  | 18／18 |
| test-board-tap-snap-1211.js | — | 4 | 0 | 0 |  | 4／4 |
| test-board-tex-1224.js | — | 4 | 0 | 0 |  | 4／4 |
| test-book-illegal-cut-1217.js | — | 3 | 0 | 1 |  | 4／4 |
| test-bot-bubble-1222.js | — | 7 | 0 | 1 |  | 8／8 |
| test-bty-resume-1216c.js | — | 4 | 0 | 0 |  | 4／4 |
| test-camp-win-alt-1211.js | — | 2 | 1 | 1 |  | 4／4 |
| test-canju-count-1128.js | — | 7 | 0 | 0 |  | 7／7 |
| test-canju-fit-n-1211.js | — | 5 | 0 | 0 |  | 5／5 |
| test-canju-hint-box-resume-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-canju-stale-anim-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-canju-try-lock-1217.js | — | 2 | 0 | 0 |  | 2／2 |
| test-canju-w477-1217.js | — | 4 | 0 | 1 |  | 5／5 |
| test-canju-wx-1219.js | — | 4 | 0 | 0 |  | 4／4 |
| test-cap-crop-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-cdn-route-1123.js | — | 16 | 0 | 2 |  | 18／18 |
| test-cdn-svg-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-censer-3d-1125.js | — | 4 | 0 | 1 |  | 5／5 |
| test-check-3d-1122.js | — | 13 | 0 | 0 |  | 13／13 |
| test-check-3d-eye-1130.js | — | 7 | 1 | 0 |  | 8／8 |
| test-check-3d-rvhold-1211.js | — | 3 | 1 | 0 |  | 4／4 |
| test-check-flags-1123.js | — | 7 | 0 | 1 |  | 8／8 |
| test-check-flags-stale-1128.js | — | 0 | 0 | 3 |  | 3／3 |
| test-check-flags-stale2-1203.js | — | 3 | 0 | 1 |  | 4／4 |
| test-chibi3d-1220.js | — | 5 | 0 | 0 |  | 5／5 |
| test-cj-park-run-1216b.js | — | 4 | 0 | 0 |  | 4／4 |
| test-classic-river-flip-1220.js | — | 2 | 0 | 0 |  | 2／2 |
| test-classify-lt-1216b.js | — | 4 | 0 | 1 |  | 5／5 |
| test-clock-pv.js | 棋鐘邊界（+1／0／−1 ms）、悔棋加秒、重開；引擎缺 PV 保持未評 | 43 | 0 | 0 |  | 43／43 |
| test-club-admin-1223.js | — | 16 | 0 | 0 |  | 16／16 |
| test-club-api-1223.js | — | 35 | 0 | 0 |  | 35／35 |
| test-club-api2-1223.js | — | 6 | 0 | 0 |  | 6／6 |
| test-club-preopen-1223.js | — | 6 | 0 | 0 |  | 6／6 |
| test-club-rules-1223.js | — | 2 | 0 | 0 |  | 2／2 |
| test-club-ui-1223.js | — | 27 | 0 | 0 |  | 27／27 |
| test-colorblind.js | — | 10 | 0 | 4 |  | 14／14 |
| test-coop-goal-cap-1211.js | — | 2 | 0 | 0 |  | 2／2 |
| test-core-perft-1123.js | — | 18 | 0 | 0 |  | 18／18 |
| test-cpu-lose-store-1210.js | — | 3 | 0 | 1 |  | 4／4 |
| test-cpu-sty-keep-1216e.js | — | 3 | 0 | 0 |  | 3／3 |
| test-cpuroom-copy.js | — | 0 | 7 | 2 |  | 9／9 |
| test-cr-pick-confirm-1212.js | — | 1 | 0 | 1 |  | 2／2 |
| test-cr-pick-title-1211.js | — | 0 | 0 | 4 |  | 4／4 |
| test-cr-stash-live-1216c.js | — | 3 | 0 | 0 |  | 3／3 |
| test-daily-norepeat-1128.js | — | 6 | 0 | 0 |  | 6／6 |
| test-daily-pages-1210.js | — | 6 | 0 | 0 |  | 6／6 |
| test-daynight-1117.js | — | 0 | 0 | 0 | 9 | 7／9（略過 2） |
| test-delay-reward-1125.js | — | 3 | 0 | 3 |  | 6／6 |
| test-delete-focus-1126.js | — | 3 | 0 | 0 |  | 3／3 |
| test-device-checks-1121.js | — | 11 | 0 | 3 |  | 14／14 |
| test-devmode-native-1124.js | — | 3 | 0 | 0 |  | 3／3 |
| test-devview-1116.js | — | 1 | 0 | 2 |  | 3／3 |
| test-dgl-off-1116.js | — | 2 | 0 | 1 |  | 3／3 |
| test-dgl.js | — | 0 | 0 | 0 | 45 | 45／45 |
| test-doc-fence.js | — | 2 | 0 | 0 |  | 2／2 |
| test-docbtns.js | — | 1 | 0 | 1 |  | 2／2 |
| test-docs-md.js | — | 2 | 1 | 0 |  | 3／3 |
| test-dq-store-1209.js | — | 6 | 0 | 0 |  | 6／6 |
| test-drift-ask-1218.js | — | 6 | 0 | 0 |  | 6／6 |
| test-drift-gxt-return-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-duet-entry-draw-1217.js | — | 3 | 0 | 0 |  | 3／3 |
| test-duet-incense-race-1216b.js | — | 2 | 0 | 0 |  | 2／2 |
| test-duet-undo-relay-timer-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-emu-ready-1127.js | — | 11 | 0 | 1 |  | 12／12 |
| test-emu-ready-avd-1202.js | — | 19 | 0 | 0 |  | 19／19 |
| test-emu-ready-kill-1128.js | — | 9 | 0 | 1 |  | 10／10 |
| test-en-fold-1212.js | — | 0 | 0 | 3 |  | 3／3 |
| test-en-gaps-1212.js | — | 7 | 0 | 0 |  | 7／7 |
| test-en-long-1208.js | — | 6 | 0 | 0 |  | 6／6 |
| test-en-missing-1207.js | — | 4 | 0 | 0 |  | 4／4 |
| test-en-missing2-1207.js | — | 3 | 0 | 0 |  | 3／3 |
| test-en-park3d-hints-1212.js | — | 4 | 1 | 0 |  | 5／5 |
| test-endpage-trim-1211.js | — | 4 | 0 | 1 |  | 5／5 |
| test-eng-over-1116.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-engine-budget-pgn.js | — | 8 | 0 | 1 |  | 9／9 |
| test-engine-ios-threads.js | — | 6 | 0 | 0 |  | 6／6 |
| test-engine-start.js | — | 3 | 0 | 1 |  | 4／4 |
| test-engine-timeout.js | — | 7 | 0 | 2 |  | 9／9 |
| test-entries-findable-1209.js | — | 6 | 0 | 0 |  | 6／6 |
| test-ep4-ck-discover-1211.js | — | 1 | 1 | 0 |  | 2／2 |
| test-ep4-knight-1211.js | — | 4 | 0 | 0 |  | 4／4 |
| test-era-lang.js | — | 15 | 2 | 1 |  | 18／18 |
| test-era-real-op2-1220.js | — | 5 | 0 | 0 |  | 5／5 |
| test-evidence-shots.js | — | 16 | 0 | 1 |  | 17／17 |
| test-extra-bgm-1116.js | — | 0 | 0 | 0 | 4 | 3／4（略過 1） |
| test-eye-3d-1125.js | — | 7 | 0 | 3 |  | 10／10 |
| test-eye-p3-1125.js | — | 14 | 0 | 2 |  | 16／16 |
| test-family.js | — | 14 | 0 | 4 |  | 18／18 |
| test-fb871.js | — | 9 | 2 | 2 |  | 13／13 |
| test-fb888.js | — | 11 | 0 | 3 |  | 14／14 |
| test-fb897-1115.js | — | 8 | 0 | 3 |  | 11／11 |
| test-fdroid-evidence.js | — | 9 | 0 | 1 |  | 9／10（略過 1） |
| test-figview-ghost-1115.js | — | 5 | 0 | 2 |  | 7／7 |
| test-film-tap-1118.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-flags-1123.js | — | 14 | 0 | 1 |  | 15／15 |
| test-flags-vm-1203.js | — | 6 | 0 | 0 |  | 6／6 |
| test-flex-title-1211.js | — | 0 | 0 | 5 |  | 5／5 |
| test-focus-modes.js | — | 15 | 0 | 2 |  | 17／17 |
| test-foss-audit.js | — | 8 | 0 | 1 |  | 9／9 |
| test-gate-siege-3d.js | — | 19 | 3 | 3 |  | 25／25 |
| test-gate-siege.js | — | 37 | 1 | 2 |  | 40／40 |
| test-gatesiege-raid-tips-1211.js | — | 4 | 0 | 0 |  | 4／4 |
| test-gatesiege-tips-1211.js | — | 4 | 0 | 0 |  | 4／4 |
| test-gc-native-1117.js | — | 0 | 0 | 0 | 21 | 21／21 |
| test-gc-siege-hard-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-gc-siege-text-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-ghost-game-1116.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-grade-lookup-g2-1217.js | — | 2 | 0 | 1 |  | 3／3 |
| test-growth.js | — | 9 | 1 | 4 |  | 14／14 |
| test-grw-lv-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-gsv-diff-ask-1218.js | — | 7 | 0 | 0 |  | 7／7 |
| test-gsv-rules-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-gx-gatepano.js | — | 10 | 1 | 2 |  | 12／13（略過 1） |
| test-gx-parkinfo-1115.js | — | 4 | 0 | 1 |  | 5／5 |
| test-gx-resume-1216c.js | — | 4 | 0 | 0 |  | 4／4 |
| test-gx-shuffle-fair-1218.js | — | 6 | 0 | 0 |  | 6／6 |
| test-gx-yuxiu-nodraw-1217.js | — | 2 | 0 | 0 |  | 2／2 |
| test-gxd-again-level-1216b.js | — | 4 | 0 | 0 |  | 4／4 |
| test-gxd-daily-1116.js | — | 0 | 0 | 0 | 9 | 9／9 |
| test-gxd-daily-retry-1217.js | — | 3 | 0 | 0 |  | 3／3 |
| test-gxd-free-keep-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-gxt-exit-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-gxt-fx-1116.js | — | 4 | 0 | 1 |  | 5／5 |
| test-gxt-unlock-1116.js | — | 3 | 0 | 1 |  | 4／4 |
| test-gxt-where-1117.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-handoff-facts.js | — | 1 | 0 | 0 |  | 0／1（略過 1） |
| test-haptics.js | — | 11 | 1 | 1 |  | 13／13 |
| test-health-funnel.js | — | 11 | 0 | 1 |  | 12／12 |
| test-health.js | — | 10 | 0 | 1 |  | 11／11 |
| test-hint-fail-refund-1217.js | — | 6 | 0 | 0 |  | 6／6 |
| test-home-art-toggle-1219.js | — | 14 | 4 | 4 |  | 22／22 |
| test-home-bar-1115.js | — | 0 | 0 | 3 |  | 3／3 |
| test-home-c1-tap-1117.js | — | 0 | 0 | 0 | 2 | 2／2 |
| test-home-gate-imgv-1216.js | — | 3 | 0 | 0 |  | 3／3 |
| test-home-menu-back-1222.js | — | 5 | 1 | 1 |  | 7／7 |
| test-home-order.js | — | 5 | 0 | 1 |  | 6／6 |
| test-home-pano.js | — | 0 | 0 | 0 | 12 | 11／12（略過 1） |
| test-home-real-fallback-1220.js | — | 4 | 0 | 0 |  | 4／4 |
| test-home-rec-sway-1203.js | — | 4 | 0 | 0 |  | 4／4 |
| test-home-top-1222.js | — | 2 | 1 | 0 |  | 3／3 |
| test-home-wide-classic-1128.js | — | 9 | 0 | 0 |  | 9／9 |
| test-homeclamp.js | — | 3 | 0 | 0 |  | 3／3 |
| test-human-ai.js | — | 11 | 0 | 2 |  | 13／13 |
| test-human-p1.js | — | 0 | 2 | 1 |  | 3／3 |
| test-i18n-ext-1117.js | — | 0 | 0 | 0 | 35 | 1／35（略過 34） |
| test-i18n-select-1117.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-i18n-story.js | — | 0 | 0 | 0 | 8 | 8／8 |
| test-i18n.js | — | 55 | 4 | 4 |  | 63／63 |
| test-icon-gap-1117.js | — | 0 | 0 | 0 | 4 | 1／4（略過 3） |
| test-icon-onerror-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-imac-g1514.js | — | 0 | 0 | 0 | 13 | 9／13（略過 4） |
| test-imac-h1514.js | — | 0 | 0 | 0 | 4 | 3／4（略過 1） |
| test-imac-hfk-1117.js | — | 0 | 0 | 0 | 23 | 20／23（略過 3） |
| test-imac-i1757.js | — | 0 | 0 | 0 | 9 | 8／9（略過 1） |
| test-imac-j1757.js | — | 0 | 0 | 0 | 6 | 5／6（略過 1） |
| test-imac-v1514.js | — | 0 | 0 | 0 | 8 | 7／8（略過 1） |
| test-inkfx-layer-cdn-1203.js | — | 3 | 0 | 0 |  | 3／3 |
| test-inst-stq-1117.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-ios-capsync-1118.js | — | 0 | 0 | 0 | 2 | 2／2 |
| test-ios-native-1116.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-ios-sim-testroom-1220.js | — | 6 | 0 | 0 |  | 6／6 |
| test-ipad-3d-landscape-1127.js | — | 7 | 0 | 0 |  | 7／7 |
| test-ipad-fill.js | — | 12 | 0 | 1 |  | 13／13 |
| test-ipad-scene-review-1126.js | — | 5 | 0 | 0 |  | 5／5 |
| test-jh-canal-1122.js | — | 8 | 1 | 2 |  | 10／11（略過 1） |
| test-jh-central2-1126.js | — | 9 | 0 | 1 |  | 10／10 |
| test-jh-central3-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-corner-1126.js | — | 8 | 0 | 1 |  | 9／9 |
| test-jh-corner2-1126.js | — | 6 | 0 | 1 |  | 7／7 |
| test-jh-corner3-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-cross-1124.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-cross2-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-cross3-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-elephant2-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-elephant3-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-fade-1118.js | — | 0 | 0 | 0 | 2 | 2／2 |
| test-jh-fanggong-1122.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-feixiang-1122.js | — | 6 | 0 | 1 |  | 7／7 |
| test-jh-fxqm-legal-1123.js | — | 3 | 0 | 0 |  | 3／3 |
| test-jh-gong-1122.js | — | 5 | 0 | 1 |  | 6／6 |
| test-jh-halls8-1123.js | — | 8 | 0 | 1 |  | 9／9 |
| test-jh-horse-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-horse2-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-horse3-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-kick-1122.js | — | 11 | 0 | 2 |  | 13／13 |
| test-jh-liepao-1122.js | — | 5 | 0 | 1 |  | 6／6 |
| test-jh-maze-1123.js | — | 54 | 0 | 2 |  | 56／56 |
| test-jh-maze-a11y-1128.js | — | 3 | 0 | 2 |  | 5／5 |
| test-jh-maze-again-hint-1128.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-maze-again-state-1128.js | — | 3 | 0 | 0 |  | 3／3 |
| test-jh-maze-fall-1124.js | — | 6 | 0 | 0 |  | 6／6 |
| test-jh-maze-helper-1130.js | — | 0 | 1 | 1 |  | 2／2 |
| test-jh-maze-layers-1126.js | — | 11 | 0 | 1 |  | 12／12 |
| test-jh-maze-lore-content-1124.js | — | 2 | 0 | 0 |  | 2／2 |
| test-jh-maze-multisol-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-maze-render-1124.js | — | 7 | 4 | 2 |  | 13／13 |
| test-jh-maze-sack-1124.js | — | 3 | 0 | 0 |  | 3／3 |
| test-jh-maze-save-1126.js | — | 5 | 0 | 1 |  | 6／6 |
| test-jh-maze-vault-1127.js | — | 8 | 0 | 1 |  | 9／9 |
| test-jh-opp-1126.js | — | 8 | 0 | 1 |  | 9／9 |
| test-jh-opp2-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-opp3-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-palace-1126.js | — | 8 | 0 | 1 |  | 9／9 |
| test-jh-palace2-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-palace3-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-pawn2-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-pawn3-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-portrait-ld-1221.js | — | 4 | 1 | 1 |  | 6／6 |
| test-jh-qima-1122.js | — | 5 | 0 | 1 |  | 6／6 |
| test-jh-same-1126.js | — | 10 | 0 | 1 |  | 11／11 |
| test-jh-same2-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-same3-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-screen-1122.js | — | 14 | 1 | 1 |  | 16／16 |
| test-jh-screen-1126.js | — | 8 | 0 | 1 |  | 9／9 |
| test-jh-screen-mate-full-1217.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jh-screen2-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-screen3-1126.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-screen3-again-1128.js | — | 4 | 0 | 1 |  | 5／5 |
| test-jh-shunpao-1122.js | — | 7 | 0 | 1 |  | 8／8 |
| test-jh-wind-min-moves-1217.js | — | 3 | 0 | 1 |  | 4／4 |
| test-jh-xianren-1122.js | — | 6 | 0 | 1 |  | 7／7 |
| test-jh-zm-engine-1123.js | — | 5 | 0 | 1 |  | 6／6 |
| test-jhgate-noreplay-1212.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jianghu-1118.js | — | 0 | 0 | 0 | 13 | 13／13 |
| test-jianghu-wind-1121.js | — | 9 | 0 | 2 |  | 11／11 |
| test-jinju-pick-1213.js | — | 4 | 0 | 0 |  | 4／4 |
| test-jret-1123.js | — | 13 | 0 | 1 |  | 14／14 |
| test-kaiju-late-1125.js | — | 7 | 0 | 1 |  | 8／8 |
| test-kick-resume-1216c.js | — | 3 | 0 | 0 |  | 3／3 |
| test-kid-time-maze-1125.js | — | 4 | 0 | 1 |  | 5／5 |
| test-kill-layout-1127.js | — | 4 | 0 | 1 |  | 5／5 |
| test-km-master-1211.js | — | 7 | 0 | 0 |  | 7／7 |
| test-km-style-1205.js | — | 8 | 0 | 0 |  | 8／8 |
| test-land3d.js | — | 2 | 0 | 1 |  | 3／3 |
| test-lang-default-1117.js | — | 0 | 0 | 0 | 7 | 6／7（略過 1） |
| test-layout-gate.js | — | 10 | 0 | 0 |  | 10／10 |
| test-layout-r16.js | — | 5 | 1 | 5 |  | 11／11 |
| test-lefty.js | — | 10 | 0 | 2 |  | 12／12 |
| test-legend-bookmark-en-1207.js | — | 3 | 0 | 0 |  | 3／3 |
| test-legend-guide-1217.js | — | 9 | 0 | 0 |  | 9／9 |
| test-legend-jia-puzzle-1217.js | — | 4 | 0 | 0 |  | 4／4 |
| test-legend-judge-after-1211.js | — | 3 | 0 | 0 |  | 3／3 |
| test-legend-keep-1126.js | — | 2 | 0 | 0 |  | 2／2 |
| test-legend-qq-fair-1216d.js | — | 12 | 0 | 0 |  | 12／12 |
| test-legend-wording-1124.js | — | 0 | 1 | 0 |  | 1／1 |
| test-look-theme-scroll-1205.js | — | 4 | 0 | 0 |  | 4／4 |
| test-lsn-check-why-1217.js | — | 3 | 0 | 0 |  | 3／3 |
| test-lv-blind-peek-1218.js | — | 5 | 0 | 0 |  | 5／5 |
| test-lv-draw-limit-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-lv-fwbad-fx-1218.js | — | 3 | 0 | 2 |  | 5／5 |
| test-lv-play-ask-1216c.js | — | 3 | 0 | 0 |  | 3／3 |
| test-lv-rewind-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-make-evidence.js | — | 7 | 0 | 1 |  | 8／8 |
| test-mate-retry-king-1130.js | — | 0 | 1 | 1 |  | 2／2 |
| test-mathmodel-1046.js | — | 20 | 5 | 1 |  | 23／26（略過 3） |
| test-mathmodel-79.js | — | 20 | 1 | 3 |  | 23／24（略過 1） |
| test-mathmodel-80.js | — | 13 | 0 | 2 |  | 14／15（略過 1） |
| test-mathmodel-81.js | — | 14 | 3 | 4 |  | 19／21（略過 2） |
| test-mathmodel-82.js | — | 7 | 1 | 2 |  | 8／10（略過 2） |
| test-maze-chars-1126.js | — | 8 | 0 | 0 |  | 8／8 |
| test-maze-gong-layers-1218.js | — | 5 | 0 | 0 |  | 5／5 |
| test-maze-illegal-1125.js | — | 3 | 0 | 1 |  | 4／4 |
| test-maze-review-1126.js | — | 4 | 0 | 0 |  | 4／4 |
| test-mnq-at-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-mnq-skipall-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-mp-p2.js | — | 7 | 0 | 1 |  | 8／8 |
| test-mvt-hold.js | — | 0 | 6 | 1 |  | 7／7 |
| test-mygames-pvp-side-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-n33-warm-1118.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-name-safe.js | — | 12 | 0 | 4 |  | 16／16 |
| test-net-chaos.js | — | 5 | 0 | 0 |  | 5／5 |
| test-net-draw-decline.js | — | 3 | 0 | 0 |  | 3／3 |
| test-net-failover-1122.js | — | 7 | 0 | 1 |  | 8／8 |
| test-net-guard.js | — | 4 | 0 | 0 |  | 4／4 |
| test-net-invite-stale-1213.js | — | 16 | 1 | 0 |  | 17／17 |
| test-net-invite-tc-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-net-leave-confirm-1213.js | — | 14 | 0 | 0 |  | 14／14 |
| test-net-link.js | — | 15 | 0 | 1 |  | 16／16 |
| test-net-linksig.js | — | 10 | 0 | 1 |  | 11／11 |
| test-net-mutual-invite-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-net-p2-r10-1213.js | — | 37 | 0 | 0 |  | 37／37 |
| test-net-reconnect.js | — | 16 | 0 | 0 |  | 16／16 |
| test-net-rematch-race-1213.js | — | 8 | 0 | 0 |  | 8／8 |
| test-net-rematch-turn-1213.js | — | 7 | 0 | 0 |  | 7／7 |
| test-net-restart-1212.js | — | 16 | 0 | 0 |  | 16／16 |
| test-net-restart-flag-1213.js | — | 8 | 0 | 0 |  | 8／8 |
| test-net-result-revoked-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-net-sign.js | — | 12 | 0 | 1 |  | 13／13 |
| test-net-start.js | — | 4 | 0 | 0 |  | 4／4 |
| test-net-undo-1212.js | — | 10 | 0 | 1 |  | 11／11 |
| test-net-unilateral-1212.js | — | 7 | 0 | 0 |  | 7／7 |
| test-netfetch-1117.js | — | 0 | 0 | 0 | 12 | 11／12（略過 1） |
| test-newjourney-entry-1116.js | — | 4 | 0 | 2 |  | 6／6 |
| test-no-alcohol-tobacco-data.js | — | 0 | 7 | 0 |  | 7／7 |
| test-no-alcohol-tobacco.js | — | 4 | 2 | 0 |  | 6／6 |
| test-noalc-followup-1224.js | — | 6 | 0 | 0 |  | 6／6 |
| test-noalc-residual-1224.js | — | 7 | 3 | 0 |  | 10／10 |
| test-noperp-draw-1212.js | — | 2 | 0 | 0 |  | 2／2 |
| test-noscore.js | — | 0 | 0 | 0 | 14 | 10／14（略過 4） |
| test-notation-samefile-1212.js | — | 6 | 0 | 0 |  | 6／6 |
| test-oldwv-seg-1224.js | — | 2 | 0 | 2 |  | 4／4 |
| test-omen-engpos-1213.js | — | 3 | 0 | 0 |  | 3／3 |
| test-onerror-cdn-1221.js | — | 5 | 0 | 4 |  | 9／9 |
| test-op-cap-skip-1220.js | — | 3 | 0 | 0 |  | 3／3 |
| test-opening-order-1117.js | — | 0 | 0 | 0 | 21 | 21／21 |
| test-osc-bad-help-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-osc-en-1118.js | — | 0 | 0 | 0 | 1 | 0／1（略過 1） |
| test-osc-en0.js | — | 3 | 1 | 1 |  | 5／5 |
| test-osc-err-pace-1124.js | — | 3 | 0 | 1 |  | 4／4 |
| test-osc-fellows-en-1124.js | — | 2 | 0 | 0 |  | 2／2 |
| test-osc-formation-1128.js | — | 17 | 0 | 0 |  | 17／17 |
| test-oss-scan.js | — | 8 | 0 | 0 |  | 8／8 |
| test-p0-aab-bound-1122.js | — | 20 | 0 | 3 |  | 23／23 |
| test-p0-canary-1123.js | — | 38 | 2 | 6 |  | 46／46 |
| test-p0-regress.js | — | 12 | 0 | 1 |  | 13／13 |
| test-p0-waiver-cap-1203.js | — | 9 | 0 | 0 |  | 9／9 |
| test-p0-waiver-expires-1201.js | — | 6 | 0 | 0 |  | 6／6 |
| test-p0-waiver-scope-1202.js | — | 13 | 0 | 0 |  | 13／13 |
| test-p3-en-1210.js | — | 13 | 0 | 0 |  | 13／13 |
| test-p3-en-battle-1223.js | — | 11 | 0 | 2 |  | 13／13 |
| test-p3-en-layout-1208.js | — | 0 | 0 | 2 |  | 2／2 |
| test-p3-judge-1211.js | — | 6 | 1 | 3 |  | 10／10 |
| test-p3-misc-1211.js | — | 7 | 0 | 0 |  | 7／7 |
| test-p3-zh-narrow-1210.js | — | 0 | 0 | 3 |  | 3／3 |
| test-pa020-021-1212.js | — | 6 | 0 | 2 |  | 8／8 |
| test-pad-pointerup-1128.js | — | 3 | 0 | 1 |  | 4／4 |
| test-panel-scroll-1224.js | — | 5 | 0 | 0 |  | 5／5 |
| test-park-adj-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-park-firstflat.js | — | 8 | 0 | 1 |  | 9／9 |
| test-park-garden-1115.js | — | 1 | 1 | 2 |  | 4／4 |
| test-park-weather.js | — | 3 | 0 | 1 |  | 4／4 |
| test-park3d-bench.js | — | 0 | 1 | 2 |  | 3／3 |
| test-park3d-capbase.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-park3d-cbfx.js | — | 7 | 0 | 1 |  | 8／8 |
| test-park3d-colorblind.js | — | 11 | 0 | 2 |  | 13／13 |
| test-park3d-ghostptr-1116.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-park3d-power.js | — | 16 | 0 | 1 |  | 17／17 |
| test-park3d-river-1116.js | — | 2 | 0 | 0 |  | 2／2 |
| test-park3d-stack-1122.js | — | 6 | 0 | 2 |  | 8／8 |
| test-park3d-tap.js | — | 12 | 0 | 0 |  | 12／12 |
| test-party-battle.js | — | 7 | 0 | 1 |  | 8／8 |
| test-party-core.js | — | 17 | 0 | 2 |  | 19／19 |
| test-party-prologue.js | — | 7 | 0 | 0 |  | 7／7 |
| test-perfhud.js | — | 6 | 0 | 2 |  | 8／8 |
| test-pgn-variations.js | — | 8 | 0 | 1 |  | 9／9 |
| test-pjc-joincut-1116.js | — | 0 | 0 | 0 | 15 | 14／15（略過 1） |
| test-port-yz-color-1116.js | — | 0 | 0 | 0 | 4 | 3／4（略過 1） |
| test-preload-bg.js | — | 12 | 1 | 1 |  | 14／14 |
| test-prelude-off-1212.js | — | 4 | 0 | 0 |  | 4／4 |
| test-prelude-off-ship-1212.js | — | 2 | 0 | 0 |  | 2／2 |
| test-premove-online3d.js | — | 12 | 0 | 3 |  | 15／15 |
| test-preview-build-1121.js | — | 5 | 0 | 0 |  | 5／5 |
| test-preview-sync-1129.js | — | 4 | 0 | 1 |  | 5／5 |
| test-preview-test-room-1205.js | — | 6 | 0 | 0 |  | 6／6 |
| test-provenance.js | — | 4 | 0 | 1 |  | 5／5 |
| test-pty-capsay-1116.js | — | 1 | 1 | 2 |  | 4／4 |
| test-pty-events-1116.js | — | 0 | 0 | 0 | 8 | 8／8 |
| test-pty-hint-wait-1117.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-pty-join-1117.js | — | 0 | 0 | 0 | 7 | 7／7 |
| test-pty-stale-join-1205.js | — | 6 | 0 | 1 |  | 7／7 |
| test-pty-statbar-1116.js | — | 2 | 0 | 1 |  | 3／3 |
| test-pty-stats-1116.js | — | 7 | 0 | 1 |  | 8／8 |
| test-pv-stepper.js | — | 3 | 1 | 2 |  | 6／6 |
| test-pvp-faceoff-1121.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-pvp-noundo-1212.js | — | 3 | 0 | 0 |  | 3／3 |
| test-qixing.js | — | 6 | 0 | 0 |  | 6／6 |
| test-quick-after-ranked-1216.js | — | 2 | 0 | 0 |  | 2／2 |
| test-quiz-check-exit.js | — | 1 | 1 | 2 |  | 4／4 |
| test-quiz-dedup-1128.js | — | 4 | 0 | 0 |  | 4／4 |
| test-r11-1117.js | — | 0 | 0 | 0 | 9 | 9／9 |
| test-r17-qa.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-r18-1117.js | — | 0 | 0 | 0 | 17 | 14／17（略過 3） |
| test-r19-1117.js | — | 0 | 0 | 0 | 14 | 8／14（略過 6） |
| test-r20-1117.js | — | 0 | 0 | 0 | 2 | 2／2 |
| test-r20-dbe-1117.js | — | 0 | 0 | 0 | 19 | 14／19（略過 5） |
| test-r21-1117.js | — | 0 | 0 | 0 | 10 | 7／10（略過 3） |
| test-r22-1117.js | — | 0 | 0 | 0 | 10 | 7／10（略過 3） |
| test-r23-1117.js | — | 0 | 0 | 0 | 12 | 8／12（略過 4） |
| test-r24-1117.js | — | 0 | 0 | 0 | 7 | 4／7（略過 3） |
| test-r25-1117.js | — | 0 | 0 | 0 | 8 | 5／8（略過 3） |
| test-r26-1117.js | — | 0 | 0 | 0 | 14 | 10／14（略過 4） |
| test-r27-1117.js | — | 0 | 0 | 0 | 8 | 6／8（略過 2） |
| test-r28-1117.js | — | 0 | 0 | 0 | 9 | 8／9（略過 1） |
| test-r29b-1117.js | — | 0 | 0 | 0 | 7 | 7／7 |
| test-r29d-1117.js | — | 0 | 0 | 0 | 12 | 8／12（略過 4） |
| test-r29e-1117.js | — | 0 | 0 | 0 | 7 | 7／7 |
| test-r30-1118.js | — | 0 | 0 | 0 | 4 | 2／4（略過 2） |
| test-r31-1118.js | — | 0 | 0 | 0 | 5 | 4／5（略過 1） |
| test-r32-1118.js | — | 0 | 0 | 0 | 18 | 18／18 |
| test-r33-1118.js | — | 0 | 0 | 0 | 4 | 3／4（略過 1） |
| test-r34-1118.js | — | 0 | 0 | 0 | 16 | 16／16 |
| test-r35-1118.js | — | 0 | 0 | 0 | 7 | 6／7（略過 1） |
| test-r36-1118.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-r37-1118.js | — | 0 | 0 | 0 | 5 | 3／5（略過 2） |
| test-r38-1118.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-r39-1118.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-r4-1117.js | — | 0 | 0 | 0 | 49 | 49／49 |
| test-r40-1118.js | — | 0 | 0 | 0 | 5 | 4／5（略過 1） |
| test-raid-label-1116.js | — | 1 | 0 | 0 |  | 1／1 |
| test-real-board-switch-1221.js | — | 2 | 0 | 0 |  | 2／2 |
| test-rear12-1222.js | — | 6 | 0 | 2 |  | 8／8 |
| test-redblue-public.js | — | 33 | 0 | 1 |  | 34／34 |
| test-redo-ice-1212.js | — | 2 | 0 | 0 |  | 2／2 |
| test-redo-keep-level-1213.js | — | 23 | 0 | 2 |  | 25／25 |
| test-redo-still-1211.js | — | 2 | 0 | 0 |  | 2／2 |
| test-release-sync.js | — | 9 | 0 | 0 |  | 9／9 |
| test-reload-guard.js | — | 8 | 2 | 2 |  | 12／12 |
| test-rep-warn-route-1218.js | — | 6 | 0 | 0 |  | 6／6 |
| test-reply-risk.js | 失著的具體後果只照分析線說；沒評完的步數 | 24 | 0 | 0 |  | 24／24 |
| test-report-id.js | 檢舉追蹤編號與狀態 | 10 | 0 | 0 |  | 10／10 |
| test-repwarn.js | 重複局面預警 | 13 | 0 | 0 |  | 13／13 |
| test-resign-word-1211.js | — | 3 | 0 | 0 |  | 3／3 |
| test-resume-state.js | — | 27 | 0 | 1 |  | 28／28 |
| test-retention.js | — | 15 | 0 | 1 |  | 16／16 |
| test-review-audit-1210.js | — | 9 | 0 | 0 |  | 9／9 |
| test-review-e-1117.js | — | 0 | 0 | 0 | 19 | 15／19（略過 4） |
| test-review-kidmode-1209.js | — | 2 | 0 | 0 |  | 2／2 |
| test-roster-bottom-strip-1205.js | — | 6 | 0 | 0 |  | 6／6 |
| test-route-trunc-1217.js | — | 3 | 0 | 1 |  | 4／4 |
| test-rpn-name-report-1213.js | — | 8 | 0 | 0 |  | 8／8 |
| test-rule-handshake.js | 線上對局棋規版本握手 | 6 | 0 | 0 |  | 6／6 |
| test-ruleset-cases.js | — | 61 | 0 | 1 |  | 62／62 |
| test-ruleset.js | — | 19 | 1 | 2 |  | 22／22 |
| test-salon-river-1220.js | — | 5 | 0 | 0 |  | 5／5 |
| test-salon13-real-1220.js | — | 7 | 0 | 0 |  | 7／7 |
| test-save-file.js | — | 5 | 0 | 1 |  | 6／6 |
| test-scene-wide-camp.js | — | 5 | 1 | 0 |  | 6／6 |
| test-scene-wide-gm.js | — | 3 | 2 | 0 |  | 5／5 |
| test-scene-wide-l1610.js | — | 12 | 1 | 0 |  | 13／13 |
| test-scene-wide-open.js | — | 5 | 1 | 0 |  | 6／6 |
| test-scene-wide-stat.js | — | 6 | 1 | 0 |  | 7／7 |
| test-scene-wide-study.js | — | 7 | 1 | 0 |  | 8／8 |
| test-scene-wide-xsm.js | — | 8 | 1 | 1 |  | 10／10 |
| test-scene-wide-yz.js | — | 8 | 1 | 1 |  | 10／10 |
| test-season-card-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-season-queue-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-season-say-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-secret-friends-1124.js | — | 4 | 0 | 2 |  | 6／6 |
| test-secret-friends2-1128.js | — | 10 | 0 | 1 |  | 11／11 |
| test-sg2-def-1117b.js | — | 0 | 0 | 0 | 7 | 7／7 |
| test-sg2-dep-stalemate-1216.js | — | 2 | 0 | 0 |  | 2／2 |
| test-sg2-drift-result-1117.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-sg2-edge-1117b.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-sg2-fall-notake-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-sg2-hud-1117.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-sg2-hurt-skill-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-sg2-layout-1117b.js | — | 0 | 0 | 0 | 7 | 7／7 |
| test-sg2-premove-1117.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-sg2-pv-cq-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-sg2-safe-chk-1216.js | — | 4 | 0 | 0 |  | 4／4 |
| test-sg2-select-1117.js | — | 0 | 0 | 0 | 5 | 5／5 |
| test-sg2-spawn-selfchk-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-sg2-talsheet-1116.js | — | 2 | 0 | 1 |  | 3／3 |
| test-sg2-title-1117b.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-sg2-why-path-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-sheet-swap-lv-1205.js | — | 13 | 0 | 0 |  | 13／13 |
| test-ship-game-once-1217.js | — | 3 | 0 | 0 |  | 3／3 |
| test-ship-map-l1610-1128.js | — | 7 | 1 | 1 |  | 9／9 |
| test-ship-tasklist-1116.js | — | 4 | 1 | 1 |  | 6／6 |
| test-ship-tilt.js | — | 6 | 0 | 1 |  | 7／7 |
| test-siege-wheel-bench.js | — | 9 | 0 | 1 |  | 10／10 |
| test-siege2-local.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-siege2.js | — | 0 | 0 | 0 | 32 | 32／32 |
| test-simul-resign-table-1216b.js | — | 3 | 0 | 0 |  | 3／3 |
| test-sitemap-places-1116.js | — | 0 | 0 | 0 | 2 | 2／2 |
| test-slot-msg-1117.js | — | 0 | 0 | 0 | 4 | 4／4 |
| test-sound-mix.js | — | 18 | 1 | 3 |  | 22／22 |
| test-spotfit.js | — | 8 | 0 | 0 |  | 8／8 |
| test-starter.js | — | 6 | 3 | 4 |  | 13／13 |
| test-stats-kill.js | — | 0 | 2 | 3 |  | 5／5 |
| test-still-here-1125.js | — | 7 | 0 | 2 |  | 9／9 |
| test-stk-emu-web-1203.js | — | 6 | 0 | 0 |  | 6／6 |
| test-stk-testenv-1124.js | — | 2 | 0 | 0 |  | 2／2 |
| test-stq-stalemate-1211.js | — | 2 | 1 | 0 |  | 3／3 |
| test-support-delete-1210.js | — | 3 | 0 | 0 |  | 3／3 |
| test-support-pages-1117.js | — | 0 | 0 | 0 | 12 | 9／12（略過 3） |
| test-sw-offline.js | — | 0 | 0 | 2 |  | 2／2 |
| test-td-orbit.js | — | 1 | 0 | 3 |  | 4／4 |
| test-teacard-handicap-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-team-names-1224.js | — | 2 | 2 | 0 |  | 4／4 |
| test-telemetry.js | — | 12 | 0 | 2 |  | 14／14 |
| test-terms-demo-en-1212.js | — | 4 | 0 | 0 |  | 4／4 |
| test-terms-en-1211.js | — | 5 | 0 | 1 |  | 6／6 |
| test-textaudit-1220.js | — | 6 | 0 | 0 |  | 6／6 |
| test-textaudit2-1221.js | — | 4 | 0 | 0 |  | 4／4 |
| test-theme-note-1124.js | — | 0 | 0 | 1 |  | 1／1 |
| test-threat-weaknet.js | — | 12 | 0 | 4 |  | 16／16 |
| test-title-quote-fit-1209.js | — | 4 | 0 | 0 |  | 4／4 |
| test-tk-pool-1128.js | — | 8 | 0 | 0 |  | 8／8 |
| test-toast-pass-1117.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-touch-fixes.js | — | 5 | 2 | 5 |  | 12／12 |
| test-tw-rebuild-1219.js | — | 3 | 0 | 0 |  | 3／3 |
| test-ui-1113.js | — | 5 | 0 | 0 |  | 5／5 |
| test-ui-redundancy.js | — | 8 | 1 | 9 |  | 18／18 |
| test-undo-free-per-game-1218.js | — | 3 | 0 | 0 |  | 3／3 |
| test-upd-notitle-1116.js | — | 0 | 0 | 0 | 3 | 3／3 |
| test-var-perp-avoid-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-varengine.js | — | 20 | 0 | 0 |  | 20／20 |
| test-verify-daily.js | — | 9 | 0 | 1 |  | 10／10 |
| test-visit-place-1117.js | — | 0 | 0 | 0 | 6 | 6／6 |
| test-w101-first-move-1124.js | — | 2 | 0 | 2 |  | 4／4 |
| test-w102-master-gate-1124.js | — | 6 | 0 | 1 |  | 7／7 |
| test-w104-jhgate-1124.js | — | 3 | 0 | 1 |  | 4／4 |
| test-w106-maze-tex-cdn-1124.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w107-cupmap-l1610.js | — | 5 | 1 | 1 |  | 7／7 |
| test-w107-feedback-l1610.js | — | 6 | 1 | 1 |  | 8／8 |
| test-w107-hall-l1610.js | — | 3 | 3 | 1 |  | 7／7 |
| test-w107-libmap-l1610.js | — | 6 | 0 | 1 |  | 7／7 |
| test-w107-night-l1610.js | — | 4 | 1 | 0 |  | 5／5 |
| test-w107-port-l1610.js | — | 8 | 10 | 1 |  | 19／19 |
| test-w107-setmap-l1610.js | — | 7 | 0 | 1 |  | 8／8 |
| test-w107-shippages-l1610.js | — | 1 | 6 | 1 |  | 8／8 |
| test-w107-tablet-board-1125.js | — | 3 | 0 | 1 |  | 4／4 |
| test-w107-termsmap-l1610.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w107-thememap-l1610.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w107b-battle-portrait-1203.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w107e-phone-landscape-1205.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w108-sel-glow-1125.js | — | 0 | 0 | 3 |  | 3／3 |
| test-w109-home-cdn.js | — | 3 | 2 | 0 |  | 5／5 |
| test-w111-cdn-release-1204.js | — | 8 | 0 | 0 |  | 8／8 |
| test-w115-ld-landscape-1202.js | — | 9 | 0 | 0 |  | 9／9 |
| test-w121-pk2d-tip-1202.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w121-toast-place-1130.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w122-grade-tap-1202.js | — | 10 | 0 | 0 |  | 10／10 |
| test-w126-ipcompat.js | — | 2 | 0 | 1 |  | 3／3 |
| test-w127-hguard-no-1202.js | — | 5 | 0 | 1 |  | 6／6 |
| test-w129-wenshi-1202.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w131b-hub-fill.js | — | 2 | 0 | 1 |  | 3／3 |
| test-w134-maze-joy.js | — | 7 | 0 | 2 |  | 9／9 |
| test-w135-hold-fell-1130.js | — | 0 | 2 | 1 |  | 3／3 |
| test-w136-odds-boards-1130.js | — | 0 | 4 | 0 |  | 4／4 |
| test-w140-relic-text-1129.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w149-siege-refit-1130.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w151-ph06b-unskip-1203.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w158a-report-1128.js | — | 16 | 0 | 0 |  | 16／16 |
| test-w158b-xfer-1128.js | — | 8 | 0 | 1 |  | 9／9 |
| test-w158c-kidtext-1128.js | — | 1 | 0 | 3 |  | 4／4 |
| test-w158d-kid-xfer-1202.js | — | 20 | 0 | 0 |  | 20／20 |
| test-w159-battle-fixed-1203.js | — | 5 | 0 | 2 |  | 7／7 |
| test-w160-number-copy-1130.js | — | 3 | 3 | 1 |  | 7／7 |
| test-w161-yunhe-pics-1130.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w166-form-2d-1205.js | — | 11 | 0 | 0 |  | 11／11 |
| test-w166-form-3d-1205.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w167-ghost-1202.js | — | 8 | 1 | 1 |  | 10／10 |
| test-w168-bcst-1202.js | — | 10 | 0 | 0 |  | 10／10 |
| test-w169-night-1203.js | — | 8 | 0 | 0 |  | 8／8 |
| test-w170-finale-tags-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w170-redraw-1203.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w170-teacard-1202.js | — | 5 | 0 | 1 |  | 6／6 |
| test-w170-teawind-1202.js | — | 7 | 0 | 1 |  | 8／8 |
| test-w171-allusions-1205.js | — | 4 | 0 | 2 |  | 6／6 |
| test-w171-lore-tell-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w173-relic-glow-1203.js | — | 3 | 0 | 1 |  | 4／4 |
| test-w174-borrow-1203.js | — | 8 | 0 | 1 |  | 9／9 |
| test-w174-siege-elite-1202.js | — | 8 | 0 | 1 |  | 9／9 |
| test-w175-port-l1610-1128.js | — | 4 | 4 | 0 |  | 8／8 |
| test-w176-tactic-1205.js | — | 16 | 0 | 1 |  | 17／17 |
| test-w176-ui-1205.js | — | 10 | 0 | 0 |  | 10／10 |
| test-w177-zhenyin-1204.js | — | 5 | 0 | 1 |  | 6／6 |
| test-w178-try-1203.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w179-yinguo-1203.js | — | 6 | 1 | 1 |  | 8／8 |
| test-w193-lore-key-1130.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w197-study-wide-1129.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w199-ipcompat-safe-1202.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w202-plan-edge-1201.js | — | 5 | 1 | 0 |  | 6／6 |
| test-w203-map-same-1128.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w204-battle-src-1202.js | — | 4 | 0 | 3 |  | 7／7 |
| test-w209-about-sizes-1130.js | — | 0 | 1 | 1 |  | 2／2 |
| test-w213-guiling-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w214-letter-1202.js | — | 9 | 1 | 0 |  | 10／10 |
| test-w215-hufu-1202.js | — | 14 | 0 | 0 |  | 14／14 |
| test-w216-guopu-half-1203.js | — | 7 | 0 | 1 |  | 8／8 |
| test-w224-vault-more-1202.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w226-receipt-followup-1203.js | — | 14 | 0 | 0 |  | 14／14 |
| test-w226-report-receipt-1202.js | — | 8 | 0 | 0 |  | 8／8 |
| test-w226-retention-receipt-1203.js | — | 2 | 0 | 4 |  | 6／6 |
| test-w227-settings-spots-1130.js | — | 0 | 11 | 0 |  | 11／11 |
| test-w228-passmap-landscape-1202.js | — | 8 | 1 | 0 |  | 9／9 |
| test-w232-pano-variant-1128.js | — | 3 | 0 | 1 |  | 4／4 |
| test-w233-actions-fit-1129.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w237-tk-add-1204.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w239-pk2d-lift-1202.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w241-doc-platform-1202.js | — | 7 | 0 | 1 |  | 8／8 |
| test-w242-kid-bell-1129.js | — | 5 | 0 | 1 |  | 6／6 |
| test-w245-master-goal-1202.js | — | 9 | 0 | 0 |  | 9／9 |
| test-w25-boss-hit-sound-1130.js | — | 0 | 2 | 1 |  | 3／3 |
| test-w251-rec-fallback-1129.js | — | 9 | 0 | 1 |  | 10／10 |
| test-w254-oldwv-en-1203.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w255-spot-jitter-1129.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w256-stat-rack-1129.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w257-wheel-maphint-1129.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w258-rec-en-1203.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w26-preov-first-1203.js | — | 6 | 0 | 1 |  | 7／7 |
| test-w260-lib-filter-1202.js | — | 3 | 0 | 1 |  | 4／4 |
| test-w261-acct-web-1204.js | — | 15 | 0 | 1 |  | 16／16 |
| test-w261-android-auth-1205.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w261-client-ids-1205.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w261-ios-origin-1207.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w261-title-card-1207.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w261-wipe-all-dbs-1205.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w262-study-exit-1130.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w266-op-bgm-handoff-1130.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w268-simul-busy-1202.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w27-siege-jname-1130.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w275-sizes-order-1201.js | — | 1 | 1 | 1 |  | 3／3 |
| test-w276-odds-s7-1202.js | — | 0 | 4 | 0 |  | 4／4 |
| test-w277-giant-anim-cut-1202.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w28-upd-btn-1202.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w280-quiz-ranks-1202.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w281-scene-portrait-1202.js | — | 9 | 0 | 0 |  | 9／9 |
| test-w285-mate-skip-1202.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w288-battle-edge-v2-1202.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w288-dqxm-nr-1202.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w288-miss-lock-1205.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w288c-feedback-chunk-1203.js | — | 33 | 0 | 0 |  | 33／33 |
| test-w29-ambient-audio-1129.js | — | 7 | 0 | 1 |  | 8／8 |
| test-w291-test-room-1202.js | — | 8 | 0 | 1 |  | 9／9 |
| test-w293-live-site-1202.js | — | 0 | 4 | 1 |  | 5／5 |
| test-w297-xfer-old-cold-1202.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w298-mnt-avoid-1203.js | — | 2 | 0 | 1 |  | 3／3 |
| test-w299-yunhe-picv-1204.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w300-relic-n-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w301-duo-narrow-1203.js | — | 0 | 2 | 2 |  | 4／4 |
| test-w302-xfer-after-splash-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w304-preview-site-1202.js | — | 10 | 0 | 1 |  | 11／11 |
| test-w307-yz-mail-en-1203.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w308-avd-report-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w310-bcst-fix-1203.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w313-passmap-narrow-1203.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w314-db-load-race-1203.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w315-db-count-en-1203.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w316-pikafish-credit-1203.js | — | 0 | 0 | 3 |  | 3／3 |
| test-w317-test-room-harden-1203.js | — | 16 | 0 | 0 |  | 16／16 |
| test-w318-build-offline-1203.js | — | 8 | 0 | 0 |  | 8／8 |
| test-w318-dumpsys-bounds-1204.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w318-offline-dup-1203.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w318-offline-gprop-1204.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w318-offline-never-1204.js | — | 1 | 0 | 0 |  | 1／1 |
| test-w319-scene-progress-1204.js | — | 8 | 0 | 0 |  | 8／8 |
| test-w32-src-tag-1130.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w320-last-game-1203.js | — | 10 | 0 | 2 |  | 12／12 |
| test-w321-opening-tree-1203.js | — | 13 | 0 | 1 |  | 14／14 |
| test-w322-cpz-core-1204.js | — | 9 | 0 | 0 |  | 9／9 |
| test-w322-cpz-ui-1204.js | — | 0 | 0 | 5 |  | 5／5 |
| test-w323-canju-cold-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w324-ios-oldwv-key-1203.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w326-canju-note-en-1203.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w33-native-nodev-1128.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w330-slip-en-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w331-batch-merge-1203.js | — | 15 | 0 | 0 |  | 15／15 |
| test-w333-test-mark-1204.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w334-widget-cold-1205.js | — | 11 | 0 | 0 |  | 11／11 |
| test-w335-fbq-stall-1203.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w337-transfer-time-1204.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w338-rid-year-1204.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w340-game-retention-1204.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w341-rcpt-slow-1204.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w343-review-lang-1204.js | — | 4 | 0 | 2 |  | 6／6 |
| test-w343-roster-share-1204.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w344f-statmap-en-1204.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w344h-xfer-en-1205.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w344i-gate-oldtag-1204.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w344k2-gate-pool-1205.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w344k508-gate-1205.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w344o-prune-cli-1205.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w344q-batch-tk-addonly-1205.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w346-bhx-inv-close-1205.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w346-feedback-flush-lock-1205.js | — | 10 | 0 | 0 |  | 10／10 |
| test-w347-android-review-share-1204.js | — | 1 | 0 | 4 |  | 5／5 |
| test-w347-foss-hosts-1204.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w347-review-share-1204.js | — | 5 | 0 | 1 |  | 6／6 |
| test-w347-variant-native-gap-1204.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w349-roster-msg-1204.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w350-askbot-1204.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w353-offline-variant-1205.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w354-preload-sync-1207.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w358-pad-grid-1207.js | — | 5 | 0 | 2 |  | 7／7 |
| test-w361-duo-dodge-1208.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w361-en-place-1208.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w361-en-settle-1209.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w365-cpu-bar-1208.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w365-say-bar-1208.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w367-settle-1209.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w367c-base-guard-pipe-1209.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w367c-verify-all-pipe-1209.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w368-home-rec-bounty-1209.js | — | 8 | 0 | 0 |  | 8／8 |
| test-w504-cdn-gate-1216.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w51-qqev-words-1128.js | — | 2 | 0 | 2 |  | 4／4 |
| test-w515-levels-1222.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w521-cdn-img-retry-1223.js | — | 6 | 0 | 0 |  | 6／6 |
| test-w521-sw-cdndown-1223.js | — | 20 | 0 | 0 |  | 20／20 |
| test-w54-widget-privacy-1129.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w55-voice-deny-1130.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w63-duo-safe-1202.js | — | 2 | 0 | 0 |  | 2／2 |
| test-w66-cdn-recheck-1126.js | — | 2 | 0 | 1 |  | 3／3 |
| test-w66d-cdn-giveup-1202.js | — | 2 | 0 | 1 |  | 3／3 |
| test-w69-fail-detail-1205.js | — | 7 | 0 | 0 |  | 7／7 |
| test-w69-fail-detail-2c-1205.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w69-runtests-gitignore-1203.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w70-pzoom-lift-1128.js | — | 6 | 0 | 2 |  | 8／8 |
| test-w71e-maze-1203.js | — | 4 | 0 | 0 |  | 4／4 |
| test-w78-ipad-resume-1210.js | — | 9 | 0 | 1 |  | 10／10 |
| test-w86-bank-build-1202.js | — | 2 | 0 | 1 |  | 3／3 |
| test-w86-bank-rounds-1202.js | — | 5 | 0 | 0 |  | 5／5 |
| test-w87-mazeprize-1204.js | — | 7 | 1 | 1 |  | 9／9 |
| test-w89-mentor-1124.js | — | 5 | 0 | 1 |  | 6／6 |
| test-w89-reader-else-1202.js | — | 3 | 0 | 0 |  | 3／3 |
| test-w90-bounty-1202.js | — | 10 | 0 | 1 |  | 11／11 |
| test-w91c-aab-followup-1203.js | — | 8 | 0 | 0 |  | 8／8 |
| test-w92-oldwv-fallback-1124.js | — | 2 | 0 | 1 |  | 3／3 |
| test-w93-oldwv-page-1129.js | — | 4 | 0 | 1 |  | 5／5 |
| test-w98-rank-1202.js | — | 6 | 0 | 1 |  | 7／7 |
| test-w98b-vault-1205.js | — | 5 | 2 | 0 |  | 7／7 |
| test-watch-view-newgame-1218.js | — | 2 | 0 | 0 |  | 2／2 |
| test-watcher-sway-1115.js | — | 0 | 0 | 3 |  | 3／3 |
| test-weather-align-1116.js | — | 3 | 0 | 0 |  | 3／3 |
| test-web-login-1223.js | — | 12 | 0 | 0 |  | 12／12 |
| test-web-seo-1210.js | — | 1 | 2 | 0 |  | 3／3 |
| test-web-store-first-1210.js | — | 5 | 0 | 0 |  | 5／5 |
| test-wheel-3d.js | — | 17 | 3 | 4 |  | 24／24 |
| test-wheel.js | — | 23 | 0 | 3 |  | 26／26 |
| test-winter-scenes-1117.js | — | 0 | 0 | 0 | 12 | 9／12（略過 3） |
| test-xfer.js | — | 8 | 0 | 1 |  | 9／9 |
| test-xfer2.js | — | 11 | 0 | 1 |  | 12／12 |
| test-xfer4.js | — | 10 | 0 | 1 |  | 11／11 |
| test-xiaohan-link-1212.js | — | 3 | 0 | 0 |  | 3／3 |
| test-xiu-scene-1116.js | — | 2 | 0 | 1 |  | 3／3 |
| test-xq-account-1204.js | — | 12 | 0 | 1 |  | 13／13 |
| test-xqs-tb.js | — | 0 | 4 | 2 |  | 6／6 |
| test-xsm-counter-1116.js | — | 0 | 0 | 0 | 11 | 10／11（略過 1） |
| test-xsm-dark.js | — | 0 | 0 | 0 | 15 | 15／15 |
| test-xsm-stalls-1116.js | — | 0 | 0 | 0 | 12 | 11／12（略過 1） |
| test-yinguo-dq-dawn-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-yinguo-quiz-end-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-yishou-chess-1216.js | — | 15 | 0 | 1 |  | 16／16 |
| test-yishou-hidden-1216.js | — | 2 | 0 | 0 |  | 2／2 |
| test-yishou-trial-1213.js | — | 5 | 0 | 0 |  | 5／5 |
| test-zgx-record-rkdrop-1218.js | — | 4 | 0 | 0 |  | 4／4 |
| test-zh-canvas-1124.js | — | 5 | 1 | 0 |  | 6／6 |
| test-zh-cn-full-1212.js | — | 4 | 0 | 0 |  | 4／4 |
| test-zm-cross-1216c.js | — | 4 | 0 | 0 |  | 4／4 |
| test-zm-hall-1121.js | — | 24 | 0 | 6 |  | 29／30（略過 1） |
| test-zm-intel-1121.js | — | 6 | 0 | 3 |  | 9／9 |
| test-zm-medallion-1118.js | — | 0 | 0 | 0 | 6 | 4／6（略過 2） |
| test-zm-screen-data-1122.js | — | 7 | 0 | 1 |  | 8／8 |
| test-zm-shijiao-1122.js | — | 9 | 0 | 0 |  | 9／9 |
| test-zm-wind-resume-1218.js | — | 3 | 0 | 0 |  | 3／3 |

## 全部測試名稱

### test-a11y-audio.js

- ✔ 〔行為〕axsPan：紅方視角 九路（最左）＝左聲道 -0.8、一路（最右）＝右 +0.8、五路置中；每一路一樣寬
- ✔ 〔行為〕axsPan：翻轉棋盤（執黑）左右對調；路數跟 11b axmPos 念的一樣（一路在右）
- ✔ 〔行為〕axsCue：StereoPannerNode 的 pan 值＝那一格的方位；翻轉就反過來；sq＝-1 不接方位
- ✔ 〔行為〕各動作提示音都不一樣（選子、落子、吃子、將軍、走不了、輪到你、對方走完、時間快到、超時）
- ✔ 〔行為〕開關：沒選過＝跟著螢幕報讀模式；勾了一般模式也開、取消了螢幕報讀模式也關
- ✔ 〔行為〕靜音：走子音效、吃子音效都關＝不響；App 在背景不響；只開其中一個照響
- ✔ 〔行為〕axsMove：自己走＝落子／吃子；對方走＝對方走完＋輪到你；將軍在被將的那一格響；將死不再說輪到你
- ✔ 〔行為〕axsTapCue：選了子之後點不能走的空格、對方的子＝走不了；點可走的點、自己另一顆、同一顆都不響
- ✔ 〔行為〕axsClockCue：60／30／10 秒各響一次 timelow，0 秒 timeout；一秒一秒走、跳過好幾個門檻都只響一次
- ✔ 〔行為〕axsClockCue：時間加回去（下一盤、加秒）才清掉比現在少的門檻，之後再跨過會再響
- ✔ 〔行為〕axsClockTick：你（pBot）響時間快到和超時；對手（pTop）只響超時；同一門檻只發一次聲
- ✔ 〔行為〕axsPageName：頂欄標題去掉圖示；沒標題用網址對照；首頁
- ✔ 〔行為〕axsLoadStep：超過 0.8 秒才念「載入中…」，好了念「載入完成」；很快就好不念；標籤跟著工作
- ✔ 〔行為〕axsBusy：工作進行中算忙，完成或失敗都移掉
- ✔ 〔行為〕axsPlaces：照由近到遠，附在哪裡；名字照那一朝（PARK_INFO）
- ✔ 〔原始碼〕01-board：選子叫 axsCue、走完一步先問 axsMove（沒接手才 moveSound）、點選叫 axsTapCue；11b ? 鍵叫 axsHelp
- ✔ 〔原始碼〕空間導覽：XQDOC 有 tour；a11y-tour.md 兩邊一樣、寫到首頁、茶肆、大廳、棋譜庫、園子和園子地點清單；不含會被當成載入提示的字
- ✔ 〔原始碼〕11c 只有長行裡沒有 // 註解、名字都是 axs 開頭、不跟其他模組撞名

### test-a11y-emoji.js

- ✔ 〔行為〕〔行為〕按鈕文字有圖示或「・」→ 補語音名稱（去圖示、・換逗號）；畫面文字不變
- ✔ 〔行為〕〔行為〕按鈕文字之後變了（例如快下一盤→接著下），語音名稱跟著換；變成沒圖示就拿掉自己補的
- ✔ 〔行為〕〔行為〕原本就有語音標籤的按鈕（例如同桌對弈：兩人共用這台裝置）不會被蓋掉；只有圖示的照舊查圖示表
- ✔ 〔行為〕〔行為〕狀態列（#stat、aria-live）：圖示和・包成 aria-hidden，讀屏跳過，畫面文字一字不差
- ✔ 〔原始碼〕觀察器：按鈕、播報區裡加進文字節點也排進重算；播報區 axLive（App 自己的旁白句）不動

### test-a11y.js

- ✔ 〔行為〕axmCellLabel：紅方 炮，八路，第三排；空格；黑子
- ✔ 〔行為〕棋盤格念的路數跟著法一致：開局紅炮在 h2＝炮二、紅傌在 b0＝傌八
- ✔ 〔原始碼〕01-board 的格子說明用 axmCellLabel（翻轉時用畫面上的格子編號 k）
- ✔ 〔行為〕axmMoveLine：你走／電腦走；輪到你；吃子、將軍、將死；看棋譜用紅方黑方
- ✔ 〔行為〕對比計算：黑白 21:1、#777 對白 4.48:1、同色 1:1（app 與稽核腳本一致）
- ✔ 〔行為〕高對比主題：文字、按鈕、棋盤線、棋子字都 7:1 以上
- ✔ 〔混合〕m.css 的高對比段跟 axmHcv() 同一組色碼，而且標註 11/12 無障礙
- ✔ 〔行為〕稽核腳本：乾淨範例 0 個問題
- ✔ 〔行為〕稽核腳本：髒範例每一類都抓得到
- ✔ 〔行為〕整個 App：稽核跑得完，問題數不比修前多
- ✔ 〔行為〕字級：多超大 1.6、最大 2.0；系統字級換算與最接近的檔位
- ✔ 〔混合〕跟著系統字級（11/12 開發者：自動跟著）：沒選過字級、沒動過開關就算開著；選了字級或關掉就照玩家的
- ✔ 〔原始碼〕放大後貼邊的場景標籤推回畫面內（11/12 iPhone 實測官階、棋子聲被切掉；已在正式站注入驗證 440 寬、最大字級全在 2～438px）
- ✔ 〔行為〕棋鐘：跨過 5 分、1 分、30 秒、10 秒才念
- ✔ 〔行為〕圖示按鈕名字：title 優先、常見圖示有名字、看不懂的不亂取
- ✔ 〔原始碼〕接線：m.html include 11b-a11y.js；螢幕報讀模式讓 focusOn() 打開；設定頁有開關；名稱不撞

### test-aab-assets-check-1121.js

- ✔ 〔行為〕正常的小包（CDN 補抓＋切塊接回、首頁素材隨包、指紋一致）→ 綠燈
- ✔ 〔行為〕W21 型（1406）：原生不會補抓、首頁素材沒隨包、圖片不在包裡 → 紅燈，圖片算破、JSON 只警告
- ✔ 〔行為〕W30 型（26112102）：有 CDN 補抓、dex 也有 .parts.json（來自 XQOfflineAssets），但沒有切塊接回 → 大檔不在包裡要紅燈
- ✔ 〔行為〕11/21 反測抓到的誤放行：小包帶著全離線版的 XQOfflineAssets，大檔不在包裡仍要紅燈
- ✔ 〔行為〕舊檔：安裝包裡的素材跟清單指紋不符 → 紅燈並列出兩邊的 SHA-1
- ✔ 〔行為〕PR #11 審查：通用字串只出現一部分不算切塊接回；原生加了專用標記就直接認
- ✔ 〔行為〕PR #11 審查：缺驗不能送審——結束代碼 有 ✘＝1、加 --cdn 有沒確認到的＝3、沒加 --cdn 不算缺驗＝0，並提醒要加 --cdn
- ✔ 〔行為〕大檔放進包裡（全離線版）就不需要切塊接回 → 綠燈
- ✔ 〔行為〕W66c：加 --cdn 跑整支工具，CDN 回 404 的圖要算 ✘、結束代碼 1；改壞驗證：主流程不把 404 推進 R.red 一定抓得到

### test-aab-diff-1123.js

- ✔ 〔行為〕讀 zip 中央目錄：檔名、大小、CRC32 都對（資料夾不算檔）；CRC 是內容的真實 CRC32
- ✔ 〔行為〕新舊每個檔都一樣、或是同一個檔：多半是拿錯檔，結束代碼 2（沒驗到）；diffIndex 本身沒有紅項
- ✔ 〔行為〕不是 AAB（少了 BundleConfig.pb、AndroidManifest.xml 或 index.html）：結束代碼 2，不能當成沒問題
- ✔ 〔行為〕新版少了使用中的圖（0804 少了 yunhe/pano.webp 的情況）：紅項、結束代碼 1；列在 --expect-removed 就放行
- ✔ 〔行為〕素材大幅縮小（300 KB 的圖換成 130 位元組的 Git LFS 指標檔）：紅項；一般縮小（壓得更好）不算
- ✔ 〔行為〕原本有內容、新版變成 0 位元組：紅項
- ✔ 〔行為〕新版多了 debug／開發用的檔（.map、.log、evidence、.DS_Store）或新增 0 位元組素材：紅項；一般新檔不算紅
- ✔ 〔行為〕大小暴增是黃項（要人看）不是紅項：單檔變 5 倍以上又超過 1 MB、整包增加超過 20%、新增超過 20 MB 的單檔
- ✔ 〔行為〕建置工具自己的檔（BUNDLE-METADATA/ 的 proguard.map、pikafish-src 的 build.log）不算 debug 檔；--expect-added 放行的檔列在報告裡；--strict 時黃項也算失敗
- ✔ 〔行為〕沒驗到不能算通過：檔案不存在、不是 zip、空 zip、參數不對、寫不出報告，結束代碼都是 2
- ✔ 〔行為〕非素材檔被截斷（index.html、core.js、json、dex）：base/assets/public/ 底下任何檔從 1 KB 以上縮成原本 10% 以下就是紅；--expect-shrunk 可放行並列在報告（W91d 起 js、css、html 縮到 10% 以下不能放行）
- ✔ 〔行為〕縮小門檻的邊界：剛好 10% 以下算紅、10% 以上不算；原本不到 1 KB 的小檔不套用
- ✔ 〔行為〕整包增加的門檻邊界：多 19% 不算黃、多 21% 才是黃
- ✔ 〔行為〕只比大小不比內容會漏：大小一樣、內容不同（CRC 不同）要算「內容改變」，不能算相同
- ✔ 〔行為〕可能含金鑰的檔（.env、.pem、.jks、local.properties）新增就是紅，放在 BUNDLE-METADATA 底下也一樣
- ✔ 〔行為〕參數白名單：不認得、大小寫不對、多給值、沒有值、重複、正規式寫錯，一律結束代碼 2；正確的照常
- ✔ 〔行為〕第三輪審查①：整包的檔被截斷都要紅（dex、Manifest、resources.pb、native-bridge.js），只有 BUNDLE-METADATA／META-INF 不看縮小
- ✔ 〔行為〕第三輪審查②：--expect-added=.* 也放不掉金鑰類檔案（.env、.jks 一律紅）；#102 第九輪起 debug 檔（.map）也放不掉
- ✔ 〔行為〕第三輪審查③：放行參數寫太寬——有放行就黃（--strict 擋）；放行超過 50 個第七輪起是黃並標出「超過」（不加 --strict 回 0、加了回 1）
- ✔ 〔行為〕第四輪審查①：每一種金鑰／帳號設定檔新增都是紅，--expect-added=.* 也一樣
- ✔ 〔行為〕第四輪審查②：pikafish-src 只放行 base/assets/public/pikafish-src/ 開頭；藏在別的位置叫 pikafish-src 的 debug 檔要紅
- ✔ 〔行為〕第四輪審查③：程式與結構檔縮到 60% 以下就紅（core.js 截到 50%、index.html 截到 15%）；素材縮到 60% 以下是黃、10% 以下是紅
- ✔ 〔行為〕第四輪審查④：只看比例不看絕對大小——1100→1000 位元組不紅；1024 的下限邊界；1 KB 以下的檔縮小不看、變 0 位元組照樣紅
- ✔ 〔行為〕單檔暴增 5 倍門檻：剛好 5 倍不黃、超過 5 倍且大於 1 MB 才黃；5 倍以上但不到 1 MB 不黃
- ✔ 〔行為〕AAB 必有的檔：少了 Manifest 或 index.html 都算不是 AAB（結束代碼 2）
- ✔ 〔行為〕報告路徑：--json／--md 指到輸入的 AAB 要拒絕（結束代碼 2、候選包不被蓋掉）；報告寫出放行參數的原始正規式
- ✔ 〔行為〕參數：大小寫錯（--JSON=）、多給一個位置參數，都回 2
- ✔ 〔行為〕第五輪審查①：1 KB 以下的程式與設定檔截斷也紅（sw.js、capacitor.config.json、BundleConfig.pb、res 底下的 xml）；64 位元組以下不看；剛好 60% 不紅、少 1 位元組才紅
- ✔ 〔行為〕第五輪審查②：新增 0 位元組的 js／json／html 是紅；其他新增 0 位元組的檔是黃
- ✔ 〔行為〕第五輪審查③④：金鑰檔加備份副檔名照樣紅，--expect-added=. 也放不掉；補上的檔名都紅；.git/、.ssh/ 底下都紅
- ✔ 〔行為〕第五輪審查（不擋）：舊版就帶著金鑰檔、新版照帶也是紅
- ✔ 〔行為〕第五輪審查⑤：pikafish-src 只放行 rebuild-evidence/build.log；同資料夾的 .git/config、x.map、node_modules、debug.log 都紅；被放行的列在報告
- ✔ 〔行為〕第五輪審查⑥：wasm、nnue、glb 截到 55% 是紅
- ✔ 〔行為〕門檻邊界：放行剛好 50 個是黃、51 個是紅；META-INF 不看縮小但 base/res 要看
- ✔ 〔行為〕確認清單 --ack：黃項寫進清單就不再讓 --strict 擋；內容一變確認碼就失效；紅項不能確認；清單格式不對回 2
- ✔ 〔行為〕報告路徑用硬連結指到輸入的 AAB 也拒絕；zip 裡有重複檔名回 2
- ✔ 〔行為〕第六輪審查①：放行參數與整包的確認碼綁住內容——沿用舊的 --expect-shrunk 和 --ack，這版 core.js 被截得更短就要再擋
- ✔ 〔行為〕第六輪審查③：程式檔縮到 90% 以下是黃（index.html 70%）；nnue、wasm、glb 大小一變就黃；素材下限 64 位元組（res 的 png 截到 100 位元組是紅）
- ✔ 〔行為〕第六輪審查④：金鑰檔名補齊（.backup、.jks.1、upload-keystore.properties、secrets.yml、.aws/、.gnupg/、.gpg、.crt、.der、.p7b）
- ✔ 〔行為〕第七輪審查①：素材縮到 90% 以下是黃（pano.webp 61%／70%、res 的 png 70%、wav 65%）；剛好 90% 不黃
- ✔ 〔原始碼〕aab-diff.js：LF、沒有行內 // 註解吃掉程式
- ✔ 〔行為〕W91：驗證紀錄、證據頁、說明文件、releases/ 進了安裝包 → 紅（#102 第九輪起，--expect-added 也放不掉）；根目錄其他說明檔 → 黃，可放行；在 data/、pikafish-src/、licenses/、根目錄程式檔 → 不報
- ✔ 〔行為〕#102 第九輪：舊版本來就帶著說明文件、新版繼續帶 → 也紅（原本只看新增的，26112301 漏的就是這一類）；舊版帶著、新版拿掉 → 不紅，列在照規則不算
- ✔ 〔行為〕#102 第九輪：首頁素材比照金鑰檔——拿掉、大幅縮小一律紅，--expect-removed／--expect-shrunk 不管多窄都放不過；非首頁素材照舊可以放行
- ✔ 〔行為〕#102 第十輪：首頁硬規則用 P0-IMG 的首頁離線必要素材名單（bundle-home-assets.js required）——homemap 以外的 icons、canying 拿掉或縮小也放不過；名單外的 icons 照舊可以放行
- ✔ 〔行為〕#102 第十一輪 B-1：首頁離線必要素材名單上每一項（81 個）都逐一測——刪掉配窄的 --expect-removed、換成 131 位元組配窄的 --expect-shrunk，兩種都要紅（81×2 次）
- ✔ 〔行為〕#102 第十輪：工具鎖定 AAB-DIFF 也鎖 bundle-home-assets.js（首頁硬規則的名單被改小會被擋）
- ✔ 〔行為〕W91 金絲雀：從候選包自己做四種壞樣本（刪首頁素材、js 縮成 0、多帶 .jks、多一個沒確認的 AGENTS.md），同一套參數判斷；參數放太寬、包裡找不到檔就判失靈
- ✔ 〔行為〕#102 第八、九輪：shrink（一張非首頁素材縮成 131 位元組）、debug（多帶 .map）、media（刪一張非首頁素材）都要紅；首頁素材與 debug 檔改由硬規則擋，金絲雀測的是放太寬的參數
- ✔ 〔行為〕W91 報告：tool＝AAB-DIFF、strict、兩個 AAB 的 SHA-256、舊版本碼、工具雜湊、金絲雀；pass 要結束代碼 0＋--strict＋金絲雀都抓到；版本碼不是數字回 2
- ✔ 〔行為〕#102 審查①：舊版帶著 AGENTS.md、新版正確拿掉（照參數放行）時，金絲雀照樣成立（壞樣本不再寫死這個檔名）
- ✔ 〔行為〕#102 審查②＋建議⑥＋第九輪：證據資料夾 data/docs/evidence/、檔名大小寫不同、不論在哪一層的 AGENTS.md、CLAUDE.md、releases/ 都紅（第九輪起從黃改紅）
- ✔ 〔行為〕#102 審查③：命令列實跑時，金絲雀用的是同一套參數——--expect-removed=. 讓刪非首頁素材的壞樣本不紅，報告 canary.media.ok＝false、pass＝false（第九輪起首頁素材由硬規則擋，home 照樣抓到）
- ✔ 〔行為〕#102 複審：閘門從兩個檔重算（recomputeFromFiles）——新版少了首頁素材要重算出紅項、兩個雜湊照實回報；新舊同一個檔、只差 zip 註解（每個檔都一樣）、不是 AAB，一律丟例外（閘門判沒驗到）
- ✔ 〔行為〕#102 第三、四輪：versionCodeOf 照 protobuf 讀編譯過的整數；字串跟整數不一致（只改字串的假舊包）、空字串、abc、0x10、前導 0、11 位數都丟例外；versionCodeMajor 不算；兩個 versionCode、沒有整數、找不到也丟例外；readEntry 核對 CRC
- ✔ 〔行為〕#102 第三輪：prepareDiff（main 的串接）——舊＝--old-aab、新＝--aab、版本碼從兩包 manifest 讀；確認清單只用閘門收的 --ack；缺檔、ack 格式錯丟例外；閘門擋假舊包、假版本碼、缺雜湊
- ✔ 〔行為〕#102 第三輪：aab-diff 命令列的 --old-code／--new-code 跟 manifest 讀到的不一樣就不驗（結束代碼 2）；一樣就照常，報告記下 manifest 讀到的
- ✔ 〔行為〕#102 第四輪：閘門逐項核對四種金絲雀（總結說都抓到、但第④種沒抓到也擋）；新舊兩包不到 3 個檔不同就擋；--diff-receipt 指到輸入檔結束代碼 2
- ✔ 〔行為〕#102 第五輪：四種金絲雀各自要有壞樣本檔名和比對抓到的原因（hit），而且跟 diffIndex 獨立重算一致；閘門少了 f 或 hit 就擋
- ✔ 〔行為〕#102 第五輪：收據位置已經有檔案（一般檔、指到 AAB 的硬連結）就在一開始結束代碼 2，AAB 不會被蓋掉；寫收據用 flag wx
- ✔ 〔原始碼〕#102 第五輪：main 的串接——prepareDiff 參數照順序、重算結果原樣交給閘門（沒有改 red／yellow）、印出放行參數
- ✔ 〔行為〕#102 第六、七輪：端到端真跑 p0-gate.js——好包（帶非空的 --expect-removed）通過、逐字印放行參數、寫出完整收據；三種壞包（少首頁圖＋假報告、多一個沒確認的文件、--expect-removed=.）都擋
- ✔ 〔行為〕W91b：normName 正規化——反斜線換成 /、合併連續 //、去掉 ./ 與 ..、去掉開頭的 / 與 ./；正常檔名不變
- ✔ 〔行為〕W91b：路徑變形（連續 //、/./、反斜線、..、大小寫混用）的驗證紀錄、證據、AGENTS.md 都紅；放行參數放不掉
- ✔ 〔行為〕W91b：路徑變形的金鑰檔、debug 檔也照樣紅；GPL 重建紀錄只有原名 build.log 才免，變形路徑不免
- ✔ 〔行為〕W91b：路徑變形的首頁素材拿掉——--expect-removed 照樣放不掉
- ✔ 〔行為〕W91b：檔名不正規、其他規則又沒判紅的（例如 data//park/new.webp）→ 黃，可用確認碼確認；正常檔名不會因此亮黃
- ✔ 〔行為〕W91b：不該進包的檔新版每個都查——舊版就帶著、新版內容改了或沒改，都紅（比照金鑰規則），不是只查新增的
- ✔ 〔行為〕W91b：根目錄的 verification-log.html、evidence.html 新增也紅；一般檔（data/evidence-items.json 這類不在根目錄的、privacy.html、docs/privacy.md）不報
- ✔ 〔行為〕W91b：命令列實跑——新版帶著反斜線路徑的證據圖，結束代碼 1，報告列出原名
- ✔ 〔行為〕W91d①：首頁素材只要比舊版小就紅（95%、70%、59%、131 位元組都紅），--expect-shrunk=.、--ack 都放不過；變大、同大小不報；名單上的 icons 也算
- ✔ 〔行為〕W91d②：debug 類檔新版每個都查——舊版就帶著、新版繼續帶（內容沒改或改了）都紅，放行參數放不過；原名的 BUNDLE-METADATA/、build.log 照舊免；舊版帶著、新版拿掉不算紅
- ✔ 〔行為〕W91d③：說明文件檔名變體（AGENTS.bak.md、agents-notes.md、CLAUDE_old.txt，不分大小寫、哪一層都算）新增或舊版就帶著都紅；README.md、agent.md、claude 圖檔不報
- ✔ 〔行為〕W91d④：js、css、html 截到 1 位元組、縮到 10% 以下、或縮到 64 位元組以下而且不到一半，一律紅，窄的 --expect-shrunk 放不過；縮到 10%～60% 照舊可以放行；json 不套用
- ✔ 〔行為〕#387 第一輪審查與複審：CODE_RE 裡每一類（dex、so、wasm、pb、xml、arsc、nnue、glb、gltf、htm、mjs、json…）截到 1 位元組，窄的 --expect-shrunk 都放不過；json 縮到 2 位元組照舊可放行；種類直接從 CODE_RE 拆出來，CODE_RE 以後加種類也會被這項測到
- ✔ 〔行為〕W91d：金絲雀 yellow 改用 stray-canary-*.md（AGENTS*.md 已是硬規則紅）——照樣是黃、檔名新舊兩包都沒有

### test-acct-delete-done-1210.js

- ✔ 〔行為〕①刪除成功：清掉登入，開「帳號已刪除」視窗
- ✔ 〔行為〕②刪除失敗、過期、連不上：不說成功，有提示
- ✔ 〔行為〕③開頭畫面開著視窗時，提示在最上面
- ✔ 〔行為〕④英文
- ✔ 〔行為〕⑤改壞驗證：拿掉完成視窗、不看 deleted、拿掉提示層級，都要抓到

### test-acct-findable-1209.js

- ✔ 〔行為〕①刪除帳號獨立一區：標題、說明、按鈕都在 .acc-dz 裡，排在登出後面
- ✔ 〔行為〕②CSS：紅底刪除鈕、高對比例外、首頁小牌
- ✔ 〔行為〕③首頁小牌：登入前「☁ 登入」、登入後「☁ 帳號」，掛在 #topRight 前面
- ✔ 〔行為〕③不該出現：不在首頁、兒童模式、沒有登入方式又沒登入
- ✔ 〔行為〕④點小牌：進設定、記下 smReopen=smLock（設定頁重畫完會打開小鎖匣）
- ✔ 〔行為〕⑤英文字典有新字串
- ✔ 〔行為〕⑥改壞驗證：拿掉刪除區、小牌不管首頁、點了不記 smReopen，都要抓到
- ✔ 〔行為〕⑦窄螢幕（440 以下）小牌只剩 ☁ 圖示，不擠大標（#641 預驗：393 英文疊到時辰、375 中文大標斷行）

### test-acct-guest-delete-1210.js

- ✔ 〔行為〕①②訪客、登入過期：看得到刪除帳號，點了帶去登入，不呼叫刪除
- ✔ 〔行為〕③④登入後維持原本那顆；只有 Apple 就只給 Apple；兒童模式、沒有登入方式不出現
- ✔ 〔行為〕⑤英文字典有新字串，英文不是空的
- ✔ 〔行為〕⑤b Apple 登入鈕照 Apple 規範：黑底白字
- ✔ 〔行為〕⑥改壞驗證：訪客不畫、按鈕沒接、直接走刪除、沒有登入方式也畫，都要抓到

### test-acct-scroll-1210.js

- ✔ 〔行為〕①smooth 沒生效（橫向 iPad 驗收時的情況）：補捲把帳號段捲到捲動層頂端
- ✔ 〔行為〕②smooth 有生效：帳號段已在畫面上半部，補捲不動它
- ✔ 〔行為〕③改壞驗證：拿掉補捲，①要被抓到

### test-acct-set-btn-1208.js

- ✔ 〔行為〕a：登入後四顆按鈕都套 btn＋acc-ab（整列寬），刪除帳號多 del（紅框）；CSS 有 #acSet .acc-ab 規則
- ✔ 〔行為〕a：訪客的「還原上一份」也套 btn ghost acc-ab
- ✔ 〔行為〕b＋c：上傳回 500＝記下代碼 500，設定頁顯示、提示帶代碼
- ✔ 〔行為〕b：連不上（fetch 丟錯）＝代碼 0，顯示「連不上伺服器」
- ✔ 〔行為〕b：上次成功比失敗晚＝不顯示失敗那行
- ✔ 〔行為〕c：401＝變回沒登入，提示「登入已過期，請重新登入」；正在同步＝「正在同步，等一下再看」；成功照舊
- ✔ 〔行為〕d：英文字典翻得出新字串
- ✔ 〔行為〕改壞驗證：按鈕換回沒 class、不記失敗代碼，上面的情境要判失敗

### test-acct-title-entry-1210.js

- ✔ 〔行為〕①②③登入、選訪客後，開頭畫面都留著帳號入口，點開就能刪除帳號
- ✔ 〔行為〕④兒童模式、沒有登入方式、選角等畫面不出現
- ✔ 〔行為〕⑤英文字典：入口、剛登入還沒同步那一行（12/10 預覽站英文畫面露出中文）
- ✔ 〔行為〕⑥改壞驗證：選訪客後不放、登入後不放、重畫不放、面板不更新、動畫剛播完開成空面板、不看畫面、不看兒童模式，都要抓到

### test-acct-title-width-1211.js

- ✔ 〔行為〕① 帳號鈕、登入卡跟同一排按鈕一樣寬、一樣間距
- ✔ 〔行為〕② 帳號鈕是放進開頭畫面的 .xqt-b（跟其他按鈕同一個格線）
- ✔ 〔行為〕③ 改壞驗證：改回原本寫法、或拿掉 m.css 的排版，都要抓到

### test-acct-when-en-1209.js

- ✔ 〔行為〕① 英文：en-US 格式（AM／PM、沒有中文），「上次同步」兩行翻得到
- ✔ 〔行為〕② 中文：zh-TW 格式（上午／下午）；③ 沒有時間＝「—」
- ✔ 〔行為〕④ 改壞驗證：acctWhen 換回 toLocaleString()（照系統語言），英文那項要抓到

### test-ai-think.js

- ✔ 〔行為〕快速模式：跟以前一樣 1～1.5 秒，不看局面
- ✔ 〔行為〕開局前 8 手：1～2 秒（像背譜）
- ✔ 〔行為〕只有一兩步可走：1 秒內；回吃剛走過來的子：1.3 秒內
- ✔ 〔行為〕中局：可走步多、能吃的子多、候選差不多好的局面，想得比簡單局面久
- ✔ 〔行為〕低段比較快、高段比較沉穩；最短 0.6 秒、最長 8 秒
- ✔ 〔行為〕60 個固定局面（中局）：思考時間跟可走步數正相關（不再是跟局面無關的固定亂數）
- ✔ 〔原始碼〕電腦落子兩處等待都用 THINKPACE；節奏讀設定 m_cpuPace（預設擬真）；先挑好步再等
- ✔ 〔原始碼〕設定頁開關：電腦下棋節奏（擬真預設／快速）存 cpuPace；震動回饋 haptic 預設開；匿名回報 teleOptIn 預設關

### test-analysis-cases.js

- ✔ 〔行為〕案例庫：至少 24 個、紅黑各半左右、該有的情況都有
- ✔ 〔行為〕r01 紅 炮二平五【正著】：一致性
- ✔ 〔行為〕r02 紅 仕四進五【穩著】：一致性
- ✔ 〔行為〕r03 紅 兵五進一【緩著】：一致性
- ✔ 〔行為〕r04 紅 炮二進七【失著】：一致性
- ✔ 〔行為〕r05 紅 炮五進四【妙著】：一致性
- ✔ 〔行為〕r06 紅 傌二進三【失著】：一致性
- ✔ 〔行為〕r07 紅 俥一平二【敗著】：一致性
- ✔ 〔行為〕r08 紅 炮八進五【敗著】：一致性
- ✔ 〔行為〕r09 紅 俥八進二【緩著】：一致性
- ✔ 〔行為〕r10 紅 炮二平一【失著】：一致性
- ✔ 〔行為〕r11 紅 傌四進三【穩著】：一致性
- ✔ 〔行為〕r12 紅 俥七進五【敗著】：一致性
- ✔ 〔行為〕r13 紅 俥六進五【敗著】：一致性
- ✔ 〔行為〕r14 紅 俥三進一【正著】：一致性
- ✔ 〔行為〕r15 紅 俥三平六【敗著】：一致性
- ✔ 〔行為〕r16 紅 俥三退一【敗著】：一致性
- ✔ 〔行為〕r17 紅 兵一進一【敗著】：一致性
- ✔ 〔行為〕r18 紅 俥八進八【正著】：一致性
- ✔ 〔行為〕b01 黑 馬8進7【正著】：一致性
- ✔ 〔行為〕b02 黑 士6進5【穩著】：一致性
- ✔ 〔行為〕b03 黑 砲2進1【緩著】：一致性
- ✔ 〔行為〕b04 黑 卒3進1【失著】：一致性
- ✔ 〔行為〕b05 黑 卒5進1【敗著】：一致性
- ✔ 〔行為〕b06 黑 砲8進5【敗著】：一致性
- ✔ 〔行為〕b07 黑 馬8進7【失著】：一致性
- ✔ 〔行為〕b08 黑 砲5進4【妙著】：一致性
- ✔ 〔行為〕b09 黑 車9平8【敗著】：一致性
- ✔ 〔行為〕b10 黑 車8進5【緩著】：一致性
- ✔ 〔行為〕b11 黑 車8進1【敗著】：一致性
- ✔ 〔行為〕b12 黑 卒5進1【失著】：一致性
- ✔ 〔行為〕b13 黑 車3進1【正著】：一致性
- ✔ 〔行為〕b14 黑 車3平6【敗著】：一致性
- ✔ 〔行為〕b15 黑 車2進7【妙著】：一致性
- ✔ 〔行為〕b16 黑 車2進1【敗著】：一致性
- ✔ 〔行為〕穩著不講錯過吃子：b10 同一個局面，loss 改成 57（穩著）就不說「白吃對方的相」，71（緩著）才說
- ✔ 〔行為〕lossAbout：loss ≥ 2000（殺棋夾值）一律「差很多」，其他跟 pawnAbout 同一個數字
- ✔ 〔行為〕快照：全部案例的完整文字跟 analysis-cases.snap.md 一樣

### test-android-back-1124.js

- ✔ 〔行為〕〔行為〕BACK_JS：App 裡有上一頁（NAV_D>0）就 history.back() 並回 back；在首頁、沒有 NAV_D、出錯都回 exit 交還系統
- ✔ 〔原始碼〕XQBackHandler：OnBackPressedCallback 先問網頁，只有明確回 back 才算網頁接手；不然暫時關掉自己、交還系統預設，再打開
- ✔ 〔原始碼〕共用版和最新封測變體 mini-26112401 的 MainActivity 都在 super.load() 之後裝 XQBackHandler；變體設定檔雜湊對得上、修正清單有記

### test-android-build.js

- ✔ 〔行為〕讀 APK：項目數、dex 雜湊、assets／資源分組雜湊；簽章區塊大小；不是 ZIP 會丟錯
- ✔ 〔行為〕拿掉簽章區塊：兩把不同金鑰簽的同一個 APK，整檔雜湊不同、拿掉簽章後逐位元相同，而且等於沒簽章的版本
- ✔ 〔行為〕比對會分出：內容不同、只在一邊、檔案時間不同、壓縮方式不同、項目順序不同；v1 簽章檔不算進內容雜湊
- ✔ 〔行為〕Google 服務掃描：dex 字串表有 Lcom/google/android/gms/、項目名稱有 com/google/firebase/ 都會抓到；ListenableFuture（Guava，自由授權）不算
- ✔ 〔行為〕aapt2 badging 解析：套件名、版本、minSdk、targetSdk、權限
- ✔ 〔行為〕連編檢查：每次先清 build（含 node_modules 裡 capacitor 的 build）、編出來一樣就代碼 0；第二次不一樣就代碼 1 並指出哪個檔
- ✔ 〔行為〕連編檢查：不清 build 第二次會撞到上次的記號而失敗（代碼 2，附編譯輸出）；編譯失敗也是代碼 2
- ✔ 〔行為〕建置紀錄：欄位齊、工具版本從專案讀、跨路徑比對寫進 crossChecks、沒有使用者資料夾和暫存路徑、LF 沒有控制字元
- ✔ 〔行為〕指令列 --compare：逐位元相同或只差簽章＝0、內容不同＝1、少給檔案＝2
- ✔ 〔混合〕真的建置紀錄：debug APK 兩次逐位元相同、另一路徑另一把金鑰只差簽章、沒有 Google 服務、targetSdk 36；本機有 APK 就重算雜湊核對
- ✔ 〔原始碼〕工具鏈紀錄：每個下載檔有 SHA-256、來源只有 Adoptium／dl.google.com／services.gradle.org、寫明授權與沒改系統 PATH
- ✔ 〔混合〕android.md 兩份逐字相同、LF；寫的 APK 雜湊、大小跟建置紀錄一致，並列出還沒驗證的事
- ✔ 〔原始碼〕Service Worker 的請求也補隔離標頭：MainActivity 設 ServiceWorkerClient、跟 WebViewClient 共用 addIsolationHeaders，標頭清單只有一份
- ✔ 〔混合〕Service Worker 修法正式採用：建置紀錄是修好後的 APK、修正前那份另存；android.md 寫明驗證結果和截圖，截圖檔都在
- ✔ 〔行為〕重建比對：APK 換金鑰簽（只差簽章區塊）算一致；AAB 的 jar 簽章檔不同、內容一樣算一致；內容不同就不一致
- ✔ 〔行為〕重建只複製會進版本控制的檔：照 .gitignore（含子資料夾的）擋掉 node_modules、www、build、金鑰；不在專案裡留 .git；指紋跟內容走
- ✔ 〔行為〕重建要全新的 --work 資料夾、四個參數都要給；紀錄不寫路徑、LF
- ✔ 〔原始碼〕釘版本與發布設定：JDK 21 檢查、build-tools 35.0.0、Gradle 相依驗證檔、R8、vcsInfo 關、版本號從網站版本算、簽章只從倉庫外的檔讀、金鑰檔被 .gitignore 擋
- ✔ 〔混合〕乾淨環境重建紀錄：全新 Gradle／npm 快取、全新 debug 金鑰、原始碼指紋一致；debug、release APK 拿掉簽章後逐位元相同、AAB 內容相同；版本號照規則；REBUILD.md、android.md 寫的雜湊跟紀錄一致
- ✔ 〔原始碼〕W88（11/24 P0-UPD）：WebView 啟動前先刪舊 Service Worker 註冊（Database、ScriptCache），不刪 CacheStorage；共用版和最新封測變體都有
- ✔ 〔混合〕W88：封測變體的 RETIRE_CACHE_JS 真的只刪 xqlab-app- 程式快取、擋掉 Service Worker 註冊；文件開始注入，頁面載完再補一次（capacitor sync 會蓋掉 appStartPath，遷移頁不會跑）

### test-android-oldwebview.js

- ✔ 〔行為〕原生 App、WebView 太舊（沒有跨來源隔離）：2.5 秒後跳說明，寫明要更新 Android System WebView 或 Chrome、哪些功能還能用、WebView 版本
- ✔ 〔行為〕原生 App、有隔離但沒有 SharedArrayBuffer 也算太舊；引擎的 load／search／prefetch 都直接回那句話（不再叫人關掉重開、不抓引擎檔）
- ✔ 〔行為〕「這個版本不再跳出」：同一個 WebView 版本之後只出一行提示；WebView 版本換了（例如更新到一半）再跳完整說明
- ✔ 〔行為〕畫面上有預載畫面、別的視窗、卡片時先等（每 3 秒看一次），最多等 30 次就照樣跳
- ✔ 〔行為〕隔離正常的原生 App、網頁版（就算沒有隔離）、不是離線版：都不跳、引擎不動
- ✔ 〔行為〕自動重整：網頁版沒有隔離照舊重整（最多兩次）；原生 App 不管有沒有隔離都不重整（隔離靠原生碼，重整也不會好）
- ✔ 〔原始碼〕只改 02-shell.js 那兩小段：判斷用 UA 的 XQQianqiuApp/、說明只在 OFF（離線版）跑；一行程式裡沒有 // 註解

### test-android-roadmap.js

- ✔ 〔行為〕驗證包：假倉庫四步——三步通過、引擎沒有建置紀錄就「略過」並寫原因，代碼 0；紀錄有版本、雜湊、樹雜湊
- ✔ 〔行為〕驗證包：測試失敗、release.json 被改都會讓總結變失敗、代碼 1；CRLF 的倉庫會印 autocrlf 提示
- ✔ 〔行為〕驗證包：指令列——--out 寫 LF 檔、使用者資料夾和倉庫路徑都換成佔位字；--only 只跑指定步驟；不認得的步驟、找不到倉庫代碼 2
- ✔ 〔行為〕驗證包：source/ 樹雜湊——同內容同雜湊、改一個字或改檔名就變
- ✔ 〔行為〕F-Droid 建置設定草稿：欄位齊全、授權 GPL-3.0-or-later、反特性有 NonFreeAssets 和 NonFreeNet、版本號一致
- ✔ 〔行為〕F-Droid 建置設定檢查會抓到：缺授權、tab 縮排、versionCode 超過上限、少了 NonFreeNet、目前版本跟建置區塊不一致
- ✔ 〔行為〕Android 骨架檢查：真的骨架沒有 ✘；假專案放了 google-services、沒關相依資訊區塊、webkit 太舊、有 .so 就會被抓
- ✔ 〔行為〕Android 骨架檢查 native.swclient：沒替 Service Worker 設 ServiceWorkerClient、或隔離標頭寫了兩份都會被抓；正確寫法通過
- ✔ 〔行為〕make-www：只用公開倉庫、不帶 .github 和 source/、native-build.json 不寫時間；check-build 不過就停
- ✔ 〔混合〕android.md、foss.md 兩份逐字相同、LF；路線圖有兩條路、反特性、要決定的事；foss.md 連到 android.md 和驗證紀錄
- ﹣ 略過 〔原始碼〕11/13 0452 驗證紀錄：4 步全過、沒有使用者資料夾路徑或 CR（略過原因：0452 驗證紀錄只在開發者電腦的 opensource-stage/，公開副本沒有）

### test-app-assets-check-1122.js

- ✔ 〔行為〕正常的 .app：清單、首頁必要素材、CDN 清單都對得上 → 結束代碼 0
- ✔ 〔行為〕反測：拿掉一張首頁圖 → ✘、結束代碼 1
- ✔ 〔行為〕反測：包裡的圖是舊版（跟 preload.json 的 SHA-1 對不上）→ 結束代碼 1
- ✔ 〔行為〕反測：清單上的圖片、切塊大檔不在包裡 → 結束代碼 1；只缺 JSON → △、結束代碼 0
- ✔ 〔行為〕反測：包裡的檔跟 CDN 清單不同（大小、SHA-1 各一種）→ 結束代碼 1；CDN 沒列的檔不比
- ✔ 〔行為〕.ipa 也能檢查：正常包 0、拿掉首頁圖 1；壞掉的 .ipa、沒有 public/ 的 .ipa 結束代碼 2；暫存資料夾一律清掉
- ✔ 〔行為〕--gate（送審閘門）：沒核對 CDN 就結束代碼 2；有核對時報告寫 p0img＝pass／fail
- ✔ 〔行為〕壞的輸入：沒有 preload.json → 1；沒有 public/ 或沒給 --app → 2；要核對 CDN 卻缺驗 → 3
- ✔ 〔原始碼〕首頁必要素材跟 Android 共用同一份清單（bundle-home-assets.js），不另抄一份；註解都是 /* */

### test-arena-again-1216.js

- ✔ 〔行為〕輸了按「再挑戰一次」：各段位、青石園、有航行難度，擂主的級數都維持第一盤那一級
- ✔ 〔行為〕對照：舊 1～8 級照原本換算（段位分 0＝舊級 2＝第 4 級；青石園＝舊級 7＝第 16 級）

### test-arena-cpulevel-1216.js

- ✔ 〔行為〕打一盤擂台（青石園第 16 級、唐朝擂主）：練功房選的第 3 級不變，雅間卷軸預設照舊第 3 級
- ✔ 〔行為〕對照：練功房自己選第 9 級的一盤照舊記成 cpuLevel 9；晉級賽不記

### test-art-real-642-1220.js

- ✔ 〔行為〕寫實清單：642 張、四個資料夾的張數對、內容雜湊對（少一筆、多一筆都會紅）
- ✔ 〔行為〕(a) 預設（沒存、存 now）網址一律不變；(b) 存 real：有寫實版的換到 -real、沒有的不換，?v= 照留
- ✔ 〔行為〕各頁組網址的函式：07x2 LM_IMG、07y hbCupSrc／hbGate、07sw scwSrc／scwKey、07f shpPage／shpPxHtml
- ✔ 〔行為〕(c) 寫實圖載不到：先讓 00-util 去 CDN 補抓，CDN 也失敗才換回原圖（補回 ?v=）、記住不再試，頁面自己的 onerror 不會當成原圖壞了
- ✔ 〔行為〕(d)〔原始碼〕m/*.js、src/*.js 組 data/hubmap、lobbymap、shipmap、levels 網址的地方都經過 artReal（漏掉的列出來）
- ✔ 〔行為〕改壞驗證：拿掉一處 artReal、拿掉清單一筆、拿掉錯誤監聽的擋下、scwKey 不認寫實，都要被抓到
- ✔ 〔行為〕渡口上色退圖鏈：同源載不到先等 00-util 的 CDN 補抓，不馬上跳下一張；CDN 也失敗才換下一張
- ✔ 〔行為〕改壞驗證：pcSet 拿掉「先等 CDN」那一段，第一次錯誤就跳下一張，抓得到

### test-asian-rules.js

- ✔ 〔行為〕empty history does not throw
- ✔ 〔行為〕initial position has 44 legal moves
- ✔ 〔行為〕one completed cycle is not enough
- ✔ 〔行為〕red perpetual check loses with auditable cycle
- ✔ 〔行為〕black perpetual check is symmetric
- ✔ 〔行為〕direct chase follows the same knight across squares
- ✔ 〔行為〕nonattacking repetition is a draw
- ✔ 〔行為〕old ck/ch metadata cannot forge a long-chase loss
- ✔ 〔行為〕stale ck=false cannot hide real perpetual check
- ✔ 〔行為〕no-capture limit cannot overwrite perpetual-check loss
- ✔ 〔行為〕different repeated paths request review, not a forced draw/loss
- ✔ 〔行為〕earlier unrelated route does not contaminate latest repeated cycle
- ✔ 〔行為〕load and rebuild regenerate the same verdict
- ✔ 〔行為〕undo removes repetition and redo restores it
- ✔ 〔行為〕breaking the cycle clears pending adjudication
- ✔ 〔行為〕pinned apparent defender cannot be a real root
- ✔ 〔行為〕Asian one-check-one-chase is allowed, unlike the old blended rule
- ✔ 〔行為〕horse/cannon chasing a protected rook is still a direct chase
- ✔ 〔行為〕chasing a genuinely protected knight is allowed
- ✔ 〔行為〕a pawn's own perpetual attack does not become illegal chase
- ✔ 〔行為〕an unprotected crossed pawn can be the chased victim
- ✔ 〔行為〕mutual rook exchange is not a long-chase loss
- ✔ 〔行為〕identical piece types swapping squares are not mistaken for stable identities
- ✔ 〔行為〕perpetual check along different routes still loses (referee 188-192)
- ✔ 〔行為〕different routes with idle moves on one side stay pending
- ✔ 〔行為〕mutual chase goes to review, not an automatic draw or loss
- ✔ 〔行為〕120 plies without a capture is a draw
- ✔ 〔行為〕119 plies without a capture is not yet a draw
- ✔ 〔行為〕no attacking pieces on either side is a draw
- ✔ 〔行為〕stalemate loses for the side with no legal move

### test-askbot-city.js

- ✔ 〔行為〕CITY_ZH 寫「臺北」（不再寫台北），也抽得出 worldWeather
- ✔ 〔行為〕問天氣打「台北」「臺北」「臺北市」都用 Taipei 去查
- ✔ 〔行為〕設定裡選的城市是舊存檔「台北」也查得到；台中照舊
- ✔ 〔原始碼〕設定頁城市選單：舊存檔「台北」對到新的「臺北」選項
- ✔ 〔混合〕問「遊戲大小」「佔多少空間」「容量」→ 回答到「設定 → 關於」看已下載／整包；「小人可以調大小嗎」還是小人那筆

### test-battle-adv-pick-1213.js

- ✔ 〔行為〕① 回合切片：輪紅取走完 2(r−1) 手、輪黑取 2r−1 手，棋譜不夠長的切掉；試的順序從第 25 回合往外
- ✔ 〔行為〕② 子力差：俥9 炮4.5 傌4 仕相2 兵1；子力差超過上限的局面不送評分
- ✔ 〔行為〕③ 評分換成紅方視角：輪黑取負號、殺棋換算、沒有結果回 null
- ✔ 〔行為〕④ 去重：同一盤只收一個、同 FEN 只收一次、同一對局跨書只算一次
- ✔ 〔行為〕⑤ 範圍過濾：−150～+150 含邊界；超出的照紅優、黑優分開統計，換下一個回合再試
- ✔ 〔行為〕⑥ 改壞驗證：把換視角的負號拿掉（輪黑不取負），③ 的判斷要抓到

### test-battle-adv-rear-1213.js

- ✔ 〔行為〕優勢判勝：+600 要連兩次；+590／+610 交錯不算；null 跳過不打斷
- ✔ 〔行為〕優勢判勝：步數 ≤N/2 完勝，超過小勝；mate>0 直接完勝；對方被將死完勝
- ✔ 〔行為〕優勢判勝：走滿 N 步，最後 +200 慘勝、+199 沒拿下；被將死沒拿下
- ✔ 〔行為〕殿後：護送子跟著走、被吃即敗；走到目標格突圍
- ✔ 〔行為〕殿後：+300 連兩次反擊成功；撐滿照最後評分給勝級（−200／−600 邊界）
- ✔ 〔行為〕分數換玩家視角；照難度取步數；太短的陣列取最後一個
- ✔ 〔行為〕改壞驗證：「連兩次」改成一次就算，+590／+610 交錯那一項要抓到

### test-battle-adv-relay-1213.js

- ✔ 〔行為〕優勢判勝：裁判連兩次 +700 → 敵軍潰退、第 2 步＝完勝，出「繼續」
- ✔ 〔行為〕優勢判勝：走滿步數最後只有 +100 → 兩軍相持、這一段重來
- ✔ 〔行為〕殿後：電腦吃掉護送子 → 這一段重來
- ✔ 〔行為〕殿後：撐滿 2 步、最後 −300 → 殿後成功、小勝
- ✔ 〔行為〕殿後：棋盤一直用藍框標出護送子和目標格（走子、選子之後也在）
- ✔ 〔行為〕沒有 watch 的自由段（守城）行為不變：走滿步數＝這一段撐過了
- ✔ 〔行為〕中斷接續：存檔帶判定狀態，接回來照舊
- ✔ 〔行為〕改壞驗證：拿掉「電腦走完也告訴判定」，護送子被吃就抓不到

### test-battle-grade-1213.js

- ✔ 〔行為〕勝級：殘局題邊界（走錯 0／2／3、提示層數 0／1／2、較慢的殺法、卡關提示、提示棋、軍師送的提示）
- ✔ 〔行為〕勝級：守城（俥傌炮兵損失 0／4.5／4.6、提示）與讓子（步數 40／41、損失 9／9.5／18／19）
- ✔ 〔行為〕子力損失：守城只算俥傌炮兵（keep 的仕相、帥不算），讓子從標準局面扣掉讓的子再比
- ✔ 〔行為〕軍令：三種玩法的預設、每一條成立／不成立；速戰只配給解答樹有較慢殺法的殘局題
- ✔ 〔行為〕軍令文字中英文都有；舊印換算（h=1 慘勝、h=0 小勝、有 g 照 g）
- ✔ 〔行為〕battleMarkId：舊印（沒有 g）先只顯示不寫回；重打 g 只升不降、od 取聯集；修為 +15／+5／+10 都只給一次
- ✔ 〔混合〕殘局題：解題頁交進來的紀錄（07c-canju.js XM.mark）→ 勝級、副令寫進存檔；說明列有軍令晶片
- ✔ 〔行為〕守城：jLevel done 從 R.si（relay 每步記的盤面）算俥傌炮兵損失 → 勝級、副令；說明頁軍令有撐幾步
- ✔ 〔行為〕讓子：battleOddsEnd 用 jPending.btrm 和最後盤面、己方步數評級；舊版開的局（沒有 btrm）不評完勝
- ✔ 〔行為〕07u-women.js 包 battleMarkId 以後，回傳值照樣有 g、od
- ✔ 〔行為〕改壞驗證：g 改成照最新一次寫（不取最大），「只升不降」要抓到；原版是對照組

### test-bgm-ios-resume-1129.js

- ✔ 〔行為〕iPhone、iPad：切回來後第一次點選，播放器顯示在播也要重建，並記下原本的位置
- ✔ 〔行為〕其他平台：在播就不重建（不多中斷一次）；停著才重建
- ✔ 〔行為〕沒從背景回來（wake＝0）的點選，iOS 也不重建
- ✔ 〔行為〕bgmSync 會把重建的播放器移到原本的位置（BGM.at）

### test-bh-drift-raid-1115.js

- ✔ 〔行為〕〔行為〕急襲還沒開（沒破第 1 關）、或要先下練習賽：不接手，照舊開選關
- ✔ 〔行為〕〔行為〕急襲已開：直接開一場；招式＝學會的全部（11/16 開發者「已經沒有這個限制 請拿掉」：不限 4 招、存的那份不管；有隊伍時是全隊已學會的）
- ✔ 〔行為〕〔行為〕開急襲時出錯：回 false，讓偏航退回選關，不會卡住
- ✔ 〔行為〕〔行為〕偏航（cover 不是 false、有目的站）而且急襲接手：不開選關
- ✔ 〔行為〕〔行為〕偏航但急襲沒接手：照舊開選關
- ✔ 〔行為〕〔行為〕不是偏航（cover＝false，例如開發者測試入口）或沒有目的站：直接開選關，不問急襲
- ✔ 〔行為〕〔行為〕定軌力用完：兩邊都不開，星槎照航線停靠；沒有 bhtdRaidDrift 的舊組合照舊開選關
- ✔ 〔原始碼〕偏航視窗：急襲已開時說明與按鈕換成急襲、按了直接開打（不再多一張星樞棋局說明）；還沒開的人文案照舊

### test-bh-loading-1117.js

- ✔ 〔待分類〕〔純判斷〕bhLdDone：棋盤出來（3D 建好或平面）、新視窗、換到別頁、25 秒到才收
- ✔ 〔待分類〕〔行為〕接受急襲：載入畫面馬上出現，換頁、載 3D 這 8 秒都在，星盤建好才淡掉
- ✔ 〔待分類〕〔行為〕這盤用平面棋盤：棋盤框一出來就收
- ✔ 〔待分類〕〔行為〕沒開成局：被鎖擋下（沒寫新的 bhRet）馬上收；不偏航直接開選關也收
- ✔ 〔待分類〕〔行為〕跳出新視窗就收、25 秒到了也收、3 秒後點一下能先收
- ✔ 〔待分類〕〔原始碼〕樣式照 09b 等待畫面（米色底、墨點）；不擋預載的等待畫面（#pgate 9998 在上面）

### test-bh-sg-bgm-1116.js

- ✔ 〔待分類〕〔行為〕照關卡分：序章與易＝星門微瀾、中＝雲河圍陣、難組或難度「難」＝樞影逼城
- ✔ 〔待分類〕〔行為〕偏航急襲（sessionStorage bhDrift）：墨潮湧兵與雲河圍陣輪播（同一個陣列，不會每步重設）
- ✔ 〔待分類〕〔行為〕危急切將星懸命：被將軍或帥的體力不到三成；至少放 35 秒、解除後再等 10 秒才切回
- ✔ 〔待分類〕〔行為〕結算放舊的 bh_5（end）；不是星門圍城的局交回原本的規則
- ✔ 〔待分類〕〔原始碼〕接點：bhMusTick 先跳過序局再問 bhSgMus；偏航視窗 bh_1、序局照舊；偏航記號在 sg2Drift 設、選關出戰清掉
- ﹣ 略過 〔待分類〕配樂檔 bh_6～10 與新曲名都在（配樂只放 CDN）（略過原因：沒有 data/bgm/blackhole 配樂與新曲名（只放 CDN，公開副本沒有））

### test-bh-sg-bgm-1117b.js

- ✔ 〔待分類〕〔N-3〕上一盤切到危急曲、沒放滿 35 秒就開另一盤：新的一盤第一下就是關卡曲
- ✔ 〔待分類〕〔照舊〕同一盤裡危急曲至少 35 秒、解除後再等 10 秒

### test-bhfx.js

- ✔ 〔待分類〕① 隕星碎：開局打價值最高、最靠左的俥；第二階段 3×3 只算盤內，化墨的是範圍內的紅子
- ✔ 〔待分類〕① 隕星碎：帥不在移除範圍；只打俥炮傌（同價挑最往前的），沒有大子就不放
- ✔ 〔待分類〕① 虛空鎖：過河子最往前的先鎖，第一階段 2 顆、第二階段 4 顆；步步為營護住的那格不鎖；沒有過河子＝null
- ✔ 〔待分類〕① 星河震：河界（第 4、5 列）上的子都標出來，分紅黑
- ✔ 〔待分類〕① 招名、魔王站位（將位往黑方底線退 .45 格）
- ✔ 〔待分類〕② 魔王只在黑洞局＋開發者模式＋測試台開關都開時上場；其他時候不給 park3d bhBoss
- ✔ 〔待分類〕② 特效還沒建（平面棋盤、沒有 3D）時 bhfxPlay 回 false；bhfxSync 沒有園子也不出錯
- ✔ 〔待分類〕③ 接線：m.html include、bhParkEx 疊 bhfxParkEx、bhTick 叫 bhfxSync
- ✔ 〔待分類〕③ park3d：fxApi 交出場景、鏡頭、格子座標（翻盤也對）、棋子、星盤、倒影群組、掛勾；三次繪製前都叫掛勾；太虛星尊只藏黑將外觀
- ✔ 〔待分類〕③ park3d gntTxHide：藏起來的子物件記下來，關掉時只放回藏過的那些
- ✔ 〔待分類〕③ bossfx3d：新 api（bossAt 跟著黑將、bossTurn、caoBase、poke）；倒影那一次不重新擺位
- ✔ 〔待分類〕③ 開發者測試台：三招按鈕、第二階段、魔王在場開關，重設會清掉
- ﹣ 略過 〔待分類〕④ 載入量：一般首頁不載 bossfx3d.js、不預載 data/bhtd；素材都放在 art/bhtd（build-site 複製到 data/bhtd）（略過原因：要讀只在開發者電腦的素材 art/bhtd（魔王模型、特效圖只放 CDN；公開副本沒有，開發者電腦上照跑））
- ✔ 〔待分類〕⑤ 序局示威目標：只落在空格、kill 一定是空的；序局盤面挑河界中央（周圍 3×3 一顆子都沒有）
- ✔ 〔待分類〕⑤ 序局示威目標：找不到完全空的地方，退而求其次是周圍沒有紅子；再不行任何空格；整盤滿了＝null
- ✔ 〔待分類〕⑤ 戰鬥演出設定：完整／簡化／關閉，不認得的當完整
- ✔ 〔待分類〕⑥ 系統「減少動態效果」（開發者 11/14）：完整當成簡化（跳過草書），簡化、關閉照設定
- ✔ 〔待分類〕⑥ 保險：魔王被收掉或 25 秒還沒播完，bhfxPlay 照樣回來（11/14 實測：中途離開對局，序局示威卡住、狀態條一直藏著）
- ✔ 〔待分類〕⑥ 魔王模型載不到（離線、CDN 掛了）：不給 bhBoss，黑將外觀放回來、序局照原本的樣子
- ✔ 〔待分類〕⑥ 手機橫向滿版示威期間藏上方狀態條（開發者 11/14），播完不管怎樣都放回來
- ✔ 〔待分類〕⑤ 序局一定有魔王（不用開發者模式）；ex.bhBoss 帶魔王高度給絕殺動畫
- ✔ 〔待分類〕⑤ 點盤面跳過：捕獲階段攔下那一下（不傳到棋盤選子），只攔一次
- ✔ 〔待分類〕⑤ 接線：序局開場鏡頭讓位給示威、邀局時先下載魔王；bhfxPlay 照設定、點盤面跳過；示威播完轉回原角度
- ✔ 〔待分類〕⑤ 將死：魔王跟著黑將的縮放消融、黑將藏起來魔王也消失；星盤環和茶霧照魔王高度

### test-bhmate.js

- ✔ 〔原始碼〕park3d 對外有 mateFx，出錯也會叫 done（結果視窗不會卡住）
- ✔ 〔原始碼〕吃子分鏡照 ChatGPT 141：將死那一步亮相 0.6 秒、物件 1.35 倍、命中停格 0.2 秒
- ✔ 〔原始碼〕命中照真正撞到的時間觸發（cineHit 在 impact 裡）
- ✔ 〔原始碼〕紅方吃子：被吃的星樞棋兵也吸進黑洞
- ✔ 〔原始碼〕絕殺等吃子播完才開始（CAPBUSY）
- ✔ 〔原始碼〕減少動態：不運鏡、不震、不閃
- ✔ 〔原始碼〕黑洞局將死改走 bhMateFx，3D 沒開才放通用 killFx
- ✔ 〔原始碼〕序局化茶、一般黑洞局化星砂

### test-bhtd-combo.js

- ✔ 〔待分類〕comboOf：奇謀連擊 ×2 多扣 2、回 10 靈；11/16 取消陣眼子：沒有陣眼貫穿（eye＋pj 不再多扣）
- ✔ 〔待分類〕comboOf：單次扣元氣上限 12 照舊；原本就 13（12＋破甲）的不會因為連擊變少
- ✔ 〔待分類〕chkDmg：連兩回合將軍起 5 → 7；中斷一回合就回到 5
- ✔ 〔待分類〕奇謀連擊（接 move／cast）：雷借花放煙火震懾定住卒，同回合俥吃掉它＝多扣 2、回 10 靈（擒子本身 +10，共 +20）
- ✔ 〔待分類〕奇謀連擊：要同一回合；放招標記後隔一回合才吃＝沒有連擊
- ✔ 〔待分類〕11/16 取消陣眼子（接 move）：齊轍的俥（原本的陣眼子）吃掉破甲的卒＝只有破甲 1，沒有 ×1.5、沒有陣眼貫穿
- ✔ 〔待分類〕弱吃強、連續擒子：事件帶棋種（演出用），兵吃俥標 weak；連兩回合擒子 streak＝2
- ✔ 〔待分類〕連環逼宮（接 move）：俥連兩回合將軍，第二次扣 7；中間停一回合沒將軍，再將軍回到 5
- ✔ 〔待分類〕舊盤（沒有連擊欄位）讀進來照樣能走：tdFix 補上 cmb／ckR／capR／capN

### test-bhtd-r2.js

- ✔ 〔待分類〕天賦樹：7 節點、4 層、花費 20／20／35／35／40／40／50＝240；名稱照開發者選定
- ✔ 〔待分類〕天賦樹：上一層至少一個才能點下一層；星塵不夠不能點；點過不能再點；不合法的存檔自動拿掉
- ✔ 〔待分類〕天賦樹：全部重置星塵全退（免費、可以重複）；全點亮剛好 240
- ✔ 〔待分類〕星火初燃：開局靈力 +10（照樣不超過上限）；厚土固元：元氣上限 +8、開局滿；練習賽不帶天賦
- ✔ 〔待分類〕天賦不動盤面：點亮全部天賦，開局、星門波次（16 子）、合法走法都一樣
- ✔ 〔待分類〕鋒芒畢露：以弱克強再回 10 靈（一般擒子不加）；記在 fmR（每回合 1 次）
- ✔ 〔待分類〕星陣護體（11/16 取消陣眼子後改）：第一顆己子被擒時回 20 靈（受上限）、只觸發一次；沒天賦什麼都不發生（不歸零、不停招）
- ✔ 〔待分類〕奇謀連鎖：奇謀連擊再多扣 2（共多 4），單次上限 12 照舊；沒有奇謀連擊不加
- ✔ 〔待分類〕赤焰火網：招式打過的破甲多留到下一回合結束（共 2 回合）；沒天賦打一次就消失
- ✔ 〔待分類〕七星共鳴（固定、不隨機）：每 2 顆過河的己方子回合結束回 1 元氣，每回合最多 +2；1 顆不回
- ✔ 〔待分類〕三星：★1 過關、★2 被擒不超過 2 顆（11/16 取消陣眼子，原本陣眼子沒被吃）、★3 在 r3 回合內；輸了全灰；每關都有 r3
- ✔ 〔待分類〕星塵：主線照星數 3／4／6、守關 +4、首通 +10、第一次三星 +8；急襲 6／8／10；輸了 0
- ✔ 〔待分類〕差一點：多幾回合、被擒超過 2 顆（11/16 取消陣眼子，k 從 eye 改 lost）、兩個都差、輸了；額外星塵＝拿滿三星多拿的
- ✔ 〔待分類〕標題與評語：大勝（≥35 且三星）、險勝（10～34）、慘勝（1～9）、落敗；落敗不用化墨退場；慘勝那句照審查改
- ✔ 〔待分類〕七星「再來一場」：七位各一句（照開發者給的原句）
- ✔ 〔待分類〕急襲模板：10～15 組，每組過開局合法檢查（只減子不加子、不照面、沒人被將、兵卒位置合法、雙方 9～11 子、紅方七種子都有）
- ✔ 〔待分類〕急襲檢查器會抓錯：照面、開局將軍、兵卒站錯、多一顆車、星門落點不合法
- ✔ 〔待分類〕急襲不是一開局就必輸／必贏（規則檢查：沒有一步殺、紅方不會怎麼走都被一步殺、沒有白吃大子、子力差 ≤ 8）
- ✔ 〔待分類〕急襲開局：四種星門變化都開得起來；星樞元氣 25、推算步數照前段關卡、td.lv＝0、td.rd 記模板與變化；跑 12 回合星門照常落、局面都合法
- ✔ 〔待分類〕急襲 raidLv：星門變化會換位置（鏡像／換一道門），落點都在黑方半場、站得住
- ✔ 〔待分類〕〔原始碼〕存檔鍵 bhtdDust（排在 bhtd 前面，其他測試要的順序不動）；急襲不給修為；定軌力入口鎖；結果視窗兩顆鈕
- ✔ 〔待分類〕〔原始碼〕07bht 沒有 CR、控制字元、長行 // 註解；新的全域名稱沒跟別的模組撞名；英文字典有新字

### test-bhtd-rules.js

- ✔ 〔待分類〕七星數值：初始（ChatGPT 版）、Lv100、成長曲線 G(1)=0、G(100)=1
- ✔ 〔待分類〕星樞推算步數：第 1 關 1 步 → 第 6 關 2 步、第 36 關 8 步；難度 −2／0／+1／+2／+3，最少 1、最多 10；同步數失誤率逐關遞減
- ✔ 〔待分類〕擒子扣元氣＝基礎×吃子者倍率×攻擊倍率（11/16 取消陣眼子：沒有 ×1.5），四捨五入、單次最多 12，破甲多 1
- ✔ 〔待分類〕開局（第 151 題座標）：第 1 關將、雙士、5 卒原位；每關開局＋星門＝16 子；敵方元氣 28→52；第 5 關星樞半血滿靈
- ✔ 〔待分類〕開局合法檢查器：6 關全過；抓得到象站錯（ChatGPT 原稿雙象 3/8、7/8）、子數超過、開局將軍、跟紅子重疊
- ✔ 〔待分類〕星門波次：第 1 關第 5 回合結束落下 1 子、P.ed 記下，tdRebuild 重放跟現場一樣；下一波重新預告
- ✔ 〔待分類〕星門被紅子堵住：延一回合（最多 2 次），之後改落別格
- ✔ 〔待分類〕過河扣 1、九宮星核多扣 2（雙方都算）；被將軍扣 5；護盾整次抵消
- ✔ 〔待分類〕炮架火網：紅炮隔一子瞄到的黑子標破甲，吃它多扣 1
- ✔ 〔待分類〕招式：一劍破甲移除卒、耗 40 靈；一回合一招；靈力不夠；帥將不能選
- ✔ 〔待分類〕11/16 取消陣眼子：本命子（步越溪的中兵）吃子沒有 ×1.5；它被吃＝靈力不歸零、招式不停
- ✔ 〔待分類〕定身：煙火震懾的那顆子，星樞這一步不能走（searchmoves），敵方沒別步時照常走
- ✔ 〔待分類〕小盾、護盾、仕角守門、回營、神行百里換完要合法、回元氣乘（元氣上限÷50）
- ✔ 〔待分類〕勝負：星樞元氣歸零＝贏；我方歸零＝輸；同時歸零走棋方贏
- ✔ 〔待分類〕星樞失誤：照失誤率在差距 margin 內的其他候選裡挑；沒失誤＝最佳著
- ✔ 〔待分類〕招式資料表：七位各 5 招（Lv 1、6、12、17、23），第 1 招都有草書圖、不重名
- ✔ 〔待分類〕整合：local.js＋BHTD——開局帶 td、星樞照推算步數回應、第 5 回合星門落子、放招不佔走棋、不能悔棋、重新載入盤面一樣
- ✔ 〔待分類〕星樞棋兵招：先預告一回合再發動、一回合最多 1 招；守關「引力撕裂」扣 5；卒海過河最多扣 2／3；殘卒反星
- ✔ 〔待分類〕星碎格：踩上去扣自己 3 元氣（敵我都算）
- ✔ 〔待分類〕星樞性格：搶過河／愛吃子在差不多好的候選裡挑合性格的；沒有性格＝最佳著
- ✔ 〔待分類〕靈力：每回合回 spRegen（Lv1＝10）、擒子再 +10（開發者 11/13；11/14 晚 ×10）；不超過上限；陣眼被擒封靈的下一回合不加
- ✔ 〔待分類〕td v3：舊存檔（v2）讀進來補新欄位
- ✔ 〔待分類〕九宮守心：帥在九宮正中心才能放；之後 3 回合每回合結束回 4；帥離開正中心就停
- ✔ 〔待分類〕仕角守門：仕斜角的空點變守門點，黑子走進去下回合定身（不在 searchmoves）；2 回合後失效
- ✔ 〔待分類〕銅鎖止步：鎖住的子下回合走了 → 定身 2 回合；沒走就沒事
- ✔ 〔待分類〕近侍護帥：開局仕不在帥斜角不能放；帥進九宮正中、兩仕在斜角 → 護盾 +2
- ✔ 〔待分類〕盾陣回靈：這回合被扣不到 4 不能放；被扣 9 → 得 20 靈力；被扣的元氣記在 rf.dmg
- ✔ 〔待分類〕跑腿賺錢：元氣滿也能放；3 回合內兵往前走 1 步回 4（最多 3 次），第 4 次不回
- ✔ 〔待分類〕直路衝鋒：上一步要是俥；扣「格數×2」乘攻擊倍率，最多 10
- ✔ 〔待分類〕認轍尋路：標出下一步擒得到俥的敵子；紅方走下一步標記就清掉
- ✔ 〔待分類〕青玉護棚：2 回合內敵子過河不扣、九宮星核那 2 照扣；第 3 回合照扣
- ✔ 〔待分類〕象眼迷煙：那顆子 2 回合內吃子的步不在 searchmoves、其他步還在；只剩吃子步時照常
- ✔ 〔待分類〕渡口清茶：這回合己方擒過子不能放；下一步沒擒子就可以
- ✔ 〔待分類〕雙燕斜護：結對的一顆被擒，另一顆下一次被擒不扣元氣
- ✔ 〔待分類〕隔子星花：炮隔一子打目標扣 8；炮架也是敵子再扣它 4
- ✔ 〔待分類〕煙幕護耳：下回合黑方吃那顆子的步被拿掉；只剩那一步時照常
- ✔ 〔待分類〕拐彎避風：上一步走傌 → 護盾 +1；上一步走別的不能放
- ✔ 〔待分類〕驛鈴回氣：回 6；之後回營復活時再回 10（只一次）
- ✔ 〔待分類〕馬腿解圍：蹩住傌腿的己方子瞬移到己方半場左右或後方最近的合法空位（不往前），傌那個方向的日字步變合法
- ✔ 〔待分類〕馬腿解圍（開發者 11/13）：只能往前才挪得開的子不能選；都沒有就不能放
- ✔ 〔待分類〕說明對齊定稿（11/13）：當票回春、勇往直前、步步為營、火網標記
- ✔ 〔待分類〕殘卒反星（去重定稿）：點名的卒吃子扣的跟平常一樣；只點名紅方吃得到的卒（咬得到紅子但吃不到的不點）
- ✔ 〔待分類〕防禦曲線：七人 Lv1／Lv100 照常數表；跟攻擊同一條 G(L)；隨修為變硬（越來越小）；鐵連城每一級都最硬；天賦倍率是除
- ✔ 〔待分類〕defDmg：原本扣的 × 防禦，四捨五入、至少扣 1、單次最多 12；0 還是 0；防禦不合法當 ×1
- ✔ 〔待分類〕防禦只套我方被擒子：卒吃俥原本 10 → 鐵連城 Lv100 扣 7、步越溪 Lv1 扣 10；開局 td.me.def 照 stats
- ✔ 〔待分類〕防禦只套我方被將軍：5 × 防禦（鐵連城 Lv100 → 4、步越溪 Lv1 → 5）；免將照樣先擋
- ✔ 〔待分類〕防禦也套星樞三招（開發者 11/14 選 B）：引力撕裂 5、卒海過河、殘卒反星都乘防禦（至少 1）；預估跟實際一樣；護盾照樣整次抵消；說明看得出防禦可減少
- ✔ 〔待分類〕防禦不套的：過河、九宮星核、星碎格照原本扣；星樞那邊（擒子、將軍）也不套
- ✔ 〔待分類〕防禦與護盾的順序：先乘防禦（至少 1）→ 再扣小盾 → 最後護盾整次抵消；雙燕斜護照樣全擋
- ✔ 〔待分類〕防禦：舊盤沒有 def 由 tdFix 照角色與修為補；天賦厚土固元只加元氣上限、不動防禦；單次上限 12 照舊
- ✔ 〔待分類〕畫面數值（開發者 11/14）：攻擊力＝四捨五入(倍率×100)、防禦力＝四捨五入(100÷倍率)，100 為基準越大越強；選關卡片與塔防 HUD 用這兩個函式、不再顯示倍數
- ✔ 〔待分類〕靈力上限：七人 Lv1／Lv100 與成長型照表；平均＝G、早熟＝√G、晚熟＝((L−1)/99)^1.8；整數、不會變少；轉折點
- ✔ 〔待分類〕靈力上限 × 招式：每一招在解鎖那個修為都放得出來（耗靈 ≤ 上限）；步越溪 Lv1 只有 40 也放得出前幾招；星芒換的開局靈力最多補到上限
- ✔ 〔待分類〕每回合回靈 spRegen：Lv1 都是 10；Lv100 照成長型（早熟／平均 18、步越溪晚熟 20、齊轍 15、鐵連城 12）；同一條 spCurve、四捨五入、不會變少
- ✔ 〔待分類〕靈力 ×10：七星 35 招、星樞三招耗靈都是 10 的倍數；擒子 +10、星樞吃子 +10、星樞上限 50、第 5／6 關星樞開局 50／30；揚州快步 −20（最少 10）；盾陣回靈每 4 點得 10
- ✔ 〔待分類〕舊盤（1106 以前存的，沒有 spk）：靈力、上限、星樞靈力、折扣自動 ×10，補上每回合回靈；新盤不會再乘一次
- ✔ 〔待分類〕〔原始碼〕畫面：塔防頂部靈力＝藍條＋數字（不再一顆一顆圓點）、星樞也是細條＋數字；招式鈕寫「N 靈」；選關卡片有靈力上限與每回合回靈；星芒換靈力的提示

### test-bhtd-select-1116.js

- ✔ 〔原始碼〕找得到選關視窗那一段
- ✔ 〔原始碼〕由上到下：主卡 → 關卡 → 其他玩法 → 出戰設定（收起來）；底下只剩「之後再來」
- ✔ 〔原始碼〕主卡：一打開就是要打的那一關與出戰鈕；選別的關、選急襲，主卡跟著換
- ✔ 〔原始碼〕關卡是小格（手機一列三格）：關號＋星數；讀屏照舊念完整的關名、狀態與數值；鎖住的關照舊擋
- ✔ 〔原始碼〕其他玩法四張：星門圍城、車輪戰（進各自的畫面）、星淵急襲（換成要打的那一場）、練習賽
- ✔ 〔行為〕〔行為〕觀星臺的黑洞車輪戰不再是「星軌未通」：點了直接開車輪戰；定軌力用完先擋；還沒做的兩個照舊未通

### test-bhtd-view-1115.js

- ✔ 〔原始碼〕找得到 bhtdView；三種視角的名字與說明沒有變
- ✔ 〔行為〕〔行為〕新玩家（沒存過視角）＝全局俯視
- ✔ 〔行為〕〔行為〕之前記成臨陣斜角的：重設回全局俯視一次
- ✔ 〔行為〕〔行為〕重設過之後自己再選臨陣斜角：照舊記住，不會又被改回去
- ✔ 〔行為〕〔行為〕選純淨平面的不動；存到怪值時當成全局俯視
- ✔ 〔行為〕〔行為〕存檔壞掉（讀寫丟例外）也回全局俯視，不會讓對局頁壞掉

### test-bhtl.js

- ✔ 〔待分類〕練習賽開局：專用 FEN、紅方七種子各至少一顆（11/16 取消陣眼子，EYE0 拿掉）、合法（沒人被將、不照面、紅方有步）；設定照規劃
- ✔ 〔待分類〕劇本 齊轍：Lv 1／6／12／17／23／30／60／100 每一步都對、將軍打光
- ✔ 〔待分類〕劇本 田飛燕：Lv 1／6／12／17／23／30／60／100 每一步都對、將軍打光
- ✔ 〔待分類〕劇本 雷借花：Lv 1／6／12／17／23／30／60／100 每一步都對、將軍打光
- ✔ 〔待分類〕劇本 駱躍梅：Lv 1／6／12／17／23／30／60／100 每一步都對、將軍打光
- ✔ 〔待分類〕劇本 沈方庭：Lv 1／6／12／17／23／30／60／100 每一步都對、將軍打光
- ✔ 〔待分類〕劇本 鐵連城：Lv 1／6／12／17／23／30／60／100 每一步都對、將軍打光
- ✔ 〔待分類〕劇本 步越溪：Lv 1／6／12／17／23／30／60／100 每一步都對、將軍打光
- ✔ 〔待分類〕目標表：TL.tg 每一格都在那一招當下的候選裡（只亮教學指定的格也一定點得到）
- ✔ 〔待分類〕練習賽不影響星域一 6 關：LV 6 關、lvCheck 全過、startFen 照舊有 16 子規劃
- ✔ 〔待分類〕第一次才邀請：沒練過、沒跳過、塔防沒輸贏＝邀請；練過、跳過、玩過 v0.1 都不邀請
- ✔ 〔待分類〕步驟從盤面算、說明看過才往下；走錯不送出（第 2 次給黃框）；放招、選目標只准教學那一步；11/16 取消陣眼子：t4 問答拿掉，放完招直接 t5
- ✔ 〔待分類〕平面棋盤與提示靜音：只有練習賽那一盤用平面；沒有泡泡、不在練習時不靜音
- ✔ 〔待分類〕不是練習賽：鎖步、放招、目標都不管；進階提示每種只跳一次、練習賽裡不跳
- ✔ 〔待分類〕結果視窗：贏了三個鈕（開始第 1 關、再練一次、回航）；跳過練習＝直接開關卡卡片
- ✔ 〔待分類〕〔原始碼〕接線：include 順序、存檔鍵、黑洞結束、結果視窗、08b 鎖步、關卡卡片、HUD 標題
- ✔ 〔待分類〕〔原始碼〕前綴 bhtl／BHTL 沒跟別的模組撞名；長行沒有 // 註解
- ✔ 〔待分類〕英文介面：練習賽的旁白、按鈕、提示都翻得出英文

### test-bhx-allstars-1116.js

- ✔ 〔待分類〕park3d：ex.allStars 打開時 gntWood 一律 false；每次 draw 照這一盤的 ex 重設
- ✔ 〔待分類〕07bh：序局（bh:xu）的 bhParkEx 帶 allStars；序局擺法紅方七種子都在
- ✔ 〔待分類〕序局還沒打完：bhxLocked 只在 bh:xu、沒有結果時成立
- ✔ 〔待分類〕08b：序局鎖住時沒有返回鈕、沒有新局／認輸／擺盤、等級牌不開新局選單、頂欄沒有全站地圖；打完重畫頂欄

### test-bhx-exit-stuck-1204.js

- ✔ 〔行為〕bhxInvWatch：邀局卡不見就重開；按了入局 12 秒沒進場、沒有別的視窗才重開；已在對局頁拿掉底幕；底幕沒了、視窗排隊中都不動
- ✔ 〔行為〕邀局卡開著時換頁（返回鍵）把它拿掉：0.5 秒內重開一張，不會永遠只剩黑洞底幕
- ✔ 〔行為〕視窗排隊中（MODAL_HOLD）時不重開；排隊結束、邀局卡還是不見才重開
- ✔ 〔行為〕按了入局但 jStart 讀不到對局（假的 jStart 不叫 go，像 /play/state 失敗）：12 秒後重開邀局卡＋提示；再按一次成功就進場
- ✔ 〔行為〕jStart 跳出別的視窗在問（繼續那一盤／放棄）：不疊邀局卡；玩家去了那一盤（別的對局頁）就拿掉底幕
- ✔ 〔行為〕底幕正常拿掉後看門計時器就停（不會一直跑）

### test-bhx-hold-1116.js

- ✔ 〔待分類〕序局鎖著：上一頁按幾次都留在這盤（網址不變、不換頁）；打完拿掉墊層，上一頁照常
- ✔ 〔待分類〕卡片疊在上面：返回照樣關卡片、不重墊；別的頁、沒鎖都不墊
- ✔ 〔待分類〕右上頭像：序局鎖著點了沒反應（#meChip、#dglLoc），其他按鈕不管；打完恢復
- ✔ 〔待分類〕08b 每次重畫都問 bhxHold(bhxLocked(st))；07bh 不碰 hashchange／02-shell

### test-bhx-pad-turn-1128.js

- ✔ 〔行為〕bhxTurnPos：搖桿出來時，標籤下緣放在搖桿上緣上面 8px（Android 12 量到搖桿上緣 593、視窗高 751 → bottom 166px），不再壓住 ▲
- ✔ 〔行為〕bhxTurnPos：搖桿收起就拿掉 .up、bottom 還原；量不到（高 0、假 DOM）就照舊用 .up 的 150px
- ✔ 〔行為〕bhxFullSync 用 bhxTurnPos 擺標籤，並在搖桿 style 變的時候重擺（MutationObserver），不等下一次同步
- ✔ 〔行為〕英文字典：十字鍵的「落子」用短字 Move（54×44 圓鈕放得下），提示三句都有英文；放在內建字典（外掛字典蓋不過）

### test-bhx-refit-1118.js

- ✔ 〔待分類〕park3d：每 60 格的版面檢查在黑洞滿版時以可用高度為準（不會週期性重跑 fit）

### test-bhx-resume-1116.js

- ✔ 〔待分類〕開新旅程到一半重新載入（電影途中、邀局卡）：蓋黑洞底、接回邀局卡（不重播電影）
- ✔ 〔待分類〕正在下序局時重新載入：不接回（對局頁自己接）；序局下完還沒建旅程：接「星盤暫合」
- ✔ 〔待分類〕已落地（bhxLand）、沒在開新旅程：不接回；05b saveBoot 只在不是 xqPrologue（journeyStart 重開）的路上問 bhxResume

### test-bhx-skip-1116.js

- ✔ 〔待分類〕開新旅程、按「略過」跳過序章電影（bhxPick 沒記）：照樣建新旅程（齊轍、存進選的那一格），不走舊旅程的序幕
- ✔ 〔待分類〕減少動態（走 bhxPages）一樣建新旅程；空白格（還沒有旅程）也一樣
- ✔ 〔待分類〕序局把 3D 打開（bhxGo 記下原本的 park3d），循著茶香時還原：沒設過＝回到預設（新手平面）、平面、3D 各回原樣；沒打完再開一次不覆蓋
- ✔ 〔待分類〕沒略過（電影裡記了 bhxPick）照舊；舊玩家只看序章（bhXuOld）、沒開新旅程都不建、不記角色

### test-blind-new-game-1217.js

- ✔ 〔行為〕盲棋下完按「＋ 新局」：直接同一級再開一盤盲棋，不跳練功房選單
- ✔ 〔行為〕盲棋下到一半按「＋ 新局」：先確認，確認後開的還是盲棋
- ✔ 〔行為〕不是盲棋照舊走練功房選單
- ✔ 〔行為〕改壞驗證：拿掉盲棋那兩行，盲棋按新局就跳練功房選單、沒開盲棋

### test-blitz.js

- ✔ 〔行為〕預走落點包含所有真正合法的步（60 個固定局面＋開局，紅黑兩方每顆子），而且不會落在自己的子上
- ✔ 〔行為〕預走落點：車不被對方的子擋（對方可能讓開）、被自己的子擋；炮可以隔自己的子；象不過河；帥不出九宮；兵過河才能橫走
- ✔ 〔行為〕電腦思考中排預走 → 電腦落子 → 預走自動走出（不用再點）；排著的時候有標記、狀態列寫「已預走」、有震動和螢幕報讀提示
- ✔ 〔行為〕預走被擋住（電腦把子走到路線上）：自動取消、輕提示一句、不會亂走，輪到你自己下
- ✔ 〔行為〕預走的那顆子被電腦吃掉：取消並說明
- ✔ 〔行為〕取消：排好後點空白＝取消；點自己另一顆子＝取消並改選；選了子再點同一顆＝不選
- ✔ 〔行為〕悔棋（步數變少）清掉預走；換到另一盤不會走進另一盤，回來也不會亂走
- ✔ 〔行為〕輪到你那一刻畫面正忙（上一個請求還沒回來）：25 毫秒後重試，忙完就走出
- ✔ 〔行為〕預走開關關掉（store premove＝false）、或畫面指定不開預走（ex.flat＝false）：電腦思考時點棋盤照舊沒反應（3D 園子第 13 輪起可以排，見 test-premove-online3d.js）
- ✔ 〔行為〕量測：400 回合隨機對局，每回合都有結果（走出／不合法取消／被吃取消），走出的從電腦落子到套上盤面都在 50 毫秒內
- ✔ 〔行為〕pmvPaint：預走畫起點、落點兩個虛線框（落點淡淡塗色）、半透明虛線箭頭、「預」字小牌；對方剛走那步是灰色虛線；沒有預走什麼都不畫
- ✔ 〔行為〕設定開關：勾 blitzSw 存 blitz、html 加 blz 樣式、提示；勾掉 premoveSw 存 premove＝false 並清掉排著的預走
- ✔ 〔行為〕01-board 特效在 vm 實跑：一般時開局名稱、將軍印章、開局特效、吃子水墨照常（長度照原本）；快棋時一個畫面元素都不建
- ✔ 〔行為〕電腦節奏：快棋模式打開時 cpuPace() 一律「快速」（不管設定頁選擬真）；關掉照設定；快速＝1～1.5 秒
- ✔ 〔混合〕blzTab 的一般／快棋毫秒數跟原始碼一致（01-board 的 transition、08b 的 MODAL_HOLD、m.css 的結果視窗）
- ✔ 〔原始碼〕08b、01-board、local.js、m.html 的掛勾都在，而且都用 typeof 保護
- ✔ 〔原始碼〕blitz.md 兩份逐字一樣、LF 換行；寫了開關名稱、預走規則、量測數字、限制
- ✔ 〔原始碼〕設定頁有「⚡ 快棋模式」（預設關）、「⏳ 預走」（預設開）兩個開關，說明清單有 blitz.md

### test-board-tap-snap-1211.js

- ✔ 〔行為〕點吃不到的敵子（偏 4～20 單位）不會被吸到隔壁的合法落點
- ✔ 〔行為〕空格點偏一點照樣吸到合法落點；離太遠不吸
- ✔ 〔行為〕點中合法落點、點自己的子照舊
- ✔ 〔行為〕拖曳起手：已選了子、按在可以吃的格子上，不直接 onTap（留給放開時走 tapGo）

### test-board-tex-1224.js

- ✔ 〔行為〕①有紋路的七種棋盤都不用 pattern，紋路鋪滿、不超出邊、元素不多
- ✔ 〔行為〕②沒有紋路的風格不受影響，朝代底圖不留用不到的 pattern
- ✔ 〔行為〕④Android 的棋盤和開局門派圖示各自一層（只加一次），iPhone 不加
- ✔ 〔行為〕③改壞驗證：改回 pattern、不接滿整塊、直橫加反，都要抓到

### test-book-illegal-cut-1217.js

- ✔ 〔行為〕盤查列的 6 盤：原資料真的有不合規則的步（不然這支測不出東西）
- ✔ 〔行為〕cutBad 之後：6 盤每條線都只剩合規則的步，停下來的地方有「資料錯誤」註解
- ✔ 〔行為〕沒有錯的棋譜不動：步數、註解都跟原本一樣；同一盤切兩次結果一樣
- ✔ 〔原始碼〕dbItem 讀棋譜庫回傳 cutBad(fullItem(it))

### test-bot-bubble-1222.js

- ✔ 〔行為〕320 寬英文書齋牆：每個站位、每段捲動，看得到的泡泡都不蓋字牌；讓不開就先收起來
- ✔ 〔行為〕別的模組叫 BOT.say 而泡泡沒地方放：改用 toast，話不會不見；有地方放就照舊冒泡泡
- ✔ 〔行為〕說明文字不算標題、按鈕：滿版文字的頁面，泡泡照舊出現
- ✔ 〔行為〕有棋盤、有對話框時照舊：不因為蓋到按鈕就收起來
- ✔ 〔行為〕捲動：泡泡馬上收起來，捲動中一次都不量版面；停下 0.18 秒後只重掃一次、讓得開才再出現
- ✔ 〔行為〕散步的路上不踩字牌：要穿過字牌才到得了的地方不去
- ✔ 〔原始碼〕書齋字牌帶 data-hs、bot3d 的 KO_C 認得；stop() 有拿掉捲動監聽
- ✔ 〔行為〕改壞驗證：每一種改壞都確認套上，上面的檢查會抓到

### test-bty-resume-1216c.js

- ✔ 〔行為〕十州戰書（掌門讓一子）：下到一半離開，再按一次接下懸賞接著下同一盤，贏了照樣給懸賞、記領過
- ✔ 〔行為〕雲遊棋客懸賞（玩家讓一子）：下到一半離開，再按一次接下懸賞接著下同一盤，贏了照樣給懸賞、記領過
- ✔ 〔行為〕沒下完的懸賞盤從掌門小卡按「🏯 挑戰掌門」接回：照樣是懸賞盤（給懸賞、不給第一勝）
- ✔ 〔行為〕對照：手上是同一位掌門的一般盤，按接下懸賞接著下那一盤，贏了不給懸賞（照舊）

### test-camp-win-alt-1211.js

- ✔ 〔行為〕〔行為〕第 6 課走俥九平六（a0d0）＝將死、第 11 課走俥九平四（a8f8）＝困斃：lvWinAlt 認得出來，不算失誤
- ✔ 〔行為〕〔行為〕全部 12 課殘局題的每一個合法著法：lvWinAlt 跟規則一致（對方無棋可走才算，將軍了但能逃、普通著法都回空字串）
- ✔ 〔原始碼〕殘局題 tap：照 line／alt 走、soft 說明之後，記失誤（不是這步，再想想）之前先問 lvWinAlt，是贏棋就只說明、return
- ✔ 〔混合〕兩句說明英文字典都有翻

### test-canju-count-1128.js

- ✔ 〔行為〕題數照題庫實際算：總數、古譜／大師實戰、殺棋題分將死和困斃（加起來對得上）
- ✔ 〔行為〕困斃題的題目說明寫困斃、不寫將死；將死題照舊；一步題、古譜校錯不受影響
- ✔ 〔行為〕解過只算題庫裡、不看答案解開的題：空存檔看一題答案＝0；星槎手擺題不算；同一題兩次只算一次
- ✔ 〔行為〕先不看答案解開、後來再看答案：還是算解過；只看過答案、後來自己解開：算解過
- ✔ 〔行為〕茶單頁實跑：解完整個題庫再解星槎第一題＝你解過 N 題（不超過題庫）；空存檔只看一題答案＝0 題
- ✔ 〔行為〕finish 用 cjSolvedRec 記解過（以前不看答案解開過，這次看答案不會蓋成「看答案」）
- ✔ 〔行為〕英文介面：將死、困斃的題目說明、茶單頁「你解過」那一段都翻得出英文，數字照帶

### test-canju-fit-n-1211.js

- ✔ 〔行為〕走不完的那支移到 s、記從那一步起要幾步；走得完的留著
- ✔ 〔行為〕下面幾層也整理：第 2 步才分岔、其中一支走不完
- ✔ 〔行為〕那一層只剩一支就不動（不能把正解清光）
- ✔ 〔行為〕載入時有呼叫，而且守住題（hold）不整理
- ✔ 〔行為〕真的題庫：整理完每題正解都在 n 步內；只有 sq162 被動到

### test-canju-hint-box-resume-1218.js

- ✔ 〔行為〕存檔 hl=3（子和落點都亮過）重進：藍框是這一步正解 b0c2 的起點和落點
- ✔ 〔行為〕存檔 hl=2 只亮要動的子；hl=0、1 不亮
- ✔ 〔行為〕改壞驗證：還原時不算藍框（原本的寫法），hl=3 重進棋盤沒有框

### test-canju-stale-anim-1218.js

- ✔ 〔行為〕沒有離開：反駁動畫照常播完，說明、動作列換成「退回重想」
- ✔ 〔行為〕反駁還在播時返回、馬上點回同一題：舊頁的動畫停下，不再改新頁的說明和動作列
- ✔ 〔行為〕新開的那一頁自己的動畫照常播完
- ✔ 〔行為〕改壞驗證：anim 改回只看 v.isConnected（main 的寫法），舊頁播完又把「退回重想」寫到新頁上

### test-canju-try-lock-1217.js

- ✔ 〔行為〕試走 3 步：走滿 3 步就鎖住，只剩「回到題目」；引擎只被問 3 次
- ✔ 〔行為〕改壞驗證：tryTap 拿掉試走結束的檢查（改回原本），走滿 3 步後還能一直走

### test-canju-w477-1217.js

- ✔ 〔行為〕fx-zx150-0-17：f9f8 不算走錯、不再說贏不下來，記 16 回合殺
- ✔ 〔行為〕反向：真的贏不下來的 w 步照舊判錯、說明照舊
- ✔ 〔行為〕同類 fx-ys377-0-4：e1f1（mate 11）改不算走錯；e1e0 只是優勢照舊判錯
- ✔ 〔行為〕整個題庫只動到這兩題的這兩步；跑兩次結果一樣
- ✔ 〔原始碼〕載入時有呼叫；move() 先看 s（也能贏、不算走錯）再判走錯

### test-canju-wx-1219.js

- ✔ 〔行為〕PA003：名冊裡 23 個著法載入後代碼從 w 改成 x，說明是「N 步之內收不下來」
- ✔ 〔行為〕PA003：同一節點其他著法不受影響；沒列的題不動
- ✔ 〔行為〕PA004：jc106、sq423c8 題目說明補將死也算；其他困斃題照舊；英文有對應
- ✔ 〔行為〕改壞驗證：cjWx 不改代碼（main 版的行為），23 個都還是 w／d

### test-cap-crop-1117.js

- ✔ 〔待分類〕〔純計算〕ttCapX：圖比畫面寬就回一邊裁掉多少；沒有比較寬回 0
- ✔ 〔待分類〕〔行為〕手機補滿高度：圖左右裁掉，站名條記下同樣的寬度（--ttCx），CSS 用它縮回看得到的範圍
- ✔ 〔待分類〕〔對照〕拿掉修補（舊 ttFill）就沒有 --ttCx，站名條還貼著被裁掉的圖左緣
- ✔ 〔待分類〕〔星槎頁〕「🏠 某某的故鄉」放進站名條最後一行，不再疊在右上角擋住停靠資訊；沒有站名條照舊貼圖上

### test-cdn-route-1123.js

- ✔ 〔行為〕改向判斷：探測檔一律回固定內容；沒給目標就不動；網址目標保留查詢字串、不多斜線；不是 CDN 的請求不動
- ✔ 〔行為〕改向判斷：本機資料夾目標照 CDN 結構讀檔；中文檔名要解碼；找不到、跑出資料夾外都回 404（等於新 CDN 沒有這個檔）
- ✔ 〔行為〕改向判斷：遠端開關檔（W76）可以換成指定內容、或讓它讀不到；沒給就不動；網址帶 ?t= 也認得
- ✔ 〔行為〕攔截：開 Fetch 攔 CDN（有開關時多攔開關檔）；每種處理送對的 CDP 指令；送失敗要記下來，不能吞掉
- ✔ 〔行為〕摘要：探測檔不算進攔到的數；缺的檔去重；送 CDP 失敗的列出來；開關檔怎麼處理的也記下
- ✔ 〔行為〕結束代碼：要改向卻沒證明攔截生效＝2（測不成立）；有紅燈照樣 1；沒改向時不受影響
- ✔ 〔行為〕改向參數：只能連線輪；目標要是 https 或存在的資料夾；開關檔要有 off、兩種開關參數只能擇一
- ✔ 〔行為〕命令列：參數不對直接結束代碼 2，不會開始掃（不用模擬器）
- ✔ 〔原始碼〕掃描流程：先開攔截、再重新載入、等首頁掛好，才等預載；報告記探測結果；掃完再摘要一次
- ✔ 〔行為〕包外檔讀取輪：包裡有的跳過、包外的經由 CDN 讀，大小和 SHA-1 都對才算驗到；判定 0
- ✔ 〔行為〕包外檔讀取輪（反測必紅）：改向到空資料夾（清單 404）、包外檔讀不到、內容或大小不對＝1；全部都在包裡＝2；跑不起來＝2
- ✔ 〔行為〕包外檔讀取輪：App 把 fetch 包成「包裡讀不到改問 CDN」時，照樣認得出包外的檔；沒有 crypto.subtle 時只比大小、照實寫出來
- ✔ 〔行為〕包外檔讀取輪（#74 Android 12 重跑）：本機伺服器對不存在的路徑回 200 的 index.html 時，要比內容，不能全判成在包裡；判成在包裡的、內容不對的都記前幾筆
- ✔ 〔行為〕包外檔讀取輪（#74 Android 12 第二次重跑）：小檔都在包裡時，另外挑 2～20 MB 的包外大檔，從小的先挑、最多 3 個；超過 20 MB（CDN 切塊）不挑；驗到少於 3 個＝2
- ✔ 〔行為〕讀取輪分段跑（#74 Android 12 第三次重跑：一次 evaluate 超過 cdp.js 的 30 秒）：背景開跑、短呼叫取回；做完回結果、逾時回 error＋做到一半的；每個檔記時間
- ✔ 〔行為〕包外檔讀取輪（#74 Android 12 第四次重跑）：有安裝包清單時只查清單，不在頁面裡用 fetch 試（原生 App 的 CDN 補抓會騙過 fetch）；zip 中央目錄讀得到檔名
- ✔ 〔行為〕結束代碼（#74 實跑後補）：--cdn-to 沒有包外檔讀取輪、或一個包外檔都沒驗到＝2；判定 1 不算測不成立（由紅燈擋）；換開關檔卻沒攔到開關檔＝2
- ✔ 〔原始碼〕工具寫死的網址跟 App 一樣（App 改了網址、工具沒跟上，攔截就攔不到）；回前景等待預設超過 App 不重抓的間隔

### test-cdn-svg-1117.js

- ✔ 〔待分類〕監聽在捕獲階段（error 不冒泡，SVG <image> 的錯誤也要抓得到）
- ✔ 〔待分類〕SVG <image> 的棋子、底圖載入失敗 → href 換成 CDN，只試一次
- ✔ 〔待分類〕SVG 用舊寫法 xlink:href 也接得住；不是 data/、engine/ 的圖不動
- ✔ 〔待分類〕原本的 <img> 照舊換 src

### test-censer-3d-1125.js

- ✔ 〔行為〕香爐是立體的：有爐身、三隻腳、兩耳、香，不是一張立牌
- ✔ 〔行為〕穩穩放在桌面上：三隻腳的底剛好在桌面（y=0），沒有零件低於桌面
- ✔ 〔行為〕不超出桌緣、不疊到棋盤木框
- ✔ 〔行為〕底下有接觸陰影、白煙從香頭往上飄
- ✔ 〔原始碼〕香爐不再用往後仰的 2D 立牌

### test-check-3d-1122.js

- ✔ 〔行為〕九個情境都在，跟發版回歸驗收規則 P0-3D 一致（含翻面後黑方、黑洞正背面、星門圍城兩種視角）
- ✔ 〔行為〕挑候選：落點要是空格、起點落點都在安全區、同一顆子只挑一次、最多 4 個
- ✔ 〔行為〕優先著法：黑洞只試正解 22→13（殘局題只接受正解），可以是吃子；一般情境先試優先的再接其他
- ✔ 〔行為〕起點點在棋子身上：格子到頭頂之間照比例取點；沒有頭頂（一般棋子）就點格子；高度依序試、第一個是 0.3
- ✔ 〔行為〕黑洞背面十字鍵：算出要按哪個鍵、按幾下（紅方不翻面▲＝列號 −1；▶ 看畫面右邊那格是 +1 還是 −1）
- ✔ 〔行為〕已知問題只認清單裡情境、種類相符、沒過期限的；清單在倉庫 .github/p0-known.json（改它＝放寬閘門，要逐行審）
- ✔ 〔行為〕落點被蓋住：畫面內的合法落點，elementFromPoint 不是 3D 畫布就算被蓋住（W02）；畫面外的不算
- ✔ 〔行為〕上緣帶優先：同桌紅黑先挑落點在畫面上緣帶（W02 出事的區域）的著法
- ✔ 〔行為〕鏡頭停穩：要最後三次取樣都動不到 1 像素；還在動就不點
- ✔ 〔行為〕座標換算：CSS 像素 × devicePixelRatio ＋ WebView 位移，四捨五入成整數
- ✔ 〔行為〕成不成功只看棋譜：原本長度之後多出 f、t 相符的那一步才算
- ✔ 〔行為〕WebView 位置：從 uiautomator dump 讀 bounds（兩種屬性順序都讀得到），沒有就回 null
- ✔ 〔行為〕用法錯誤：沒給 --build 就結束碼 2，不能被當成通過

### test-check-3d-eye-1130.js

- ✔ 〔行為〕① 不歸零：護眼計時過門檻時，App 自己的 fmTry 會跳出護眼卡（這個測試環境真的觸發得到）
- ✔ 〔行為〕② 執行 check-3d 的 EYE_RESET：計時歸零、讀回來是 0、eyeResetOk 通過，之後 fmTry 不跳護眼卡
- ✔ 〔行為〕② 關掉重開：store 裡的護眼計時已過門檻（5 分鐘內接著算），EYE_RESET 後不跳卡
- ✔ 〔行為〕② 開局前護眼卡已經跳出來：EYE_RESET 用 App 的 fmClose 關掉，讀回來 card＝false
- ✔ 〔行為〕② 一般玩家連玩 60 分鐘的休息卡（fm-ses）也一起歸零
- ✔ 〔行為〕eyeResetOk：App 沒有護眼計時、沒歸零、存檔沒歸零、休息計時沒歸零、卡片還在，都判失敗
- ✔ 〔行為〕③ 反測：EYE_RESET 拿掉歸零那步（照 check-3d.js 原始碼改壞後載入），fmTry 照樣跳護眼卡、eyeResetOk 判失敗
- ✔ 〔混合〕④ run() 在 ready() 之後、開局 START 之前執行 EYE_RESET，歸零失敗就丟錯；summary.json 寫 eyeReset；拿掉那一步這項會紅

### test-check-3d-rvhold-1211.js

- ✔ 〔行為〕① 不記：連贏三盤，App 自己的 xqReviewAsk 會叫原生評分視窗（這個測試環境真的觸發得到）
- ✔ 〔行為〕② 執行 RV_HOLD：記成剛問過、rvHoldOk 通過；再贏 10 盤不叫；過了 60 天又會叫
- ✔ 〔行為〕③ 反測：記空的、App 沒有評分程式、讀回來的時間不是剛剛，rvHoldOk 都判失敗
- ✔ 〔混合〕④ run() 在 ready() 之後、開局 START 之前執行 RV_HOLD，記不進去就丟錯；summary.json 寫 rvHold；拿掉那一步這項會紅

### test-check-flags-1123.js

- ✔ 〔行為〕判法：halls8 關掉＝八派門內頁導回江湖頁，中炮門、屏風馬門照常；全開時要進得去
- ✔ 〔行為〕判法：play_<派> 關掉＝門內頁照常、只有那一派的入口不見，別派照常；全開時兩派入口都要在
- ✔ 〔行為〕判法：工具不認得的代號、沒有 sid／spot 的代號回 null（測不成立，不能默默不驗）；只有一派時沒有對照組也照樣判
- ✔ 〔行為〕一步怎麼判：網址要對、該有的有、不該有的沒有；沒拿到狀態、沒查到的選擇器都算錯
- ✔ 〔行為〕結束代碼：有一段不成立、有不認得的代號、攔截沒生效、一段都沒跑＝2；有一段關不掉＝1；全過＝0
- ✔ 〔行為〕頁面程式：照步驟換網址、等一下、回報每個選擇器在不在（用假的 document 實跑）
- ✔ 〔行為〕命令列：回前景等待不超過 60 秒、代號表讀不到、有不認得的代號，都直接結束代碼 2（不用模擬器）
- ✔ 〔原始碼〕回前景那段：先全開冷啟、確認開著，放背景等滿 --fg-wait 秒，才把開關檔改成關、叫回前景；要看到重讀開關檔才算

### test-check-flags-stale-1128.js

- ✔ 〔原始碼〕cold()：寫回上一次的 xqFlags 在接上攔截之後、重新載入之前
- ✔ 〔原始碼〕④ 沿用上一次：上一次的「關」要確認有套上、存下來，再帶進第二次冷啟；沒套上就是測不成立
- ✔ 〔原始碼〕「從沒抓到過」那段不受影響：照舊 cold(true) 清掉存檔，讀不到要全開

### test-check-flags-stale2-1203.js

- ✔ 〔行為〕① ④ 判法：沒套上＝不成立；套上了卻沒存進 xqFlags、存的不是這個代號、讀不到時沒沿用＝不通過；都對＝沒問題
- ✔ 〔行為〕① 接上結束代碼：App 沒存 xqFlags 判 1（不通過），不再算 2（不成立）
- ✔ 〔原始碼〕② 沿用上一次：先讓開關檔讀不到、再帶 App 自己存的值冷啟；從沒抓到過：清存檔冷啟、開關檔照舊讀不到、要全開
- ✔ 〔行為〕改壞驗證：沒存當不成立（回到舊判法）、不看存的代號、沒沿用不算錯、都標不成立，都要抓得到

### test-chibi3d-1220.js

- ✔ 〔行為〕① 真的 relay：赤壁兩局面兩翼，棋局事件照順序播周瑜、魯肅的動作，走錯不發令、回報哪一翼照舊
- ✔ 〔行為〕② 舞台每個動作都丟錯：三手殺照樣走完、回報哪一翼
- ✔ 〔行為〕③ 舞台還沒載好（c3.c＝null）：事件不播也不出錯，棋照樣走完
- ✔ 〔行為〕④ 靜態：預設關、只在赤壁、模型與解碼器位置、預存清單、釋放、減少動態、失敗降級
- ✔ 〔行為〕⑤ 改壞驗證：拿掉兩個掛鉤、對調發令順序，① 都要抓到

### test-cj-park-run-1216b.js

- ✔ 〔行為〕每日同題：今天這題走錯一步、按了看答案，去補玩昨天那題再回來，走錯次數和看過答案都還在
- ✔ 〔行為〕今日茶單：一口走錯 2 次，去開一盞（只是打開）再回來，還是 2 次；一盞解完以後再回一口也還在
- ✔ 〔行為〕隔天（過了 4 點換日）收著的進度不帶過去；星槎等其他玩法照舊一題一格
- ✔ 〔行為〕收著的最多 6 題，不會越存越大

### test-classic-river-flip-1220.js

- ✔ 〔行為〕寫實棋席：經典站「跟著朝代」的 SVG 棋盤也走寫實棋盤（河界才會照平面翻面），自選與其他圖照舊
- ✔ 〔行為〕改壞驗證：拿掉放行 SVG 那段要紅

### test-classify-lt-1216b.js

- ✔ 〔行為〕帶對方上一步落點：被迫回吃評「正著」，不是妙著（跟對局中 analyzeList 一樣）
- ✔ 〔行為〕對照：不知道上一步（沒帶 lt、或帶的不是 0～89 的整數）照舊；上一步落在別格就不是回吃，唯一好棋照樣是妙著
- ✔ 〔行為〕同一台手機先評過沒帶 lt 的（快取是妙著），再帶 lt 評：不會拿到那份妙著的快取
- ✔ 〔原始碼〕10-db.js 檢討頁四條評等路（自由走棋／推演、背景補評、評等這條著法、賽後報告）呼叫 /an/classify 都帶上一步落點 lt
- ✔ 〔行為〕改壞驗證：local.js 拿掉收 lt（照舊只傳四個參數），回吃又被評成妙著

### test-clock-pv.js

- ✔ 〔行為〕同機棋鐘：黑方剩 +1 ms 落子＝及時，這手算數、拿到 5 秒加秒
- ✔ 〔行為〕同機棋鐘：黑方剩 0 ms 落子＝已落旗，判超時負、著數不增、不加秒
- ✔ 〔行為〕同機棋鐘：黑方剩 -1 ms 落子＝已落旗，判超時負、著數不增、不加秒
- ✔ 〔行為〕同機棋鐘：紅方（第二次輪到）剩 1 ms 落子
- ✔ 〔行為〕同機棋鐘：紅方（第二次輪到）剩 0 ms 落子
- ✔ 〔行為〕同機棋鐘：紅方（第二次輪到）剩 -1 ms 落子
- ✔ 〔行為〕同機棋鐘：每 250 ms 的檢查、讀狀態也用同一條界線（+1 ms 還在走，0 ms 落旗）
- ✔ 〔行為〕同機棋鐘：落旗（剩 0 ms）還沒被偵測到時按認輸、同意和棋、悔棋，結果都是超時判負
- ✔ 〔行為〕同機棋鐘：落旗（剩 -1 ms）還沒被偵測到時按認輸、同意和棋、悔棋，結果都是超時判負
- ✔ 〔行為〕同機棋鐘：已經判超時後再認輸、提和、悔棋、落子，結果不變
- ✔ 〔行為〕同機悔棋：快走拿加秒→悔棋→重走，可用時間不會變多（雙鐘快照 cs）
- ✔ 〔行為〕同機重開：進行中的棋局存檔讀回後（tick＝null），著數、雙鐘、結果不變；鐘先停；續局第一手不扣時不加秒，走完才開始計時
- ✔ 〔行為〕同機重開：超時判負的棋局讀回後，結果、雙鐘、著數不變，也不能再落子或悔棋
- ✔ 〔行為〕線上棋鐘 tickMove：剩 1 ms
- ✔ 〔行為〕線上棋鐘 tickMove：剩 0 ms
- ✔ 〔行為〕線上棋鐘 tickMove：剩 -1 ms
- ✔ 〔行為〕線上棋鐘 tickMove：剩 1 ms、每步加 5 秒
- ✔ 〔行為〕線上棋鐘 tickMove：剩 0 ms、每步加 5 秒
- ✔ 〔行為〕線上棋鐘 tickMove：剩 -1 ms、每步加 5 秒
- ✔ 〔行為〕線上棋鐘 tickMove：紅方同樣的邊界；沒有棋鐘的對局不判逾時
- ✔ 〔行為〕線上對局（local.js → XQNet.update）：黑方剩 1 ms 落子
- ✔ 〔行為〕線上對局（local.js → XQNet.update）：黑方剩 0 ms 落子
- ✔ 〔行為〕線上對局（local.js → XQNet.update）：黑方剩 -1 ms 落子
- ✔ 〔行為〕引擎空結果（紅方）：第二查非終局又缺 PV，重查一次還是空 → 丟 e.retry，不能變成正著 loss＝0
- ✔ 〔行為〕引擎空結果（紅方）：第二查空、重查成功 → 照常評等
- ✔ 〔行為〕引擎空結果（紅方）：走的就是最佳著 → 只查一次，正著 loss＝0
- ✔ 〔行為〕引擎空結果（紅方）：第一查（走之前）非終局卻缺 PV → 也是 e.retry，不能變成「—」
- ✔ 〔行為〕引擎空結果（黑方）：第二查非終局又缺 PV，重查一次還是空 → 丟 e.retry，不能變成正著 loss＝0
- ✔ 〔行為〕引擎空結果（黑方）：第二查空、重查成功 → 照常評等
- ✔ 〔行為〕引擎空結果（黑方）：走的就是最佳著 → 只查一次，正著 loss＝0
- ✔ 〔行為〕引擎空結果（黑方）：第一查（走之前）非終局卻缺 PV → 也是 e.retry，不能變成「—」
- ✔ 〔行為〕引擎空結果（紅方）：走完是將死 → 原本的終局分支
- ✔ 〔行為〕引擎空結果（黑方）：走完是將死 → 原本的終局分支
- ✔ 〔行為〕analyzeList（local.js 同機對局）：缺 PV 的那步保持未評、別步照評；之後重跑補上
- ✔ 〔行為〕analyzeList（local.js）：第一查缺 PV 也保持未評（不寫「—」），重跑補上
- ✔ 〔行為〕賽後講解（紅方）：普通分 +1950、實走 +1450、損失 500，新存檔沒有殺棋訊號 → 不說錯過殺棋
- ✔ 〔行為〕賽後講解（紅方）：只有 bv（今天稍早的存檔）、+1950 不到殺棋分界 → 不說錯過殺棋
- ✔ 〔行為〕賽後講解（紅方）：舊存檔什麼訊號都沒有 → 說「錯失明顯優勢」，不說有殺
- ✔ 〔行為〕賽後講解（紅方）：引擎說最佳著是殺棋（bmt＞0）、實走不是 → 才說錯過殺棋
- ✔ 〔行為〕賽後講解（黑方）：普通分 +1950、實走 +1450、損失 500，新存檔沒有殺棋訊號 → 不說錯過殺棋
- ✔ 〔行為〕賽後講解（黑方）：只有 bv（今天稍早的存檔）、+1950 不到殺棋分界 → 不說錯過殺棋
- ✔ 〔行為〕賽後講解（黑方）：舊存檔什麼訊號都沒有 → 說「錯失明顯優勢」，不說有殺
- ✔ 〔行為〕賽後講解（黑方）：引擎說最佳著是殺棋（bmt＞0）、實走不是 → 才說錯過殺棋

### test-club-admin-1223.js

- ✔ 〔行為〕驗權：密鑰錯、沒設、太短、錯太多次（含 IPv6、同時送）、網頁帶不進來
- ✔ 〔行為〕棋社關著也能處理檢舉；D1 壞掉只回 503
- ✔ 〔行為〕檢舉清單：現況、累計、翻頁、結案與重開
- ✔ 〔行為〕停權、恢復、復原、紀錄
- ✔ 〔行為〕移出社員：30 天不能回來、復原接回原樣、滿了不硬塞
- ✔ 〔行為〕復原移出時他已經加入 3 社
- ✔ 〔行為〕動作做到一半失敗：紀錄一起取消，資料原封不動
- ✔ 〔行為〕移出社長、只剩一人
- ✔ 〔行為〕官方社移出後不排回同一間
- ✔ 〔行為〕停用帳號：擋下所有端點、到期恢復、復原回前一次期限
- ✔ 〔行為〕競態：寫入前一刻被停用、兩個管理動作同時、同時復原
- ✔ 〔行為〕刪帳號：停用列和紀錄裡的身分都清掉
- ✔ 〔行為〕排程：過期停用、180 天紀錄
- ✔ 〔行為〕壞樣本、預覽不改資料、不回傳個資
- ✔ 〔行為〕本機工具：沒加 --yes 只預覽；密鑰不印出；壞密鑰、不安全網址、沒有密鑰都停下來
- ✔ 〔行為〕改壞驗證：把每一道檢查各拿掉一個，對應的情境要抓得到（先跑沒改的對照組）

### test-club-api-1223.js

- ✔ 〔行為〕開關關著（沒設、0、有綁 D1 也一樣）：/v1/club/* 跟不存在一樣回 404，一句 SQL 都不跑；wrangler.toml 開關還是關、D1／每小時清理／次數限制都綁好
- ✔ 〔行為〕D1 沒綁、整個壞掉、卡住不回：登入、存檔、刪帳號照常成功，棋社回 503 club_down
- ✔ 〔行為〕14.2(a) 同一帳號換手機：找得回社長、社員身分，再按加入不會多一筆
- ✔ 〔行為〕壞樣本：非社員、沒登入讀不到名單；不存在的社回一樣的錯誤
- ✔ 〔行為〕壞樣本：一般社員踢人被擋、資料不變；社長可以踢，被踢的 30 天內回不來
- ✔ 〔行為〕壞樣本：重新產生、撤銷、過期的邀請碼都不能用
- ✔ 〔行為〕壞樣本：剩 2 個位子、6 個人各連按兩次同時搶，最後剛好 30 人
- ✔ 〔行為〕14.2(b) 壞樣本：抄別人的公鑰、重送別人的簽名、簽完改對局代號都掛不上去
- ✔ 〔行為〕14.2(c) 刪帳號：每張表都找不到他，重新登入是全新身分
- ✔ 〔行為〕14.2(c) 社長刪帳號：等接任、外人不能接、先接先當、30 天沒人接解散
- ✔ 〔行為〕壞樣本：兒童模式鎖上後每支端點都擋、掛盤馬上拿掉，要重新登入才能解
- ✔ 〔行為〕壞樣本：刪帳號時 R2 待辦寫不進去，D1 照清；兩邊都壞就再補一張待辦
- ✔ 〔行為〕壞樣本：薦譜、掛盤代號夾帶電話、帳號、別本書的代號都收不進來
- ✔ 〔行為〕壞樣本：代號送陣列、物件、數字一律 400
- ✔ 〔行為〕停權：不能解散、讀不到內容；解除時社長不在就回到等接任
- ✔ 〔行為〕重送接任回 200，不弄掉新邀請碼
- ✔ 〔行為〕壞樣本：檢舉送到一半對方刪帳號，不留下他的識別
- ✔ 〔行為〕排程：一筆壞待辦、R2 或某張表壞掉，其他的照清
- ✔ 〔行為〕封鎖：標記不跨社，效果跨社，版本號跟著變
- ✔ 〔行為〕被移除的人 7 天內還能檢舉、封鎖那一社的人
- ✔ 〔行為〕官方新手社退出後 1 天才能再進
- ✔ 〔行為〕改壞驗證：把每一道檢查各拿掉一個，對應的情境要抓得到（先跑沒改的對照組）
- ✔ 〔行為〕規範：沒同意前什麼都不能做；建社只收詞庫裡的社名、社印、稱號，自由文字、官方名一律 400
- ✔ 〔行為〕每人建 1 社、最多加入 3 社（同時送也一樣）；解散後 7 天才能再建；社號不重複發
- ✔ 〔行為〕退出、移交：社長不能直接走；對方同意才換人，前社長的權限和邀請碼馬上沒了；解散後全部不見
- ✔ 〔行為〕官方新手社：直接加入、一人一間、滿 30 人自動開下一間、有空位先補小號的；沒有社長，誰都不能管
- ✔ 〔行為〕薦譜：只收官方棋譜代號與固定評語、同盤 7 天不重複、每人每天 3 盤（撤下也算）、每社留最新 30 筆；本人和社長能撤
- ✔ 〔行為〕掛盤：10 分鐘沒續就消失、過舊的簽名不收、可自己拿下；同一支手機換帳號，同一盤只掛在最後簽的人名下
- ✔ 〔行為〕封鎖：雙方互相看不到薦譜和掛盤，被封鎖的人看不出來；解除後恢復。檢舉：同一件只收一次、只有邀請碼也能檢舉
- ✔ 〔行為〕限流：邀請碼 15 分鐘猜錯 10 次就停（對的碼也不收、同時送也一樣），別人不受影響；每分鐘寫入 20 次、請求 60 次
- ✔ 〔行為〕刪帳號時 D1 壞掉：玩家照樣刪成功，權限當下就沒了；每小時補清一次就乾淨，不會誤清重新登入的新身分；刪除途中的加入寫不進去
- ✔ 〔行為〕回應不洩漏：跑完一輪，所有回應裡都沒有 uid、gen、棋社內部識別、Google sub、電子郵件；資料庫也不存 uid、sub、郵件、邀請碼明碼
- ✔ 〔行為〕版本號：沒變就只回 same＋掛盤、讀得少；加入、薦譜、撤下、踢人、換社長都會變
- ✔ 〔行為〕額度：meta 可以快取；重複動作和猜對邀請碼不寫資料庫；猜錯滿 10 次後只讀不寫；一天最多改 200 次；Cloudflare 次數限制有綁才用、壞了照常
- ✔ 〔行為〕對局代號：跟 net.js 現行版和三份舊版的產生方式一致，實際各產生 2,000 個都收得進來

### test-club-api2-1223.js

- ✔ 〔行為〕棋社沒人在用時刪帳號，D1、R2 都不多留東西；開過又關的舊資料照清
- ✔ 〔行為〕換開關途中刪帳號：PUT me、建社跟刪帳號每一步的先後全部排過，都不留孤兒資料
- ✔ 〔行為〕每日 200 次用完：退出、拿下掛盤、檢舉、封鎖、移除照常，另有每分鐘 30 次；空的收回移交不計次
- ✔ 〔行為〕官方社被停權時退出，不用等一天就能進另一間；正常退出照樣要等
- ✔ 〔行為〕壞樣本：千秋盃代號長度、字元、時間不對都不收
- ✔ 〔行為〕改壞驗證：把每一道檢查各拿掉一個，對應的情境要抓得到（先跑沒改的對照組）

### test-club-preopen-1223.js

- ✔ 〔行為〕①四份英文說明都補了棋社，沒開放也成立，數字跟伺服器一致
- ✔ 〔行為〕①改壞：改回訪客全部能玩、期限寫錯、拿掉開關那句
- ✔ 〔行為〕②宋朝的燈籠圖示改用完整的那張，其他照舊
- ✔ 〔行為〕②改壞：拿掉替換表
- ✔ 〔行為〕③視窗標題放不下一行就縮字，太長的照舊換行
- ✔ 〔行為〕③改壞：不縮、最小字級拿掉、不還原

### test-club-rules-1223.js

- ✔ 〔行為〕規範頁：伺服器存的有家長鎖；刪帳號後檢舉紀錄還留社員代號、推薦代號、稱號、編號、對局代號（中英文）
- ✔ 〔行為〕改壞驗證：拿掉任一段都要紅

### test-club-ui-1223.js

- ✔ 〔行為〕公鑰或驗簽不符的掛盤完全不顯示
- ✔ 〔行為〕兒童模式：零請求、沒有入口、清名單
- ✔ 〔行為〕meta 404 或連不上：沒有入口、不報錯、每次開 App 只問一次
- ✔ 〔行為〕被移除：立即清掉快取名單
- ✔ 〔行為〕找不到的薦譜與掛盤代號不進畫面、不進錯誤訊息
- ✔ 〔行為〕社頁更新：看得見才讀、錯開、失敗拉長、離開就停
- ✔ 〔行為〕沒變時沿用手上的名單、連續 5 次改 120 秒
- ✔ 〔行為〕10 分鐘沒碰、正在下棋就停
- ✔ 〔行為〕停權：清名單、說清楚
- ✔ 〔行為〕家長鎖：知道功能開著才送；沒開、從來沒問過都不送
- ✔ 〔行為〕有一盤沒下完按觀戰：先問、說會算輸
- ✔ 〔行為〕給社員看會露出名字：每個地方都說清楚
- ✔ 〔行為〕官方社停權離開不寫要等 1 天
- ✔ 〔行為〕搶接任輸了：說清楚、按鈕消失
- ✔ 〔行為〕加入時剛好滿員：人數和按鈕更新
- ✔ 〔行為〕邀請碼：全形轉半形、不收的字說明白
- ✔ 〔行為〕讀取失敗的提示：回來還在、滿 1 分鐘重讀
- ✔ 〔行為〕帳號被停用棋社：整頁說明、不輪詢、期滿恢復
- ✔ 〔行為〕新錯誤的白話、功能剛關掉就收入口
- ✔ 〔行為〕503 顯示「棋社暫時連不上」，不影響登入
- ✔ 〔行為〕改壞驗證：每一種改壞，對應的情境都要紅
- ✔ 〔行為〕net.js：clubLive 只簽固定句子；clubSeen 要同一盤、座位公鑰相同、原本驗簽通過
- ✔ 〔行為〕改壞驗證 net.js：不比公鑰、不看驗簽，都要紅
- ✔ 〔行為〕接線：模組在 lobbysafe 後面、路由、兒童模式的門、對局頁與棋譜頁按鈕都接上；家長鎖在模式生效前送
- ✔ 〔行為〕觀戰：大廳名單、觀戰頁、棋社三處都先說會算輸；觀戰下完的視窗能回棋社
- ✔ 〔行為〕換手機的加密存檔：匯出時就不帶棋社的兩個鍵，新手機收到也丟；雲端存檔照 XF_DROP
- ✔ 〔行為〕文字：畫面字級都不小於 12px；沒有聊天、自由輸入只有邀請碼一格

### test-colorblind.js

- ✔ 〔行為〕預設關：沒有 data-cbm、棋盤沒有任何記號；樣式表已備好（全部規則掛在 html[data-cbm] 底下）
- ✔ 〔行為〕cbApply 打開：html 掛 data-cbm；黑子加黑環（字、整顆圖都認得），紅子不加
- ✔ 〔行為〕提示不只靠紅綠：可走＝黃點黑邊、可吃＝四角瞄準框、將軍＝黃底「將」字牌、上一步＝朱橘＋黑白邊
- ✔ 〔行為〕重複呼叫不會多畫；棋盤重畫（清掉子元素重放）時 MutationObserver 會補上記號
- ✔ 〔行為〕關掉：記號全拿掉、每個改過的屬性還原成原樣、不再盯畫面
- ✔ 〔行為〕高對比棋子（hiCon）或高對比主題開著：不重複畫黑環和將字牌，只把上一步改朱橘
- ✔ 〔行為〕WCAG 對比公式：黑白 21:1、#777 對白約 4.48:1；全色盲模擬只剩亮度
- ✔ 〔行為〕色覺模擬：紅綠色盲下「正著綠 vs 敗著紅」的差距大幅縮小（證明矩陣有作用）
- ✔ 〔行為〕棋子分邊：字（帥仕相傌俥炮兵／將士象馬車砲卒）、整顆圖的檔名
- ✔ 〔行為〕配色在紅、綠、藍色盲與全色盲模擬下：黑環對紅子棋面、黃點對朱橘、評語字色都分得開
- ✔ 〔原始碼〕m.html 只 include 一次；模組能編譯；評語色碼跟 00-util.js QC 一致
- ✔ 〔原始碼〕cb 開頭的全域名稱沒有在別的模組定義（同一個全域，同名會默默蓋掉）
- ✔ 〔原始碼〕說明文件 colorblind.md 兩份一模一樣、LF 換行
- ✔ 〔原始碼〕設定頁有「🎨 色弱模式」開關（存 cbMode、切換後呼叫 cbApply，預設關），說明選單有 colorblind.md

### test-coop-goal-cap-1211.js

- ✔ 〔行為〕〔行為〕要吃子的題（借個炮架、放下兵器）：中文不說「不是互相吃」、改說要吃掉紅圈的棋子；英文同樣
- ✔ 〔行為〕〔行為〕其他 5 題（只要站到框）照舊說「要互相讓路，不是互相吃」，示範解也確實沒吃子

### test-core-perft-1123.js

- ✔ 〔行為〕Perft 對 Pikafish：開局（44／1920／79666）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 3 步（46／1944／81754）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 8 步（37／1733／67419）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 15 步（36／1269／46302）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 24 步（35／1426／50909）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 36 步（43／1369／58563）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 50 步（55／1701／90045）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 70 步（61／2549／145823）
- ✔ 〔行為〕Perft 對 Pikafish：隨機走 95 步（41／2251／88173）
- ✔ 〔行為〕Perft 對 Pikafish：俥在中路、帥將不同路（俥可以自由走）（18／16／295）
- ✔ 〔行為〕Perft 對 Pikafish：將帥照面：帥將同一路，中間只有一個炮（炮只能沿這一路走）（10／27／420）
- ✔ 〔行為〕Perft 對 Pikafish：黑方被將死：沒有任何合法步（0／0／0）
- ✔ 〔行為〕Perft 對 Pikafish：炮架：炮隔一子吃、沒架不能吃（14／170／2749）
- ✔ 〔行為〕Perft 對 Pikafish：蹩馬腿、塞象眼（10／150／1264）
- ✔ 〔行為〕Perft 對 Pikafish：過河兵橫走、沒過河不能橫走（9／18／175）
- ✔ 〔行為〕Perft 對 Pikafish：黑方走：被將軍時只能解將（1／19／26）
- ✔ 〔行為〕左右鏡射、紅黑互換後，每個局面 1～2 層合法步數都不變（不需要標準答案）
- ✔ 〔行為〕走一步再退回，盤面完全相同；每一步都不會讓自己的帥（將）被將軍、也不會讓將帥照面

### test-cpu-lose-store-1210.js

- ✔ 〔行為〕〔行為〕小字下載列：照平台給商店、來源分開、原生不出
- ✔ 〔行為〕〔行為〕結果視窗：贏棋照舊，輸棋、和局各記各的來源
- ✔ 〔原始碼〕英文字典有這一句
- ✔ 〔行為〕〔行為〕改壞驗證：每一種都要抓到

### test-cpu-sty-keep-1216e.js

- ✔ 〔行為〕選了棋風開局：存檔帶 sty，重開 App、去擂台再回來都還是同一種；結算視窗再來一局、晉級賽再挑戰一盤也沿用
- ✔ 〔行為〕對照：沒選棋風照舊是 null；笑面掌櫃不帶棋風；存檔裡亂寫的 sty 不收
- ✔ 〔行為〕改壞驗證：keepStart 拿掉 sty、按鈕拿掉 cgStyArg，同一套情境要判失敗；沒改的對照組要過

### test-cpuroom-copy.js

- ✔ 〔混合〕第一次進雅間：先指卷軸「點卷軸換難度」，再指名牌「點名牌換對手」
- ✔ 〔混合〕看過一次就不再出現（各自只一次）
- ✔ 〔混合〕晉級賽不換難度、不換對手，不提示也不記成看過
- ✔ 〔混合〕卷軸藏起來、或別的泡泡／面板開著，就先不提示（下次再說）
- ✔ 〔混合〕段位牌寫「差 N 分升段」，螢幕報讀念出分數與下一段
- ✔ 〔混合〕最高段位、還沒有段位的新手
- ✔ 〔混合〕卷軸螢幕報讀說出用途與目前難度、通關
- ✔ 〔原始碼〕名牌螢幕報讀說出用途與目前對手；晉級賽說固定對手
- ✔ 〔原始碼〕晉級賽警告改成新字，進雅間時呼叫一次性提示

### test-cr-pick-confirm-1212.js

- ✔ 〔原始碼〕①②③點了先選起來、按確定才存才收起、分組顏色一致
- ✔ 〔行為〕〔改壞驗證〕點級數又直接收起、存檔，或分組又淡掉，都要被抓到

### test-cr-pick-title-1211.js

- ✔ 〔原始碼〕①分組標題列可以換行，標題不縮、不折行
- ✔ 〔原始碼〕②說明小字可以縮、靠右、換行時平均分
- ✔ 〔原始碼〕③難度、掌櫃、棋風三種分組列都是 h4＞span＋small
- ✔ 〔原始碼〕④改壞驗證：拿掉標題不折行、拿掉整列換行，①都要抓到

### test-cr-stash-live-1216c.js

- ✔ 〔行為〕晉級賽下到一半去下石桌往事，回雅間：認得收著的晉級賽，按開始先跳「上一盤還沒下完」、寫明會算輸；選繼續上一盤接回晉級賽，積分不扣
- ✔ 〔行為〕主線「贏第一盤」：收著沒下完的晉級賽時先接回那一盤，不開新局、不判負
- ✔ 〔行為〕對照：沒有沒下完的人機盤，雅間按開始直接開新局；主線「贏第一盤」開第 1 級練習盤

### test-daily-norepeat-1128.js

- ✔ 〔行為〕① 名冊有 nr：第 2 版起連續 400 天以上（到 2029-12-31），任兩次同一題至少隔 30 天；2028-09-05 不再重出 sq114c9
- ✔ 〔行為〕② 名冊有 nr：同一天算兩次一樣；另一支手機（新的 vm）、倒著算、亂序算、直接算很遠的一天，都一樣
- ✔ 〔行為〕③ 名冊有 nr：跨月、跨年、閏年：日期一天接一天、編號接著算、份量照星期、每天都有題；臺灣時間 0:00 換日
- ✔ 〔行為〕④ 名冊沒有 nr＝跟第 1 版舊規則逐日一樣；有 nr 時 nr.from 以前不變；網頁載名冊檔的 nr（載不到、格式不對＝第 1 版）
- ✔ 〔行為〕⑤ 名冊有 nr、某一類題少於 30 題：輪完一圈才重複、相鄰兩次不同、不會沒題
- ✔ 〔行為〕⑥ verify-daily.js：現在的公開名冊檔（沒有 nr）配新程式全綠；--write 照留 nr、--write --nr 才加；加 nr 只准從 nr.from 起變；nr 被拿掉、改掉抓得到

### test-daily-pages-1210.js

- ✔ 〔行為〕〔行為〕到 12/10：28 天每天一頁、目錄、網站地圖；沒有答案和未來的題；棋盤跟 FEN 一樣
- ✔ 〔行為〕〔行為〕名冊裡每一題都做得出頁面，不會有 undefined
- ✔ 〔行為〕〔行為〕重產一致；--check 抓得到缺檔、多檔、被改
- ✔ 〔行為〕〔行為〕壞輸入會停：日期不對、超出名冊、題面被改、FEN 壞掉
- ✔ 〔行為〕〔行為〕sw.js：每日殘局網頁直接問網路，App 頁面照舊
- ✔ 〔行為〕〔行為〕改壞驗證：每一種都要抓到

### test-daynight-1117.js

- ✔ 〔待分類〕臺北日出日落表（SW7_SUN 內插）：跟實際差不到 3 分鐘；入夜＝日落後 25 分、天亮＝日出前 25 分
- ✔ 〔待分類〕同一刻全部一起換：首頁、西市、觀星臺、其他換夜景圖的頁——11/17 17:06 白天、17:40 夜景；冬至、夏至前後
- ✔ 〔待分類〕跨過日落、日出：逐分鐘掃，全部在同一分鐘換、只換一次；頁面開著每 60 秒看一次（首頁、西市外景與茶坊、觀星臺）
- ✔ 〔待分類〕晨昏圖（sw7HomeTod）、晨昏色調（sw7Tint）落在日出前後、日落前後，跟著季節移動
- ✔ 〔待分類〕季節照節氣：立春、立夏、立秋、立冬換季（換季日前後一天），跟頂端節氣、小籤同一套；立冬不再飄落葉
- ﹣ 略過 〔待分類〕冬季圖、長卷都在（換季只是換哪一張，沒有新圖要畫）；載不到有退路（略過原因：沒有季節首頁圖（只放 CDN，公開副本沒有））
- ✔ 〔待分類〕全部經過同一個判斷（改 07w7 一處全部一起變）；退路；深色主題照舊；時辰鐘、黑洞檔沒動
- ﹣ 略過 〔待分類〕07s4-passmap（禁改檔）的改動寫在 reps-next.json，以線上 pub.html 為底每組只命中 1 次（略過原因：公開副本：這項檢查開發者電腦上的發版暫存檔，不在公開副本跑（11/17 1757 證據補））
- ✔ 〔待分類〕錯棋重練經典版：竹竿層不再藏起來；日夜各一組竹竿座標（在 768×1376 原圖內、左低右高照新圖）；「練會了」在橫竿正上方、「全部」在地板上；圖換了版號

### test-delay-reward-1125.js

- ✔ 〔行為〕addXP 帶 chipDelay：修為當下就寫進存檔，小標籤等計時到了才出現（期間關掉 App 修為也不會少）
- ✔ 〔行為〕addXP 沒帶 chipDelay：跟以前一樣，小標籤立刻出現
- ✔ 〔行為〕addXP 同一個 key 不重複發（帶 chipDelay 也一樣）
- ✔ 〔原始碼〕古戰場、千秋殘局、漕運殘局、千秋起手式：addXP 不再包在 setTimeout 裡，改帶 chipDelay
- ✔ 〔原始碼〕千秋起手式修成：修為、珍品當下發，開箱特效延後（chdGiveRelic 的 fxDelay）
- ✔ 〔原始碼〕鏡像關卡電腦走子：0.7 秒後走之前比對同一盤、同一步、同一個退步計數、走法合法

### test-delete-focus-1126.js

- ✔ 〔行為〕第二層確認：「不要刪」帶 ax-first、「全部刪除」沒有
- ✔ 〔行為〕axmDlgAdd：報讀模式先聚焦 ax-first；沒有就照舊第一顆
- ✔ 〔行為〕改壞驗證：不看 ax-first 時檢查要抓得到

### test-device-checks-1121.js

- ✔ 〔行為〕升級測試：升級後一切正常 → 沒有任何一項不符
- ✔ 〔行為〕升級測試：W01 的狀態（舊 Worker 還接管、舊快取沒清、網頁更新檢查還開著）每一項都列得出來
- ✔ 〔行為〕升級測試：單一項不符就要抓到（例如只剩一個舊快取）
- ✔ 〔原始碼〕升級測試：舊版沒有原生修正的函式時要當成「沒關掉」，不能因為函式不存在就跳過
- ✔ 〔行為〕破圖掃描：連線時看得到的破圖、背景圖解不開、讀取失敗、畫面錯誤都算紅燈
- ✔ 〔行為〕破圖掃描：離線只算看得到的破圖；沒下載過的檔讀不到算提醒（開發者 11/21）
- ✔ 〔行為〕破圖掃描：預設掃 44 個畫面，包含首頁、雲河星槎、十州棋館、對局與設定
- ✔ 〔原始碼〕封測玩家狀態：等預載頁收掉的判斷看的是畫面上的「正在準備棋盤」
- ✔ 〔行為〕PR #12 審查：只准在模擬器上跑——實體手機會被解除安裝、刪掉存檔，要加 --allow-wipe-device 才放行並警告
- ✔ 〔行為〕PR #12 審查：更新視窗要等大廳送 version 才跳，冷啟後至少看 15 秒
- ✔ 〔行為〕PR #12 再審：冷啟後 20 秒內跳出過、後來被關掉的更新視窗也要判紅
- ✔ 〔行為〕PR #12 再審：拿不到讀取狀態碼又沒有紅燈 → 結束代碼 2（測不成立）；有紅燈照樣 1；都正常 0
- ✔ 〔原始碼〕PR #12 審查：掃描會回報 WebView 能不能給讀取狀態碼（舊 WebView 拿不到時整輪當測不成立）
- ✔ 〔行為〕測不成立就回 2：沒帶參數、模式寫錯、找不到裝置都不能被當成通過

### test-devmode-native-1124.js

- ✔ 〔行為〕原生 App：存檔帶來 devMode、全部解鎖、小工具都打開，也一律不是開發者模式
- ✔ 〔行為〕手機網頁（離線版、不是原生）：W33 起存檔帶 devMode、全部解鎖、小工具也一律不是開發者模式
- ✔ 〔行為〕本機開發伺服器 /m（不是離線版）照舊一律是開發者模式；離線版不管有沒有 setNat 都不看存檔

### test-devview-1116.js

- ✔ 〔行為〕〔行為〕兩個開關預設關＝跟玩家一樣；開發者模式關著時開關存了也沒用；自我檢查紀錄最多 30 筆
- ✔ 〔原始碼〕會改變畫面的特例都不再直接看 DEVMODE：解鎖類看 DEVUNLOCK、小工具看 DEVTOOLS、自我檢查用 devNote
- ✔ 〔原始碼〕意見回饋管理照舊只看 DEVMODE；測試台最上面一區「👁 開發者視角」有兩個開關和自我檢查紀錄

### test-dgl-off-1116.js

- ✔ 〔行為〕〔行為〕人間體力關掉：一律當成關閉、沒有修為加成；星芒不再增加、不再變開局靈力；設定裡沒有開關
- ✔ 〔行為〕〔行為〕二十八宿：可以點亮的宿數＝星門圍城第一次打贏過的關數－已點亮；同一關不同難度只算一次；用星芒點亮過的照舊
- ✔ 〔原始碼〕角色卡、黑洞裡的你：有黑洞新規則就用卡冊四條，不寫「上限」、不畫人間兩條；天賦、招式接新規則

### test-dgl.js

- ✔ 〔待分類〕常數：定軌力上限 30、人間每分鐘扣 1、星槎每分鐘回 3、回到 15 才能下船、下棋解題回 2、黑洞過關回 20、星芒上限 20（11/13 晚由 5 提高）、體力低 ≤10
- ✔ 〔待分類〕心定則棋穩：體力三分之二以上修為 ×1.5、三分之一以上 ×1.2（11/16 開發者選「加大獎勵，不另外罰」，門檻原本是滿格／一半，盤查後改成三分之二／三分之一）；零頭累積滿 1 才多給；負數與 0 不動
- ✔ 〔待分類〕人間／星槎／不算：照 07w8 CLK_SHIP_RE（船艙＝下船後算人間），線上大廳、千秋盃、設定不算，黑洞對局另成一區（11/14 起照人間扣）
- ✔ 〔待分類〕扣減：人間每分鐘 1、星槎不扣、不算的頁不動；顯示無條件進位（剛開始還是 30）
- ✔ 〔待分類〕黑洞照人間每分鐘扣 1；扣到 0 記 due、那盤下完（結果出來 2.5 秒後）才化墨退場；退場中不再扣
- ✔ 〔待分類〕黑洞入口：退場中、該退場、歸零都關；其他開著
- ✔ 〔待分類〕黑洞過關一天最多回 20（照實際回到的點數算；人間時辰日界：子時 23:00 換日）
- ✔ 〔待分類〕星槎上每分鐘回 3、上限 30；在人間不會回
- ✔ 〔待分類〕體力低：從 11 掉到 10 發一次 low；走慢倍率 1.6；10 以上照常
- ✔ 〔待分類〕扣到 0：記 due（只發一次 zero）、不會變負數
- ✔ 〔待分類〕退場時機：對局中不退場；結果出來 2.5 秒後才退；不是對局頁馬上退；在不算的頁等回到人間；在船上直接記退場
- ✔ 〔待分類〕下完一盤、解完一題回 2（不超過 30）；扣到 0 那盤下完回的 2 不會取消退場
- ✔ 〔待分類〕化墨退場後：人間的頁擋下來回星槎（首頁、書院茶樓、棋譜、線上大廳、千秋盃照開）；星槎上回到 15 才能下船
- ✔ 〔待分類〕退場中解題、黑洞過關也算回復；回到 15 一樣解除
- ✔ 〔待分類〕關 App 再開回滿：新狀態一律 30、沒有退場
- ✔ 〔待分類〕整段情境：人間連續 30 分鐘、第 30 分鐘正在下棋 → 下完才退場 → 船上歇 5 分鐘再下船
- ✔ 〔待分類〕星芒：上限 20、不會變負；帶進黑洞＝開局靈力加星芒、不超過靈力上限、只扣用掉的
- ✔ 〔待分類〕七星累了的台詞：七位都有（空手動作＋台詞），沒選角用通用句
- ✔ 〔待分類〕對局、解題頁：下棋、殘局解題、古戰場、訓練營、星槎小關算；選單頁不算
- ✔ 〔待分類〕BHTD.boot：td 設定帶 xm＝開局靈力加上去、不超過靈力上限；沒帶跟原本一樣
- ✔ 〔待分類〕〔原始碼〕接線：m.html 在觀星臺後面 include；route 開頭呼叫 dglRouteGate；JOURNEY_KEYS 有 m_dgl；07w 的走路接點；bhtdStart 帶星芒
- ✔ 〔待分類〕〔原始碼〕07i18n：畫面上的固定句子都有英文；名稱不撞；沒有 CR、控制字元、行內 // 註解
- ✔ 〔待分類〕地點頁兩條：人間的地點頁才放（渡口、園子、茶樓、書院、觀星臺、驛站、西市、雅間、棋譜、百科…）；首頁（頂欄已有）、對局解題頁、星槎、不算的頁、關了體力都不放
- ✔ 〔待分類〕二十八宿資料：四象各七宿、順序照傳統（角亢氐房心尾箕／斗牛女虛危室壁／奎婁胃昴畢觜參／井鬼柳星張翼軫），每宿有星座
- ✔ 〔待分類〕點亮一宿：扣 2 星芒、記在 t；星芒不夠說還差幾點、已點亮不再扣；四象點齊、全亮的獎各只給一次
- ✔ 〔待分類〕設定關閉體力：在人間待 40 分鐘定軌力不扣、不化墨退場；換頁不擋；修為沒有加成；星芒照給、照樣能點亮星圖
- ✔ 〔待分類〕體力開著（預設）：地點頁頂欄放兩條、對局頁和首頁不放；滿格修為 ×1.5；人間 31 分鐘扣到 0 化墨退場，之後進人間的頁被擋回星槎
- ✔ 〔待分類〕切換開關：關著的時候不扣、不擋（關掉前在船上歇息的人不會卡住）；再打開不再回滿，接著關掉前的值、關著的時間照星槎上的速度回（11/16，原本切一下就滿）；存在設定 dglOff、不是存檔鍵
- ✔ 〔待分類〕〔原始碼〕接線：設定頁角色分頁呼叫 dglSetRow；觀星臺 gxtSky 開 dglXiuSheet；包一層 setTop 放兩條；角色卡寫到星圖；新字有英文
- ✔ 〔待分類〕角色卡狀態：三分之二以上 ×1.5（full）、三分之一以上 ×1.2（half）、三分之一以下沒加成、≤5 快用完、用完（due）、化墨退場中、設定關掉
- ✔ 〔待分類〕化墨退場倒數：(DGL_BACK − 目前值) ÷ DGL_SHIP 無條件進位；回到 15 以上是 0；跟真的在星槎上歇的分鐘數一樣
- ✔ 〔待分類〕圖示對照表 DGL_ICO：角色卡用到的圖示都在表裡（之後換水墨圖示只改這裡）；卡片程式不直接寫 emoji；沒有寫死的規則數字
- ✔ 〔待分類〕角色卡畫面（整個模組＋假的 sheet）：11/14 極簡版——每塊只有名稱、數字、一條、一句話；刻度、膠囊、來源→用途、加成都收進「？」；黑洞那塊不在卡上
- ✔ 〔待分類〕角色卡五項：頭部名字＋修為 Lv（大字）、紅血、藍血（卡面不寫定軌力、星芒，細則裡才有）、攻擊力與防禦兩格、我的角色頁；讀屏照順序念「體力 30／30」
- ✔ 〔待分類〕我的角色頁「黑洞裡的你」：元氣、靈力上限、每回合回靈、攻擊力、防禦力五格（上 3 下 2）
- ✔ 〔待分類〕畫面上的數字換到陪你走那一位的尺：現在幾點無條件進位（跟原本一樣）、規則裡的量四捨五入至少 1；沒給尺＝照舊 30
- ✔ 〔待分類〕重開 App、切回前景：離開的時間照星槎上的速度回（每分鐘 3）；沒有紀錄＝滿的；當時用完了、還沒回到 15 就照舊歇著；時間倒退不回也不扣
- ✔ 〔待分類〕整個模組（11/16 黑洞新規則：人間那一條改回定軌力，上限固定 30，不再跟黑洞的體力掛鉤）：有沒有陪你走的角色都是 30；節奏、加成照舊
- ✔ 〔待分類〕整個模組：體力記在 store "dgl"（不蓋掉星芒）；重開接著上次的值、照離開時間回；用完了離開，回來還沒回到一半就還在星槎歇
- ✔ 〔待分類〕整個模組：設定關掉平日體力：關掉前記下體力、關著的時候不再記（星芒留著）；再打開接著那個值，不回滿
- ✔ 〔待分類〕定軌力上限不看隊伍、不看天賦（11/16 黑洞新規則：拆掉全隊體力）
- ✔ 〔待分類〕重解已經拿過修為的舊題：不回體力、不給靈力（原本可以反覆解同一題一直拿）；第一次解照舊給；主線重打沒有新星也不給靈力
- ✔ 〔待分類〕一開局就結束的那一盤不回體力：進對局頁不到 1 分鐘就出結果＝不回；下了 1 分鐘以上＝回 2；同一頁連下第二盤從上一盤結束起算
- ✔ 〔待分類〕角色卡：有陪你走的角色時紅條照舊是 n／30（11/16 拆掉全隊體力）；不再寫「關掉 App 再打開就回滿」
- ✔ 〔待分類〕〔原始碼〕體力統一的接線：開 App 接著上次的體力；背景回來補回；每 15 秒與離開時記；修為加成照那把尺；新字有英文

### test-doc-fence.js

- ✔ 〔行為〕說明文件清理後，每份的程式區塊開頭和收尾一樣多，後面的標題不會變成原始碼
- ✔ 〔行為〕清理照舊會丟掉被拿光字的空殼行，正常程式區塊原樣留下

### test-docbtns.js

- ✔ 〔原始碼〕說明按鈕放不下就換行，不再強制一行（不會再衝出框）
- ✔ 〔行為〕〔行為〕說明清單每一項的名稱（去掉開頭圖示）都在 7 個字以內（三欄時放得下，放不下也會換行），檔名都對得到 data/docs 裡的文件

### test-docs-md.js

- ✔ 〔混合〕全部說明文件：沒有原樣的方括號連結、沒有三個反引號的程式碼框
- ✔ 〔行為〕〔規則〕相對連結：別份說明在 App 內打開、截圖變圖片、路徑不安全就只留字
- ✔ 〔行為〕〔規則〕程式碼區塊原樣等寬、HTML 不會被執行；--- 畫成分隔線

### test-dq-store-1209.js

- ✔ 〔行為〕iPhone 和 iPad（含桌面模式）只給 App Store
- ✔ 〔行為〕Android 只給 Google Play，帶 UTM referrer
- ✔ 〔行為〕桌面（沒有觸控的 Mac、Windows）兩家都給，連結另開分頁
- ✔ 〔行為〕原生 App 不顯示
- ✔ 〔行為〕結算卡接上下載列，字典有英文
- ✔ 〔行為〕改壞驗證：拿掉原生判斷、平台判斷寫反、UTM 拿掉，都要抓到

### test-drift-ask-1218.js

- ✔ 〔行為〕〔行為〕手上有一盤沒下完（掌門局 30 手）：偏航按接受先問「繼續那一盤／放棄，開新的／取消」，桌上不動
- ✔ 〔行為〕〔行為〕放棄，開新的＝開星門圍城；繼續那一盤＝回原本那盤
- ✔ 〔行為〕〔行為〕按取消＝不接這場：清偏航記號、回星槎、出那一站的停靠封面（第一次必定偏航只有接受鈕也不會卡住）
- ✔ 〔行為〕〔行為〕新玩家第一次必定偏航（主線還沒開，sg2Drift 走序章那一句）：一樣先問，按取消照常停靠
- ✔ 〔行為〕〔照舊〕手上沒有沒下完的盤：偏航按接受直接開；偏航打完按「再打一次」也直接開（不問）
- ✔ 〔行為〕〔改壞驗證〕拿掉「偏航不帶 force」（照 main）：偏航按接受變回不問、桌上直接換成星門圍城

### test-drift-gxt-return-1218.js

- ✔ 〔行為〕〔照舊〕偏航來的盤、沒去過觀星臺：按「⛵ 星槎回航」回星槎、出三國那一站的停靠封面
- ✔ 〔行為〕〔行為〕偏航來的盤、中途去觀星臺點過星門圍城（gxtFrom＝1）：按星槎回航照樣回星槎、出停靠封面，gxtFrom 清掉
- ✔ 〔行為〕〔行為〕真的從觀星臺來的盤：回航鍵照舊回觀星臺；bhRet 還欠著停靠就留著，星槎頁 bhDockLate 補跑；沒欠的照舊清
- ✔ 〔行為〕〔改壞驗證〕拿掉兩處修正（照 main）：中途去過觀星臺那組變回到觀星臺、停靠 0 次、bhRet 清掉、星槎頁不補

### test-duet-entry-draw-1217.js

- ✔ 〔行為〕第 33 回第 3 步（玩家先走、沒有 lock）：進場當下就畫出這一步指定的局面
- ✔ 〔行為〕對照：第 11 回第 2 步（有 lock）進場照舊畫出 lock 那一步後的局面
- ✔ 〔行為〕改壞驗證：拿掉進場那一次 draw()（改回 main 版），第 33 回第 3 步進場一次都不畫

### test-duet-incense-race-1216b.js

- ✔ 〔行為〕香燒完當場鎖住棋盤：玩家在替走算出來之前點棋不會落子，每一次盤面變動都是輪到的那一方的一步
- ✔ 〔行為〕改壞驗證：拿掉香燒完的鎖（07-legend.js 改回 main 版那一句），玩家剛好落子就同一方連走兩步

### test-duet-undo-relay-timer-1218.js

- ✔ 〔行為〕兩手一方 undo＝1：一開始沒東西可悔；走一步後出「悔棋（剩 1）」，按下回到走之前的局面，用完就不再出
- ✔ 〔行為〕接香 timer＝90：輪到你走就點一炷 90 秒的香；燒完記一次「慢了」，替你走一步紅棋
- ✔ 〔行為〕改壞驗證：duet 不讀 undo、relay 不點香

### test-emu-ready-1127.js

- ✔ 〔行為〕健康的模擬器：8 項全過、照順序、就緒；帶 --aab-apk 會核對 APK、帶 --build 會傳給 CDP 檢查
- ✔ 〔行為〕每一項單獨壞掉：擋在那一項、原因寫得出來、後面的檢查不再跑
- ✔ 〔行為〕模擬器卡死（每個 shell 指令都逾時）：擋在 shell、可以重開；不能被誤判成「不是模擬器」而不重開（11/27 實測抓到的）
- ✔ 〔行為〕沒帶 --aab-apk：不核對 APK、那一項照樣算過但寫明沒核對；沒帶 --build 時 CDP 不比版號
- ✔ 〔行為〕不合格時重開再檢查：重開後好了就放行；一直壞就在 --retries 次後停；重開失敗也停；沒給重開就不重試
- ✔ 〔行為〕重開也不會好的（adb 不能用、不是模擬器、裝錯 APK、版號不對）不重開、直接判不就緒；模擬器卡住的（shell、開機、CDP）照樣重開
- ✔ 〔行為〕重開：確認開得回來（執行檔在、AVD 在清單）才關舊的；正常時用 -avd、-port、冷開機重開並等到開機完成
- ✔ 〔行為〕重開：模擬器一啟動就結束要馬上判失敗、附上輸出；開不了、一直沒開機完成也判失敗
- ✔ 〔行為〕參數：用法錯誤要回 err；預設值合理；--restart-avd 只准模擬器
- ✔ 〔行為〕命令列實跑：用法錯誤回 2；adb 找不到回 1（不就緒），不會回 0
- ✔ 〔行為〕改壞驗證：判斷改鬆了，上面的測試要抓得到
- ✔ 〔原始碼〕emu-ready.js：LF、沒有控制字元；只檢查、不改 P0 工具（不 require、不寫 p0-gate／check-3d）

### test-emu-ready-avd-1202.js

- ✔ 〔行為〕STEPS：avd 排在 emulator 之後、boot 之前（先確認是模擬器，才問它跑的是哪一台）
- ✔ 〔行為〕--restart-avd 要 Android 12，這個埠跑的是健康的 Android 16：擋在 avd、可以重開，後面不再檢查、不啟動 App
- ✔ 〔行為〕--restart-avd 跟這個埠跑的同一台：avd 這一步過，訊息寫出 AVD 名稱與 Android 版本，後面照常檢查到就緒
- ✔ 〔行為〕帶 --restart-avd 卻讀不到 AVD 名稱：不能當成對的那台，擋在 avd、可以重開
- ✔ 〔行為〕沒帶 --restart-avd：不核對是哪一台（讀不到名稱也照常往下），但訊息照樣寫出 AVD 與版本
- ✔ 〔行為〕--expect-android 12，AVD 對了版本卻是 16：擋在 avd，重開也不會好（retryable false）
- ✔ 〔行為〕checkReady：第一次是錯台（16）→ 呼叫重開 → 重開後換成 12 → 就緒；重開了 1 次
- ✔ 〔行為〕makeRestart：原本跑 Android 16、要開 12——emu kill 後等 16 的程序結束，才開 12；不強制結束 16
- ✔ 〔行為〕makeRestart：原本那台 emu kill 之後程序一直在：不開新的、回 ok:false 說明，也不強制結束它
- ✔ 〔行為〕makeRestart：原本跑的就是同一台（只是不健康）——照舊重開，不多等別的 AVD
- ✔ 〔行為〕parseArgs：--expect-android 收版本號，亂填回錯誤
- ✔ 〔行為〕突變：把 avd 核對拿掉（錯台當成對的），上面「16 冒充 12」那項必須抓得到
- ✔ 〔行為〕突變：重開時不等原本那台結束，「原本那台一直在」那項必須抓得到（會去開新的）
- ✔ 〔行為〕--expect-android 12，卻讀不到 Android 版本（getprop 失敗）：不能放行，擋在 avd、重開也不會好
- ✔ 〔行為〕--restart-avd 要完全同名：多了尾巴（_play）或大小寫不同都不算同一台
- ✔ 〔行為〕--expect-android 要完全相等：1 對 16、12 對 12.1、16 對 1 都不算
- ✔ 〔行為〕突變：讀不到版本時放行（release && …），上面「讀不到 Android 版本」那項必須抓得到
- ✔ 〔行為〕突變：AVD 名稱改用 includes、或不分大小寫，上面「要完全同名」那項必須抓得到
- ✔ 〔行為〕突變：版本改用 startsWith，上面「要完全相等」那項必須抓得到

### test-emu-ready-kill-1128.js

- ✔ 〔行為〕挑程序：只挑剛好這個 AVD 的 emulator／qemu-system；名字相近的 AVD、命令列提到 AVD 的 bash 都不挑
- ✔ 〔行為〕卡死的模擬器：emu kill 後程序還在就強制結束，確定沒了才開新的
- ✔ 〔行為〕強制結束也關不掉：照實失敗、說是哪幾個程序、不開新的
- ✔ 〔行為〕emu kill 就關掉了：不強制結束、照常開；查程序失敗就不開新的；沒提供查程序的依賴（舊的注入）照原本流程
- ✔ 〔行為〕改壞驗證：拿掉強制結束、名字只比前綴、不看執行檔名、關不掉照樣開，上面的檢查都要抓得到
- ✔ 〔行為〕別的模擬器還開著：不開新的、說是哪一台；查不到程序也不開；沒有別台才開
- ✔ 〔行為〕可用記憶體不到下限：不開新的；剛好、夠、量不到（macOS）照常開
- ✔ 〔行為〕收掉卡在這台序號的 adb（別台、adb server、不是 adb 的程序不收），再開新的
- ✔ 〔原始碼〕realAdb 逾時用 SIGKILL 收掉 adb
- ✔ 〔行為〕改壞驗證（12/1 補）：不看別台、不看記憶體、不收 adb、adb 序號只比前綴，上面都要抓得到

### test-en-fold-1212.js

- ✔ 〔原始碼〕擂台列有 class ar-row，兩顆鈕照舊（⚔ 挑戰擂主／🏮 千秋印譜）
- ✔ 〔原始碼〕320、375 寬繁中／英文：#acts 按鈕與擂台鈕照層疊算出來都不折、不縮到比字窄、整列可以換行
- ✔ 〔原始碼〕改壞驗證：拿掉新規則、搬到 359px 那條前面、拿掉 m.css 兩條，都會被判出來

### test-en-gaps-1212.js

- ✔ 〔行為〕① 繁體模式：主程式 <script> 的文字節點不被 OpenCC 轉（OpenCC 載好前後送進來都一樣），畫面上的簡體字照轉
- ✔ 〔行為〕① 改壞驗證：拿掉那一行，主程式就被轉成「萬裡長城」「烽火臺」「說唱臺」（就是正式站英文模式看到的字）
- ✔ 〔行為〕① 簡體模式不受影響：畫面上的字照樣轉成簡體
- ✔ 〔行為〕② 修好 zh.js 後還剩的漏翻：渡口讀屏名稱、本站目標、歸位之兆、《雲河七星》卡、畫像長廊圖說都翻得出、沒有中文
- ✔ 〔行為〕② 改壞驗證：拿掉 12/12 補的那一段，這些字串就翻不出
- ✔ 〔行為〕③ 挑戰電腦分頁鈕：練功房那顆帶 data-i18n="cpu.segFree"，英文是一個字的 Practice；別處的「練功房」照舊 Practice room
- ✔ 〔行為〕④ 窄螢幕英文：對局按鈕列（#acts）flex:1 1 auto＋min-width:0＋12px；分頁鈕 .cpu-seg 12px（版面規則最小 12px）；只在 359px 以下、只在英文

### test-en-long-1208.js

- ✔ 〔行為〕① 長篇區塊每一條都翻得出、譯文沒有中文
- ✔ 〔行為〕② 千秋印名稱：朝代名＋印 → <Dynasty> seal
- ✔ 〔行為〕③ 古詩：對照表跟 poems.json 一一對上，英文詩卡有大意、原文不給字典換
- ✔ 〔行為〕④ 07-legend.js、07g-battle.js 英文分支沒有中文
- ✔ 〔行為〕⑥ W362：英文窄螢幕對局頁，對手說明一行、棋規徽章收起時跟 3D 鈕同一列（棋盤不被擠小）
- ✔ 〔行為〕⑤ 改壞驗證：拿掉字典條目、千秋印句型就翻不出

### test-en-missing-1207.js

- ✔ 〔行為〕① 盤查到的介面字串都翻得出、沒有中文
- ✔ 〔行為〕① 回目標題：只換成 Chapter N，剩下的中文只有標題本身
- ✔ 〔行為〕② 07-legend.js 目錄回數英文寫數字；07i2-seal.js 千秋印譜說明有整段英文
- ✔ 〔行為〕③ 改壞驗證：拿掉新加的字典或句型，就翻不出來

### test-en-missing2-1207.js

- ✔ 〔行為〕① 第二輪盤查到的字串都翻得出、沒有中文
- ✔ 〔行為〕② 原生對話框：帶中文的 prompt／confirm／alert 都先過 i18nUi；i18nUi 實跑
- ✔ 〔行為〕③ 改壞驗證：拿掉句型就翻不出；prompt 改回直接寫中文就被抓到

### test-en-park3d-hints-1212.js

- ✔ 〔行為〕① mhShow 地圖提示、朱印標籤：每座園子的城市代進去，都翻得出、沒有中文
- ✔ 〔混合〕② 同檔其他畫面字串、疆域圖例：原始碼找得到、都翻得出
- ✔ 〔行為〕③ 假 DOM：mh-tip 的大字和 <small> 小字都被 i18nApply 換成英文（MutationObserver 新加節點走的同一條路）
- ✔ 〔行為〕④ 改壞驗證：拿掉 07i18n.js 補的那一段，新補的字串就翻不出
- ✔ 〔行為〕⑤ 簡體模式：zh.js 把 mh-tip 的大字和 <small> 小字都轉成簡體（園子容器沒被跳過）

### test-endpage-trim-1211.js

- ✔ 〔行為〕〔行為〕失著後果縮成幾個字（中英文、紅黑、不怪被殺的局面、沒有 rr 不說）
- ✔ 〔行為〕〔行為〕錯步卡：第幾步、哪一手、後果、該走哪一手都在，30 字內
- ✔ 〔行為〕〔行為〕成績只剩一行，下一盤目標照舊存
- ✔ 〔原始碼〕電腦對弈結算只寫修為加多少、快局一行小字；其他模式的結算照舊拿 XPR
- ✔ 〔行為〕〔行為〕改壞驗證：每一種都要抓到

### test-eng-over-1116.js

- ✔ 〔待分類〕〔行為〕數子：正規開局、殘局不算超過；四炮、六炮、八馬、三車、六兵都算超過
- ✔ 〔待分類〕〔行為〕11/16 兵擺在不可能的位置也算（自由擺陣）：紅兵在底三排、或還沒過河卻在 b、d、f、h 路；黑兵對稱；只看真的 90 格盤面
- ✔ 〔待分類〕〔原始碼〕電腦走棋超過就停下說明、不送 Pikafish、不重試；分析直接說算不了

### test-engine-budget-pgn.js

- ✔ 〔行為〕讀 PGN：標籤（含跳脫的引號）、ICCS 著法（大小寫、有沒有連字號）、評語貼在對的那一步、開頭的說明、變著整段跳過、兩盤分開；不合規則的著法記下來不硬讀
- ✔ 〔行為〕讀 PGN：有 [FEN] 的盤從那個局面開始（黑先也可以），不是標準開局；FEN 缺將帥的盤記成讀不懂
- ✔ 〔行為〕讀評語：評等、建議著法、差約幾個兵、走完後的形勢（均勢、半個兵、幾個兵、領先非常多、有殺）；舊名字翻成新的；App 真正的 pgnNote 寫出來的字讀得回來
- ✔ 〔行為〕舊分界線的盤認得出來、照「差約」換成現在的分界線；一方的評級上限跟 App 賽後報告算的一樣；對手類型與「匯出的人是誰」
- ✔ 〔行為〕從 [FEN] 的局面開始評（engine-budget-check.js analyzeGame 認得 g.start／g.startTurn）：第一步是該走的那一方、賽後報告用那個起始盤面；沒給就跟原本一樣是標準開局
- ✔ 〔行為〕重評（假的引擎）：每盤每檔存成 g###.json、時間到會存進度下次接著做、結果跟一次跑完一樣；沒有結果的盤標成沒評；認不得的檔位直接報錯
- ✔ 〔行為〕手機評語 vs 電腦各檔：把「app÷4 那一檔」的結果寫成手機評語，報表就該說手機最像 app÷4（評等、整段評語都 100% 相同，其他檔比較低）；沒評到的步、舊分界線的盤不進主表；分組與混淆表的合計對得起來
- ✔ 〔原始碼〕PGN 版工具只讀 App 的檔、不連網、不內嵌任何棋譜；沿用 engine-budget-check.js 的引擎與評等；寫檔只寫到 --out 與使用者指定的報表
- ✔ 〔行為〕之後再加檔位：同一個資料夾補跑新的檔位，做過的不重做、結果不變；「留雜湊表」的對照檔用另一個引擎、每盤開始清一次，只出現在手機比對、不進預算互比；別的棋譜不能混進同一個資料夾

### test-engine-ios-threads.js

- ✔ 〔行為〕iPhone：共享記憶體一開始就給 6144 頁（384 MB），執行緒照核心數最多 4 條、雜湊 16 MB；建完馬上換回原本的建構子
- ✔ 〔行為〕iPad（桌面版 UA＋觸控）：一樣一次給 384 MB、4 條執行緒
- ✔ 〔行為〕退路：iPhone 一次建不起 384 MB（建構子丟 RangeError）→ 退回 192 MB 起跳＋1 條執行緒，引擎照樣啟動、建構子有換回
- ✔ 〔行為〕Mac 桌機 Safari（沒有觸控）不算 iOS：記憶體照舊 192 MB 起跳、最多 4 條、雜湊 64 MB
- ✔ 〔行為〕Android 8 核：記憶體照舊、4 條
- ✔ 〔行為〕Windows 2 核：照舊 核心數−1＝1 條

### test-engine-start.js

- ✔ 〔行為〕標準開局：照舊是「標準局面＋走過的步」
- ✔ 〔行為〕從殘局開始（章回棋路 P.start）：送「起始局面＋走過的步」，誰先走照 startTurn
- ✔ 〔行為〕局面分析（只帶 fen、沒有 moves）照舊
- ✔ 〔原始碼〕挑戰電腦落子、提示都用 engPos；畫面訊息不放 e.message，細節留在 P.engErr

### test-engine-timeout.js

- ✔ 〔行為〕正常：照常回最佳著與候選，不送 stop、不重置
- ✔ 〔行為〕卡住但叫停就回：超時送 stop，拿到引擎交出的那一步，不重置引擎
- ✔ 〔行為〕完全不回應：不會永遠等——拋出可讀的錯誤、重置引擎；下一次搜尋重新啟動引擎並成功
- ✔ 〔行為〕卡住的那一步不會擋住排在後面的搜尋
- ✔ 〔原始碼〕電腦落子遇到錯誤會隔幾秒自動重試（不是停在思考中）
- ✔ 〔行為〕引擎啟動一直不回（iPad 卡在第一盤）：不會永遠等，逾時拋錯、重置；下一次重新啟動成功
- ✔ 〔行為〕收到 uci 不回 uciok：逾時拋錯、重置；下一次重新啟動成功
- ✔ 〔行為〕abort：卡住的排隊被清掉，之後的搜尋重新啟動引擎、照常回答
- ✔ 〔原始碼〕電腦每一步有總時限、逾時把引擎整個重來；按新局一定解除忙碌（不會連新局都卡在思考中）

### test-entries-findable-1209.js

- ✔ 〔行為〕①快捷列：兩顆紅框刪除鈕＋聯絡與支援，在隱私卡最前面
- ✔ 〔行為〕②快捷鈕點了就點原本那顆；原本的不在就藏；原本的停用時不點
- ✔ 〔行為〕③伺服器刪除鈕改紅框（跟手機刪除鈕一樣）
- ✔ 〔行為〕④設定房間文牒補「📜 開源授權」，點了開 aboutLicSheet
- ✔ 〔行為〕⑤英文字典
- ✔ 〔行為〕⑥改壞驗證：拿掉快捷列、拿掉紅框、綁定不檢查停用、原本的不在卻不藏，都要抓到

### test-ep4-ck-discover-1211.js

- ✔ 〔行為〕〔行為〕閃擊將軍局面：ep4Pos 的答案是讓路的傌（e5），不是真正將軍的俥（e1）
- ✔ 〔混合〕所以說明要寫明「讓路給別的子將軍的也算」：中文說明、英文字典都有

### test-ep4-knight-1211.js

- ✔ 〔行為〕開發者截圖那一題：六個將軍點；被自己的傌擋住馬腳、被黑車佔又擋腳的不算
- ✔ 〔行為〕傌可以吃上去的黑子格子也算答案（照 ep4Pos 出的題）
- ✔ 〔行為〕傌只是當炮架、炮隔山將軍的格子不算
- ✔ 〔行為〕盤上已經有紅傌的題不出；出的題答案是 2～8 格

### test-era-lang.js

- ✔ 〔行為〕朝代（中文模式）：唐朝玩家走首頁、練習賽、塔防、急襲、園子都留在唐朝；石桌往事第一集才換元朝並記 eraUser、跳一次「元末明初」；離開換回唐朝
- ✔ 〔行為〕朝代（英文模式）：唐朝玩家走首頁、練習賽、塔防、急襲、園子都留在唐朝；石桌往事第一集才換元朝並記 eraUser、跳一次「元末明初」；離開換回唐朝
- ✔ 〔行為〕朝代：只有石桌往事的關卡（h01～h36、b2h）換朝代；gx: 十三星系、inn: 驛站、char: 挑戰角色、bt: 星槎對戰、黑洞對戰 bh:gx 一律照玩家自己的朝代
- ✔ 〔行為〕英文模式：主線介面字每一段都翻得出英文（劇情字幕、台詞另列）：07mnq 星槎遠征令、下一步、大禮包、任務卡、札記
- ✔ 〔行為〕英文模式：主線介面字每一段都翻得出英文（劇情字幕、台詞另列）：07mnf 主線電影：任務卡、略過、危機題、儀式標籤
- ✔ 〔行為〕英文模式：主線介面字每一段都翻得出英文（劇情字幕、台詞另列）：07t 星夜茶話會（標題、眼力題、按鈕；台詞另列）
- ✔ 〔行為〕英文模式：主線介面字每一段都翻得出英文（劇情字幕、台詞另列）：07bhtl 黑洞練習賽
- ✔ 〔行為〕英文模式：電影的大字與任務卡、危機題的大字與說明都翻得出來；第一、二章現有劇情字幕全部翻成英文
- ✔ 〔行為〕英文模式：首頁「⛵ 下一步・…」照 mnqNextOf 的每一種狀態（禮包、三段電影、錦囊、補給、贏第一盤、回家鄉、第二章即將開放、開往下一章）都翻得出來；中文模式原樣
- ✔ 〔行為〕中文模式：07i18n 什麼都不裝（沒有 MutationObserver、沒有樣式、沒有語言範圍說明），主線的字一個都不換
- ✔ 〔行為〕英文主線已翻譯，進場不再出現過時的中文範圍提示
- ✔ 〔混合〕英文模式：語言選單（設定頁頂欄 🌐）分兩段寫英文可用範圍與只有中文的範圍，提到主線；朱印標 data-noi18n 不翻（「勝」不會變成 W）
- ✔ 〔行為〕英文模式：頂欄的時辰一律寫成現代鐘點（跟 07w8 clkHH 的鐘點一致，例如申時＝3–5 pm）；24 節氣、登船狀態、停靠朝代、讀螢幕標籤都翻得出來；中文模式原樣
- ✔ 〔行為〕英文模式：頂欄右上的官階（RANKT 各朝全部九品：經典與各朝的「X品官」、秦二十等爵、漢秩祿）與「修為 Lv N」都翻得出來
- ✔ 〔混合〕禮包的「收下」按鈕用自己的鍵（英文 Accept）；別處的「收下」照字典 Received；繁中一字不差
- ✔ 〔行為〕舊 8 碼：下載直接回停用提示，不讀不寫不訂閱任何主題；畫面 xfRecv 看到 8 碼也直接顯示停用提示、不呼叫下載；這支手機的存檔一個字都不動；停用提示有英文
- ✔ 〔行為〕10 碼照常：舊手機產生、新手機從畫面輸入，收到一樣的資料並跳「取代這支手機？」；舊手機自己的存檔不動
- ✔ 〔原始碼〕8 碼停收只動「輸入舊碼」這條路：v4 的下載不再呼叫 v3（xf2Download）、沒有到期日常數；匯出成檔案、讀入檔案、10 碼上傳都沒有碰 8 碼

### test-era-real-op2-1220.js

- ✔ 〔行為〕(a) 目前畫風：park3d 網址、畫布、遮篷跟 main 一樣；第二段走原本 OP_FILM2、讀 data/story0/
- ✔ 〔行為〕(b) 寫實畫風：park3d 用 -real 圖；第二段走新版 OP_FILM2R、讀 data/story0-real/（電影、減少動態、接新旅程、舊玩家補播）
- ✔ 〔行為〕(c) 寫實缺圖：park3d 退同名原圖、記住失敗、別張照舊寫實
- ✔ 〔行為〕(d) 第一段 OP_FILM1 兩種畫風完全一樣
- ✔ 〔行為〕改壞驗證：拿掉分流、story0-real 改回 story0、拿掉退圖，對應檢查都要紅

### test-evidence-shots.js

- ✔ 〔行為〕清單齊全：英文六個畫面＋繁中六個功能、編號不重複、每項都寫要證明什麼與評審細項
- ✔ 〔行為〕兩種尺寸：iPhone 17 Pro Max 440×956 @3x、iPhone SE 375×667
- ✔ 〔行為〕檔名：B<編號>-<id>-<尺寸>.png，符合 manifest 的檔名規則；防爆版頁面都有名字
- ✔ 〔行為〕pngSize 讀 IHDR 寬高；不是 PNG 回 null；sha256 是 64 位十六進位
- ✔ 〔行為〕validateManifest：格式正確的通過；聲明一定要寫「不是實機」
- ✔ 〔行為〕validateManifest：抓得到缺欄位、檔名、重複、SHA-256、種類、時間、網址、尺寸代號
- ✔ 〔行為〕judgeOverflow：沒問題的版面回空陣列
- ✔ 〔行為〕judgeOverflow：文字左右超出元素框＝文字超出元素框；overflow 隱藏時＝文字被截斷
- ✔ 〔行為〕judgeOverflow：上下只超出 3px（字型留白）不算，超出 6px 才算
- ✔ 〔行為〕judgeOverflow：只有 scrollWidth>clientWidth（裝飾撐大）不算；有省略號才算截斷
- ✔ 〔行為〕judgeOverflow：超出父容器；父容器可左右捲、元素浮動定位都不算
- ✔ 〔行為〕judgeOverflow：超出畫面；在可左右捲的容器裡不算；整頁寬過視窗＝整頁可左右捲動
- ✔ 〔行為〕judgeOverflow：文字互相重疊；互相包住、只碰到邊（≤2px）不算
- ✔ 〔行為〕judgeOverflow：文字沒疊到、兩個可點元素框交疊 >4px＝按鈕框互相重疊；不是可點的不算
- ✔ 〔行為〕judgeOverflow：只給讀屏軟體的隱藏區（hide）整個跳過
- ✔ 〔行為〕fitTable：每個防爆版頁面一列、沒量到要寫出來、逐項列元素與文字（| 換掉）
- ✔ 〔原始碼〕只開一個瀏覽器、finally 一定關、每個分頁都設測試房 xq_test、檔名不是 test- 開頭

### test-extra-bgm-1116.js

- ✔ 〔待分類〕〔行為〕今日異象、自由擺陣的局（journey gxd:）放渾天異象；別的局不動；已經在放就不重設
- ✔ 〔待分類〕〔行為〕暗棋放聽雨翻子；樂棚正在放的不動
- ✔ 〔待分類〕〔原始碼〕接點：08b 每步叫 gxdTick；離開對局頁還原；暗棋頁走 xsdBgmOn；離開西市也停暗棋曲；配樂檔與曲名
- ﹣ 略過 〔待分類〕配樂檔與新曲名都在（配樂只放 CDN）（略過原因：沒有 data/bgm 配樂與新曲名（只放 CDN，公開副本沒有））

### test-eye-3d-1125.js

- ✔ 〔行為〕W121-4 沒碰畫面：園子出現 0.3 秒後照常跳出手勢提示、記 parkHint，3 秒後自己收掉
- ✔ 〔行為〕W121-4 截圖情境：開局特效（.kjfx）擋著時玩家先走了一步（按下去）→ 特效收掉後也不再跳提示、不記 parkHint、監聽拿掉
- ✔ 〔行為〕W121-4 小紙條（.mh-tip.on）開著時玩家用鍵盤走子 → 不跳提示
- ✔ 〔行為〕W121-4 園子出現前（過場還在）點的那一下不算：出現後沒再碰就照常提示
- ✔ 〔行為〕W121-4 園子出現後 0.3 秒內就點下去 → 不提示；沒有 whenShown 的舊版 park3d 走 1.2 秒那條也一樣
- ✔ 〔行為〕W121-4 已經看過提示（parkHint 記過）就完全不排、不掛監聽
- ✔ 〔原始碼〕W121-4 06-cpu.js：用到的名稱只在 parkUi 這段區塊內（pkHU／pkHT／pkHO 不成為全域）、沒有 // 註解
- ✔ 〔行為〕W121-6 park3d.js 建立操作提示那一行實跑：抬高、可換行置中、不超出園子寬；字級顏色淡出照舊
- ✔ 〔原始碼〕W121-6 提示底邊高過左下 ▦ 平面棋盤、右下 ＋／－（含 pkHitCss 撐開的 12px 間隔）、「〇〇到〇〇有多遠？」小紙條（兩行）
- ✔ 〔原始碼〕W121-6 只動提示的位置與換行：提示文字、淡出時間、i18n 那句照舊

### test-eye-p3-1125.js

- ✔ 〔行為〕〔行為〕W121-2 開新局卡片開著、卡片上緣右邊會蓋到棋盤：小人先藏起來，不跑到棋盤上
- ✔ 〔行為〕〔行為〕W121-2 卡片上緣在棋盤下面（不蓋到棋盤）：照舊站到卡片上緣、看得到
- ✔ 〔行為〕〔行為〕W121-2 卡片關掉、背後是棋盤：同一格直接站到棋盤外（右下角），不從棋盤上走出去
- ✔ 〔行為〕〔行為〕W121-2 古戰場開打：棋盤剛出現時小人站在棋盤區域，也直接站到棋盤外
- ✔ 〔行為〕〔行為〕W121-2 對照：一直在棋盤畫面、沒有卡片開關時照舊（每兩格閃一次、用走的）
- ✔ 〔行為〕〔行為〕W121-2 對照：沒有棋盤的頁面卡片關掉，照舊散步、不瞬移
- ✔ 〔行為〕〔行為〕W121-3 玩家剛走完（輪到電腦、引擎還沒開算）：狀態列寫思考中，不寫「輪到你」
- ✔ 〔行為〕〔行為〕W121-3 預走照舊：輪到電腦時排了預走，狀態列接「已預走」
- ✔ 〔行為〕〔行為〕W121-3 對照：真的輪到玩家照舊寫「輪到你」、被將軍照舊
- ✔ 〔原始碼〕W121-3 預走的判斷沒改：tap 照舊在「輪到電腦或思考中」時交給 pmvTap
- ✔ 〔行為〕〔行為〕W121-5 手機 375×812（截圖那個版面）：自己跳出來的評等說明上下都會蓋到棋盤／狀態列／工具列 → 不跳
- ✔ 〔行為〕〔行為〕W121-5 對照：不傳 av（點了才出的說明）照舊顯示，位置跟原本一樣（移到狀態列上面）
- ✔ 〔行為〕〔行為〕W121-5 下面放得下（工具列更下面）：改放著法條下方，不蓋棋盤、不蓋工具列
- ✔ 〔行為〕〔行為〕W121-5 上面空間夠、不蓋任何東西：照舊放上面
- ✔ 〔行為〕〔行為〕W121-5 往上會蓋到工具列、往下放得下：換到下面
- ✔ 〔原始碼〕W121-5 只有 tmxFirst（自己跳出來的那個）傳 TMX_AV；其他 tmxBub 呼叫不變

### test-family.js

- ✔ 〔行為〕設定：fmCfg 預設兒童模式關、每次 30 分鐘、晚上 21:30；fmNetOff 兒童模式時回 true
- ✔ 〔行為〕shareIRT：兒童模式開著時，卡關、對局評分、學習進度都不排隊（XQ_ANON_OK 這一道就擋得住）
- ✔ 〔行為〕shareIRT：接上 07x4 的包裝後，兒童模式＝XQ_SELFBANNED，net.js 照停權處理（第二道）
- ✔ 〔行為〕fmKidPurge：丟掉排隊中的匿名資料和玩家登記，意見回饋拿掉 ID／名字／段位／聯絡方式／截圖／頁面，檢舉和刪除請求原樣
- ✔ 〔行為〕玩家登記：reportPlayer 平常會送，兒童模式（或家長關大廳）完全不送
- ✔ 〔行為〕意見回饋：兒童模式時 postForm 只送文字；玩家登記直接吞掉不送；檢舉照送
- ✔ 〔行為〕fmKidGate：兒童模式時千秋盃、線上入座、殘篇閣、觀戰轉到大廳說明頁；同桌對弈、殘局、挑戰電腦照常
- ✔ 〔行為〕net.js：兒童模式（接上 07x4）時不能配對、邀請、報名千秋盃
- ✔ 〔原始碼〕07x4：大廳在 fmNetOff 時換成說明頁，兒童模式有自己的說明（同桌對弈按鈕）；第一次進大廳跳安全須知、設定可重看
- ✔ 〔行為〕兒童模式每次遊玩提醒：20 分鐘到了才提醒；按了 10 分鐘後再提醒；家長可設 20／30／45／60
- ✔ 〔行為〕每次遊玩：切到背景或停著不動 5 分鐘＝休息過，重新算；不到 5 分鐘接著算
- ✔ 〔行為〕跨日重置：每次遊玩、家長加的時間、每天上限、晚上提示都按日期重新算
- ✔ 〔行為〕兒童模式晚上提示：21:30 以後到早上 6 點每晚一次，不擋；隔天晚上再提醒；可以設不提醒
- ✔ 〔行為〕一般玩家：連續 60 分鐘提醒一次（同一段只一次），休息過再算；可以關掉
- ✔ 〔原始碼〕提醒排程：fmTick 有操作才累積；fmTry 先等 fmSafe（下完這盤、換頁）才跳，順序＝時間到＞晚上＞每次遊玩＞護眼
- ✔ 〔行為〕外站：兒童模式時 xqExtOpen 不開、不出家長題；問小帥不查天氣和維基百科，時間、計算、背詩照常
- ✔ 〔原始碼〕文件：family.md 兩邊一樣、逐項列資料零收集；privacy.md 連到它；XQDOC 有 family
- ✔ 〔原始碼〕兒童模式開關要過家長確認題（fmGate）；fmEdit 存檔不會把兒童模式蓋掉

### test-fb871.js

- ✔ 〔原始碼〕871：park3d 沒給 gate 的預設載入畫面就是「小帥（妹）走去園子」，有 gate.title 就換掉
- ✔ 〔行為〕871：車輪戰給棋館 gate（同 simIntro 那張圖）、quietMate，不用小帥的圖
- ✔ 〔行為〕871：parkDraw 跑車輪戰（quietMate）→ 沒有入座運鏡、小帥不打招呼；換一盤也不補播
- ✔ 〔行為〕871：一般挑戰電腦（沒有 quietMate）照舊有入座運鏡和小帥招呼（沒有被一起關掉）
- ✔ 〔行為〕W120：小帥招呼、對手開口延後才說：到時換了頁（ROUTE_N／網址變了）、棋盤已經不在畫面上就不說；還在原頁照說
- ✔ 〔行為〕871 追加：玩家這一側的角色照舊看得到（mate＝myLook），對面坐的是這一桌的棋客
- ✔ 〔行為〕871 追加：十一位棋客的 3D 造型（性別、年紀對得上立牌圖；欄位都是 bot3d 認得的）
- ✔ 〔行為〕871 追加：同一場的棋客座位記住（開場過場、3D、續局一致），新的一場重抽
- ✔ 〔混合〕871 追加：車輪戰頁藏小幫手（.xqbot），離開就恢復，不改小幫手開關
- ✔ 〔行為〕872：漂流瓶每一題的說明都有內容（資料沒缺欄位、欄位名也對）
- ✔ 〔混合〕872：題目頁 #note 不再被選項按鈕擠成一條線（iPhone 高度排版試算）
- ✔ 〔原始碼〕872：jLevel 猜著法、接香猜著法答完都把題目的 note 寫進 #note；沒有說明時不會補冒號
- ✔ 〔行為〕873：tmxVis 不把被可捲框裁掉的記譜當成看得到

### test-fb888.js

- ✔ 〔行為〕888 純計算 zmNat：系統縮放倍數超過 1.01 才算整頁放大（1、1.005 不算；1.2、2 算）
- ✔ 〔行為〕888 07x 自己的兩指縮放：iPad 寬版 cover、程式滿版（上下裁）、三屏長卷鏡頭在右屏，放大 2 倍後都縮得回 1 倍，transform 清乾淨、「還原大小」收起來
- ✔ 〔行為〕888 保險：放大時雙擊回 1 倍；沒放大、也沒整頁放大時雙擊不做事（不動 viewport）；「還原大小」按了回 1 倍
- ✔ 〔行為〕888 已經被系統整頁放大（visualViewport.scale 1.8）：兩指不搶（不 preventDefault、07x 倍數不動）、gesturestart 不擋，系統才縮得回去；沒放大時照舊擋
- ✔ 〔行為〕888 整頁放大的救援：html 加 zm-vvz（圖框改 touch-action:auto）、出現跟著看得到的範圍走的「還原大小」；按了請 iOS 縮回（暫時 maximum-scale=1、0.4 秒後換回），還是放大就提示兩指往內捏
- ✔ 〔行為〕888 回首頁一律回 1 倍：goHome（底部首頁、🏠）先把圖框和整頁放大都還原再回去；網址換回 #/ 也還原，換到別頁不動
- ✔ 〔原始碼〕888 接線：07hmp 整頁放大時不接單指換屏；07x 兩指起手先看 zmNat、雙擊也還原整頁；07x 沒有 // 行內註解；新名字沒跟別的模組撞名
- ✔ 〔行為〕889 回報的 iPhone 669×869（主畫面 App，頂欄＋安全區約 96）：各朝代、各變體首頁都蓋滿畫面寬度，不再是中間一窄條＋兩側模糊
- ✔ 〔行為〕889 填滿寬度時首頁入口都看得到：669×869 元朝冬夜、經典世界秋夜，五個入口（和天上殘影）都在看得到的範圍裡
- ✔ 〔行為〕889 各尺寸選圖結果：iPad 820×1148（888 那台）、iPad 直橫、分割畫面、摺疊機、桌面接近正方形的視窗都蓋滿；手機直向照舊不動
- ✔ 〔行為〕889 門檻：首頁的直向填滿放寬到 1.04、別的場景頁照舊 0.85；寬版 0.89 以下直版、0.89～1.04 原圖、1.04 以上橫版
- ✔ 〔原始碼〕889 接線：07fl xflPort 首頁傳 XFL_HOME_MAX；07z hmwKind 用 HMW_SQ
- ✔ 〔行為〕890 插曲全螢幕頁（.ep-ov）上緣讓開安全區：--safeT＋10px，新版 iOS gapfix 多讓；左右讓開瀏海；底部照舊
- ✔ 〔原始碼〕890 同一種全螢幕故事／對話頁都讓開上緣安全區：插曲 .ep-ov、主線遠征令卡 #mnqCard、黑洞超展開 #bhxPg、主線劇情 #mnvPg、星河 .gx-ov、新手練習 #stqPg

### test-fb897-1115.js

- ✔ 〔原始碼〕找得到 gxtBhBack；黑洞對局的返回鈕交給它決定，別的對局照舊
- ✔ 〔行為〕〔行為〕從首頁或選關進黑洞對局（不是偏航）＝回首頁，不出現星槎入口
- ✔ 〔行為〕〔行為〕還沒登船（沒有航程）就算紀錄寫偏航也回首頁
- ✔ 〔行為〕〔行為〕星槎偏航進來而且有航程＝照舊回星槎
- ✔ 〔行為〕〔行為〕開場序局（bh:xu）一律回首頁；從觀星臺開的一律回觀星臺
- ✔ 〔行為〕〔行為〕存檔讀不到（丟例外）＝回首頁，不會讓對局頁壞掉
- ✔ 〔行為〕〔行為〕河界字：先描深色粗邊、再填亮字，四個字都有、從左到右是楚河漢界
- ✔ 〔行為〕〔行為〕邊夠深、字夠亮、邊夠粗（對比至少 0.6；邊寬不小於字高的 15%）
- ✔ 〔行為〕〔行為〕兩種貼圖大小（手機、電腦）字的相對位置一樣＝正面與鏡像面對得起來
- ✔ 〔原始碼〕正面、鏡像面（朝上）、盤底（朝下）三處的河界都用同一支 drawRiver、同一張貼圖
- ✔ 〔原始碼〕盤底那面有自己的材質：照正面複製再加自發光，正面的材質不動

### test-fdroid-evidence.js

- ✔ 〔行為〕Pikafish：假的成品跟紀錄一致 → 只剩「沒釘版本」的提醒，指令以代碼 0 結束；檔頭、內嵌字串讀得出來
- ✔ 〔行為〕Pikafish：wasm 改一個位元 → SHA-256 不符，指令以代碼 1 結束；改在日期字串上連內嵌日期也抓到
- ✔ 〔行為〕Pikafish：紀錄的雜湊、編譯器、記憶體、旗標跟成品不符 → 各自列出；缺 GPL 授權檔、不是 wasm 也抓到
- ✔ 〔行為〕Pikafish：--rebuilt 自己重編的檔逐位元相同 → 通過；差一個位元 → 不通過
- ✔ 〔行為〕成品：雜湊和版本號都一致 → 代碼 0；index.html 改一個位元 → 代碼 1、指出 html 不一致
- ✔ 〔行為〕成品：release.json 的 sw 雜湊不符、版本號不一樣、不是 JSON、缺檔 → 各回報正確（缺檔代碼 2）
- ✔ 〔行為〕成品：--url 模式從網站下載三個檔（用本機 127.0.0.1 假網站，不連外網）
- ✔ 〔行為〕真的公開倉庫（本機 git origin/main，不連網）：成品跟 release.json 一致、Pikafish 跟建置紀錄一致
- ﹣ 略過 〔行為〕Pikafish 跟建置紀錄一致（W57：原本寫在上一支裡，沒有紀錄時直接 return 會被算成通過，拆出來明列略過）（略過原因：沒有 xiangqi-wasm/build-record.json（Pikafish 重編紀錄只在開發者電腦））
- ✔ 〔原始碼〕foss.md 兩份逐字相同、LF；缺口分「做不到／可以補但還沒做／這輪補了」三類並附重跑指令

### test-figview-ghost-1115.js

- ✔ 〔原始碼〕找得到 FGH、fgGhost；每一格在畫之前叫一次
- ✔ 〔行為〕〔行為〕只有幻影棋客進來：k:pika、k:pika2 有；笑面掌櫃、故事人物、七星、沒有形象都沒有
- ✔ 〔行為〕〔行為〕每個材質換成自己的透明副本：照寫深度、記住原本的透明度，原本的材質不動
- ✔ 〔行為〕〔行為〕慢慢呼吸：透明度在 .53～.67 之間、大約五秒一輪；減少動態固定 .6
- ✔ 〔行為〕〔行為〕每 20 格重看一次：已經換過的不再複製；晚到的模型會補上
- ✔ 〔行為〕〔行為〕胸前字牌（自己每格算透明度）不換材質，只在它算完之後再乘一次
- ✔ 〔原始碼〕跟園子裡的幻影棋客同一組數字、同一個判斷；對局頁點頭像把同一個形象交給檢視視窗

### test-film-tap-1118.js

- ✔ 〔待分類〕開場電影：點畫面有接上，按鈕、選星時不算；找下一站的寫法跟這裡一樣
- ✔ 〔待分類〕開場電影：下一站跨鏡頭、說書人、流星都會停；最後沒有了回 null（交給 ▶）
- ✔ 〔待分類〕楔子電影：點畫面跳下一句，危機題、選擇卡、暫停中不動；不會跳過還沒做的危機題

### test-flags-1123.js

- ✔ 〔行為〕本來關著 halls8，讀到 404／500／429（回應本身帶得出「全開」的內容）、200 但內容是 HTML（JSON 解析失敗）、丟例外：仍然關著，手機裡存的那份不變
- ✔ 〔行為〕本來關著 halls8，讀到格式不對的清單（off 是陣列、有不合法代號、off 是 null、整份不是物件）：整份不採用，仍然關著
- ✔ 〔行為〕逾時：signal 有傳進 fetch，5 秒計時器觸發後 aborted 變成 true；本來關著的仍然關著
- ✔ 〔行為〕舊回應晚到不會蓋掉新的：沒有 AbortController 時，第一次抓（說全開）比第二次抓（說關 halls8）晚回來，結果仍以第二次為準
- ✔ 〔行為〕fetch 同步丟例外不會讓整支模組當掉（串接後才不會拖垮後面的模組）；沒有 AbortController、fetch 永遠不回來時，15 秒後還能再抓
- ✔ 〔行為〕沒有設定檔（main 還沒有 flags.json，回 404）：全部開著、也不寫進手機
- ✔ 〔行為〕設定檔列了 halls8：xqFlag 變關、發 xqflags 事件、存進手機；沒列的照樣開著
- ✔ 〔行為〕抓不到（離線）：用這支手機上一次成功抓到的那份；從來沒抓到過就全開
- ✔ 〔行為〕後來重新打開：設定檔把 halls8 拿掉＝重新開啟，手機裡的舊紀錄也更新
- ✔ 〔行為〕格式不對（off 不是物件、整份不是 JSON 物件、手機裡存壞的）：不採用，維持原狀，不當掉
- ✔ 〔行為〕請求：只向 raw.githubusercontent.com 的 main 版抓、網址只帶時間、不走快取、不帶身分；5 秒逾時
- ✔ 〔行為〕W76：App 回到前景（visibilitychange→visible）會重讀；設定檔改成關 halls8 就跟著關；60 秒內不重抓；切到背景不抓
- ✔ 〔行為〕W76：回到前景重讀失敗（離線）：維持手上那份，不會因為讀不到就把關掉的又打開；iOS 的 Capacitor resume 也會重讀
- ✔ 〔行為〕開源稽核 foss-audit 認得開關清單的網域：raw.githubusercontent.com 歸「自有」，其他 githubusercontent 子網域照舊是未分類（不放寬整個網域）；00f 用的網址的網域就是它
- ✔ 〔原始碼〕開關清單正本 art/flags.json：合法 JSON、預設全開、說明寫明只能關不能開；m.html 在 00-util 後面、01-board 前面載入 00f；沒有行內 // 註解、LF

### test-flags-vm-1203.js

- ✔ 〔行為〕① 抓到「關」就存；重開讀不到照上一次關著；main 改回不關、重開抓到就開回來
- ✔ 〔行為〕② 從沒抓到過、讀不到或格式不對：全開、不寫存檔
- ✔ 〔行為〕③ 格式不對的開關檔整份不採用：手上那份、存檔都不動
- ✔ 〔行為〕④ 回前景：60 秒內不重抓，超過才重抓並套用
- ✔ 〔行為〕⑤ 舊的回應晚到不採用
- ✔ 〔行為〕改壞驗證：開機不讀存檔、不存檔、壞代號丟掉剩下照收、60 秒限制拿掉、舊回應照收，都要抓得到

### test-flex-title-1211.js

- ✔ 〔原始碼〕①m.css 共用標題列 .fx-tl：整列換行、標題不縮不折、旁段靠右可縮；07i18n 英文標題可換行、擂主碑有英文
- ✔ 〔原始碼〕②全站 .sec-t 沒有被改成換行（只有加了 fx-tl 的列才套）
- ✔ 〔原始碼〕③背景下載、讀懂地圖、每月變化、對陣表、擂主碑、正在對戰六處都套上（正在對戰用 data-sec）
- ✔ 〔原始碼〕④大百科 .cx-h、一盞茶 .dq-past、星淵 .bt-dust 各自的 CSS
- ✔ 〔原始碼〕⑤改壞驗證：拿掉標題不折行、拿掉整列換行、拿掉英文例外、每月變化右段加回不折行，都要被抓到

### test-focus-modes.js

- ✔ 〔行為〕被打斷時記什麼：對電腦的棋、同機對下、殘局／關卡；下完的、線上的、連線的、不在對局頁的都是 null
- ✔ 〔行為〕開 App 時能不能直接回去：6 小時內、同一盤還在還沒下完；過期、換盤、下完、已過關、網址怪的都不行
- ✔ 〔行為〕冷啟動要不要直接回去：只在這個分頁第一次打開、網址是首頁、不是自動化瀏覽器
- ✔ 〔行為〕Esc：連按兩下（0.45 秒內）＝老闆鍵；純淨畫面單按一下先等第二下；有卡片時不還原；老闆鍵關掉時單按就還原
- ✔ 〔行為〕三指點一下：正好 3 根、0.6 秒內放開、沒拖動才算；1、2、4 根、拖動、按太久、被取消都不算
- ✔ 〔行為〕老闆畫面的試算表：合計算得對、執行率對、沒有真實公司名稱、圖示是 data 網址
- ✔ 〔行為〕純淨畫面：對局頁右上角有 🎬；點了只留棋盤、名字棋鐘、著法；著法可收；✕ 還原；不是對局頁不套用
- ✔ 〔行為〕純淨畫面：CSS 只留 #pTop、#bbox、#pBot、#strip，結果視窗、卡片、螢幕報讀文字、老闆畫面不收
- ✔ 〔行為〕純淨畫面：在對局頁打開時園子 3D 換平面（重畫一次），關掉換回；Esc 單按 0.46 秒後還原，有卡片時不還原
- ✔ 〔行為〕老闆鍵（電腦）：連按兩下 Esc 換成試算表；標題、圖示、狀態列顏色換掉、靜音、不震、棋鐘停、快捷鍵擋住；再兩下全部換回
- ✔ 〔行為〕老闆鍵（手機）：三根手指點一下換畫面；再三指點一下或長按 A1 0.8 秒換回；兩指不算；設定關掉就不換
- ✔ 〔行為〕中斷恢復：切到背景時記下那盤、棋鐘停；回到畫面棋鐘接著走；停在首頁時清掉記號
- ✔ 〔行為〕中斷恢復：分頁第一次打開、網址是首頁、6 小時內被打斷的那盤還在 → 直接回去、不再問；同分頁重開、過期、深連結都不動
- ✔ 〔行為〕設定頁勾選框：#cleanSw、#bossSw 的 change 事件由這裡存檔並套用；進設定頁時勾選狀態跟著存檔
- ✔ 〔行為〕local.js XQ_pvpPause：同機 10+5 局，背景 10 分鐘鐘不動、這手已用的時間記進存檔、回來接著走；沒在走、不限時、已落旗都不動
- ✔ 〔原始碼〕m.html 在 07hp-haptics 後面 include；02-shell route() 家長時段之後第一個呼叫 fcmBootGo；local.js 掛 XQ_pvpPause
- ✔ 〔原始碼〕沒撞名、route() 會在這個檔載入前叫到的那一串只用 function；長行沒有 // 註解；文件兩份一樣、LF

### test-foss-audit.js

- ✔ 〔行為〕授權全文齊全、沒有追蹤：沒有問題；只出現的元件才檢查
- ✔ 〔行為〕授權全文缺了、GPL 對應原始碼缺了 → 列成問題，指令以代碼 1 結束
- ✔ 〔行為〕追蹤 SDK：Google Analytics、Firebase、Sentry、Facebook Pixel 都抓得到，並標出檔名和行號
- ✔ 〔行為〕沒登記的第三方嫌疑檔：*.min.js、字型、檔頭有別人版權的程式、根目錄不認得的程式
- ✔ 〔行為〕網址分類：EMQX、Google 表單、Open-Meteo、命名空間、範例；不認得的標「未分類」；檔名不會被當成網域
- ✔ 〔行為〕報告：Markdown 表格、App 本身沒有授權檔要照實寫
- ✔ 〔行為〕真的 site/：第三方授權全文和 Pikafish 對應原始碼都在、沒有追蹤 SDK、沒有沒登記的第三方檔
- ✔ 〔行為〕待發布的登記檔：根目錄沒有、src 有同名檔＋授權全文才放行；src 也沒有、放在子資料夾、缺授權全文都擋
- ✔ 〔原始碼〕foss.md 兩份逐字相同、LF；寫明目前不符合 F-Droid 的「從原始碼建置」

### test-gate-siege-3d.js

- ✔ 〔行為〕視角三態：名稱跟舊版塔防同一套；「👁」點一下的順序 全局俯視 → 臨陣斜角 → 純淨平面 → 全局俯視；不認得的值當平面
- ✔ 〔行為〕星門圍城的預設維持平面；選過會記住（存檔鍵 gsvView），不跟舊版塔防的 bhtdView 連動
- ✔ 〔行為〕星門圍城不再一律平面：選了 3D，bhtdFlat／bhtlFlat（08b 拿來決定 PARK_OFF）回 false，park3d 拿到塔防固定鏡頭；選平面照舊
- ✔ 〔行為〕舊版塔防不受影響：它的盤照 bhtdView（沒選過＝全局俯視），星門圍城存什麼都不影響；不是黑洞的盤兩邊都不管
- ✔ 〔混合〕車輪戰的盤不走星門圍城的視角：它的盤不是 journey bh:gs（gsvIs 不認），星門圍城的視角、鏡頭、「更多」那顆都不碰；車輪戰有自己的視角設定（whlView）和自己的 3D 實例，不讀寫 gsvView
- ✔ 〔行為〕每種記號在 3D 的分類：星門、紅圈（砲的目標、入侵、集火、情報）、守門點、補給點、可點的目標、選中底光、落點、準星＝貼地；侵、陣、奪、令、砲、架、定、門 N、補＝直立；漢字牌＝頭頂
- ✔ 〔混合〕gsvMarks 寫到的每一種類名、樣式表裡每一種記號，3D 都有明確的分類：圈和框（寬高照格距 --c 的）一定貼地，徽章 bd 一定直立
- ✔ 〔行為〕規則真的會產生的記號（第 1、3、4 關開局、隔山星砲、卒將號令、集火、守門、定身、部署）每一種都分得到類，星門／侵／陣／奪／令／砲／架／定／補都出現過
- ✔ 〔行為〕gsvMk3：貼地的記號不放字，字另起直立標籤（星門→「門 N」、補給點→「補」）；徽章原樣；選中底光、落點、準星、每顆子的漢字牌；疊放順序 貼地→點擊區→目標鈕→直立→漢字牌
- ✔ 〔混合〕選目標在 3D 上點得到：可點的目標貼地；目標格上有棋子的多一塊直立的透明點擊區（點在角色身上也算），空格（補給點）不用；點擊區排在目標圈下面
- ✔ 〔行為〕gsvPos3：貼地＝格子座標＋矩陣；矩陣算不出來退回直立；「門 N」抬高 .62 格；點擊區＝腳到頭的中點、高度＝腳到頭（至少半格）；其他直立的就在格子上
- ✔ 〔行為〕gsvFrame 平面棋盤：跟原本一樣（類名 gsv-mk、座標照 560×620 的 SVG、沒有矩陣、沒有漢字牌）
- ✔ 〔行為〕gsvFrame 3D 星盤：圈和框用 park3d screenOf 的座標加貼地矩陣（掛 g3）；徽章直立在格子上；「門 N」抬高；漢字牌用 headOf；選中子、落點、可吃目標照 park3d 最後一次畫的選取
- ✔ 〔行為〕gsvFrame 3D：選目標的鈕貼地、角色身上多一塊點擊區（寬 .7 格、腳到頭）；park3d 給不出座標的記號先藏起來；3D 畫面收掉（回平面）下一格就照平面擺
- ✔ 〔行為〕跳字在 3D 上對位：gsvEv 的座標走同一個 bhtdXY（3D＝park3d screenOf、平面＝SVG）
- ✔ 〔行為〕對局中頂欄右上有「👁」視角鈕：寫現在的視角，點一下換下一種並重畫；離開對局收掉；選 3D 時先把 park3d 的鏡頭切過去
- ✔ 〔行為〕專注棋盤模式開著：星門圍城照平面；按了要 3D＝把專注模式關掉再切；純淨畫面／螢幕報讀還開著就不切、講一聲
- ✔ 〔行為〕「更多」選單那顆「去園子下棋（3D）」：星門圍城對局中按了＝切到 3D 星盤（全局俯視）；已經在 3D 時那顆叫「回棋盤模式」、按了回平面；上一次用臨陣斜角就回臨陣斜角
- ✔ 〔行為〕「更多」選單那顆在別的模式照舊：不是星門圍城的對局（挑戰電腦、舊版塔防、離開對局頁之後）不攔，park3d 照原本反過來、叫原本的重畫
- ✔ 〔原始碼〕接線：06-cpu parkBtn 一開頭先問 gsvParkBtn；07bht bhtdParkEx 不是舊版塔防的盤就問 gsvParkEx；頂欄上那顆收起來（有「👁」了），「更多」清單裡那顆不在 #topRight 所以還在
- ✔ 〔行為〕進場時存的就是臨陣斜角（沒再按過視角鈕）：切平面再按「更多」那顆，回的是臨陣斜角
- ✔ 〔行為〕gsvFrame 每 60 格查一次 3D 還在不在、「👁」還在不在：排到這一格之後才做（不在 gsvFrame 裡面重畫）；3D 被關掉就退回平面、鈕被頂欄重畫清掉就補回去
- ✔ 〔行為〕3D 不能用時退回平面：選了 3D 先把 park3d 打開；裝置開不了、載入失敗（06-cpu parkDraw 把 park3d 關掉）→ 視角存回平面、照平面下，不卡住；之後自己再按還能再試
- ✔ 〔原始碼〕版面：3D 區夾在上下兩條 HUD 中間（#bbox 固定定位，park3d 照它的高度排、TDPAD 留邊）；黑洞自由鏡頭的鈕和場名收起來；橫向蓋過黑洞滿版那條規則；過場時記號先藏
- ✔ 〔原始碼〕英文字典補了這次新增的提示（視角名稱沿用舊版塔防原本就有的）

### test-gate-siege.js

- ✔ 〔行為〕同式傷害與數值盾：提案一第十節算術例（23／17／21、盾 20 損 3、第 1 關入侵 8、第 5 關 10），最少 1 在盾之前、盾可吸到 0
- ✔ 〔行為〕七星數值（提案一 5.4）＋等級加成：Lv1 原值、Lv100 最多 HP+80%、ATK+35、DEF+18（11/15 七星改版放大，原本 +5%／+5／+5）；開場靈力 35、每回合 4
- ✔ 〔行為〕關卡：第 1～12 關開局＋星門合法（敵剛好 16 子、紅 8＋後備 8、星門在敵半場、補給點各棋種都有合法點、不照面、沒人被將）
- ✔ 〔行為〕第 2、4、5 關照提案一第七節：數值、開場子數、援軍回合、深度；每關的學習點擺得出來（左先右後、雙門同時、三段解鎖）
- ✔ 〔行為〕七角色 × 十二關 × Lv1／Lv23 都能開局：有合法起手、帶得到本命招、通用招與部署都在
- ✔ 〔行為〕檢查器抓得到錯：子數超過、門格有子、落出將軍會被擋
- ✔ 〔行為〕擒子：回合結束一批結算（卒 4…車 14、照被吃的棋種），擒子回靈 6、每回合收入最多 10；紅子過河不自動扣血
- ✔ 〔行為〕將軍 18、同一星核兩個完整回合內最多算一次；入侵卒：進我方半場先預告，下一回合結束還在才扣 12（九宮 20），最多兩顆
- ✔ 〔行為〕護陣卒：每顆 DEF+20；吃掉那一擊照吃之前的防禦算，之後的每一擊都用拆掉後的防禦
- ✔ 〔行為〕數值盾池：上限 30、兩回合到期、重施取較大剩餘值不相加；冷卻放招那回合不減、每回合最多一招
- ✔ 〔行為〕盾吸收在一批結算裡：盾 20 吃 23 的擒子只損 3；跳字事件帶「盾吸收／損血」
- ✔ 〔行為〕部署後備：20 靈、用掉主要行動（換星樞走）、每局最多 2 次、只能從未上場的後備、補給點要合法；local.js tdRebuild 照 ed.ps 重放換手
- ✔ 〔行為〕星門：門格被紅子擋＝延遲一次；延遲後還擋著＝取消（截援：星樞靈力 −10、第一次截援回 6 靈）；子數合計不超過預算
- ✔ 〔行為〕星核同一批結算同時歸零＝和局（不沿用走棋方勝）；只有一方歸零照常分勝負；八回合無進展判和
- ✔ 〔行為〕回復總量每局最多最大 HP 的 40%（所有回復一起算）；緊急回復 40 靈回 16、冷卻 5、每局 2 次
- ✔ 〔行為〕集火：要兩顆己子都能合法擒到（蹩腳馬不算），當回合真的擒下＋8 基礎、每回合一次；改走別步不退費
- ✔ 〔行為〕35 招都有定義（七位各 5 招、修為 1／6／12／17／23、學會的全部帶）；費用與冷卻照提案二第 11 節
- ✔ 〔行為〕招式：一劍破甲（每局一次、拆護陣）、回營（同一顆子回原位）、神行百里（換完不能照面）、飛燕還巢、馬腿解圍
- ✔ 〔行為〕招式：控制不能排空星樞合法步；定身／迷煙／煙幕照 engine 的 searchmoves 濾掉；銅鎖動了才定身、守門點走進去定身
- ✔ 〔行為〕招式：攻擊招走同一個傷害算式（直路衝鋒、隔子星花、紅馬跳影、長街破陣、花火連環）；回靈招占招、受收入上限，收入滿了不能放
- ✔ 〔行為〕招式：九宮守心、近侍護帥、揚州快步、輪牌護身、青玉護棚、雙燕斜護、拐彎避風、驛鈴回氣、跑腿賺錢、盾陣回靈、庭院小息、當票回春
- ✔ 〔行為〕星樞招：護盾（受擊 ≥8 開，20 靈、冷卻 3；目前沒有關卡用）；卒將號令預告一回合、號令卒被吃就取消（不換目標）
- ✔ 〔行為〕奪靈馬（第 4 關）：真的擒到子才扣你 8 靈力（不夠就扣到 0）；沒標記的馬不扣；只是走到旁邊不扣
- ✔ 〔行為〕隔山星砲（第 5 關新大招）：預告一回合、鎖定砲／砲架／目標；三顆都在、只隔這個架、砲能合法吃到才發動；移走目標、吃砲、吃架（換一顆子當架也不算）、多擋一子、砲被定身都取消
- ✔ 〔行為〕分段（第 5 關）：星樞 HP 降到 60% 解鎖隔山星砲、30% 解鎖卒將號令；只解鎖不當下打、不加兵；還沒發動的預告不被蓋掉
- ✔ 〔行為〕第二章「俥路調度」第 7～12 關：章與關名照提案二第 3 節；數值在提案範圍內；每關的學習點擺得出來；深度不超過 4；星樞不長將（arep）十二關都開（第一章由 GSV.AREP1 一個開關管），第 1～6 關的數值沒動
- ✔ 〔行為〕長驅直入（第二章新大招）：預告一回合、鎖定車和當時的格；車不動、直路一路空到你的底線才發動；擋一子（走棋或部署到補給點）、吃掉車、車離開原位（換到別條空路也不算）、車被定身都取消
- ✔ 〔行為〕斷路令（第二章新大招）：預告一回合、鎖定你最深入的那顆俥；下回合結束還在敵方半場才發動；退回自己半場、俥被吃、飛燕還巢拉回底線都取消，不換目標
- ✔ 〔行為〕護陣車（第 10 關）：在場星樞 DEF+20，兌掉就拆陣；開局它有象看著、正捉著你的俥（兌是兌、不兌要另外想辦法）
- ✔ 〔行為〕第二章星樞選步：不靠將軍把同一個局面走出第三次（長將判負是它自己輸）；自己預告的長驅直入會留著等它發動。十二關都開；不在選關裡的盤（車輪戰登記的 101 以後）沒開、選步照舊
- ✔ 〔行為〕第二章盤上記號：長驅直入＝車標「驅」＋那條路在你底線的口畫紅圈（擋住就不畫圈）；斷路令＝被點名的俥標「斷」＋紅圈；護陣車標「陣」
- ✔ 〔混合〕選關分章：分頁兩顆（章名照提案二）、每章只列自己的六關、每關只有「第 n 關・關名」加一排星；開打前一行寫這一關的三個目標；新關的獎勵照舊（journey 開頭 bh:gs＝不給修為、不回定軌力）
- ✔ 〔行為〕逐關解鎖：第 1 關要先破序章 C1（11/15 七星改版；改版前打過主線的存檔不鎖）、破前一關才開下一關（第二章要破第 6 關）、打贏過的關保持開（改版不把老玩家鎖回去）；鎖住的卡只有 🔒 加一句；開發者模式／本機／主控台 gsvAll 全開；主控台直接 gsvStart 鎖住的關不開
- ✔ 〔行為〕三星：第 1 星＝過關，另外兩顆每關各一個條件（跟那一關的學習點有關）、各自累積；條件逐種判定；舊存檔有勝場沒有星＝1 星；困難版的星另外記
- ✔ 〔行為〕第 2 關第 2 星換成「入侵卒全部清掉」（11/15 開發者決定；原本「部署過後備」太容易）：場上沒有入侵卒、入侵卒的援軍也都落下過或被截掉才算；已經上線過，舊條件下亮過的星不會掉；困難版一起換
- ✔ 〔行為〕困難版：同一關同一個擺法和波次、不加血量；星樞多想一步（最多 4）、不長將、開場靈力 +15、ATK +10，每關再多一招或分段提早；普通版參數原封不動；車輪戰的盤不受解鎖／三星／困難版／不長將影響
- ✔ 〔行為〕星樞選步：一步能打空你的星核就打；會被你下一步將死的步不走；全部合法步都評（不在 Pikafish 前幾名也算）
- ✔ 〔行為〕決定性重播：同一個種子、同一串動作，td 完全一樣（傷害、靈力、冷卻、波次、事件 ID）
- ✔ 〔原始碼〕接線：m.html include、XQ_TD 包一層只轉星門圍城、舊版 bhtdIs 排除、平面棋盤、07bh 結算與結果視窗、入口卡片、local.js 部署換手、testkinds 登記
- ✔ 〔原始碼〕11/15 實機驗收：選關視窗加了難度列、三星條件、鎖關之後比螢幕高，「出戰」掉到畫面外又不能捲——視窗可以捲、出戰鈕黏在底部、鎖住的卡片只留一行

### test-gatesiege-raid-tips-1211.js

- ✔ 〔行為〕v2 沒有性格選步：急襲關資料沒有 ps 欄位，07sg2-siege2.js 不看 ps／psBonus
- ✔ 〔行為〕13～24 關的 say／tip 不再寫星樞的性格
- ✔ 〔行為〕say 提到第幾回合落子，那一回合真的有星門波次
- ✔ 〔行為〕每一句新 say 在 07i18n.js 的 I18N_EN 都有英文，而且只登記一次

### test-gatesiege-tips-1211.js

- ✔ 〔行為〕舊招式名確實是舊表才有：長驅直入、斷路令、隔山星砲、卒將號令都在舊 GSV.ESK、不在 v2
- ✔ 〔行為〕1～12 關的 say／tip 不再提舊規則的招式名和機制
- ✔ 〔行為〕提到的招式名都在 v2 招式表
- ✔ 〔行為〕每一句都有英文：新句子在 07i18n.js 的 I18N_EN，沒改的兩句在外掛字典

### test-gc-native-1117.js

- ✔ 〔待分類〕網頁版：不包 store.set、不掛事件、不呼叫外掛
- ✔ 〔待分類〕UA 像原生 App 但沒有 XQNative（橋接檔沒載到）：也不做事
- ✔ 〔待分類〕原生版：開 App 把存檔裡已有的進度補報一次（id 有前綴、只報 >0）
- ✔ 〔待分類〕同一次開 App：沒變的不再報；存檔變多了（store.set）才報變多的那幾項
- ✔ 〔待分類〕沒登入：不報、不擋；登入後（authChange）才補報
- ✔ 〔待分類〕回到前景（xq-native-resume）重問登入，登入了就補報
- ✔ 〔待分類〕小工具：節氣、茶單三題、完成幾題、連續天數、節氣圖；內容沒變不重送，茶單進度變了才再送
- ✔ 〔待分類〕小工具的節氣圖：停靠朝代用那一朝的首頁圖
- ✔ 〔待分類〕xqqianqiu:// 只認白名單；點小工具（appUrlOpen）開今日茶單
- ✔ 〔待分類〕千秋印譜最下面有「🎮 Game Center 成就」，按了開 Game Center
- ✔ 〔待分類〕成就表：10～20 項、id 不重複、點數 ≤100 且總和 ≤1000、中英名稱與說明都有；排行榜 1～2 個
- ✔ 〔待分類〕不收資料：不連網、不送伺服器、不新增存檔鍵
- ✔ 〔待分類〕建置：加進 m.html 後整份程式語法正確、名稱不撞
- ✔ 〔待分類〕開發者 11/17 選單：排行榜預設不開（會顯示 Game Center 暱稱給其他玩家，客群有兒童），成就照常
- ✔ 〔待分類〕上架原生 App 待辦 N3／N4（11/17）：鑄成金印的觸覺回饋、每日同題提醒開關，都只在原生版裝上
- ✔ 〔待分類〕E 第 19 輪：兒童模式不回報成就；提醒時間不落在家長禁玩時段；英文通知；提醒卡讓開 Home 指示條
- ✔ 〔待分類〕E 第 20 輪 N20-4：已排的提醒落在禁玩時段就改排到還允許的最後一格；沒落在裡面不動
- ✔ 〔待分類〕E 第 20 輪 N20-4：家長事後改禁玩時間（store.set fmCfg）就重排；開機、回前景、打開提醒卡也會檢查
- ✔ 〔待分類〕E 第 20 輪 N20-5：兒童模式不登入 Game Center、不放「🎮 Game Center 成就」鈕；切成兒童模式時把鈕拿掉
- ✔ 〔待分類〕E 第 21 輪 R21-1：改排過的「已改到 hh:mm」每次畫提醒卡都寫（頁面重畫也看得到），有人動了提醒才拿掉
- ✔ 〔待分類〕E 第 22 輪 R22-1：在提醒卡改時間或開關，「已改到」那行當場拿掉

### test-gc-siege-hard-1218.js

- ✔ 〔行為〕全部用「難」打贏（勝場只記在 gsv.h）：序章、第一章、第二章都算滿
- ✔ 〔行為〕易中、難混著打：同一關兩邊都贏只算一次；輸、和不算；模式不對照舊不算
- ✔ 〔行為〕改壞驗證：拿掉修正（只數 gsv.c），全「難」的存檔成就進度是 0

### test-gc-siege-text-1218.js

- ✔ 〔行為〕成就說明列出的 6 關＝選關畫面上原第一章、第二章那 6 關的名稱
- ✔ 〔行為〕改壞驗證：說明換回「第一章全部 6 關」就紅

### test-ghost-game-1116.js

- ✔ 〔待分類〕鬼局：觀眾、沒結果、兩位都離線，最後一步超過 10 分鐘＝中斷；剛連上 15 秒內不判
- ✔ 〔待分類〕不算鬼局：有一位棋手在線、我是棋手、已經有結果、最後一步才 2 分鐘
- ✔ 〔待分類〕看著兩邊都離線滿 10 分鐘也算（tk 被對方手機時鐘弄亂時的後備）；狀態一變才 emit 一次
- ✔ 〔待分類〕接線：2 秒計時器跑 ghTick、對外 XQNet.ghost；local 停錶；09b 名牌、狀態列、回大廳；07z 首頁石桌先放掉舊觀戰

### test-grade-lookup-g2-1217.js

- ✔ 〔行為〕評過的步存在手機裡：換頁回來 /an/lookup 照檢討頁的鍵讀得回來（吃子步帶上一手落點、不吃子步不帶）
- ✔ 〔原始碼〕10-db.js loadGrades 組的鍵：吃子步照 classify 加「|上一手落點」（ltAt）
- ✔ 〔行為〕改壞驗證：/an/lookup 改回只查舊鍵 g:，評過的步就讀不回來

### test-growth.js

- ✔ 〔行為〕快照比對：只列有變化的項目（一列「⚔️ 攻擊力 108 → 110（+2）▲」），沒變化的不顯示；什麼都沒變＝不插
- ✔ 〔行為〕修為升級另外寫一句「修為升到 Lv N！」；攻擊力、技能跟著變的也列出來
- ✔ 〔行為〕體力只比同一次開 App 的（定軌力不存檔）；換了角色不比攻擊、防禦、天賦、技能（靈力照比）；版本不對不比
- ✔ 〔行為〕開 App 時的快照（grwBootOf）：沒有＝記現在的；別次開 App 記的＝只把體力換成現在的；同一次＝不動
- ✔ 〔行為〕對局結束 grwArm 後，第一個結果視窗（cls 有 res）才插成長那一塊；別的視窗、沒結束對局、第二個視窗都不插；顯示完更新快照
- ✔ 〔行為〕殺棋動畫延後的結果視窗（modal 回傳 null）等真的畫出來才插；過了 GRW_TTL 沒有結果視窗＝不插、快照不動（下一盤一起算）
- ✔ 〔行為〕減少動態：不跳數字（不排 requestAnimationFrame），直接是新值；一般情況數字從舊值跳到新值
- ✔ 〔原始碼〕減少動態的樣式：@media (prefers-reduced-motion:reduce) 把 .grw 的動畫全關；升的那列綠色、降的灰色
- ✔ 〔原始碼〕接點：08b 結算先 grwArm（一般對電腦、黑洞塔防、星門圍城、黑洞星樞都從這裡出）；07bhw 車輪戰結算 grwArm 後開結果視窗；05b JOURNEY_KEYS 有 grw；m.html 在 07mnq 後面 include；07i18n 翻得出升級那句
- ✔ 〔原始碼〕模組規矩：前綴 grw／GRW 只在 07grw 宣告；長行沒有 // 行內註解；沒有控制字元
- ✔ 〔行為〕遠征令拿掉：開關 MNQ_PANEL_ON＝false；下一步不會再帶去面板（主線做完＝更多玩法）；萬一有人叫 mnqPanel 也只開配樂收藏，看不到 13 章清單和「即將開放」
- ✔ 〔混合〕千秋大百科「星槎遠征札記」：不再寫「航線亮燈 n／13」、點了開札記清單（不是遠征令）；札記頁的返回鈕回札記清單
- ✔ 〔行為〕配樂收藏搬到設定 → 聲音 → 氛圍（mnqSndRow）：有收藏才出現「♪ 配樂收藏」、點了開收藏；同一處「🎬 再看第一章」點了播第一章；重畫不重複；新玩家什麼都不放
- ✔ 〔原始碼〕遠征令的入口都拿掉：07stq 更多玩法那顆跟著開關、遠征補給的按鈕改開配樂收藏、設定聲音頁叫 mnqSndRow、別的檔沒有人叫 mnqPanel

### test-grw-lv-1117.js

- ✔ 〔待分類〕〔B-8〕新手練習時升到 Lv 2（沒有結果視窗），第一盤 A1 沒升級：不寫「修為升到 Lv 2」
- ✔ 〔待分類〕〔B-8〕這一盤的修為讓等級升上去：照樣寫「修為升到 Lv N！」
- ✔ 〔待分類〕〔照舊〕數值列仍跟上次給玩家看過的快照比（兩盤之間的變化下一盤照樣寫 a → b）
- ✔ 〔待分類〕〔接點〕08b 結算一開始先 grwArm，才 journeyGameEnd（發這盤修為）；grwArm 記下當時的等級

### test-gsv-diff-ask-1218.js

- ✔ 〔行為〕〔行為〕同一關下到一半（易）、改選難再出戰：先問「接著下原本那盤（易）／放棄，照這次選的重開／取消」
- ✔ 〔行為〕〔行為〕選「放棄，照這次選的重開」＝照難開新的一盤；選「接著下」＝原本那盤（易）；取消＝不開、回航記號照原本的
- ✔ 〔行為〕〔照舊〕同樣的難度再出戰：不問、直接接著下原本那盤
- ✔ 〔行為〕〔行為〕收著的那一盤（目前桌上是別種對局）：看 jRedo 記的難度，改選中也先問
- ✔ 〔行為〕〔行為〕強敵關：舊盤沒借將，這次按了借將再出戰＝先問；重開才借到、扣 3 點，接著下不借不扣
- ✔ 〔行為〕〔行為〕新加的字有英文（07i18n 內建字典＋句型）
- ✔ 〔行為〕〔改壞驗證〕gsvStart 不給 jStart ex（照 main）：改選難再出戰變回不問、悄悄接回易的那一盤

### test-gsv-rules-1117.js

- ✔ 〔待分類〕〔查證〕預設的 .modal 不能捲：置中的固定層、沒有 overflow；規則有十幾條（比 iPhone 畫面高）
- ✔ 〔待分類〕〔行為〕gsvInfo：用可以捲的 gsv-rd 視窗、只有「知道了」；點視窗外面（背景那一層）就關，點裡面不關
- ✔ 〔待分類〕〔樣式〕gsv-rd：整層上下捲、放得下時置中（margin:auto）、「知道了」黏在底下
- ✔ 〔待分類〕〔接點〕星門圍城（07sg2 新版、07bhg 舊版）的「規則」「星門預告」都用 gsvInfo

### test-gx-gatepano.js

- ✔ 〔行為〕〔行為〕直式手機用環景版；橫放、平板橫向、電腦、太矮的畫面照舊用橫幅星圖
- ✔ 〔行為〕〔行為〕十三個星系與第十四顆都有位置，都在亮的那一帶裡、不出界；一圈在手機上大約兩屏半到三屏
- ﹣ 略過 〔混合〕去背圖的尺寸跟出圖工具記的一樣（位置表是照這些尺寸排的）（略過原因：去背圖只在開發者電腦與 CDN，公開副本沒有 art/gxgate）
- ✔ 〔行為〕〔行為〕星球兩兩不重疊（繞過接縫也算），星名也不會壓到別顆星
- ✔ 〔行為〕〔行為〕順序：從黑洞往右繞一圈就是解鎖順序，第十四顆在搖光與開陽之間（黑洞的對面），最後回到黑洞口的北辰
- ✔ 〔行為〕〔行為〕每顆星都夠好點：手機上按鈕不小於 56×56（最小的球也超過 44）
- ✔ 〔行為〕〔行為〕拖曳的位置換算：置中、繞一圈回到原位、一圈只出現一顆、環上走最短的那一段
- ✔ 〔行為〕〔行為〕一開頁對準下一顆要打的：沒星印是紫淵，一路往下，九個全破是第十四顆
- ✔ 〔行為〕〔行為〕星球按鈕的狀態：已得星印、下一顆、鎖住、星軌未通各有樣式與報讀文字；北辰沒有去背圖
- ✔ 〔行為〕〔行為〕說明卡（兩版共用）：未通的星、還沒輪到的星引言換成批註；輪到的、打過的照舊是主宰的話；鎖住時三顆鍵不能按
- ✔ 〔原始碼〕新模組接在星系模組後面、包住 gxMap；出錯或圖載不到退回橫幅星圖；拖曳放手不算點到星
- ✔ 〔行為〕〔行為〕石碑過場的時間表：完整版各段依序、不超過 5 秒；減少動態或這次已經看過＝簡化版，不超過 1.6 秒
- ✔ 〔原始碼〕點星圖石碑＝播過場再開選星頁；點一下跳過、離開這一頁就收掉、不支援動畫的瀏覽器直接開

### test-gx-parkinfo-1115.js

- ✔ 〔行為〕〔行為〕紫淵裡點遠方：跳紫淵的說明卡（守關的、規則、過關條件、他的話），不是山水亭橋
- ✔ 〔行為〕〔行為〕開放的九個星系與第十四顆都有自己的卡；遠景上的地標、地名代號也走星系的卡
- ✔ 〔行為〕〔行為〕星系裡點別的東西（對手、自己、石桌、茶杯、小黑洞）不攔，照原本的走
- ✔ 〔行為〕〔行為〕不在星系（一般園子、還沒開 3D）：一律不攔，遠景照朝代的說明
- ✔ 〔原始碼〕parkInfo 在撿珍品、朝代說明之前先問星系；場景參數帶星系代號

### test-gx-resume-1216c.js

- ✔ 〔行為〕紫淵用「easy」開局走一步、回星圖改點「hard」接回同一盤，贏了星印照開局那一檔（t=0）
- ✔ 〔行為〕紫淵用「hard」開局走一步、回星圖改點「easy」接回同一盤，贏了星印照開局那一檔（t=2）
- ✔ 〔行為〕北辰第 2 盤（已破星核）下到一半，回星圖再點北辰接回同一盤，贏了就是連贏兩盤、拿星印
- ✔ 〔行為〕對照：沒有沒下完的盤時，點星照這次選的檔位開新局

### test-gx-shuffle-fair-1218.js

- ✔ 〔行為〕盤查原例（紅 b2b7 吃車、對方吃回後再吃回淨賺一車）被擋下
- ✔ 〔行為〕抽 800 次：每一種排法第一步的吃子淨賺都不超過一個兵；不同排法至少 5 種；局面合法、32 子、沒有一開局被將
- ✔ 〔行為〕確定性：同一個種子抽出來的序列一模一樣
- ✔ 〔行為〕不會無窮迴圈：rnd 一直回同一個值也會停（最多 GX_SHUFFLE_TRIES 次），都不行就退回第一次抽到的排法
- ✔ 〔行為〕沒有 core（舊的單機頁、測試 vm）：照原本一抽就用，跟 gxShuffleRaw 同一個結果
- ✔ 〔行為〕改壞驗證：把「淨賺超過一個兵就重抽」的門檻拿掉，抽出來的排法就有第一步白吃子的

### test-gx-yuxiu-nodraw-1217.js

- ✔ 〔行為〕題庫裡真的有「有救」題（不然這支測不出東西）
- ✔ 〔行為〕第 13～18 級抽 400 輪，一次都不抽到「有救」題；其他題照常抽得到

### test-gxd-again-level-1216b.js

- ✔ 〔行為〕今日異象：航行難度「破陣」（+2）、「聽書」（−3）、「千秋」，連按 4 次再挑戰一次，級數都跟第一盤一樣
- ✔ 〔行為〕自由擺陣「同一陣再下」：破陣、聽書都不會一盤比一盤強／弱
- ✔ 〔行為〕開法紀錄不在（重新整理過）也照第一次開局的算法：今日異象一律標準、自由擺陣照上次選的難度，級數不往上疊
- ✔ 〔行為〕航行難度「入局」（dx 0）照舊：每一盤同一級

### test-gxd-daily-1116.js

- ✔ 〔待分類〕〔行為〕今日異象：臺灣日期當題號；同一天陣容固定（換一支手機、重開 App 都一樣）、隔天換一套；跟引擎 dailySetup 同一題
- ✔ 〔待分類〕〔行為〕自由擺陣點選：仕相只能放綠點、帥只能搬不能拿掉、16 子滿了要先拿掉、同一種再點一次＝拿掉
- ✔ 〔待分類〕〔行為〕自由擺陣送出前一律問 validateSetup：標準陣 47.5 分可以開戰；超過預算、少子、仕不在仕位都擋下來（錯誤訊息照引擎）
- ✔ 〔待分類〕〔行為〕jStart 參數：玩家執紅、紅先；lv.fen 只留棋盤（local.js parseFen 剛好 90 格）；今日異象標準級、自由擺陣三檔；journey 名稱
- ✔ 〔待分類〕〔行為〕自由擺陣開局前先看到（11/16 開發者選單）：「換一種」一定換一種風格重抽、每次都合法；按「確定開戰」才 jStart
- ✔ 〔待分類〕〔行為〕結算：今日異象記當天成績（盤數、贏、最快幾回合）；每天第一次贏另給 40 修為、同一盤只算一次；隔天重算；午夜後下完的舊題不蓋掉今天
- ✔ 〔待分類〕〔行為〕結果視窗與 3D：今日異象「再玩一次／回觀星臺」、自由擺陣「同一陣再下／重新擺陣／回觀星臺」；3D 是星空背景，點遠方有自己的說明
- ✔ 〔待分類〕〔原始碼〕存檔鍵：模組寫的三個鍵都在 JOURNEY_KEYS（05b 另一行 push，清單字面不動）
- ✔ 〔待分類〕〔原始碼〕接線：include 在觀星臺之後；觀星臺兩個入口開張、各有短過場；返回鈕回觀星臺；08b 結果視窗；包 journeyGameEnd／jName／gxParkEx／gxParkInfo；沒有行內 // 註解

### test-gxd-daily-retry-1217.js

- ✔ 〔行為〕那兩天擺得出合法陣容、同一天每次一樣（core.js 檢查）
- ✔ 〔行為〕前 3000 天跟 main 版逐天比：只有原本丟例外的兩天不同
- ✔ 〔行為〕改壞驗證：dailyGen 換回 genSetup（main 版），那兩天真的丟例外

### test-gxd-free-keep-1218.js

- ✔ 〔行為〕選「⏳ 繼續那一盤」：接回第一盤，結算視窗寫輕鬆、兵海
- ✔ 〔行為〕選「取消」：手上還是第一盤，結算視窗照樣寫輕鬆、兵海
- ✔ 〔行為〕選「放棄，開新的」：新的一盤記成挑戰、炮陣
- ✔ 〔行為〕改壞驗證：拿掉修正（結算視窗照 main 版讀 gxdFree 的 m、opp），繼續那一盤的結算視窗變成挑戰、炮陣

### test-gxt-exit-1117.js

- ✔ 〔待分類〕〔重現〕從今日異象／星門圍城的結果視窗回來（上一頁＝#/journey/play）：出口仍寫「🏘 回棋鎮」，不是「↩ 回園子對局」
- ✔ 〔待分類〕〔對照〕拿掉修補（出口不寫死去處）就會變成「↩ 回園子對局」
- ✔ 〔待分類〕〔照舊〕第一次從首頁進來、從找地方進來：都寫「🏘 回棋鎮」；按了直接 goHome（不是瀏覽器上一頁）
- ✔ 〔待分類〕西市出口寫死回首頁（11/17 第 4 輪 D P2-4，跟觀星臺同一招）、茶坊照舊

### test-gxt-fx-1116.js

- ✔ 〔行為〕〔行為〕時間表：第一次約 2.7 秒、之後約 1.7 秒、減少動態約 1.1 秒；都比星碑共鳴的完整版短
- ✔ 〔行為〕〔行為〕三件器物各一句話（14 個字以內、互不相同），位置都在場景圖裡
- ✔ 〔行為〕〔行為〕沒有場景可以播（測試環境、不支援動畫的瀏覽器）時，三個入口照樣直接打開各自的畫面
- ✔ 〔行為〕〔行為〕定軌力用完：渾儀與天頂黑洞先擋，不播過場；二十八宿不受影響
- ✔ 〔原始碼〕過場的接線：每件器物第一次才播長的；點一下跳過；離開這一頁就收掉；跟星碑共鳴不會同時播

### test-gxt-unlock-1116.js

- ✔ 〔行為〕星門圍城任何一關贏過（易中記在 c、難記在 h、各難度記在 v2）觀星臺就出現
- ✔ 〔行為〕只輸過、和過、什麼都沒打，觀星臺都不出現；舊的解鎖條件照舊
- ✔ 〔原始碼〕sg2End 把勝場寫進 gsv 的 c／h（易、中進 c，難進 h）和 v2，存檔鍵是 gsv
- ✔ 〔行為〕11/16 hspx P1：第一次起航必定偏航的記號 bhDrift1 跟著存檔走（開新旅程清掉，舊旅程用過不影響新旅程）

### test-gxt-where-1117.js

- ✔ 〔待分類〕〔前提〕觀星臺首頁入口只在時光之苑、星槎不放熱點、找地方有觀星臺那一格（所以文字要指向這兩個地方）
- ✔ 〔待分類〕〔偏航視窗〕不再寫「棋鎮右邊」，改指向時光之苑橋右邊與頂欄的 🗺 地圖
- ✔ 〔待分類〕〔過場・純函式〕ulkWhere：不在時光之苑才回「在哪裡」那一行；在時光之苑回空字串
- ✔ 〔待分類〕〔過場・行為〕停在漢朝棋鎮播觀星臺：字幕多一行指向時光之苑；停在時光之苑照舊只有地名＋一句
- ✔ 〔待分類〕〔接線〕字幕那一行有樣式（金色、跟那一句隔開）
- ✔ 〔待分類〕〔原始碼〕偏航視窗與解鎖過場的指路文字不含 🗺（會被換成大圖示）

### test-handoff-facts.js

- ﹣ 略過 〔行為〕評比循環工具不在這個副本，跳過（略過原因：沒有 handoff-facts.js）

### test-haptics.js

- ✔ 〔行為〕節奏：八種都有、彼此不一樣；走不了最輕、落子最短、對局結束比走棋長
- ✔ 〔行為〕走完一步：落子短一下、吃子雙短、將軍兩短一長；看到將死等 0.3 秒震「將死」
- ✔ 〔行為〕將死後 0.3 秒內收到 xq-result：改震勝／敗，不震「將死」；震過將死 1.5 秒內的結果不再疊
- ✔ 〔行為〕對局結束 xq-result：win／lose／draw 各自的節奏；不認得的 detail 不震
- ✔ 〔行為〕點了不能走的地方：選了子、點到空格或對方不能吃的子＝走不了；可走的點、自己的子（換選）、同一顆、沒選子都不震
- ✔ 〔行為〕連點太快只震一次：落子 80 毫秒、走不了 400 毫秒、將軍 1 秒；時間倒退當作沒震過
- ✔ 〔行為〕開關 haptic＝false：落子、將軍、走不了、結束、按鈕小震動 vibrate() 全部不震；預設是開
- ✔ 〔行為〕剛震過這裡的節奏 0.45 秒內，舊的 vibrate()（將軍印章、殺棋動畫）不蓋掉；之後照常
- ✔ 〔行為〕App 在背景、還沒點過畫面（瀏覽器規定）都不震；navigator.vibrate 丟錯也不出錯
- ✔ 〔行為〕不支援震動（iPhone Safari 沒有 navigator.vibrate）：每個入口都不出錯、回 false；說明照實寫 iPhone 不會震
- ✔ 〔行為〕設定頁的開關 #hapSw：勾選＝存 haptic true 並試震一次；取消＝存 false、不震
- ✔ 〔混合〕接線：01-board 能下的棋盤走完一步叫 hapMove、tapGo 叫 hapTap；00-util vibrate 先問 hapHush；m.html 有 include
- ✔ 〔原始碼〕沒撞名：07hp 宣告的名字別的模組都沒有；長行沒有 // 註解；文件 sound.md 兩邊一樣、照實寫 iPhone 不會震

### test-health-funnel.js

- ✔ 〔行為〕新手流程檔：同一台取步驟最多的那筆；測試資料、壞行、沒有 open 的不算
- ✔ 〔行為〕漏斗：人數、佔首次開啟、比上一階段、中位耗時
- ✔ 〔行為〕健康紀錄的新手流程也算進漏斗；兩種來源各幾筆分開寫
- ✔ 〔行為〕回訪：第 2 天＝第一次開啟的隔天有開；第 7 天；還沒到那天不算進分母
- ✔ 〔行為〕回訪率只算確定是新裝的（有新手流程、recordingSince 晚於健康紀錄上線那天）
- ✔ 〔行為〕功能觸達：用過那組任一頁就算；第一次用到取最早那頁的中位數
- ✔ 〔行為〕讀健康紀錄：一份、陣列、每行一份都收；不是 xq-health-v1 的不收
- ✔ 〔行為〕跟 App 真正匯出的格式對得上：在模擬手機跑 05c-health.js 匯出，再丟進報告
- ✔ 〔行為〕報告：樣本少於 30 筆要寫「樣本只有 N 筆，不能下結論」；沒有健康紀錄就寫算不出來，不編數字
- ✔ 〔行為〕匿名健康摘要彙整：依版本分、有出錯比例、測試資料不算
- ✔ 〔行為〕指令列：讀指定的新手流程檔和健康紀錄資料夾，--out 寫出 LF 的報告
- ✔ 〔原始碼〕漏斗報告兩份逐字相同、LF

### test-health.js

- ✔ 〔行為〕開 App：記一次開啟、首頁一次、啟動毫秒；格式和版本都有
- ✔ 〔行為〕換頁：只記網址 # 後第一段的頁面名；奇怪的字、大寫、中文、太長的一律不記
- ✔ 〔行為〕錯誤：記次數；訊息只留前 80 字，檔名去掉網址參數和路徑
- ✔ 〔行為〕資源：圖片、程式、資料檔分開算個數、KB、失敗、最慢；不認得的類型不記
- ✔ 〔行為〕卡頓：長任務次數和總毫秒
- ✔ 〔行為〕隱私：匯出不含名字、裝置代號、存檔、網址參數；整個過程沒有任何網路呼叫
- ✔ 〔行為〕存在本機：store "health" 寫進 localStorage；重開 App 接著累計；清除歸零
- ✔ 〔行為〕使用天數只留最近 60 天
- ✔ 〔行為〕畫面：設定 → 隱私的按鈕打開摘要，有複製、存成檔案、清除、關閉；功能名稱翻成中文
- ✔ 〔原始碼〕設定頁隱私卡片有按鈕、m.html 有引入；隱私說明寫了這一項
- ✔ 〔行為〕〔文件〕隱私說明裡的匯出範例，欄位跟 App 真正匯出的一模一樣（兩層）

### test-hint-fail-refund-1217.js

- ✔ 〔行為〕引擎丟錯、用今天的次數：今天的次數不扣、不記 hintmark、那關不記用過提示
- ✔ 〔行為〕引擎丟錯、今天用完了改用庫存：庫存不扣
- ✔ 〔行為〕引擎算出來：今天的次數扣 1、記 hintmark、標出提示
- ✔ 〔行為〕引擎算出來、今天用完了：扣庫存 1 顆
- ✔ 〔行為〕沒有次數也沒有庫存：照原本跳「用完了」、不問引擎
- ✔ 〔行為〕改壞驗證：換回 main 版（先扣再問引擎），引擎丟錯時次數、庫存被扣、記了 hintmark

### test-home-art-toggle-1219.js

- ✔ 〔行為〕hmDir：預設、存 real、存 now／別的值、localStorage 丟錯、store 本身丟錯
- ✔ 〔原始碼〕m/*.js、src/*.js 的程式碼裡沒有寫死的首頁圖目錄（只有 hmDir 本身）
- ✔ 〔行為〕寫實：07z hmwSrc（直版、橫版、經典橫版、原圖）、07hmp hmpSrc 都換成 homemap-real；目前照舊
- ✔ 〔行為〕寫實：07y 石桌過場（兩種世界）、07gc 小工具節氣圖都換成 homemap-real，石桌過場仍過得了 park3d 的篩選
- ✔ 〔行為〕首頁小膠囊：預設顯示「🖼 寫實」，按了存 real、toast、重畫首頁；之後顯示「🖼 目前」，再按切回
- ✔ 〔原始碼〕12/21 切換鈕搬到頂欄：底部那一列不再放它；首頁才放、跟帳號鈕（☁）包在同一欄、畫風在前；帳號鈕照舊；400 寬以下上下疊
- ✔ 〔行為〕頂欄：畫風鈕跟帳號鈕同一欄、畫風在前；帳號鈕晚來也收進來；重畫不重複；別的頁不放；離開首頁帳號鈕放回原位
- ✔ 〔原始碼〕頂欄接線：離開首頁靠 hashchange 清掉；500 寬以上有字時不再放圖示；hm-ic／hm-st 兩種收合樣式
- ✔ 〔行為〕hmArtFit：照 CSS 放得下就不動；有字會截標題就只剩圖示；圖示還會擠到換行或被星晷小字蓋就上下疊；都不行挑最好的
- ✔ 〔混合〕設定頁「首頁畫風」一列（目前／寫實），設定房間放在支摘窗；按鈕事件存 homeArt、更新 .on、toast
- ✔ 〔行為〕英文字典：首頁畫風、目前、寫實、小膠囊讀螢幕名稱、兩句 toast 都有英文
- ✔ 〔混合〕改壞驗證：把呼叫點換回寫死的 data/homemap/、hmDir 不認 real、設定頁拿掉那一列，都抓得到
- ✔ 〔行為〕寫實模式入夜色調照開：sw7Fill 對 homemap-real 首頁圖有 sw7-night，跟 homemap 一樣（對照組）
- ✔ 〔行為〕寫實模式刻意關閉（開發者 12/19 選單）：朝代殘影 cyPage、點圖物件卡與粉牆黛瓦小故事（07w6b）、夜景詩句（07w6c）不認 homemap-real；水墨照舊（對照組）
- ✔ 〔行為〕sw.js 外觀快取（xqlab-look）收 homemap-real：寫實圖跟水墨圖一樣不跟版本走；不相干的資料夾照舊不收
- ✔ 〔混合〕改壞驗證（B1、B2）：sw7Fill 不認 homeReal、sw.js 拿掉 homemap-real、該關的 cyPage 改成會認寫實，都抓得到
- ✔ 〔原始碼〕疊成一欄時這一欄和 #topRight 都靠上；07z 包住 07w8 的 clkFitH（先放寬小字框、再量、再把小字移到鈕下面）
- ✔ 〔行為〕hmClkClear：疊成一欄時小字框放寬到 #topRight 右緣，小字哪一行疊到鈕就把標題底下留白和 max-height 一起加到移到鈕下面
- ✔ 〔行為〕hmClkClear：並排（英文 440、中文 320）疊到鈕 → 先加 hm-up 讓鈕靠上再量；靠上就讓開了就不加留白，還疊才加；前置步驟先拿掉上次的 hm-up
- ✔ 〔行為〕hmClkClear：星晷沒開、首頁沒有畫風鈕（別的頁），都跟 main 一樣不動
- ✔ 〔行為〕hmClkClear：換到別頁（這一欄 70ms 後才拿掉）不放寬、不量；連叫兩次 clkFitH 留白不疊加；#topRight 疊在星晷框上面點得到（審查 #876）
- ✔ 〔混合〕改壞驗證：不放寬、不加 max-height、#topRight 的鈕不算、兩種靠上拿掉，都抓得到（原樣是對照組，要過）

### test-home-bar-1115.js

- ✔ 〔原始碼〕順序：加到主畫面（有才放）→ 快速對局 → 回報問題；回報問題不再跟加到主畫面擠同一列
- ✔ 〔原始碼〕回報問題跟上面兩顆同一家：一樣寬、同一個圓角變數、粗邊、大字，本身就夠點（不小於 44）
- ✔ 〔原始碼〕三顆的底都帶透明度（0.7～0.85 之間）

### test-home-c1-tap-1117.js

- ✔ 〔待分類〕〔樣式〕有走路角色時，底部那條（含「📖 第一章」）在角色按鈕、💬 上面，在入口標籤、泡泡、小選單底下
- ✔ 〔待分類〕〔接點〕shw-iso 加在首頁 P（shwMount 的 root），底部那條是 P 的直接子元素、「📖 第一章」在底部那條裡

### test-home-gate-imgv-1216.js

- ✔ 〔行為〕首頁石桌過場：兩種首頁圖都帶 ?v=HM_IMGV，而且過得了 park3d 的篩選
- ✔ 〔行為〕park3d 篩選：其他字元照舊擋掉
- ✔ 〔行為〕改壞驗證：過場圖拿掉版號、或 park3d 篩選退回舊版，都抓得到

### test-home-menu-back-1222.js

- ✔ 〔行為〕選單開著按返回鍵：先收選單，再按一次才退出
- ✔ 〔行為〕地圖開著按返回鍵：先收地圖，再按一次才退出；✕ 收起不留多的一筆
- ✔ 〔行為〕點選單外面、按 Esc：只收選單，底下的東西不會被點到
- ✔ 〔行為〕選單裡的畫風、帳號鈕照常；換頁後按一次返回就回首頁
- ✔ 〔行為〕別的頁開地圖不登記（迷宮、名冊自己管上一頁）
- ✔ 〔原始碼〕墊層樣式；真的 stmOpen 有登記返回鍵
- ✔ 〔混合〕改壞驗證：每種改壞都要抓到（原樣是對照組）

### test-home-order.js

- ✔ 〔行為〕首頁入口照「由上到下、同一列由左到右」：雲河星槎 → 對戰（觀星閣）→ 學習（藏譜石窟）→ 今日推薦 → 同桌對弈
- ✔ 〔行為〕座標表以後改了也照位置排：上% 差 6 以內算同一列（列內左到右），超過就換列；同一點照原本順序
- ✔ 〔行為〕底部那一條永遠排最後：角色按鈕、💬、角色小選單、我的角色之後才加進來，也插到它前面
- ✔ 〔行為〕一開始就有東西排在底部條後面（例如先畫了角色）：hmTail 一呼叫就排好；沒有底部條就什麼都不做
- ✔ 〔行為〕主張紙條（圖最上方）排在入口前面，旁白先念它
- ✔ 〔原始碼〕首頁入口照 hmFocusOrder 產生、畫面座標照舊用 HM_SPOTS（11/13 起 iPad 寬版圖用 hmwSpots 那一組，原圖 hmwSpots("")＝HM_SPOTS，見 test-home-wide.js）；homeMap 最後呼叫 hmTail

### test-home-pano.js

- ✔ 〔待分類〕挑不挑長卷：只有千秋時光之苑＋原圖（不是 iPad 寬版）＋這個變體有長卷；沒有就退回單張
- ﹣ 略過 〔待分類〕登記的每個變體都有左右兩屏的圖（864×1376＝一屏 768＋多蓋中間那屏 96），中間那屏也在；而且工具的 BAND 跟樣式的 112.5% 對得上（略過原因：要讀只在開發者電腦的出圖工具 tools/homemap_pano.py 和 art/homemap 原圖（公開副本沒有；開發者電腦上照跑））
- ✔ 〔待分類〕鏡頭跟角色：走過橋頭才換屏，站在橋頭附近不會來回晃
- ✔ 〔待分類〕手指放開吸附：拖超過一屏寬 18% 或甩一下才換屏；往右拖＝看左邊；最多到兩邊
- ✔ 〔待分類〕走路路網延伸：新節點都接得上、從橋上石桌走得到西市市門和觀星臺石牆下；中間那屏的節點、入口一個都沒動
- ✔ 〔待分類〕07z hmwWalkCfg：這一頁有長卷（P.dataset.hmp）才接上左右兩屏；寬版、沒有長卷照舊
- ✔ 〔待分類〕〔原始碼〕入口只放大字：左右兩屏「🏮 西市」「🔭 觀星臺」、中間箭頭「← 西市」「觀星臺 →」，旁白另外說；沒有小字
- ✔ 〔待分類〕〔原始碼〕接點：07z 開頁呼叫 hmpInit、縮放傳 ext、換寬版呼叫 hmpSet、hmClamp 扣鏡頭位移；07t3、07w、07x 各一處；m.html 載入順序
- ✔ 〔待分類〕〔原始碼〕11/14 開發者：長卷開著時中間橋頭「← 西市」「觀星臺 →」藏起來（太佔版面），只靠兩側 ‹ › 指引；藏起來時兩側箭頭不再當成重複、旁白照念
- ✔ 〔待分類〕〔原始碼〕11/15 開發者「西市和觀星臺交界處的背景顏色深淺不一致」：效果層蓋滿三屏時，兩側不再疊第二份飄雲與霧，飄雲維持每一屏重複一次
- ✔ 〔待分類〕W132 鏡頭位移：手機直放、側欄模式照舊移一整屏；寬螢幕置中只移到那一屏外緣貼齊外框，不露出外面的空白
- ✔ 〔待分類〕〔原始碼〕W132 鏡頭位移都走 hmpShift（hmpPlace、hmpCam 不再寫死 -i*w）

### test-home-real-fallback-1220.js

- ✔ 〔行為〕寫實圖載不到：先等 CDN 補抓，CDN 也失敗才退回同名原圖，並記住這一張
- ✔ 〔行為〕記住之後：同一張直接用原圖，其他寫實圖照舊、原圖網址不動
- ✔ 〔行為〕原圖、別的圖載不到：07z 不插手（照舊交給 00-util）
- ✔ 〔行為〕hmwFail：剛退回原圖的那次錯誤不把寬版記成壞的；之後真的壞了照舊記

### test-home-rec-sway-1203.js

- ✔ 〔行為〕首頁：ttSpotIn 和 hmClamp 輪流跑，今日推薦的位置固定不動（不來回跳）
- ✔ 〔行為〕首頁：之前被推過的 left 會還原，並馬上請 hmClamp 重算（不留一幀在外面）
- ✔ 〔行為〕其他頁（沒有 data-hmc）：ttSpotIn 照舊把貼邊標籤用 left 推回畫面內
- ✔ 〔行為〕改壞驗證：拿掉首頁保護，兩支輪流跑又會來回跳；原版當對照組要固定

### test-home-top-1222.js

- ✔ 〔行為〕首頁頂欄：一行字、標題縮字、離線牌、選單開關、進出首頁
- ✔ 〔行為〕m.html 收進來，排在 07z（hmArtTop）和 07z6（地圖鈕）後面；高對比時頂欄是黑字
- ✔ 〔混合〕改壞驗證：每種改壞都要抓到（原樣是對照組）

### test-home-wide-classic-1128.js

- ✔ 〔行為〕8 個變體都登記，名字跟 07w7 sw7HomeWx 經典世界回傳的一樣（classic_<季>[_night]），檔名照 home_<變體>_l1610
- ✔ 〔行為〕開關關掉時（HMW_CL_CDN＝false）：正式玩家經典世界照舊不換橫版；開發用開關 xqScwDev＝1 才換（11/28 #267 起原始碼預設打開）
- ✔ 〔行為〕經典世界只有橫版：橫向換 l1610；直向、近正方形照舊用直式變體（不能拿原圖的 home_p34 頂替）
- ✔ 〔行為〕不是經典世界的變體（宋的季節、朝代、雨雪、晨昏）照舊不換；沒有變體照舊用原圖的寬版
- ✔ 〔行為〕入口座標沿用 l1610；只有秋夜的書院山門（hmLearn）x +0.35%、y −1.4%，其他 7 張、其他入口不動
- ✔ 〔行為〕經典橫版載不到（CDN 也失敗）：只關經典那 8 張（HMW_BAD.cl），原圖的 home_l1610 照用
- ✔ 〔行為〕橫版開著跨過入夜：先載好下一張橫版才換（hmwSet），載不到留著現在這張；同一張不重載
- ✔ 〔行為〕homeMap、hmWvRefresh 接上了：退回原圖時退回這個變體的直式圖；有經典橫版也掛每分鐘換圖；hmWvRefresh 先問經典橫版
- ✔ 〔行為〕換圖版號：HM_IMGV、HMW_IMGV、HMW_CL_IMGV（07z）和 HMP_IMGV（07hmp）都是這次換圖的版號；vm 換記號前，兩個寬版常數各自只出現一次

### test-homeclamp.js

- ✔ 〔行為〕貼邊標籤推回畫面內 8px，右邊超出的往左推
- ✔ 〔行為〕重算多次不會先清掉再推回（不會抖）：值沒變就不寫
- ✔ 〔行為〕畫面變寬、標籤不再超出時，推移量會收回

### test-human-ai.js

- ✔ 〔原始碼〕HUMANPICK 區塊是純函式：BEGIN／END 各一個、不碰存檔／畫面／引擎；亂數只用傳進來的 rnd（沒傳才退回 Math.random）
- ✔ 〔行為〕分級：低段（新手～業3）擬人，再上去、每步想幾秒的、笑面掌櫃都照舊
- ✔ 〔行為〕規則：威脅淨虧（白吃＝整顆、吃了吃得回來＝扣掉；兵過河 2）
- ✔ 〔行為〕同一個種子同一個結果（測試入口可注入亂數）
- ✔ 〔行為〕見子就吃：有白吃的大子，新手 ≥60%、業1 ≥90% 會吃
- ✔ 〔行為〕不會平白送車：車走到沒人捉、卻會被白吃的格子，新手 <1%、業1 幾乎 0
- ✔ 〔行為〕漏看你的威脅：車被捉著，新手常常沒看到（≥8%，而且是送車率的 5 倍以上）、等級越高越少
- ✔ 〔行為〕貪吃被反吃：吃有人守的卒，新手常吃（≥20%），業1 少一半以上
- ✔ 〔行為〕一步殺：新手有時沒看到（看到的 45%～85%），業1 幾乎都看到（≥90%）
- ✔ 〔行為〕不看比分：同一個局面，雙方子力差多少（引擎分數整體平移 ±800，沒碰到 ±2500 夾值）選的著法都一樣——不會因為你快輸了就突然下出好棋
- ✔ 〔行為〕候選太少／沒有 hm：照引擎第一步；回傳的著法一定在候選裡
- ✔ 〔行為〕速度：開局 44 條候選，選一步 < 60 毫秒（手機上每步本來就至少等 1 秒）
- ✔ 〔原始碼〕接線：挑戰電腦、車輪戰用 HP（笑面掌櫃優先、業2 以上照 pickMove）；難度說明用 HP.DESC

### test-human-p1.js

- ✔ 〔混合〕前 3 次進場景頁：出口旁跳「要回去，點這裡」，第 4 次起只亮框
- ✔ 〔混合〕別的泡泡或面板開著就不搶，也不算一次；泡泡沒顯示成功也不算
- ✔ 〔原始碼〕新手課下棋頁加 camp-lv；說明 17px、講解 16px，跟著 App 字級放大

### test-i18n-ext-1117.js

- ﹣ 略過 〔待分類〕樂棚：103 首曲名都翻得出（加《》也是），英文各不相同、首字大寫；內建原有的 3 首照內建（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕雲河七星卡冊：最上面兩行（換數字）、每張卡的副標（七種棋子 × 十三個朝代 × 練滿沒練滿）、帶她／他／他們出門（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕星塵天賦樹：全隊共用；每位最多點亮 N 個、（🔒）Lv N 解鎖，換數字都翻得出（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕內建翻得出的照內建；單獨一個棋子字不翻（黑洞頭像圈、星槎棋子章放不下英文）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ✔ 〔待分類〕〔原始碼〕聲音頁的曲名不再標 data-noi18n
- ﹣ 略過 〔待分類〕起航頁與「還不能起航」：說書人每一站的預告、本站歷練（換數字、各站）、五件事的勾、按鈕與說明（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕棋話一頁：13 站＋終章的三行棋理、口訣、主場角色的話、章名、星槎小知識、這一朝的棋；入口與頁名同一個英文（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕七星來訪：七位每一句台詞、請託的三句（{名} 換七位小名、{你} 換你／妳）都翻得出；🚪 來串門子／🎁 回來了（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕設定頁：本命棋子那一句（七種棋子 × 夥伴名字）、旅途插曲說明（換次數）；官階是保留字不翻（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕星門圍城 11/17 新字串：資料卡（原本／被打降／天賦／護帥）、攻擊預覽「防 D→D1」、跳字、短提示（七種棋子）、序章教學句（兩種結尾）、缺資料的舊句（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 3 批（候選版 0239）：官階說明（秦、漢）、星門圍城選關（21 招鎖住的、序章 C3、天賦、目標首字大寫）、對局頁（回合數、靈、開局教學句、1～12 關的話與提示）、書架、園子地名（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 4 批：星門圍城規則內文（小標後面那段）、選關卡名與目標列（易／中／難 1～8）、天賦鈕、下一波（門、棋種）、加到主畫面、結算（首破、打了 N 回合、看星盤）、幻譜星門（十三星的勝利條件與台詞）、回園子對局（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 5 批：星門預告（門・棋、延遲過／入侵）、齊轍木棋靈那句、書架小人的動作台詞與長按提示、對局頁（18 級電腦說明、棋規摺疊列與說明、3D 操作提示）、幻譜星門結果第一行、引擎下載提示（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕用詞統一：星輝＝Starshine（不跟內建 星芒＝Starglow 撞）、修為＝XP、星塵＝Stardust；天賦樹分號後小寫；外掛裡城子＝Chengzi（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 6 批（測試員 B 第 6 輪 N6-2）：快速對局 3D 園子縮放提示「A到B有多遠？往外看就知道！」（park3d.js MH_CITY 十二朝每一對）、小字「一直按右下角的「－」」、第一次拉遠的「原來我們在這裡・城」；星門圍城開局 toast（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 7 批 P2-2／P2-3：3D 封面名言的白話說明與出處（名言本身照古文）、「點一下畫面就進園子」、進園子 toast（各種 BOTN 名字）、3D 走棋提示整句（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 7 批 P2-4：星樞棋局封面副標、黑洞偏航視窗（星門圍城／急襲／星樞棋局、第一次必定偏航）、七星全名說話（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 7 批 P2-5：我的角色——七星的「朝代・出生年・幾歲上船」（pat，各朝代、公元前後）、金印 N／13、官階、書齋可點物件（各朝顯示名）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 7 批 P2-6：古戰場大標（各朝）、地圖地名（labels.json 全部）、戰役名（battles2.json 全部）、地圖上的短名（btMapName：去掉 Battle of／Siege of／Campaign、（約）＝(approx.)）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 8 批 P2-1：我的角色視窗「？」細則（黑洞裡的數值兩句）、我的角色頁「黑洞裡的你」底下那句（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 8 批 P2-2：設定 → 棋盤 3D 效能紀錄（目前／上次在園子、每秒幾幀、省電開關、原因、上次進場幾秒、園子沒開著）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 8 批 P3-1：3D 走棋提示裡的按鈕名跟 3D 畫面左下那顆按鈕一樣（▦ 2D board）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 8 批 P3-3：雲河七星一律叫 Cloud River Seven Stars（我的角色視窗的按鈕、卡冊標題、返回鈕、小說書名），不再有 Seven Stars of (the) Cloud River；只有「七星」的照舊（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 8 批（測試員 B）古戰場地圖：直式手機每朝每卷的英文戰役名、地名都在取景框裡（太長的戰役名折行、靠邊往內收）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 9 批 P2-2：3D 效能紀錄的幀數、秒數、記憶體有小數也翻得出（park3d perf fps＝四捨五入到 0.1）；#pkPwNow 是單一文字節點（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕N9-1 古戰場（星槎還沒停靠）：「船艙沒有古戰場。…擂台旁邊就有「⚔ 古戰場」。」整句翻（台／臺兩種寫法），不再半中半英（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 9 批 古戰場滿版地圖：英文時地名、戰役名不放進上緣被頁名條和「卷」分頁蓋住的那一條（約 104px）；左右也還在框裡（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 10 批 N10-3 古戰場戰役清單：「N・戰役名（⭐）」、年代各種寫法、「年代・狀態」、卷的開放條件、卷標頭——每朝每卷整組翻得出（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 10 批 N10-4 古戰場英文戰役名：直式、橫式每朝每卷，標籤互相不重疊（估計的字框）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 10 批 C-7 官階＝Rank：說明句、讀螢幕名稱「官階 X」（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 12 批 古戰場：直式 375×812、390×844，橫式 812×375、844×390，中英文——標籤（地名＋戰役名）不重疊、戰役點完整在看得到的範圍（不在頁名條／卷分頁、清單鈕底下）、清單鈕在畫面內、字級跟直式差不多（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 13 批 古戰場（保守估算）：直式 375×812、390×844，橫式 812×375、844×390，中英文——標籤不壓任何戰役點的外圈（含自己）、不壓別的標籤、不進分頁列和清單鈕；秦卷一的桂陵／伊闕、第 4 場四行標籤特別點名（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 14 批 古戰場：秦卷一、漢卷一、隋卷二（加上每朝每卷）直式兩種、橫式兩種尺寸，中英文——戰役名中心離自己的點比離別的點都近、離自己的點不超過 2.5 個字高；做不到的有細引線連回自己的點（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 15 批 古戰場橫式（812×375、844×390 抽屜開／沒開）每朝每卷、中英文：不輸出戰役名、引線，只有編號（字至少 11px）；點與編號不進分頁列、清單鈕；地名不壓點、不互壓；同一卷排兩次一樣（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕第 15 批 N15-1 古戰場抽屜：計謀、道理、殘局題、難度各自一個節點翻得出；「年代・甲 對 乙（人）」組合格式（pat，名字翻不出照原文）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））

### test-i18n-select-1117.js

- ✔ 〔待分類〕下拉選單不再整個跳過；有 value 的選項會翻，沒 value 的不翻
- ✔ 〔待分類〕分組標題（optgroup label）也翻
- ✔ 〔待分類〕城子的英文統一成 Chengzi（內建字典與劇情句）
- ✔ 〔待分類〕棋子聲音、大廳城市的選項都有寫 value（翻字不會改到值）
- ✔ 〔待分類〕內建英文三條（測試員 D 第 3 輪）：官階說明前半句尾有空格、經典版後半句接在名字後、星門圍城規則統一

### test-i18n-story.js

- ✔ 〔待分類〕English audit: dynamic coach labels and concise puzzle instructions
- ✔ 〔待分類〕English audit: result import feedback retains counts and rejection reasons
- ✔ 〔待分類〕Long privacy notices use explicit translations without removing the unknown-text length limit
- ✔ 〔待分類〕chapter: English covers all authored display text and preserves the source
- ✔ 〔待分類〕film: English covers all authored display text and preserves the source
- ✔ 〔待分類〕tea: English covers all authored display text and preserves the source
- ✔ 〔待分類〕Localization preserves puzzle moves, FEN, scene IDs, timing and Chinese seal artwork
- ✔ 〔待分類〕Tea dialogue substitutes player names after translation, including literal dollar signs

### test-i18n.js

- ✔ 〔行為〕字典：每個鍵都有中文、每個值都是英文（不留中文、不用彎引號、不是空字串）
- ✔ 〔原始碼〕字典沒有重複的鍵（物件字面量重複時後面的會默默蓋掉前面）
- ✔ 〔行為〕保留字（別的模組用畫面上的字找段落）不在字典裡，翻譯結果也是 null
- ✔ 〔行為〕翻譯規則：沒有中文回 null；翻不完整（還剩中文）整句不換；前後圖示與全形標點保留成英文標點
- ✔ 〔行為〕主流程字段翻得出英文：m.html 頂欄與底欄
- ✔ 〔行為〕主流程字段翻得出英文：00-util 認輸／確認框、紅黑方
- ✔ 〔行為〕主流程字段翻得出英文：08b 對局工具列
- ✔ 〔行為〕主流程字段翻得出英文：08b 頂欄模式（晉級賽／練功房）
- ✔ 〔行為〕主流程字段翻得出英文：08b 悔棋確認
- ✔ 〔行為〕主流程字段翻得出英文：08b 狀態列
- ✔ 〔行為〕主流程字段翻得出英文：08b 結果視窗按鈕
- ✔ 〔行為〕主流程字段翻得出英文：08b 晉級賽結果
- ✔ 〔行為〕主流程字段翻得出英文：08b 挑戰電腦結果
- ✔ 〔行為〕主流程字段翻得出英文：08b 快局結算一句話
- ✔ 〔行為〕主流程字段翻得出英文：08b 快速對局選單
- ✔ 〔行為〕主流程字段翻得出英文：08b 挑戰電腦開新局選單
- ✔ 〔行為〕主流程字段翻得出英文：07m3 電腦對手名字與選對手卡
- ✔ 〔行為〕主流程字段翻得出英文：07z 首頁滿版圖入口
- ✔ 〔行為〕主流程字段翻得出英文：07z 首頁快速對局大按鈕
- ✔ 〔行為〕主流程字段翻得出英文：07z5 挑戰電腦雅間
- ✔ 〔行為〕主流程字段翻得出英文：07s2 設定房間入口
- ✔ 〔行為〕設定頁：四個分頁、各段標題、開關名稱都翻得出英文
- ✔ 〔行為〕動態句子（句型）：段位、分數、局面評估、結果副標、悔棋確認、時間提醒
- ✔ 〔混合〕對局頁（App 自己的 gameLayout／playerHTML／renderStrip／actionBar 畫的）切英文後，看得到的字都是英文
- ✔ 〔行為〕切回繁中：i18nRevert 後整頁跟原本一個字都不差；頭像圓章、棋盤 SVG、語言選項從頭到尾不動
- ✔ 〔行為〕還原只動自己換過的：程式之後自己改的字不被蓋回去
- ✔ 〔行為〕英文模式：MutationObserver 監看整頁；新加的節點、改過的字、改過的 aria-label 都會換
- ✔ 〔行為〕WXF 記譜跟 core.js 的中文記譜對得上：開局、黑方、士相馬、同一路兩子
- ✔ 〔行為〕每步念法：你走／電腦走、吃子、將軍、將死、輪到你；看棋譜用 Red／Black；格子念法
- ✔ 〔混合〕英文開機：html lang＝en、標題、讀螢幕念法換成英文；axSay 先翻再念；結果視窗念的是換好的英文
- ✔ 〔行為〕繁中開機：什麼都不裝（沒有 MutationObserver、念法照舊）；簡體模式 html lang＝zh-Hans
- ✔ 〔行為〕英文系統、還沒選語言：只提示一次（不自動切）；選過語言就不提示
- ✔ 〔行為〕選 English：記 lang＝en、繁簡模式回繁體、重新載入；切回繁體清掉 lang；選簡體交給 zh.js
- ✔ 〔行為〕數字與日期格式：英文 1,234／Nov 13, 2026；繁中 2026/11/13
- ✔ 〔原始碼〕接線：m.html 在 07dq-daily.js 後面 include；設定頁有 🌐、English 選項、選了走 i18nPick；簡體選項照舊
- ✔ 〔原始碼〕說明文件 i18n.md：art/docs 與 site/data/docs 兩份逐字相同、LF、沒有控制字元
- ✔ 〔原始碼〕名稱不撞：07i18n.js 宣告的名字別的模組都沒有宣告；模組沒有 CR 與控制字元
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：05 設定頁四個分頁（含開關底下的說明小字）
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：05 棋規說明、說明文件按鈕、刪除這支手機的資料
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：05 走棋音效選單
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：11b 無障礙設定列
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：02 線上大廳（配對、邀請、觀戰、時制、棋友資料）
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07x2-lobbymap.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07x3-rostermap.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07x4-lobbysafe.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07hs-netsig.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07c-canju.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07c2-canjumap.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07dq-daily.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：10-db.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：10b-libmap.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07y4-termsmap.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：06c-cup.js
- ✔ 〔行為〕第 15 輪新頁面的固定字翻得出英文：07w9-exits.js
- ✔ 〔行為〕第 15 輪抽樣：星槎與渡口入口、學習與對戰的地圖入口、書齋、千秋盃樓台、殘局句型與標點規則
- ✔ 〔行為〕I18N_KEY：鍵名是「區.項」、值都是英文；保留的屬性值清單
- ✔ 〔混合〕鍵值化接線：08b／05／09b 用到的鍵 I18N_KEY 都有；同一句用字典翻跟用鍵翻出來的英文一樣（07i18n 還沒載入時退回字典也一致）
- ✔ 〔行為〕鍵值化：原文改字也翻得對——工具列、認輸確認改了中文，英文照樣是 Undo／Resign；繁中模式原樣回傳改過的中文；沒有 07i18n 也不會壞
- ✔ 〔行為〕鍵值化：data-i18n 的元素原文改字也換得對（設定分頁、標題、結果視窗、開新局選單、線上結果帶名字），切回繁中一字不差，繁中模式不動
- ✔ 〔行為〕Privacy section headings translate without changing source lookup labels
- ✔ 〔行為〕鍵值化＋MutationObserver：程式之後改了有鍵元素的字（改文字節點、整個 textContent 換掉），英文照鍵重換
- ✔ 〔行為〕英文模式不換別的模組拿來找按鈕的 aria-label／title（I18N_AGUARD），其他屬性照換；頂欄 🏠（data-home）翻成 Home
- ✔ 〔混合〕底欄照 data-go 標鍵（m.html 的字改了也一樣）；英文開機注入只對 html[lang=en] 生效的防爆版樣式，繁中不注入、m.css 沒動到

### test-icon-gap-1117.js

- ﹣ 略過 〔待分類〕〔重現〕測試員看到的三個 404：漢朝 🎉、經典 🎉、漢朝 📱 都改要有畫的那一朝（略過原因：沒有 data/icons 圖示（只放 CDN，公開副本沒有））
- ﹣ 略過 〔待分類〕〔全部對檔〕每個圖示名 × 每一朝：icoSrc 要的檔都在（不再先 404 才借）（略過原因：沒有 data/icons 圖示（只放 CDN，公開副本沒有））
- ✔ 〔待分類〕〔照舊〕當朝有畫的照舊用當朝那張（只有缺的才換）
- ﹣ 略過 〔待分類〕〔對照〕拿掉修補（舊 icoSrc）就會要到不存在的檔（略過原因：沒有 data/icons 圖示（只放 CDN，公開副本沒有））

### test-icon-onerror-1126.js

- ✔ 〔行為〕ETIMG 組出來的 onerror 編譯得過（不是語法錯誤）
- ✔ 〔行為〕備援真的會跑：沒有舊圖時，第一次失敗改抓經典版圖示，經典版也失敗就換成表情文字
- ✔ 〔行為〕備援真的會跑：有舊圖時，經典版失敗後先換舊圖、舊圖也失敗才換表情文字；本來就是經典版的不再抓一次經典版
- ✔ 〔行為〕所有 m/*.js 的 onerror 都沒有反斜線（寫在字串裡會被當成跳脫吃掉）

### test-imac-g1514.js

- ✔ 〔待分類〕G-1（P1）：名帖的「🚩 檢舉」「🚫 封鎖」「解除封鎖」鈕自帶深底淺字＋框線，不管名帖底色都看得清楚（對比 ≥ 4.5:1）、高 44；網頁版同一支程式
- ✔ 〔待分類〕G-2（P1）：相機權限說明照實際用途（意見回饋附圖選「拍照」）；換手機掃 QR 已經沒有入口；四個地方一致
- ﹣ 略過 〔待分類〕〔原始碼〕G-2（P1）：App 隱私申報 app-privacy.md 也照實際用途寫相機（拍照附圖），沒有掃 QR 的舊說法（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕G-4：隱私、家長文件裡的 Game Center、桌面小工具，只在原生 App 真的有那個外掛（XQNative.has）時才顯示；目前的建置兩個都沒有 → 不寫
- ﹣ 略過 〔待分類〕G-4：審查備註、App 隱私申報照建置內容：Notes 不寫 Game Center、小工具（另外放「裝了 --gc-widget 才換上」那一段）；申報表標註只有那種建置才有（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕#/fbadmin：原生 App 直接擋掉（回首頁），網頁版照舊
- ✔ 〔待分類〕D1：關於頁的開發者寫「Hung-Sheng Chen」（跟 App Store 賣家名稱一致）；玩家看得到的地方不再有 hungshengc
- ﹣ 略過 〔待分類〕〔原始碼〕D1：App Store 上架文案（metadata.md、app-privacy.md）也沒有 hungshengc（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕D2：原生 App 三個匿名開關（卡住的地方、對局評分、學習進度）全新安裝預設關；已經有存檔的照原本（開著）；自己切過的不動；網頁版照舊
- ﹣ 略過 〔待分類〕〔原始碼〕D2：App 隱私申報保留三個匿名開關並寫理由；商店描述也寫了（appstore/）（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕G P3-1：第 9 項寫「送過回饋才在開 App 時抓修正清單、進大廳才抓停權名單」；同一個資料檔同一次開 App 只真的抓一次
- ✔ 〔待分類〕G P3-2／P3-3：設定房間的「🔒 隱私・家長」寫出字；文牒 ✕、名冊 ✕、「隱私說明 ›」可點範圍撐到 44
- ✔ 〔待分類〕G P3-4／P3-5／P3-6／P3-8／P3-9／P3-10：不寫死 iPhone、換手機路徑、App 版藏開發用字、入口標籤在角色上面、回棋鎮回首頁、地圖頁狀態列深色字

### test-imac-h1514.js

- ✔ 〔待分類〕H P1：右側安全區 84px（iPhone Duo 466 寬）——頂欄右邊的鈕、底部卡片 ✕、滑出面板（全部錯棋）都在安全區外；沒有側邊安全區時位置不變
- ✔ 〔待分類〕H P1：滑出面板可以往下滑關、點外面關（遮罩被別的圖層蓋住也一樣）
- ﹣ 略過 〔待分類〕H P2（準則 2.3）：商店描述照畫面寫 18 級（新手～專3・全力），不再寫「入門到大師共八個難度」；其他數字對過（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕H P2（準則 2.5.2 觀感）：原生 App 的引擎是從本機讀——進度寫「準備」、讀完不跳「下載完成」；網頁版照舊

### test-imac-hfk-1117.js

- ✔ 〔待分類〕H P2-3：擂台也能切平面——頂欄一律有 parkBtn、開擂台／換擂主不再硬切 3D；寬度 < 500 進擂台預設平面、寬的照舊 3D（只算這一局）
- ✔ 〔待分類〕H P2-3：3D 園子按「＋」放大後點棋子不會被當成「點兩下回全盤」——點到棋盤格一律照常選子、走子，只有點在棋盤外的兩下才回正
- ✔ 〔待分類〕H P3-1：平面棋盤點擊判定本來就是「最近的交叉點」（每點的判定範圍＝到相鄰格中心距離的一半，邊線外再多半格）
- ✔ 〔待分類〕H P3-2／P3-3／P3-4／P3-5／P3-10、F P3-1：小鈕撐到 44、棋規展開不疊 3D 鈕、車輪戰桌號不切字、中文窄螢幕標題兩行、灰色悔棋
- ✔ 〔待分類〕H P3-6：練功房 10～18 級原意是「只提示不鎖」→ 字改成不像鎖住；H P3-9：快棋模式、預走跟著設定房間「試看棋盤」一起出現
- ✔ 〔待分類〕F P2-2、K P3-7：還沒遇到的夥伴、秘境棋友、園子棋友改成「尚未相遇」（七星夥伴是整個人的剪影）；石桌往事目錄未開的回寫「尚未開啟」；英文同步
- ✔ 〔待分類〕K P1-1：觀星臺四個全螢幕面板頂列讓開左右安全區；往下滑（pointer 或 touch）等於按 ✕，只按一次；Esc 也能關
- ✔ 〔待分類〕K P1-2、P1-3、P2-1、P2-2：頁面內容區（棋盤、3D、車輪戰）讓開側邊安全區；首頁節氣章讓開；底部抽屜 ✕ 44×44；暗幕一點就關；角色小選單、暱稱 44；角色選單不跑出畫面
- ﹣ 略過 〔待分類〕K P2-5：全站地圖、今日推薦、棋理頁不再寫「小實驗：」；英文同步；功能（網址）不動（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕K P3-3：殘篇閣的「🧪 測試房」只在測試房出現；正式房（xq_netRoot 沒設、或設成 xq_test 以外的正式值）不會出現
- ✔ 〔待分類〕K P3-4：原生包不放 source/（App 內沒有地方讀本機 source/，GPL 原始碼連到公開倉庫）
- ✔ 〔待分類〕K P3-6：直接開 #/legend（沒帶哪一段）補一句從哪裡進、一顆去書架；#/ouyu、#/qqev 本來就有說明卡
- ✔ 〔待分類〕K P3-9：護眼／休息提醒在剛換進對局頁時不跳（等這盤下完）；第二次 16 分鐘是「等一下再說」的 15 分鐘再提醒
- ✔ 〔待分類〕開關定案：問小帥的 Google AI／Gemini 兩版都拿掉（ASK_EXT_AI_WEB＝false）、古譜講解只給開發者（AN_LLM_WEB＝false）；說明文件不再分 App 版和網頁版
- ﹣ 略過 〔待分類〕〔原始碼〕iOS 隱私申報 app-privacy.md 也寫了問小帥的 Google／Gemini 按鈕已經拿掉（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕檢舉 7 天內處理：limits.md、支援頁同一個說法（審核備註那一半拆到下一項）
- ﹣ 略過 〔待分類〕〔原始碼〕App Store 審查備註 metadata.md：檢舉 7 天的待勾項目勾掉、英文也寫（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕K P2-3：被相機切到的字——石桌往事封面直排標題、開場名句、找棋子提示列讓開側邊安全區；殘篇閣說明在 .view 裡（.view 已讓開）；找棋子的提示鈕 44
- ✔ 〔待分類〕K P2-4：石桌往事封面下的「讀第一回／闖關」留出底部安全區；滿版圖頁可以往下捲出安全區；捲不動的頁面，靠下的入口自己往上挪
- ✔ 〔待分類〕F P3-2：棋話一頁（.shl-board）、古戰場（.bt2）不顯示甲板上走路的小人（body 直屬的 .xqbot）
- ✔ 〔待分類〕我的角色頁、二十八宿：修為、園子棋友兩顆鈕至少 44；提示棋、棋罐那幾格是 56 高的資訊格（不是按鈕）；二十八宿每宿的點擊判定是整片扇形（.h）
- ✔ 〔待分類〕K P3-8（開發者選「星空場景不放凳子」）：今日異象、自由擺陣、十三星系、黑洞這類星空環景不放兩張石鼓凳；園子、橋上、車輪戰棋館、雲河鎮照舊
- ✔ 〔待分類〕K P3-5、H P3-8：字級變大——沒設 text-size-adjust，iOS 轉向／摺疊後會自動放大文字（Text Autosizing），版面跟著被撐開；補上 100%

### test-imac-i1757.js

- ✔ 〔待分類〕P1-1：設定頁（05-settings Settings）每一個控制項都在設定房間某個器物的面板裡（沒有玩家走不到的設定）
- ✔ 〔待分類〕P1-2：驛路文牒「隱私說明」照這支手機的實際開關寫，中英一致；不再有「沒有送出任何資料／sends no data」
- ✔ 〔待分類〕P1-3：App 內顯示的說明文件（全部 data/docs）藏起開發用內容——test-*.js、原始碼檔名與行號、「沒有真人試玩」、「待開發者確認」
- ✔ 〔待分類〕P1-4：素材與授權頁不再有「待開發者確認」；NNUE 照實寫（作者條款禁止商用、本 App 免費非商業、12/03 Pikafish 團隊回信同意）；兩份正本一樣；關於與開源授權有 iOS 入口
- ✔ 〔待分類〕素材授權四項：圖片只寫工具、音樂待確認、向 Google 詢問（不做相似度檢查）、大師小傳畫面標出處、Pikafish 完整原始碼包已整理；「資料補齊中」拿掉
- ﹣ 略過 〔待分類〕I P2：英文誤譯（家長設定「分」→ min、存好 → Save）、音效圖鑑與換手機說明、3D 泡泡、驛路文牒字太小、官印英文直排、首頁頂欄英文換行、狀態列跟著畫面亮暗（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕I P3：換手機產生轉移碼前先確認（照實際規則）、點擊區、朝代配色提示看得到、面板高度跟內容、簡體用詞、彈窗避開動態島、護眼文案、冷啟動字級、最大字級版面、音效圖鑑不寫平台名、裝置代號看得到、切開關後面板留著
- ✔ 〔待分類〕05-settings 藏起來的三個設定（3D 園子棋盤、對手形象、棋子樣式）連程式拿掉，照 reps 流程（不直接改線上檔）
- ✔ 〔待分類〕11/24 簡體棋子字：OpenCC 把「傌」「俥」轉成罕見字「㐷」「伡」，兩岸用詞補一層改成「马」「车」；記譜「傌八進七」→「马八进七」；只有一個字的文字節點（棋盤上的棋子）也要處理

### test-imac-j1757.js

- ✔ 〔待分類〕P1-1：「請 Claude 講解」「請 GPT 講解」和「額度」那句只在開發者工具（DEVTOOLS）開著時出現；一般玩家（原生、網頁）看不到
- ✔ 〔待分類〕K P1-3：問小帥的「Google AI 回答」「問 Gemini」和那行說明整塊（#aiB）原生版一律不畫；網頁版看開關 ASK_EXT_AI_WEB；不畫時不留空白區塊
- ✔ 〔待分類〕P1-1 全站：一般玩家看得到的地方沒有「要連電腦、裁判程式、--tunnel、額度」這類開發者字樣
- ✔ 〔待分類〕P1-2：分享連結的開頭（xqShareBase）原生版、127.0.0.1、localhost 一律用公開網址；網頁版用自己的網址
- ✔ 〔待分類〕P1-2 全站：組分享連結的地方不再直接用 location.href／location.origin
- ﹣ 略過 〔待分類〕P2：商店描述照實寫「錯棋重練」只收跟電腦對局裡走錯的步（中英）（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））

### test-imac-v1514.js

- ✔ 〔待分類〕P2-1：句子裡被 <b> 切開的短詞（「下面國字是<b>紅方</b>的路數」），整句翻不出就不翻那一小段，寧可整句中文；不在句子裡的按鈕照舊翻
- ﹣ 略過 〔待分類〕P2-1：術語碑介面英文——分類鈕（含「棋形」「俗語」）、搜尋提示；「目前選哪個」看 data-c 不看鈕上的字；示範鈕（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕P3-1／P3-7：英文時辰鐘第三行節氣用拼音簡寫（不再被截成 Sta…）；讀螢幕標籤英文整句
- ✔ 〔待分類〕P3-2：第一章「破局！」解題時藏起「略過」是刻意設計（07mnf 檔頭：危機解題不能跳）
- ✔ 〔待分類〕P3-3：進朝代擂台切 3D 只算這一局——記下原本的設定，離開 #/arena 就還原；擂台裡自己切過就照玩家的；App 關掉重開不在擂台也還原
- ✔ 〔待分類〕P3-4：設定頁改禁玩時間、每日提醒被改排時，當場 toast「每日提醒已改到 hh:mm」（中英）
- ✔ 〔待分類〕P3-5：棋規碑「看走法／See the move」可點高度撐到 44（透明 ::after）；每日提醒時間選單高 44
- ✔ 〔待分類〕P3-6：星槎「回棋鎮」真的回首頁（以前借返回鈕＝回上一頁）；從首頁進快速對局返回鈕寫「回棋鎮」（以前寫「回渡口」，渡口在別處是 #/port）

### test-inkfx-layer-cdn-1203.js

- ✔ 〔行為〕①～⑤ 各種載入情況
- ✔ 〔行為〕⑥ layers() 等圖層用 ifxLayerWait，不再用 decode()
- ✔ 〔行為〕⑦ 改壞驗證：拿掉「等 CDN 那一次」，③ 就會失敗

### test-inst-stq-1117.js

- ✔ 〔待分類〕〔行為〕新手練習中（還沒畢業、沒按我會下棋）不跳；練了 10 分鐘也不會因為等太久就放棄，畢業後才問
- ✔ 〔待分類〕〔行為〕練習頁還開著（畢業畫面、出發前）也先不問
- ✔ 〔待分類〕〔照舊〕不是新手練習（老玩家、沒有 07stq）：開 App 2.5 秒就問
- ✔ 〔待分類〕〔照舊〕別的視窗一直開著：最多等 3 分鐘（45 次）就不問了；說過不用就不問
- ✔ 〔待分類〕〔原始碼〕stqHold 先問、再看視窗；07stq 的 stqHold 就是練習中（st:run）

### test-ios-capsync-1118.js

- ✔ 〔待分類〕先 install-native、再模擬 cap sync 重寫 capacitor.config.json：XQSpeech 的註冊仍然在（在 App 的 XQBridgeViewController.swift 裡，不靠 packageClassList）
- ✔ 〔待分類〕Game Center、小工具（--gc-widget）也一樣：檔案裝進去、packageClassList 不列；BridgeVC 有編進 App 才用 NSClassFromString 註冊

### test-ios-native-1116.js

- ✔ 〔待分類〕N3 fnTest：App 裡（XQ_NATIVE）127.0.0.1 不是測試機
- ✔ 〔待分類〕N3 fnTest：電腦本機與設了測試房照舊是測試機
- ✔ 〔待分類〕N2 reportPlayer：本機網址不送的判斷要排除 App
- ✔ 〔待分類〕N4 updCheck：App 裡說明由 App Store 更新
- ✔ 〔待分類〕N5 wipeAllData：一併取消每日提醒
- ✔ 〔待分類〕App 首頁不顯示「📲 加到主畫面」（11/16 iMac 實機）：isStandalone() 認得原生 App 的 UA，首頁兩處改用它

### test-ios-sim-testroom-1220.js

- ✔ 〔行為〕iOS 模擬器版 App（帶 XQSim/1）沒設 xq_netRoot：只進測試房
- ✔ 〔行為〕iOS 實機 App（不帶 XQSim）照舊進正式大廳：玩家不受影響
- ✔ 〔行為〕已設 xq_netRoot（測試房）時不被改：驗包的人自己選的房照用
- ✔ 〔行為〕既有行為不變：Android 模擬器進測試房、github.io 一般瀏覽器進正式大廳
- ✔ 〔行為〕XQSim/1 只在模擬器版加：兩份 XQBridgeViewController.swift 都包在 #if targetEnvironment(simulator) 裡
- ✔ 〔行為〕改壞驗證：正則拿掉 XQSim，模擬器情境就會回到正式大廳

### test-ipad-3d-landscape-1127.js

- ✔ 〔行為〕room()：兩欄（iPad 橫向 1180×820）右欄的名牌、狀態、按鈕不扣，3D 撐滿左欄 749 高
- ✔ 〔行為〕room()：單欄（手機直向）上下的兄弟照舊扣掉；藏起來的（寬 0）不影響；撐開空白的 flex:1 不扣
- ✔ 〔行為〕反證：把「不同欄就不扣」那段拿掉，兩欄時就會少掉右欄的高度（測試抓得到退回原本寫法）
- ✔ 〔行為〕m.css：寬螢幕兩欄、3D 顯示中，#bbox 用剩下的寬度（右欄 320～400）；平面棋盤（.park3d display:none）不套
- ✔ 〔行為〕07f shpCapL：shpFit 每頁都掛；照 marginLeft 算 --pcL、直圖 0；渡口掛過就不重掛；07fl 不改
- ✔ 〔行為〕m.css＋05 stripFitV：平板橫向 #strip 排右欄最後、紅黑兩欄、黑先走放右欄、空的寫提示；高度量到右欄底
- ✔ 〔行為〕m.css：#view.xfl-port 的 .shs-card 至少在 --xflT＋64px 下面（原本 top:15% 照舊是下限）

### test-ipad-fill.js

- ✔ 〔行為〕門檻：iPad 直向、Duo 攤開直拿、分割畫面進直向填滿；手機直向、Duo 闔起、小視窗、所有橫向都不進來
- ✔ 〔行為〕首頁那種入口集中在中間：填滿寬度（fill=1）、上下裁，入口全部看得到
- ✔ 〔行為〕設定房間那種入口從頂排到底：少放大一點（比畫面窄、兩側補模糊底），但不會比原本的置中小；入口全部看得到
- ✔ 〔行為〕入口貼著圖的最上和最下：退回整張圖完整顯示（等於原本 r07-fit），不裁
- ✔ 〔行為〕圖上面還有別的內容（off>8）：不裁上面，只裁下面；沒有入口時照偏好上下各裁一半
- ✔ 〔行為〕大入口區（出口那種 17% 高的點選區）只要中間那段看得到，不會讓整張圖縮回去
- ✔ 〔行為〕圖照寬度放就比畫面矮（不用裁）：回傳 null，交給原本的排法
- ✔ 〔行為〕包裝：手機直向（402×874）照原本的 r07Wide 走、圖框樣式不動；iPad 直向（820×1180）由 07fl 接手、填滿寬度
- ✔ 〔行為〕意見回饋 885：「我的角色」書齋牆（.mz-wall）在 iPad 直向不縮成一屏、照手機滿寬往下捲；橫向照原本的 r07Wide
- ✔ 〔原始碼〕m.html 在 07t3 和 07sp 後面載入 07fl；07sp 量看得到的範圍；07fl 沒有 // 行內註解
- ✔ 〔行為〕W131 入口全是推得動的 .shp-spot（門派門內、設定房間）：擺不進也照樣填滿寬度，裁切讓入口範圍置中
- ✔ 〔行為〕W131 只要有一個入口推不動（不是 .shp-spot），照舊少放大、入口全部看得到
- ✔ 〔行為〕W131 xflItems 會記下哪些入口是 .shp-spot

### test-ipad-scene-review-1126.js

- ✔ 〔行為〕W164 營地橫式：完成第 12 課後走到結業旗不繞遠
- ✔ 〔行為〕W165 書齋：07z4 交給 07w6 的橫式座標逐格對到 MZ_L.cells、器物順序跟 MZ_RELIC 一樣
- ✔ 〔行為〕W165 書齋：橫放、直向手點 12 格都跳對應的器物說明
- ✔ 〔行為〕W165 書齋橫式：亮格 12 格不被熱區按鈕蓋住
- ✔ 〔行為〕改壞驗證：營地少接環線、書齋沒給橫式座標，檢查都要抓得到

### test-jh-canal-1122.js

- ✔ 〔行為〕運河四州由北往南：徐州（起馬）→泗州（飛相）→淮安（中炮）→揚州（仙人指路）；停靠點在長卷圖內
- ✔ 〔行為〕時辰：子時 23～1 點＝0、丑時＝1…；每個時辰換一州、四個時辰繞一圈
- ✔ 〔行為〕題庫（真的 canju-set.json）：每一州都有題；全是殺棋、一～三步殺、帶這一州的殺法標籤
- ✔ 〔行為〕Pikafish 盤整 P1（11/24）：標「殺棋」但主變走完沒將死的題不收（gm2010-p491R1AKA3r 是保勝題）；沒有規則核心時題庫是空的，不能當成全收
- ✔ 〔行為〕挑題：同一天同一州固定一題；換一天會換題（看 30 天至少換過）
- ✔ 〔行為〕點漕船：挑好這一班的題記進存檔、開小卡；題庫載不到就提示
- ✔ 〔行為〕殘局頁外掛模式：題號要跟這一班挑好的一樣、日期要是今天；別的網址交給原本的 cjXMode
- ✔ 〔行為〕解開：每天每一州第一次不看答案解開修為 +15，只給一次；換一天重新算；換日讀存檔清掉前一天
- ✔ 〔原始碼〕掛接：存檔鍵跟旅程走；殘局頁與長卷只包一次；殘局頁路由會把 cy/… 整段交給 CanjuPlay
- ﹣ 略過 〔混合〕漕船圖（開發者 11/22「這船太醜了 找gemini畫圖」）：原檔 webp、大小合理；讀不到退回程式畫的 SVG（略過原因：沒有 xiangqi-db/art/canal/barge.webp（美術原檔只在開發者電腦，公開副本沒有））
- ✔ 〔原始碼〕11/22 開發者實機截圖「這船重疊了，而且很像飄起來」：停靠點避開長卷上原有的船與岸；船貼著水面

### test-jh-central2-1126.js

- ✔ 〔行為〕登記：中炮門第二層；雙炮衛兩個（一個前衛）；水窪是自動走要避開的地形；有走水窪的機關、碑刻一則；寶箱有稱號「逆水行舟」；修為 +40
- ✔ 〔行為〕雙炮衛的規則都符合（看 3 格、另一個炮衛擋住就看不到、牆擋住、前衛不踩水窪、後衛會踩、不走進對方那一格）
- ✔ 〔行為〕提示文字（#212 第四輪）：不踩水窪的是 front 標記的那個，往回走時它不一定在前面，warn、retry 不能寫「前面那個不踩水窪」
- ✔ 〔行為〕改壞驗證（水窪）：以前的四種寫法、耗的那一回合不照共用規則，檢查一定抓得到
- ✔ 〔行為〕改壞驗證：穿過守衛看、看 5 格、前衛踩水窪、走進對方那一格、不擋牆，規則檢查一定抓得到
- ✔ 〔行為〕淺水窪：走進去多耗一回合（守衛多走一步、照原地等一回合的規則，守衛才看到就先提醒）；走出來照常一回合；自動走繞開水窪、點的終點是水窪可以走；被雙炮衛直接看到照樣會被抓
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、至少兩個水窪；全部走得到；炮衛走廊是必經；炮衛在同一列、開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被炮衛看到的路，先踩踏板、再走到石門前；任一個炮衛慢 1～7 回合（被抓解題後停 4 回合也在裡面）都走得過
- ✔ 〔行為〕題庫：石門 3 題（兵收尾：中兵突破）、被抓至少 5 題（馬收尾的殺題；開發者 11/26 選「換成馬、兵收尾」）；core.js 獨立重算——每步合法、走完將死、最後一步是對的子、沒有更短的殺法；不跟中炮門第一層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-central2.js：LF、沒有控制字元、沒有行內 // 註解；新的全域名稱都有 JH_MZ_CENTRAL2／jhMzCentral2 前綴；開場說明用搖桿的新說法

### test-jh-central3-1126.js

- ✔ 〔行為〕登記：中炮門第三層；車衛（看 7 格）＋兩個雙炮衛；糧桶擋路擋光；碑刻一則（《明史》寫明清修）；寶箱有收藏品「鎮河鐵卷」；修為 +60；結尾寫三層都走完
- ✔ 〔行為〕糧桶規則都符合（滾到底、碰到寶箱踏板壁燈樓梯守衛糧桶停在前一格、推不動算撞牆、擋車衛和炮衛的視線、守衛碰到會掉頭）
- ✔ 〔行為〕改壞驗證：只滾一格、滾過寶箱、滾過守衛、糧桶不擋視線，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、兩個糧桶；全部走得到（糧桶推得開）；碑刻旁有可站的格子；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕被抓拖回入口：糧桶照第一層的規則擺回原位（推錯不會卡死）
- ✔ 〔行為〕題庫：石門 3 題（兵收尾的三步殺：炮兵協同）、被抓至少 5 題（馬收尾的三、四步殺，不用炮車收尾）；core.js 獨立重算；不跟中炮門第一、二層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜；說明的步數＝line
- ✔ 〔原始碼〕07z9m-central3.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_CENTRAL3／jhMzCentral3 前綴；m.html 排在中炮門第二層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-corner-1126.js

- ✔ 〔行為〕登記：仕角炮門有登記、路由 #/jianghu/maze/advisor_corner；三個朝奉機關各守一間；不能跳；有銅鏡機關；門內頁有入口；三個寶箱
- ✔ 〔行為〕朝奉機關的規則都符合（只看正在走的那一條斜線、另一條看不到、每一邊正中間永遠看不到、出了那一間看不到、擋光、斜走一格繞回中心）
- ✔ 〔行為〕改壞驗證：兩條斜線都看、看直的四格、穿牆看、直著走、跑出那一間，規則檢查一定抓得到
- ✔ 〔行為〕銅鏡：走到銅鏡旁邊，沿鏡子方向的整條直線（到被擋光的東西為止）都看得到；撞牆不算；走到別的地面不會
- ✔ 〔行為〕會被抓：站在朝奉正在走的那一條斜線上會被發現；站在每一邊正中間、或另一條斜線的角就沒事
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、至少兩面銅鏡；全部走得到；每個朝奉那一間 3×3 都是地面、開局不會被抓；銅鏡的位置真的是 O、旁邊走得到
- ✔ 〔行為〕走一趟：一定有一條不被朝奉看到的路，先踩踏板、再走到石門前；三個朝奉的步調不管怎麼錯開（任一個停 4 回合、或全部 8×8×8 種）都走得過
- ✔ 〔行為〕題庫：石門 3 題、陷阱至少 5 題，都是馬收尾；core.js 獨立重算——每步合法、走完將死、最後一步是馬、沒有更短的殺法；不跟別派重複（含順炮、列炮兩段）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-corner.js：LF、沒有控制字元、沒有行內 // 註解；新的全域名稱都有 JH_MZ_CORNER／jhMzCorner 前綴；m.html 排在共用程式後面；開場說明用搖桿的新說法

### test-jh-corner2-1126.js

- ✔ 〔行為〕登記：仕角炮第二層；三個朝奉（照第一層）；三面可轉銅鏡都嵌在牆裡（擋路擋光）；碑刻一則；寶箱有頭像框「算盤珠璣」；修為 +40
- ✔ 〔行為〕可轉銅鏡的規則都符合（順時針轉、人不動、算一回合、光束照亮、照到的朝奉眩暈 2 回合、不在光束上不暈、被牆擋住、走到旁邊只照亮不暈、撞一般牆照常）
- ✔ 〔行為〕改壞驗證：鏡子不轉、逆時針轉、光束照不暈、走到旁邊也照暈、轉鏡不算回合，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻；全部走得到；每面銅鏡旁邊都站得到人、一開始射不進朝奉房、順時針轉一次就射進一間；朝奉那一間都是地面；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被朝奉看到的路，先踩踏板、再走到石門前；任一個朝奉慢 1～7 回合都走得過
- ✔ 〔行為〕題庫：石門 3 題（兵收尾：仕角支點）、被抓至少 5 題（馬收尾的殺題；開發者 11/26 選「換成馬、兵收尾」）；core.js 獨立重算；不跟仕角炮第一層重複（只在同一派各層不重複）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-corner2.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_CORNER2／jhMzCorner2 前綴；m.html 排在仕角炮第一層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-corner3-1126.js

- ✔ 〔行為〕登記：仕角炮門第三層；朝奉＋外圍車衛；降下的鐵柵擋路不擋光；碑刻一則（遊戲整理）；寶箱有收藏品「大明御製棋子」；修為 +60；結尾寫三層都走完
- ✔ 〔行為〕鐵柵規則都符合（踩踏板封兩個角、鐵柵都降下、只做一次、擋路不擋光、朝奉跳過封住的角、沒封照舊）
- ✔ 〔行為〕改壞驗證：踏板不封角、鐵柵不擋路、朝奉碰到封角就停、跳過時停在中心，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、一個鐵柵踏板；全部走得到；碑刻旁有可站的格子；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕被抓拖回入口：鐵柵照共用規則收回
- ✔ 〔行為〕題庫：石門 3 題（牽制成殺、馬收尾的三步殺）、被抓至少 5 題（兵收尾的三、四步殺，不用炮車收尾）；core.js 獨立重算；不跟仕角炮門第一、二層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜；說明的步數＝line
- ✔ 〔原始碼〕07z9m-corner3.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_CORNER3／jhMzCorner3 前綴；m.html 排在仕角炮門第二層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-cross-1124.js

- ✔ 〔行為〕登記：過宮炮門有登記、路由 #/jianghu/maze/cross_palace；護院用炮的走法；宣紙架擋路不擋光、碑刻和暗門擋路也擋光
- ✔ 〔行為〕炮的視線：中間剛好隔一座紙架才看得到；中間空的看不到；隔兩座看不到；紙架後最多 3 格；牆擋住就停；四個方向都算
- ✔ 〔行為〕炮的走法：沿直線來回巡、碰到紙架或牆就掉頭（跟車一樣）；開局不會一開始就被抓
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、三件碑刻 L、一道暗門 H；全部走得到（藏寶室要開暗門），沒開暗門也走得完（踏板、石門、樓梯）
- ✔ 〔行為〕走一趟：照路線從入口走到踏板、石門前，躲過護院（等它走開再過），踩到踏板、碰得到石門
- ✔ 〔行為〕題庫：石門 3 題、陷阱至少 5 題；core.js 獨立重算——主變每步合法、走完將死、最後一步是炮、最短就是這個步數；沒有跟中炮門重複；題目都出自古譜並記出處
- ✔ 〔原始碼〕07z9m-cross.js：LF、沒有控制字元、沒有行內 // 註解；m.html 登記在 07z9m-maze.js 後面
- ✔ 〔行為〕碑刻文書（照 #108 的格式）：3 件對應地圖上 3 個 L；每件有種類（碑刻／殘簡／文書）、中英標題與內文、出處；出處寫明哪些是遊戲整理或虛構；毛邊紙一說標「相傳」、涇縣寫寧國府

### test-jh-cross2-1126.js

- ✔ 〔行為〕登記：過宮炮第二層；三個炮衛（照第一層的看法加蒸氣）；蒸氣口是自動走要避開的地形；噴著擋光不擋路；碑刻一則；寶箱有稱號「紙背透匣」；修為 +40
- ✔ 〔行為〕蒸氣和炮衛的規則都符合（沒噴時隔紙架看 3 格、奇數回合噴、噴著擋視線、偶數回合停、沒紙架看不到、噴著擋光不擋路、走一步和原地等都會換）
- ✔ 〔行為〕改壞驗證：蒸氣不擋視線、蒸氣不會換、蒸氣擋路、沒紙架也看得到，規則檢查一定抓得到
- ✔ 〔行為〕自動走繞開蒸氣口、點的終點是蒸氣口可以走；站在噴著的蒸氣裡，隔紙架的炮衛看不到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、至少四個蒸氣口；全部走得到；中廳往上只能踩紙架旁的蒸氣口；蒸氣永遠不噴就走不過；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被炮衛看到的路，先踩踏板、再走到石門前；任一個炮衛慢 1～7 回合都走得過
- ✔ 〔行為〕題庫：石門 3 題（馬收尾：炮牽制馬殺）、被抓至少 5 題（馬收尾的殺題，兵收尾錯開後不夠；開發者 11/26 選「換成馬、兵收尾」）；core.js 獨立重算；不跟過宮炮第一層重複（只在同一派各層不重複）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-cross2.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_CROSS2／jhMzCross2 前綴；m.html 排在過宮炮第一層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-cross3-1126.js

- ✔ 〔行為〕登記：過宮炮門第三層；兩個炮衛；油布是炮架（screen）、不擋路不擋光；碑刻一則（不跟第一層重複）；寶箱有收藏品「仿澄心堂紙殘卷」；修為 +60；結尾寫三層都走完
- ✔ 〔行為〕油布規則都符合（掀起來變空地、照亮、人不動、算一回合；垂著時是炮架；掀掉後安全；炮衛走得過）
- ✔ 〔行為〕改壞驗證：油布掀不掉、油布不算炮架、掀油布不算回合、掀了不亮，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、兩片油布；全部走得到；碑刻旁有可站的格子；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕被抓拖回入口：油布照共用規則垂回原位
- ✔ 〔行為〕題庫：石門 3 題（炮掩兵進、兵收尾的三步殺）、被抓至少 5 題（馬收尾的三、四步殺，不用炮車收尾）；core.js 獨立重算；不跟過宮炮門第一、二層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜；說明的步數＝line
- ✔ 〔原始碼〕07z9m-cross3.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_CROSS3／jhMzCross3 前綴；m.html 排在過宮炮門第二層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-elephant2-1126.js

- ✔ 〔行為〕飛相第二層：登記、淤泥滑行、考箱煞車、自動走、走得過
- ✔ 〔行為〕飛相第二層：石門 3 題馬收尾、被抓 6 題解殺題、不跟第一層重複
- ✔ 〔行為〕飛相第二層：修為 +40、存檔鍵分層、碑刻標「遊戲整理」
- ✔ 〔行為〕改壞驗證：淤泥不滑、考箱推不進淤泥、自動走會踩淤泥，檢查都要抓得到

### test-jh-elephant3-1126.js

- ✔ 〔行為〕飛相第三層：登記、小水坑、破桌填坑、自動走、雙相、走得過
- ✔ 〔行為〕飛相第三層：石門 3 題兵收尾、被抓 6 題解殺題、不跟前兩層重複
- ✔ 〔行為〕飛相第三層：修為 +60、存檔鍵分層、碑刻標「遊戲整理」與清修
- ✔ 〔行為〕改壞驗證：水坑可以走、桌子推不進水坑、自動走會走水坑，檢查都要抓得到

### test-jh-fade-1118.js

- ✔ 〔待分類〕離開長卷頁（hashchange 到別頁）就拿掉遮罩；還在長卷頁不動
- ✔ 〔待分類〕6 秒保險：長卷頁已經不在畫面上時也把遮罩拿掉

### test-jh-fanggong-1122.js

- ✔ 〔行為〕課程主線：從反宮馬門 22 課取出、不重複、每一條從開局起每步都合法；夠出初級 6 步與中高級 8 步
- ✔ 〔行為〕出題：初級 6 步、中級 8 步只打散黑方（第 2、4、6…步），高級 8 步紅黑都打散；活字就是那幾步、洗過、跟原順序不同；同種子同題
- ✔ 〔行為〕Pikafish 盤整 P2（11/24）：一輪 3 題的前 n 步互不相同（初級 42 條只有 10 種前 6 步，原本常重複）；每天都一樣
- ✔ 〔行為〕判對錯：照主線次序才算對；換了次序（就算走得通、局面一樣）也算錯，並指出第幾步主線先走哪一張
- ✔ 〔行為〕判對錯：走不下去的步當場指出第幾步、哪一張、為什麼（那一格沒有子、或不合法）
- ✔ 〔行為〕判對錯：不合法時指出是前面第幾步走過去的子擋住（W48-S4 預驗 P3：先排馬8進7、再排砲8平6）
- ✔ 〔行為〕每天修為：一輪全對 +10，同一天不再給；存檔壞掉不當掉
- ✔ 〔原始碼〕入口只有 jhFanggongOpen；不改 07z9b；一行程式後面不接 // 註解

### test-jh-feixiang-1122.js

- ✔ 〔行為〕三級設定：子數、步數範圍跟定稿一致（初 3 子 2～3 步、中 4～5 子 3～4 步、高 5～6 子 4～6 步）
- ✔ 〔行為〕出題：每題局面合法、紅子都有同種子的目標格、兵不在自己兵線後面、最少步數落在範圍；同一天同一級固定
- ✔ 〔行為〕最少步數：模組的 IDA* 跟這裡另寫的雙向 BFS 一樣（三級、各兩天）
- ✔ 〔行為〕走法：照 core.js 的合法著法、不吃子、帥不動；擺好的判斷要同種子各就各位
- ✔ 〔行為〕提示：指出還沒到位、離空著的目標格最近的那顆子
- ✔ 〔行為〕每天修為：一輪全對 +10，同一天再全對不給；換日再給
- ✔ 〔原始碼〕只開一個全域入口 jhFeixiangOpen；防同一顆子來回走；沒有行內 // 註解；m.html、存檔鍵、testkinds 各一行

### test-jh-fxqm-legal-1123.js

- ✔ 〔行為〕獨立檢查自己先驗：抓得到報告裡的壞局面（相在 e6、仕在 c1、黑 3 砲），正常局面不誤報
- ✔ 〔行為〕飛相門：2026-11-23 起 30 天 × 三級 × 3 題，起始局面全部合法（修正前 36% 不合法）
- ✔ 〔行為〕起馬門：2026-11-23 起 365 天 × 三級 × 3 題，黑子數量不超過真實上限、局面合法（修正前約 5% 超量）

### test-jh-gong-1122.js

- ✔ 〔行為〕三級難度＝193 定稿：子數、看幾秒、抽幾顆；只有初級先閃要考的子
- ✔ 〔行為〕題目池（真的殘局題庫）：每一級都夠一輪；子數都在範圍內；有炮的排前面
- ✔ 〔行為〕一輪三題：同一天同一級固定、三題不重複、換一天會換；每題抽的子數＝這一級的數量，不抽將帥，有炮就抽一顆炮
- ✔ 〔行為〕核對：全對；同一種子位置互換也算對；放錯的回報原本的位置
- ✔ 〔行為〕每天全對只給一次修為 +10；換日再給；存檔記住上次選的難度
- ✔ 〔原始碼〕m.html 在 07z9c 之後引入 07z9d；存檔清單有 m_jhGong；沒有 CR；一行程式後面沒有 // 註解

### test-jh-halls8-1123.js

- ✔ 〔行為〕W72 代號表 flags-codes.json 跟程式一致：halls8＋八派各一個 play_<派>，入口鍵跟 JH_HALLS8 的 play.k 相同；每個代號真的會關掉東西
- ✔ 〔行為〕W72 遠端開關讀取出錯（xqFlag 丟例外）時一律開著：門內頁、八派入口照常（讀錯不能把功能關掉）
- ✔ 〔行為〕W72 遠端開關：halls8 關掉＝八派都進不了門內（小卡不顯示走進山門、直接打網址退回長卷）；中炮、屏風馬不受影響
- ✔ 〔行為〕W72 遠端開關：play_<派> 只關那一派的玩法入口，門內頁照常；其他派入口照放
- ✔ 〔行為〕W72 遠端開關：設定檔晚到（xqflags 事件）才說關 halls8，也會補進 JH_HALL_BAD；沒有 00f 模組（沒有 xqFlag）時全部開著
- ✔ 〔行為〕八派都有 JH_HALL：版本、座位、裁切（藏住棋子字）、四個地點、玩法入口；座標都在 768×1376 圖內；不動中炮、屏風馬
- ✔ 〔行為〕門內頁畫完：補上玩法入口（插在地點標籤前面）、出口改「出山門」、換圖說；點入口呼叫那一派的玩法函式
- ✔ 〔行為〕中炮、屏風馬不受影響；玩法函式沒載到時只跳提示、不當掉；英文標籤
- ✔ 〔原始碼〕玩法函式名稱都真的在各派模組裡定義；m.html 在八派模組之後載入 07z9l；過宮炮改叫焙紙牆（史學顧問 192）

### test-jh-horse-1126.js

- ✔ 〔行為〕登記：起馬門有登記、路由 #/jianghu/maze/horse；一匹無韁野馬；不能跳；門內頁有入口；三個寶箱
- ✔ 〔行為〕野馬的視線跟屏風馬門的銅人一樣：下一步跳得到的日字落點；玩家站在馬腿上那兩個方向看不到
- ✔ 〔行為〕循足跡追（#198 審查①）：玩家每回合往右走一格，野馬朝 LAG 步以前那一格跳——逐回合用「落點離那一格最近、跳了不會更遠」獨立算出該落在哪裡；這個情境裡「不延遲」會跳到不同的地方
- ✔ 〔行為〕蹩馬腿困住野馬（#198 審查②）：只有四個馬腿是牆、八個落點都是空地時跳不出去；玩家站在馬腿上，那兩個方向跳不過去
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子；全部走得到；開局不會被抓、野馬站在走得到的格子
- ✔ 〔行為〕走一趟：一定有一條不被野馬撞倒的路，先踩踏板、再走到石門前（狀態含野馬記的足跡）
- ✔ 〔行為〕題庫：石門 3 題、陷阱至少 5 題；core.js 獨立重算——每步合法、走完將死、最後一步是馬、沒有更短的殺法；不跟中炮、過宮炮、仙人指路、屏風馬重複；都出自古譜
- ✔ 〔原始碼〕07z9m-horse.js：LF、沒有控制字元、沒有行內 // 註解；m.html 排在 07z9m-screen.js 後面；開場說明用搖桿的新說法

### test-jh-horse2-1126.js

- ✔ 〔行為〕起馬第二層：登記、野馬慢 2 步、碎瓦片、自動走、走得過
- ✔ 〔行為〕起馬第二層：題庫 3＋6 題、每題有棋譜、不跟第一層重複
- ✔ 〔行為〕起馬第二層：修為 +40、存檔鍵分層、碑刻標「遊戲整理」與清修
- ✔ 〔行為〕改壞驗證：野馬慢 3 步、瓦片不讓野馬多跳、自動走會踩瓦片，檢查都要抓得到

### test-jh-horse3-1126.js

- ✔ 〔行為〕起馬第三層：登記、單向驛門、自動走、野馬與驛門、走得過
- ✔ 〔行為〕起馬第三層：題庫 3＋6 題、不跟前兩層重複
- ✔ 〔行為〕起馬第三層：修為 +60、存檔鍵分層、碑刻標「遊戲整理」、沒有「絆馬索」
- ✔ 〔行為〕改壞驗證：驛門兩邊都能走、野馬能落在驛門上、自動走不看驛門方向，檢查都要抓得到

### test-jh-kick-1122.js

- ✔ 〔行為〕相剋表＝開發者 11/22 選的那張：十派各一組、下帖的不是自己
- ✔ 〔行為〕定式：雙方各三步都合法；寫在表裡的局面＝從開局照走六步的結果、輪紅走
- ✔ 〔行為〕定式第一步就是 A 派的招牌開局（玩家執紅的五派）；玩家執黑的四派，黑方第一步是本派的招牌
- ✔ 〔行為〕戰書出現的條件：A 派掌門被打敗過才有；破陣紀錄照存檔
- ✔ 〔行為〕接下戰書：照掌門那一盤開（驛站 inn:zm_<B>），玩家執 A 派那一方、從定式局面開下；zmCur 記上 kick
- ✔ 〔行為〕接下戰書時手上已經有同一位掌門下到一半的棋：接著下那一盤，不算踢館
- ✔ 〔行為〕沒有修行角色不能踢館
- ✔ 〔行為〕下完：贏了記破陣（局號、角色）＋修為 30，只給一次；再贏不改第一次的局號
- ✔ 〔行為〕下完：輸、和、不是踢館的掌門盤、zmCur 對不上這位掌門，都不記破陣
- ✔ 〔行為〕再下一盤：上一盤是踢館就照樣從定式局面開、玩家執同一方，zmCur 保留 kick；一般掌門盤不動
- ✔ 〔行為〕小卡：有戰書才多一段；寫出下帖的話、定式記譜、執哪一方；破陣過的有印記和「看破陣那一盤」
- ✔ 〔原始碼〕掛接：小卡插入踢館段與按鈕；存檔鍵跟旅程走；包裝只包一次；看棋譜走 #/db/play/
- ✔ 〔原始碼〕W65：戰書段的連結（看破陣那一盤）固定深色字，不跟深色主題的 --ink 變淺；跟淺米底的對比夠

### test-jh-liepao-1122.js

- ✔ 〔行為〕課程主線：從列炮門 22 課取出、不重複、每一條從開局起每步都合法；三級都至少有 3 種不同開頭
- ✔ 〔行為〕三級步數 4／6／8（審稿第 1 點），分段每段 3～4 步（審稿第 6 點）：4＝一段、6＝3＋3、8＝4＋4
- ✔ 〔行為〕出題：同一輪 3 題、開頭不同、每題 n 步合法、記法照 core.js；同一天同一級固定、換一天會換
- ✔ 〔行為〕判一步：照主線才對；動錯子回 piece、子對但落點錯回 to；每段開始的局面＝走到那一步之前
- ✔ 〔行為〕每天修為：一輪全對 +10，同一天不再給、隔天可以再給；存檔壞掉不當掉
- ✔ 〔原始碼〕入口只有 jhLiepaoOpen；不改 07z9b；開場白用繁體「戲台」；一行程式後面不接 // 註解；修為要一輪 3 題全對

### test-jh-maze-1123.js

- ✔ 〔行為〕兩題殘局：局面合法（雙方各一個將帥、黑方沒被將）、答案是紅方合法著法、而且是唯一的一步殺（core.js 重算，不靠 Pikafish）
- ✔ 〔行為〕改壞的答案：拿非將死的合法著法當答案，重算會不一樣（重算真的有在比）
- ✔ 〔行為〕地圖：每行一樣寬、外框都是牆；一個起點、一道石門、一座樓梯、三個箱子、四盞以上壁燈；暗匪廊道兩端是牆
- ✔ 〔行為〕走得到：起點→石門前、三個箱子；門沒開走不到樓梯，開了就走得到（全部看過的情況下用 jhMzPath）
- ✔ 〔行為〕撞牆不算回合；原地等一回合會算；暗匪走一步（照車的走法來回，碰牆掉頭）
- ✔ 〔行為〕壁燈：走到旁邊就點亮一次；箱子：每個只撿一次，三個箱子三種各一
- ✔ 〔行為〕碰石門＝開殘局（不算回合、不穿過去）；解開後門變地面、走得過去；走到樓梯＝走完
- ✔ 〔行為〕暗匪：站在他看得到的那一排（面向那邊 5 格內）＝陷阱；背後不會；糧袋擋視線；暈的時候看不到
- ✔ 〔行為〕陷阱：答錯累計，第 4 次拖回入口（W71b：最後撿到的那件丟回原來的箱子、箱子重新出現）；解開＝暗匪暈四回合
- ✔ 〔行為〕點地面自動走：只走看過的格子；沒看過的地方走不到；走不進牆
- ✔ 〔行為〕光：燈火照得到身邊、照不穿牆；點亮的壁燈照得到它附近
- ✔ 〔行為〕存檔：第一次走完給修為 +30（一次）；之後記最佳步數、累計箱子；壞掉的存檔照 0 讀
- ✔ 〔行為〕中炮門門內頁：多一個「拋石車・地底密道」入口，點了去 #/jianghu/maze；只放一次；其他派不放；遠端開關 maze 關掉不放
- ✔ 〔行為〕路由：Jianghu 包一層，#/jianghu/maze 畫迷宮、#/jianghu 照舊畫長卷；開關關掉時直接開網址退回門內頁
- ✔ 〔行為〕#83 審查①：石門一定要解開殘局才開——碰門多少次、解錯多少次都不開、不穿過去；只有解對（jhMzSolved）才變地面
- ✔ 〔行為〕#83 審查②：點棋盤換成著法 jhMzMv——兩題答案從格子反推回來要一模一樣；紅方在下（第 9 列＝0 線）
- ✔ 〔行為〕專屬配樂：進迷宮指定播 maze/maze_1.mp3；換到別頁（hashchange）還原成朝代輪播；別的頁指定的配樂不會被迷宮關掉
- ✔ 〔行為〕專屬配樂：出迷宮回到進去前那一首（不重新挑歌）；進去前已有別頁指定配樂時照舊交給 bgmForce(null)
- ✔ 〔行為〕代號表 flags-codes.json 的 maze 跟程式一致：中炮門、入口鍵相同；開著用代號表的選擇器找得到入口、關掉找不到；別的代號關掉不影響迷宮入口
- ✔ 〔行為〕角色走路：等速（每格 JH_MZ_SPD 秒、不是一下就到）、連走時剩餘的路照比例；到了回 false；差超過 2.5 格直接放過去（不穿牆走；跳過糧袋 2 格照常等速）；四個方向的轉身角度
- ✔ 〔行為〕W71b 糧袋當炮架：隔一袋跳過去（算一步、落在後面那格）；兩袋並排、後面是牆都跳不過；跳過去踩到機關踏板＝踏板啟動
- ✔ 〔行為〕W71b 石門鎖：沒踩過踏板碰石門＝locked（不算回合、不開殘局、不穿過去）；踩過才是 door；點地面自動走到不了踏板（只能跳）
- ✔ 〔行為〕W71b 拖回入口：最後撿到的丟回原來的箱子（箱子重新出現、再撿一次拿到同一種）；先撿的照舊保留；什麼都沒撿就回空字串
- ✔ 〔行為〕W71b 跳過糧袋 2 格照常等速走（不是瞬移）；超過 2.5 格才直接放到
- ✔ 〔原始碼〕07z9m-maze.js：LF、沒有控制字元、沒有行內 // 註解；m.html 有登記、排在 07z9l-halls.js 後面（包得到八派的 JhHall）
- ✔ 〔行為〕W87 門派登記：中炮門照舊登記、設定照原本的常數；路由 #/jianghu/maze＝中炮門、#/jianghu/maze/<派> 有登記才算、其他網址不是迷宮
- ✔ 〔行為〕W87 守衛：直走的車上下巡、碰牆掉頭；兩個守衛都會走、都會抓人，抓到的記在 caughtBy，解開陷阱暈的是它；範圍照 range
- ✔ 〔行為〕W87 擋路與擋光分開：R 擋路但透光（光、視線穿得過去），沒設 jump 的門派糧袋不能跳；onStep 機關（推箱子）照該派寫的走
- ✔ 〔行為〕W87 多步殺：照 line 一步一步走——走對回 next（還沒將死）、最後一步回 ok；中途走錯回 bad、從頭再來；一步殺（ans）照舊
- ✔ 〔行為〕W87／W87a 題庫輪換：每一次遇到（被抓、碰門）開始時才定題、指標往後推——同一次答錯重來還是同一題，下一次換下一題；開新一輪接著上一輪的指標（換輪第一題不跟上一輪最後一題一樣）；沒給指標就照第幾次走
- ✔ 〔行為〕W87 存檔分開：每一派存自己的鍵、修為照自己的 xp 與代號；中炮門照舊存 jhMaze（舊存檔不用搬）；獎勵照該派的 rew
- ✔ 〔行為〕W87 門內頁入口：有登記 hall 的門派都放（網址 #/jianghu/maze/<派>），中炮門照舊 #/jianghu/maze；沒登記的不放；路由帶 sid 進 JhMaze
- ✔ 〔行為〕W87a 中炮門題庫：石門至少 3 題、陷阱至少 5 題，每題 2～3 步殺；core.js 獨立重算——主變每一步合法、走完黑方被將死、最後一步是炮、最後那一步殺只有一種；題目不重複
- ✔ 〔行為〕W87a 連續被抓題目不重複：題庫有 N 題，同一輪連續被抓 N 次 N 題都不一樣；開新一輪接著出，第一題不跟上一輪最後一題一樣
- ✔ 〔行為〕W87a 暗匪轉身才看到玩家：先提醒（spot）不直接抓；下一步還在紅線上（或原地等）才抓、離開紅線就沒事；自己走進紅線、暗匪走到玩家那一格照舊直接抓
- ✔ 〔行為〕#105 審查（要改 1）：暗匪碰牆掉頭、這一步正好會踩到背後的玩家——掉頭前地上沒有紅線，所以這一回合只轉身、給提醒（spot），下一回合還在紅線上才抓
- ✔ 〔行為〕#105 審查建議 1：兩個守衛時，先看有沒有守衛站在玩家那格（trap），再看視線
- ✔ 〔行為〕W87a 殘局小棋盤（開發者 iPhone：「棋盤少了L型標誌兵和炮的位置」）：4 個炮位、10 個兵位的 L 型記號（第 0、8 路只畫朝內那一半），河界寫楚河、漢界
- ✔ 〔原始碼〕W87a 紅線、暗匪在暗處也畫出來（開發者：「玩家沒有走到暗匪那邊 就會觸發被暗匪抓住」——暗處被看到時原本看不到紅線）
- ✔ 〔行為〕W87a 中炮門題目出自古譜（開發者 11/24：「你也可以從古譜找題目 比較可靠 古譜+pikafish」）：每題記出處（書名、局名），不收實戰對局
- ✔ 〔行為〕仙人指路題庫：開石門 3 題以上、被逮 5 題以上、局面不重複；每題都出自古譜（記書名、局名）；照主變走每一手合法、走完將死、最後一步用兵，開局沒有一步殺、最後一步只有一種殺法（core.js 重算；每步唯一由出題工具用 Pikafish 驗）
- ✔ 〔行為〕仙人指路題庫改壞：最後一步換成別的合法著法，重算就不是將死（重算真的有在比）
- ✔ 〔行為〕仙人指路地圖：每行一樣寬、外框是牆；一個起點、一道石門、一座樓梯、一個踏板、三個箱子、四盞以上壁燈、一條橫貫的河；從起點走得到踏板、三個箱子和石門旁邊
- ✔ 〔行為〕太湖石：擋路（走不進去、撞到不算回合）但不擋視線——兵卒隔著石頭照樣看得到
- ✔ 〔行為〕兵卒守衛：沒過河只往前一步、前面擋住就原地等（不回頭）、只看正前方；過了河改左右來回，看得到正前方和面向的那一側
- ✔ 〔行為〕仙人指路：連續被逮不會出同一題；開石門照第幾次走換題；路由 #/jianghu/maze/pawn 認得
- ✔ 〔行為〕暗門 H：擋路、擋視線；朝它走第一次只提醒（不算回合、不開），第二次推開變成地面，之後走得過去
- ✔ 〔行為〕碑刻 L：擋路；朝它走就跳卡片講一段歷史，第一次讀記進收藏 jhMzLore（每派分開、不重複記）；沒寫內容的用通用的話
- ✔ 〔行為〕包住每一派：已經登記的（中炮門）和之後才登記的都包；原本的 onStep 照樣會被呼叫；H、L 都進 solid，H 進 opaque
- ✔ 〔行為〕收藏讀檔容錯：存了奇怪的值（陣列、字串、null）都當作空的，不會壞
- ✔ 〔行為〕暗門 H（#115 審查後續）：被拖回入口（jhMzReset 不是全新）後，推開過的暗門維持打開；沒推開的照樣要推兩次、提示照舊；全新開局清掉紀錄
- ✔ 〔行為〕飛相題庫（解殺題）：開石門 3 題以上、被逮 5 題以上、kind 都是 defend、局面不重複；黑方真的有一步殺的威脅，紅方只有解答那一步解得了，開石門的一律是飛相解殺（core.js 重算）
- ✔ 〔行為〕飛相題庫改壞：解答換成別的合法著法，重算黑方照樣殺得到（重算真的有在比）
- ✔ 〔行為〕飛相地圖：每行一樣寬、外框是牆；一個起點、石門、樓梯、踏板、三個箱子、四盞以上壁燈、積水、考箱、暗門、三件碑刻；從起點走得到踏板、箱子、石門旁邊；起點不在相的紅格上
- ✔ 〔行為〕巡場的相：只走田字；象眼被擋就不往那邊飛；不落在水裡；看得到的＝下一步的落點，玩家站上去就被逮，塞住象眼就沒事
- ✔ 〔行為〕推考箱：往箱子走、後面是空地就推過去（人跟著走一格、算一回合）；後面是牆、水、別的箱子、或相站著都推不動（不算回合）

### test-jh-maze-a11y-1128.js

- ✔ 〔行為〕迷宮殘局棋盤：90 格是 role=button、名稱各不相同、一次一格 tabindex=0、選取和剛走到有後綴；格線、棋子、虛線框 aria-hidden
- ✔ 〔行為〕迷宮殘局棋盤：提示亮起時，那顆子的名稱說要動它；焦點照 axK
- ✔ 〔原始碼〕迷宮殘局棋盤的鍵盤：方向鍵移焦點、Enter／空白鍵點選、不跨行、重畫後焦點回來
- ✔ 〔原始碼〕屏風馬女塾課堂的 ‹ › 有用途名稱（上一步／下一步，中英）
- ✔ 〔行為〕改壞驗證：退回一張圖、格子共用名稱、全部 tabindex=0、棋子沒藏、拿掉方向鍵，都會被抓到

### test-jh-maze-again-hint-1128.js

- ✔ 〔行為〕「再走一次」的寫法還是 Object.assign(S, jhMzNew(…))（本測試重播的就是這條路）
- ✔ 〔行為〕W195：用過提示、通關、再走一次——新一趟第一次提示免費，不扣門派貢獻（存檔 2 點照舊是 2）
- ✔ 〔行為〕W195：門派貢獻已經是 0 時再走一次，第一次提示照樣給（原本直接被拒絕）；第二次才說不夠
- ✔ 〔行為〕W195：別派（jhMzDef 登記的派，一樣從 jhMzNew 開新一趟）再走一次也一樣，沒有門派貢獻的派也照樣每趟免費一次

### test-jh-maze-again-state-1128.js

- ✔ 〔行為〕「再走一次」的寫法還是 Object.assign(S, jhMzNew(…))（這裡重播的就是這條路）
- ✔ 〔行為〕W225：各派機關的狀態弄髒後再走一次，都回到初值（火星、銅鏡、水窪、落幕、墨閘、被誰逮到、提示亮著哪一題）
- ✔ 〔行為〕通用守門：07z9m-*.js 寫進 S 的欄位都有初值（jhMzNew、jhMzReset），或寫明另有地方重設

### test-jh-maze-fall-1124.js

- ✔ 〔行為〕從門派大廳進迷宮才播（路由先跑、這支先跑兩種順序都對）；重新整理、從別處進來不播；同一次只播一次
- ✔ 〔行為〕播的內容：該派的牆面材質、標題卡（拿掉開頭圖示、中英文）、跳過提示；不讓讀螢幕軟體念
- ✔ 〔行為〕材質同源載不到，改向 CDN 要一次；CDN 也失敗就留程式畫的磚紋（不無限重試）
- ✔ 〔行為〕時間軸：1.2 秒落地（震、塵土）、1.3 秒標題、2.4 秒收掉；點一下或換頁馬上收
- ✔ 〔行為〕減少動態：不捲、不震，只淡入淡出標題，0.9 秒收掉
- ✔ 〔行為〕主執行緒忙、第一段晚觸發時，標題卡照樣停 1.1 秒（每段等上一段真的發生才起算；Windows Claude 1 #129 Android 預驗 P2）

### test-jh-maze-helper-1130.js

- ✔ 〔混合〕jhMzMaster：十派都回自己掌門的名字（中英文），不認得的派回葛青禾
- ✔ 〔原始碼〕JhMaze 的提示人：沒有自己的 helper 時用 jhMzMaster(LV.sid)，不再寫死葛青禾

### test-jh-maze-layers-1126.js

- ✔ 〔行為〕登記多層：jhMzLayer 不動第一層；沒寫的欄位照第一層（寶箱、回門派、入口、材質、擋路字元），存檔鍵、修為鍵分開；say 疊在第一層上面；層數不對回 null
- ✔ 〔行為〕網址：第一層照舊，第二層以後加 ?l=；路由認得出派；層數讀得出來（沒寫、亂寫＝第一層）
- ✔ 〔行為〕存檔分層：第二層走完存在 jhMaze_L2、不動第一層；第一次走完給第二層的修為與去重鍵；建狀態、題目指標都收層物件
- ✔ 〔行為〕最深層：沒存檔＝1；記了只會往深、不會變淺；壞值當沒有；舊存檔（沒有 jhMzDeep）照各層通關推；只有一層的派永遠 1；跟旅程走（JOURNEY_KEYS 有 m_jhMzDeep）
- ✔ 〔行為〕選層：列出每一層的名字；沒到過的鎖住、點了沒反應；到過的點了就換到那一層的網址；點外面或「先不下去」關掉
- ✔ 〔行為〕門內頁入口：只有一層、或還沒到過第二層＝直接進第一層（跟以前一樣）；到過第二層＝先跳選層
- ✔ 〔行為〕下墜轉場：標題照層數（地底・第二層／Level 2）；從大廳來、或同一派從淺的層換到深的層才播；同層、變淺、換派、從別處都不播
- ✔ 〔行為〕新地形停下（原始碼）：走到 avoid 的格子、或機關回傳 stop，自動走和按住搖桿都停；沒寫 avoid 的層照第一層
- ✔ 〔行為〕過關畫面（原始碼）：有下一層就記到過下一層、多一顆「往下走・第N層」換到下一層的網址；標題寫第幾層；沒有下一層照舊回門派
- ✔ 〔行為〕第二層示範地圖：走得完、有不被抓的路、先踩踏板再到石門
- ✔ 〔行為〕改壞驗證：第二層蓋掉第一層、最深層不看舊存檔、選層不鎖、自動走踩水窪、say 沒疊在第一層上面，規則檢查一定抓得到
- ✔ 〔原始碼〕LF、沒有控制字元；07z9m-central2.js 全域名稱有 JH_MZ_CENTRAL2／jhMzCentral2 前綴、排在 07z9m-lore.js 後面（碑刻才包得到）、07z9m-fall.js 前面

### test-jh-maze-lore-content-1124.js

- ✔ 〔行為〕pawn：碑刻件數跟地圖一致、內容齊全、走過去讀得到；材質路徑接上
- ✔ 〔行為〕elephant：碑刻件數跟地圖一致、內容齊全、走過去讀得到；材質路徑接上

### test-jh-maze-multisol-1126.js

- ✔ 〔行為〕迷宮殘局接受所有最快殺法：主變、第二種殺法都算對；走第二種殺法時黑方照那一條應、提示照那一條；走錯分支、不是最快殺都不算；沒有 alt 的舊題照舊只認主變
- ✔ 〔行為〕alt 樹用 core.js 獨立重算：每一層收齊所有最快殺、只收最快殺、沒有更短殺法、黑方應著合法而且撐最久、終點將死、主變在樹裡
- ✔ 〔行為〕改壞驗證（程式）：不看 alt、走了分支不往下、黑方應著照主變、提示照主變，檢查一定抓得到
- ✔ 〔行為〕改壞驗證（題庫）：少收一種最快殺、多收一步不是最快殺、黑方應著不合法、主變不在樹裡、最後一步不是將死，檢查一定抓得到
- ✔ 〔行為〕題庫裡每一棵 alt 樹（--multi 出的多解，遊戲照它判斷對錯）都用 core.js 獨立重算：收齊所有最快殺、只收最快殺、黑方應著合法而且撐最久、終點將死、主變在樹裡
- ✔ 〔行為〕題庫裡帶 alt 的每一題（各派第二層），真的 jhMzTry 走遍 alt 樹：每一條最快殺都算對、黑方照那一條應、走完將死，其他著法都判錯；改壞驗證：拿掉 alt 一定抓得到
- ✔ 〔行為〕第二層題目（各派石門＋被抓）彼此不重複；改壞驗證：被抓題撞被抓題、石門撞別派石門、石門撞別派被抓題，一定抓得到
- ✔ 〔原始碼〕maze-puzzles.js：有 --multi；不加 --multi 照舊用唯一解的 verify（既有題庫 --check 逐字相同）；只有真的有第二種殺法才寫 alt；07z9m-maze.js LF、沒有控制字元

### test-jh-maze-render-1124.js

- ✔ 〔行為〕油燈閃爍：亮度倍率大多在 1 左右，偶爾暗一下（約 4% 暗到 .55、6% 暗到 .8）；每盞燈各閃各的；減少動態固定 1
- ✔ 〔行為〕像素材質：載得到就換上，最近點取樣（不糊）、不做 mipmap、一格對應整張圖一次；載不到留著程式畫的；沒給網址不載
- ✔ 〔混合〕斜俯視：鏡頭水平轉 45 度、俯角 35～40 度；方向鈕的斜箭頭跟畫面上的方向一致（北＝右上、東＝右下、南＝左下、西＝左上）
- ✔ 〔原始碼〕斜俯視用正交鏡頭、材質三張分開（地面、牆側、牆頂）、燈火和手上的燈都照 jhMzFlick 閃；事件 msg 照 say 顯示、card 開卡片、走了沒動就停下自動走
- ✔ 〔行為〕#105 審查建議：jhMzNew 的 ptr 傳 null、數字不會出錯（當沒給）；存檔的指標超過 1e6 當壞值歸 0
- ✔ 〔混合〕解殺題 kind:"defend"（飛相門，iMac Claude 1）：不顯示「N 步殺」那行；答對預設「解圍了！」、答錯「這步解不了圍」；派別 say 照舊優先
- ✔ 〔行為〕W97 掌門提示（開發者 11/24「每趟免費 1 次、之後花貢獻」）：每趟第一次免費；之後每次 1 點門派貢獻，先扣存檔、不夠再扣這趟撿到的；不夠就不給並說還差多少；新的一趟又免費一次
- ✔ 〔原始碼〕W97：提示只亮要動的子（不畫綠點）、答錯 3 次不再自動亮；按鈕寫這次要不要花貢獻；走對一步、換一題都要重新提示
- ✔ 〔混合〕W99 暗匪殘局可以逃跑但先講清楚代價（開發者 11/24「講清楚＋加逃跑鈕」）：只有被抓的殘局有逃跑鈕和說明；卡片內確認（不用 confirm）；返回手勢、頁首返回、回首頁都先確認；關掉殘局時清掉多推的紀錄；石門的先退開照舊
- ✔ 〔行為〕W87b 中炮門接上像素材質（地面、牆側；牆頂照舊程式畫），路徑在 data/maze/tex/（只放 CDN）
- ✔ 〔行為〕中炮門碑刻文書 3 件（照 #108 的格式）：種類、中英標題與內文、出處寫明遊戲整理或虛構的部分
- ✔ 〔混合〕W99 預驗建議：解開後、解錯 4 次要被拖回入口時，卡片上的逃跑鈕拿掉；中炮門三件碑刻 L 放在原本是牆的格子（擋路、擋光照舊）
- ✔ 〔行為〕中炮門迷路版（開發者 11/24「把中炮門地圖整張改成迷路版延到送審之前」）：第 13～20 列彎繞、死路至少 6 處、兩處糧袋跳躍捷徑；暗門 H 後面藏一塊碑刻（開了才站得到）；石門、踏板、暗匪廊道、起點不動

### test-jh-maze-sack-1124.js

- ✔ 〔行為〕撞到跳不過的糧袋：回傳 wall 加 block:"jump"、人不動、不算回合
- ✔ 〔行為〕一般的牆不帶 block；跳得過的糧袋照樣跳過去
- ✔ 〔行為〕畫面：block 是 jump 時說「炮只能隔一個子跳」，其他牆照舊說「前面過不去。」（中英文都有）

### test-jh-maze-save-1126.js

- ✔ 〔行為〕清單：十派每一層（含第二層示範、還沒做的第三層）的通關紀錄和題目指標、最深層都跟旅程走；帳號層的鍵沒放進去；沒有重複
- ✔ 〔行為〕兩段旅程互不影響：旅程 A 的迷宮進度存在 A 格；開新旅程 B 從頭開始；B 走的不會跑進 A；讀回 A 是 A 的進度
- ✔ 〔行為〕舊存檔升上來：迷宮鍵原本整支手機共用；升級後第一次存檔，現有進度歸給當時正在玩的那段旅程；舊的別格沒有迷宮鍵＝從頭開始；切回來進度還在
- ✔ 〔行為〕讀檔、開新旅程之前都先存目前這一格（舊玩家第一次切換時，現有迷宮進度才會先存進正在玩的那段旅程）
- ✔ 〔行為〕改壞驗證：拿掉迷宮那一行、漏掉題目指標、少一派、帳號層混進來，清單檢查一定抓得到
- ✔ 〔原始碼〕05b-save.js：LF、沒有控制字元；迷宮那一段的全域名稱有 JH_MZ_SAVE 前綴、別的檔沒有同名

### test-jh-maze-vault-1127.js

- ✔ 〔行為〕登記：07z9m-vault.js 排在 m.html 全部迷宮檔最後；只包漕船停靠四派（中炮、飛相、起馬、仙人指路）的第二層；N 擋路擋視線、p 擋路不擋視線；3D、平面畫法都有
- ✔ 〔行為〕沒鑰匙：朝銅鎖門走只說漕船停在哪一州能拿鑰匙，不開門、不動、不算回合
- ✔ 〔行為〕發鑰匙：只發給第二層有密室的派（地圖上要真的有密室門）、只發一次；密室開過也不再發
- ✔ 〔行為〕有鑰匙：打開銅鎖門走得進去；重建格子（被拖回入口、重新開局）門還開著；沒開過的派照舊是門；別派的鑰匙開不了這一派的門
- ✔ 〔行為〕殘譜架：第一次讀跳卡片、給修為一次（vault:<派>）；之後照樣讀得到、不再給
- ✔ 〔行為〕鑰匙只開密室：開密室不動踏板和石門；開過以後再正常走幾步也不動（W217）；重建、新開局後石門還在、沒踩踏板照樣打不開；水窪等該派機關的結果跟沒鑰匙時一樣
- ✔ 〔行為〕漕運：解開那一班就發那一派的密室鑰匙並在結果寫出來（四州都有）；今天已經解過的再解也拿得到；已經拿過鑰匙、沒發鑰匙時回傳值剛好是 { first: true }
- ✔ 〔行為〕改壞驗證：沒鑰匙也開、重建後門又關上、鑰匙重複發、鑰匙順便開石門、開密室順便算踩過踏板、重建時連石門一起拆、開過密室後每走一步才算踩過踏板（四派）、漕運沒發鑰匙時多帶 key、別派鑰匙也能開（全部、只有某一組、第二次撞門才開）、不看地圖就發鑰匙，上面的檢查都要抓得到
- ✔ 〔原始碼〕07z9m-vault.js：LF、沒有控制字元、沒有 // 註解；全域名稱都有 JH_MZ_VAULT／jhMzVault 前綴；存檔清單加了 m_jhMzKey

### test-jh-opp-1126.js

- ✔ 〔行為〕登記：列炮門有登記、路由 #/jianghu/maze/opposite_cannon；兩個淨面戲軸；不能跳；有冷光柱機關；門內頁有入口；三個寶箱
- ✔ 〔行為〕淨面戲軸的規則都符合（緊鄰四格、飛將看整欄、隔水溝也看得到、戲箱擋住、橫的不飛、繞九宮外圈一格一格走）
- ✔ 〔行為〕改壞驗證：拿掉飛將、穿過戲箱看、跑出九宮、斜著走，規則檢查一定抓得到
- ✔ 〔行為〕冷光柱：走進光柱那一格，整條直行（上下到被擋光的東西為止）都看得到，越過水溝；撞牆不算；走到別的地面不會
- ✔ 〔行為〕會被抓：站在戲軸同一欄、中間沒有戲箱，隔很遠也會被發現；躲到戲箱後面就沒事
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、光柱、水溝、戲箱都有；全部走得到；兩個戲軸各在一個 3×3 九宮、開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被戲軸看到的路，先踩踏板、再走到石門前；兩個戲軸的步調差換成 7（被抓解題、其中一個停 4 回合後）也走得過
- ✔ 〔行為〕題庫：石門 3 題（炮收尾、紅方雙炮優先）、陷阱至少 5 題；core.js 獨立重算——每步合法、走完將死、最後一步是對的子、沒有更短的殺法；不跟別派重複、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-opp.js：LF、沒有控制字元、沒有行內 // 註解；新的全域名稱都有 JH_MZ_OPP／jhMzOpp 前綴；m.html 排在共用程式後面；開場說明用搖桿的新說法

### test-jh-opp2-1126.js

- ✔ 〔行為〕登記：列炮第二層；車衛看整排、將衛照第一層；繩扣是自動走要避開的地形；布景擋路擋光；碑刻一則；寶箱有稱號「粉墨登場」；修為 +40
- ✔ 〔行為〕墜落布景的規則都符合（走進繩扣落下、繩扣變回地面、布景擋路擋光、有守衛的格不落、截斷車衛視線、拖回入口還原）
- ✔ 〔行為〕改壞驗證：布景不擋光、不擋路、有守衛也落、繩扣不會消失，規則檢查一定抓得到
- ✔ 〔行為〕自動走繞開繩扣、點的終點是繩扣可以走
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯、繩扣各一個；三個箱子、一塊碑刻；全部走得到；車衛那條長廊必經；布景落下後還到得了石門；將衛的九宮都是地面；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕題庫：石門 3 題（馬收尾：側翼突破）、被抓至少 5 題（兵收尾的殺題；開發者 11/26 選「換成馬、兵收尾」）；core.js 獨立重算；不跟列炮第一層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-opp2.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_OPP2／jhMzOpp2 前綴；m.html 排在列炮第一層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-opp3-1126.js

- ✔ 〔行為〕登記：列炮門第三層；兩個將衛＋一個車衛（208 複核⑦：跟第二層的車衛＋將衛不一樣）；放下的戲帳擋光不擋路；碑刻一則（《陶庵夢憶》、不用《金陵瑣事》）；寶箱有收藏品「絕密戲曲殘譜」；修為 +60；結尾寫三層都走完
- ✔ 〔行為〕戲帳規則都符合（踩踏板整排放下、再踩收起、放下不擋路、擋車衛和將衛的視線、收起不擋、守衛鑽得過）
- ✔ 〔行為〕改壞驗證：踏板不換戲帳、戲帳擋路、車衛看穿戲帳、戲帳不擋光，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、一個戲帳踏板、至少四片戲帳；全部走得到；碑刻旁有可站的格子；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕被抓拖回入口：戲帳照共用規則回到收起的樣子
- ✔ 〔行為〕題庫：石門 3 題（馬兵鎖門、兵收尾的三步殺）、被抓至少 5 題（兵收尾的三、四步殺，不用炮車收尾）；core.js 獨立重算；不跟列炮門第一、二層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜；說明的步數＝line
- ✔ 〔原始碼〕07z9m-opp3.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_OPP3／jhMzOpp3 前綴；m.html 排在列炮門第二層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-palace-1126.js

- ✔ 〔行為〕登記：反宮馬門有登記、路由 #/jianghu/maze/palace_horse；兩個墨工傀儡各管一片工坊；不能跳；墨池走得過去、擋光；門內頁有入口；三個寶箱
- ✔ 〔行為〕墨工傀儡的規則都符合（八個日字落點、蹩馬腿、玩家站馬腿、墨池裡看不到也抓不到、反宮挑最遠的落點、只跳日字、不出工坊、不踩墨池、不馬上跳回去）
- ✔ 〔行為〕改壞驗證：不蹩馬腿、看得到墨池裡、往中心跳、跳出工坊、踩墨池、直走一格，規則檢查一定抓得到
- ✔ 〔行為〕廢墨池：玩家燈火照得到墨池本身、照不到墨池後面；走得進去；站在墨池裡傀儡的落點正好是你也不會被抓
- ✔ 〔行為〕會被抓：站在傀儡的日字落點上一直不走會被逮到；站在牠的馬腿上沒事
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、至少四個墨池；全部走得到；兩個傀儡的工坊不重疊、起點在工坊裡、開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被傀儡看到的路，先踩踏板、再走到石門前；任一個傀儡慢 1～7 回合（被抓解題後停 4 回合也在裡面）都走得過
- ✔ 〔行為〕題庫：石門 3 題（紅方有炮、馬收尾：馬後炮）、陷阱至少 5 題（兵收尾）；core.js 獨立重算——每步合法、走完將死、最後一步是對的子、沒有更短的殺法；不跟別派重複（含仕角炮兩段）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-palace.js：LF、沒有控制字元、沒有行內 // 註解；新的全域名稱都有 JH_MZ_PALACE／jhMzPalace 前綴；m.html 排在共用程式和屏風馬門後面；開場說明用搖桿的新說法

### test-jh-palace2-1126.js

- ✔ 〔行為〕登記：反宮馬第二層；兩個墨工傀儡（照第一層）；墨閘踏板一個、它管的閘墨池一開始都漲滿；漲滿擋路擋光、廢墨池照舊走得進去擋光；碑刻一則；寶箱有稱號「墨隱刀鋒」；修為 +40
- ✔ 〔行為〕墨閘的規則都符合（走進踏板切換、原地等不切換、再走進切回去、漲滿走不進去也擋光、有傀儡站著的那一格不漲）
- ✔ 〔行為〕改壞驗證：只會乾不會漲、有傀儡也漲、漲滿可以走、漲滿不擋光，規則檢查一定抓得到
- ✔ 〔行為〕墨閘一變，傀儡的路線跟著變（引開傀儡）；被拖回入口墨閘照地圖原樣；廢墨池照舊能躲
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯、墨閘踏板各一個；三個箱子、一塊碑刻、至少四個廢墨池；一開始到不了石門（閘墨池擋著），閘墨池乾了全部走得到；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被傀儡看到的路，踩墨閘、踩機關踏板、走到石門前；任一個傀儡慢 1～7 回合都走得過
- ✔ 〔行為〕題庫：石門 3 題（兵收尾：馬兵聯攻）、被抓至少 5 題（馬收尾的殺題；開發者 11/26 選「換成馬、兵收尾」）；core.js 獨立重算；不跟反宮馬第一層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-palace2.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_PALACE2／jhMzPalace2 前綴；m.html 排在反宮馬第一層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-palace3-1126.js

- ✔ 〔行為〕登記：反宮馬門第三層；一快一慢兩隻傀儡；墨口是自動走要避開的地形、不擋路；碑刻一則（遊戲整理、不引宗譜）；寶箱有收藏品「萬曆孤本雕版」；修為 +60；結尾寫三層都走完
- ✔ 〔行為〕墨口與雙速傀儡的規則都符合（人踩墨口冒到另一頭、另一頭有人冒不出來、傀儡被捲走換工坊、慢的隔回合跳、自動走繞開墨口）
- ✔ 〔行為〕改壞驗證：人踩墨口不會冒出去、另一頭有人照樣冒、慢的每回合都跳、傀儡不會被墨口捲走，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、四個墨口；全部走得到；碑刻旁有可站的格子；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕被抓拖回入口：傀儡回到原本的工坊（照共用規則重擺）
- ✔ 〔行為〕題庫：石門 3 題（馬收尾的三步殺：退馬反擊）、被抓至少 5 題（馬收尾的三、四步殺，不用炮車收尾）；core.js 獨立重算；不跟反宮馬門第一、二層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜；說明的步數＝line
- ✔ 〔原始碼〕07z9m-palace3.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_PALACE3／jhMzPalace3 前綴；m.html 排在反宮馬門第二層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-pawn2-1126.js

- ✔ 〔行為〕仙人指路第二層：登記、竹林、自動走、視線、走得過
- ✔ 〔行為〕仙人指路第二層：題庫 3＋6 題、每題有棋譜、不跟第一層重複
- ✔ 〔行為〕仙人指路第二層：修為 +40、存檔鍵分層、碑刻標「遊戲整理」
- ✔ 〔行為〕改壞驗證：竹林可以橫走、自動走不看竹林、過河沒加左右視線，檢查都要抓得到

### test-jh-pawn3-1126.js

- ✔ 〔行為〕仙人指路第三層：登記、流水石階、自動走、三隻兵卒、走得過
- ✔ 〔行為〕仙人指路第三層：題庫 3＋3 題（sq068、lk190、sq082 拿掉，W186）、不跟第一、二層重複
- ✔ 〔行為〕仙人指路第三層：修為 +60、存檔鍵分層、碑刻標「遊戲整理」
- ✔ 〔行為〕改壞驗證：水不沖、自動走會踩流水、只剩兩隻兵，檢查都要抓得到

### test-jh-portrait-ld-1221.js

- ✔ 〔行為〕jhWarm 先抓長卷上有駐地的掌門立繪，同一次開 App 只抓一次
- ✔ 〔行為〕省流量模式不先抓；OSC 還沒載好（沒有名單）也不會壞，之後還能再抓
- ✔ 〔混合〕按入口（jhGo）和首頁掛上入口後都會叫 jhWarm
- ✔ 〔行為〕牌旗立繪：先帶 ld，onload 拿掉 ld；onerror 交給 jhImgBad
- ✔ 〔行為〕立繪 404：00-util 剛把 src 換成 CDN（cdnTry）那一次放過，CDN 也失敗才拿掉
- ✔ 〔原始碼〕.ld 時透明、沒有底色和邊框，載好淡入；寬高規則不動（牌旗寬度不變，fit 避讓不受影響）

### test-jh-qima-1122.js

- ✔ 〔行為〕傌照真的走法：蹩馬腿走不過去；不吃子
- ✔ 〔行為〕險格＝傌停在那裡時，黑子能直接吃到（黑方不動）
- ✔ 〔行為〕最短安全路線：自己算一遍廣度優先，跟模組一樣；繞開險格會變遠
- ✔ 〔行為〕出題：三級每天都出得滿三題；黑子數、最短步數都在這一級範圍；起點與終點都安全；雙方都沒被將軍；同一天固定
- ✔ 〔行為〕每天全對只給一次修為 +10；換日再給；存檔記住上次選的難度
- ✔ 〔原始碼〕m.html 在 07z9d 之後引入 07z9f；存檔清單有 m_jhQima；沒有 CR；一行程式後面沒有 // 註解

### test-jh-same-1126.js

- ✔ 〔行為〕登記：順炮門有登記、路由 #/jianghu/maze/same_cannon；三個鹽道暗哨；不能跳；有鹽灶機關；門內頁有入口；三個寶箱
- ✔ 〔行為〕鹽道暗哨的規則都符合（衝兩格、第二格擋只走一格、撞牆花一回合轉身、衝到玩家就停、只看正前方 RANGE 格）
- ✔ 〔行為〕跟中炮門的暗匪不一樣：同一條空廊，暗哨一回合衝兩格、暗匪一格；撞牆時暗匪當回合就往回走、暗哨原地轉身
- ✔ 〔行為〕改壞驗證：暗哨改成中炮門那種走法（一格、撞牆當回合掉頭），或連背後都看得到，規則檢查一定抓得到
- ✔ 〔行為〕視線：被鹽灶擋住就看不到後面；最遠 RANGE 格（長廊比 RANGE 長時看不到盡頭）
- ✔ 〔行為〕鹽灶：走到旁邊（上下左右）就點亮、記在 S.lit、之後一直亮；撞牆不算；鹽灶本身走不進去
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、至少兩座鹽灶；全部走得到；暗哨各自在一條直的長廊上、開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被暗哨逮到的路，先踩踏板、再走到石門前
- ✔ 〔行為〕會被抓：玩家站在長廊上、暗哨面向玩家又在 RANGE 內＝被看到（spot），下一回合還在就逮到（trap）
- ✔ 〔行為〕題庫：石門 3 題（雙炮）、陷阱至少 5 題；core.js 獨立重算——每步合法、走完將死、最後一步是炮、沒有更短的殺法；不跟別派重複；都出自古譜
- ✔ 〔原始碼〕07z9m-same.js：LF、沒有控制字元、沒有行內 // 註解；新的全域名稱都有 JH_MZ_SAME／jhMzSame 前綴；m.html 排在共用程式後面；開場說明用搖桿的新說法

### test-jh-same2-1126.js

- ✔ 〔行為〕登記：順炮第二層；兩個衝刺暗哨；灰燼是自動走要避開的地形、不擋路不擋光；碑刻一則；寶箱有頭像「霜鹽結晶」；修為 +40
- ✔ 〔行為〕火星和衝刺暗哨的規則都符合（沒火星照第一層、同一直線轉向衝、衝到火星停、牆擋不理、不同直線不理、亮 2 回合、灰燼激起火星照亮 5 格、牆後照不到）
- ✔ 〔行為〕改壞驗證：火星不會熄、隔牆也被吸引、斜的也被吸引、火星不照亮，規則檢查一定抓得到
- ✔ 〔行為〕自動走繞開灰燼、點的終點是灰燼可以走；暗哨被火星引過來時照樣會抓人
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、至少兩堆灰燼、一座鹽灶；全部走得到；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被暗哨看到的路，先踩踏板、再走到石門前；任一個暗哨慢 1～7 回合都走得過
- ✔ 〔行為〕題庫：石門 3 題（馬收尾：棄子搶攻）、被抓至少 5 題（兵收尾的殺題；開發者 11/26 選「換成馬、兵收尾」）；core.js 獨立重算；不跟順炮第一層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-same2.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_SAME2／jhMzSame2 前綴；m.html 排在順炮第一層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-same3-1126.js

- ✔ 〔行為〕登記：順炮門第三層；三個衝刺暗哨；鹽箱擋路擋光、會移動；碑刻一則（遊戲整理、不引《明儒學案》）；寶箱有收藏品「灶戶的鹽票」；修為 +60；結尾寫三層都走完
- ✔ 〔行為〕鹽箱規則都符合（推一格、後面不是空地或有守衛推不動、擋暗哨視線、暗哨碰到會轉身）
- ✔ 〔行為〕改壞驗證：推了鹽箱不動、推進寶箱格、推到守衛身上、鹽箱不擋視線，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、四個鹽箱；全部走得到（鹽箱推得開）；碑刻旁有可站的格子；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕被抓拖回入口：鹽箱照共用規則擺回原位（推錯不會卡死）
- ✔ 〔行為〕題庫：石門 3 題（馬兵聯手、兵收尾的三步殺）、被抓至少 5 題（馬收尾的三、四步殺，不用炮車收尾）；core.js 獨立重算；不跟順炮門第一、二層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜；說明的步數＝line
- ✔ 〔原始碼〕07z9m-same3.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_SAME3／jhMzSame3 前綴；m.html 排在順炮門第二層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-screen-1122.js

- ✔ 〔行為〕起始局面＝中炮過河車對屏風馬（7 手都合法、走完輪黑）
- ✔ 〔行為〕開始守中宮：玩家執黑、從定式局面開、強度照園子棋友、jPending 記下 10 步
- ✔ 〔行為〕大子淨虧：被吃一車＝9；車換車＝0；兵不算
- ✔ 〔行為〕走滿 10 步、沒淨虧：過關、修為 +20 只給一次、回門內頁、這盤記成已結束
- ✔ 〔行為〕先棄後取（開發者 11/22）：大子淨虧 3 分以上先不判輸，記下從第幾步開始虧並提醒；寬限 2 步後還虧才判輸、不給修為
- ✔ 〔行為〕先棄後取：寬限內取回（淨虧回到 3 分以下）就清掉紀錄、繼續守；之後再虧重新起算
- ✔ 〔行為〕先棄後取：走滿 10 步時寬限還沒過＝繼續下，寬限過了還虧才判輸（12/11 判對錯盤查 P3，原本走滿就判輸）；沒虧才過關
- ✔ 〔行為〕PR #39 審查：換子途中（紅方剛吃黑馬、輪到玩家還沒吃回）不判也不記；輪到紅方時才開始算
- ✔ 〔行為〕別的對局照原本的 lvWatch；分出勝負時照原本結算、另外記守了幾步
- ✔ 〔行為〕W120：過關跳回門內、被破的吐司延後才做：到時換了頁或已經開了別盤就不做；還在這一盤照做
- ✔ 〔行為〕對局頁頂欄名稱：守中宮另外寫，其他照原本
- ✔ 〔混合〕Pikafish 盤整 P1（11/24）挑錯著：按「就是這步」但不是錯的那手時，停在紅方那手（n 奇數）要說「這是紅方走的」、黑方那手說「沒問題」、還沒走說先往下看
- ✔ 〔行為〕挑錯著、算帳每天只給一次修為 +10（換日再給）
- ✔ 〔行為〕門內設定：前院不站門人、沒有前院入口；石馬、算盤兩個入口；中炮門不受影響
- ✔ 〔行為〕3D 走路：起點叫 dock（07z9b 傳 home:"dock"）、每個入口的停靠點都在路網上、路網連通
- ✔ 〔原始碼〕m.html 在 07z9b 之後引入 07z9c；存檔清單有 m_jhScreen；一行程式沒有 // 註解

### test-jh-screen-1126.js

- ✔ 〔行為〕登記：屏風馬門有登記、路由 #/jianghu/maze/screen；兩隻銅人都用馬的走法；石鼓擋路不擋光；不能跳；門內頁有入口
- ✔ 〔行為〕馬的視線：空房間中間看得到八個日字落點；靠牆只剩房間裡的那幾個
- ✔ 〔行為〕蹩馬腿：馬腿被石鼓擋住、或玩家站在馬腿上，那兩個方向都跳不過去、也看不到；落點是石鼓也不行
- ✔ 〔行為〕馬的走法：照目前方向跳日字、跳不過去就順時針換方向；巡 60 回合都停在走得到的格子、不穿牆、不越廳；開局不會一開始就被抓
- ✔ 〔行為〕巡法固定案例（#196 審查第 1 點：銅人不動、改成逆時針都要抓得到）：空房間照目前方向跳；馬腿被蹩就順時針換下一個方向；上廳銅人的巡場路線固定
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子；全部走得到
- ✔ 〔行為〕走一趟：一定有一條不被銅人逮到的路，先踩踏板、再走到石門前
- ✔ 〔行為〕題庫：石門 3 題、陷阱至少 5 題；core.js 獨立重算——主變每步合法、走完將死、最後一步是馬、最短就是這個步數；不跟中炮、過宮炮、仙人指路重複；都出自古譜
- ✔ 〔原始碼〕07z9m-screen.js：LF、沒有控制字元、沒有行內 // 註解；m.html 登記在 07z9m-maze.js 後面；開場說明用搖桿的新說法

### test-jh-screen-mate-full-1217.js

- ✔ 〔行為〕走滿 10 步那一步將死：算守住（記過關、第一次給 20 修為），不說「要走滿 10 步才算」
- ✔ 〔行為〕寬限期內第 11、12 步將死也算守住
- ✔ 〔行為〕10 步內將死照舊不算（寫明的設計）：說要走滿 10 步、沒有過關紀錄、不給修為
- ✔ 〔行為〕改壞驗證：拿掉「已走滿就照守住結算」那一行，走滿 10 步將死就沒記過關

### test-jh-screen2-1126.js

- ✔ 〔行為〕登記：屏風馬第二層；兩隻銅人馬衛各巡一廳；地裂擋路不擋光；碑刻一則；寶箱有頭像框「中都石獸」；修為 +40
- ✔ 〔行為〕銅人馬衛的規則都符合（八個落點、地裂不擋馬腿、石鼓擋、落不到地裂、玩家站馬腿、不出廳、照第一層的巡法）
- ✔ 〔行為〕改壞驗證：地裂擋馬腿、能落在地裂上、石鼓不擋腿、跳出自己那一廳、玩家站馬腿也照跳，規則檢查一定抓得到
- ✔ 〔行為〕地裂：玩家走不過去、燈火照得到對面；銅人落不到地裂上，地裂旁邊那一格銅人跳得到就會被看到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、兩條地裂；全部走得到；拿掉石橋就到不了石門；銅人起點在自己那一廳、開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被銅人看到的路，先踩踏板、再走到石門前；任一隻銅人慢 1～7 回合都走得過
- ✔ 〔行為〕題庫：石門 3 題（馬收尾，雙馬優先、至少兩題雙馬：雙馬聯攻）、被抓至少 5 題（馬收尾的殺題）；core.js 獨立重算；不跟屏風馬第一層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜
- ✔ 〔原始碼〕07z9m-screen2.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_SCREEN2／jhMzScreen2 前綴；m.html 排在屏風馬第一層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-screen3-1126.js

- ✔ 〔行為〕登記：屏風馬門第三層；兩隻連環馬衛；石鼓擋路不擋光；碑刻一則（《御製皇陵碑》）；寶箱有收藏品「殘局銅盤」；修為 +60；結尾寫三層都走完
- ✔ 〔行為〕石鼓和連環馬衛的規則都符合（轉 90 度花一回合、凸起格人能走、凸起蹩馬腿、兩隻同方向跳、蹩住一隻兩隻一起換方向、暈的不跟、石鼓擋路不擋光）
- ✔ 〔行為〕改壞驗證：石鼓不轉、凸起不蹩腿、兩隻各跳各的、轉石鼓不算回合，規則檢查一定抓得到
- ✔ 〔行為〕地圖：每列一樣寬、四周是牆；入口、石門、踏板、樓梯各一個；三個箱子、一塊碑刻、四個石鼓；全部走得到；碑刻旁有可站的格子；開局不會被抓
- ✔ 〔行為〕走一趟：一定有一條不被守衛看到的路，先踩踏板、再走到石門前；任一個守衛慢 1～7 回合都走得過
- ✔ 〔行為〕被抓拖回入口：轉過的石鼓還是那個方向（記在 S.drum3，跟仕角炮第二層的銅鏡一樣）
- ✔ 〔行為〕題庫：石門 3 題（雙馬、馬收尾的三步殺：雙馬飲泉）、被抓至少 5 題（兵收尾的三、四步殺，不用炮車收尾）；core.js 獨立重算；不跟屏風馬門第一、二層重複（開發者 11/26：只在同一派各層不重複）、兩段不重複；都出自古譜；說明的步數＝line
- ✔ 〔原始碼〕07z9m-screen3.js：LF、沒有控制字元、沒有行內 // 註解；全域名稱有 JH_MZ_SCREEN3／jhMzScreen3 前綴；m.html 排在屏風馬門第二層、碑刻後面，下墜轉場前面；開場說明用搖桿的新說法

### test-jh-screen3-again-1128.js

- ✔ 〔原始碼〕登記：石鼓原始表有石鼓；07z9m-screen3.js 排在 07z9m-vault.js 前面；迷宮畫面的「再走一次」還是 Object.assign(S, jhMzNew(...))
- ✔ 〔行為〕再走一次：上一趟轉過的石鼓全部回到地圖原本的方向；之後再轉也不會改到原始表
- ✔ 〔行為〕被拖回入口：轉過的石鼓照舊是那個方向（原本的規則）
- ✔ 〔行為〕其他派、其他層不受影響：新開局沒有 drum3；中炮第二層的密室包裝照樣有效（新開局有銅鎖門）
- ✔ 〔行為〕改壞驗證：拿掉包裝、被拖回也重設、重設時直接拿原始表，上面的檢查都要抓得到

### test-jh-shunpao-1122.js

- ✔ 〔行為〕連將殺步數：一步叫將就將死＝1；要叫兩次將＝2；只靠不叫將的安靜著法殺不算
- ✔ 〔行為〕題庫 90 題：盤面合法、雙方都沒被將軍；另一套獨立搜尋重算輪走方最快步數＝答案、少一步殺不了；難度範圍照規格
- ✔ 〔行為〕選項跟題庫一致（順炮 P3）：每一級畫面上的選項，正好就是題庫裡出現的答案；每個選項至少 10 題，沒有永遠不對的選項
- ✔ 〔行為〕示範殺法在手機上不會卡：最長的 5 步殺，每題算示範殺法都在 1.5 秒內（電腦上量）
- ✔ 〔行為〕示範殺法：每一題都逐步重放——每步合法、攻方每步都叫將、走 n 步、最後將死
- ✔ 〔行為〕一輪 3 題：同一天同一級固定、不重複；換一天會換題
- ✔ 〔行為〕修為一天只給一次；今天最多連對幾題記在存檔（換日重算）
- ✔ 〔原始碼〕只開一個入口 jhShunpaoOpen、掛進 m.html 與旅程存檔；不再比紅黑誰先；沒有一行程式後面接 // 註解；不動 07z9b

### test-jh-wind-min-moves-1217.js

- ✔ 〔行為〕順風的掌門：一步沒走（0 手）、只走 9 手就認輸，不送順風禮；10 手以上輸了照送一次
- ✔ 〔行為〕第一次贏照 1.5 倍（30→45），跟手數無關
- ✔ 〔原始碼〕zmGameEnd 把這盤的手數傳給 OSC.zmReward
- ✔ 〔行為〕改壞驗證：包裝不看手數（照以前 !!res），0 手認輸就拿到順風禮

### test-jh-xianren-1122.js

- ✔ 〔行為〕題庫：第 7～16 課、每課兵七兵三各一條；每條從開局照走都合法、紅方先挺兵；布局分類跟黑方第一步動的子一致
- ✔ 〔行為〕出題：選項三個不重複、含答案、都有同一邊挺兵的例題；初級三種子、中級一同類、高級兩同類；同一天同一級固定、一輪三題答案不同
- ✔ 〔行為〕Pikafish 盤整 P2（11/24）：黑方著法一樣、只差順序的兩課（第 8、12 課）不能同時當選項；三級各 60 天都不會出現
- ✔ 〔行為〕答錯說明：指出黑方第一個分岔的那一步（另外照主線獨立比一次），而且那一步確實只有答案這一路會走
- ✔ 〔行為〕提示：最特別的一步＝另外兩個選項在同一步都不會這樣走
- ✔ 〔行為〕每天修為：一輪全對 +10，同一天不再給；換日再給；探路紀錄累計答對題數
- ✔ 〔原始碼〕只開一個全域入口 jhXianrenOpen；DOM id 都用 jhXr 開頭；沒有行內 // 註解；m.html、存檔鍵、testkinds 各一行

### test-jh-zm-engine-1123.js

- ✔ 〔行為〕局面合法檢查本身：照面、子數超過、仕相兵站錯位置都抓得到（對照組）
- ✔ 〔行為〕順炮門 90 題：每一題局面都合法（子數上限、九宮、仕相兵位置、將帥不照面、雙方都沒被將軍）
- ✔ 〔行為〕順炮門：每一題都有引擎紀錄，Pikafish 的最短殺（不限連將）正好等於答案——沒有比連將更快的殺；W73 回報的兩題不在題庫
- ✔ 〔行為〕仕角炮門 60 題：每一題都有引擎紀錄；答案「吃」的吃要是最佳或差 50 cp 內，答案「不吃」的不吃最佳比吃好 100 cp 以上；W73 回報的 13 題不在題庫
- ✔ 〔行為〕反宮馬門：palace_horse_06 例題 b（炮二平五 砲8平6…第 2 手漏中卒）不再出成題目
- ✔ 〔原始碼〕出題腳本：順炮有子數上限、照面、引擎紀錄等於答案；仕角炮有引擎條件 50／100 cp

### test-jhgate-noreplay-1212.js

- ✔ 〔行為〕① 門派對局下完回十州棋館不再播；從首頁進來照播
- ✔ 〔行為〕② 進對局前不在十州棋館照播；重新整理在對局頁不播
- ✔ 〔行為〕③ 只記 30 筆；同一個網址重複不算換頁
- ✔ 〔行為〕④〔原始碼〕對局頁、十州棋館頁的判斷式

### test-jianghu-1118.js

- ✔ 〔待分類〕十派每一派都有駐地，座標都在長卷圖裡；牌旗在站點上方
- ✔ 〔待分類〕十派所有道路的節點都連成同一個步行路網
- ✔ 〔待分類〕各區的道路、石階和橋可點；山壁、河面與屋頂不吸附
- ✔ 〔待分類〕W23 手機點擊：一個指尖內吸到最近的路，太遠的地方不走並原地提示
- ✔ 〔待分類〕仕角炮門石坪容易點選，隔壁山壁保持禁行
- ✔ 〔待分類〕途中改道仍走路網；路線選擇、門派名帖和跨區移動分開
- ✔ 〔待分類〕長卷點路面能下山、繞過水榭走到對岸，連續點相鄰路段可改道
- ✔ 〔待分類〕先前照片的落點與本次紅圈可跨區走，經過村落外側步道
- ✔ 〔待分類〕十派廣場走到點下的位置，進出與改道都不切出邊界
- ✔ 〔待分類〕照片岸路和路肩都可由長卷的左右兩端走到，岸邊水面仍擋路
- ✔ 〔待分類〕頁面：路由、組版 include、淡出淡入、第一次歡迎文字、入口（首頁遠山、找地方、開局棋路頁）
- ✔ 〔待分類〕文字中英並列（不靠外掛字典）
- ✔ 〔待分類〕圖：art/yunhe/pano.webp 在、大小合理

### test-jianghu-wind-1121.js

- ✔ 〔行為〕候選門派：四種天氣的候選都是真的派，十派每一派至少在一種天氣裡會順風
- ✔ 〔行為〕挑派：每段 2～3 派、不重複、都在那種天氣的候選裡；同一天同一段結果固定
- ✔ 〔行為〕挑派會輪替：晴天一週下來，候選的五派每一派都輪得到，也不是每段都同一組
- ✔ 〔行為〕天氣判斷：下雪、下雨照共用天氣；沒下雨雪時入夜算夜、白天算晴
- ✔ 〔行為〕上課修為：順風的派第一次完成照 1.5 倍給，不順風照舊；已拿過的每派每天多給一次 10 修為
- ✔ 〔行為〕掌門修為：順風的派第一次贏照 1.5 倍；再下（輸、和、贏都算下完一盤）每派每天多給一次
- ✔ 〔行為〕包一次就好：包住 07z9 那段再跑一次，也不會把加成疊兩層
- ✔ 〔行為〕進長卷的提示：同一段時間只跳一次，寫出順風的派名、不寫倍率
- ✔ 〔原始碼〕長卷與駐地小卡：順風的旗號加 wind、掛「順風」大字；小卡只寫「修為多給」，畫面上不寫倍率；減少動態時不閃
- ✔ 〔行為〕PR #15 審查：掌門盤照開局那一刻算順風——開局順風、結算時換段了也照給；開局不順風、結算時才順風也不給
- ✔ 〔原始碼〕PR #15 審查：掌門頁與大百科的「+30」都補上「順風時更多」，中英都有

### test-jinju-pick-1213.js

- ✔ 〔行為〕書目沒有 jinju（資料檔還沒上線）：清單只列六部古譜，沒有「今局」
- ✔ 〔行為〕書目有 jinju（發布後 books.json 列了這本）：「今局」排在六部古譜後面
- ✔ 〔行為〕書目還沒回來就點：先不列「今局」，六部古譜照常
- ✔ 〔行為〕改壞驗證：清單換回無條件列 LB_PICK_MORE，書目沒有 jinju 也會多出「今局」（上面第 1 項會紅）

### test-jret-1123.js

- ✔ 〔行為〕真的 jBack／jPlace：沒有來處時照舊（園子回渡口、驛站回驛站、觀星臺等不受影響）
- ✔ 〔行為〕門下棋友（園子型）：在中炮門門內頁按「切磋」→ 開局前記下來處；對局頁返回、結算視窗返回鈕都回中炮門門內頁
- ✔ 〔行為〕門下棋友（驛站型、秘境型）：回那一派的門內頁；不在門內頁時也照傳進來的派別
- ✔ 〔行為〕挑戰掌門、十州踢館：照開局當下所在的頁面（長卷＝十州棋館、門派修行頁＝門派修行、門內頁＝派名）
- ✔ 〔行為〕屏風馬門守中宮：對局頁返回回屏風馬門門內（原本 jh:guard: 落到石桌往事書架）
- ✔ 〔行為〕之後從渡口自己開園子棋（沒有登記）：紀錄清掉，返回鍵、結算返回鈕都照舊回渡口；對局頁「換一位棋友」（同代號）則保留
- ✔ 〔行為〕紀錄 12 小時後失效；網址不是 #/ 開頭的不採用
- ✔ 〔行為〕修行頁 #/school/<角色> 照 oscHome 標題：已入派＝某某的某派修行（英文只寫派名）、還沒入派＝某某的門派、不在隊伍＝門派修行；從這頁挑戰掌門，返回與結算鈕也照這個（#76 第三輪審查）
- ✔ 〔行為〕英文介面：派名不截斷，開局後才換語言也跟著變（#76 第二輪審查：原本存死、截成 12 字）
- ✔ 〔行為〕返回鍵的字：bkName 對十州棋館、門內頁、門派修行寫名字（門內頁寫派名），其他頁照舊
- ✔ 〔行為〕返回鍵的去處 bkTo：前院小卡留下 ~ 紀錄、在對局頁按上一頁回到門內頁時，跳過卡片和門內頁自己，字寫「回十州棋館」（#76 第四輪審查：原本找到自己，寫回中炮門卻去 #/jianghu）
- ✔ 〔原始碼〕jStart 第一件事核對來處；對局頁頂端返回鍵先看來處；園子結算視窗用 jParkBackBtn；jBack 原本的開頭照舊（test-fb897）
- ✔ 〔行為〕W81：先開掌門局沒下完，再到門內按門下棋友：選「⏳ 繼續那一盤」，掌門局照舊回屏風馬門；選「放棄，開新的」，新的那盤回中炮門、掌門局的紀錄清掉
- ✔ 〔行為〕W81：掌門局的對局頁標題寫「派名掌門・名字」，中英文都對；找不到掌門、一般驛站照舊

### test-kaiju-late-1125.js

- ✔ 〔行為〕ok() 說不能播：一開始就不播，也不排重試
- ✔ 〔行為〕ok() 說可以播、沒有過場擋住：照常播一次（紅先）
- ✔ 〔行為〕等過場收掉的期間棋局開始走了：重試時取消，不會在對局中途跳出來
- ✔ 〔行為〕過場一直不收、等滿 40 次（16 秒）上限：棋局已經開始就不播（原本這時會照播）
- ✔ 〔行為〕過場收掉時還沒走子：照常播（修正沒有把正常的開局特效拿掉）
- ✔ 〔行為〕W121：棋盤已經不在畫面上（換到首頁了）：就算 ok 說可以，也不播
- ✔ 〔行為〕舊的呼叫沒帶 ok：行為跟以前一樣（沒擋住就播）
- ✔ 〔原始碼〕練功房、線上對局呼叫 kaijuFx 都帶 ok：同一盤、還沒走子（線上再比 gid）

### test-kick-resume-1216c.js

- ✔ 〔行為〕接下戰書下到一半離開，再按一次「接下戰書」接著下同一盤：贏了照樣記破陣、給「十州踢館」30 修為
- ✔ 〔行為〕同一盤踢館從掌門小卡按「🏯 挑戰掌門」接回：一樣算踢館
- ✔ 〔行為〕對照：手上是同一位掌門的一般盤（不是戰書局面），按「接下戰書」接著下那一盤，贏了不算破陣（照舊）

### test-kid-time-maze-1125.js

- ✔ 〔行為〕家長計時：前景 10 秒、背景 5 秒來回 120 次＝前景 20 分鐘都記得到（原本會記成 0）
- ✔ 〔行為〕家長計時：背景期間不算（回前景時從回來那一刻重新起算）
- ✔ 〔行為〕家長計時：在背景時一般的定時記錄（不帶參數）不能記時間（#185 審查：原本這項拿掉 hidden 判斷照樣綠）
- ✔ 〔行為〕兒童模式或家長關線上大廳：啟動時不連大廳；平常照連
- ✔ 〔原始碼〕迷宮：判負（拖回入口）後不再接受落子、提示鈕關掉

### test-kill-layout-1127.js

- ✔ 〔行為〕三塊不重疊、夠高的容器不出界：手機直式、iPad、3D 公園 × 絕殺 10 版 ×（紅方 10、黑方 10、沒有勝方字）
- ✔ 〔行為〕手機直式 359×397：「紅方」頂端到「絕殺」下緣至少空 2% 寬；版面沒有被不必要地推動（不重疊時位置照舊 44%／69%／80%）
- ✔ 〔行為〕改壞驗證：換回原本的固定百分比（44%、69%、80%），手機直式一定抓得到「絕殺」蓋到「紅方」
- ✔ 〔行為〕隨機挑字跳過版 3（墨團）、版 7（重飛白）：10 版的陣列挑 3000 次不會出現 3、7，其他 8 版都輪得到；陣列只有 2 版時照常；改壞驗證：拿掉跳過要抓到
- ✔ 〔原始碼〕killFx 真的用 kxLayout 的結果擺「絕殺」、勝方字、朱印、「你贏了」

### test-km-master-1211.js

- ✔ 〔行為〕① 大師棋風：照自己的權重（T.w）換步；沒帶權重的大師 id 不換
- ✔ 〔行為〕② 只在挑戰電腦第 10～16 級、校準過的格子生效；回傳帶這位的權重
- ✔ 〔行為〕③ 校準表、權重表：十位都有權重；只有第 10～16 級、k > 0、門檻 20～80；每一級至少開 8 位
- ✔ 〔行為〕④ 開局庫：每位都有、讀得懂、每一步都合法；只在前 20 手、不是排局時查
- ✔ 〔行為〕⑤ 十位彼此明顯不同：紅方第一手分布、權重兩兩都有差距
- ✔ 〔行為〕⑥ 練功房：十個大師按鈕中英文都有、id 跟 local.js 一樣、不寫本名
- ✔ 〔行為〕⑦ 改壞驗證：拿掉 T.w、kmStyTune 不帶權重、練功房不認得大師 id，各自要被抓到

### test-km-style-1205.js

- ✔ 〔行為〕① 特徵：挺兵、兌子、補仕相、將軍、捉沒人保護的子、走回頭路
- ✔ 〔行為〕② 安全：被將軍、有殺棋、殘局、超出門檻、強度 0，一律走基準步
- ✔ 〔行為〕②之二 基準步只從這一級的前 multipv 條裡抽（多要的候選只給棋風用），跟預設幻影棋客一樣
- ✔ 〔行為〕③ 各型在門檻內換成自己的那步
- ✔ 〔行為〕④ 只在挑戰電腦第 10～16 級、校準過的格子生效
- ✔ 〔行為〕⑤ 練功房：開新局帶 sty（笑面掌櫃不帶）；按鈕的型跟 local.js 一樣
- ✔ 〔行為〕⑥ 校準表：只有第 10～16 級、認得的型，k > 0、門檻 30～200
- ✔ 〔行為〕⑦ 改壞驗證：拿掉被將軍保護、門檻、基準步限 multipv，各自要被抓到

### test-land3d.js

- ✔ 〔行為〕落子聲：預設 3D 落地敲一聲（不是吃子聲）
- ✔ 〔行為〕落子聲：已開 2D 落子聲的人不重複、棋子音量 0 不出聲、關掉 land3d 不出聲
- ✔ 〔原始碼〕一般走子落地才叫 landFx（吃子不叫）；黑洞走子用 gntMove 的落地回呼；減少動態、省電只出聲

### test-lang-default-1117.js

- ✔ 〔待分類〕系統語言對照：iMac 實測的四種（en-US、zh-TW、zh-CN、ja）和 iPad／Mac 不帶地區的 zh-Hant；兩層判斷
- ✔ 〔待分類〕第一次打開（沒有任何存檔）：英文系統 → English；繁中系統 → 繁中（不寫）；簡中系統 → 簡中（zh.js 的 xq_zhMode）；都記 m_langAuto，用 XQSave.soft 寫
- ✔ 〔待分類〕選過語言的、老玩家（已經有存檔）、已經自動決定過的：一律不動
- ✔ 〔待分類〕順序：存檔雙份那段之後、zh.js 和主程式之前；存檔被系統清掉的老玩家，從 IndexedDB 搬回來時自動選的語言不算數
- ﹣ 略過 〔待分類〕審查備註：改成「照手機系統語言、要看中文到設定切換」，中英都有；CRLF 也在 4000 字內（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕iOS 包排除 data/docs/android.md（網頁版照舊）；其他說明文件照包
- ✔ 〔待分類〕原生：回前景重驗通過在 console 印一行；check-native.js 全部通過

### test-layout-gate.js

- ✔ 〔行為〕① 案例從現在的原始檔都切得到：練功房三種分組標題＋9 處；中英文、7 種寬度；英文用 App 的翻譯、data-noi18n 不翻
- ✔ 〔行為〕② 樣板改了切不到：說出是哪個案例，結束代碼 2、不開 Chrome
- ✔ 〔行為〕③ 判定 judge：放得下卻折行、高度超過 1.3 倍、超框、重疊、溢出、字被截掉、外層切掉、上下超框、放得下卻換行都要抓；英文長字本身比列寬只記不算錯
- ✔ 〔行為〕④ 找 Chrome：--chrome、CHROME_BIN、PATH、macOS 的順序；找不到結束代碼 2（實跑 CLI）
- ✔ 〔行為〕⑤ 金絲雀：每一份壞樣本都要被判錯，判不出來＝閘門瞎了（2）；有真的錯是 1、全過是 0；少結果、Chrome 失敗、沒寫出結果都是 2
- ✔ 〔行為〕⑥ 量測用的 html 寫在系統暫存資料夾、跑完刪掉；--json 寫出每列結果
- ✔ 〔行為〕⑦ Linux 沒有中文字型就不量、結束代碼 2（12/11 CI 第一次實跑：沒中文字型時金絲雀只判出 1 列）；有字型才往下跑；macOS 不查
- ✔ 〔行為〕⑧ 原始檔裡的程式只在沙盒子程序跑：拿主程序 process 改結束碼碰不到主程序；子程序失敗、亂回都不算過；頁面 CSP 只放行帶 nonce 的量測腳本
- ✔ 〔行為〕⑨ 每種寬度各一頁、放進照裝置寬高的 iframe：頁面實際寬高不對就回 2；只在某種寬度壞的金絲雀（G 只有 320、H 只有 iPad 橫向）判在別的寬度也算瞎
- ✔ 〔行為〕⑩ 英文外掛字典（--i18n-ext）：照 App 的 i18nExtMerge 併進去、英文頁就翻得到；檔案壞、一筆都沒併進去都是 2；沒給要明白寫出來

### test-layout-r16.js

- ✔ 〔行為〕大廳：人不多時，每盞亮燈彼此至少隔 LM_GAP（手機 375 寬約 44px），44×44 的點選範圍不互相蓋到
- ✔ 〔行為〕大廳：同一個人一直用同一盞（重算不換）；離開的人燈收回；人比燈多時照舊每人一盞、不重複
- ✔ 〔行為〕量測：超出框的只有看不見的字（時辰鐘 clk-big）＝誤報，排除並附理由；看得到的字也超框、或找不到元素，照舊算問題
- ✔ 〔原始碼〕時辰鐘誤報的來源還在：clk-big 是 opacity 0、在圓形 clip-path 裡（改了這裡，誤報規則要重新檢查）
- ✔ 〔原始碼〕量測：小於 44 的元素用 9 點 elementFromPoint 量實際點選範圍（擴大點選區的才不會被誤算成太小）
- ✔ 〔混合〕首頁、棋譜庫、對戰頁的朝代殘影（07y CY_SPOT）擴到 44×44 後，在 375 寬手機上同一頁互不重疊
- ✔ 〔行為〕殘影：上半截在頂欄底下（SE 首頁「赤壁樓船」）＝往下挪到 44×44 方格不碰頂欄；下緣壓到標籤 44 高點選範圍（棋譜庫「古戲台」）＝往上挪；沒碰到的不動
- ✔ 〔行為〕殘影：相鄰兩個的 44×44 方格會互相蓋到（320 寬只隔 41px）＝後一個上下讓開；擠不下（±64px 內找不到）就留在原位
- ✔ 〔原始碼〕棋譜庫：收起的面板 visibility:hidden（動畫結束才藏）；書名籤是不接點選的 span；透明點選區有 aria-label、不再 aria-hidden
- ✔ 〔原始碼〕大廳：空桌、暗燈是 span（aria-hidden）；亮燈 ::after 44×44；掛牌包在燈框裡；收起的名冊抽屜 visibility:hidden
- ✔ 〔原始碼〕小人頭上的 💬 是裝飾 span（aria-hidden），點的是包住它的 .shw-me；320 寬頂欄晉級賽／練功房改兩行

### test-lefty.js

- ✔ 〔行為〕拇指鍵放哪：動作列夠寬就排進動作列；五顆在 360 寬只放得下返回；都不行才排進著法籤列或浮在上方
- ✔ 〔行為〕頂欄「更多」與返回鍵的念法
- ✔ 〔行為〕預設關著：沒有 data-lefty、沒有拇指鍵；store lefty 只有 true 才算開
- ✔ 〔行為〕拇指鍵：排進底部動作列左邊、代按頂欄的返回與更多
- ✔ 〔行為〕頂欄返回鍵藏著、又沒有更多＝拇指鍵藏起來；對話框或卡片蓋著也藏
- ✔ 〔行為〕360 寬、6 顆：縮成 4px 間距放返回，重算好幾次都穩定（不會縮了又放回去）
- ✔ 〔行為〕動作列太擠（8 顆）：排進著法籤列最左邊，著法籤讓出寬度；動作列不讓
- ✔ 〔行為〕設定頁勾選框 #leftySw：打開＝存檔＋馬上套用；關掉＝拿掉 data-lefty、拇指鍵、讓位
- ✔ 〔行為〕滿版面板左下「✕ 收起」：只補一次，按了等於按原本的 ✕
- ✔ 〔行為〕拇指熱區模型（touch-stress.js）：左右手對稱、下方中間易及、對角上方角落難及、大手機上方更遠
- ✔ 〔原始碼〕左撇子樣式只搬按鈕：不鏡像棋盤、不改文字方向；m.html 在觸覺回饋後面 include；lh 前綴沒撞名
- ✔ 〔原始碼〕F2：剩下的小目標修正還在（外觀不變、點選範圍 ≥44）

### test-legend-bookmark-en-1207.js

- ✔ 〔行為〕① 07-legend.js 書籤卡還是用「讀到第」＋CNUM＋「回」組字
- ✔ 〔行為〕② 英文：第 1～36 回的書籤都翻得出，沒有中文；圖示 🔖 帶著也行
- ✔ 〔行為〕③ 改壞驗證：拿掉這條句型，「讀到第一回」就翻不出來

### test-legend-guide-1217.js

- ✔ 〔行為〕第 17 回載入時補上規則與覆盤：play 帶 noMateWithin 20、maxCaptures 6、maxCaptures3 4，最後一步是 review
- ✔ 〔行為〕14 回合將死（吃 3 顆）：不算過，留在對局這一步，吐司說第 14 回合就將死了
- ✔ 〔行為〕吃 8 顆子（25 回合才將死）：不算過；吃 3 顆、25 回合：過，留下棋譜給覆盤、沒失誤
- ✔ 〔行為〕吃 5 顆（超過三星的 4 顆、沒超過 6 顆）：過，但算一次失誤
- ✔ 〔行為〕覆盤找錯步：對手走完、我方下一手吃到車的那一步就是答案；三個選項照先後排、都是對手的著法
- ✔ 〔行為〕覆盤步驟：先指錯一步算一次失誤、那顆按鈕停用；再指對就能繼續
- ✔ 〔行為〕覆盤步驟：那盤棋沒留下來（更新前下的）就退回對局那一步，不能直接過
- ✔ 〔行為〕改壞驗證：拿掉 noMateWithin、maxCaptures 的判定（改回 main 版只看輸贏），14 回合將死、吃 8 顆都照樣過關
- ✔ 〔行為〕改壞驗證：拿掉 LV_FIX1 的 h17（資料沒改時就是 main 版），沒有 rule 也沒有覆盤，14 回合將死照樣過

### test-legend-jia-puzzle-1217.js

- ✔ 〔行為〕第 30 回第 2 步：載入時紅方試殺放進 auto，line 只留黑方的解
- ✔ 〔行為〕玩家執黑解兩題：狀態列寫黑方走、亮出紅方剛試的那一手，點士5退4、象5進3 都算解出、這一步過關
- ✔ 〔行為〕資料已經改好（items 本來就有 auto）：lvFix 不再動
- ✔ 〔行為〕改壞驗證：拿掉 LV_FIX1 的 h30（資料沒改時就是 main 版），玩家變成紅方、點黑方的解不會過

### test-legend-judge-after-1211.js

- ✔ 〔行為〕judge 每題的 after 不管答對答錯都擺（done 與中斷接續兩處）
- ✔ 〔行為〕點子題：前面每一題都擺 after 時，答案格上都有子（第三十四回第 4 題那匹馬在）
- ✔ 〔行為〕對照：照舊做法（答錯不擺 after），第三十四回第 2 題答錯時答案格是空的

### test-legend-keep-1126.js

- ✔ 〔行為〕函谷關類的保護任務：提早結束也要檢查保護的子
- ✔ 〔行為〕改壞驗證：拿掉保護子檢查時要抓得到

### test-legend-qq-fair-1216d.js

- ✔ 〔行為〕W497：第一百盤用車將死不算過、提示必須用兵；用兵將死照樣過
- ✔ 〔行為〕W497：starOnly 的 finishWith（只影響三星）照舊不擋過關
- ✔ 〔行為〕W497 改壞驗證：拿掉 &&!fwBad，用車將死又過關
- ✔ 〔行為〕W501：黑車吃相、你下一步在同一格吃回車＝換子，不算丟子
- ✔ 〔行為〕W501：相被白吃（下一步沒吃回），之後別處吃到子也不能抵
- ✔ 〔行為〕W501：判定只認同一格當場吃回（traded 看 xc），三處判定都看它
- ✔ 〔行為〕W501／W502：你先吃車、對方同一格吃回＝換車，不算丟車；對方別處吃你的車才算
- ✔ 〔行為〕W501／W502 改壞驗證：拿掉「你先吃」那一邊的記帳，換車又被判丟車
- ✔ 〔行為〕W501 改壞驗證：traded 改成一律不算換子，車換相又被判丟子
- ✔ 〔行為〕W501 改壞驗證：吃回不檢查是不是同一格，別處吃子也抵掉
- ✔ 〔行為〕W502：攔路棋客玩家接的一定是輪到走的那一方，說明的「你執紅／黑」跟著對
- ✔ 〔行為〕W502 改壞驗證：改回擲硬幣決定執方，會一開局就輪對手走

### test-legend-wording-1124.js

- ✔ 〔混合〕石桌往事第二回：「她去掰」和三題記盤題改成看得懂的句子，其他內容不動

### test-look-theme-scroll-1205.js

- ✔ 〔行為〕05-settings.js 找得到棋盤風格捲到選中那一段，而且有下一格畫面再捲
- ✔ 〔行為〕剛畫出來還沒排版：下一格畫面捲到選中那張（offsetLeft-12）
- ✔ 〔行為〕對照組：已經排版好（例如在頁面裡點另一張）也照樣捲到
- ✔ 〔行為〕改壞驗證：拿掉「下一格畫面再捲」，還沒排版時停在 0，要被抓到

### test-lsn-check-why-1217.js

- ✔ 〔行為〕盤查局面：黑砲 e7e3 吃兵將軍——不再說「用炮擋住（炮五進四）」；仕墊到中間才是擋，沒得墊時說炮走開、少了炮架
- ✔ 〔行為〕真的能擋的：黑車 e9 直線將紅帥，紅用中間的子墊上去——說「擋住」，而且那一步落在車和帥中間
- ✔ 〔行為〕改壞驗證：改回只分三種（吃、躲、其餘都說擋住），盤查局面就說成「擋住」

### test-lv-blind-peek-1218.js

- ✔ 〔行為〕第二集第 35 回（資料 peek:3）：偷看鈕在、擺盤藏起來；偷看掀開 3 秒、次數 3→2，用完 3 次再按說用完了
- ✔ 〔行為〕第一集第 13 回（資料沒寫 peek）：照茶肆盲棋的預設 3 次
- ✔ 〔行為〕茶肆盲棋照舊 3 次、擺盤藏；一般對局沒有偷看、擺盤照常；章回不是盲棋的對局步驟也沒有偷看
- ✔ 〔行為〕第 35 回三星「一次看一眼都沒用」：偷看過記 pk、三星條件不過；沒偷看照常過
- ✔ 〔行為〕改壞驗證：08b 改回只認 st.blind、b2StarOk 拿掉 noPeek：第 35 回又沒有偷看鈕、擺盤又出現，偷看過也拿三星

### test-lv-draw-limit-1218.js

- ✔ 〔行為〕goal＝draw 下滿 80 步：記這一步過關、清掉 jPending、吐司寫算和棋過關
- ✔ 〔行為〕還沒下滿不動；survive 照舊
- ✔ 〔行為〕英文：兩句吐司都有句型
- ✔ 〔行為〕改壞驗證：lvWatch 改回只認 survive，draw 下滿 80 步也不過關

### test-lv-fwbad-fx-1218.js

- ✔ 〔行為〕用俥將死（規定用兵）：結算前、journeyGameEnd 清掉 jPending 之後，lvFwBad 都說用錯子
- ✔ 〔行為〕不擋的照舊：用兵將死、只影響三星的 starOnly、輸了、一般對局
- ✔ 〔原始碼〕08b：結果段的 killFx、棋盤層特效都先問 lvFwBad；原本釘住的字串不動（用錯子時 k＝-1，後面照舊不放）
- ✔ 〔原始碼〕08b 石桌往事結算：用錯子將死不開「你贏了！」，改開「這一步沒過」；英文有對應
- ✔ 〔行為〕改壞驗證：journeyGameEnd 不記這盤代號，結算後又放絕殺

### test-lv-play-ask-1216c.js

- ✔ 〔行為〕手上是驛站旅人下了一步的盤，章回對局步驟按「開始對局」：先跳「還有一盤沒下完」，棋桌上還是驛站那一盤
- ✔ 〔行為〕對照：手上是這一回上一步的盤（同代號），按「開始對局」照舊直接重開這一步，不問
- ✔ 〔行為〕對照：這一步自己的那一盤（same）按「⏳ 繼續那一盤」接著下

### test-lv-rewind-1218.js

- ✔ 〔行為〕用俥完成最後一將：提示必須用兵、從 3 步前重下；新的一盤從你倒數第 3 步之前的局面開始，限步扣掉已走的 1 步
- ✔ 〔行為〕用兵將死照樣過關、不重開；沒有開法紀錄（重新整理過）照舊回關卡再試
- ✔ 〔行為〕走不到 3 步就用俥將死：從開局重下
- ✔ 〔行為〕改壞驗證：拿掉重開計畫（rwX 一律 null），用俥將死又只回關卡

### test-make-evidence.js

- ✔ 〔行為〕讀驗證紀錄：執行編號、時間、版本、source/ 樹雜湊、run-tests 狀態
- ✔ 〔行為〕同一次執行才產生：執行編號不同、缺編號、run-tests 沒跑都拒絕
- ✔ 〔行為〕evidence.md：標題與「對應的發布版」照 release-sync-check 的格式；檔頭寫同一個執行編號、source/ 樹雜湊；四欄數字分開
- ✔ 〔行為〕跟 check-evidence.cjs 接起來：同一份結果、不同次執行（編號、時間、Node 小版本不同）→ 算同一份；有一項結果不同 → 不算
- ✔ 〔行為〕測試分類報表跟 evidence.md 同一個執行編號、同一個 source/ 樹雜湊
- ✔ 〔行為〕verify-all.js：執行編號寫進紀錄，也傳給「重跑測試」那一步（XQ_RUN_ID、XQ_TALLY_OUT）
- ✔ 〔行為〕make-evidence.js 指令：兩份檔不是同一次執行就不產生（結束代碼 1），是同一次就寫出 evidence.md 與分類報表
- ✔ 〔原始碼〕testkinds.js 在 XQ_TALLY_OUT 有設時寫出逐項結果（帶 XQ_RUN_ID），寫不出來算失敗

### test-mate-retry-king-1130.js

- ✔ 〔原始碼〕mateFx 記下開始時是哪一盤；逐格消融、hide、減少動態三處換盤都還原、不藏
- ✔ 〔混合〕同一盤：消融完藏起來、記 MATED；播到一半換了一盤：帥還原、不藏、不記 MATED

### test-mathmodel-1046.js

- ✔ 〔行為〕必改 1：沒有 bv 的舊存檔走進殺棋（均勢 → −29990），還原後是敗著、勝率掉約 50%，不是「正著、100 分」
- ✔ 〔行為〕必改 1：9 組局面（含 −29990、−2500、−2100），沒 bv 還原、有 bv、黑方視角的勝率差都跟直接算一模一樣
- ✔ 〔行為〕必改 1：mxEv 沒有 bv 時，最佳評估＝ev 先夾到 ±2000 再加 loss（不存 dw，一律重算）
- ﹣ 略過 〔行為〕必改 1：真實引擎資料（xiangqi-db/analysis-cache.json）裡走進殺棋的步，還原後都不是正著、穩著（略過原因：沒有 analysis-cache.json）
- ✔ 〔行為〕必改 2：審查的例子——+2000（有殺）不殺、走完 +900：只看勝率差是穩著，新評語是失著並標漏殺
- ✔ 〔行為〕必改 2：審查的例子——局面 −213 時走進殺棋：不能只算緩著（是敗著、標送殺）
- ✔ 〔行為〕必改 2：送殺／漏殺分界（Lichess：−700／−1000、+700／+1000）；早就被殺、兩邊都是殺、妙著不套用
- ✔ 〔行為〕必改 3：慢慢輸掉的一盤（每步只少 25 分、最後 −1800）：沒有上限時新總分是 S／A，現在最高 79，cap、fin、lost 寫在結果裡
- ✔ 〔混合〕必改 3：知道勝負時（認輸，最後只有 −500）也算輸棋；和棋、贏棋、不給勝負都不套
- ✔ 〔行為〕ChatGPT 重評 ①：已知結果優先於最後的局面——已知紅勝、已知和棋不套輸棋上限（原本三種都封頂 79）；已知輸、結果未知而局面不利才套
- ✔ 〔行為〕ChatGPT 重評 ②：上限跟著門檻走——門檻校正成 [95,79,78,77] 時，已知輸的盤最高 78（還是 B），不會因為 A 門檻降到 79 又拿到 A
- ✔ 〔行為〕必改 3：模擬被強電腦磨輸（三個段位各 300 盤）：輸棋拿 S／A 在新算法 ≤ 10%，而且每個段位都比之前的影子算法少（之前最多到 100%）
- ✔ 〔行為〕必改 3：mxShadowReport 不動 rep（畫面的舊分數、評語照舊）；開發者並列表寫出「輸棋」上限
- ✔ 〔行為〕必改 4：評語門檻由 k 算出（k＝0.00368208 時跟 30／60／150／400 分逐點對齊）；把 k 改成 0.005，門檻自動跟著變
- ﹣ 略過 〔行為〕必改 4：calibrate-grades.js 只用最新 MXS 版本的盤（v1、v2 的新總分算法不同，不混算）（略過原因：沒有 calibrate-grades.js（校正工具只在開發者電腦，公開副本沒有））
- ﹣ 略過 〔行為〕ChatGPT 重評 ②：calibrate-grades.js 遇到同分堆積（80 盤 79 分、20 盤 95 分）門檻不重疊——原本 [95,79,79,79]，現在強制各差 1 分並警告不可靠（略過原因：沒有 calibrate-grades.js（校正工具只在開發者電腦，公開副本沒有））
- ✔ 〔混合〕第一步：src/local.js 的 K 值維持前 15 盤 48、之後 32（不降到 24），積分公式照舊
- ✔ 〔混合〕第一步：src/net.js 的 K 值維持前 15 盤 48、之後 32（不降到 24），積分公式照舊
- ✔ 〔行為〕第一步：升段馬上升；降段要掉到下限再減半個段寬、而且升段後至少下滿 3 盤（local.js、net.js 同一段）
- ✔ 〔混合〕開發者 11/15 選「改照積分挑對手」：晉級賽開局的對手段位用積分（rankIdx），不用保護後的顯示段位（heldIdx）；保護期間兩者差一段
- ✔ 〔混合〕第一步：「一般棋友」的先驗至少 100 人才用（99 人＝暫用假設）；「勝過 X%」的分位表至少 200 人
- ✔ 〔行為〕第一步：殺法軸沒有 ≥200 人的分位表時顯示段位名（不是「勝過 0%」）；有表才寫「勝過 X%」
- ✔ 〔行為〕第一步：建議先練三級信心（有同段位基準時）——差距超過修正後的門檻＝hi、只差一點＝mid；再小而且門檻還寬＝lo、資料夠又差不多＝even、樣本不夠＝lo
- ✔ 〔行為〕第一步：五邊形的三級說法——「🎯 建議先練」「🔎 可能先看」「📋 資料還少，先多下幾盤」，資料夠又差不多才說「差不多」
- ✔ 〔行為〕第一步：真的五軸（skillAxes 從每盤的列算）——殘局一直差 20 分、40 盤＝建議先練殘局；只有 2 盤＝不給建議
- ✔ 〔原始碼〕第一步：五邊形、成長頁的快取 talentCache5 → talentCache6（必改 7），舊的 talentCache5 刪掉

### test-mathmodel-79.js

- ✔ 〔行為〕第 2 項：下完一盤，本機 mxShadow 存 raw／s0／score／終局，另外多存 base（小數 1 位）與分組用的 g＝[總手數, 我方步數, 評完, 種類, 級數, 段位]
- ✔ 〔行為〕第 2 項：匿名送出的 t:"cpu" 欄位一個都沒有增加（跟 11/15 以前同一份清單）；raw、s0、本機多存的 b／g 都沒有送出去；逐步資料最多 150 步
- ✔ 〔行為〕第 2 項：自願匯出只在開發者模式——不是開發者模式按了什麼都不做；匯出的內容＝本機 mxShadow＋MXS 常數，沒有走 XQNet
- ✔ 〔原始碼〕第 2 項：匯出鈕只接在開發者模式才畫的影子區塊（reportSheet 只有 DEVMODE 才算 SH、才呼叫 mxShHtml）；mxShExport 裡沒有任何送出
- ✔ 〔行為〕第 2 項：完整盤（40～120 步，贏／輸／和各 150 盤）——從匿名資料反推的 raw、s0 範圍一定包住 App 算的值；標「確定」的要一模一樣；沒有一盤對不起來
- ✔ 〔行為〕第 2 項：超過截斷長度的長局（我方 170 步，只送前 150 步）標「截斷」——獎勵、重大錯誤上限只給範圍，App 的值落在範圍裡；剛好 150 步的盤不算截斷
- ✔ 〔行為〕第 2 項：本機匯出檔讀進來都是原值；11/15 以前的舊紀錄（沒有 b、g）base、局長、段位標未知，不補造
- ✔ 〔行為〕第 2 項：整支工具跑一次（本機匯出檔＋cpu-games.jsonl）——按終局、段位、局長分組；截斷的長局、別的 MXS 版本、測試資料都沒有混進分布
- ✔ 〔行為〕第 3 項：預期得分曲線在 ±1000 分以內跟 Lichess 的 Win% 逐點相同（0、±100、±300、±700、±1000）；超過 1000 分是本案自訂（Lichess 封在 ±1000，本案封在 ±2000）
- ✔ 〔行為〕第 3 項：每步準確度＝Lichess 的式子少 +1（不確定加分）——掉 0.5、5、10、20、40、60% 時都正好差 1 分（常數取到小數 4 位，誤差 < 0.01）；完全沒掉分時 Lichess 100、本案 99.9999
- ✔ 〔行為〕第 3 項：送殺分界整點（走之前的評估 −699／−700／−701／−999／−1000／−1001）——現行行為固定下來；MXS v4 起跟 Lichess 完全一樣（v3 以前 −700 整點算失著）
- ✔ 〔行為〕第 3 項：漏殺分界整點（走完的評估 +699／+700／+701／+999／+1000／+1001）——現行行為固定下來；MXS v4 起跟 Lichess 完全一樣（v3 以前 +1000 整點算失著）
- ✔ 〔混合〕第 3 項：影子模式的註解和開發者頁不再寫「勝率」，統一成預期得分；玩家畫面其他功能的「勝率」（戰績）沒有動
- ﹣ 略過 〔原始碼〕第 3 項：外部公式參考文件寫著固定的 commit、檔案路徑與 blob 雜湊、取用日期，逐條列自訂差異（略過原因：沒有 story/數學模型_外部公式參考.md（文件只在開發者電腦，公開副本沒有））
- ✔ 〔行為〕第 4 項：配對估計 Var(A−B)＝Var(A)＋Var(B)−2Cov(A,B)——跟另外手算的一樣；正共變異時比「兩個標準誤平方相加」小，負共變異時比較大
- ✔ 〔行為〕第 4 項：缺某一階段的盤只進那一軸自己的變異、不進共變異；兩軸有一軸不到 4 盤就退回原本的相加；各軸畫面上的 ± 算法沒有動
- ✔ 〔行為〕第 4 項：有效盤數（Kish）——半衰期 15 盤、20 盤每盤步數一樣 ≈ 18.69（重評報告的數字），不是 20；越舊的盤權重越小
- ✔ 〔行為〕第 4 項：t 臨界值（Cornish–Fisher）跟精確值對照——df 9 以上差 < 0.005、df 4 差 < 0.08；df 無限大＝常態值；Bonferroni 的常態值 3 組 2.394／2.128、6 組 2.638／2.394
- ✔ 〔行為〕第 4 項：選擇效應——三項裡挑最高最低（3 組比較）的門檻比只有兩項（1 組）高；原本固定的 2 個標準誤是「只比一組、盤數無限多」的值
- ✔ 〔行為〕第 4 項：回傳欄位照舊（weak／maybe／soft／even／conf／th／grp／lv／lo／hi／none）；沒有同段位基準時差距再大也只回傳 soft，不回傳 weak／maybe
- ✔ 〔行為〕第 4 項：有同段位基準（z 尺度、四軸 6 組）才回傳 weak／maybe；門檻加上基準平均數自己的誤差（1／人數）
- ✔ 〔行為〕第 4 項：模擬（tools/sim-phase-pair.js，三個階段真的一樣、40 盤、600 位假設的玩家）——整個挑選程序說出 hi 的比例 ≤ 5%、hi 或 mid ≤ 10%，都比原本低；事先指定一組的 95% 區間覆蓋率 ≥ 93%
- ✔ 〔行為〕第 4 項：模擬（殘局真的差 8.6 分、40 盤、ρ＝+0.7）——還是抓得到一半以上（漏報 < 50%），而且幾乎不會以 hi 指錯階段（< 1%）；10 盤時幾乎都說資料還少
- ✔ 〔原始碼〕第 4 項：skillPick 用配對估計和修正後的臨界值，不再有固定的 2·√(se²＋se²)、1.64；畫面程式（07z2-statmap）照舊只看 weak

### test-mathmodel-80.js

- ✔ 〔行為〕P1：重評重現的案例——score＝999、base＝80 的紀錄：工具標「不一致」，而且任何統計都沒有算進去（有它、沒有它，驗證母體的每一個數字都一樣）
- ✔ 〔行為〕P1：重評重現的案例——full:0（我方沒有每一步都評完）的紀錄：標出來，而且不計入驗證母體的 base.n、score.n；只在「描述」那一段出現
- ✔ 〔行為〕P1：納入條件照預先方案——總手數不到 20、不是標準開局、不知道的（本機紀錄沒有存）都不進驗證母體；每盤只算一個主要原因，加起來＝這個版本的盤 − 驗證母體
- ✔ 〔行為〕P1：資料有效性——大小順序不對（raw＜score、s0＜score）、不是輸的盤 s0≠score、分數不是 0～100 的整數、缺分數，都算資料無效
- ✔ 〔行為〕P1：截斷的長局按分數欄位分開——score、base 是原值，合資格就進驗證母體；raw、s0 反推不出唯一值的只留範圍、不進共同有效盤集合，並報排除率與上下界敏感度
- ✔ 〔行為〕P1：整支工具跑一次（命令列）——報表先核對分母、再列驗證母體與描述；無效與未評完的盤有警告而且沒有進驗證母體
- ✔ 〔行為〕P1：比例的 Monte Carlo 區間（Wilson）與判定規則——區間整個在目標以內才算通過；跨過目標是待驗證，不是通過
- ✔ 〔行為〕P1：情境、種子、樣本數固定——15 個情境（含 φ＝0.3／0.5／0.7、缺階段、盤數不均、進步趨勢）、盤數 10／20／40／80；種子由情境序號與盤數決定
- ✔ 〔行為〕P1：每個比例都帶區間；五種判斷（之前／App／HAC／整盤重抽／區塊重抽）用同一批假設的玩家；App 的那一欄就是 04-stats.js 真正的 skillPick
- ✔ 〔行為〕P2：HAC 只換變異那一項——滯後 0 時跟 App 的配對標準誤一模一樣；盤與盤正相關（φ＝0.7）時平均比配對的大，每盤獨立時差不多
- ✔ 〔行為〕P1：序列相關不會被寫成通過——φ＝0.7、40 盤（600 位假設的玩家）App 的誤報與覆蓋率照規則都不是「通過」；每盤獨立、正共變異的情境誤報是「通過」
- ✔ 〔原始碼〕P2：HAC、重抽、區塊重抽只在離線模擬裡；App 的 skillPick 仍然是配對估計＋Bonferroni＋t（這一輪沒有換）
- ✔ 〔行為〕P2：建議先練的判斷程序有自己的版本 SK.PICK（現在 3），跟 MXS.ver（4）分開；只存在程式裡，沒有送出、沒有存檔
- ✔ 〔行為〕P2：版本紀錄跟現在的程式、文件一致（tools/mx-manifest.json）；程式改了而版本沒升、或版本升了紀錄沒更新，都會被擋下；只改註解不算
- ﹣ 略過 〔原始碼〕P1：預先驗證方案 v1.1 補了重評指出的五處——三種結果與 5～8 灰區、ρ／κ 的用途理由與量表、等頻分箱、反推缺漏不是隨機、盲評的資料路徑與洩漏；修訂紀錄有 v1.1；v1 保留（略過原因：沒有 story/數學模型_預先驗證方案_v1.1.md（文件只在開發者電腦，公開副本沒有））

### test-mathmodel-81.js

- ✔ 〔行為〕P1：重評重現的三個漏洞——s:[null,0,null]、full:"0"、缺 aid／g，還有數字字串：都有標出來，而且都沒有進驗證母體的分母（有它們、沒有它們，驗證母體每個數字都一樣）
- ✔ 〔行為〕P1：真正的 0 分（JSON 數字 0）要留著——跟 null 不一樣；null 不會被轉成 0
- ✔ 〔混合〕P1：格式規格寫明不收數字字串；欄位「整個沒有」是不知道（不合納入條件、留在描述），「有但型別不對」是格式不對（資料無效）
- ✔ 〔行為〕P1：缺識別欄位的盤沒辦法去重——一筆算一筆、不會互相蓋掉，也不會把有識別欄位的盤擠掉；本機匯出檔整份當同一個人
- ✔ 〔行為〕P1：跟舊分比只用新舊配對的盤——沒有舊分的盤照樣在共同有效盤集合裡，但舊分那一列與 score−舊分的盤數另外算、表頭寫清楚
- ✔ 〔行為〕P1：本機匯出檔的格式也先驗——數字字串、少格、型別不對的紀錄是資料無效；g 只有 6 格（11/15 上午存的）照舊是「不知道是不是標準開局」
- ✔ 〔原始碼〕P1：放行旗標集中在一個常數、預設關——SK.PICKOK＝0；SK.PICK 升到 3；skillPick 只在「有同段位基準」而且「已放行」兩個條件都成立時才回傳 weak／maybe
- ✔ 〔行為〕P1：有同段位基準、差距很明顯，但推論還沒放行（預設）→ 只回傳描述性的 soft，不回傳 weak／maybe（地圖朱圈只看 weak，所以也不畫）；放行以後同一份資料才是「建議先練」
- ✔ 〔行為〕P1：沒有同段位基準（現在所有玩家）——旗標開或關，skillPick 的結果與五邊形整段畫面一個字都不變（400 位假設的玩家，8～60 盤）
- ✔ 〔行為〕對照算法：每步平均失分照 Lichess 的 ACPL——兩邊評估先封在 ±1000 再相減、負的算 0；跟 base 的封頂（±2000）不一樣是刻意的
- ✔ 〔行為〕對照算法：首選一致率只算有記引擎首選的步——走的就是 bm 才算一致；沒有 bm（舊存檔）不算進分母，全部沒有就是 null
- ✔ 〔行為〕對照算法：失誤率＝每 100 步有幾步是 Lichess 的 Mistake 以上——預期得分掉 ≥ 10%（整點算），或送殺、漏殺被判成失著、敗著；送殺判成緩著的不算
- ✔ 〔混合〕對照算法：只存本機、開發者並列表多一列；匿名那一筆沒有多任何欄位，也沒有引擎首選
- ✔ 〔行為〕對照算法：離線工具從匿名的逐步資料重算的每步平均失分、失誤率，跟 App 當時算的一模一樣（200 盤）；截斷的長局不重算；首選一致率匿名資料沒有
- ✔ 〔行為〕算法三角對照：等級相關與二次加權 κ 的算法跟手算一樣（含同分、反例）
- ✔ 〔行為〕算法對照：分流規則事先固定——不到 100 盤一律資料不足（相關再高也一樣）；ρ ≥0.7 排序關聯較高、<0.4 較低；只有一個人的資料標「單人探索」；排序差最多的盤與各組列得出來；報表寫明「彼此不獨立、不是合格線」（標籤與人數的細節在 test-mathmodel-82.js）
- ✔ 〔行為〕算法對照：用 App 真正算出來的合成對局跑一次——只用驗證母體；匿名資料沒有首選一致率；匿名碼只有 9 個時標「少數人探索：9 人」，不算跨玩家
- ✔ 〔混合〕P2：judge 用沒有取整的區間——上界 5.02% 顯示成 5.0，但判定是待驗證，不是通過；覆蓋率下界 93.97% 顯示成 94.0，也是待驗證
- ✔ 〔原始碼〕manifest 的說明寫明它是本機追溯與一致性檢查，不是第三方認證、不是正式站同版證明
- ﹣ 略過 〔原始碼〕預先驗證方案 v1.2：B1 差 1 級的規則、截點的敏感度與適用範圍、上下界只對單調統計量有效、已決定的事、算法三角對照能回答與不能回答什麼；v1.1、v1 保留（略過原因：沒有 story/數學模型_預先驗證方案_v1.2.md（文件只在開發者電腦，公開副本沒有））
- ﹣ 略過 〔原始碼〕外部公式參考 v2：殺棋整點寫成跟 Lichess 相同、封頂維持 ±2000；三種對照算法各有定義、固定的出處與適用限制（略過原因：沒有 story/數學模型_外部公式參考.md（文件只在開發者電腦，公開副本沒有））

### test-mathmodel-82.js

- ✔ 〔行為〕P2：重評重現的案例——ACPL 對 base 的 120 盤全來自同一個匿名碼、另外 20 個匿名碼只有失誤率：ACPL 那一對是 1 人，標「單人探索」，不能借別人的人數算成跨玩家
- ✔ 〔行為〕P2：人數門檻只看那一對自己的盤——同一批資料裡，一對 25 人算跨玩家，另一對只有 3 人標「少數人探索：3 人」，第三對是單一本機檔標「單人探索」
- ✔ 〔行為〕P2：readPair 的規格——盤數不到 100 或算不出相關＝資料不足（不看人數）；標籤只有三級，門檻 0.7／0.4 的整點歸屬固定
- ✔ 〔混合〕P2：報表每一對列盤數、人數與來源；標題與說明寫明是探索性的分流標籤、不是合格線，沒有「同方向／分歧／整體判讀」這些字
- ﹣ 略過 〔原始碼〕預先驗證方案 v1.3：三類證據分開、分流數字不是通過條件、mm 的名稱、便利樣本、總結的精確規格、併入開發者決定；v1.2 凍結不動（雜湊跟紀錄一樣）（略過原因：沒有 story/數學模型_預先驗證方案_v1.3.md（文件只在開發者電腦，公開副本沒有））
- ✔ 〔行為〕預算敏感度：抽棋局只跟種子與盤數有關——同樣的種子抽到同一批、不同種子不一樣；只抽標準開局、有勝負和、主線 40～120 手的盤
- ✔ 〔行為〕預算敏感度：用 App 真正的 classifyRaw 與賽後報告算一盤（假的評估函式，不啟動引擎）——每一步有評語、首選、殺棋欄位，雙方各有舊總分、影子 base／score、三種對照算法；中斷續跑的結果跟一次跑完一模一樣
- ✔ 〔行為〕預算敏感度：compare——同一個預算比自己，全部相同、沒有換級；評估有雜訊的「低預算」比沒有雜訊的「高預算」，評語相同的比例下降、分數差與換級數得出來；報表列設定、每一步、每一方與最不穩定的盤
- ✔ 〔原始碼〕預算敏感度工具只讀 App 的檔、用節點數當預算、不送任何東西；結果文件寫明它只檢查分析可靠性
- ﹣ 略過 〔行為〕預算敏感度的結果文件寫明它只檢查分析可靠性（W57：從上一支拆出，沒有文件時明列略過）（略過原因：沒有 story/數學模型_引擎預算敏感度_1115.md（故事稿資料夾不公開））

### test-maze-chars-1126.js

- ✔ 〔行為〕載入順序照 m.html（迷宮檔都有載到）
- ✔ 〔行為〕迷宮地圖字元不跨檔撞名（直接寫入、if(!…) 守衛兩種都算）
- ✔ 〔行為〕改壞驗證：三種撞法都要抓得到
- ✔ 〔行為〕每層地圖只用共用字元、說明碑 L／H、自己或同派前幾層登記的字元；門派檔不准登記共用字元
- ✔ 〔行為〕改壞驗證：地圖借別派字元、門派檔登記共用字元，都要抓得到
- ✔ 〔行為〕整串載入：已登記的字元不會被後面的檔換掉或弄丟；說明碑 L、H 是 lore.js 那份
- ✔ 〔行為〕改壞驗證：過宮炮拿掉守衛、真的蓋掉說明碑；或門派檔直接蓋掉別人的字元，都要抓得到
- ✔ 〔行為〕改壞驗證：不可列舉的新鍵、非函式的值、改原型、汙染 Object.prototype、整張換成 Proxy，都要抓得到（#239 第四輪 e4a、e4c、e7a、e7b；W181）

### test-maze-gong-layers-1218.js

- ✔ 〔行為〕PA054：第一層存了 5 點，在第二層：提示看得到 5 點、扣的是第一層
- ✔ 〔行為〕PA054：先扣這一層的、這一層沒有再扣別層；都沒有才扣這一趟撿到的；全部 0 點就擋
- ✔ 〔行為〕PA100：撿到 1 點、換了提示、被拖回入口：不丟回箱子，之後沒有貢獻就不能再換
- ✔ 〔行為〕PA100 對照：袋裡還有的那件照舊丟回箱子
- ✔ 〔行為〕改壞驗證：換回原本的寫法，第二層看不到第一層的 5 點；換過提示的那點又回到箱子

### test-maze-illegal-1125.js

- ✔ 〔行為〕不合棋規的落點判成不合法；合法的照常放行
- ✔ 〔行為〕走完自己被將軍的那一步也算不合法（照真正的規則核心）
- ✔ 〔行為〕規則核心不在時照舊放行（不會擋住解題）
- ✔ 〔原始碼〕點擊流程：先核對合不合法、不合法就提示並 return，之後才交給 jhMzTry 算對錯

### test-maze-review-1126.js

- ✔ 〔行為〕W153 過關那句話：有下一層就說通到下一層、沒有才用自己的
- ✔ 〔行為〕W154 飛相第二層石門：每一題紅方都要有相
- ✔ 〔行為〕W155 有其他正解的題，題面不寫死「最後一步」；反宮馬不標「馬後炮」
- ✔ 〔行為〕改壞驗證：過關那句話回到「有寫就用自己的」時要抓得到

### test-mnq-at-1117.js

- ✔ 〔待分類〕〔行為〕shipAt 還沒寫（剛畢業、電影略過得快、沒逛過星槎）：下一步一樣是家鄉那一朝的遠征補給
- ✔ 〔待分類〕〔行為〕看完（中途 shipHere 把 shipAt 寫成家鄉）和略過（沒寫）＝同一個下一步
- ✔ 〔待分類〕〔照舊〕存檔有 shipAt 就照它；領過那一朝的補給、或還沒贏過才是贏第一盤；沒有旅程的人不受影響
- ✔ 〔待分類〕〔原始碼〕楔子看完、略過都走同一個結尾（11/18 起回首頁 mnqC1Done，不再出「下一步」卡）；E.at 先讀存檔、沒有才問 hbDockEra

### test-mnq-skipall-1117.js

- ✔ 〔待分類〕〔修〕第一段就按略過：破局題照樣出來（直接從題目開始），解完不再播 c1m 後半、c1e，直接回首頁（不出「下一步」卡）
- ✔ 〔待分類〕〔修〕破局題解完才按略過（在 c1m）：c1e 不播，直接回首頁
- ✔ 〔待分類〕〔改〕全部看完：三段都播，最後一段照電影自己的章末卡（不換成「下一步」卡），然後回首頁；最後一段按略過也一樣回首頁、不帶去下一步
- ✔ 〔待分類〕〔原始碼〕mnfPlay：jump 一開始就跳到危機題那一格；按過略過或 jump，危機題解完就結束這一段

### test-mp-p2.js

- ✔ 〔行為〕P2-2：斷網 60 秒、手機先說「網路恢復」但路由 1 秒後才真的通——5 秒內連回（以前斷線期間的重試間隔已經拉長，要等二、三十秒）
- ✔ 〔行為〕P2-2：沒有 online 事件、只看到 navigator.onLine 從 false 變 true——也是 5 秒內連回
- ✔ 〔行為〕P2-2：網路恢復後連線卡住（WebSocket 開了一直沒有回應）——10 秒就放棄、1 秒多再試，不用等系統的 TCP 逾時
- ✔ 〔行為〕P2-2：伺服器掛掉（手機網路一直是通的、沒有 online 事件）——照舊加倍間隔，3 分鐘內最多試十來次
- ✔ 〔行為〕P2-3：開局 40 秒、還沒人走時觀眾才進來——觀眾看到的紅方棋鐘、每步剩餘跟雙方一樣（差不到 3 秒）；走一步之後也一樣
- ✔ 〔行為〕P2-3：走棋那支手機的時鐘快很多（寫的 tk 比觀眾的現在還晚）——觀眾不採用，照舊從自己進來那一刻算，不會顯示負的
- ✔ 〔行為〕P2-1：各種手機寬度、時鐘寬度、名牌高度，膠囊都在棋盤外（名牌列裡）、不壓時鐘、不壓頭像，右下角那顆子點得到
- ✔ 〔原始碼〕P2-1／P2-2：膠囊不再往上提 28px；每秒重新量位置；online、navigator.onLine、切回前景都開 20 秒快速重試；連線 10 秒逾時

### test-mvt-hold.js

- ✔ 〔混合〕找得到 draw() 開頭處理記譜箭頭保留的那段
- ✔ 〔混合〕點過記譜後，輪詢重畫（o 沒有 sugg）仍保留那支箭頭
- ✔ 〔混合〕本來就有建議箭頭時，記譜箭頭是加上去，不是取代
- ✔ 〔混合〕一走棋（盤面變了），記譜箭頭就收掉
- ✔ 〔混合〕超過 15 秒，記譜箭頭收掉
- ✔ 〔混合〕畫記譜箭頭那一次（_mvt）不碰保留紀錄，也不覆蓋記住的盤面
- ✔ 〔原始碼〕mvtShow 畫箭頭時設定 15 秒的保留紀錄

### test-mygames-pvp-side-1218.js

- ✔ 〔行為〕三盤線上對局（現名、改名前、對外稱號）都算進來，都認得是自己執紅
- ✔ 〔行為〕改壞驗證：換回只比現在名字的寫法，只剩 1 盤

### test-n33-warm-1118.js

- ✔ 〔待分類〕① 兩次暖機重疊（巨盤第一格前＋淡入前 warmShaders）＋② 暖機途中魔王加兩盞點光源＋③ 模型在暖機後才接上：暖機每段最多一支、兩個 done 各叫一次；淡入前、淡入後的每一格都不再新編任何 program（換順序畫也一樣）
- ✔ 〔待分類〕④ 正式場景第一格：先用只有燈的場景 compile 設好燈光狀態（primeL），陰影的深度 shader 不會用 0 盞燈編；淡入後燈變了也一樣
- ✔ 〔待分類〕暖機的保險：一直換版本的材質（換圖的精靈）暖過 4 次就不再攔、warmShaders 照樣會結束；超過預算就不再藏（照舊在畫面裡編）；不是巨盤不藏

### test-name-safe.js

- ✔ 〔行為〕大廳角色名字：fixtures/lobby-bot-names.json 跟 lobby-bots.js 的 NAMES 一樣（公開副本沒有 lobby-bots.js，只檢查名單不是空的）
- ✔ 〔行為〕① 惡意名字案例庫：每一個都判不合格（原因照預期），顯示時換成系統稱號，轉義後沒有 < > "
- ✔ 〔行為〕① 正常名字 0 誤擋：手寫 70 個＋大廳角色＋576 組系統稱號都照原樣顯示
- ✔ 〔行為〕① 不雅字詞清單：99 個不雅名字都判成 rude；157 個正常但容易誤擋的名字（能幹、體操、assassin、Dickens、Sussex…）0 誤擋
- ✔ 〔原始碼〕不雅字詞清單 LBN_BAD_WORDS：獨立常數、註解寫開發者可以直接增刪；中文都是詞組（只有屄、肏是單字），沒有「幹」「操」「屌」「日」這種單字
- ✔ 〔行為〕① 第 19 輪 R05-bypass：數字符號換回字母（lbnLeet）——字母少於 2 個或比數字符號少的不換；正常英文名字每次換一個字母成數字符號（a→4、e→3、i→1、o→0、s→5、t→7、s→$、i→!），換回字母這一步沒有多擋任何一個；英文不雅字換同樣寫法照樣擋
- ✔ 〔行為〕① 稱號：同一個代號每次都一樣、跟自己選稱號的第一個候選相同；兒童在看一律稱號；自己照原樣；沒名字沒代號就空白
- ✔ 〔行為〕② lbnShow：一般玩家只換不合格的；兒童模式（07m5 fmKid）、自己選了「稱號」（xq_pubNm＝t，新玩家預設）看別人一律稱號；自己照原樣
- ✔ 〔行為〕② 設定頁：自己的名字不合格提示「這個名字不能在大廳顯示」和別人看到的稱號（就是對外送的那個）；正常名字、選了稱號都不提示
- ✔ 〔行為〕② 自動改送稱號：XQ_PUBNAME（net.js 在線狀態、邀請、戰績摘要問的）名字不合格就回稱號、合格回空字串（＝送自己的名字）；改名合格↔不合格會馬上重送並提示
- ✔ 〔行為〕② 第 19 輪 R05-wire：整支 07x4 載入後有 window.XQ_NAMESAFE（src/net.js 送出端最後一道用的），跟顯示端 lbnShow、自己名字的 XQ_PUBNAME 是同一套判定
- ✔ 〔行為〕② 稱號三選一：線上沒人用的 3 個候選（第一組含現在的稱號）、「換一組」換 3 個新的、點一個存進 xq_pubTitle 並重送；撞名自動換照舊
- ✔ 〔原始碼〕稱號三選一的版面：三顆一排（grid 三欄、不換行、字太長就省略號），換一組另起一行；沒動 src/net.js 的接法（XQ_PUBNAME 照舊）
- ✔ 〔行為〕② 棋譜庫：線上對局（mine、net、棋友的對局）讀出來時對手名字換掉，自己那一方、同桌對弈、人機對局不動，存檔本身不改
- ✔ 〔原始碼〕③ 盤點：大廳名冊、邀請、觀戰、資料卡、千秋盃、對局名牌、殘篇閣都走 lbnShow，沒有直接插原始名字
- ✔ 〔原始碼〕③ 插進 HTML 的名字都包 esc()：沒包的 ${lbnShow(…)} 只能在 toast、textContent、playerHTML（自己會轉義）裡

### test-net-chaos.js

- ✔ 〔行為〕〔混沌網路〕10% 掉包＋10% 重複＋10% 亂序＋0～0.3 秒延遲：6 盤隨機合法對局，雙方、觀眾、伺服器收斂到同一份，步數不重不漏、不會雙方都記勝
- ✔ 〔行為〕〔混沌網路〕30% 掉包＋20% 重複＋20% 亂序＋0～0.8 秒延遲：6 盤隨機合法對局，雙方、觀眾、伺服器收斂到同一份，步數不重不漏、不會雙方都記勝
- ✔ 〔行為〕〔混沌網路〕不掉包、30% 重複＋50% 亂序＋0～2 秒延遲：4 盤隨機合法對局，雙方、觀眾、伺服器收斂到同一份，步數不重不漏、不會雙方都記勝
- ✔ 〔行為〕〔混沌網路〕30% 掉包＋0～3 秒延遲（又慢又掉）：4 盤隨機合法對局，雙方、觀眾、伺服器收斂到同一份，步數不重不漏、不會雙方都記勝
- ✔ 〔行為〕〔混沌網路〕彙總（寫進 architecture.md「容錯實測」用）

### test-net-draw-decline.js

- ✔ 〔行為〕對方提和，按「拒絕」：不成和局、提和撤掉、雙方沒有戰績
- ✔ 〔行為〕對方提和，按「同意和棋」：雙方同意和棋，兩邊都記和
- ✔ 〔行為〕提和方自己再按一次提和：撤掉，不成和局

### test-net-failover-1122.js

- ✔ 〔行為〕只有一個網址（沒設備援）：每次都連那個網址，連不上也不亂換
- ✔ 〔行為〕正式版設定（不是測試房）：主伺服器連不上時，下一次改連 Cloudflare 轉送入口（W53，11/24 開發者授權）
- ✔ 〔行為〕主網址連不上（只有 IPv6 的網路）：下一次就換備援、連上
- ✔ 〔行為〕重開 App：上次連的是備援（例如冷啟剛好沒網路、恢復時輪到備援），重開一律先試主伺服器，不黏在備援（#146 審查）
- ✔ 〔行為〕連上之後才斷（網路晃一下）：重連還用同一個網址，不換
- ✔ 〔行為〕兩個都連不上：輪流試；主網址恢復後連得回來
- ✔ 〔行為〕舊版留下的 xq_mqUrl 是清單外的網址：照樣從主網址開始
- ✔ 〔原始碼〕正式版的備援清單 MQ.alt 只有開發者 11/24 授權的 Cloudflare 轉送入口；多網址設定只在測試房（xq_mqtt.urls）生效

### test-net-guard.js

- ✔ 〔行為〕正式站上的真人才進正式大廳
- ✔ 〔行為〕本機網址一律進測試房（不管有沒有設 xq_netRoot）
- ✔ 〔行為〕自動化瀏覽器（navigator.webdriver）就算開正式站也進測試房
- ✔ 〔行為〕測試房設定加引號、沒加引號都認得（11/12 棋友a3d9 就是沒加引號掉進正式大廳）

### test-net-invite-stale-1213.js

- ✔ 〔行為〕PA061：邀請乙沒回、接受丙的邀請下到一半，乙才按接受 → 甲不被拉走、丙那盤照常；乙 3 秒內收到「對方已經在下別盤」
- ✔ 〔行為〕PA061：邀請掛著時去觀戰（擂台也走同一條），乙晚按接受 → 甲還在看那盤；乙收到「已經撤回邀請」
- ✔ 〔行為〕PA061：邀請乙沒回、改邀請丙開局，乙晚按接受 → 甲還在跟丙那盤
- ✔ 〔行為〕PA063：邀請乙沒回、關掉等待卡片改按隨機配對 → 15 秒內配到，乙收到取消
- ✔ 〔行為〕PA061：按「取消邀請」後對方才按接受 → 他馬上收到「已經撤回邀請」，我這邊沒開局
- ✔ 〔行為〕PA061：正常邀請照常開局，不多送取消、不被等待逾時打斷
- ✔ 〔行為〕PA061：冒名的接受、cancel 一律不理（對方等不到開局照舊 12 秒才結束）
- ✔ 〔混合〕PA061：matchfail 視窗照原因跳「已經在下別盤／已經撤回邀請」，兩句都有英文
- ✔ 〔行為〕改壞驗證：respond 接受時不撤邀請 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：晚到的接受不回覆（拿掉 sentG 那一支） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：整個修正前：respond 不撤邀請、收到接受只看 pending（甲被拉去跟乙開局） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：watch 不撤邀請 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：invite 不撤舊邀請 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：seek 不撤手動邀請（PA063） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：等開局那一方收到 cancel 不結束等待 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：等開局那一方不看 cancel 是誰送的 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：晚到的接受不看是誰送的 → 對應情境要失敗

### test-net-invite-tc-1218.js

- ✔ 〔行為〕甲邀請時是 30 分鐘、乙接受前甲改成 5 分鐘：開局照邀請講好的 30 分鐘
- ✔ 〔行為〕改壞驗證：開局改回用接受那一刻的時制，雙方下成 5 分鐘

### test-net-leave-confirm-1213.js

- ✔ 〔行為〕PA048：對局畫面點對手名牌，對手在跟我下的這盤不出「觀看他的對局」，對局照常
- ✔ 〔行為〕PA048：棋友卡看別盤先跳確認（寫明算輸），取消不動、確定才離開並改去觀戰
- ✔ 〔行為〕PA048：大廳棋友卡同樣不出自己這盤的觀戰鈕，看別盤先確認
- ✔ 〔行為〕PA048：對局中收到邀請按接受先確認；婉拒＝婉拒邀請、對局照常；接受＋確定才離開並開新局
- ✔ 〔行為〕已經下完時收到邀請按接受，不跳確認、直接開局
- ✔ 〔行為〕PA048：千秋盃賽程表觀戰鈕、地圖大掛盤：對局中先確認，沒在下棋直接去觀戰
- ✔ 〔行為〕PA048：兩句確認都有英文翻譯
- ✔ 〔行為〕改壞驗證：棋友卡（oppCard）自己這盤照樣出觀戰鈕 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：棋友卡（oppCard）觀戰鈕不確認 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：大廳棋友卡（playerCard）自己這盤照樣出觀戰鈕 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：大廳棋友卡（playerCard）觀戰鈕不確認 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：邀請視窗「接受」不確認 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：千秋盃賽程表觀戰鈕不確認 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：千秋盃地圖大掛盤不確認 → 對應情境要失敗

### test-net-link.js

- ✔ 〔行為〕① 延遲：每 15 秒 ping／pong，來回時間用自己的時鐘算（約 4 段 × 20 毫秒）、4 格；對手收訊慢 1.2 秒，格數掉到 2 格；兩邊局面一致
- ✔ 〔行為〕① 觀眾不送也不回 k 訊息；斷線時訊號 0 格
- ✔ 〔行為〕② 重連補步：伺服器保留的那份是舊的，重連後 ping 帶「步數＋局面雜湊」，對方發現我落後、直接把缺的那份送過來，3 秒內補上；伺服器上的也順手補回新的
- ✔ 〔行為〕② 反向驗證：這輪改之前的 net.js（兩邊都是舊版）同樣情況，5 秒內補不上（要等 20 秒沒動靜的重抓）
- ✔ 〔行為〕③ 重複、亂序：同一則 k 訊息再送一次＝冪等丟掉；晚到的舊 ping 丟掉；補狀態重送也不會重複落子
- ✔ 〔行為〕③ 混沌網路（30% 重複、50% 亂序、0～1.5 秒延遲）下整盤 12 步：k 頻道照常、兩邊和伺服器一致、沒有可疑事件、有冪等丟掉的重複
- ✔ 〔行為〕④ 跳號：黑方漏了紅方開再來一局那份（rev R+1）又收到下一份（R+2），接不上就先暫放、用 nd 跟紅方要中間那份，補齊後照 rev 由小到大套用
- ✔ 〔行為〕④ 反向驗證：這輪改之前的 net.js 同樣情況，黑方卡在舊的那份不動（30 秒後還是）
- ✔ 〔行為〕⑤ 對方關掉 App：30 秒 slow、90 秒 gone（輪到他、還剩多久會照規則判超時）；按判和＝中止、不計分；對方的手機也收（abort）
- ✔ 〔行為〕⑤ 判負規則沒改：對方不回來、也沒按判和，輪到他滿 3 分鐘照舊判他超時負、計分
- ✔ 〔行為〕⑤ 自己斷線時是 self（不是對方的錯，不給判和）；連回來重新計時，不會一連上就說對方沒回應
- ✔ 〔行為〕⑥ 相容（新版開局、舊版接受）：舊版收到 k 訊息直接忽略（不會變成空白表情）、照常下完；新版改用伺服器心跳量延遲、3 次沒回就放慢 ping；對方沒回應改看在線狀態
- ✔ 〔行為〕⑥ 相容（舊版開局、新版接受）：舊版收到 k 訊息直接忽略（不會變成空白表情）、照常下完；新版改用伺服器心跳量延遲、3 次沒回就放慢 ping；對方沒回應改看在線狀態
- ✔ 〔行為〕⑦ 訊號膠囊：格數＋毫秒（不只靠顏色）、斷線、量測中、同步中、對方沒回應都寫得出來
- ✔ 〔行為〕⑦ 對方沒回應的視窗：三個選項（繼續等／判和／離開，判和和離開都寫不計分）；輪到對方時寫再幾秒會照規則判超時；千秋盃只有繼續等和回大廳
- ✔ 〔原始碼〕m.html 在 07hp-haptics 後面 include 07hs-netsig；net.js 有 LINK 區段、k 頻道在 onMsg 裡；舊版的 onMsg 只認 s、e（收到 k 會忽略）

### test-net-linksig.js

- ✔ 〔行為〕① 新版對新版：邀請／接受帶 kv:2、綁定記 kv:2；每則 k（ping、pong）都帶 sg、ts，ping 帶 nc、pong 照抄；簽名用開局綁定的公開金鑰驗得過；延遲、局面比對標已驗簽
- ✔ 〔行為〕② 偽造：對方關掉 App 後，第三者每 10 秒冒他的名義送 ping／pong（沒簽名、用自己的金鑰簽、照抄真 ping 的 nc）：全部丟掉並計數，90 秒照樣出現「對方沒回應」，訊號格不會被假造
- ✔ 〔行為〕③ 重放：原封重送＝重複丟掉；App 重開後重放 40 秒前的 ping＝比收過最新的還舊、100 秒前的＝時間窗外、舊 pong＝不是回我這次的 ping；綁定少了 kv 的，收到一則驗過的就升級、之後沒簽名的一律丟
- ✔ 〔行為〕③ 重連次數：自己斷線再連上，除錯資料的這盤重連次數加 1；重連後的打招呼 ping 照樣驗簽
- ✔ 〔行為〕④ 時鐘差：乙的手機快 90 秒——照常驗過（時間窗換算時鐘差）；乙關掉 App 後，甲照樣在 90～100 秒內看到 gone（不會因為他的時鐘快就多撐 90 秒）
- ✔ 〔行為〕⑤ 跟上一版（X11，k 不簽）互下（新版開局、上一版接受）：照常下完、雙方都量得到延遲；新版標未驗證、對方版本 old-k；上一版關掉後第三者冒名送沒簽名的 ping，拖不住「對方沒回應」（改看在線狀態）
- ✔ 〔行為〕⑤ 跟上一版（X11，k 不簽）互下（上一版開局、新版接受）：照常下完、雙方都量得到延遲；新版標未驗證、對方版本 old-k；上一版關掉後第三者冒名送沒簽名的 ping，拖不住「對方沒回應」（改看在線狀態）
- ✔ 〔行為〕⑤ 跟更舊的版本（沒有 k 頻道）互下：照常下、新版照樣簽名送 ping（舊版不理），對方版本顯示 old
- ✔ 〔行為〕⑥ 連線狀態小卡：真的對局資料 → 延遲（最近幾次、平均、抖動）、雙方 rev／步數／雜湊、簽名和版本、重連、計數、最近事件；複製的文字不含金鑰、代號、名字、對局代號、連線亂數
- ✔ 〔行為〕⑥ 小卡純函式：沒有資料、未驗證、不一致、丟掉的事件（紅字）、原因裡的 HTML 會被跳脫
- ✔ 〔原始碼〕net.js 的 k 訊息簽名、驗簽、防重放都在 LINK 區段；07hs 點一下／長按打開小卡、有複製按鈕；兩份 architecture.md 寫了簽名格式

### test-net-mutual-invite-1218.js

- ✔ 〔行為〕互邀、兩邊同時按接受：開成一盤（代號小的那一則），沒有人收到「撤回邀請」
- ✔ 〔行為〕互邀、只有甲按接受：照常開成乙那一盤
- ✔ 〔行為〕改壞驗證：拿掉「cancel 帶 acc＝互邀不結束等待」，兩邊都被告知對方撤回、沒有對局

### test-net-p2-r10-1213.js

- ✔ 〔行為〕PA047：對方按了回大廳，我按再來一局刷超時：照樣判超時、兩邊都不計分
- ✔ 〔行為〕PA047：對方停在結果視窗沒動，我按再來一局刷超時：一樣不計分（兩支手機一致）
- ✔ 〔行為〕PA047 對照：對方收到再來一局、走了一步，按的人自己超時：照舊計分
- ✔ 〔行為〕PA047 對照：兩邊同時按再來一局（兩個人都同意），0 步超時照舊計分
- ✔ 〔行為〕PA055：斷線中認輸、對方同時走一步：連回後收斂成同一份、戰績一致
- ✔ 〔行為〕PA055：斷線中同意和、對方同時走一步（提和取消）：連回後收斂、戰績一致
- ✔ 〔行為〕PA055：斷線中按再來一局先擋，連上後照常開
- ✔ 〔行為〕PA062：找對手中接受別人的邀請，隨機配對停掉，下完不會被配走
- ✔ 〔行為〕PA064：對方提和後走了一步，按還開著的「拒絕」：不會變成我提和
- ✔ 〔行為〕PA064：對方提和後收回，按還開著的「拒絕」：不會變成我提和
- ✔ 〔行為〕PA064 對照：提和還在時按「拒絕」照常撤掉
- ✔ 〔行為〕PA064：提和不在了（收回、走了一步、換一次、結束），提和視窗收掉
- ✔ 〔行為〕PA076：輪到我走、對方 95 秒沒回應：不給判和（不計分）
- ✔ 〔行為〕PA076 對照：輪到對方走、他 95 秒沒回應：照舊可以判和（不計分）
- ✔ 〔行為〕PA077：對局中邀請被撤回，邀請視窗一起收掉
- ✔ 〔行為〕PA077：按了接受、確認視窗還開著時被撤回，確認視窗一起收掉
- ✔ 〔行為〕PA077：正在下棋時，respond 不接受已撤回的邀請（不判手上這盤離開）
- ✔ 〔行為〕PA078：我離線時被判超時、對方回大廳，我連回來：收下超時，戰績一致
- ✔ 〔行為〕PA078：我關了 App 被判超時、對方回大廳，我重開：收下超時，戰績一致
- ✔ 〔行為〕PA104：判決撤銷時收掉結果視窗、提示棋局繼續
- ✔ 〔行為〕PA104：結果視窗的「回大廳」，這盤又在下時先確認
- ✔ 〔行為〕PA076、PA104、PA055：新字串都有英文翻譯
- ✔ 〔行為〕改壞驗證：PA047 不看 rmFree → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA047 收到對方的再來一局不記（rmIn） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA055 revSib 拿掉 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA055 斷線中按再來一局不擋 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA062 接受邀請不停隨機配對 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA064 拒絕時不看提和還在不在 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA064 提和視窗不收 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA076 輪到我也給 canAbort → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA077 撤回時不收視窗 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA077 確認視窗沒記在邀請上 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA077 net.js 不記原本那則邀請 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA077 respond 收已撤回的邀請 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA078 okNext 不收連回時的超時 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA104 結果撤銷不收視窗 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：PA104 回大廳不確認 → 對應情境要失敗

### test-net-reconnect.js

- ✔ 〔行為〕① 網路斷掉：看門狗判斷線、伺服器發遺囑清上線狀態；恢復後重新訂閱、上線狀態重發、排隊的匿名資料補送
- ✔ 〔行為〕① 匿名資料一則一則送到一半又斷線：沒送出的放回排隊，下次連上補送，不重複
- ✔ 〔行為〕② 對局中斷線：對手看到離線；斷線時走的棋連上後補送，對方只多一步；對方趁我斷線走的棋，重連後以保留狀態補上
- ✔ 〔行為〕② App 被關掉再打開（P19.3 中斷恢復）：記得在下哪一盤，連上後從保留訊息接回棋局、還是同一方
- ✔ 〔行為〕③ flagRace：紅方落子時自己還剩 ≥5 秒（黑方手機收訊慢、判早了）→ 雙方都承認落子、撤回黑方記的勝場
- ✔ 〔行為〕③ flagRace：紅方落子時只剩不到 5 秒 → 落旗優先，雙方都判紅方超時負，積分各記一次
- ✔ 〔行為〕④ 伺服器掛掉 10 分鐘：重試間隔加倍、最多 60 秒（以前每 3 秒一次＝200 次）；恢復後 72 秒內連回；穩定後再斷，約 0.8 秒就重連
- ✔ 〔行為〕④ 連上就被踢（伺服器限流、帳號被擋）：5 分鐘內不會重連幾百次
- ✔ 〔行為〕④ 手機說「網路恢復」（online 事件）：舊連線真的關掉，伺服器上只剩一條，邀請不會跳兩次
- ✔ 〔行為〕⑤ 落子 vs 提和（同一毫秒）：落子優先，提和作廢，棋局繼續；之後照常判超時，只有一方記勝
- ✔ 〔行為〕⑤ 落子 vs 悔棋（黑方悔自己上一步的同時紅方已經回應）：落子優先，悔棋不算
- ✔ 〔行為〕⑤ 認輸 vs 落子：有結果的優先，雙方都判黑方認輸，積分各記一次
- ✔ 〔行為〕⑤ 同意和棋 vs 落子：紅方提和後又落子、黑方同時按同意 → 和棋成立（有結果的優先），雙方都記和
- ✔ 〔行為〕⑤ 兩邊同時判超時（5 分鐘棋鐘用完：紅方自己落子時發現、黑方的手機也判）：只有一個結果，紅負黑勝各記一次
- ✔ 〔行為〕⑥ 切到背景：短暫切走不下線；滿 60 秒主動下線（上線狀態馬上清掉、伺服器上不留連線、背景中不一直重連）；切回前景馬上重連、補回上線狀態
- ✔ 〔行為〕⑥ 對局中切到背景：5 分鐘內不下線、照收對方的棋，回來接著下、不會被判輸；觀眾切走滿 60 秒下線，回來從保留訊息補上漏掉的棋步

### test-net-rematch-race-1213.js

- ✔ 〔行為〕PA075：同一秒內相差 5 毫秒按再來一局（對局 id 一樣）：收斂成同一份，第一步收得到，超時與戰績兩邊一致
- ✔ 〔行為〕PA075：同一秒內相差 30 毫秒按再來一局（對局 id 一樣）：收斂成同一份，第一步收得到，超時與戰績兩邊一致
- ✔ 〔行為〕PA075：跨過一秒相差 5 毫秒按再來一局（對局 id 不同）：收斂成同一份
- ✔ 〔行為〕PA075：跨過一秒相差 30 毫秒按再來一局（對局 id 不同）：收斂成同一份
- ✔ 〔行為〕PA075 對照：相差 200 毫秒，第二個人被擋「這局還沒下完」，照常下
- ✔ 〔行為〕改壞驗證：revTie 換回修正前（gKey 一樣就不理） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：revTie 換回修正前（相差 30 毫秒） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：revPick 拿掉 hcStr 比較（gKey 一樣時兩端都選自己那份） → 對應情境要失敗

### test-net-rematch-turn-1213.js

- ✔ 〔行為〕PA046：上一盤 0 步認輸、停 4 分鐘再按再來一局，新局 3 分鐘內不判超時，3 分鐘沒走照樣判
- ✔ 〔行為〕PA046：停 1 分鐘再按再來一局，新局每步剩餘還是從 3 分鐘起算
- ✔ 〔行為〕PA046：上一盤 0 步超時結束後再來一局，新局不會馬上判超時、接著照常下
- ✔ 〔行為〕改壞驗證：gameIn 換回 main 版（只看步數、gid） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：gameIn 換回 main 版（0 步超時之後） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：update 換回 main 版（只看步數、gid） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：新的一盤不算（拿掉對局 id、結果的判斷） → 對應情境要失敗

### test-net-restart-1212.js

- ✔ 〔行為〕PA016-a：黑方關著 App 時紅方（改過的 App）把悔棋簽成 sync 送出，黑方重開不收、記可疑事件、補回自己那份，接著照常下
- ✔ 〔行為〕PA016-a：黑方關著 App 時紅方改掉前面的一步（步數不變），黑方重開不收、記可疑事件
- ✔ 〔行為〕合法：黑方關著 App 時紅方正常往下走，重開照收、沒有可疑事件、接著下
- ✔ 〔行為〕合法：自己剛落子還沒送到伺服器就關 App（快照比伺服器新），重開後補送自己這份
- ✔ 〔行為〕快照不存在：照舊直接收伺服器上那份
- ✔ 〔行為〕快照整個壞掉（不是 JSON）：照舊直接收、不丟錯
- ✔ 〔行為〕快照裡這盤那份壞掉：照舊直接收、不丟錯
- ✔ 〔行為〕合法：上一盤結束後關 App，對方開「再來一局」，重開照收新局
- ✔ 〔行為〕觀眾：不存快照，重開照收伺服器上那份
- ✔ 〔行為〕localStorage 的快照最多 30 盤，最新這盤一定在
- ✔ 〔行為〕改壞驗證：重開後不先接回存的那份（＝修之前） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：重開後不先接回存的那份（改過前面的棋步） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：收下時不存快照 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：送出時不存快照 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：拿掉「改過前面的棋步」記可疑事件 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：拿掉筆數上限 → 對應情境要失敗

### test-net-restart-flag-1213.js

- ✔ 〔行為〕PA045：輪到我走時關 App 超過 3 分鐘、對方已判超時，重開照收、記一負，對方的勝場保留
- ✔ 〔行為〕PA045：關 App 不到 3 分鐘，重開後每步剩餘照實扣掉關著的時間，接著照常下
- ✔ 〔行為〕PA045：關 App 超過 3 分鐘、對方還沒判，重開後每步剩餘是 0，走的那步帶的剩餘時間照實
- ✔ 〔行為〕PA016 照舊：重開後收到少一步的那份不收、記可疑事件
- ✔ 〔行為〕改壞驗證：接回快照後不沿用起算時間（＝main 版）：超時判決 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：接回快照後不沿用起算時間（＝main 版）：每步剩餘 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：接回快照後不沿用起算時間（＝main 版）：重開後走的那步 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：快照不記起算時間 → 對應情境要失敗

### test-net-result-revoked-1218.js

- ✔ 〔行為〕超時判勝 → 判決撤銷 → 紅方認輸：真人對局只留最後的「黑方勝」一筆
- ✔ 〔行為〕改壞驗證：拿掉撤銷那一段，真人對局還是「紅方勝」

### test-net-sign.js

- ✔ 〔行為〕① 正常對局：簽名局，雙方和觀眾都驗得過；金鑰不可匯出、存在 IndexedDB；上線狀態帶公開金鑰
- ✔ 〔行為〕② 第三者冒充（沒簽名／自己的金鑰簽／把黑方金鑰換成自己的）：認輸、同意和、判超時、落子都不收，記可疑事件，伺服器上的保留訊息補回真的
- ✔ 〔行為〕③ 對手用自己的金鑰冒充「紅方認輸」、亂判超時、接在別的局面後面：都不收
- ✔ 〔行為〕③ 拼接：黑方把自己的一步簽在「兩步以前」那份後面，雙方都不收
- ✔ 〔行為〕④ 重放：舊訊息照原樣重送不影響（還會補回最新的）；改 rev、改 gid 重送都不收
- ✔ 〔行為〕⑤ 黑方斷線時伺服器上的保留訊息被換成「黑方認輸」：黑方重連不收，補回真的以後照常接著下
- ✔ 〔行為〕⑥ 舊版相容（舊版開局、新版接受）：照舊規則下得完，新版標 legacy、這盤不計積分
- ✔ 〔行為〕⑥ 舊版相容（新版開局、舊版接受）：照舊規則下得完，新版標 legacy、這盤不計積分
- ✔ 〔行為〕⑥ 舊版相容（新版對新版，但一支不能用 WebCrypto）：照舊規則下得完，新版標 legacy、這盤不計積分
- ✔ 〔行為〕⑥ 簽名局不能降級：有人送沒簽名的狀態（看起來像舊版）一律不收
- ✔ 〔行為〕⑦ 謊報積分：乙改 localStorage 把自己改成 1700 分（0 場），甲不採信——用保守值 0 分算加減分（+24，信了會是 +48）、戰績記「未驗證」、名單顯示保守值；誠實的對手照常採信
- ✔ 〔行為〕⑧ 驗「自稱勝」照這盤的棋規：臺灣規程（原型）盤裡長將只提示不判負，黑方用自己的金鑰簽「紅方長將判負、我贏」，紅方、黑方自己、觀眾都不收（以前觀眾和黑方會收）
- ✔ 〔原始碼〕原始碼：簽名區段 SIGN:BEGIN～END、私鑰不可匯出、金鑰存 IndexedDB xqlab-sign、舊版局不計分

### test-net-start.js

- ✔ 〔行為〕開局的甲坐紅：第一步之前自己的每步剩餘照走（跟乙看到的一樣）；3 分鐘不走，乙判超時、甲自己也收（不分岔）
- ✔ 〔行為〕開局的甲坐黑：紅方（乙）一直不走，甲 3 分鐘判他超時（以前永遠判不了）；乙也收
- ✔ 〔行為〕對方那支手機（乙坐黑、不是開局的那方）重抓保留訊息時，紅方這一手的起算時間不會往後挪
- ✔ 〔行為〕再來一局（開的人坐黑）：新的一盤一步都還沒走，紅方 3 分鐘不走照樣判得出超時

### test-net-undo-1212.js

- ✔ 〔行為〕PA016：紅方單方面悔一步，黑方、觀眾都不收，盤面不變、記可疑事件；紅方不再走，黑方判他超時、記勝
- ✔ 〔行為〕PA016：一次悔兩步也不收
- ✔ 〔行為〕PA016：改過的 App 把悔棋簽成別種動作（sync），照樣不收、記成單方面悔棋
- ✔ 〔行為〕PA016：舊版 App（不驗簽的 legacy 局）送悔棋，新版不收、記可疑事件
- ✔ 〔行為〕合法的動作照收：落子、提和、同意和棋，雙方一致、照常計分、沒有可疑事件
- ✔ 〔行為〕合法的跳號補齊照收：漏了中間一份（再來一局），暫放、用 nd 補齊後照 rev 套用
- ✔ 〔原始碼〕okNext 不再有「對方悔掉他自己的一步」那條；authOk 的悔棋一律不收
- ✔ 〔行為〕改壞驗證：okNext 改回「收對方悔掉他自己的一步」 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：okNext 改回（舊版局） → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：authOk 改回「悔棋是被悔那步的人簽就收」 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：gameIn 拿掉「步數變少記可疑事件」 → 對應情境要失敗

### test-net-unilateral-1212.js

- ✔ 〔行為〕正常對局照舊：落子雙方一致，認輸後雙方都計分
- ✔ 〔行為〕PA017：快輸的紅方單方面送「對局中止」，黑方不收；紅方不再走，黑方照舊 3 分鐘判他超時、記勝
- ✔ 〔行為〕合法的中止照收：還沒走（對局取消）、只走一步就中止，對方都收（本來就不計分）
- ✔ 〔行為〕合法的中止照收：黑方斷線 90 秒，紅方判和（peerAbort）；黑方連回來後收下中止、雙方都不計分
- ✔ 〔行為〕改壞驗證：PA017 改回「中止一律收」 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：合法條件拿掉「不到 2 步」 → 對應情境要失敗
- ✔ 〔行為〕改壞驗證：合法條件拿掉「對局中重新連上」 → 對應情境要失敗

### test-netfetch-1117.js

- ✔ 〔待分類〕沒送過回饋的新存檔：開 App、回首頁、下一盤棋——零筆外部連線（resource 裡沒有 banlist.json、fixes.json）
- ✔ 〔待分類〕停權名單：進線上大廳才出現，同一次開 App 只抓一次；千秋盃、加入對局也算；看電腦對戰不算
- ✔ 〔待分類〕停權名單抓失敗：不算抓過，1 分鐘後再進大廳會重試；成功後就不再抓
- ✔ 〔待分類〕修正清單：沒送過時只在打開意見回饋時出現，而且只出現一次（之後回首頁的飛鴿用同一份）
- ✔ 〔待分類〕新存檔打開意見回饋頁、不送出，重開 App：fixes.json 不應該出現
- ✔ 〔待分類〕送出成功（stub sendBeacon 回 true，不真的送）後重開 App：開 App 時 fixes.json 出現一次（修正通知、飛鴿、檢舉進度共用）
- ✔ 〔待分類〕送出失敗（沒網路、進排隊）不算送過；排隊的之後補送成功才算
- ✔ 〔待分類〕兒童模式、家長關閉線上大廳：開 App、進大廳、打開意見回饋，banlist.json 和 fixes.json 都不出現（送過回饋也一樣）
- ✔ 〔待分類〕舊存檔（這版以前送過，沒有 fbSentAt）：有 fbMine 且不是全部在排隊、或有已送出的檢舉 → 當送過，開 App 抓一次；只有排隊中的 → 不算
- ✔ 〔待分類〕原始碼：只改「什麼時候叫」——native-bridge 的轉向照舊；開 App 不再無條件抓停權名單；三處說明同一套說法
- ✔ 〔待分類〕〔原始碼〕iOS native-bridge 的轉向照舊（data/banlist.json、data/fixes.json）
- ﹣ 略過 〔待分類〕〔原始碼〕App 隱私申報 app-privacy.md 跟 privacy.md 同一套說法（送過意見回饋才在開 App 時下載修正清單；隱私標籤不另外勾選）（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））

### test-newjourney-entry-1116.js

- ✔ 〔原始碼〕找得到存檔面板那一段
- ✔ 〔行為〕〔行為〕三格都有存檔時，面板最下面也有「開始新的旅程」；點了關掉面板、開開頭畫面的選格頁（空格用這格、有存檔的要確認才覆蓋）
- ✔ 〔行為〕〔行為〕有空格時兩種入口都在：空格上的「在這格開始新的旅程」照舊，最下面那一顆也在
- ✔ 〔行為〕〔行為〕開頭畫面裡的存檔面板不放這一顆（那裡本來就有「⚔ 新的旅程」），只有「返回」
- ✔ 〔行為〕〔行為〕11/16 開發者「或是開頭畫面」：存檔面板最下面多一顆「↩ 回開頭畫面」，點了先存一次、關掉面板、開開頭畫面的選單
- ✔ 〔原始碼〕選格頁照舊：空格「用這格」、有存檔的「覆蓋這格」先問「清掉並開始」；新的旅程一律從開頭的序局來

### test-no-alcohol-tobacco-data.js

- ✔ 〔混合〕data/ 裡玩家看得到的文字沒有菸、酒、毒品（中文、英文）
- ✔ 〔混合〕問小帥載的 qa.json（09-askbot.js 的 ?h=）就是最後掃過的那一份；換檔沒重掃要紅
- ✔ 〔混合〕網站 preload.json 記的 qa.json 指紋是掃過的那一份，或註明待發布的舊檔；別的都要紅
- ✔ 〔混合〕改壞驗證：12 個舊局名（繁、簡）、英文酒字放回去都要被抓到；字典的英文值也掃
- ✔ 〔混合〕改壞驗證：例外只放行片段裡的字，旁邊真的寫到酒要抓到；合併字表沒有比原本兩支鬆
- ✔ 〔混合〕改壞驗證：菸酒企業隊名只有問小帥會換成地名，小說、題庫、台詞寫到要抓到
- ✔ 〔混合〕改壞驗證：珍品改回鼻煙壺、台詞改回烈酒要被抓到

### test-no-alcohol-tobacco.js

- ✔ 〔混合〕程式和原生字串裡玩家看得到的文字沒有菸、酒、毒品
- ✔ 〔混合〕改壞驗證：放回菸酒字句要被抓到，註解和茶水不會誤抓
- ✔ 〔行為〕〔行為〕棋譜庫：賽事、隊伍欄位的酒商、菸商冠名會拿掉，人名、地名、旅館不動
- ✔ 〔行為〕〔行為〕大廳虛擬角色「醉劍書生」顯示成「聽劍書生」；只換一字不差的這一個，自己的名字和送出端不動
- ✔ 〔行為〕〔行為〕換過的漢組場景圖和魏晉驛站橫式圖，網址版本跟沒換的圖不同
- ✔ 〔行為〕〔行為〕戰役卡：正本 battles2.json 不動，載入後只換寫到主將醉酒的那一句

### test-noalc-followup-1224.js

- ✔ 〔行為〕〔行為〕頂欄：有返回鍵、三個以上圖示的窄螢幕頁收進「⋯」；對局頁照舊兩個就收；寬螢幕、沒有返回鍵的不收
- ✔ 〔行為〕〔行為〕棋譜庫搜尋：簡體找得到繁體對局（名烟总汇、名烟总汇长白山），一般字照舊
- ✔ 〔行為〕〔行為〕聲音提示：原位置沒蓋到東西不動；蓋到鈕就換一塊空的；沒有空的挑蓋到最少的
- ✔ 〔行為〕〔行為〕打字時面板貼在鍵盤上緣、頂端不超過狀態列；收鍵盤還原
- ✔ 〔行為〕〔行為〕長標題：先把返回鍵收成「‹」，還超過兩行才不限行數、頂欄長高；放得下、寬螢幕、有星晷的頁不動
- ✔ 〔行為〕〔行為〕對局、看棋頁的聲音提示：蓋不到空位時縮成小圖示，不壓名字和鈕；看棋頁的對手列也算

### test-noalc-residual-1224.js

- ✔ 〔混合〕全部模組：引號字串裡沒有包到樣板字（會把程式碼原樣秀給玩家）
- ✔ 〔行為〕〔行為〕珍品冊「〇〇的尋根」：集滿 7 件寫角色暱稱，不露出程式碼；沒集滿照舊
- ✔ 〔行為〕〔行為〕挑戰電腦：漢組的圖換了網址版本（直式、橫式），明清、宋元組不重抓
- ✔ 〔混合〕場景標籤的小字會換行、不用刪節號；標籤框至少包得住主字；英文等級小牌、大廳鈕一行放得下
- ✔ 〔混合〕大廳沒人時的提示蓋在空桌上面（桌子 z-index＝圖上的 y，最大 100）
- ✔ 〔行為〕〔行為〕英文頁名剛好折兩行：縮到一行（最小 12px）；縮了還是兩行就回原字級
- ✔ 〔行為〕〔行為〕英文頁名在固定一行的窄螢幕：縮到放得下，最小 12px，不留刪節號
- ✔ 〔行為〕〔行為〕標題自己被擠窄也要重縮：左右的鈕晚一步長出來，整條頂欄的寬度沒變
- ✔ 〔行為〕〔行為〕渡口浮動特效每一格重寫標籤位置時，保留防重疊推開的量
- ✔ 〔行為〕〔行為〕書架：出口被推到畫面下緣後固定不動，疊到的標籤整段往上讓；量出口時扣掉推開的量

### test-noperp-draw-1212.js

- ✔ 〔行為〕〔行為〕石桌往事 noPerp 的關：長將循環第三次判和；一般關照舊判負；將死不受影響
- ✔ 〔行為〕〔行為〕改壞驗證：換回丟掉裁決（r=null）要被抓到

### test-noscore.js

- ✔ 〔待分類〕情境 A：改過的 App 斷線 12 分鐘、回來自報 lft 2 分鐘推翻判超時——紅、黑、觀眾、伺服器一致不計分；黑方先記的勝場撤回，雙方正式積分都沒變
- ✔ 〔待分類〕情境 A2：同上，但自報 lft 只填 5 秒（晚到不到 10 分鐘，以前只提示）——照樣一致不計分、積分不變
- ✔ 〔待分類〕情境 B（每方 5 分鐘）：改過的 App 每步想 150 秒、鐘一毫秒都不扣——照黑方自己量的，紅方的時間早用完了：一致不計分、積分不變
- ✔ 〔待分類〕情境 B（每方 30 分鐘，repro 原本的設定）：每步想 150 秒、鐘不扣，想到超過 30 分鐘＋3 分鐘時不計分；鐘只扣一半的改法也一樣
- ✔ 〔待分類〕對照：老實的一方用掉大部分時間（每方 5 分鐘、每步想 45 秒、每段多 1.5 秒延遲）不會被當成棋鐘不可信；時間用完照規則判負、照常計分
- ✔ 〔待分類〕誠實弱網對照：落子後斷線、這步 4 分鐘或 5.5 分鐘才送到（黑方已判超時、被推翻）都不會不計分，照常下完、照常計分；超過 6 分鐘才到＝不計分（不算輸、誰都不扣分）
- ✔ 〔待分類〕重放：不計分以後，攻擊者把沒有不計分標記的舊狀態（他自己那步、黑方的判超時）換更大的 rev、附上自己的轉送簽名再送——黑方、觀眾、伺服器保留的都還是不計分
- ✔ 〔待分類〕偽造與事後亂宣告：第三者偽造的不計分（沒簽名、自己的金鑰冒簽）不收；認輸以後才宣告不計分不收——一般對局照常計分
- ✔ 〔待分類〕改過的 App 假裝舊版（邀請／接受不帶 nv）想躲掉不計分：這盤從頭就不計分，A 攻擊改不了老實那方的積分
- ✔ 〔待分類〕冒用大廳角色的代號（sys/bots 名單上的）用自己的金鑰開簽名局：不計分（角色簽不了名，先關掉這個計分入口）；真人對真人照常
- ﹣ 略過 〔待分類〕千秋盃虛擬棋客由裁判台代簽：開局寫棋客座位的一次性公開金鑰（sv 2）；棋客的棋步、認輸有簽名，真人、觀眾、裁判台都收；簽好名的盤照常計分（略過原因：要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））
- ﹣ 略過 〔待分類〕冒充棋客、重放：沒簽名的棋客認輸、用自己的金鑰冒簽、把棋客在別盤的真簽名搬過來、把棋客舊的那步換更大的 rev 重送——真人、觀眾、裁判台都不收，積分和賽果都不變（略過原因：要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））
- ﹣ 略過 〔待分類〕簽署完成前禁止計分入口：舊裁判台（sv 1）開的盤、棋客座位沒有金鑰——棋客沒簽名的認輸照舊收（相容），但這盤不進正式積分（略過原因：要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））
- ﹣ 略過 〔待分類〕〔原始碼〕棋客程式交給裁判台代簽；裁判台開局寫 sv 2、棋客金鑰只在記憶體；App 的計分入口有三道門（略過原因：要千秋盃裁判台 cup-host.js 和 lobby-bots.js（營運程式，不公開；開發者電腦上照跑））

### test-notation-samefile-1212.js

- ✔ 〔行為〕① P1：同一路兩個相（仕），標準寫法「相三進五」「E3+5」「仕四進五」「象7進5」讀得到，前相／後相照樣認得
- ✔ 〔行為〕② P2：兩路各有兩個兵，notate 加路數（前兵六進一）、四步寫法不同、匯入讀得回來；不帶路數照舊報看不出
- ✔ 〔行為〕③ P3：同一路四個兵，「前兵」「後兵」與「一兵…四兵」都讀得到
- ✔ 〔行為〕②′ 英文顯示：「前兵六進一」翻成 +P6+1（不會退回中文）
- ✔ 〔行為〕④ 內建七本書：主線、變著匯出中文記譜再匯入，全部讀得回來
- ✔ 〔行為〕⑤ 改壞驗證：拿掉這次的修正，①②②′③④ 都要紅

### test-oldwv-seg-1224.js

- ✔ 〔行為〕舊引擎不認得 color-mix：選中的分頁字色跟底色不同（經典、漢、魏晉、秦）；新引擎照舊用原本的紙色
- ✔ 〔原始碼〕m.css 在 :root 用 color-mix 定義的變數，@supports not 那段都有備用值
- ✔ 〔行為〕375 寬中文「‹回我的角色」：兩顆分頁鈕折行就把返回鈕縮成「‹」，縮完一行；放得下不動；沒有分頁鈕的頁拿掉
- ✔ 〔原始碼〕segb 只縮返回鈕的字、不拿掉（旁白照念）；舊引擎英文返回鈕看 hasseg，不靠 :has()

### test-omen-engpos-1213.js

- ✔ 〔行為〕PA069：起始局面子數超額、吃回正常後，送給 Pikafish 的局面不能有超額子數，而且電腦有走
- ✔ 〔行為〕PA069：一般開局（沒有起始局面）照舊送走過的步
- ✔ 〔行為〕改壞驗證：engPos 換回修正前那一行，送出的局面帶超額子數

### test-onerror-cdn-1221.js

- ✔ 〔行為〕同源 data/ 的圖載不到：00-util 改去 CDN 時 onerror 先不拿掉，CDN 也失敗才拿掉（07d-garden 真的 onerror）
- ✔ 〔行為〕不會補抓的網址（blob:、別的網域、非 data/ 路徑）：照原本的備援馬上走
- ✔ 〔行為〕藏起來、換表情文字、退回別張圖的寫法也先等 CDN（05b-save、06-cpu、07y 夜景退日景）
- ✔ 〔行為〕同一張 img 換了網址（07ar 寫實退原圖會清 cdnTry、換 src）：新網址的 CDN 補抓也照樣先等
- ✔ 〔原始碼〕m/*.js 每個 onerror 屬性都先過 xqImgCdnWait（07z9b 由 #866 修、07z9p 自己處理）
- ✔ 〔原始碼〕掛在畫面上的九處 .onerror＝ 都先過 xqImgCdnWait
- ✔ 〔原始碼〕xqImgCdnWait 只在 00-util.js 定義一次（不跟別的模組同名互蓋）
- ✔ 〔行為〕改壞驗證：xqImgCdnWait 一律回 false（等於沒修）→ 第一次就被拿掉，要抓得到
- ✔ 〔原始碼〕改壞驗證：某處 onerror 改回 this.remove()、某處 JS 拿掉判斷，掃描要抓得到

### test-op-cap-skip-1220.js

- ✔ 〔行為〕第二段電影頂端說明字讓開右上「略過」：矮螢幕 568／640／667 高都在略過鈕底下
- ✔ 〔行為〕中文說明字原樣（不換行、字距 .2em）、英文覆寫照舊
- ✔ 〔行為〕改壞驗證：電影版、分頁版說明字 top 各自改回 8vh 都要紅

### test-opening-order-1117.js

- ✔ 〔待分類〕全新玩家：開頭畫面「⚔ 新的旅程」→ 電影 → 黑洞序局 → 後續（第 2 段電影、建齊轍的旅程、降落、序幕）→ 新手練習 → 回首頁；沒有選角畫面
- ✔ 〔待分類〕按「我會下棋，直接開始」：電影和黑洞序局照樣看，只少了練習（補齊經驗、領入門物品、回首頁）
- ✔ 〔待分類〕跳過電影：照樣接到邀局、黑洞序局、後續、練習（07bh 的略過鈕原始碼確認）
- ✔ 〔待分類〕黑洞序局不給略過（開發者 11/17 晚選單：照 11/16「打完 boss 才能繼續」）：邀局卡只有「入局」；電影本身照舊能略過
- ✔ 〔待分類〕07bh 那一條鏈還接得上：新的旅程 → 電影〈天河初裂〉→ 邀局 → 序局（bh:xu）→ 星盤暫合 → 第 2 段電影 → journeyStart（齊轍）→ 降落 → 序幕
- ✔ 〔待分類〕沒有任何選角畫面：開頭畫面「新的旅程」、存檔格、破關卡預選同伴（opt.c）都走開場；練習畢業直接用齊轍
- ✔ 〔待分類〕舊存檔（做完練習、沒有看過開場）：讀檔回首頁後補播一次電影＋黑洞序局（下完回首頁、不重做練習）；第二次打開不再播
- ✔ 〔待分類〕讀檔進來：已看過開場的存檔直接進首頁；這支手機下完過序局的舊存檔只補記旗標；開頭畫面還在、別的視窗開著就等
- ✔ 〔待分類〕「看過開場」旗標跟存檔走：在 JOURNEY_KEYS（存檔格）裡；換手機轉移碼帶整份 localStorage
- ✔ 〔待分類〕老玩家「新的旅程」：一樣走開場、主角齊轍、序幕後接新手練習（全新、老玩家按下去都一樣）；新旅程不帶舊旅程的旗標
- ✔ 〔待分類〕開新旅程走到哪一段（stqXuMid）：電影／序局＝xu、旅程建好還沒降落＝land、序幕＝pro、練習＝run；其他＝沒有
- ✔ 〔待分類〕測試員 I 情境：第 3 格開新旅程、序局下到一半關掉 App——連續重開兩次都先出開頭畫面，不直接掉進序局；主按鈕「▶ 繼續」寫第 3 格、接回同一盤
- ✔ 〔待分類〕開新旅程每一段關掉 App 再開都先出開頭畫面，「▶ 繼續」接回那一段
- ✔ 〔待分類〕序局、序幕、練習中都有「回開頭畫面」：序局頁頂欄（手機收在「⋯」）、序幕卡、練習頁右上「⋯」；只是暫時離開，序局照樣不給略過
- ✔ 〔待分類〕開新旅程途中改讀別格存檔＝放棄那一趟：還原原本的練習紀錄、拿掉 bhxFresh，重新載入後不會又被拉回序局
- ✔ 〔待分類〕「🎬 重看開場」：只重播電影，不開對局、不動進度、不發獎勵；更多玩法、設定 → 聲音 → 氛圍都有，英文有字
- ✔ 〔待分類〕開頭畫面淡出到電影之間不會先畫首頁：新的旅程先蓋黑洞底幕（z 8990，在開頭畫面 9998 底下）才關開頭畫面；07stq 不再自己關開頭畫面開練習
- ✔ 〔待分類〕不會重複播開場：新的旅程、練習畢業、補播三條路不互相觸發第二次
- ✔ 〔待分類〕十三星系（K P1-5，開發者選 B）：打贏星門圍城就開，跟觀星臺同一個條件；bhCount 與偏航設計都不動
- ✔ 〔待分類〕補播只播電影和黑洞對戰（開發者 11/17 晚選單）：舊玩家模式按「循著茶香」不播第 2 段電影、不接第 3 首，收底幕、淡出、回首頁；新的旅程照舊播
- ✔ 〔待分類〕統一齊轍：破關卡、旅程鎖定、一步殺頁的文字不再暗示可以選主角；英文用內建字典

### test-osc-bad-help-1218.js

- ✔ 〔行為〕走了吃虧著、反駁線播完後按提示／示範：退回這一步並給提示或示範
- ✔ 〔行為〕改壞驗證：拿掉修正（提示／示範直接用 help() 原本的函式），按了沒有反應

### test-osc-en-1118.js

- ﹣ 略過 〔待分類〕外掛字典只放 CDN，公開副本沒有：這支檢查略過（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN，公開副本沒有））

### test-osc-en0.js

- ✔ 〔行為〕內建表完整：門派資料裡要翻的每個中文字串（派、掌門、門人、風格標籤）都有英譯，而且不是中文
- ✔ 〔行為〕字典還沒下載、英文模式：派名、定式名、口號、門人都是英文（W62 的病灶：The 屏風馬門 challenges you）
- ✔ 〔行為〕中文模式不受影響：oscT 原樣回傳
- ✔ 〔原始碼〕oscT 先查單字棋子、再查 OSC_EN0、最後才用外掛字典；OSC_EN0 註明由 gen-osc-en0.js 產生
- ✔ 〔混合〕Pikafish 盤整 P2（11/24）走錯吃虧著：反駁線真的丟子（bad.x 有值）才說「會丟子」；沒丟子換說位置變差、出子變慢，中英都有

### test-osc-err-pace-1124.js

- ✔ 〔行為〕不給 opt：照舊立刻走第一步、每步 0.8 秒（其他課程頁不受影響）
- ✔ 〔行為〕修行課的常見錯法：先停 1.2 秒才走第一步，之後每步 1.6 秒
- ✔ 〔行為〕快轉（st.fast）照舊一口氣走完，不等
- ✔ 〔原始碼〕修行頁：常見錯法用 OSC_ERR_PACE、播完有「重看一次」；自己走錯後的反駁用 OSC_BAD_PACE

### test-osc-fellows-en-1124.js

- ✔ 〔行為〕英文師友句：沒找到的秘境人物不列；列出的名字都經 oscT 翻譯；句子裡除了翻譯過的名字沒有中文
- ✔ 〔行為〕英文師友句：秘境人物找到過就照列（翻譯過）

### test-osc-formation-1128.js

- ✔ 〔行為〕表：十派都登記，每派有中英文名字、至少一個陣型，連線的兩端都是陣型裡的格
- ✔ 〔行為〕central：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕screen：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕palace_horse：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕pawn：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕elephant：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕horse：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕cross_palace：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕advisor_corner：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕same_cannon：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕opposite_cannon：兩個擺成（含左右翻轉或執黑）、兩個差一點不算
- ✔ 〔行為〕順炮：兩個車都在原位不算；車出動才算，而且畫馬—車的線（規格第 3 節）
- ✔ 〔行為〕執黑上下翻轉：紅方的中炮陣型在黑方那一側不算（side 分得清楚），黑方自己擺中炮才算
- ✔ 〔行為〕formOrigins：照著法記子從哪一格出發（吃子後被吃的那一格換成吃的那顆）
- ✔ 〔行為〕formStep 狀態機：擺成響一次、同一陣型再擺成不響；對方打散＝break 有聲；自己走開＝fade 無聲；超過 30 手不判定
- ✔ 〔行為〕效能：每手判定平均 < 1ms（十派各跑 100 次）
- ✔ 〔行為〕不合格的輸入不出錯：棋盤長度不對、side 亂給、門派不存在都回 null

### test-oss-scan.js

- ✔ 〔行為〕各類機密、個資都抓得到，標出規則、檔名、行號；機密內容遮住
- ✔ 〔行為〕金鑰檔名、紀錄檔名也抓（不管內容）
- ✔ 〔行為〕佔位字、範例信箱、中文值不誤報
- ✔ 〔行為〕白名單：rule＋file＋match 對上的略過、記下理由；行內 oss-scan:allow 也略過；summary 不算進風險
- ✔ 〔行為〕已知機密：只比對私密欄位（JWK 的 d、密碼行），公開金鑰不算；報告與指令輸出都不印值
- ✔ 〔行為〕--public：已公開的資料夾裡也有的字串標「本來就公開」；只有中低風險時代碼 0
- ✔ 〔行為〕檔頭是 PNG、後面接金鑰的檔照樣抓到；平常 .git 與 node_modules 跳過（PR #68 第三輪審查①：原本「檔頭像圖片就不掃」比 main 版鬆；真的 .png 圖片也要掃、--all 不跳過的反例在 .github/scripts/test-guard-scan.cjs）
- ✔ 〔行為〕W69c ④（#68 第十五輪審查）圖片不准用行內放行標記：同一行中風險，一般檔照略過、檔頭是 PNG 的（不管副檔名）照抓；改壞成圖片也認標記要紅

### test-p0-aab-bound-1122.js

- ✔ 〔行為〕閘門：P0-IMG、P0-UPD、P0-3D（Android 12、16）都綁在要送審的 AAB 與版號上、都通過＝可以送審
- ✔ 〔行為〕閘門（反測必紅）：驗的是另一個 AAB、少一份、沒記雜湊、沒通過、交兩份、壞 JSON——都不能送審
- ✔ 〔行為〕閘門：每份的版號都要等於送審版號（P0-IMG siteVersion、P0-UPD new.build、P0-3D build）
- ✔ 〔行為〕閘門：P0-IMG 要 --cdn 且 0；P0-UPD 不能 --no-old-worker；P0-3D 要完整跑、已知問題清單要用倉庫那份（PR #42 審查）
- ✔ 〔行為〕閘門（PR #44 審查）：P0-UPD、P0-3D 要核對過實際測的 APK（apkBound＋apkSha256）；只照抄 AAB 雜湊的不收
- ✔ 〔行為〕apk-bind：實際 APK 的 SHA-256 要等於 aab-apk.json 記的 apkSha256；不符、格式錯、檔案讀不到都不成立
- ✔ 〔行為〕包裡素材跟 CDN 現行版交叉核對（W42）：清單內的素材不同＝✘；清單外的檔不同＝△；相同不列
- ✔ 〔行為〕建包：只把「需求清單內、CDN 有、SHA-1 不同」的檔換成 CDN 現行版
- ✔ 〔行為〕aab-to-apk：簽章檔四個欄位都要有；密碼只用 file: 交給 bundletool，不出現在命令列
- ✔ 〔原始碼〕三支 P0 工具的報告都帶 tool／aabSha256／pass；建包腳本 --home-art 必填、webRemove 照變體設定
- ✔ 〔行為〕閘門：P0-3D 要同一次執行連續 2 輪全過（只跑 1 輪、第 2 輪沒過、沒寫 rounds 的都不收）
- ✔ 〔行為〕閘門：之前失敗過的嘗試照實列出（notes），不擋
- ✔ 〔行為〕check-3d：每一輪都要全過；嘗試紀錄只算同一個 AAB＋同一個 Android 版本
- ✔ 〔行為〕豁免：只認齊全、綁同一個 AAB、在可豁免清單裡的；轉述或缺欄位的不算
- ✔ 〔行為〕豁免：P0-IMG 缺驗（結束代碼 3）有倉庫豁免就放行並列出；沒有就擋；不可豁免的照擋
- ✔ 〔行為〕豁免：P0-3D 的豁免可以只針對一個 Android 版本
- ✔ 〔原始碼〕check-3d 預設跑 2 輪、每次嘗試都寫 attempts.jsonl；p0-gate 只認倉庫 .github/p0-waivers.json；豁免檔每一筆都要齊全
- ✔ 〔行為〕repo-pin：本機檔跟 origin/main 一樣才算；不一樣、main 沒有、fetch 失敗、不在 git 裡都不算
- ✔ 〔原始碼〕p0-gate 用倉庫豁免檔、check-3d 用倉庫已知問題清單時，都先跟 origin/main 比，不一樣就結束代碼 2
- ✔ 〔行為〕W308：P0-3D 報告缺 androidRelease／avdName、系統實際版本跟 android 不符都擋；次版號不影響
- ✔ 〔行為〕W308：這三種問題不能豁免（有效的 P0-3D 豁免也救不回）
- ✔ 〔行為〕W308 改壞驗證：三處任一處改成可以豁免，都要被抓到
- ✔ 〔行為〕W308 改壞驗證：拿掉任一條核對、主版號不比，都要被抓到

### test-p0-canary-1123.js

- ✔ 〔原始碼〕工具鎖定：清單跟三支工具實際 require 的共用模組一致（工具改了 require 而清單沒跟上，這項會紅）
- ✔ 〔行為〕工具鎖定：雜湊去掉 CR 才算（CRLF 工作區沒改過不誤判）；缺雜湊、跟 main 不同、讀不到 main、多記檔 → 都擋
- ✔ 〔行為〕閘門：三項正式報告＋Android 12、16 兩份 3D 金絲雀、工具都跟 main 一樣 → 可以送審
- ✔ 〔行為〕閘門（反測必紅）：用改過的工具跑的報告不收，而且不能豁免；讀不到 origin/main 也不收
- ✔ 〔行為〕閘門（反測必紅）：P0-3D 金絲雀缺一份、自我反測沒照預期、驗的是另一個 AAB 或版號 → 不能送審
- ✔ 〔行為〕閘門（反測必紅）：P0-IMG 金絲雀①②沒抓到不能豁免；③CDN 沒回 404 歸在可豁免的 P0-IMG/cdn；P0-UPD 假視窗沒抓到不能豁免
- ✔ 〔行為〕P0-IMG 金絲雀：用同一個 classify 判，拿掉首頁素材、改掉雜湊都要被判 ✘；找不到可以弄壞的對象＝不成立（寧可擋）
- ✔ 〔行為〕P0-IMG 結束代碼：沒有 ✘ 但金絲雀沒抓到＝4（優先於缺驗 3）；有 ✘ 回 1（本來就不能送審）；舊的呼叫（沒給 canaryOk）照舊
- ✔ 〔行為〕P0-UPD 金絲雀：假視窗要被數到、而且真的 verdict 要因此判出「更新提示視窗」；數到了但 verdict 沒判出也不算
- ✔ 〔原始碼〕三支工具的報告都寫 toolPins；P0-IMG、P0-UPD 寫 canary，P0-3D 寫 selfTest；P0-UPD 金絲雀沒抓到就不算通過
- ✔ 〔行為〕P0-3D 金絲雀（PR #66 審查④）：遮罩那次要真的點到落點、而且是被遮罩接走才算抓到；放遮罩之前就失敗不算
- ✔ 〔行為〕P0-IMG 金絲雀③與結束代碼（PR #66 審查②③）：③看正式 worker 的判斷；沒加 --cdn 時①②沒抓到照樣回 4
- ✔ 〔行為〕閘門（PR #66 審查建議）：同一個 Android 版本，3D 金絲雀和正式報告要測同一個 APK
- ✔ 〔混合〕PR #66 複審：單獨的 CR 會改變程式意義，雜湊要不同；pinsFor 不接受指定資料夾；金絲雀①②要因為對的那條原因判出
- ✔ 〔原始碼〕P0-IMG 金絲雀③（PR #66 第四次複審）：worker 要數拿到 200 的項數，連同 manifest 讀得到沒，一起交給 cdnCanary 當反證
- ✔ 〔行為〕閘門自己探測 CDN（PR #66 第五次複審，開發者選）：CDN 正常＝連得上；真斷線＝連不上；manifest 空的不算連得上；亂數檔 HEAD 回 404 也算連得上
- ✔ 〔行為〕閘門（PR #66 第六次複審）：「要加 --cdn 且結束代碼 0」那條的豁免，同樣要閘門自己也連不上 CDN；結束代碼 3＋金絲雀③抓到＋閘門連得上 → 不能豁免
- ✔ 〔行為〕閘門（PR #66 第七次複審）：只有單純缺驗（結束代碼 3、redItems 是空陣列）才能豁免；結束代碼 1、4，或有 ✘、或沒記 redItems，閘門連不上也不行
- ✔ 〔行為〕閘門（PR #66 第八次複審）：單純缺驗還要 red＝0、unknown＞0、pass＝false、加了 --cdn；金絲雀③的豁免也要單純缺驗
- ✔ 〔行為〕閘門（PR #66 第九次複審）：工具同一輪拿到過 CDN 的 404（cdn404＝true）、或沒說連不上、或 unknown 不是整數，閘門這邊離線也不能豁免
- ✔ 〔行為〕閘門探測（PR #66 第九次複審）：manifest 正常就算連得上，亂數檔 HEAD 斷線、500 也一樣
- ✔ 〔行為〕閘門（PR #66 第十次複審）：從逐項清單重算；混一筆 404、200、比對過 CDN、探測狀態不是連不上、筆數對不起來，閘門連不上也不能豁免
- ✔ 〔行為〕閘門探測（PR #66 第十次複審）：manifest 的 files 不是空的就算連得上（不限 data/ 開頭）；files 是陣列不算
- ✔ 〔行為〕閘門探測（開發者 11/23 選「維持現狀」）：manifest 不能用時，亂數檔 HEAD 只有 404／410 算連得上；200、301、403、500 都算連不上
- ✔ 〔原始碼〕閘門：自己用的 CDN 網址跟破圖工具一樣；報告結束代碼不是 0、或說連不上時就探測；探測有逾時、有時間
- ✔ 〔行為〕閘門（PR #66 第十一、十三次複審，端對端）：真的 check-aab-assets.js 在 CDN 全斷下寫的報告直接進閘門：會補抓的包、不補抓只缺 JSON 的包都能豁免；不補抓又缺媒體的包擋；同一份報告 viaCdn 多記、混一筆 403、多一筆 W21 提醒也擋
- ✔ 〔行為〕深層金絲雀：正常的安裝包上，W21、W30、首頁真的刪、內容被改都抓到；沒有 manifest 時 W42 標沒驗；跑完資料夾一個位元組都沒變
- ✔ 〔行為〕深層金絲雀：有 CDN manifest 時，W42 改掉包裡一個跟 CDN 一樣的素材，要判出「跟 CDN 現行版不同」
- ✔ 〔行為〕深層金絲雀（#84 第二輪審查）：W42 只靠「跟 CDN 比」那條判斷抓到；那條失靈時要報沒抓到，不能被「跟清單不符」頂替
- ✔ 〔行為〕深層金絲雀（#84 第二輪審查）：壞樣本跑不起來（判斷丟例外）時，每一項都要判沒抓到，不能算過
- ✔ 〔行為〕深層金絲雀報警（反測必紅）：判斷被改壞（不看檔、不看 dex、不看清單雜湊）時，對應的金絲雀要報「沒抓到」
- ✔ 〔行為〕深層金絲雀：找不到可以弄壞的對象時，真實結果已判出同一類才算成立，否則不成立
- ✔ 〔行為〕閘門：深層金絲雀 W21／W30／首頁／內容沒抓到不能豁免；W42 沒驗歸 P0-IMG/cdn 可豁免
- ✔ 〔行為〕深層金絲雀實跑：用假 AAB 跑真的 check-aab-assets.js，正常包綠燈、五隻都列出；dex 沒有切塊特徵的包照樣紅燈（不被金絲雀蓋掉）
- ✔ 〔行為〕P0-UPD 深層金絲雀：用 App 自己的 modal() 跳「有新版本」、在正式的觀察迴圈期間跳；觀察迴圈 coldWatch 要數到、verdict 要判出
- ✔ 〔原始碼〕P0-UPD：正式冷啟與金絲雀都走 coldWatch；金絲雀先確認 App 有 modal()
- ✔ 〔行為〕P0-IMG：深層金絲雀沒抓到＝結束代碼 4（沒 ✘ 時）、報告 pass 也要看深層
- ✔ 〔行為〕深層金絲雀 W21：小包裡只剩首頁素材是媒體時，退而藏首頁的（不能因為挑不到對象誤擋小包）
- ✔ 〔行為〕深層金絲雀：每一類挑頭、中、尾三個檔都要抓到；正式判斷只查第一個檔時要報警（PR #67 審查同一類弱點）
- ✔ 〔行為〕深層金絲雀（#84 第三輪審查①）：抓到的是別的檔、或同一個檔但原因是別條，都要判沒抓到
- ✔ 〔行為〕深層金絲雀（#84 第三輪審查②）：manifest 有內容、但沒有一個檔對得上時，W42 不成立，金絲雀要判失靈（結束代碼 4）
- ✔ 〔行為〕深層金絲雀（#84 第三輪審查③）：W21、W30 的紅燈照出，但原生能力偵測還判成有補抓／會接回，要判沒抓到
- ✔ 〔混合〕P0-3D 星門圍城：檢查用的視角名稱 App 要認得（以前寫 iso，App 只認 top／tilt／flat，斜看情境其實一直是俯視）；開局前先選好 3D 視角
- ✔ 〔原始碼〕P0-3D：模擬器還連著但卡死（adb 逾時、shell 沒回應）要判測試不成立（2），不能算成情境沒過（11/23 第一次實跑發現）
- ✔ 〔行為〕W91 閘門收產物比對（AAB-DIFF）：合格的才能送審；缺報告、比的不是送審 AAB、舊版同一個檔、沒寫舊版本碼、沒 --strict、有紅項、有沒確認的黃項、沒通過、金絲雀沒抓到、交兩份、工具改過——都擋，而且不能豁免
- ✔ 〔行為〕#102 審查建議①：閘門自己重算產物比對——報告手改成 red:[]、pass:true 也騙不了；沒確認的黃、放行參數太寬（金絲雀沒抓到）、沒重算、舊版不是 --old-aab、新版本碼沒比舊版大都擋；收據記確認碼逐筆

### test-p0-regress.js

- ✔ 〔行為〕清單：三個 P0（章回殘局回著、看我的棋力、冷開每日同題），修法檔案都在
- ✔ 〔行為〕程序清單：PowerShell「pid<Tab>指令」與 ps「  pid 指令」兩種格式都讀得懂，空行略過
- ✔ 〔行為〕同一時間只能一個無頭瀏覽器：device-fit／evidence-shots／p0-regress 在跑就算忙；自己、父程序、test-p0-regress.js 不算
- ✔ 〔行為〕挑章回殘局關：只挑有指定局面的 play 步驟、跳過選項關與帶前置步的；優先電腦先走；journey＝h＋兩位數回數；等級夾在 1～8
- ✔ 〔行為〕挑章回殘局關：真的 park-legend.json 挑得到電腦先走的殘局關（有這個檔才測）
- ✔ 〔行為〕玩家選步：照 [from,to] 排序取第一個，每次一樣；沒有合法著法回 null
- ✔ 〔行為〕① 章回殘局判斷：電腦回 2 著、沒逾時、沒有不合法 → 全過；任一條不符就失敗
- ✔ 〔行為〕② 看我的棋力判斷：到 #/stats、視窗關、捲回頂、畫面是棋力頁 → 全過
- ✔ 〔行為〕③ 冷開每日同題判斷：沒有頁面錯誤、沒有修復畫面、網址還在、頁面有畫出來 → 全過
- ✔ 〔行為〕git ls-tree 解析：路徑對 blob 雜湊、引號路徑還原、不是 blob 的略過
- ✔ 〔行為〕報告與結束碼：全部通過 0；任一項失敗或沒跑 1；markdown 列出版本、每項檢查、控制台錯誤、截圖
- ✔ 〔行為〕時間：twDate 用臺灣日期（UTC 16:30 已是隔天）、twTime 標臺灣
- ✔ 〔原始碼〕只開一個瀏覽器、開之前先等別的無頭瀏覽器、每個分頁設測試房、finally 一定關、有失敗結束碼 1、檔名不是 test- 開頭

### test-p0-waiver-cap-1203.js

- ✔ 〔行為〕① 到期日最晚決定日＋14 天（跨年、閏年都照日曆算）；決定日在臺灣今天之後不算
- ✔ 〔行為〕① 決定日不是真的日期（2026-02-31、2026-13-01、少一碼、空白）：豁免無效
- ✔ 〔行為〕① 原因寫出超過上限的兩個日期、決定日在未來；沒問題回空字串
- ✔ 〔行為〕① 閘門：上限外、決定日在未來的豁免不放行，擋住的那一條寫原因
- ✔ 〔行為〕② 寫 full 的 P0-3D 報告：逐項結果每一輪都要九個情境；少一項、只跑八個、沒有逐項結果都擋，partial 豁免也放不了
- ✔ 〔行為〕② 只跑一輪、只有八情境、帶 rounds 豁免：九情境照樣擋（#414 複審建議）
- ✔ 〔行為〕豁免要比對代碼；沒給 today 時用臺灣日期（W269 後續②）
- ✔ 〔行為〕倉庫裡的豁免檔：每一筆在決定當天都符合 14 天上限
- ✔ 〔行為〕改壞驗證：拿掉上限、上限算錯一天、不擋未來的決定日、不檢查決定日格式、不查 full 報告的九情境，都要抓得到

### test-p0-waiver-expires-1201.js

- ✔ 〔行為〕到期日：當天有效、隔天無效；沒填、不是字串、格式不對、不存在的日期都不算數；其他條件照舊
- ✔ 〔行為〕閘門：沒過期才放行；過期、沒填照擋並寫原因；別的 AAB、別的 Android 版本的不列；回傳欄位不變
- ✔ 〔行為〕原因：沒填、格式不對、已過期各有不同說法，過期的寫出兩個日期；沒問題回空字串
- ✔ 〔行為〕沒給今天時用臺灣日期：UTC 還是前一天、臺灣已經跨日的時刻要照臺灣算
- ✔ 〔行為〕倉庫裡的豁免檔：每一筆都有真的到期日
- ✔ 〔行為〕改壞驗證：不看到期日、到期當天就擋、沒填放行、只看格式不看日期真假，都要抓得到

### test-p0-waiver-scope-1202.js

- ✔ 〔行為〕A 豁免要寫 android：P0-3D/partial、rounds 沒寫或寫錯都不算數，並說原因；P0-IMG、P0-UPD 的不用寫
- ✔ 〔行為〕A 豁免的 android 要跟報告相同；別的版本的不放行也不列
- ✔ 〔行為〕A 報告沒寫 android：擋並說原因，豁免放行不了（兩個版本的豁免都有也一樣）；金絲雀也一樣
- ✔ 〔行為〕B partial 豁免要寫 scenarios：沒寫、不認得、重複都不算數，並說原因
- ✔ 〔行為〕B 報告實際跑的情境要跟豁免寫的剛好一樣：少跑、多跑、換別的都擋並寫出兩邊
- ✔ 〔行為〕B 實際跑了什麼照逐項結果算：沒有 results、輪數對不上、沒過、重複、每輪不同都擋
- ✔ 〔行為〕B 閘門寫死的情境跟 check-3d.js 的一樣（少一個或多一個都要知道）
- ✔ 〔行為〕D 同 AAB、未過期、code 不同的豁免：擋，而且不列「有豁免」
- ✔ 〔行為〕D 今天的日期不吃環境變數、不吃時區；整支閘門都不讀 process.env
- ✔ 〔行為〕D 放行訊息印出到期日；同時有過期和沒寫 android 兩個問題時都列
- ✔ 〔行為〕改壞驗證 A：不查豁免的 android、不比版本、報告沒寫就放行、沒寫不說，都要抓得到
- ✔ 〔行為〕改壞驗證 B：沒寫 scenarios 也放行、不比情境、只要子集或超集就放行、不看逐項結果，都要抓得到
- ✔ 〔行為〕改壞驗證 D：不比 code、今天的日期讀環境變數或本機時區、放行不印到期日，都要抓得到

### test-p3-en-1210.js

- ✔ 〔行為〕①小帥：bot3d.js 裡的每一句都有英文（不靠外掛字典）
- ✔ 〔行為〕①小帥：術語、棋手、公園故事組出來的句子至少 95% 有英文
- ✔ 〔行為〕①小帥：改名、棋子字、升降官的句型
- ✔ 〔行為〕①小帥：字典格式、載入順序、不同名、最後才查
- ✔ 〔行為〕②猜著法、每週回顧、驛站小字整句英文，粗體那段也翻
- ✔ 〔行為〕②整句翻不出的照舊：粗體短詞不單獨翻
- ✔ 〔行為〕③開頭畫面登入卡：淺色、深色、中間色背景上標題和說明都至少 4.5:1
- ✔ 〔行為〕④棋友資料寫 their：外掛字典寫 his 也蓋不過內建
- ✔ 〔行為〕⑤茶杯、驛站的預習卷與棋譜視窗整句英文，帶旅人名與關卡名
- ✔ 〔行為〕⑥圓棋子上的 15 種棋子字不翻，其他字、其他地方照翻
- ✔ 〔行為〕⑦英文名牌在窄螢幕縮字、可折兩行
- ✔ 〔行為〕⑧Apple 登入鈕在深色底換白底黑字，淺色底維持黑色
- ✔ 〔行為〕改壞驗證：拿掉任何一項修正都會被抓到

### test-p3-en-battle-1223.js

- ✔ 〔行為〕〔行為〕①進度、結算、判定的句子都有英文，不會半中半英
- ✔ 〔行為〕〔行為〕①裡面有一段翻不出就整句留中文；不相干的句子不會被這批句型吃掉
- ✔ 〔行為〕〔行為〕①外掛字典、內建字典原本就有的英文一個字都不變；字典還在下載時先不補，載完再補
- ✔ 〔行為〕〔行為〕①單數
- ✔ 〔行為〕〔行為〕頂欄英文標題：兩行內放得下的維持原本字級，超過兩行才縮、最小 12px；中文、寬螢幕、標題是按鈕的不動
- ✔ 〔行為〕〔行為〕②頁名條變高時卷分頁往下排，不蓋住進度字；標題放不下先縮字（最小 12px）再收起來
- ✔ 〔行為〕〔行為〕②打開卡片：選中的標記和名稱在卷分頁下緣到抽屜上緣之間；別的標記、地名壓到就先藏，收起抽屜都回來
- ✔ 〔行為〕〔行為〕②十二朝每一卷、中英文：卡片開關 8 次，戰役名、地名的字級、y、行距、藏不藏跟第一次一模一樣
- ✔ 〔原始碼〕②按鈕、標題不折行；英文用短字；標題有圖示時高度上限放寬，字級只在超過兩行時才縮
- ✔ 〔行為〕〔改壞〕每一處拿掉都會被上面的檢查抓到
- ✔ 〔行為〕〔行為〕①整句有現成英文的不先拆句：外掛字典有「對→vs.」時，選對的提示仍是整句
- ✔ 〔原始碼〕英文頂欄標題的字尾有留白、頂欄不變高：下內距和外距互相抵掉，高度上限一起加
- ✔ 〔行為〕〔行為〕縮到 12px 還超過兩行的標題拿掉字尾留白（第三行才不會露出來）；兩行內的不動

### test-p3-en-layout-1208.js

- ✔ 〔原始碼〕英文開頭引文、頂欄船程、千秋石盤朝代石的新樣式都在，而且只對英文
- ✔ 〔原始碼〕改壞驗證：拿掉或改壞任一條都要被抓到

### test-p3-judge-1211.js

- ✔ 〔行為〕① 築堤擺陣形提示：目標格被自己的傌佔住，不能說仕 1 步到位；改指相
- ✔ 〔行為〕① 築堤擺陣形提示：路被擋時照當下盤面算真的步數；只剩被佔住的框時改指擋路的子
- ✔ 〔行為〕② 雙馬守中宮：第 10 步才棄子，提醒照出、寬限 2 步內取回就過關
- ✔ 〔行為〕② 雙馬守中宮：寬限滿了還虧才判輸
- ✔ 〔原始碼〕③ 幫學童挑錯著：沒收的著法說「不是老師挑的那幾步」，不說「這樣走也不太好」（中英文）
- ✔ 〔混合〕④ 算盤：子力帳寫明算法（過河兵 2），題庫 30 題的 mat 真的照這套算
- ✔ 〔原始碼〕⑤ 術語例局：題意只指這個術語的殺法（中英文），不再寫「走一步就能將死」
- ✔ 〔行為〕⑤ 術語例局英文題意：每個有例局的術語都用英文名，不含中日韓字元
- ✔ 〔原始碼〕⑥ 猜著法結算：平均每步跟最佳著法比（中英文），不寫「比大師少」
- ✔ 〔行為〕⑦ 舊塔防：帥令安軍、步步為營沒有效果，why() 擋下、cast 不扣靈力

### test-p3-misc-1211.js

- ✔ 〔行為〕① 雙馬守中宮：第 10 步棄子、第 11 步取回過關，吐司寫「走了 11 步」，不寫「走滿 10 步」
- ✔ 〔行為〕① 雙馬守中宮：正好走滿 10 步沒虧，吐司照舊寫 10 步
- ✔ 〔行為〕① 雙馬守中宮：寬限過了還虧，判輸用的是寬限那句（走滿還虧那支已拿掉）
- ✔ 〔行為〕② 築堤擺陣形提示：相的兩個象眼都被塞住（路擋死），標 blocked、改指擋路的子，讓開後就有真的步數
- ✔ 〔行為〕② 築堤擺陣形提示：路沒擋死時不標 blocked
- ✔ 〔行為〕③ 舊塔防：帥令安軍、步步為營不帶上場（boot 的 td.sk），其他同等級的招照帶
- ✔ 〔行為〕③ 舊塔防：學會的招（選關頁、急襲帶的招）不列這兩招；舊盤 td.sk 帶著也不會被選成絕招

### test-p3-zh-narrow-1210.js

- ✔ 〔原始碼〕中文船程可換行、「第 N 天」不拆開；英文那段沒動
- ✔ 〔原始碼〕文牒標題列窄螢幕兩顆按鈕不換行
- ✔ 〔原始碼〕改壞驗證：拿掉或改壞任一條都要被抓到

### test-pa020-021-1212.js

- ✔ 〔行為〕PA020：電腦還在想時悔棋、改走別步，舊局面的回應不下在新局面，電腦針對新局面重算
- ✔ 〔行為〕PA020：電腦還在想時按「↶ 悔一步變著」（/play/repundo）再改走別步，一樣針對新局面重算
- ✔ 〔行為〕PA020：悔棋後把盤收起來（切去練功房）再切回擂台、改走別步，退步計數還在，電腦針對新局面重算
- ✔ 〔原始碼〕PA020：playEngine 每個落子前的檢查都比退步計數；悔棋、悔一步變著都加 1
- ✔ 〔行為〕改壞驗證：逐處拿掉一個退步計數比對（或拿掉 undo／repundo 的加 1），上面那項都會紅
- ✔ 〔行為〕PA021：認輸後不能悔棋；盤面、結果、悔棋次數都不變
- ✔ 〔原始碼〕PA021 畫面：終局後按悔棋先說明，不跳「用悔棋符？」；英文有對照
- ✔ 〔行為〕改壞驗證：拿掉 local.js 的兩處修正，PA020、PA021 都會重現

### test-pad-pointerup-1128.js

- ✔ 〔行為〕p3TapBtn 各種事件順序
- ✔ 〔行為〕事件不往上傳（不會穿透到畫布／齊轍模型）
- ✔ 〔原始碼〕十字鍵五顆鈕都用 p3TapBtn
- ✔ 〔行為〕改壞驗證：換回只靠 click 的寫法，測試要抓得到

### test-panel-scroll-1224.js

- ✔ 〔行為〕①電腦順（16ms 一格）和很忙（160ms 一格）時，帳號面板都捲到帳號段，系統位置跟網頁一樣
- ✔ 〔行為〕②直接打開到某一段、關掉再開都要對；面板已經開著時照舊很快就捲
- ✔ 〔行為〕③帳號段的補捲（400、900、1500ms）在面板裡走面板自己的捲動，不直接設 scrollTop
- ✔ 〔行為〕④同寫法的地方都等畫出來再捲：故事回看、大師小傳、人物年表
- ✔ 〔行為〕⑤改壞驗證：打開就捲、只等時間不數格、只數格不等時間，①都要抓到

### test-park-adj-1218.js

- ✔ 〔行為〕園子連贏 3 盤：parkAdj 0→1→2→2（最多 +2），parkLv 跟著升；連輸 5 盤降到 −2 為止；和棋不動
- ✔ 〔行為〕同一盤結算兩次（重新整理後結果視窗再跑一次）只調一次
- ✔ 〔行為〕改壞驗證：拿掉修正（調整放回 jPending 檢查之後原本的位置），連贏 3 盤 parkAdj 一直是 0

### test-park-firstflat.js

- ✔ 〔行為〕全新手機（什麼都沒有）：預設平面棋盤
- ✔ 〔行為〕只有開機寫的空棋局、茶單、訓練營、測驗紀錄（沒下完過棋）：還是新玩家，預設平面
- ✔ 〔行為〕第一盤下到一半（還沒結果）：還是平面
- ✔ 〔行為〕下完過任何一盤就照原本 3D 預設：人機戰績、桌上結束的棋、收納格裡結束的棋、積分、擂台、車輪戰、線上對局
- ✔ 〔行為〕存過 park3d 的照存的值：新玩家自己選 3D 就是 3D；老玩家選平面就是平面
- ✔ 〔行為〕新玩家按頂欄「🌳 去園子下棋（3D）」（store.set(park3d,!parkOn())）：切到 3D 並記住
- ✔ 〔行為〕第一盤下完、還在結算畫面不會突然跳成 3D；同一頁直接開下一盤也不在開局後才跳（iMac H P3-7）；換頁再進對局頁才回到 3D 預設
- ✔ 〔行為〕localStorage 壞掉（讀取丟例外）：照原本預設 3D，不當機
- ✔ 〔原始碼〕設定頁的 3D 開關、螢幕報讀「園子地點清單」用同一個預設（pkDef3d）；頂欄切換鈕名稱照舊「回棋盤模式」／「去園子下棋（3D）」

### test-park-garden-1115.js

- ✔ 〔原始碼〕遮篷：鏡頭在篷頂上方（俯視）時墨線整個收掉，平視才畫；篷面自己照舊淡成半透明
- ✔ 〔混合〕香爐：整個在棋盤木框外、桌緣內（不會壓在棋盤角上、也不會懸在桌外）；煙跟著同一個位置
- ✔ 〔原始碼〕幻影棋客半透明：只有 k:pika／k:pika2 會進來；材質複製後透明、照寫深度、不投影；每格更新；2D 立牌一樣淡；省電停住、減少動態不呼吸
- ✔ 〔行為〕〔行為〕幻影棋客的材質處理：複製品透明、原材質不動；重看時不會一直複製；透明度照原本的比例乘

### test-park-weather.js

- ✔ 〔行為〕山坡剖面：石台上是平地，往外一路變低，接點跟剖面資料一致
- ✔ 〔行為〕〔行為〕飄雲：一朵都不會坐在石台或山坡上（雲底高過下面的山坡，且在石台外）
- ✔ 〔行為〕〔行為〕雨雪：範圍蓋到山坡；雨能落到篷頂；鏡頭縮小後雨區加寬加高
- ✔ 〔原始碼〕雨雪重生改用每滴自己的地面高度 GYS，舊的固定 Y0 拿掉；山坡模型用同一份剖面

### test-park3d-bench.js

- ✔ 〔混合〕效能量測：10 秒鏡頭路徑、平均幀數與最差 1% 照實算
- ✔ 〔原始碼〕量測接進動畫迴圈；動態解析度；省電時黑洞略過鏡像角色
- ✔ 〔原始碼〕設定頁的「📊 3D 效能量測」：要有 3D 畫面、結果存最近 10 筆、可以複製

### test-park3d-capbase.js

- ✔ 〔待分類〕十三星系重炮陣（黑方兩象換成炮）：開局盤邊是空的；吃掉一門砲後只有一門砲
- ✔ 〔待分類〕沒傳開局（一般對局）：照標準全副，跟以前一樣
- ✔ 〔待分類〕黑洞塔防：星門還沒落下的援軍不算被吃；落下之後被吃才算
- ✔ 〔待分類〕石桌往事自訂局面（殘局）：少的子不算被吃
- ✔ 〔待分類〕〔原始碼〕對局頁傳 ex.start；桌邊排法、巨盤星軌都用 CAPBASE；換盤（gid／開局不同）就重算

### test-park3d-cbfx.js

- ✔ 〔行為〕pkcbFx：關＝原本的紅光、紅金色「✕」；色弱模式＝警鐘黃 #FFD400 虛線、「✕」橘 #FFB347 加粗、光點白
- ✔ 〔行為〕pkcbSeg 切虛線：n 段、每段佔 55%、從起點開始、不超過終點；pkcbCross：一般 2 條、加粗 6 條（左右各多一條），形狀還是 ✕
- ✔ 〔行為〕黑洞將軍警鐘（gntCheckFx 實跑）：關＝一條紅色實線＋紅圈＋紅光點；色弱模式＝黃色 7 段虛線、黃圈、黃光點，一樣 0.6 秒淡出
- ✔ 〔行為〕馬腿／象眼星鎖（gntHorseLock 實跑）：被擋的腿才亮；關＝紅金「✕」兩條；色弱模式＝橘 #FFB347 加粗三條×2、白光點
- ✔ 〔行為〕車輪戰別桌 3D 小棋子（simPMesh 實跑）：關＝原本米色棋面、紅黑只差字色；高對比／色弱模式＝紅子白底紅字、黑子黑底白字、側邊深淺分得開；換設定清掉重建
- ✔ 〔行為〕08s 開場各桌小棋盤 simBoardSvg：色弱模式（cbOn）紅子白底紅圈紅字、黑子黑底白字白圈；關掉照原本米色棋面
- ✔ 〔行為〕色彩門檻（五種色覺）：警鐘、星鎖對黑洞棋盤 ≥ 7；警鐘比原本亮、跟常駐紅圈拉開；別桌紅黑棋面 18.9:1、側邊 14:1、字 ≥ 4.5
- ✔ 〔原始碼〕park3d 接上 pkcbFx／pkcbCross／pkcbSimFace、refreshLook 叫 simPClr；黑洞既有斷言要的字串還在；colorblind.md 兩份一樣、寫了補完

### test-park3d-colorblind.js

- ✔ 〔行為〕關：提示記號跟原本一模一樣（上一步藍、可走綠點、可吃紅圈、將軍紅圈、建議琥珀），都走舊畫法（沒有 ro）
- ✔ 〔行為〕高對比（hiCon／高對比主題）：可走＝黃點黑邊、可吃＝四角瞄準框、將軍＝加粗紅圈＋「將」字牌；上一步、建議維持原色
- ✔ 〔行為〕色弱模式：上一步朱橘＋黑白兩圈（由外而內 白→黑→朱橘，疊的順序也一樣）、建議改藍色虛線框、其他同高對比
- ✔ 〔行為〕邊界：沒有上一步／原地不動、沒選子、沒將軍、建議不是兩格、棋盤是空的：不畫也不會出錯
- ✔ 〔行為〕四角瞄準框：8 條都在棋子外（半徑 .485 擋不到）、不碰到隔壁格的框；虛線框 16 段、四邊對稱、四個角接起來
- ✔ 〔行為〕高對比棋面：黑子＝黑底、白圈、白字；紅子＝白底、紅圈、紅字（跟平面棋盤「黑子反白」一致）
- ✔ 〔行為〕「將」字牌：黃底黑邊、寫「將」；搖桿光圈：色弱模式能走改黃、不能走維持灰
- ✔ 〔行為〕06-cpu parkLook：色弱模式併進 hc（棋子換高對比、不用整套朝代圖）並另給 cb；跟高對比棋子共存
- ✔ 〔行為〕07cb cbApply：3D 園子開著就帶新的 look 重畫（cb 開→關都會），園子沒開不出錯
- ✔ 〔行為〕色弱模式下（四種色覺模擬＋正常）：黑白兩方、記號跟棋盤、記號彼此都分得開（門檻：棋面字 4.5、圖形外框 3、ΔE 20）
- ✔ 〔行為〕對照組：原本的 3D 記號在紅綠色盲下確實分不開（證明換色有理由）
- ✔ 〔原始碼〕park3d：draw 用 pkcbMarks 畫提示、look 的 hc／cb 換了會重畫棋面、新記號不經色調映射、高對比棋面與側邊用 PKCB
- ✔ 〔原始碼〕06-cpu：hc 含 cbMode、parkLook 只在高對比棋子時才不畫風格底圖；07cb：cbApply 呼叫 cbPark；說明文件兩份一樣、3D 已套用

### test-park3d-ghostptr-1116.js

- ✔ 〔待分類〕〔行為〕正常：一根手指點下去、放開＝選子
- ✔ 〔待分類〕〔行為〕P0：上一根手指沒送放開（殘留），下一根手指按下去照常拖曳轉動、照常點擊選子，不被當成兩指捏合
- ✔ 〔待分類〕〔行為〕兩指捏合照常：第二根手指（不是 isPrimary）不會清掉第一根；殘留時捏合的距離也照真的兩根算
- ✔ 〔待分類〕〔行為〕失去追蹤（lostpointercapture）沒送 pointerup 也當放開；正常放開之後再來不會出錯
- ✔ 〔待分類〕〔原始碼〕pointerdown 一進來先 ptrGhost（塔防的 TDPT 一起清）

### test-park3d-power.js

- ✔ 〔行為〕入座運鏡時間曲線：前 1.8 秒停在坐著看、之後 0.8 秒 ease 到 topfit
- ✔ 〔行為〕坐著看（運鏡起點）看得到對面的人和小帥；topfit（終點）看不到對面的人——所以才要先停一下
- ✔ 〔行為〕運鏡路徑：俯角 0→0.5、距離 1→topfit，中途棋盤框一直在畫面裡
- ✔ 〔行為〕手動：開就開、關就關（不管電量）
- ✔ 〔行為〕自動：一般手機不省電
- ✔ 〔行為〕自動：沒充電而且電量低於 20% 才省電；在充電不算
- ✔ 〔行為〕自動：數據節省、畫面偏慢（桌機也算）
- ✔ 〔行為〕自動：手機記憶體 2GB 以下、處理器 4 核以下；桌機不看硬體；Safari（不報記憶體）4 核不算、2 核才算
- ✔ 〔行為〕自動：原因可以疊好幾個
- ✔ 〔行為〕pwGap：沒省電每格都畫；省電但在動每格都畫；閒置 3 秒內每秒 10 格，之後每秒 2 格
- ✔ 〔行為〕閒置 60 秒（60Hz）：一般模式畫 3600 次，省電只畫約 144 次（前 3 秒每秒 10 格、之後每秒 2 格，少 95% 以上）
- ✔ 〔行為〕閒置 10 分鐘（60Hz、120Hz）：省電每秒約 2 格
- ✔ 〔行為〕拖曳、走子時省電也照樣每格都畫（不會卡）
- ✔ 〔行為〕一盤棋的節奏（每 20 秒走一步，每步動 1.5 秒）：省電少畫 85% 以上
- ✔ 〔行為〕fpsWin：滿 5 秒回平均；中間斷超過 1 秒就重來
- ✔ 〔行為〕pfAdd／pfSum：近 10 秒、只算過完的秒、舊的丟掉
- ✔ 〔原始碼〕原始碼：park3d 省電、運鏡、計數接進動畫迴圈

### test-park3d-river-1116.js

- ✔ 〔行為〕放手回正：不管拖到哪裡（含翻過頭頂到盤底），目標仰角一律是正面（相對預設差 2π 的整數倍），不再停在盤底
- ✔ 〔行為〕鏡像河界層 BRV：仰角 40° 以上不畫（全局俯視不重影）、20° 以下照舊 .95（低角度看倒影時還在），中間漸變；只在 gntMirror 每幀調

### test-park3d-stack-1122.js

- ✔ 〔行為〕背面：中路從炮往後找，一路接到俥、士、將（前排→後排）；帥後面隔太遠不算疊
- ✔ 〔行為〕正面（不是背面）一律不找疊子
- ✔ 〔行為〕背面點炮（後面疊著俥）：不直接選，跳出只有自己的子的按鈕（炮、俥；黑士、黑將不列）；按「俥」＝點 22 號
- ✔ 〔行為〕背面點帥（後面沒疊子）、正面點炮、已經選了子再點：都照舊直接交給 onTap，不跳選單
- ✔ 〔原始碼〕兩處點棋子都走 tapPiece；離開背面就收選單；半透明的試作已經拿掉
- ✔ 〔行為〕PR #38 審查：疊子裡自己的子只有一顆＝直接選它，不跳只有一個按鈕的選單
- ✔ 〔原始碼〕PR #38 審查：點棋盤任何地方（含空白處）都先收起疊子選單；選單按鈕的 pointerup 不往棋盤傳
- ✔ 〔行為〕W223：慢機沒有 click（只有 pointerdown→pointerup）也選得到疊住的子；之後補送的 click 不會再選一次

### test-park3d-tap.js

- ✔ 〔行為〕鏡頭複製品對得上截圖（舊預設視角：最上排 y≈151、最下排 y≈276、最下排左右 102～272）
- ✔ 〔行為〕手機預設視角（topfit）：格距至少 28px、棋盤框不出畫面
- ✔ 〔行為〕窄螢幕（360 寬）不會把棋盤框推出畫面
- ✔ 〔行為〕正中棋子：每一顆紅子都選得到自己
- ✔ 〔行為〕阿嬤：點炮偏上 4px、偏下 4px、偏左右 6px 都選到炮
- ✔ 〔行為〕阿哲：點傌偏向俥 10px 還是傌；正中間（兩顆一樣近）不猜
- ✔ 〔行為〕沒選子：點在兩個兵之間的空點附近，吸到最近的兵；空點正上方照實回報（維持原本的點空提示）
- ✔ 〔行為〕點對方的子：照實回報那一格，不會被吸到附近的己方棋子
- ✔ 〔行為〕選了子：點綠點附近吸到綠點；綠點跟另一顆己方棋子一樣近時優先綠點
- ✔ 〔行為〕出了棋盤：回 -1（交給點物件看介紹）
- ✔ 〔行為〕fitZoom：找最小可行距離、放不下就維持 1
- ✔ 〔行為〕模擬真人手指（誤差 σ＝6px）點己方棋子：新算法（topfit＋吸附）命中率明顯比舊算法（舊預設視角）高

### test-party-battle.js

- ✔ 〔行為〕隊伍：每種棋子是誰、幾級；已加入的用自己的等級，還沒加入的是木棋靈（同一位角色、等級＝修為一半）
- ✔ 〔行為〕星門圍城：成長放大到跟塔防一樣明顯（Lv 20 元氣約 +32%、攻擊 +14、防禦 +7）
- ✔ 〔行為〕星門圍城：有 sq 時元氣上限＝七種棋子的平均；11/16 取消隊長、全隊招式：靈力上限、攻防也是七種平均，招式池＝已加入的每一位照各自等級學會的；沒有 sq＝舊規則（整隊一組）
- ✔ 〔行為〕星門圍城：我方擒子用「吃子那顆」的攻擊（傌吃＝小梅 Lv30）；同一盤沒有 sq 時用隊長的攻擊
- ✔ 〔行為〕星門圍城：我方被擒用「被吃那顆」的防禦（俥被吃＝齊轍）；入侵、將軍這類沒有特定棋子的用帥的防禦
- ✔ 〔行為〕塔防：有 sq 時元氣上限＝七種的平均（天賦照樣套）；11/16 取消隊長：靈力上限、每回合回靈、攻防也是七種平均、招式池是全隊的；練習賽不帶；沒有 sq＝舊規則
- ✔ 〔原始碼〕扣血接點：兩種規則的擒子／被擒／將軍／入侵／星樞招都改看各自棋子；開局沒帶設定就問 ptySquad；開局呼叫原樣不動
- ✔ 〔行為〕星門圍城：結算後的扣血事件帶吃子那顆（cp）與被吃那顆（vp），跳字才放得了頭像；三種跳字函式都多一個頭像參數

### test-party-core.js

- ✔ 〔行為〕經驗曲線跟 07-legend.js 的 xpNeed 一樣；base／lvOf／cap 互相對得上
- ✔ 〔行為〕新旅程只有齊轍；隊長、首頁小人都是齊轍
- ✔ 〔行為〕舊存檔轉換：齊轍＋原本選的角色＋停靠過任一主場站的人；每位等級＝當時修為；原角色當隊長和首頁小人
- ✔ 〔行為〕加入：從修為 −2 級起步（至少 1）；已經在隊上的不動
- ✔ 〔行為〕修為加 n：已加入的每位自動 +n×50%，星輝 +n×50%；頂到修為上限的那份轉進星輝
- ✔ 〔行為〕分星輝：不超過星輝、不超過修為上限；沒加入的人分不到
- ✔ 〔行為〕這一站要遇到誰：漢＝小梅、三國＝庭哥和城子、五代＝花兒；已加入的不再遇到
- ✔ 〔行為〕舊存檔轉換：停靠過三國的舊玩家，庭哥和城子一起在隊上（城子是跟著庭哥加入的）
- ✔ 〔行為〕修為只提醒、不自動加入：到了等級才列出、照加入順序、提醒過的不再列
- ✔ 〔行為〕木棋靈等級＝修為的一半（至少 1）；沒加入的角色等級是 0
- ✔ 〔行為〕讀進來的壞資料會整理：不認得的角色丟掉、缺齊轍補回、隊長／首頁小人不在隊上就改回
- ✔ 〔原始碼〕主場表跟 05b-save.js 的 CHAR_HOMES 一樣；pty 前綴只在這支檔定義
- ✔ 〔行為〕〔行為〕存檔層：沒有旅程就沒有隊伍、等級照修為；舊存檔第一次讀到就轉換並存起來，之後不再轉
- ✔ 〔行為〕〔行為〕存檔層：修為加了就分給全隊與星輝；換首頁小人會同步 pChar、本命棋子並通知小人換人；11/16 取消隊長：沒有 ptySetLead、ptyLead 跟著首頁小人；全隊招式 ptyLearned／ptyPick／ptyGroups
- ✔ 〔行為〕〔行為〕星槎：停在漢朝、還沒幫小梅就不能起航；解開下船那一題她就加入；題目先在聽書裡解過，起航時補加入、不擋
- ✔ 〔行為〕〔行為〕W120 加入卡延後才出：還在原頁＝照出一次；中途換頁＝不在新頁跳卡、記進 ptyJoinPend 等安全頁補播；視窗一直開著＝最多等 PTY_JOIN_MAX 次後記下來，不無限重試
- ✔ 〔行為〕〔行為〕修為到了只提醒一次、不加入
- ✔ 〔原始碼〕接線：新旅程一律齊轍並建隊伍、party 跟存檔格走、修為分給全隊、黑洞三玩法看首頁小人（11/16 取消隊長：ptyLook）與他的等級、序局不讓選角、新手畢業直接出發、星槎三個接點、卡冊入口、m.html 有這支檔
- ✔ 〔行為〕〔行為〕跳字頭像：已加入的回他的頭像（大小寫都認）、還沒加入的（木棋靈）不顯示

### test-party-prologue.js

- ✔ 〔行為〕九關都在序章（第一個分頁）、關名 A1～C3、擺法合法；主線第 1～12 關沒動
- ✔ 〔行為〕各階段（11/16 新序章）：A 段齊轍的俥是主角、B 段加駱躍梅的傌、C 段才有沈方庭的帥仕；其他種類是木棋靈
- ✔ 〔行為〕解鎖：A1 一開始就開；B1 要駱躍梅加入、C1 要沈方庭和鐵連城加入；階段內破前一關；第 1 關要先破 C1，改版前打過主線的存檔不鎖
- ✔ 〔行為〕開戰：序章不判長將（noPerpetual）、關名照 lvName；11/16 取消隊長、全隊招式：gsvCapt（換隊長）拿掉，B1 只有傌也照樣帶全隊已學會的招
- ✔ 〔行為〕第一次在大星盤上看到木棋靈：齊轍說一句，每個存檔只說一次（party.wood，norm 保留）
- ✔ 〔行為〕11/16 結果畫面的解鎖提示：用關名（序章 C1，不是「第 37 關」），只列這一局之前鎖著、贏了才開的（照誰加入了）
- ✔ 〔行為〕新序章（story/168）：只有「打倒將帥」一個勝利條件（沒有 win、noprog）、每關有 say／tip；B2 開局靈力 50；C2 有後備傌兵和兩個補給點

### test-perfhud.js

- ✔ 〔行為〕一般玩家（沒開開發者模式）：就算存了開關也不出現
- ✔ 〔行為〕開發者模式＋打開：右上角一個不擋點選、避開瀏海的小框；整頁 60 fps
- ✔ 〔行為〕10 秒最低幀數：中間有一秒掉到 20 幀，要顯示最低 20
- ✔ 〔行為〕3D：顯示 3D 幀數、省電模式開關和原因、畫素比、抗鋸齒；3D 沒在畫時照實說
- ✔ 〔行為〕記憶體：Chrome 有 performance.memory 就顯示 MB；iPhone Safari 沒有就寫不提供（不亂猜）
- ✔ 〔行為〕時鐘到 0.1 秒、目前頁面；開關關掉就移除
- ✔ 〔原始碼〕開發者測試台有「效能浮標」開關；m.html 有引入
- ✔ 〔原始碼〕開場電影「略過」至少 44×44、「下一個鏡頭」52×52，兩顆都有鍵盤焦點外框（第 9 輪 Gemini：過場按鈕太小）

### test-pgn-variations.js

- ✔ 〔行為〕匯出 PGN：變著寫在被取代的那一步後面，用 ( ) 巢狀；黑方那步「1...」、變著後輪到黑方補「1...」
- ✔ 〔行為〕匯出中文記譜：主線每回合一行照舊，「【變著】」一段一行，標第幾步起、哪一方改走，巢狀標 2-1
- ✔ 〔行為〕往返：PGN 匯出 → 匯入，變著樹（含巢狀、註解）一樣；中文記譜匯出 → 匯入也一樣
- ✔ 〔行為〕黑先的局面：變著回合數、中文記譜「……」、匯入讀回都對
- ✔ 〔行為〕棋譜資料 lines → 變著樹：子線接在分出去的那一步、同走法只留一份、書上批註帶上（自己的對局不帶）
- ✔ 〔行為〕檢討頁的自由走棋／Pikafish 推演（FREE）當成一段變著：從第幾步分出去、評等與來源寫進註解
- ✔ 〔行為〕壞掉的變著不弄壞主線：不合法停在前一步、看不懂、沒收尾、變著裡的結果記號、((；中文記譜的變著也一樣
- ✔ 〔行為〕存成「我的研究」：只存主線（local.js 只收 0_N），變著抄在第 0 步的開頭說明、原本的說明照舊在最後
- ✔ 〔原始碼〕接線：檢討頁匯出把其他分支和自由走棋一起交給 pgnAltsOf；匯出視窗有「附上變著」勾選（store pgnVar）；匯入視窗寫幾段變著

### test-pjc-joincut-1116.js

- ✔ 〔待分類〕有過場資料的站（漢）：解開那一題 → 先播過場（三張、有字幕）→ 播完才出加入卡，只出一次
- ✔ 〔待分類〕沒有過場資料的站照舊（11/16 五個加入站都有過場了：測試時先拿掉魏晉的資料）：2.5 秒後直接出加入卡，不播過場；沒載入過場模組也照舊
- ✔ 〔待分類〕解題結果視窗（.modal）還開著：過場先等，視窗關了才播
- ✔ 〔待分類〕略過：直接結束，加入卡只叫一次（連按兩下、再點畫面也不重複）
- ✔ 〔待分類〕直接叫 pjcPlay：onDone 只呼叫一次；點畫面跳下一張；最後一張再點就結束
- ✔ 〔待分類〕圖 404：那一張跳過；三張都 404 直接結束，加入卡照出、不卡住
- ✔ 〔待分類〕第 2 張：推近案面後浮出那一題（xs-han-0）起始局面的棋盤；拿不到題目就只推鏡、不壞
- ✔ 〔待分類〕陪你走的人：ptyLook；就是加入的那位時改用齊轍
- ✔ 〔待分類〕減少動態：不推鏡頭（不設 transform），照樣播完
- ✔ 〔待分類〕字幕：第 1 張沒寫 say1 時取 PTY_MEET 最後一句（太長截短）；第 3 張是「名字：「加入那句」」
- ✔ 〔待分類〕前綴 pjc／PJC 沒撞名：只有 07pjc-joincut.js 用；這支檔的頂層名字都是 pjc／PJC 開頭
- ✔ 〔待分類〕m.html 在 07pty-party 後面 include 07pjc-joincut；規則：不寫 // 註解、畫面不出現「上限」
- ﹣ 略過 〔待分類〕過場圖檔都在（art 原圖與 site/data 成品；圖只放 CDN）（略過原因：沒有 art/ptyjoin 過場圖（只放 CDN，公開副本沒有））
- ✔ 〔待分類〕〔行為〕11/16 開發者選單「三國：兩位新夥伴主導」：PJC_SC.who 決定每張站誰（L0、L1、陪你走的人），沒寫照舊；三國資料齊全
- ✔ 〔待分類〕〔原始碼〕11/16 五個加入站（漢、三國、魏晉、隋、五代）都有三張過場與第 1 張字幕，英文字幕都在

### test-port-yz-color-1116.js

- ✔ 〔待分類〕〔行為〕雲河那一站的渡口叫「渡口」，其他朝代照舊「某朝的渡口」
- ✔ 〔待分類〕〔行為〕驛站 yzColor：每次開 App 每個驛站第一次進門才播；減少動態不播；底圖先換成淡彩加灰階、入口先藏
- ✔ 〔待分類〕〔原始碼〕接線：雲河加進上色名單；pcRun 播完拿掉灰階；驛站頁插好就呼叫；07n 貼圖用全彩、暈開播完才啟動
- ﹣ 略過 〔待分類〕渡口上色圖都在（場景圖只放 CDN）（略過原因：沒有 data/shipmap 場景圖（只放 CDN，公開副本沒有））

### test-preload-bg.js

- ✔ 〔行為〕首次開啟只排首批（不分朝代的 0＋目前朝代）；首批好了 30 秒內、選讀一個都不排
- ✔ 〔行為〕閒置後才慢慢補選讀（一次最多 2 個）；玩家一直在點就先不補；別的朝代、沒進過的分區始終不在佇列
- ✔ 〔行為〕前景 → 背景 → 恢復：背景 20 秒預載請求 0、可暫停的計時器不觸發；正在下載的中斷不算失敗，恢復後接著下載、下載好的不重下
- ✔ 〔行為〕首批下載到一半切到背景：首批也停（不開新的、正在下載的中斷），回前景接著把首批下載完才進首頁
- ✔ 〔行為〕第一次走進觀星臺：整個黑洞分區才排進下載（水墨等待畫面），記在 preZ；西市照樣不排；之後再進不用等
- ✔ 〔行為〕進過的分區在背景補齊（必要，不等閒置）；換到別的朝代時那一朝的首批才排
- ✔ 〔行為〕省流量（saveData）：首批照下載，選讀一個都不補；設定頁寫暫停
- ✔ 〔行為〕省流量（2G）：首批照下載，選讀一個都不補；設定頁寫暫停
- ✔ 〔行為〕省流量（3G）：首批照下載，選讀一個都不補；設定頁寫暫停
- ✔ 〔行為〕preOptWait（大師對局、各朝外觀預覽）：首批好了 30 秒、閒置才放行；在背景不輪詢
- ✔ 〔行為〕bgpEvery／bgpStop：前景照跑、背景停、回前景重新起算；bgpStop 之後不再觸發；一開 App 就在背景的，回前景才開始
- ✔ 〔混合〕舊版 App 讀到新清單（分區層級 "z:bh"）：當成背景檔照舊下載，不會當成首批、也不會出錯
- ✔ 〔行為〕preload-list.js：分區層級、zones；--retier 以線上清單為底只改層級（版本、網址、大小、指紋、檔數都不變）
- ✔ 〔原始碼〕接線：各模組的輪詢計時器改用背景會停的 bgpEvery（沒有 00-util 的測試環境退回 setInterval）；3D 動畫迴圈在背景不排下一格；大師對局等選讀大檔走 preOptWait

### test-prelude-off-1212.js

- ✔ 〔行為〕① 領完授印禮，下一步不再帶去楔子；沒贏過＝去贏第一盤
- ✔ 〔行為〕② 七星授印禮：禮單沒有楔子、沒有「開始楔子」鈕，只剩「收下」；禮照樣發
- ✔ 〔行為〕③ mnqChapter("classic") 什麼都不播也不跳「即將開放」；首頁按鈕、更多玩法沒有楔子
- ✔ 〔行為〕④〔原始碼〕開關關著；設定的重看跟著開關；黑洞大更新說明不再提楔子

### test-prelude-off-ship-1212.js

- ✔ 〔行為〕楔子拿掉：主線做完、楔子沒看完，下一步不帶去開往第一章
- ✔ 〔行為〕對照：開關打開，照舊帶去（流程程式還在）

### test-premove-online3d.js

- ✔ 〔行為〕線上對局：對方在想時排預走 → 對方落子 → 自動送出（跟一般點選同一條 /pvp/move、帶 seat），狀態列寫「已預走」、對方那步灰色虛線、記到反應時間
- ✔ 〔行為〕線上對局：預走被擋住、那顆子被吃掉＝自動取消並提示，不會送出不合法的步
- ✔ 〔行為〕線上對局：黑方也行（翻盤）；觀戰、同一支手機輪流下都不開預走
- ✔ 〔行為〕線上對局在 3D 園子：點選從 parkDraw 的 ex.tap 進來一樣排得了，標記放在給 3D 的 o.pre
- ✔ 〔行為〕快棋模式：線上下完的將死動畫略過（不擋結果視窗）；一般模式照播
- ✔ 〔行為〕線上對局：輪到你那一刻畫面正忙（提和的請求還沒回來）＝先不送、25 毫秒後再試，忙完就走出
- ✔ 〔行為〕3D 預走標記 pkcbPre：起點、落點紫色虛線框（白邊襯底）、落點淡淡塗色、淡色箭頭（從起點指向落點、箭頭尖在落點前 .4）、落點「預」字牌
- ✔ 〔行為〕3D 預走走出後：對方那一步灰色虛線（起點小圈、落點大圈、虛線連線），不畫紫框
- ✔ 〔行為〕「預」字牌貼圖：白底、紫邊、紫字「預」（跟平面一樣）
- ✔ 〔行為〕3D markAdd（假的 THREE 實跑）：預走記號變成網格，箭頭是三角形網格、放在起點格上；「預」字牌用自己的貼圖、巨盤時浮在角色頭上
- ✔ 〔行為〕快棋 3D 動畫：加快倍數＝平面走子滑動 280→90 毫秒的比例（跟 07pm blzTab 一致）；動畫推進那一行實跑，k 倍的走子動畫快 3.1 倍播完
- ✔ 〔行為〕06-cpu parkDraw 把快棋模式帶給 3D（ex.blitz＝blzOn()）；pkSwTap：3D 裡排預走、取消預走都不冒「先點你的棋子」提示
- ✔ 〔原始碼〕09b 四個掛勾＋pmvArrive＋線上將死動畫問 blzSkip；送出走 post("/pvp/move")；net.js、07hs-netsig.js 沒有被動到預走
- ✔ 〔原始碼〕park3d：draw 畫 pkcbPre、帶 BLZ；走子、被吃飛走、黑洞專屬走法與吃子放大縮回都有 k；動畫推進乘 k；markAdd 認得 tris、「預」字牌
- ✔ 〔原始碼〕blitz.md 兩份逐字一樣、LF；寫了線上對局、3D 園子、千秋盃、3D 動畫縮短與限制

### test-preview-build-1121.js

- ✔ 〔行為〕版號：把 __BUILD__ 換成 release.json 的版號
- ✔ 〔行為〕版號：找不到佔位字、版號格式不對都要停，不部署版號錯的預覽
- ✔ 〔行為〕大檔：Pages 單檔上限 25 MB；挑出超過上限的檔，不進 .git
- ✔ 〔行為〕整套（不組版）：換好版號、寫 404.html；sw.js 版號不一致就失敗
- ✔ 〔行為〕整套（不組版）：超過門檻的檔真的會被刪掉，小檔留著（PR #13 審查：刪大檔那行原本沒測到）

### test-preview-sync-1129.js

- ✔ 〔行為〕src 跟根目錄同名、內容不同的檔會複製到根目錄，回傳複製了哪些；一樣的不動
- ✔ 〔行為〕sw.js 不複製（src 那份是 __VERSION__ 佔位字，複製了版號就對不上 release.json）；根目錄沒有的檔、子資料夾都不放進去
- ✔ 〔行為〕找不到 source/xiangqi-lab/src 就停，不要部署一份沒同步的預覽
- ✔ 〔原始碼〕完整建置時第 0 步 syncSrc 在組 index.html（check-build）之前跑；--skip-build 照舊不跑
- ✔ 〔行為〕改壞驗證：比對內容那行拿掉（一律不複製），第一項就要抓到

### test-preview-test-room-1205.js

- ✔ 〔行為〕net.js 找得到 ROOT 那一段，而且有 12/05 預覽站進測試房那一行
- ✔ 〔行為〕PR 預覽站（沒設 xq_netRoot）：進測試房，不進正式大廳
- ✔ 〔行為〕PR 預覽站設了 xq_netRoot：照設定進那個測試房
- ✔ 〔行為〕對照組：正式站、原生 App 照舊進正式大廳
- ✔ 〔行為〕對照組：本機網址照舊進測試房（11/12 那條沒被動到）
- ✔ 〔行為〕改壞驗證：拿掉 12/05 那一行，預覽站就會連到正式大廳，要被抓到

### test-provenance.js

- ✔ 〔行為〕四種說法跟文史考據頁（history.md「四種標籤」）一字不差，兩份 history.md 一樣
- ✔ 〔行為〕Gemini 的標籤換成現有說法：fiction＝【遊戲創作】；classic＋shi_qing_ya_qu＝出處《適情雅趣》（不是真假分類）
- ✔ 〔行為〕沒有 tags 就看既有欄位：星槎石桌手擺題＝遊戲創作、古譜＝出處、題庫「…練習」不標、戰役「存疑」＝有爭議／傳說
- ✔ 〔行為〕文件頁：md 裡的【史實】【有爭議…】【遊戲創作】套同一組樣式；棋規頁的【App 照亞洲棋例】不動
- ✔ 〔原始碼〕畫面沒有另一套說法：程式和資料裡沒有【雲河演義】【適情雅趣古譜】；題庫、殘局、劇本、戰役都接上 provLine／provChip

### test-pty-capsay-1116.js

- ✔ 〔行為〕〔行為〕最上面那一行說明：講夥伴現在最高能練到幾級、怎樣才會再往上；修為滿級時不再說「你升級」
- ✔ 〔原始碼〕畫面上不再出現「角色等級不能超過修為」「到修為上限」這兩種說法
- ✔ 〔原始碼〕夥伴練滿：卡片註記與按＋星輝的提示都改成講結果；練滿的人照舊沒有＋星輝鈕
- ✔ 〔混合〕11/16 開發者「要怎麼升級？」→ 選單「寫還差幾點＋去哪裡賺」：最上面寫還差幾點；有夥伴練滿時多一行去哪裡賺修為＋去下一盤

### test-pty-events-1116.js

- ✔ 〔待分類〕〔行為〕07j 七星來訪：還沒加入的不來串門子；加入後才會被挑到；做完請託回來道謝也要已加入
- ✔ 〔待分類〕〔行為〕07t 插曲：1 吵架組兩位都要加入、3 旁觀者只挑已加入、4 茶話會不到兩位不觸發、5 大掃除闖禍的人要已加入
- ✔ 〔待分類〕〔行為〕07w4 ph4Who：渡口主人還沒加入就不站出來（回空字串）
- ✔ 〔待分類〕〔行為〕07q-buddy：驛站飛書只寄已加入的人的信、心結要已加入、七星獻策沒加入就退回史實軍師、闖禍解題頁擋還沒加入的
- ✔ 〔待分類〕〔行為〕07f shipSay：還沒加入的人說的句子濾掉，前一句濾光就換說書人；船艙第 2 題說書人不提還沒加入的小梅
- ✔ 〔待分類〕〔原始碼〕07f 渡口小卡、棋話一頁、學會了那句：主人沒加入就改說書人或不畫；下船開場白與「選雲河七星開新旅程」那行沒動
- ✔ 〔待分類〕〔行為〕06 園子七星打氣、07m2 驛站七星客人、07q2 合作殘譜：只挑／只列已加入的
- ✔ 〔待分類〕〔行為〕07bh 黑洞台詞、07bhtl 練習賽旁白：說話的人沒加入就換人（首頁小人或齊轍）

### test-pty-hint-wait-1117.js

- ✔ 〔待分類〕〔純判斷〕ptyHintOk：首頁、星槎主畫面、沒有東西蓋著才可以跳
- ✔ 〔待分類〕〔重現〕人在西市櫃坊（卡片開著）：等多久都不跳；關了卡片但還在西市也不跳；回到首頁才跳
- ✔ 〔待分類〕〔照舊〕在首頁拿到修為：.modal 開著先等（最多 20 次），沒有就馬上跳
- ✔ 〔待分類〕〔對照〕拿掉修補（舊 ptyHintLater 只看 .modal）：在櫃坊照樣跳出來
- ✔ 〔待分類〕〔接線〕ptyHintShow 照舊（說書人那張、去星槎／之後再說），ptyHintCheck 照舊呼叫 ptyHintLater

### test-pty-join-1117.js

- ✔ 〔待分類〕〔第 12 項〕殘局「完美解開」結算卡開著：80 次（約 2 分鐘）內過場不播、加入卡不出；玩家關掉卡片才播
- ✔ 〔待分類〕〔第 12 項〕結算卡開著超過 80 次：不播在卡片上，記進 ptyJoinPend；卡片還開著補播也不播，關掉後 ptyJoinFlush 才補播過場和加入卡
- ✔ 〔待分類〕〔第 12 項〕等的時候換了頁：不在新頁上播過場、出加入卡，改記進 ptyJoinPend
- ✔ 〔待分類〕〔第 12 項〕沒有過場的站：加入卡也等結算卡關掉；沒有卡片時照舊 2.5 秒出
- ✔ 〔待分類〕〔第 13 項〕每張至少 3.5 秒（字幕淡入後還留 3 秒以上）；點畫面提前換下一張；「略過」整段跳過
- ✔ 〔待分類〕〔第 15 項〕加入卡按「設為隨行」（11/18 由「帶她出門」改名）：換成她隨行，並且 toast「🚶 駱躍梅現在跟著你」；按「好」不換、不說
- ✔ 〔待分類〕〔第 15 項〕英文：07i18n 句型把「（名字）陪你走了」翻成「… is traveling with you now」，七位都翻得出名字

### test-pty-stale-join-1205.js

- ✔ 〔行為〕開發者情境：新旅程停在漢朝、沒解 xs-han-0，存檔留著上一趟的加入卡 → 回到安全頁補播時不播過場、不出「駱躍梅加入了！」、小梅沒加入、那筆丟掉
- ✔ 〔行為〕直接叫 ptyJoinCard 也一樣：沒加入的人不出卡；已加入、加入卡看過的人不重出
- ✔ 〔行為〕正常的延後補播照舊：解開 xs-han-0 後換頁 → 記進佇列 → 安全頁補播一次過場和加入卡，之後不再出
- ✔ 〔行為〕佇列裡一筆假的、一筆真的：跳過假的，只補播真的那位
- ✔ 〔行為〕開新旅程（ptyFresh）清掉還沒補播的加入卡
- ✔ 〔原始碼〕ptyJoinPend 跟著存檔格走：JOURNEY_KEYS 有 m_ptyJoinPend（另一行 push，不動清單字面）
- ✔ 〔行為〕改壞驗證：三處修正各自拿掉，至少一項上面的情境要失敗

### test-pty-statbar-1116.js

- ✔ 〔行為〕〔行為〕四條：體力、靈力、攻擊力、防禦力；數字照新規則、照這位自己的等級
- ✔ 〔行為〕〔行為〕體力條長＝÷ 同等級七種棋子裡最高的：帥最長、兵最短；靈力條隨等級變長，Lv100 滿格
- ✔ 〔原始碼〕樣式：細線分隔、朱紅體力、靛藍靈力、琥珀金攻擊、松石綠防禦；舊的三格樣式留給沒有新規則時的備援

### test-pty-stats-1116.js

- ✔ 〔行為〕〔行為〕每位一排三格：靈力上限、攻擊力、防禦力，照這位自己的等級算；體力不再每位各寫各的（全隊一個數，寫在卡冊最上面）
- ✔ 〔行為〕〔行為〕卡片：已加入的有三格與可以點的「招式 n／N」；還沒加入的沒有；招式數照這位的等級
- ✔ 〔行為〕〔行為〕練滿的又正陪你走：按鈕都不用出現，不留一條空的按鈕列；其他人照舊（11/16 取消隊長：每張卡最多兩顆＝＋星輝、帶他出門，沒有「隊長」標籤與「設為隊長」）
- ✔ 〔行為〕〔行為〕卡冊最上面一列天賦：寫明全隊共用、已點亮幾個；沒有天賦樹可以開時不畫
- ✔ 〔行為〕〔行為〕招式清單：標題是這位的名字；學會的排前面寫耗幾靈，還沒學會的寫幾級學會；有一顆回卡冊
- ✔ 〔原始碼〕接線：卡冊畫天賦列；點招式開清單、點天賦開天賦樹；天賦樹的返回鈕照從哪裡進來的寫
- ✔ 〔行為〕〔行為〕卡冊最上面一列全隊體力：就是人間體力的上限、也是進黑洞開局的體力（07dgl dglMx），不能點；沒有黑洞模組時不畫
- ✔ 〔行為〕〔行為〕11/17 開發者：角色卡的條改成星輝條——這一級加了多少、還差多少升級；練滿時照實際寫還能加多少或等修為升級

### test-pv-stepper.js

- ✔ 〔行為〕真的題目：後續 8 步全部推得出來，每一步都是合法走法
- ✔ 〔行為〕題庫裡有後續的題目，後續大多推得完（抽 200 題）
- ✔ 〔行為〕後續中間有一步找不到，就停在那裡，不亂接後面
- ✔ 〔混合〕點後續的第幾個著法＝跳到第幾步（只算「Pikafish 的後續」那一行）
- ✔ 〔原始碼〕四個地方都接上逐步播放
- ✔ 〔原始碼〕點後續著法時先交給逐步播放，不在當前局面亂找同名走法

### test-pvp-faceoff-1121.js

- ✔ 〔待分類〕同桌對弈預設不自動轉向（沒存過設定時為 false）
- ✔ 〔待分類〕轉向判斷：遠端座位照座位、同桌只有打開自動轉向才跟著輪到的一方
- ✔ 〔待分類〕設定裡仍可打開自動轉向，⇅ 手動翻轉仍在

### test-pvp-noundo-1212.js

- ✔ 〔行為〕線上分支的 /pvp/undo 不送悔棋，回「線上對戰不能悔棋」；終局照舊先回「這局已經結束，不能悔棋」
- ✔ 〔行為〕同桌對弈（V）的 /pvp/undo 沒被動到：照舊能悔棋
- ✔ 〔行為〕英文有翻譯；改壞驗證：套回舊寫法就判錯

### test-qixing.js

- ✔ 〔行為〕七顆紅子：兵種剛好帥仕相傌俥炮兵各一，位置不重疊
- ✔ 〔行為〕每顆都在棋盤交叉點上（直線 1～9、橫線 1～10 的整數），畫的位置跟棋盤線同一組座標
- ✔ 〔行為〕每顆都是該兵種從開局原位走得到的合法位置（仕只能在四1、六1、五2、四3、六3；兵沒過河只能在一三五七九路的 4、5 排）
- ✔ 〔行為〕11/12 開發者決定的擺法：天樞→搖光＝俥九1、相九3、傌七4、帥六3、仕四3、炮三3、兵一4（紅方視角路數＝10−c）；旅伴跟著自己的子
- ✔ 〔行為〕形狀跟北斗真實星位同形（不鏡像）：殘差小、左右翻過來明顯變差、星序倒過來也變差
- ✔ 〔行為〕金線一筆畫：斗（天樞→天璇→天璣→天權→天樞）是凸四邊形不打結，斗柄從天權接出、往斗外面走

### test-quick-after-ranked-1216.js

- ✔ 〔行為〕晉級賽下完：首頁快速對局、快速對局選單「再來一盤」都開出剛才那一段的強度，不是第 1 級
- ✔ 〔行為〕對照：上一盤是練功房第 9 級，照舊沿用第 9 級

### test-quiz-check-exit.js

- ✔ 〔行為〕第 16 題（g638fd556）題目合理：紅方被將軍、只有相和俥能解將，正解在合法步裡
- ✔ 〔原始碼〕畫面維持原樣（不加將軍提示）；換題時先清掉上一題的合法步
- ✔ 〔混合〕出口：只有「有沒有場景圖」改變時才重新整理（一般頁面不會閃）
- ✔ 〔原始碼〕#view 換內容時觸發、換網址時重設

### test-quiz-dedup-1128.js

- ✔ 〔行為〕實際題庫：去掉 4 題重複（q4、q10、q80、q103），留下題號小的；去完沒有任何重複
- ✔ 〔行為〕去重的鍵是盤面＋輪走方＋答案：輪走方或答案不同就不算重複
- ✔ 〔行為〕測驗開始和接續上次都會先去重（cal 只做一次）
- ✔ 〔行為〕入口說明跟實際題數一致：程式至少 8 題、最多 20 題，入口寫「約 8～20 題」，不再寫「每級 2 題」

### test-r11-1117.js

- ✔ 〔待分類〕〔N11-1〕打完 → ↻ 再打一次 → 再打完：第二盤也出結果視窗、也記進存檔 gsv（A1 勝場 2）
- ✔ 〔待分類〕〔N11-1〕原因：舊的鍵（結果＋步數）兩盤一模一樣，新的鍵帶 id 就分得開
- ✔ 〔待分類〕〔N11-1〕08b 四個地方都用 cgResKey，沒有留舊的鍵
- ✔ 〔待分類〕〔模擬器 A〕全新玩家（沒旅程、沒練習紀錄）重新載入、xqTitleShown 還在：照樣出開頭畫面（stqBoot 接手進新手練習）
- ✔ 〔待分類〕〔模擬器 A〕不是全新玩家：照舊略過（有旅程、練習做過、看得出玩過、網址帶頁面）
- ✔ 〔待分類〕〔模擬器 A〕接線：stqFresh 跟 stqBoot 判斷同一套（沒旅程、沒 stq、stqOldOf 為假）；02-shell 的 go() 沒動
- ✔ 〔待分類〕〔模擬器 B，11/18 改〕網頁版也不在點擊當下 speak 暖機了（只取語音清單；第一次朗讀排到空檔，見 test-r32-1118.js）
- ✔ 〔待分類〕〔模擬器 B〕原生 App（XQ_NATIVE 或 UA 帶 XQQianqiuApp/）：點擊時不呼叫 speechSynthesis.speak
- ✔ 〔待分類〕〔模擬器 B〕原始碼：點擊解鎖照舊叫 primeVoice（網頁版不變）；真的要報「吃」「將軍」才 speak（sayCall 沒加原生限制）

### test-r17-qa.js

- ✔ 〔待分類〕device-fit rulesBoth：同一格同時算舊規則與新規則，r1／r2／r3 各自歸因
- ✔ 〔待分類〕normKey：數字、尺寸不影響比對（同一個問題換了座標還是同一項）
- ✔ 〔待分類〕layout-compare diffIssues：多重集合比對（同 key 兩個、只修一個＝修 1、留 1）
- ✔ 〔待分類〕layout-compare：相鄰兩版分成實際修正／新出現／仍未修，排除誤報另算
- ✔ 〔待分類〕flow-regress：介面字有中文就算沒翻；結束碼全過才 0
- ✔ 〔待分類〕perf-bench：幀時間統計、長任務、中位數、前後比較的雜訊判斷

### test-r18-1117.js

- ✔ 〔待分類〕D P2-3：開關（input）的 aria-label 會翻成英文；值不動；標了 data-noi18n 的照舊；「收起畫軸」有英文
- ﹣ 略過 〔待分類〕D P2-1：開場、選格、存檔讀檔畫面的字都翻得出（組合字串用 pat）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕D P2-2：開場名言出處全部翻得出；大廳安全須知最後一句整句有英文（內建字典，換圖示之前就換好）
- ﹣ 略過 〔待分類〕D P3-2：大廳「📜 名冊 N」每個數字都翻成 Roster N（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕D P3-1：英文時設定分頁縮字不切、清單小字可以換行（只在 html[lang=en]）
- ✔ 〔待分類〕D P3-3：使用中那一格的摘要照當下算（修為、故事、遊玩時間），存檔時間照舊；沒有旅程時不動
- ✔ 〔待分類〕B：刪除確認、隱私卡片的「換手機」不再靠 📱 圖示（字是完整的），英文跟著改
- ✔ 〔待分類〕點擊區 CSS：設定分頁、開關、開關列、說明文件鈕、怎麼判、檢查更新、城市選單、收起畫軸、文牒、存檔鈕、規則、＋星輝、平面棋盤、鏡頭鈕
- ✔ 〔待分類〕點擊區：設定房間、線上大廳的場景標籤（.shp-spot）外框小，但 07z spotHit＋r07Solve 撐出 ≥44×44、不互疊
- ✔ 〔待分類〕點擊區：設定房間圖上的小東西（棋盒、腳踏、香几、燈檠、琴桌）撐到 44；讀螢幕用的隱形按鈕也是 44
- ✔ 〔待分類〕E-5：青銅匭三個口＋兵印各 44×44、互不重疊、都碰得到自己（393／375／430 寬）
- ✔ 〔待分類〕E-4／E-5：類型籤上下間距＝44−籤高、每張 44 高不互疊、整排在延恩上面、超出畫面就往左推回來
- ✔ 〔待分類〕E-2：原生版文件只開白名單（tour、family、privacy、credits、rules、support）；rules.md 連到 architecture 只留字；網頁版照舊
- ✔ 〔待分類〕E-6：原生版「關於」不寫整包下載大小，網頁版照舊
- ✔ 〔待分類〕E-7：iOS 原生 App 的電腦棋手失敗提示不說「iOS 太舊」、不顯示 WebView 版本；Android 照舊
- ✔ 〔待分類〕E-3：privacy.md、family.md 原生版看不到瀏覽器／GitHub Pages／開發者模式的寫法；網頁版照舊；兩份一致
- ﹣ 略過 〔待分類〕E-1：審查備註照實際畫面（沒有底部分頁列、🗺 地圖、新手練習），Notes 不超過 4000 字（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））

### test-r19-1117.js

- ✔ 〔待分類〕D P2-1：關於卡片每列第一個 .muted 是藏起來、不翻不轉簡的中文鍵；英文介面文牒頁照樣拿得到版本和開發者
- ﹣ 略過 〔待分類〕D P2-2：開場電影字幕（OP_FILM1／2、分頁版、標題、序局提示）、序局視窗的操作說明全部翻得出（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕D P2-2：英文字幕可以換行（字級照中文字數算、原本不換行）；只在 html[lang=en]
- ✔ 〔待分類〕D P2-3：svg 本身的 aria-label 翻成英文（棋盤預覽），裡面的棋子字、子元素不動；繁中不動
- ﹣ 略過 〔待分類〕D P2-3：省電模式、四顆靜音鈕的 aria-label 有英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕D P2-4：我的角色牆上的東西（名稱＋會變的數字）、快速對局視角鈕、古戰場的 aria-label 都翻得出（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕D P2-4：頂欄 🏠 標 data-home，籤筒、出口改用 [data-home] 藏；I18N_AGUARD 不再保留回首頁
- ﹣ 略過 〔待分類〕D P2-4：主要頁面的 aria-label／title 純文字值，英文介面都翻得出（07i18n 外掛字典合起來掃）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕Q3：古戰場橫式（812×375、844×390、667×375）用右側抽屜；直式照舊從下面升起
- ✔ 〔待分類〕E19-1：原生版白名單外的 [data-xqdoc] 全站藏起來；英文介面說明、各級怎麼下、音效設計各自也不畫
- ✔ 〔待分類〕E19-2：隱私、家長文件用 app-only 補 Game Center、每日提醒、小工具、兒童模式不回報；兩份一致；網頁版看不到
- ﹣ 略過 〔待分類〕E19-2／E19-3：審查備註 Native 段寫 Game Center、每日提醒、今日茶單的位置；設定標籤點兩下、對局中換頁確認；Notes 在 4000 字內（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕E19-4：青銅匭三個口在 393 寬都在畫面內、各自至少 44×44、互不重疊（有兵印、兵印量不到都一樣）
- ﹣ 略過 〔待分類〕E19-5：每日同題題頭（編號、一口／一盞／一壺、再解一次／補玩）和古譜出處（書名＋局號）都翻成英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））

### test-r20-1117.js

- ✔ 〔待分類〕冷開 #/coop：COOP_DESK_ON 還沒初始化時路由不丟錯，整支程式跑完後重排一次就開得起來
- ✔ 〔待分類〕#/coop 不是初始化順序的錯照樣丟出來，不會吞掉真的 bug

### test-r20-dbe-1117.js

- ✔ 〔待分類〕D N2：第二段電影的上方字幕 .fm-cap 英文可以換行；D N3：減少動態版的整句標題有英文
- ✔ 〔待分類〕D N4：I18N_AGUARD 清空；頂欄按鈕標 data-lb、動作列標 data-act，別的模組改用 data-* 找
- ✔ 〔待分類〕D N4：棋盤群組名英文；axm 組出來的名字在英文介面分段翻
- ﹣ 略過 〔待分類〕D N4：測試員 D 畫面掃描抓到的動態 aria-label，英文都翻得出（名字、古譜題名照原文的除外）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕D N5（P1）：#/terms 棋規碑「玩法」英文介面整段英文，七種棋子都有「看走法」鈕；中文原樣
- ﹣ 略過 〔待分類〕D N5：codex、guess、coop、arena、xiaohan、weekly、返回鈕、大廳取名、today 的介面文字有英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕D N5：#/hw 卡片英文跟每日同題一致（"書名" No. 局號），子項目橫排不再一項一行
- ✔ 〔待分類〕D N6／E N20-3：「再點一次，直接進去」泡泡夾在看得到的範圍裡（左右各留 8px，英文換字後再夾一次）
- ✔ 〔待分類〕D N6：電腦房段位牌英文可換行、星槎「🌀 立體」推回畫面內、3D 小人大小有名字、英文的全形斜線換半形
- ✔ 〔待分類〕B N20-1（P1）：畫面矮（≤500）時通用 .modal 可以捲、從上面排、放得下照樣置中；直式、iPad 不受影響
- ✔ 〔待分類〕B N20-2／N20-5／N20-7：古戰場寬但矮的橫式也限圖高；直式拉把點擊區 44；橫式抽屜開著藏小帥
- ﹣ 略過 〔待分類〕B N20-3／N20-4：卡冊 Lv 100 寫「已滿級」不寫分數；＋星輝、陪你走按鈕 44 高（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕B N20-6：星門圍城第一次破關的結算分開標首勝獎勵（成長列另含闖關星）；獎勵邏輯不動（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕E N20-1：🗺 總覽英文區域標籤改橫排；搜尋提示、你現在在、對局警告、總覽入口、未開放入口有英文
- ﹣ 略過 〔待分類〕E N20-2／N20-6：審查備註照實際行為寫（點一下就走過去、選了目的地才問、取名視窗）；CRLF 算也 ≤4000（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕E N20-6：第一次取名視窗照玩家登記的設定寫（原生版預設關）；網頁版原文
- ✔ 〔待分類〕E N20-7：大師對局出處英文＝年份＋英文賽事名（翻不出寫 Grandmaster game）；中文照舊
- ✔ 〔待分類〕E N20-8：privacy.md、family.md 最後核對日期兩份一致，跟 privacy.html 的最後更新同一天（11/17 那句只在 App 版）
- ✔ 〔待分類〕E N20-9：兵印的點選範圍比 44 多撐 1px（換成整數像素後也有 44×44）

### test-r21-1117.js

- ✔ 〔待分類〕76：⋯ 選單點了換頁的項目，先等卡片那筆紀錄退完（popstate）才做；沒有卡片紀錄照舊馬上做
- ✔ 〔待分類〕79：3D 切換鈕從 ⋯ 選單按也換名稱（aria-label、data-lb 一起換）
- ﹣ 略過 〔待分類〕77：組起來的讀螢幕名稱分段翻（翻不出的局名留原文，旁邊是中文用「，」）；canvas 的 aria 也翻；字典晚到時重算 axm 名字（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕77：11b axmEn 分段時，翻不出的段旁邊照舊用「，」
- ﹣ 略過 〔待分類〕78：#/pos 擺局頁說明整句有英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕71：意見回饋頁補滿高度時最多放大到左右各裁 3.3%，招諫口（圖寬約 96%）留在畫面內
- ✔ 〔待分類〕73：英文總覽的橫排標籤蓋住底圖的直書紙條；You are here 冒號後有空格；75：拉把 z-index
- ﹣ 略過 〔待分類〕74：合作殘譜英文：說明、7 題目標、殘篇閣標題（🧩 換成圖之後）；粗體後面接的字前面有空格（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕79：英文介面新產生的預設名字 Player XXXX（中文照舊棋友 XXXX）
- ✔ 〔待分類〕79：codex「已收 N 個」、棋規碑英文排版（看走法放到說明下面）、消寒圖 SVG 的一九～九九、大廳出口照英文寬度再推

### test-r22-1117.js

- ﹣ 略過 〔待分類〕S7：錯棋重練每一題的提示行（前面有「🔁 第 N 步：」）整行英文；棋評用語（妙著、正著、穩著、緩著、失著、敗著）都有英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕S5／S6／R22-3：合作殘譜說明、殘篇閣說明、目標視窗的操作說明，英文介面整段英文（不黏字、沒有全形句點）；中文照舊
- ﹣ 略過 〔待分類〕S5／R22-3：殘篇閣 AI 按鈕、7 題開場泡泡有英文；R22-5 擂主卡主按鈕和擂台提示（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕S1：#/theme 清單的說明列（說明・N 題・正確率 N%）英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕S3／R22-2：英文總覽標籤自己就是一塊招牌，至少跟紙條一樣寬一樣高、字換行置中；不再另外畫直條
- ✔ 〔待分類〕S2：英文大廳出口標籤可以換行、字小一點，整段留在按鈕裡
- ✔ 〔待分類〕S4：頂欄按鈕的 data-lb 一換，「⋯」的讀螢幕名稱當場跟著換
- ✔ 〔待分類〕R22-4：青銅匭三個口各多撐 1px（375×812 換成整數像素後也有 44）
- ✔ 〔待分類〕N22-1：⋯ 選單的項目一定等卡片那筆退完（popstate）才做；history.back 延後 0／300／600／900／2000ms 都成功，不靠計時
- ✔ 〔待分類〕N22-2：選單項目做完（#/pvp 切 3D）當場重寫「⋯」的讀螢幕名稱；N22-3 星門圍城對局中那顆照實際效果叫（其他對局不變）

### test-r23-1117.js

- ✔ 〔待分類〕T1：錯棋重練評分後的每一種組合（👍／❌ 兩種 × 第幾次 × 沒提示／再錯一次／提示一～三 × 棋評 × 棋子），英文介面整句英文
- ﹣ 略過 〔待分類〕T1：錯棋重練其他幾句（開頭那行、評分中、練會了）中文樣板英文介面都翻得出；中文版的「・再錯一次就給提示」也有句型（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕T2：電腦棋手出問題時狀態列的三種訊息、src/local.js 其他給玩家看的訊息，英文介面翻得出（放進 DOM 的字只補字典、不改 src）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕T3：棋盤格讀螢幕名稱的後綴（已選取、預定落點、可以吃、可以走到這裡、被將軍、剛走到這裡）英文介面直接英文；11b 找選中格子兩種都認
- ✔ 〔待分類〕T4：星門圍城開局時「⋯」的名稱也照 gsvParkLb（建立後再對兩次，gsvViewUi 每次通知重寫）
- ﹣ 略過 〔待分類〕T5：擂台 3D 入場過場的兩行字（park3d.js 放進 DOM 的）英文介面翻得出，不用改 src（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕R23-1：「⋯」同一項在 popstate 回來前被觸發兩次（同一瞬間、popstate 前後各一次）只退一次、只做一次
- ﹣ 略過 〔待分類〕R23-2：系統給的預設名字「棋友＋4 碼」（net.js、舊版預設名）英文介面顯示 Player ＋4 碼；玩家自己取的名字不動；不改 src/net.js（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕N23-1：「切到 3D 星盤／回平面棋盤」內建字典就翻得出（外掛字典還沒載到也行），「⋯」的讀螢幕名稱組出來也是英文
- ✔ 〔待分類〕N23-2：星門圍城開局（gsvTick fresh）一掛上 gsv-on 就通知「⋯」重寫名稱
- ✔ 〔待分類〕N23-3：星門圍城切 3D 只影響這一局——記下原本的 park3d，切回平面、離開星門圍城、下次開 App（不在對局頁）時還原；玩家自己開的 3D 不動
- ✔ 〔待分類〕B 備註：「⋯」連點兩下，第二下落在剛開的卡片暗幕上不會把卡片關掉（暗幕出現 0.35 秒內點了不關）

### test-r24-1117.js

- ﹣ 略過 〔待分類〕U1：斷網提示、說明視窗英文（冒號後有空格）；頂欄離線牌疊在時辰鐘上面、窄螢幕英文只留 📴（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕U2：評語泡泡「⚠ 這手讓對方下一手可以吃你的…（著法）。」整句英文、著法 WXF；結算「先看這一步」英文整句（不黏字）、按鈕 View ›；分析中提示（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕U3：開局名橫幅小標（開局／應對、紅方／黑方印）英文；英文開局名縮字可換行
- ﹣ 略過 〔待分類〕U4：讀螢幕播報區的固定句（載入中／完成、象棋引擎、靜音切換、棋鐘提醒）英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕U5：「正在對戰」從 I18N_GUARD 拿掉、內建字典有英文；02-shell 那一區標 data-sec，07x3 名冊照標記找
- ✔ 〔待分類〕U6：名冊頁英文標籤、書頁、紅名帖可以換行；回天井的標籤靠右對齊
- ✔ 〔待分類〕E 觀察 97：等 popstate 超過 1.5 秒先解除鎖定、不做選單項目；popstate 真的來了才做；解鎖後按了別項，舊的取消（只做新的那項）

### test-r25-1117.js

- ✔ 〔待分類〕V3：系統給的預設名字（棋友／Player＋4 碼，大小寫都算）一律不被名字檢查擋，4 碼全是數字也一樣；自由名字照舊檢查
- ﹣ 略過 〔待分類〕V1：結算視窗的分析中（📈 正在評這盤、還有 N 步在分析、還有 N 步還沒分析完）英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕V2：讀螢幕換頁播報、本頁地圖、按 W／S 的說明，英文介面都是英文；中文照舊
- ✔ 〔待分類〕V4／V5／R25-3／R25-4／R25-5：名冊紅名帖不換行、窄螢幕英文標題不在字中間斷、離線牌窄螢幕中英都縮成 📴、英文殘篇閣橫幅留在右邊
- ✔ 〔待分類〕R25-1：斷網時大廳、千秋盃、觀戰、殘篇閣要連線的入口一按就跳離線說明；找對手中途斷網就取消並說明
- ✔ 〔待分類〕R25-2：popstate 晚到 2～3 秒、中間解鎖後又按了別的項目：不再退第二次，等晚到的那一筆，落到一般頁面才只做新的那一項
- ﹣ 略過 〔待分類〕系統稱號（07x4 LBS_PLACE×LBS_ROLE，576 種）英文介面顯示成「地名 角色」；24 個角色英文不重複；傳出去的名字（07x4 原始碼）不變（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕N25-3：棋譜頁、#/db 的對局標題「紅方 對 黑方」英文（你、石桌往事・、Pikafish 第 N 級、積分挑戰、獎勵都翻；玩家自取的名字照原文）；N25-4 只剩 1 步用單數（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））

### test-r26-1117.js

- ✔ 〔待分類〕W1：重現 1604 的退步——舊規則 max-height:2.35em（border-box 含底下 36px）把頂欄壓成 52px、鐘在 -9～47（跟測試員 D 量的一樣）
- ✔ 〔待分類〕W1：375／393／430／320 × 中英 × 連線斷網：頂欄高、鐘範圍、標題範圍——鐘完整、標題不跟時辰字疊、都在頂欄裡
- ✔ 〔待分類〕W1：英文窄螢幕標題規則——仍不在字中間斷（V5 保留）、有鐘時的上限選擇器比一般規則強；繁中不受影響
- ﹣ 略過 〔待分類〕W2：關鍵一步解說英文版（34 個真實局面）——每一行都是英文、著法 WXF、評等用現有六個英文詞；有分析中的那行也翻（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕W2：「為什麼不好」（05-settings mflWhy）每一種句型 × 每一種棋子都翻得出（棋子名英文、著法 WXF），外掛字典的 p 型（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕W2：一般步的評語（gradeNote、⚠ 後果、建議走法、實際走的箭頭）英文時一行一行翻；評等說明泡泡（tmxPlainEn）英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕W2：中文照舊——mkNote、tmxPlain、記譜提示泡泡的中文原文沒動；英文分支只在 i18nLang()=="en" 時走（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕N26-3：popstate 晚到 2～5 秒、中間再開選單按別項——只退一次、只做新的那項（R25-2 保留）
- ✔ 〔待分類〕N26-3：popstate 永遠不來——1.5 秒解鎖；再按別項不會永遠等：第一筆送出 6 秒後當它丟了、重送一次，退回到了就做（1514 的「能再用」）
- ✔ 〔待分類〕N26-2：斷網時 390 寬擂台頁名放得下——中文「朝代擂台」縮字、英文「Dynasty Arena」縮字＋返回鈕只留 ‹；連線時什麼都不動
- ✔ 〔待分類〕R26-2：退上一頁漏掉後，玩家自己換頁——排隊中的選單項目不做、「還有一筆在路上」清掉、6 秒也不重送；新頁面的選單照常
- ✔ 〔待分類〕R26-4：找對手中途斷網——不管連線模組或大廳重畫先把找對手收掉，「網路斷了，已取消找對手」都會出現、而且只說一次、在一般提示之後
- ✔ 〔待分類〕R26-3：斷網時千秋盃茶樓的「英雄帖」直接跳離線說明（跟其他要連線的入口一樣）；有網路照常開面板
- ✔ 〔待分類〕R26-5：離線牌窄螢幕縮成 📴 的規則在 07w8 載入時就插進頁面（不等時辰鐘）；中英都一樣

### test-r27-1117.js

- ✔ 〔待分類〕R27-1：找對手中途斷網——不管誰先把找對手收掉（連線先斷、people 先到、大廳重畫、按取消），「已取消找對手」都出現、只一次、排在一般提示後面
- ✔ 〔待分類〕R27-2／X2：窄螢幕有時辰鐘的頁，📴 牌貼頂（不落在時辰字那兩行）；英文 360 寬以下牌子放到星晷上方左上角，標題拿回寬度
- ✔ 〔待分類〕X3：#/lobby 這種標題不顯示的頁（clk-nt），英文標題只排一行，頂欄跟中文一樣高
- ✔ 〔待分類〕X4：放得下就不縮（390 寬斷網 Dynasty Arena 維持 16px）；320 寬連線放不下照實際寬度縮、短頁名返回鈕只留 ‹；長句子連線時不動返回鈕；寬螢幕連線不動
- ﹣ 略過 〔待分類〕X4：英文頁名「Dynasty Arena」大寫（專有名詞，跟「How does the Dynasty Arena work?」一致）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕X1：英文檢討頁逐步看棋的狀態列整句英文——著法 WXF、評等半形方括號、局面句英文；可以換行不截斷；中文照舊（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕N27-1：標題裡有按鈕／分頁鈕（挑戰電腦 .cpu-seg）不限高——照 CSS 算鈕實際露出的高度：320／375／393／430 寬、中英都是完整 44px（斷網只影響寬度、不影響高度；畫面上實際能點的高度仍請瀏覽器複驗）
- ✔ 〔待分類〕N27-2：挑戰電腦的兩顆分頁鈕放不下就拿掉小圖示、縮字（12px，再不行 11px 換行）；標題字和返回鈕不動；放得下不縮

### test-r28-1117.js

- ✔ 〔待分類〕Y5：入夜後首頁月亮熱區的 aria-label／title 英文（「Moon: hear a poem from the ages」、某一朝「Moon: hear a Tang poem」）；中文照舊
- ﹣ 略過 〔待分類〕Y1：自由走棋（推演）的著法紀錄英文：「1. Red C8.5 [Attacks Soldier] Best」——方別、戰術標籤全套、評語、WXF；推演來源也英文（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕Y4：英文換季小籤「Winter is here」（四季），古詩文和出處英文；《論語》用 Legge 譯本、標 Analects；中文照舊
- ✔ 〔待分類〕Y2：返回鈕的字（英文 ‹Back to Ferry）晚換上去時也重算標題寬度（斷網時照樣縮成只留 ‹）
- ✔ 〔待分類〕Y3／R28-1：有時辰鐘的頁，縮小的離線牌可點範圍撐到 44×44（往上長、不蓋到時辰字和星晷）；320 寬英文頂欄多一條給牌子，不再壓到星晷外圈
- ✔ 〔待分類〕R28-2：360 寬以下標題是分頁鈕的頁（挑戰電腦）不放離線牌，分頁鈕拿回寬度；其他頁照常有牌子
- ✔ 〔待分類〕N28-1：首頁開著跨過入夜／天亮——每分鐘問 sw7HomeWx，變了就把中間那張和長卷兩屏都載好再一起換（不閃白）；載不到留原圖；沒變不動
- ✔ 〔待分類〕N28-2：原本只看深色主題的六頁都有夜版圖，改成也照實際日落（xqNight）；深色主題照舊
- ✔ 〔待分類〕N28-5：360 寬以下英文有時辰鐘的頁，標題一行在最上面（整條寬度），星晷、時辰字在下面；連線、斷網都不疊；標題寬度放得下 Xiangqi Qianqiu

### test-r29b-1117.js

- ✔ 〔待分類〕N29-1：挑戰電腦的灰色悔棋不用 disabled（點得到），灰色＋aria-disabled；晉級賽、練功房點了一律說明不能悔棋（走沒走過都一樣）；錯棋重練沒走棋說明還沒有可以悔的、走過一步照原本悔棋
- ✔ 〔待分類〕N29-2：卡冊沒遇到的夥伴：淺色底在外層 .pty-sil，濾鏡只壓人物圖（看得出人形，不再整格灰）
- ✔ 〔待分類〕N29-3：序幕卡回開頭畫面再「▶ 繼續」：開場途中不先 goHome（history.go 晚一步會把網址換回首頁）；序幕卡一定等到在星槎頁才出
- ✔ 〔待分類〕N29-4：「新地點開放」過場照季節選圖（觀星臺 gxtSrc、西市 xsmSrc），載不到退回原圖；觀星臺開局過場（07gxd gate）也照季節
- ✔ 〔待分類〕N29-5：練習頁頂欄 430 寬以下一行：任務燈 22px、「我會下棋」可在鈕裡換行；390 寬中英文都放得下「⋯」
- ✔ 〔待分類〕N29-6：冷開會出開頭畫面時，同一段 script 先蓋同色底幕（首頁不閃），saveBoot 跑完下一格拿掉；不改 m.html
- ✔ 〔待分類〕N29-7：聽雨茶坊的小帥只站暗棋桌前那塊地面（四塊透明禁區 data-bot-avoid，不攔點選）；窗、櫃台茶壺、左邊桌凳都在禁區

### test-r29d-1117.js

- ﹣ 略過 〔待分類〕Y1（P1）：序幕卡（降落後「齊轍登船」那張）英文介面三段都是英文；七位角色、經典和各朝代都一樣；按鈕「入局」＝Enter the game（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕Y1：整條開場路線（開頭畫面、電影字幕、邀局卡、序局、星盤暫合、第 2 段電影、降落、序幕、練習六課、畢業、降落後的回家任務）英文介面沒有中文殘留（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕Y3：開頭畫面的小連結（📱 從舊手機搬資料、📂 讀入存檔檔案）在內建字典，外掛字典還沒到也翻得出
- ﹣ 略過 〔待分類〕Y4、Y5、Y13、Y14、Z5：3D 鈕讀螢幕名稱、太虛星尊台詞、修為小籤、羈絆冊說明、場景圖 alt、晉級等級卡（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕Y6：「關於與開源授權」英文介面整頁英文、粗體前後有空格；中文版「會送出去的」照現在實際寫
- ✔ 〔待分類〕Y7：英文介面打開說明文件，標題下面先說明只有中文；開發用字再多濾掉 m.css:行號、真人測試、m.html：、〔原始碼〕
- ✔ 〔待分類〕Y8：問小帥英文介面——標題、說明、輸入框提示是英文；英文問題不查中文百科，直接說還不會回答
- ﹣ 略過 〔待分類〕Y9：練功房英文——說明、分組小字（不再 No. 1-Lv 4）、練習卡片、名牌和開始鈕的讀螢幕名稱（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕Y12：驛路文牒「產生轉移碼」跟設定頁一樣先確認——兩個入口都叫全域的 xfSend（被 07x4 包了確認），之後沒有模組再換掉它
- ✔ 〔待分類〕Z4：讀螢幕名稱用 axmTxt：每段文字之間補空格，不再「ContinueChariot」
- ✔ 〔待分類〕Z6：時辰鐘英文讀螢幕名稱不靠字典也是英文（剛開機外掛字典還沒到）
- ✔ 〔待分類〕Z1～Z3：320 寬開頭畫面引文、英文頂欄返回鈕只留「‹」、檢討頁狀態可以換行

### test-r29e-1117.js

- ✔ 〔待分類〕R29-1：文牒「隱私說明 ›」「檢查更新」換成上下兩行時，兩顆的透明熱區不重疊、各 44 高；同一行時照舊各 44 高
- ✔ 〔待分類〕R29-2：純淨畫面讓開左右安全區的規則都在（棋盤靠 #view 的 env 左右留白、#fcmBar 從 env 右緣算）；E 量到的 x＝427／460 是重新整理後模擬安全區沒了（對照：同一頁一般對局量到讓開）
- ✔ 〔待分類〕R29-3、R29-4：「關於與開源授權」不再自己列送出清單，改連到同一份隱私說明；英文版權 Hung-Sheng Chen、原生版不說 browser；中文版權附英文名
- ✔ 〔待分類〕R29-5：離線版一般玩家打 #/watch/ai 導回首頁（不露 GPT／Claude、裁判程式 --tunnel 說明）；開發者（DEVTOOLS、已連上電腦）照舊
- ✔ 〔待分類〕R29-6：說明文件不再寫「裁判程式」（棋規文件改「App 實際就是這樣判」，正本直接改，不靠 xqDocClean 刪）
- ✔ 〔待分類〕R29-7：我的角色頁「修為」場景熱點 #mzXp 透明熱區撐到 44 寬（往左長、不碰右邊的園子棋友）
- ✔ 〔待分類〕R29-8：首頁斷網 📴 牌可點範圍 44×44：有時辰鐘的頁頂欄上面多留一條，牌子放在這一條裡，熱區從頂端往下 44；沒時辰鐘的頁以牌子為中心撐到 44×44

### test-r30-1118.js

- ✔ 〔待分類〕R30-1（P1）：所有視窗放不下時都能捲（不再只限高度 ≤500）、高度用 100dvh；序幕／邀局／星盤暫合卡（.prolog）按鈕列黏在卡片底部
- ﹣ 略過 〔待分類〕R30-2：英文序局走對那一步的提示、小帥勝負和泡泡、齊轍台詞都翻得出（內建字典，外掛字典還沒到也有）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ﹣ 略過 〔待分類〕R30-2、R30-3：英文介面小帥閒聊翻不成整句英文就不冒（xq-bot-said 攔下、小帥自己的泡泡藏起來），翻得出的照常（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））
- ✔ 〔待分類〕R30-3：英文文牒字變長（外掛字典晚到）時重量一次縮字，「Hung-Sheng Chen」不再跟驛券黏在一起

### test-r31-1118.js

- ✔ 〔待分類〕N31-1：錯棋重練（KIND＝practice）的悔棋也不設 disabled——沒走棋是灰色＋aria-disabled、點了說明；走過一步照常；挑戰電腦一律灰；擂台、石桌往事照舊
- ✔ 〔待分類〕N31-2：文牒改過視窗大小（resize、轉向）以後重排框、文牒和驛券兩格都重量；「換手機」小標最寬＝券寬，不再壓到「Check for updates」
- ✔ 〔待分類〕N31-3：冷開會出開頭畫面時，m.html 在畫頂欄、分頁鈕之前就蓋上底幕（跟 05b 同一套判斷）；05b 跑完拿掉，保險 6 秒
- ✔ 〔待分類〕N31-4：黏底按鈕列貼到畫面最底、不透明底色——下面不再露出一行內文；按鈕照樣在 Home 條上面
- ﹣ 略過 〔待分類〕iMac P3：preload.json 四個七星模型（x_bing、x_martialgirl、x_spiritgirl、x_swordboy.glb）的大小、指紋照 site 實際的檔；v 照全部項目重算（略過原因：沒有 xiangqi-lab/site/data/tripo_app/x_bing.glb（公開副本不含））

### test-r32-1118.js

- ✔ 〔待分類〕P1：素材與授權（App、網站顯示的 credits.md）只有素材、來源、授權、致謝——沒有腳本路徑、開發紀錄、內部判斷、刪除線；語音那項改成系統語音
- ✔ 〔待分類〕P1：內部台帳另放 xiangqi-db/docs-internal/credits-internal.md，不在 art/docs（不會同步到網站）；App、網站、組版工具都沒有引用它
- ✔ 〔待分類〕P1：App 內顯示的每份文件（原生版白名單＋網頁版的素材與授權）經過 xqDocClean／xqDocVar 後沒有內部用字；~~刪除線~~ 整行不顯示
- ✔ 〔待分類〕語音：程式不再讀 data/voice，組版不再複製、預存清單不列；設定頁試聽直接念；音效圖鑑、關於頁照實寫
- ✔ 〔待分類〕語音：挑語音只用 getVoices——中文介面 zh-TW／zh-Hant 優先、英文介面挑 en（en-US 優先），挑不到這個語言就是 null（不出聲）
- ✔ 〔待分類〕語音：原生 App 有 XQSpeech 外掛就用它（不碰 speechSynthesis）；網頁版第一次排到空檔、挑不到語音不念、3 秒沒開始就記住這支手機的系統語音不可靠
- ✔ 〔待分類〕語音（原生）：XQSpeech 外掛的靜態檢查（check-native.js 第 8 節）——背景佇列、先回傳、啟動後先初始化、zh-TW→zh-Hant→zh-HK、.ambient＋usesApplicationAudioSession、進背景 stopSpeaking；install-native 預設裝
- ✔ 〔待分類〕P3 序局將死：當下蓋透明鎖（點一下＝馬上出結果卡）、4.5 秒內一定出「星盤暫合」；結果卡出來時拿掉鎖；一般黑洞局照舊
- ✔ 〔待分類〕P3 練習頁：回開頭畫面再繼續，同一課接回做到的那一小題（walk／eat 照前面幾格走過、check／mate 換到那一題）；這課做完就清掉
- ✔ 〔待分類〕P3「更多玩法」不綁第一章：看過開場、楔子還沒看完時，首頁主按鈕下面多一顆「更多玩法 ›」（裡面有重看開場）；設定的入口照舊
- ✔ 〔待分類〕拿掉第二章：開發者試玩也不開；楔子看完不跳「下一步」卡、直接回首頁說一句；第二章資料留著（舊存檔不壞）
- ✔ 〔待分類〕第一章改名「楔子」（英文 Prelude）：首頁按鈕、更多玩法、設定的重看、授印禮、電影標題（標籤）；畫面上的字不再寫第一章
- ✔ 〔待分類〕新安裝判斷：只看手機裡有沒有存檔（m_／xq_ 開頭的鍵），測試房、測試開關（xq_netRoot 等）不算——測試房也驗得到全新安裝的預設（語言照系統、原生版三個匿名開關預設關）
- ✔ 〔待分類〕P1 序局：要用的九顆棋子人＝盤面上的棋子（跟 park3d GNT_X／GNT_XS 同一份對照），加魔王；電影一開始就排下載（15 秒後、空閒時），邀局卡時一顆一顆解析
- ✔ 〔待分類〕P1 序局：入局後黑洞底幕蓋著，等 3D 畫面出現＋九顆棋子人＋魔王都好了才淡出；2 秒還沒好寫「星盤展開中…」；最多 15 秒；序局照樣不能略過
- ✔ 〔待分類〕P1 序局：狀態列判斷看整疊（elementsFromPoint）第一個自己有不透明底色的層，透明的全螢幕層不會讓淺色頂欄判成暗底
- ✔ 〔待分類〕P1 七星紅光：原圖（畫好七個紅光）等最後一顆星落地才淡入；減少動態 1.2 秒；星雨的時間跟這裡用同一組常數
- ✔ 〔待分類〕電影字幕：兩段電影每一個換圖點（下一鏡、鏡頭內疊圖、星雨、片尾）之前的最後一行字，都已經淡入完（0.9 秒）＋讀完（每行至少 1.2 秒、每字 0.2 秒）

### test-r33-1118.js

- ✔ 〔待分類〕N32-1：文牒打開幾次都會重量——重寫內容（_paint）後下一格、再下一格、0.35 秒各量一次；量到 0 延到下一格再量（最多 30 格）；第一次打開就包上
- ✔ 〔待分類〕N32-2：英文介面沒有中文字的文字，彎引號換成直引號（不讓中文字型畫成全形、前面空一大格）；有中文字的不動；中文介面不裝
- ﹣ 略過 〔待分類〕同步：語音 12 檔三處都刪了；preload.json 沒有 data/voice、四張經典圖示是新指紋、v／bytes 照算法；sw.js 不再列 voice（略過原因：沒有 xiangqi-lab/site/data/icons/classic/e_save.webp（公開副本不含））
- ✔ 〔待分類〕park3d：淡入前也等這座園子要用的棋子人模型（GLBW，照舊最多 6 秒）、淡入前 rd.compile 先編 shader；網址跟建棋子人用的同一個

### test-r34-1118.js

- ✔ 〔待分類〕稱呼照「隨行」那位（ptyLook）：小梅隨行＝「小梅」／妳；齊轍隨行＝「阿轍」／你；換隨行後馬上跟著換；小梅叫燕子「燕子姊姊」、大家叫方庭「方庭」
- ✔ 〔待分類〕台詞不寫死稱呼：V7 每一句（閒聊、請託各欄、本命子提示）沒有「妳」、沒有直接叫小名（要叫人一律 {名}）
- ✔ 〔待分類〕「去下一盤，我在旁邊看」：七位都有 play 請託（問候 hi、邀約 ask、答應 yes、婉拒 no、wait、thx 齊全）、邀約都說「在旁邊看」；本命子提示每位至少 2 句；問候、邀約有叫人
- ✔ 〔待分類〕來串門子的人永遠不是隨行那位（換誰隨行都一樣）；myChar 跟 ptyLook 不同時照 ptyLook
- ✔ 〔待分類〕答應、婉拒那一句：toast「城子：「嗯。我站旁邊。」」，稱呼照隨行；沒寫就不說
- ✔ 〔待分類〕本命子提示・判斷（純函式）：評等、本命子、40% 機率、一盤 3 次、隔 4 步、開局先 3 步
- ✔ 〔待分類〕本命子提示・對局中：接了請託的那盤、輪到你、評為正著而且動的是本命子 → 只亮那顆子（不給落點）＋小頭像泡泡＋讀螢幕；4 秒淡出、點一下關
- ✔ 〔待分類〕本命子提示・不出聲的情況：不是本命子、沒抽中、晉級賽、沒接請託、請託做完了、請託人就是隨行、輪到電腦、分析失敗、同一局面不重問；一盤最多 3 次、隔 4 步
- ✔ 〔待分類〕08b 接點：畫好棋盤後叫 v7Watch；亮子只給 f（t:null）、局面不對回 false；完成條件、修為不動
- ✔ 〔待分類〕英文同步（內建）：七位每一句新台詞（問候、邀約、答應、婉拒、wait、thx、提示）× 隨行的七種叫法 × 你／妳 都翻得出；toast、讀螢幕「名字：「…」」、包在「」裡也翻得出
- ✔ 〔待分類〕「帶誰出門」全站改叫「隨行」：卡冊按鈕、標籤、toast、說明、加入卡、設定頁那句；英文內建；畫面上的字不再有「陪你走」「帶他／她出門」
- ✔ 〔待分類〕轉場：加入卡兩顆按鈕關掉都會叫 ptyJoinTrans（設為隨行帶 look）；07mnq 自動跳授印禮會等 #ptyTr
- ✔ 〔待分類〕轉場・完整播：0.4 秒蓋上（開頭畫面同色、蓋著時 xqt-on）→ 換到星槎頁 → 0.6 秒淡開 → 星光＋加入那句泡泡（2.5 秒淡出）→ 約 1.5 秒結束、確實在星槎頁；播放中 modal 排隊
- ✔ 〔待分類〕轉場・設為隨行：星光和泡泡在首頁小人（.xqbot）那裡
- ✔ 〔待分類〕轉場・點一下跳過：馬上結束、到星槎頁、不放特效
- ✔ 〔待分類〕轉場・減少動態：只淡入淡出，沒有星光和泡泡；照樣到星槎頁（系統設定 matchMedia 或 o.rm）

### test-r35-1118.js

- ✔ 〔待分類〕N33-1 射線：合成模型（有骨架、擺過姿勢、多材質群組、正面／背面／雙面剔除、沒有 index 的網格、巢狀群組）——新算法每一條射線的交點深度跟 three Raycaster 完全相同
- ﹣ 略過 〔待分類〕N33-1 射線：真的棋子人模型（x_bing、x_shuai 有骨架、擺過姿勢；xs_zu 黑卒沒骨架）每條射線結果相同，而且快很多（沒有模型檔＝略過）（略過原因：沒有模型檔（只在 CDN））
- ✔ 〔待分類〕N33-1 貼牌子：同一種模型、同一面牌子的深度記起來（記憶體＋本機 xqGly1）；還沒算過的排隊、一次一顆、每顆前讓出主執行緒；park3d 淡入前等排隊做完
- ✔ 〔待分類〕N33-1 shader 分段暖機：場景拆成小單位（含燈光的不藏、往下拆）、每批只留一小批看得見、編完讓出主執行緒；reveal 仍會補編
- ✔ 〔待分類〕N33-1「星盤展開中…」：入局當下就放好、透明，CSS 動畫 2 秒後淡入（主執行緒卡住也照樣出現）；都好了照舊拿掉
- ✔ 〔待分類〕N33-2 七星流星（電影版）：逐格看，從流星開始到最後一顆落地前，紅點只出現在已經落地的那幾顆；減少動態版照舊一起淡入
- ✔ 〔待分類〕N33-3「研墨鋪紙…」：電影（#bhxPg、#mnfPg、#mnvPg）在畫面上時等待畫面藏起來、不擋點擊（照樣在背後下載、擋住還沒好的頁）；電影收掉還沒好才露出來；電影開始時馬上藏

### test-r36-1118.js

- ✔ 〔待分類〕N33-4：螢幕報讀詢問框等開場跑完——stqHold 還在（開場、序局、新手練習）就不跳、5 秒後再看，而且不算進 60 次；放手了才問
- ✔ 〔待分類〕N33-5：素材與授權（中文）沒有刪字殘留——qrcodejs 那行留下 qrcode.min.js、自己寫的程式那行四個檔名都在；正本不再用 `檔名.js` 寫法（App 會拿掉）
- ✔ 〔待分類〕N33-5：xqDocTidy 把拿掉檔名後的殘字整理通順（只動被拿過字的行）；全部說明文件掃過一次都沒有殘字
- ✔ 〔待分類〕N33-6：英文介面不逐段翻說明文件（<article class="xqdoc"> 整篇跳過、照中文；最上面那句英文說明照舊）；「來源：」不會再變 Earn:
- ✔ 〔待分類〕觀察：網頁版沒有多執行緒模式、輪到電腦卻不能下 → 跳一次說明（給重新整理）；自動重整還沒試完先等；原生 App、有多執行緒、輪到自己、已說過都不跳；英文內建

### test-r37-1118.js

- ✔ 〔待分類〕墨線外殼（toonHull）掛上去以後快路徑照樣用得到：外殼標 xqNoRay、glySurf 跳過它；外殼的 raycast 本來就是空函式（打不到）
- ﹣ 略過 〔待分類〕真實模型＋墨線開著：每條射線新舊結果相同；每一面牌子 glyPzCalc＝改之前 mk 的算法（x_bing、x_shuai、xs_zu、x_wood 全格掃；黑洞巨盤 15 種棋子人兩面都比）（略過原因：沒有模型原檔或 src（只在開發者電腦上；公開副本不含））
- ﹣ 略過 〔待分類〕先算好的深度 glydepth.json：跟現在的模型檔（SHA-1）、bot3d 程式、牌子參數重算出來的一模一樣（tools/gly-depth.js --check）；黑洞巨盤 15 種兩面都在（略過原因：沒有模型原檔或 src（只在開發者電腦上；公開副本不含））
- ✔ 〔待分類〕App 先查 glydepth.json、查不到才算；鍵的包圍盒取 6 位（不同瀏覽器 sin／cos 尾數不同也對得上）
- ✔ 〔待分類〕序局入局到淡出：「研墨鋪紙…」等待畫面不蓋在黑洞底幕（#bhxBk，上面有「星盤展開中…」）上面

### test-r38-1118.js

- ✔ 〔待分類〕N34-1：星渦（#bhxVx）只是畫面，不攔點擊——第 1 段電影開頭它還在淡出時，「略過」照樣按得到
- ✔ 〔待分類〕沒有多執行緒：engine.js 一啟動就丟 noCoi 錯（訊息跟 02-shell coiWarn 同一句）
- ✔ 〔待分類〕沒有多執行緒：local.js 的 playEngine 說清楚、重整前不再每隔幾秒空轉重試（原生 App 用原生那句）；其他失敗照舊退避重試
- ✔ 〔待分類〕英文：local.js 的「⚠ …多執行緒模式…」內建翻得出

### test-r39-1118.js

- ✔ 〔待分類〕只套在黑洞第一戰（序局 bh:xu）而且在對局頁：星門圍城、十三星系、今日異象、練功房、別頁都不套
- ✔ 〔待分類〕滿版：掛 body.bhx-full、左上「⋯」、下緣「輪到你」＋四邊微光；輪到星樞＝「星樞思考中…」；打完標籤收起；開局淡入「星樞・黑洞星盤」2 秒後淡出（一盤只一次）
- ✔ 〔待分類〕離開就恢復：換成別的對局、換頁（hashchange）、回開頭畫面——拿掉 bhx-full、⋯、標籤；頂欄和底部列回來
- ✔ 〔待分類〕「⋯」：序局還沒打完＝🚪 回開頭畫面（stqXuLeave，不算略過）、📜 本關棋規、🔊／🔇 聲音、🎒 寶物；沒有悔棋；打完換成 ↩ 返回
- ✔ 〔待分類〕接點：08b 每次畫好棋盤叫 bhxFullSync；序局不再掛橫向的 bh-full；park3d 滿版直式撐滿高度、多出來的上下平分
- ✔ 〔待分類〕版面數字（375×812、430×932，直式）：「⋯」、標籤、平面棋盤都在安全區裡、不互相蓋；3D 畫布滿版，左右視野跟原本一樣

### test-r4-1117.js

- ✔ 〔待分類〕西市回首頁、書架與行囊回星槎（寫死去處）
- ✔ 〔待分類〕英文書架標籤可換行，翻譯完再貼邊
- ✔ 〔待分類〕資料卡括號那段包成 .sg2-ex，英文時左邊留空
- ✔ 〔待分類〕正在播放的分隔號是間隔號
- ✔ 〔待分類〕「N 回合後」「打了 N 回合」數字跟字同一個節點（英文分單複數）
- ✔ 〔待分類〕英文 3D 場名（.pkname）讓出右上視角鈕、太長可換行；只對 html[lang^=en]
- ✔ 〔待分類〕星門圍城的難度英文跟選關按鈕一致（中＝Medium，不是 Normal）
- ✔ 〔待分類〕N6-2 快速對局 3D 園子縮放提示：樣板照舊（外掛字典翻整句）、朱印的城名單字不翻（「大」不會變 Large）
- ✔ 〔待分類〕N6-3 英文 480px 以下頂欄標題可換兩行（所有頁面）；返回鈕的字照留；中文不套用
- ✔ 〔待分類〕N6-4 星門圍城 3D 盤上的門記號：英文寫「Gate N」、中文照舊「門 N」；英文標籤寬度照字
- ✔ 〔待分類〕N6-5 英文時 toast 先翻再量寬度（星門圍城開局那句不再被切掉）；中文不包
- ✔ 〔待分類〕N6-6 讀螢幕播報區：視窗的字在第 160 字是空白時也對得上，念英文；英文時 modal 先翻再念
- ✔ 〔待分類〕P2-1 快速對局頂欄的晉級賽／練功房切換鈕：英文 480px 以下這一頁返回鈕只留「‹」、切換鈕的字可換兩行不截斷；中文不套用
- ✔ 〔待分類〕N7-1 英文 480px 以下返回鈕最多佔頂欄 40%、放不下刪節號（字留在按鈕裡，讀螢幕念全文）；星門圍城只留「‹」的規則比它具體；中文不套用
- ✔ 〔待分類〕P2-2 快速對局 3D 封面：名言下面的白話說明可以換行（原本一行超出畫面右邊），出處和提示照舊
- ✔ 〔待分類〕P2-3 3D 走棋提示：英文時第一句不拆成 <b> 好幾段（整句一個節點交給字典）；中文照舊粗體
- ✔ 〔待分類〕P2-6 古戰場地圖（SVG，翻譯器不進去）：英文時地名、戰役名、無障礙名稱先查字典；戰役短名去掉 Battle of／Siege of／Campaign、（約）＝(approx.)；中文照舊
- ✔ 〔待分類〕P3-1 3D 縮放提示泡泡：英文時抬到左下「▦ 2D board」鈕上面、字小一點，最後一行不再被蓋住
- ✔ 〔待分類〕P3-2 星門圍城頂欄「👁」：每次都對一次 aria-label／title（跟現在的視角一致；英文直接給英文），不只在 dataset.v 換的那一次
- ✔ 〔待分類〕P3-3 讀螢幕播報區：同一句 3 秒內只寫一次；視窗按鈕關掉時把那個視窗念過的那一行拿掉；英文包一層也回傳實際寫進去的那句
- ✔ 〔待分類〕快速對局平面棋盤：英文窄螢幕「🧊 3D scene」鈕放到棋規徽章下一行（「📜 Rules this game: …」整句看得到）；中文照舊同一行
- ✔ 〔待分類〕N8-1 新玩家第一次開網頁：隔離自動重整前，開頭畫面開著或還沒有旅程就拿掉 xqTitleShown（重整後照常出開頭畫面）
- ✔ 〔待分類〕第 8 批 P3-2（重修）星門圍城「👁」：頂欄重畫（#topRight 清空）後放回同一顆按鈕、名字照新視角重寫、剛按過就把焦點還給它；離開對局放掉
- ✔ 〔待分類〕第 8 批 P3-2 我的角色頁書齋牆標籤：英文時可換行、寬度照字（最多約螢幕 26%）、字小一點；中文照舊一行
- ✔ 〔待分類〕第 8 批 P3-3 3D 封面大標：英文時小一點、行高拉開、副標往下（行內樣式要 !important 才蓋得過）；中文照舊
- ✔ 〔待分類〕N8-2 英文模式開機就跳的視窗（序局邀局）：播報區念的中文等外掛字典載完換成英文；中文模式、視窗已關、本來就是英文都不動；換頁清掉舊句子
- ✔ 〔待分類〕第 8 批（測試員 B）古戰場地圖：英文戰役名折行（btWrap）、靠邊往內收；中文只有一行、照舊不收（每朝每卷都在框裡的檢查在 test-i18n-ext-1117 第 8 批）；地圖不能拖曳
- ✔ 〔待分類〕第 9 批 P3-3（重修）播報區：翻譯器不進 #axLive（不再原地改寫）；同一句去掉圖示後一樣也算重複；關視窗時照去掉圖示的字清
- ✔ 〔待分類〕第 9 批 我的角色頁書齋牆下排（修為、大百科、提示棋、棋罐）英文更窄、大百科往下錯開；圖上出口英文時搬到左下走道（不壓千秋印譜、園子棋友）
- ✔ 〔待分類〕第 9 批 P3-1 古戰場頂欄：英文用短名「⚔ Battlefield · 朝」（兩行內放得下），頁內大標照舊全名；中文不變
- ✔ 〔待分類〕第 10 批 N10-1 古戰場第一次進來量到很小的寬度（約 10px）：不拿來算觸控熱區（原本熱區半徑變成畫面的兩倍多，戰役點跑到 −879,−483）；fit 等容器撐開才排
- ✔ 〔待分類〕第 10 批 N10-2 橫式（取景框比底圖寬）：底圖置中，不再靠左、右半邊整片米色；中文英文一樣
- ✔ 〔待分類〕第 10 批 N10-4／D-6：英文標籤每個候選位置先往框內收再挑（不壓到別的標籤）；上緣讓開的高度照頁名條＋卷分頁實際量到的（op.top）
- ✔ 〔待分類〕第 10 批 D-5 播報區：英文、視窗的字還有中文（外掛字典還沒載完）先不念，載完翻好只念一次；英文的直接念一次；任何一顆按鈕關視窗清掉念過的每一句；3 秒內同一句（去掉圖示）不管中間插了什麼都不再寫
- ✔ 〔待分類〕第 10 批 C-7 官階＝Rank：05-settings 官階標題標 data-sm-title（07s2 設定房間照標記找，不靠畫面上的字）；I18N_GUARD 拿掉官階；英文設定、我的角色、讀螢幕名稱都寫 Rank
- ✔ 〔待分類〕第 10 批 C-8 星門圍城結算的成長列只算這一局：開局記快照（同一盤只記一次），結算跟它比；沒有開局快照照舊跟上次的比
- ✔ 〔待分類〕第 11 輪 D：黑洞塔防的 .bt-mk 樣式不套到古戰場地圖的 SVG g.bt-mk（不然 translate(-50%,-50%) 蓋掉戰役點的位置、全疊到畫面外）
- ✔ 〔待分類〕第 11 批 N10-2 古戰場橫式：取景框往上多留被頁名條＋卷分頁蓋住的那一條，戰役點都在它下面（中英文一樣）；沒量到上緣（op.top）照舊
- ✔ 〔待分類〕第 11 批 N10-2 古戰場寬螢幕（橫式手機 844 寬也算）：抽屜沒開時地圖、ⓘ、卷分頁撐到右邊；抽屜打開時重排；寬螢幕一開始就先當抽屜開著排（不排兩次）
- ✔ 〔待分類〕iMac 0542 D：起航頁、千秋石桌（有 .shs-card 說明卡）不顯示走路小人 .xqbot
- ✔ 〔待分類〕第 12 批 古戰場字級照實際像素：橫式（829、490 寬）的戰役名、地名、戰役點跟直式（390 寬）差不多大，不再大一倍
- ✔ 〔待分類〕第 12 批 古戰場版面：地圖高度照畫面剩下的（原本最少 360px，橫式 375／390 高超出畫面、不能捲）；清單鈕蓋住的底部讓開；地名最後才放（讓開戰役點、戰役名、前面的地名，挪不開就不畫）；推開的點收回看得到的範圍
- ✔ 〔待分類〕開發者選單：星門圍城序章 9 關重打不給星塵（只有第一次破關給），正式關照舊每場贏都給
- ✔ 〔待分類〕第 13 批 古戰場排版：每個戰役點照實際外圈＋光暈當障礙（含自己）；字寬 .64、行高 1.25；分頁列中英文的字都不進去（擠不下縮字）；四個位置都不行不再挑「只壓到光暈」的
- ✔ 〔待分類〕第 13 批 (b) 畫完再量一次（btFix）：字型載完、等平移動畫走完才量；壓到戰役點圖形、分頁、按鈕、前面的字＝第 1 次挪開，第 2 次縮字；不算看不見的點選熱區
- ✔ 〔待分類〕第 14 批 戰役名明確屬於自己的點：離自己的點最多 2.5 個字高、字的中心離自己的點比離別的點都近；做不到依序縮字（最小 .6 倍）→ 細引線連回自己的點（線不穿別的點）→ 挑壓到最少的
- ✔ 〔待分類〕第 14 批 btFix 實測：戰役名先調（只讓戰役點、按鈕、分頁、別的戰役名，挪動最多 2.5 個字高，再遠就縮字）；地名最後調，讓所有東西，挪一次還壓到就不畫；戰役名不為地名移動
- ✔ 〔待分類〕第 15 批 古戰場橫式只標編號：fit 照橫式／寬螢幕傳 land；地圖上不畫戰役名、引線；打下的點也標編號；編號至少 11.5px；直式照舊
- ✔ 〔待分類〕第 15 批 排版穩定：上緣、底部量到的高度以 8px 為一格（差幾 px 排出來一樣）；字型還沒載完時，載完再排一次

### test-r40-1118.js

- ✔ 〔待分類〕① shader 暖機（兩份都驗）：每段最多編出一個物件的 program、段與段之間讓出；暖完以後整個場景 compile、render 都不會再多編任何一支（燈光數、投影數、霧都跟正式畫面一樣）
- ✔ 〔待分類〕② 巨盤 create 的程式貼圖延後分段畫：create 時只排隊；有人先要用畫布（getContext）就先畫好那張；create 最後每段 30ms 畫完；淡入前等畫完、等全景圖解碼完
- ✔ 〔待分類〕② 第一次擺棋子人放到下一段（parkDraw）；接模型整段排進 glyLater；④ 走路小人縮小只改 CSS 大小
- ✔ 〔待分類〕⑤ N35-1「星盤展開中…」1.6 秒開始淡入（0.4 秒淡完，2.0 秒那一格看得到）
- ﹣ 略過 〔待分類〕快照跟工作區這輪改的段落一字不差（工作區另外多了下一版的滿版 FULLV，不在這些段落裡；暖機 WS 那段 11/18 第 36 輪又改過，不比）（略過原因：沒有 1010 快照（只在這台電腦的暫存區））

### test-raid-label-1116.js

- ✔ 〔行為〕急襲卡的戰績寫字，不再只放一個閃電加數字

### test-real-board-switch-1221.js

- ✔ 〔行為〕程式畫的貼圖（cv）第一次取 2d 帶 willReadFrequently:true：一般、黑洞巨盤分段畫兩條路徑；棋盤、棋面、木紋都走 cv
- ✔ 〔行為〕改壞驗證：拿掉一般路徑的 C2D、拿掉 CVQ 路徑的 C2D、改成 false，檢查都要紅

### test-rear12-1222.js

- ✔ 〔原始碼〕12 朝各一場，欄位齊全，出處寫到篇名或卷次
- ✔ 〔行為〕〔行為〕12 個局面都合法：子數、九宮、士象兵位、沒有對臉、開局沒有將軍、護送的子第一步不會被吃
- ✔ 〔行為〕改壞驗證：對臉、護送格寫錯、目標格有子，都會被抓到
- ✔ 〔行為〕〔行為〕併進戰役資料：每朝最後加一張、重複呼叫不會多加、正本 battles2.json 照舊 300 張
- ✔ 〔行為〕〔行為〕步數：局面有寫 ns 就照它，沒寫照規格 8～16；五級都在 8～16 之間，不比規格長
- ✔ 〔行為〕〔行為〕打下任何 3 場，殿後就開；沒到 3 場鎖著，說明寫清楚；不影響卷二到卷五
- ✔ 〔行為〕〔行為〕千古名將只看原本 25 場，加場沒打也給
- ✔ 〔原始碼〕英文：名稱、雙方、說明、計謀、道理、護送的子、台詞、地點都有，沒有漏中文

### test-redblue-public.js

- ✔ 〔行為〕R02-A（T11）改過的 App 斷線 12 分鐘、回來自報剩餘 2 分鐘推翻已判的超時：攻擊要被擋住
- ✔ 〔行為〕R02-A 正常對照：老實玩家落子後斷線 2 分鐘（這步晚到約 2 分鐘）回來：不會不計分，照規則撤回黑方勝場
- ✔ 〔行為〕R02-A2（T11）同上，但自報剩餘只填 5 秒（較聰明的改法）：攻擊要被擋住
- ✔ 〔行為〕R02-A2 正常對照：同 R02-A 的老實對照
- ✔ 〔行為〕R02-B（T11）改過的 App 每步想 150 秒、自己的鐘一毫秒都不扣：攻擊要被擋住
- ✔ 〔行為〕R02-B 正常對照：老實地每步想 20 秒：紅方的鐘照實扣、不會被當成棋鐘不可信
- ✔ 〔行為〕R03-v4（I5）從公開的轉移碼頻道名反推 10 碼轉移碼（v4）：攻擊要被擋住
- ✔ 〔行為〕R03-v4 正常對照：同一組 10 碼兩次導出的頻道 id 相同（新手機打對碼找得到）
- ✔ 〔行為〕R03-legacy8（I5）舊版 App 產生的 8 碼轉移碼（v3）：頻道名一次 SHA-256，可以快速反推：攻擊要被擋住
- ✔ 〔行為〕R03-legacy8 正常對照：同 R03-v4 的對照
- ✔ 〔行為〕R01-bot（T9）千秋盃虛擬棋客的座位：第三者冒充棋客（sv 2，裁判台代簽）：攻擊要被擋住
- ✔ 〔行為〕R01-bot 正常對照：裁判台代簽的棋客落子、真人自己簽的落子：觀眾照收；四種攻擊至少擋下 3 則記進可疑事件
- ✔ 〔行為〕R01-sv1（S8）舊裁判台（sv 1）開的盤、棋客座位沒有金鑰：第三者偽造「棋客認輸」改真人積分：攻擊要被擋住
- ✔ 〔行為〕R01-sv1 正常對照：這支手機照常看到這盤、坐紅方
- ✔ 〔行為〕R05-display（I6）大廳顯示別人的名字：聯絡方式、網址、冒充官方、不雅字、看不見的字：攻擊要被擋住
- ✔ 〔行為〕R05-display 正常對照：10 個正常名字（含 能幹、體操、assassin、Scunthorpe 這類容易誤擋的）
- ✔ 〔行為〕R05-bypass（I6）諧音、注音、拆字、數字代字母的名字繞過檢查：攻擊要被擋住
- ✔ 〔行為〕R05-bypass 正常對照：R05-display 的正常名字＋容易被新規則誤擋的 231 個（賴小明、信賴我、上官芳、Fukuoka、Fuk Wing、A55、Messi10、M4ria、Ivan、LG粉絲、ㄍㄢ、干貝…）
- ✔ 〔行為〕R05-wire（I6）送出端：不合格的名字不經外層檢查，直接交給 net.js 送上大廳：攻擊要被擋住
- ✔ 〔行為〕R05-wire 正常對照：名字「小明」照常上線、邀請、開局、進戰績摘要；選稱號的照樣送稱號；沒取名字照舊「棋友＋代號」；新 net.js 配到舊版外層（只有 XQ_PUBNAME）正常名字照舊送
- ✔ 〔行為〕案例表：每一案都有攻擊、對照、預期；還沒修的寫了為什麼；R05-bypass、R05-wire 已修（blocked），預期裡照實寫了擋不住的部分
- ✔ 〔行為〕R05-bypass 最初的 18 個繞過寫法，一個一個檢查：都判不合格、顯示成系統稱號（照代號算）
- ✔ 〔行為〕R05-bypass 同一類的其他寫法 70 個（數字符號代字母、注音、賴、形近字、諧音；不在最初 18 個裡）也都擋
- ✔ 〔行為〕正常名字照舊：R05 的正常名字 10 個＋容易被新規則誤擋的 231 個，判定和顯示都照原樣（0 誤擋）
- ✔ 〔行為〕送出端和顯示端同一套規則：49 個名字各用一支手機上線，net.js 送上大廳的名字＝顯示端 lbnPick 給的名字
- ✔ 〔原始碼〕同一個函式：net.js 對外的名字（me、開局寫進對局的對方名字、戰績摘要的對手名字）都過 outNm→XQ_NAMESAFE；07x4 的 XQ_NAMESAFE 就是 lbnBad、lbnPick；XQ_PUBNAME、lbnShow 也是它們
- ✔ 〔行為〕相容：舊存檔裡的名字（舊規則當時可以用、新規則不合格：淦你娘、sh1t、賴我）——存檔一個字都不改，自己畫面照常顯示自己取的名字，對外送稱號；合格的舊名字完全照舊
- ✔ 〔行為〕相容：舊存檔裡的戰績（xq_rate，舊版存的對手名字，有不合格的、有更舊沒存對手代號的）——載入不壞、存檔不改、自己看到的照舊，公開的戰績摘要裡不合格的換稱號、合格的照原樣
- ✔ 〔行為〕相容：舊版 App 送來的在線狀態（舊格式：沒有 v、ts）——照收、資料不改；顯示端合格的照原樣、不合格的換稱號；新舊格式一起在名冊裡
- ✔ 〔行為〕相容：新 net.js 配到還沒更新的 07x4（只有 XQ_PUBNAME、沒有 XQ_NAMESAFE）——照舊聽 XQ_PUBNAME：回空字串送自己的名字、回稱號送稱號；兩個都沒有才改送「棋友＋代號」
- ✔ 〔行為〕相容：跟舊版 App（11/13 的 net.js，沒有送出端檢查）互通——新版開局、舊版接受：正常名字兩邊都照原樣寫進對局、照常下棋
- ✔ 〔行為〕相容：舊版 App 的名字不合格（舊版原樣送出）——新版開局、舊版接受：新版自己開的對局不寫那個名字（換稱號），舊版開的對局資料不改、新版顯示端換稱號；兩種都照常下棋、收斂
- ✔ 〔行為〕相容：跟舊版 App（11/13 的 net.js，沒有送出端檢查）互通——舊版開局、新版接受：正常名字兩邊都照原樣寫進對局、照常下棋
- ✔ 〔行為〕相容：舊版 App 的名字不合格（舊版原樣送出）——舊版開局、新版接受：新版自己開的對局不寫那個名字（換稱號），舊版開的對局資料不改、新版顯示端換稱號；兩種都照常下棋、收斂

### test-redo-ice-1212.js

- ✔ 〔行為〕冬天池面不畫冰裂折線，其他季節照舊
- ✔ 〔行為〕改壞驗證：把折線放回去要被抓到

### test-redo-keep-level-1213.js

- ✔ 〔行為〕章回棋路對局步驟（第 7 回：執黑、指定局面、撐過 30 步）下到一半重下：同一局面、執黑、同一級、jPending 仍帶 lvp
- ✔ 〔行為〕章回棋路對局步驟：開法紀錄不在（重新整理過）或已分出勝負，不給重下鍵，不會退回標準開局
- ✔ 〔行為〕章回棋路對局步驟：沒帶 lvp 的盤（標準開局）下贏，不算整回過關、不收子
- ✔ 〔行為〕今日異象下到一半重下：還是今天的異象陣容、同一級
- ✔ 〔行為〕今日異象：開法紀錄不在時改走觀星臺自己的重開（gxdAgain），還是同一個陣容
- ✔ 〔行為〕十三星系「ziyuan」下到一半重下：同一個起始局面／讓子／執哪一方
- ✔ 〔行為〕十三星系「quanxing」下到一半重下：同一個起始局面／讓子／執哪一方
- ✔ 〔行為〕十三星系「mirror」下到一半重下：同一個起始局面／讓子／執哪一方
- ✔ 〔行為〕十三星系：開法紀錄不在時改走星系自己的重開（gxStart(id,true)），還是同一個局面
- ✔ 〔行為〕守中宮下到一半重下：中炮過河車對屏風馬的局面、執黑、jPending 帶 jhg（會判守住）
- ✔ 〔行為〕守中宮認輸後按「再下一盤 ›」：中炮過河車對屏風馬的局面、執黑、jPending 帶 jhg（會判守住）
- ✔ 〔行為〕守中宮開法紀錄不在時（重新整理過）：中炮過河車對屏風馬的局面、執黑、jPending 帶 jhg（會判守住）
- ✔ 〔行為〕黑洞陣地戰第 1 關（bh:td1）下到一半重下：同一關的局面與塔防規則；重新整理過就不給重下鍵
- ✔ 〔行為〕星淵急襲（bh:rd）下到一半重下：同一關的局面與塔防規則；重新整理過就不給重下鍵
- ✔ 〔行為〕星門圍城（bh:gs31）下到一半重下：同一關的局面與塔防規則；重新整理過就不給重下鍵
- ✔ 〔行為〕陣地戰教學（bh:tl）下到一半重下：同一關的局面與塔防規則；重新整理過就不給重下鍵
- ✔ 〔行為〕一般的盤照舊：黑洞星樞棋局（bh:classic）、園子重下還是同一位對手的標準開局（jAgain）
- ✔ 〔原始碼〕08b 新局選單「⚔ 重下這一盤」、石桌往事結果視窗「再下一盤 ›」都走 jRedo；沒有重下就不給這顆鍵
- ✔ 〔行為〕改壞驗證：jStart 不記開法（拿掉 jRedoKeep） → 要被抓到
- ✔ 〔行為〕改壞驗證：jRedo 退回舊做法（一律 jAgain 標準開局） → 要被抓到
- ✔ 〔行為〕改壞驗證：jRedoGo 不補 jPending 標記、也不叫原本的回呼 → 要被抓到
- ✔ 〔行為〕改壞驗證：守中宮的重開不帶 force（重新整理過時接著舊盤，不是重下） → 要被抓到
- ✔ 〔行為〕改壞驗證：黑洞類沒有開法紀錄時退回標準開局 → 要被抓到
- ✔ 〔行為〕改壞驗證：結算拿掉對局步驟的保險（標準開局下贏照樣收子） → 要被抓到
- ✔ 〔原始碼〕改壞驗證：08b 新局選單改回舊的 jPlay／jAgain → 接線檢查要紅

### test-redo-still-1211.js

- ✔ 〔行為〕〔行為〕錯棋重練評分那一行：同一級才說還是、變好說好一點但還不夠、變差說沒有比上次好（中英文）
- ✔ 〔行為〕〔行為〕改壞驗證：每一種都要抓到

### test-release-sync.js

- ✔ 〔行為〕全部同版：每一項都過（private-lines 用測試自己的指紋）
- ✔ 〔行為〕evidence.md 還是舊版（標題、標記）：擋
- ✔ 〔行為〕foss.md 沒有對應發布版的標記、或標的是別版：擋
- ✔ 〔行為〕source/ 是別版切的（STAGE-MANIFEST 版本不同）、組不出發布的 index.html：擋
- ✔ 〔行為〕驗證紀錄：別版的、雜湊不對、有一步失敗、多留一份舊的：擋
- ✔ 〔行為〕刻意不發布的程式行（縮排、空白改過也一樣）出現在公開的檔：擋，訊息只有檔名行號、沒有內容
- ✔ 〔行為〕沒有指紋檔：外部核對時略過（不算通過也不擋）；開發者發布加 --require-private 就擋
- ✔ 〔行為〕裁判台 cup-host.js、簽章金鑰、簽章設定檔出現在公開的檔：擋
- ✔ 〔行為〕指令列：一致 0、不一致 1、讀不到 2；--stamp 把 foss.md 的標記改成指定版本

### test-reload-guard.js

- ✔ 〔行為〕更新延後條件：對局結束 60 秒內、結果視窗或底部視窗開著、殺棋特效中都算在忙；60 秒後放行
- ✔ 〔行為〕對局頁網址改寫：rlgPrep 重整前把對局頁換成那個模式的選單頁或首頁，記下原因；不是對局頁不動
- ✔ 〔行為〕重載後不開新局：上一頁停在晉級賽、剛絕殺 20 秒、沒有正常卸載（系統回收）＝網址在第一次 route() 前換成雅間，跳大字提示，記一筆「其他」
- ✔ 〔行為〕重載判斷：使用者按的（有正常卸載 pagehide）不記、不改網址；新版套用、跨來源隔離各記各的原因；剛下完超過 90 秒只記不改
- ✔ 〔行為〕異常紀錄：最多留 10 筆、只存在 localStorage（不送網路）；開發者模式設定頁看得到，一般玩家看不到
- ✔ 〔混合〕跨來源隔離自動重整（02-shell.js 第 176 行）：在忙時每 3 秒再看一次，不忙才重整，重整前叫 rlgPrep("coi")
- ✔ 〔混合〕更新只在安全頁面重新載入，排程後進入對局也不打斷
- ✔ 〔原始碼〕02r-reloadguard.js 在 02-shell.js 後面、第一次 route()（11-watch.js）前面組進 m.html；一行程式裡沒有 // 註解
- ✔ 〔行為〕勝負先寫入：絕殺那一步在 xq-play 通知畫面（之後才畫結果、放殺棋特效）之前，晉級賽積分、這一級戰績、帶 result 的桌上那盤都已經寫進 localStorage
- ✔ 〔行為〕賽後分析等殺棋特效播完：XQ_fxBusy 為真時不開始（每 0.5 秒再看），播完才分析；最多等 20 秒；沒有 XQ_fxBusy（舊頁面、測試）照舊馬上分析
- ✔ 〔行為〕中途可接續（07m4）：已經下完（帶 result）的盤不算沒下完，冷啟動、回到對局頁都不問「要繼續嗎」；畫面看過結果後也不會被當成「離開後才分出勝負」
- ✔ 〔原始碼〕殺棋特效蓋在 3D 園子上（P3）：不對 WebGL 畫面套灰階濾鏡、只震一下，金光不用混色，墨點／金星／彩紙減量；白閃播完就拿掉

### test-rep-warn-route-1218.js

- ✔ 〔行為〕千秋休閒：路線不同的長將，判負那一步之前紅方收到 loss 預警，判詞跟實際判決一字不差
- ✔ 〔行為〕臺灣棋規：路線不同的長將，第 16 手前紅方收到 loss 預警，判詞跟實際判決一致
- ✔ 〔行為〕預警指出的著法真的走下去，judgeState 判的跟預警裡的 verdict 一樣（同一套判斷）
- ✔ 〔行為〕被將的一方、輪不到的一方、已經結束的對局、不判長將的關（noPerp）都不預警
- ✔ 〔行為〕原本同路線循環的預警不變：還是那套「照上一輪走一圈」的事件（沒有 move 欄）
- ✔ 〔行為〕改壞驗證：拿掉補的那道（repetitionWarningStep），兩個例子都沒預警

### test-reply-risk.js

- ✔ 〔行為〕失著的後果（紅方）：對方最佳回應吃子 → rr 記下吃到「俥」、中文記譜、沒將軍
- ✔ 〔行為〕失著的後果（紅方）：對方最佳回應是將軍、沒吃子 → x＝null、k＝true
- ✔ 〔行為〕失著的後果（紅方）：引擎說對方 3 步殺 → rr.mt＝3、pmt＝−3
- ✔ 〔行為〕失著的後果（紅方）：引擎給的回應在規則上不合法 → rr＝null（不猜），評等照舊
- ✔ 〔行為〕失著的後果（紅方）：走的就是最佳著 → 只查一次、rr＝null
- ✔ 〔行為〕失著的後果（黑方）：對方最佳回應吃子 → rr 記下吃到「車」、中文記譜、沒將軍
- ✔ 〔行為〕失著的後果（黑方）：對方最佳回應是將軍、沒吃子 → x＝null、k＝true
- ✔ 〔行為〕失著的後果（黑方）：引擎說對方 3 步殺 → rr.mt＝3、pmt＝−3
- ✔ 〔行為〕失著的後果（黑方）：引擎給的回應在規則上不合法 → rr＝null（不猜），評等照舊
- ✔ 〔行為〕失著的後果（黑方）：走的就是最佳著 → 只查一次、rr＝null
- ✔ 〔行為〕stateRebuild（存檔讀回）保留 rr；舊存檔沒有 rr 也照常重建
- ✔ 〔行為〕gameItem（存起來的棋譜）帶出 rr；舊存檔沒有 rr 是 undefined
- ✔ 〔行為〕後果文字（紅方）：分析線吃子才說「可以吃你的俥」，帶對方那手的記譜
- ✔ 〔行為〕後果文字（紅方）：沒有吃子、沒將軍、沒殺 → 不說；舊存檔沒有 rr → 不說
- ✔ 〔行為〕後果文字（紅方）：有盤面就用規則重驗——rr 說吃子但盤面沒吃到、或那手不合法，都不說
- ✔ 〔行為〕後果文字（紅方）：將軍、將死
- ✔ 〔行為〕後果文字（黑方）：分析線吃子才說「可以吃你的車」，帶對方那手的記譜
- ✔ 〔行為〕後果文字（黑方）：沒有吃子、沒將軍、沒殺 → 不說；舊存檔沒有 rr → 不說
- ✔ 〔行為〕後果文字（黑方）：有盤面就用規則重驗——rr 說吃子但盤面沒吃到、或那手不合法，都不說
- ✔ 〔行為〕後果文字（黑方）：將軍、將死
- ✔ 〔行為〕下完才評好的步、缺 PV 之後重評好的步，都補進存起來的棋譜（gamePatch）；缺 PV 會再排一次重評
- ✔ 〔行為〕對局紀錄清單：pend＝我方還有幾步沒評（對方的步不算）；舊存檔沒有 rr 照常讀
- ✔ 〔行為〕/db/grades：後來評好的補進存檔（帶 rr）；f、t 對不上的不補、已經有評等的不動；補完清單的 pend 跟著少
- ✔ 〔行為〕線上對局一步都沒評過：清單不寫「在分析」（本來就不會自動評）；有評過一部分才寫

### test-report-id.js

- ✔ 〔行為〕編號格式：R-年月日-四碼（W338），四碼不含 0 O 1 I L
- ✔ 〔行為〕編號不重複：跟手機裡已有的撞到就重抽
- ✔ 〔行為〕有網路、收件處回條對得上：狀態是「已送出」，收件處收到 [編號] 開頭的內容，rid 另外一格給收件處去重（不是表單欄位）
- ✔ 〔行為〕沒網路：排隊中（放進 fbQueue）→ 恢復連線 flushFeedback 補送、收件處回條 → 已送出
- ✔ 〔行為〕W226：連得上網卻到不了收件處、或收件處回 ok:false → 留在排隊中、不標已送出；之後補送、重送同編號回 dup 也算送出
- ✔ 〔行為〕一般意見回饋（沒有 rid）照舊：走 sendBeacon，不碰收件網址，不受檢舉的離線判斷影響
- ✔ 〔行為〕排隊中卻不在佇列裡（佇列只留 30 筆被擠掉）：超過 2 分鐘才老實標「沒送出」；又出現在佇列裡改回排隊中
- ✔ 〔行為〕回推：fixes.json 的 reports 標 done／seen，只通知一次
- ✔ 〔行為〕舊資料相容：沒有清單、壞掉的清單、舊 fixes.json、舊佇列都不出錯
- ✔ 〔行為〕匯出：已處理／不處理＝done（日期取版本號）、核准＝seen、沒決定或沒編號的不列；修正紀錄照舊

### test-repwarn.js

- ✔ 〔行為〕一將一捉（亞洲棋例允許）：走的那一方不會被警告
- ✔ 〔行為〕一將一捉：被將被捉的那一方也不會被警告
- ✔ 〔行為〕一將一捉真的再走一圈，裁判判和（跟不警告一致）
- ✔ 〔行為〕閒著循環：不警告
- ✔ 〔行為〕長將：將軍的那一方收到警告，判詞照抄裁判
- ✔ 〔行為〕長將：被將的那一方不會被警告
- ✔ 〔行為〕長捉：捉子的那一方收到警告；有提和的對局多一顆提議和局
- ✔ 〔行為〕同一盤 8 手內只提醒一次
- ✔ 〔行為〕還沒輪到自己、或對局已結束：不提醒
- ✔ 〔行為〕雙方互捉（裁判會判待核）：跳「局面在重複」，判詞照抄裁判，可提和
- ✔ 〔行為〕雙方互捉：另一方輪到時也會收到待核提醒
- ✔ 〔行為〕不判長將長捉的關（noPerp）：長將、長捉都不警告會判負
- ✔ 〔行為〕不判長將長捉的關（noPerp）：待核照樣提醒

### test-resign-word-1211.js

- ✔ 〔行為〕① 線上對戰：對方認輸、超時、離線，大字不寫絕殺
- ✔ 〔行為〕② 將死、困斃照舊
- ✔ 〔行為〕③ 英文介面：獲勝、落敗有翻譯

### test-resume-state.js

- ✔ 〔行為〕全新手機：什麼都沒有＝沒有進度
- ✔ 〔行為〕開機就會寫的鍵不算進度：空的 xq_play、今日茶單 m_cj、朝代、遊玩秒數、全 0 的電腦積分、空戰績
- ✔ 〔行為〕下到一半的對電腦棋（桌上那盤）＝game
- ✔ 〔行為〕下完的那盤還在桌上＝有紀錄（rec），不是 game
- ✔ 〔行為〕收起來的棋 xq_play2：新格式 {cpu,arena,journey,practice} 和舊格式（只有一盤）都認得
- ✔ 〔行為〕解到一半的殘局、關卡、主題訓練、棋力測驗＝run；解完的不算
- ✔ 〔行為〕下過、解過、學過的紀錄＝rec
- ✔ 〔行為〕壞掉的 JSON 不會讓開頭畫面當掉
- ✔ 〔行為〕狀態表：有旅程／沒選角色有進度／沒選角色沒進度
- ✔ 〔行為〕沒選角色、有任何一種進度，主按鈕一定是 cont（不是 new）
- ✔ 〔行為〕先試一手：全部條件都沒有才出；任何一項（含進度）就不出
- ✔ 〔行為〕模擬玩家情境：沒選角色、晉級賽下到一半，新分頁打開＝不出教學、主按鈕 ▶ 接著下
- ✔ 〔行為〕cont 的字：有下到一半的棋＝▶ 接著下＋和誰、第幾回合；殘局＝題名；都沒有＝▶ 繼續
- ✔ 〔行為〕沒選過角色、有下到一半的棋和戰績：第一次選角＝進度留著（不再清掉 xq_play、xq_play2、戰績、積分）
- ✔ 〔行為〕全新玩家（沒有進度）第一次選角：照舊先清掉開機寫的旅程鍵，firstWin 留著
- ✔ 〔行為〕已經有旅程，再開新的旅程：照舊清掉（舊的那段在原本的存檔格），而且重新開啟
- ✔ 〔行為〕多分頁：兩個分頁都掛 storage 事件；存檔最前面是 seq、tab（各分頁代號不同），每寫一次 seq +1
- ✔ 〔行為〕多分頁：兩分頁交錯落子（A 走、B 接著走、A 再走…）不會互蓋：步數一路增加、兩邊看到同一盤
- ✔ 〔行為〕多分頁：兩分頁幾乎同時落子（B 還沒收到 storage 事件）＝B 那一步不算、不覆蓋，提示「另一個分頁剛下了一步」並改看最新
- ✔ 〔行為〕多分頁：事件已經到了但 B 畫面還是舊的（還沒重新讀）＝一樣不算那一步
- ✔ 〔行為〕多分頁：兩個分頁都替電腦算了一步（寫入的那一刻才撞）＝後寫的不覆蓋（版本號擋下），丟掉自己那份
- ✔ 〔行為〕多分頁：另一個分頁在同一盤走了一步＝不提示換盤；開了別盤（同一種）＝提示一次、原本那盤留備份、紀錄有「被另一個分頁換盤」可以 ↩ 回去
- ✔ 〔行為〕多分頁：另一個分頁開了別種棋＝原本那盤收進 xq_play2（不另存備份），一樣可以 ↩ 回去
- ✔ 〔行為〕多分頁：被清掉（讀檔、開新旅程、localStorage.clear）＝提示、記「清掉了」，不留備份；別的鍵、sessionStorage 的事件、本來就沒載入的分頁都不動
- ✔ 〔行為〕崩潰：寫入時 setItem 丟例外（空間不足）＝舊的那版原封不動；重開回到最後一個完整存檔，紀錄有「存檔失敗」「重開後接續」
- ✔ 〔行為〕崩潰：xq_play 壞掉（JSON 斷在一半）＝重開改讀 xq_playPrev（上一個完整存檔）、寫回去，紀錄有「改讀上一份完整存檔」；兩份都壞＝開新的、不當掉
- ✔ 〔行為〕保存紀錄：事件順序（新的在前）、連續自動存檔合成一筆、最多 20 筆、不存棋譜
- ✔ 〔原始碼〕開頭畫面 menu 照 tsmMenu 排、fwNeed 走 tsmFirst、journeyStart 只在 had 或沒進度時清、local.js 舊分頁不寫回

### test-retention.js

- ✔ 〔行為〕collect-anon：KEEP 期限照核准的表
- ✔ 〔行為〕collect-anon：pruneFile 刪掉超過期限、沒有 at、看不懂的行，其他原樣留著
- ✔ 〔行為〕學習進度開關：lrnAnonType 只把 stk、cpu 以外的算成學習資料
- ✔ 〔行為〕學習進度開關：開著時照常排隊；關掉後 fun／tal／quiz／cj／rd 都不排隊，stk、cpu 不受影響
- ✔ 〔行為〕學習進度開關：dropIRT(lrnAnonType) 丟掉排隊中的學習資料，留下 stk、cpu；dropIRT("cpu") 舊用法照舊
- ✔ 〔原始碼〕設定頁：隱私段有「📈 匿名送出學習進度」開關，關掉時用 dropIRT(lrnAnonType)
- ✔ 〔行為〕刪除請求編號：D-年月日-四碼（W338），四碼不含 0 O 1 I L
- ✔ 〔行為〕刪除請求：送一筆「🗑 刪除請求」（編號＋裝置代號）、清掉大廳上線狀態與戰績摘要、關掉玩家登記、手機記住編號
- ✔ 〔行為〕刪除請求：沒網路先排隊（顯示排隊中），有網路補送、收件處回條後變成已送出；沒連上大廳就請開發者清
- ✔ 〔行為〕W226 刪除請求：連得上網卻到不了收件處 → 不標已送出、排進佇列；收件處通了補送才變已送出
- ✔ 〔行為〕mqtt-prune：戰績摘要 90 天、棋譜 30 天（at 和 tk 取較晚），沒有時間不清
- ✔ 〔行為〕mqtt-prune：刪除請求 --id 不看期限，只清這個人的戰績摘要和他下過的棋
- ✔ 〔行為〕mqtt-prune：房間名稱
- ✔ 〔行為〕sheet-retention.gs：預設只預覽（不動原資料），列出該清的列；補「處理完成日」
- ✔ 〔行為〕sheet-retention.gs：RET_APPLY＝true 整列清空（列號不動）；停權名單讀不到就不清檢舉
- ✔ 〔行為〕sheet-retention.gs：刪除請求依裝置代號清（刪除請求那列留著、標成處理完；別人檢舉他的不清）

### test-review-audit-1210.js

- ✔ 〔行為〕①iOS：外掛物件問什麼都回 function，照登記的方法只列 Apple
- ✔ 〔行為〕②Android 兩種都登記就都列；沒有登記資料照舊看方法
- ✔ 〔行為〕③標題卡片：沒有 Google，有刪除帳號入口
- ✔ 〔行為〕④兒童模式：寫明刪除帳號要先關掉；存檔時重畫帳號段
- ✔ 〔行為〕⑤英文說明文件四份、兩句漏翻
- ✔ 〔行為〕⑥小帥身上的棋子字不翻，泡泡照翻
- ✔ 〔行為〕⑦改壞驗證
- ✔ 〔行為〕⑧序局的提示棋指正解那顆俥；別的對局照舊問引擎
- ✔ 〔行為〕⑨寶物袋、提示棋說明的英文

### test-review-e-1117.js

- ✔ 〔待分類〕1 主線：原生 App 不出現「第N章即將開放」、不跳「這一章即將開放」；網頁版照舊
- ✔ 〔待分類〕2 玩家登記：原生版沒選過＝不送、自己打開才送；網頁版沒選過＝照舊送、關掉不送
- ✔ 〔待分類〕3 設定：原生版說明文件只開白名單（至少隱私、家長、授權、棋規、聯絡支援，進階與證據類不開）；網頁版全部照舊
- ✔ 〔待分類〕4 老闆鍵：原生版開關不出現、快捷鍵不觸發；網頁版照舊
- ✔ 〔待分類〕5a 震動說明、分享視窗的安裝教學、舊 WebView 提示：原生版不提 Android；網頁版照舊
- ✔ 〔待分類〕5b 文件標記：web-only／app-only 成對、art 跟 site 兩份一樣；轉換後不留標記
- ✔ 〔待分類〕5c 原生 App 開得到的說明文件都沒有 Android、Google Play、F-Droid、安卓；網頁版 foss.md 照舊
- ✔ 〔待分類〕5d m/*.js 的字串常值裡，Android 只剩下：裝置判斷、Android 原生 App 的舊 WebView 提示、網頁版的震動說明、網頁版的 Android 文件按鈕
- ✔ 〔待分類〕6 已知限制、隱私：原生版顯示原生版的寫法；網頁版照舊
- ✔ 〔待分類〕7 星樞棋局直橫皆滿版；塔防原生版不顯示轉向提示
- ✔ 〔待分類〕8a 00-util：原生版只替 data/ 向 CDN 補抓，engine/ 不補；網頁版 data/、engine/ 都補
- ﹣ 略過 〔待分類〕8b native-bridge.js：本機抓不到時，data/ 改抓 CDN，engine/ 照原本的錯誤回報、不向網路要；三份副本一樣（略過原因：沒有 iOS 建置產物 xiangqi-ios/www、ios/App/App/public、capacitor.config.json（cap sync 產生，.gitignore 不進倉庫））
- ✔ 〔待分類〕9 開場畫面「⚔ 新的旅程」切英文有翻譯（內建字典，原生、網頁都一樣）
- ﹣ 略過 〔待分類〕10 原生設定：loggingBehavior＝none、CFBundleLocalizations 有 en、CAPACITOR_DEBUG 只在 Debug 設定檔（略過原因：沒有 iOS 建置產物 xiangqi-ios/www、ios/App/App/public、capacitor.config.json（cap sync 產生，.gitignore 不進倉庫））
- ﹣ 略過 〔待分類〕11 審查備註：檢舉封鎖、入口名稱照實際畫面，中英都有，4000 字以內（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕12a 首頁入口、設定房間、新手營、意見回饋的場景標籤都是 .shp-spot，07z 的透明點選範圍（至少 44×44、不重疊）照樣套到
- ✔ 〔待分類〕12b 意見回饋：青銅匭三個口、類型小籤加透明點選範圍（看起來不變），算出來不重疊、比原本大
- ✔ 〔待分類〕12c 3D 棋盤鏡頭鈕（34×34、間隔 6）、🎥 視角鈕：透明點選範圍 44 寬、相鄰剛好不重疊；樣式在 06-cpu 自己注入
- ﹣ 略過 〔待分類〕13 大廳安全須知寫實際的按鈕名稱；系統分頁隱私卡片直接有「刪除這支手機的全部資料」（兩版都有，沿用兩次確認）（略過原因：沒有 xiangqi-db/i18n-en.json（只放 CDN））

### test-review-kidmode-1209.js

- ✔ 〔行為〕兒童模式不叫 App 內評分視窗
- ✔ 〔行為〕改壞驗證：rvKid 永遠回 false 時檢查要失敗

### test-roster-bottom-strip-1205.js

- ✔ 〔行為〕xqBars 設 --xqBF：有底欄＝底欄高、沒底欄＝0
- ✔ 〔行為〕07x3-rostermap.js 滿版面板貼到底（不露出後面的場景）
- ✔ 〔行為〕07s4-passmap.js 滿版面板貼到底（不露出後面的場景）
- ✔ 〔行為〕10c-deskmap.js 滿版面板貼到底（不露出後面的場景）
- ✔ 〔行為〕07y4-termsmap.js 滿版面板貼到底（不露出後面的場景）
- ✔ 〔行為〕改壞驗證：退回 --xqB、--xqBF 一律等於 B、條款拿掉讓位，都抓得到

### test-route-trunc-1217.js

- ✔ 〔行為〕截在 % 編碼中間的分享網址：route 算路徑不丟例外，解不開的那段照原字
- ✔ 〔原始碼〕route() 裡、OuyuPage 的 id 不再有裸的 decodeURIComponent（第二次解碼遇到 % 也會丟）
- ✔ 〔行為〕改壞驗證：route 改回 map(decodeURIComponent)，截斷的網址就丟 URIError
- ✔ 〔行為〕canju 路由（12/20 收尾）：題號那段第一次解成 % 開頭的殘段，第二次解碼不丟 URIError、照原字交給 CanjuPlay；改回 decodeURIComponent 就丟

### test-rpn-name-report-1213.js

- ✔ 〔行為〕排程：第 8 秒記基準、每 20 秒比一次
- ✔ 〔行為〕① 第 8 秒前不動；沒變不送；取名後送一次；同一組值不重送
- ✔ 〔行為〕② 對外名字（稱號）、段位、裝置代號變了也補送
- ✔ 〔行為〕②' 沒有大廳（XQNet、稱號都沒有）也照樣比名字
- ✔ 〔行為〕③ reportPlayer 出錯不卡住；送的過程中又變了，送完下一輪再補
- ✔ 〔行為〕④ 真的 reportPlayer：開 App 送一筆沒名字的，取名後補一筆有名字的
- ✔ 〔行為〕④ 離線送不出去：同一組值不會每 20 秒再送一筆
- ✔ 〔行為〕④ 兒童模式、關掉玩家登記：取名也不送

### test-rule-handshake.js

- ✔ 〔行為〕old rule version invitation is declined before a game starts
- ✔ 〔行為〕other rule version acceptance cannot start a game
- ✔ 〔行為〕new invitations publish the exact adjudicator version
- ✔ 〔行為〕matching version invitation reaches the normal invite handler
- ✔ 〔行為〕mid-game rule version changes are rejected
- ✔ 〔行為〕new client does not timeout or rate a resumed legacy game

### test-ruleset-cases.js

- ✔ 〔行為〕局例清單：至少 8 個；長將、長捉、一將一捉、閒著循環各至少 1 個；每個都附 FEN 與條文出處
- ✔ 〔行為〕C1〔長將〕單方一子長將（俥四平五、將５平６…）：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判黑勝
- ✔ 〔行為〕C1〔長將〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C1〔長將〕對照 113 年版條文：一致——棋例細則 1（圖 2.4-1a）：單方長將者須變著，不變作負
- ✔ 〔行為〕C2〔長將〕二將一還將：紅方步步將，黑方一將一閒：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判黑勝
- ✔ 〔行為〕C2〔長將〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C2〔長將〕對照 113 年版條文：一致——棋例細則 3：二將一還將，長將者犯例
- ✔ 〔行為〕C3〔長捉〕一子長捉無根子：俥捉無根包：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判黑勝
- ✔ 〔行為〕C3〔長捉〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C3〔長捉〕對照 113 年版條文：一致——棋例細則 8：除帥（將）、兵（卒）外，一子長捉一無根子犯例
- ✔ 〔行為〕C4〔長捉〕長捉真根子：俥捉有車保護的包：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判和
- ✔ 〔行為〕C4〔長捉〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C4〔長捉〕對照 113 年版條文：一致——棋例細則 13：長捉有根子未犯例；總綱 6：長捉真根子未犯例
- ✔ 〔行為〕C5〔長捉〕炮長捉有根車：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判黑勝
- ✔ 〔行為〕C5〔長捉〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C5〔長捉〕對照 113 年版條文：一致——棋例細則 11：傌（馬）、炮（包）長捉一有根車犯例
- ✔ 〔行為〕C6〔長捉〕帥長捉無根包：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判和
- ✔ 〔行為〕C6〔長捉〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C6〔長捉〕對照 113 年版條文：一致——棋例細則 10（圖 2.4-10a）：帥（將）、兵（卒）長捉未犯例，雙方不變作和
- ✔ 〔行為〕C7〔長捉〕同類子：俥長捉被牽制、不能離線的車：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判待核
- ✔ 〔行為〕C7〔長捉〕臺灣規程原型：同樣待核
- ✔ 〔行為〕C7〔長捉〕對照 113 年版條文：不同（已知差異）——棋例總綱 7：長捉同類子未犯例，但該子如受牽制不能離線時，仍作為長捉論，亦犯例
- ✔ 〔行為〕C8〔長捉〕雙方長捉：紅馬捉車、黑車捉馬：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判待核
- ✔ 〔行為〕C8〔長捉〕臺灣規程原型：同樣待核
- ✔ 〔行為〕C8〔長捉〕對照 113 年版條文：不同（已知差異）——表 2.2-1、第二節 C-2：雙方長捉，經三次循環仍不變著，可判作和
- ✔ 〔行為〕C9〔一將一捉〕一將一捉：炮將軍、再捉車：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判和
- ✔ 〔行為〕C9〔一將一捉〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C9〔一將一捉〕對照 113 年版條文：一致——棋例總綱 2、細則 6：一將一捉或多將一捉均未犯例
- ✔ 〔行為〕C10〔閒著循環〕一將一閒（俥七進一、士５退４…）：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判和
- ✔ 〔行為〕C10〔閒著循環〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C10〔閒著循環〕對照 113 年版條文：一致——棋例細則 7（圖 2.4-7）：一將一閒未犯例，雙方不變應判和局
- ✔ 〔行為〕C11〔閒著循環〕雙方閒著來回走：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判和
- ✔ 〔行為〕C11〔閒著循環〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C11〔閒著循環〕對照 113 年版條文：一致——第二節 C-3：雙方未犯例，經三次循環仍不變著，可判作和
- ✔ 〔行為〕C12〔閒著循環〕兵長捉無根車（兵是閒）：局面合法、一輪循環還不判、兩輪循環千秋休閒規則判和
- ✔ 〔行為〕C12〔閒著循環〕臺灣規程原型：不自動判，改成提示協議，原判留在 base
- ✔ 〔行為〕C12〔閒著循環〕對照 113 年版條文：一致——棋例細則 10（圖 2.4-10b）：兵長捉無根車未犯例；術語「捉」說明二：兵卒攻擊將帥以外任何一子為閒
- ✔ 〔行為〕C13〔和棋判定〕自然限著：第 100 著未吃子，兩套棋規都還不判和（113 年版此時可經裁判判和＝已知差異）；第 120 著兩套都判和
- ✔ 〔行為〕棋規設定：原型棋規不管怎麼要求、怎麼手改，都拿不到 ranked；計分只認千秋休閒規則的 ranked
- ✔ 〔行為〕晉級賽：設定選了臺灣原型，晉級賽照樣用千秋休閒規則 ranked；非晉級的挑戰電腦才用原型、而且是 casual
- ✔ 〔行為〕中途離開算輸（forfeit）：正常的晉級賽照扣分；存檔被手改成原型棋規的晉級賽，中途離開也不動積分（跟結束不計分同一關）
- ✔ 〔行為〕舊版晉級賽存檔（沒有 rc）：當千秋休閒規則 ranked，中途離開照扣分
- ✔ 〔行為〕線上積分：對局的 rc 不管是原型、手改成 ranked 的原型、還是不認得的棋規，棋規這一關都擋下；能計分的對局一定照千秋休閒規則判
- ✔ 〔行為〕線上積分：手改成 ranked 的原型對局下完，record 不寫積分
- ✔ 〔行為〕臺灣棋規正式版：註冊表標「已實作、可計分」，條文出處寫明；原型標 hidden（設定頁不列），仍不計分
- ✔ 〔行為〕C1〔長將〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判黑勝，跟 113 年版條文一致——棋例細則 1（圖 2.4-1a）：單方長將者須變著，不變作負
- ✔ 〔行為〕C2〔長將〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判黑勝，跟 113 年版條文一致——棋例細則 3：二將一還將，長將者犯例
- ✔ 〔行為〕C3〔長捉〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判黑勝，跟 113 年版條文一致——棋例細則 8：除帥（將）、兵（卒）外，一子長捉一無根子犯例
- ✔ 〔行為〕C4〔長捉〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判和，跟 113 年版條文一致——棋例細則 13：長捉有根子未犯例；總綱 6：長捉真根子未犯例
- ✔ 〔行為〕C5〔長捉〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判黑勝，跟 113 年版條文一致——棋例細則 11：傌（馬）、炮（包）長捉一有根車犯例
- ✔ 〔行為〕C6〔長捉〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判和，跟 113 年版條文一致——棋例細則 10（圖 2.4-10a）：帥（將）、兵（卒）長捉未犯例，雙方不變作和
- ✔ 〔行為〕C7〔長捉〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判黑勝，跟 113 年版條文一致——棋例總綱 7：長捉同類子未犯例，但該子如受牽制不能離線時，仍作為長捉論，亦犯例
- ✔ 〔行為〕C8〔長捉〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判和，跟 113 年版條文一致——表 2.2-1、第二節 C-2：雙方長捉，經三次循環仍不變著，可判作和
- ✔ 〔行為〕C9〔一將一捉〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判和，跟 113 年版條文一致——棋例總綱 2、細則 6：一將一捉或多將一捉均未犯例
- ✔ 〔行為〕C10〔閒著循環〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判和，跟 113 年版條文一致——棋例細則 7（圖 2.4-7）：一將一閒未犯例，雙方不變應判和局
- ✔ 〔行為〕C11〔閒著循環〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判和，跟 113 年版條文一致——第二節 C-3：雙方未犯例，經三次循環仍不變著，可判作和
- ✔ 〔行為〕C12〔閒著循環〕臺灣棋規正式版：一輪、兩輪循環不判，三輪循環判和，跟 113 年版條文一致——棋例細則 10（圖 2.4-10b）：兵長捉無根車未犯例；術語「捉」說明二：兵卒攻擊將帥以外任何一子為閒
- ✔ 〔行為〕臺灣棋規正式版：兩輪循環後輪到犯例方走，預警「再走就判負」；沒犯例的循環不預警
- ✔ 〔行為〕C13〔和棋判定〕臺灣棋規正式版：第 99 著不判，第 100 著未吃子判和（第三章第四節，App 代替裁判審查）
- ✔ 〔行為〕晉級賽：設定選臺灣棋規正式版，晉級賽就用它、而且計分（ranked）；中途離開照扣分
- ✔ 〔行為〕線上：雙方都選臺灣棋規正式版＝計分局（棋規這一關放行）；只有一方選＝友誼賽、照千秋休閒規則判、不計分
- ✔ 〔原始碼〕〔文件〕rules.md 兩份一樣，寫了 113 年版來源、差異表、這支測試

### test-ruleset.js

- ✔ 〔行為〕註冊表：預設千秋休閒規則（可計分）；臺灣規程只是原型（不計分），差異條目分清楚已查證／未查證
- ✔ 〔行為〕ruleConfig：欄位齊全、凍結；原型棋規要 ranked 也只給 casual
- ✔ 〔行為〕ruleConfigOf：舊存檔沒有 rc 補預設＋目前裁判版本；手改成原型 ranked、不認得的棋規都被擋；舊的裁判版本照存檔留著（指紋）
- ✔ 〔行為〕千秋休閒規則（沒有 rc 或 rc＝qiqiu_casual）：長將、長捉照判負，閒著判和——跟加棋規以前一樣
- ✔ 〔行為〕臺灣規程（原型）：長將第 3 次重複不判負，改成待核提示（policy＝prompt_agree），原本的判決留在 base 供追溯
- ✔ 〔行為〕臺灣規程（原型）：長捉也改提示；閒著、一將一捉的判和條文未查證，也改提示、不自動判和
- ✔ 〔行為〕臺灣規程（原型）：存檔讀回（stateRebuild）得到同一個待核；變著跳出循環，提示就消失
- ✔ 〔行為〕棋規不影響將死、困斃、無進攻子力
- ✔ 〔行為〕repetitionWarning：長將那方收到 loss 事件，判詞跟裁判再走一圈的判決一字不差；被將的一方、閒著、一將一捉不發
- ✔ 〔行為〕repetitionWarning：照這盤的棋規——臺灣原型的長將只發 review（提示協議），不發 loss；noPerp 關卡的長將不發
- ✔ 〔混合〕畫面的 repWarn 只照 core 的預警事件顯示：不自己重播、不呼叫 judgeState／stateRebuild、不看每步 ck／ch
- ✔ 〔原始碼〕全 App 沒有地方再用每步的 ck／ch 標記推輸贏（Gemini 說的「ck || ch 判負」）
- ✔ 〔行為〕舊存檔（沒有 rc）：讀回來補千秋休閒規則＋目前裁判版本
- ✔ 〔行為〕設定選臺灣原型：挑戰電腦（非晉級賽）用原型、同機對下、車輪戰也是；晉級賽、擂台、石桌往事一律千秋休閒規則
- ✔ 〔行為〕開局後改設定不影響這盤（rc 是開局時寫死的指紋）
- ✔ 〔行為〕晉級賽照常計分；存檔被手改成臺灣原型的晉級賽，讀回變 casual、結束不計分
- ✔ 〔行為〕邀請帶上自己的棋規 rs（預設千秋休閒規則）
- ✔ 〔行為〕雙方都是千秋休閒規則（或對方是沒帶 rs 的舊版）：ranked，棋規這一關放行、不跳友誼賽提示；沒有 rc 的舊對局也放行
- ✔ 〔行為〕棋規不同、或雙方都選原型：照樣開局但只算友誼賽（casual），跳一次提示，結束不計分
- ✔ 〔行為〕下到一半棋規設定被換掉：拒收；裁判版本不同照舊拒收
- ✔ 〔行為〕線上對局的判法照 G.rc：XQ_netCheck 帶 rc 時用那盤的棋規
- ✔ 〔原始碼〕rules.md：art/docs 與 site/data/docs 兩份一樣，有寫棋規註冊表、原型不計分

### test-salon-river-1220.js

- ✔ 〔行為〕(a) 河界資料：九朝用 RIVER_IMG 同一張、隋五代元用 riverGlyphs、經典給格線色；parkLook0 交出、park3d 接上
- ✔ 〔行為〕(b) 寫實棋盤：朝代圖貼滿河界那一格、比例 8:1、沒有楷體字疊上去；經典照平面原字樣，翻面對調
- ✔ 〔行為〕(c) 平面棋盤河界那段跟 main 逐字相同
- ✔ 〔行為〕(d) 目前畫風的 3D 棋盤路徑不變
- ✔ 〔行為〕改壞驗證：拿掉河界圖、改回楷體、不用字圖、parkLook0 不交、平面被改、目前畫風也重畫，對應檢查都要紅

### test-salon13-real-1220.js

- ✔ 〔行為〕(a) 目前畫風：不建棋席、不讀 park3d-real，每個分岔照 main 原本那條
- ✔ 〔行為〕(b) 寫實畫風：經典站＋十二朝各讀自己那 12 張（13×12＝156），貼圖貼上、棋盤用寫實素底、dispose 釋放
- ✔ 〔行為〕(c) 寫實缺圖：家具留實色、棋盤照原本 drawBoard、樹退 data/park3d 原圖；只缺一張其餘照樣寫實
- ✔ 〔行為〕(d) 排除：黑洞巨盤、室內、橋上、星空環景、沒設計的朝代不建；高對比、色弱、自選棋盤、自訂棋盤圖照原本棋盤
- ✔ 〔行為〕改壞驗證：拿掉寫實判斷、拿掉退圖、拿掉排除，對應檢查都要紅
- ✔ 〔行為〕(e) 寫實棋席的燈火微閃：繪製迴圈每幀呼叫 salon.tick(s)，目前畫風 salon＝null 不呼叫
- ✔ 〔行為〕改壞驗證：拿掉 salon.tick 呼叫要紅

### test-save-file.js

- ✔ 〔行為〕〔存檔檔案〕往返一致：v2 帶 64 位 16 進位的 SHA-256 檢查碼，讀回來跟原本一字不差、標「已驗證」
- ✔ 〔行為〕〔存檔檔案〕被改過：slot 那一段任何一個位置改一個字元，都不會被當成驗證過的照收；改內容（格式還對）的明說「被改過」
- ✔ 〔行為〕〔存檔檔案〕截斷（沒下載完）：拒收，訊息說檔案不完整
- ✔ 〔行為〕〔存檔檔案〕v1 舊檔（沒有檢查碼）照收，但標「未驗證」；不是存檔、比這版新的拒收
- ✔ 〔行為〕〔存檔檔案〕不能算 SHA-256 的瀏覽器：匯出時 sha 寫 null、讀入照收但標未驗證；它匯出的檔案到能驗的手機也照收（未驗證）
- ✔ 〔原始碼〕〔存檔檔案〕匯出用 saveFilePack、讀入用 saveFileRead，讀入失敗用視窗說原因

### test-scene-wide-camp.js

- ✔ 〔行為〕條目：經典版、原圖版兩個白天鍵都登記（共用座標、各自的圖）；夜景照日間條目登記（#173）；SCW_CDN 還是 false＝正式玩家照舊原圖
- ✔ 〔行為〕橫式座標：13 面旗（跟原本一樣多）、31 個路線點都在圖裡；入口 cpF1～cpF13 照旗面算 %；相鄰路線點不會隔太遠（一條連續的路）
- ✔ 〔行為〕走路：每面旗對到離旗腳最近的路線點（偏移 ×2560/768），旗腳點大致沿著路線前進；這一課的起點、看的方向照原本的規則
- ✔ 〔行為〕出口：橫式圖記憶名 campL:*，從 w0（左下營寨）往左走出去；原圖的 camp:* 不動
- ✔ 〔行為〕座標照量好的 json（output/w107-ipad/l1610/campmap/camp_day_classic_l1610.json）：頭尾和中間幾個點寫死比對
- ✔ 〔混合〕07y2 接線：開頁先量（scwPre）、掛 07sw（13 面旗）、換圖重掛走路時換成這一課的 cpCfgL 和記憶名；旗在橫式圖上換小一點

### test-scene-wide-gm.js

- ✔ 〔混合〕條目：經典版、原圖版、漢版、魏晉版四個白天鍵都登記、各自的圖；夜景照日間條目登記（#173）；SCW_CDN 還是 false＝正式玩家照舊原圖
- ✔ 〔行為〕畫心四角照量好的 json：經典版、原圖版 7 幅共用、漢版另給 7 幅、魏晉版 6 幅；每幅凸四邊形、順時針、在圖裡；越往長廊深處越小
- ✔ 〔行為〕gm2G：原圖照 GM2_Q（768 寬、6 幅），橫式圖照各自條目的 q（7／7／6 幅）；沒開開關照原圖
- ✔ 〔行為〕入口與走路：入口在第三幅畫前、走路節點在圖裡、點入口要去的節點都有；漢版另一套（對齊不可信）；小人越近越大
- ✔ 〔混合〕07y6 接線：開頁先量（scwPre）、畫心幾幅照現在用的那張圖（換圖時 apply 重排、i%款數輪流貼）、掛 07sw（入口 gm2Go、走路前綴 gm2）、橫式圖用條目的走路設定

### test-scene-wide-l1610.js

- ✔ 〔行為〕選圖：iPad 橫向、Duo 攤開橫拿換橫式圖；手機橫放、iPad 直向、接近正方形、太矮都照舊原圖
- ✔ 〔行為〕圖網址 → 鍵；條目要 ready、或開發用開關，載不到過的不再用
- ✔ 〔行為〕錯棋重練條目：座標都在圖內、走路的邊和小動作都接得到節點、入口四個都有
- ✔ 〔行為〕每一頁條目：檔名是原圖加 _l1610、2560×1600、入口出口在圖內、走路的邊和小動作接得到節點、每個入口都有角色走過去（有走路角色的頁）
- ✔ 〔行為〕07w7 天氣：登記表裡的橫式圖用自己的範圍（像素＝橫式圖），首頁 home_l1610 照原本找
- ✔ 〔行為〕換圖：iPad 橫向原地換成橫式圖、入口和出口換座標；圖載好才排；轉回直向換回原圖、座標還原；載不到退回原圖
- ✔ 〔行為〕審查 #155：開頁時就是橫式圖（scwPre），圖載不到要退回原圖；onerror 沒接到、scwSync 看到載完沒寬也一樣退回
- ✔ 〔行為〕審查 #155 複審：載入 00-util 真正的 CDN 補抓監聽；橫式圖同源 404 時先等 CDN 那次，CDN 也失敗才退回原圖，退回後原圖還能再去 CDN 補抓
- ✔ 〔行為〕Android 平板預驗：開頁就是橫式圖、圖還在載時，載好要叫 07fl 再排一次（不然停在未排版、標籤看起來偏掉）
- ✔ 〔行為〕審查 #155：手機、直向從來沒換過圖時，07sw 不動標籤和出口（不清 00-util、07w9 記的原位）
- ✔ 〔行為〕走路設定：橫式圖換節點、邊、小動作，其他照原圖那份；原圖那份不被改到
- ✔ 〔混合〕原始碼：07fl 排版前先問 scwSync、安全區照條目；07w7、07w6、07y8 接上；m.html 在 07fl 前面載入
- ✔ 〔行為〕千秋盃報名紅幔、垂簾布幕：直式換直圖、iPad 橫向換 _l1610；圖載好時橫直已經切換就不換；垂簾的燈照條目 fx.lamp，原圖照 HUB_LAMP.battle

### test-scene-wide-open.js

- ✔ 〔行為〕條目：經典版、原圖版兩個白天鍵都登記（共用座標、各自的圖）；夜景照日間條目登記（#173）；SCW_CDN 還是 false＝正式玩家照舊原圖
- ✔ 〔行為〕橫式座標：5 個入口、出口在圖裡；棋枰、紙籤四角是凸四邊形、順時針；兩冊、手卷在圖裡；朱冊在棋枰左、墨冊在棋枰右
- ✔ 〔行為〕走路設定：節點在圖裡、邊與跳點只用到有的節點、點入口要去的節點都有；動作照原本（招牌開局歡呼、其他待機）
- ✔ 〔行為〕照現在用的那張圖擺：原圖照 KJ2_*（跟改之前 kj2Pc 一樣），橫式圖照條目 fx，偏移 ×(2560/768)
- ✔ 〔行為〕座標照量好的 json（output/w107-ipad/l1610/openmap/open_day_classic_l1610.json）：抽幾個點寫死比對
- ✔ 〔混合〕07z3 接線：開頁先量（scwPre）、掛 07sw（5 個入口、走路前綴 kj2、換圖時重貼棋枰紙籤和印記）、橫式圖用條目的走路設定；換了走路設定最會輸那一冊照舊揮手

### test-scene-wide-stat.js

- ✔ 〔行為〕條目：經典版、原圖版兩個白天鍵都登記（共用座標、各自的圖）；夜景照日間條目登記（#173）；SCW_CDN 還是 false＝正式玩家照舊原圖
- ✔ 〔行為〕橫式座標：5 個入口、出口在圖裡；榜面是長方形、比例跟原圖榜面相近（SVG 不會被壓扁太多）；棋桌四角凸、順時針、在榜面右下；棋桌熱區蓋住棋桌；紗燈在榜面右上
- ✔ 〔行為〕走路設定：節點在圖裡、邊只用到有的節點、點入口要去的節點都有；動作照原本（待機）
- ✔ 〔行為〕照現在用的那張圖擺：原圖照 JZ2_*（榜面位置跟改之前 /7.68、/13.76 一樣，棋桌熱區照原本 74.7／71.5／24.2／7.8），橫式圖照條目 fx
- ✔ 〔行為〕座標照量好的 json（output/w107-ipad/l1610/statmap/stat_day_classic_l1610.json）：抽幾個點寫死比對
- ✔ 〔行為〕jz2Place 實跑：榜面和榜面熱區（第一個 .jz2-hit）同一格、棋桌熱區（第二個）照 hitTbl；原圖照舊、橫式圖照條目（#159 審查建議 1：兩個熱區對調要紅）
- ✔ 〔混合〕07z2 接線：開頁先量（scwPre）、掛 07sw（5 個入口、走路前綴 jz2、換圖時重擺榜面熱區棋桌、重畫紗燈字）、橫式圖用條目的走路設定

### test-scene-wide-study.js

- ✔ 〔行為〕條目：經典版、原圖版兩個白天鍵都登記（共用一套座標、各自的圖）；夜景照日間條目登記（#173）
- ✔ 〔行為〕橫式座標：14 個入口跟原圖同一組 id、都在 2560×1600 裡、錨點在範圍上緣；亮格 12 格；消寒圖、輿圖、爐煙、新信朱點都落在各自入口的範圍裡
- ✔ 〔行為〕原圖照舊：消寒圖素梅、輿圖 13 站畫出來跟改之前一樣；橫式圖用自己那一框、viewBox 換成 2560×1600
- ✔ 〔行為〕選圖照整個畫面量：iPad 橫向換橫式圖（換完重畫疊圖），轉回直向換回原圖；手機橫放、沒開開關照舊原圖
- ✔ 〔行為〕07fl 問 scwSync：書齋牆用橫式圖回 "wait"（滿寬往下捲，不 cover）、原圖回 null；別頁照 07sw 原本的 scwSync
- ✔ 〔行為〕橫式圖載不到：記 SCW_BAD、退回原圖；這次開 App 不再試
- ✔ 〔行為〕座標照量好的 json（output/w107-ipad/l1610/studymap/study_day_classic_l1610.json）：抽幾個點寫死比對；輿圖圈照畫心寬等比放大（#159 審查建議 3）
- ✔ 〔混合〕07z4 接線：開頁先量（scwPre）、掛 07sw（換圖時 apply 重畫疊圖）、轉向自己再問一次；走路角色只在原圖掛；物件說明照原圖座標（07w6 遇到橫式圖自己關）

### test-scene-wide-xsm.js

- ✔ 〔行為〕條目：外景白天、冬景、茶坊、茶坊冬景四個鍵都登記、各自的圖；外景兩張、茶坊兩張各自共用座標；夜景沒有；SCW_CDN 還是 false＝正式玩家照舊原圖
- ✔ 〔行為〕座標整組照量好的值：外景 5 個入口、13 個藏點（數量跟原圖一樣）、走路 look0／N／E／HS；茶坊暗棋、4 塊小帥禁區
- ✔ 〔行為〕藏點、茶坊禁區照現在用的那張圖：原圖照 XSM_HIDE、XSM_TEA_NOBOT，橫式圖照條目
- ✔ 〔行為〕日夜、換季換圖（xsmScwTo）：橫向白天→換成橫式圖；轉夜景（沒條目）→ 07sw 退回原圖；冬景↔白天都是橫式圖時直接換成另一張橫式圖；沒掛 07sw＝照舊原圖網址
- ✔ 〔原始碼〕07xsm 接線：外景、茶坊開頁先量（scwPre）、圖照 pre.src、掛 07sw（入口、apply 重擺棋子／重畫禁區）；每分鐘換圖走 xsmScwTo；找棋子照當下的藏點；橫式茶坊不畫雨
- ✔ 〔混合〕外景開頁就是橫式圖：xsmScwO 建的設定交給真的 07sw scwMount → 5 個入口照條目擺、走路照條目、apply 重擺棋子；橫式圖載不到退回原圖 src0、記 SCW_BAD
- ✔ 〔行為〕外景換圖預載失敗（xsmSwapBad）：橫式冬景圖壞了＝記 SCW_BAD、退回原圖，不把白天原圖記成壞的；原圖冬景壞了才照 11/17 記 XSM_BAD.wd、白天原圖壞了記 d
- ✔ 〔行為〕茶坊每分鐘（xsmTeaTick）：沒掛 07sw＝原圖網址；掛著、橫向＝照鍵換成冬景的橫式圖、記冬天；要 07sw 換的（回 null）不自己動 img；網址一樣不動
- ✔ 〔行為〕開頁（xsmPre、xsmImg、xsmPageScw）實跑：橫向＝圖框帶 data-scw、圖一開始就是橫式圖、入口照條目、走路照條目、擺今天那顆棋子；直向＝原圖、入口不動
- ✔ 〔行為〕00-util 補抓過 CDN 之後（cdnTry、src 是 XQ_CDN＋相對路徑）：外景 xsmSwap、茶坊 xsmTeaTick 每分鐘不會把好好的圖當壞圖；換季照 CDN 網址預載、換上

### test-scene-wide-yz.js

- ✔ 〔行為〕條目：13 朝都登記（鍵＝原圖 yizhan/<朝>_f、圖 <朝>_f_l1610），跟 YZ_READY 一致；SCW_CDN 還是 false＝正式玩家照舊原圖
- ✔ 〔行為〕入口：經典有點將台、沒有景點；其他 12 朝有景點、沒有點將台；都在圖裡；量好的點寫死比對（清版景點挪開信箱）
- ✔ 〔行為〕走路：每朝節點在圖裡、邊只用到有的節點、點入口要去的節點都有、動作（旅人鞠躬、其他揮手、點將台歡呼）；有 look0（沒給的看向旅人）
- ✔ 〔行為〕13 朝座標整組照量好的值：入口 S、走路 h／N／E／HS 逐一相同
- ✔ 〔行為〕開頁就是橫式圖：yzScwTag 讓圖框一開始就帶 data-scw，07sw scwMount 一掛上入口就照條目擺；原圖照舊（#166 審查建議 2）
- ✔ 〔混合〕掛 07sw 的設定 yzScwO：key、src0 是原圖網址；開頁就是橫式圖、圖載不到時退回原圖（src0）；yzInn 用原圖 src 建它（#166 複審建議 1、2）
- ✔ 〔行為〕載入順序：07m 比 07w 早載入，最上層碰 SHW_YZ 會碰到暫時死區——SHW_YZ 一讀就丟錯也要能載入
- ✔ 〔行為〕記憶名：換圖重掛走路時，橫式圖用 yzL:<朝>（不套原圖的 yz:<朝> 出口表），原圖照舊 yz:<朝>
- ✔ 〔行為〕07p yzColor：用橫式圖（P.dataset.scw）不播進門水墨暈開；原圖照舊播
- ✔ 〔原始碼〕07m 接線：開頁先量（scwPre）、圖照 pre.src、掛 07sw（五種入口）、開頁就是橫式圖時先照條目掛走路（記憶名 yzL）；景點標籤在橫式圖縮成 2cqw

### test-season-card-1117.js

- ✔ 〔待分類〕〔純計算〕小籤的季節照節氣：立春、立夏、立秋、立冬起算
- ✔ 〔待分類〕〔行為〕首頁頂端「立冬」：小籤寫「冬天到了」，不是「秋天到了」；11/17 晚開發者選單「季節照節氣」起圖也是冬景，小帥照冬天那句
- ✔ 〔待分類〕〔照舊〕圖換季的那幾天（白露、小雪、立春、立夏），小籤跟以前一模一樣
- ✔ 〔待分類〕〔照舊〕換哪一張圖仍是 SW7_HSEA（sw7SeaNow 沒動）

### test-season-queue-1117.js

- ✔ 〔待分類〕〔排隊〕加到主畫面的視窗開著：換季小籤等它關掉才播（不會被蓋住、也不會 2 分鐘就放棄）
- ✔ 〔待分類〕〔排隊〕新手練習頁、卡片、主線電影、黑洞序章開著也等；開頭畫面照舊 2 分鐘放棄
- ✔ 〔待分類〕〔排隊〕小籤還在畫面上：加到主畫面先不問，小籤收掉才問
- ✔ 〔待分類〕〔原始碼〕小籤一出來就掛上 .sw7-slip（P.append），所以加到主畫面看得到它

### test-season-say-1117.js

- ✔ 〔待分類〕〔重現〕立冬：小籤冬天、圖也是冬景、小帥照冬天那句
- ✔ 〔待分類〕〔全節氣〕圖跟小籤一律同一季：小帥照那一季的 say（立秋、處暑、立冬也一樣）
- ✔ 〔待分類〕〔照舊〕圖換季那幾天（白露、小雪、立春、立夏）小帥那句跟以前一模一樣；飄的東西照圖的季節
- ✔ 〔待分類〕〔對照〕拿掉修補（舊 sw7SeaPlay 直接說 T.say）：立冬還是「柳樹都變黃了」

### test-secret-friends-1124.js

- ✔ 〔行為〕散佚手稿：點錯物件 20% 機會撿到（亂數 < .2）；每天最多 3 張、隔天重算；秘境棋友都找到了就不再掉
- ✔ 〔行為〕3 張手稿換一條線索：優先給還沒有線索的那一位，扣 3 張、記進 secretClue；不夠或都找到了換不了
- ✔ 〔行為〕雲河尋訪錄六位集滿：只發一次；沒有拓本送「雲河鎮石桌殘局拓本」（稀有），已經有稀有棋盤改送 3 枚將令；沒集滿不發
- ✔ 〔原始碼〕畫面接線：點錯物件撿手稿的提示、找到時檢查集滿並顯示尋訪錄進度、贏施耐庵必掉一張、秘境棋友清單有進度條與換線索鈕；新存檔鍵登記進存檔
- ✔ 〔原始碼〕老玩家補發拓本：「我的角色」與驛站兩份秘境棋友清單打開時都呼叫 secAllReward（它自己防重複）；我的角色清單顯示線索；驛站 6／6 改說明
- ✔ 〔行為〕老玩家補發：存檔已經六位都找到、還沒領過 → 第一次給拓本，第二次回 null；已經有稀有棋盤的改給 3 枚將令

### test-secret-friends2-1128.js

- ✔ 〔行為〕常遇春在哪一派：照日期決定（同一天每台裝置一樣）、十派之一、跟前一天一定不同派（跨月、跨年、閏年都算）；每 10 天一段，一段裡十派各一次
- ✔ 〔行為〕題目（真的 canju-set.json＋core.js）：只出《夢入神機》的二～三步殺（跟常遇春同屬明初）、照主變真的將死；同一天固定一題、換日會換
- ✔ 〔行為〕常遇春破陣流程：沒找到不出現；找到了只在今天那一派的山門小卡出現；接陣→進殘局頁 #/canju/cyc/<日>/<題號>；不看答案解開給修為（完美多 20）、一天只給一次；結束後收兵、隔天重來
- ✔ 〔行為〕常遇春：驛站小卡寫今天在哪一派、可以走去十州棋館；收兵後改寫明天換地方
- ✔ 〔行為〕張三丰太極借力：找到後石桌往事、擂台每盤多一次免費悔棋（跟航行難度的免費次數疊加）；用到太極那一次才跳提示；晉級賽、練習、挑戰電腦不算；沒找到照舊
- ✔ 〔行為〕沈萬三聚寶匯率：找到後每次走進驛站可以換一次（比點將台划算）；將令不夠、這次換過、線索都給過了都換不了而且不扣
- ✔ 〔行為〕小傳與相遇卡的好處說明：三位各一句；張三丰、沈萬三的傳說寫成「相傳」，常遇春不再說「十步」
- ✔ 〔行為〕英文：選 English 時，三組的小卡、說明、殘局頁字、吐司都是英文（沒有中文字）
- ✔ 〔行為〕存檔：sfzCy 補進 05b 的 JOURNEY_KEYS 與讀檔白名單 JK（不改 05b-save.js）；壞掉的存檔讀成乾淨的
- ✔ 〔原始碼〕接線：m.html 在 07z9m-vault.js 後面 include；07-legend 小傳、相遇卡、驛站小卡，07z9b 山門小卡，08b 寶物袋說明都用 typeof 接；檔案只用 LF、沒有 // 註解、名稱都是 sfz 開頭而且不撞名
- ✔ 〔行為〕改壞驗證：前一天同派不挪、修為不去重、換貨不看次數、太極不看有沒有找到、不收兵還能再進，都抓得到

### test-sg2-def-1117b.js

- ✔ 〔待分類〕〔第 17 項〕打之前：資料卡「防 31（士相護線 +10、護帥 ×1.2）」＝預覽的 c.D；預覽寫「防31→13」（打完實際降到多少）
- ✔ 〔待分類〕〔第 17 項〕打不動之後：資料卡「防 13（原本 31、被打降 18、士相護線 +10、護帥 ×1.2）」，跟預覽、實際扣血用同一個數
- ✔ 〔待分類〕〔第 17 項〕每一個打得到的敵子：資料卡的防禦＝預覽的 D（走幾步隨機局面都對）
- ✔ 〔待分類〕〔第 17 項〕紅方天賦加防不再誤寫「護帥」：寫「天賦 +N」，護帥照位置判斷
- ✔ 〔待分類〕〔第 18 項〕打不動：事件記 D0→D1、攻擊力；跳字「打不動・防 31→13」大一號、被打的子閃一圈；序章第一次跳教學句（數字同一套）
- ✔ 〔待分類〕〔第 18 項〕不是序章也每次跳短提示；招式打不動（sk）照樣有跳字
- ✔ 〔待分類〕〔第 18 項〕攻擊沒打死：黑方走完後，下方資料卡自動換成被打的那顆（看得到新的防禦）

### test-sg2-dep-stalemate-1216.js

- ✔ 〔行為〕部署後備讓黑方沒步（困斃）：對局當場結束、紅勝、電腦不用再出步
- ✔ 〔行為〕對照：部署後黑方還有步，照舊只換手、不結束

### test-sg2-drift-result-1117.js

- ✔ 〔待分類〕〔行為〕起航偏航來的序章 A1 破陣：主按鈕「⛵ 星槎回航」→ bhReturn（回星槎、補停靠漢朝）；沒有返回選關
- ✔ 〔待分類〕〔照舊〕從觀星臺選關進來（沒有 bhDrift）：再打一次／返回選關
- ✔ 〔待分類〕〔接點〕bhReturn 回星槎頁並補跑停靠；偏航記號在 sg2Drift 設、選關出戰清掉

### test-sg2-edge-1117b.js

- ✔ 〔待分類〕〔N3-1〕棋盤框：直式平面＝棋盤外框（0～390）
- ✔ 〔待分類〕〔N3-1〕回報的那顆：敵車在 71（最右一路），預覽寬 57px 不再超出 390；掛在左上（往棋盤中間）
- ✔ 〔待分類〕〔N3-1〕左緣也一樣：最左一路掛右上；很寬的標籤（合力防119→100）也收進棋盤
- ✔ 〔待分類〕〔N3-1〕跳字：浮在那顆子上方（不蓋左右的子）、收進棋盤；最上排改到下方
- ✔ 〔待分類〕〔N3-1〕接線：07bhg gsvFrame 平面、3D 的預覽都走 sg2PvXY；預覽 CSS 不再用 margin 往右偏；sg2Ev 落在棋子上的跳字都走 sg2Float
- ✔ 〔待分類〕〔D 頂欄〕對局中標題可以換兩行、字小一點；英文窄螢幕兩側鈕只留圖示（中文不受影響）

### test-sg2-fall-notake-1218.js

- ✔ 〔行為〕難：俥受煙幕護耳保護，星落不選它，改打炮
- ✔ 〔行為〕中：一樣不選受保護的俥
- ✔ 〔行為〕對照：沒放煙幕護耳，星落照常先挑打得死的俥
- ✔ 〔行為〕改壞驗證：挑目標換回不看 ctl.noTake，受保護的俥照樣被星落打死

### test-sg2-hud-1117.js

- ✔ 〔待分類〕〔B-5〕上緣＝頂欄真正的下緣：第一次量、頂欄長高（ResizeObserver）再量
- ✔ 〔待分類〕〔B-5〕gsvCss 的上緣都改用 --gsvTop（量不到才用 --bhTop）；橫式棋盤底下讓出安全區
- ✔ 〔待分類〕〔B-6〕直式 HUD 依內容尺寸留位，尺寸變動重測，離開時釋放觀察器
- ✔ 〔待分類〕〔B-7〕對局中 toast 不在畫面下方、不接點選（11/17 第二批 N-4 再搬到棋盤外：直式頂欄下方那條、橫式左欄下半，見 test-sg2-layout-1117b.js）
- ✔ 〔待分類〕〔B-12〕星門預告整行 44px，面板自然長高

### test-sg2-hurt-skill-1218.js

- ✔ 〔行為〕紅炮上一回合被星落扣了體力：盾陣回靈放得出來，回 6 靈
- ✔ 〔行為〕對照：上一回合星樞沒放招、紅方沒被扣體力：盾陣回靈照舊被拒
- ✔ 〔行為〕改壞驗證：hit 換回不記 td.hurt，被星落扣過體力照樣被拒

### test-sg2-layout-1117b.js

- ✔ 〔待分類〕〔N-1〕#bbox 一律撐滿 top～bottom：align-self、justify-self 都是 stretch!important（蓋過 05-settings #glLand 的 align-self:start）
- ✔ 〔待分類〕〔N-1〕視角選單不再寫「手機轉成橫向，星盤會更大」
- ✔ 〔待分類〕〔N-4〕toast 不在棋盤上：直式在頂欄下方那條（置中、最寬畫面減 16px），橫式在左欄下半
- ✔ 〔待分類〕〔N-4〕開局名稱橫幅（.opfx 行內定位）在星門圍城對局用 !important 搬到棋盤外
- ✔ 〔待分類〕〔N-5〕平面和 3D 選目標提示都在下方 HUD 裡，棋盤跟著讓位
- ✔ 〔待分類〕〔N-6〕規則按鈕有實際 44×44 的操作區
- ✔ 〔待分類〕〔iMac 18〕打不動的跳字樣式（大一號）

### test-sg2-premove-1117.js

- ✔ 〔待分類〕〔重現〕回報的那一步：黑士到 e1 以後，d0 的士防禦 31 ＞ 俥攻擊 30＝打不動、降防 15、用掉一手（規則照舊）
- ✔ 〔待分類〕〔修〕電腦還在想時點「俥→士」：v2 不排預走（以前會排好、對方一走就自動打出去）
- ✔ 〔待分類〕〔修〕舊的預走殘留（例如上一盤留下的）點到 v2 的棋盤就清掉
- ✔ 〔待分類〕〔照舊〕一般對局（不是星門圍城）照樣排預走
- ✔ 〔待分類〕〔修〕回報的整盤：第 3 回合紅方將死，結算「打了 3 回合」（對局時頂端是第 3 回合；td.rnd 仍是走完的 2，星星照舊）
- ✔ 〔待分類〕〔純計算〕sg2Rnds：黑方走完才判（打滿回合）照舊是 td.rnd；黑方打倒帥那一手算進那一回合；還沒走棋是 0

### test-sg2-pv-cq-1218.js

- ✔ 〔行為〕點亮長驅、俥直走 6 格去打：預覽扣的跟實際扣的一樣，攻擊力多 6
- ✔ 〔行為〕長驅加直路衝鋒同時開：預覽跟實際一樣（+6 再 +10）
- ✔ 〔行為〕對照：俥只走 2 格（a0→a2）不加長驅；沒點長驅也不加
- ✔ 〔行為〕改壞驗證：pv 換回修正前（只加直路衝鋒），點亮長驅後預覽比實際少扣

### test-sg2-safe-chk-1216.js

- ✔ 〔行為〕safe 沒帶 chk＝照預設 CHK（all）：被將軍就不安全，跟 safe(…,'all') 一樣；setChk('lethal') 才只看會不會被打死
- ✔ 〔行為〕被將軍時部署後備不應將：擋下「部署完帥會有危險」，不換手
- ✔ 〔行為〕回營：紅帥被將軍時，只給選放回去能擋將的那一格
- ✔ 〔行為〕飛燕還巢：被牽制的俥回底線會讓帥被將，不給選

### test-sg2-select-1117.js

- ✔ 〔待分類〕〔B-2〕打過的序章 A1（紀錄在易 v2[31][1]）：上次選「中」也照易顯示 ★★☆、✓ 勝 1；目標列寫（易）和易的回合數；出戰照樣開易
- ✔ 〔待分類〕〔B-2〕sg2DOf：序章一律易；易、中、難組照玩家選的
- ✔ 〔待分類〕〔B-9〕鎖關說明一律「破＋關名＋空格＋開放」
- ✔ 〔待分類〕〔B-1〕選關視窗：可以捲、從頂端排起（放得下時方塊 margin:auto 照樣置中）
- ✔ 〔待分類〕〔D P3-4〕天賦「雙影」寫出前後：六折 → 八折（跟 luo2 的 .6／.8 一致）

### test-sg2-spawn-selfchk-1218.js

- ✔ 〔行為〕卒落下會變成炮架、讓黑將被將：這回合不落，晚一回合
- ✔ 〔行為〕同一盤一直會被將：晚滿 3 回合就不來
- ✔ 〔行為〕對照：落在不會造成被將的格（a6＝27）照常落
- ✔ 〔行為〕改壞驗證：換回修正前的寫法，卒照樣落成炮架、黑將被將

### test-sg2-talsheet-1116.js

- ✔ 〔行為〕〔行為〕全隊：摘要卡＋每位一張卡；天賦一列一個（名稱、效果靠左，價錢在右）；已點亮、點不了的分得出來
- ✔ 〔行為〕〔行為〕只看一位：從角色點進來只出現那一位的天賦，標題寫名字
- ✔ 〔原始碼〕角色卡、卡冊每張卡的天賦只看那一位；卡冊最上面照舊看全隊

### test-sg2-title-1117b.js

- ✔ 〔待分類〕〔P3-C〕對局頁頂端：序章 A1 寫「星門圍城・序章 A1」（跟選關、結算一致），08b 重畫蓋回「黑洞・星樞棋局」後再補回
- ✔ 〔待分類〕〔P3-C〕主線關照組名＋組內第幾關（偏航來的那盤也是同一個 sg2Paint）；不是星門圍城 v2 的盤不動
- ✔ 〔待分類〕〔提示次數〕非序章：打不動的短提示每盤只跳前 2 次，之後只有跳字
- ✔ 〔待分類〕〔提示次數〕序章：第一次教學句、第二次短提示，第三次起不跳；換一盤重新算

### test-sg2-why-path-1218.js

- ✔ 〔行為〕第一步有目標、第二步一個都沒有：why 說現在沒有可以選的目標（tian1）
- ✔ 〔行為〕有完整目標路的兩步招照舊能用（qi5、tian5），一步招不受影響
- ✔ 〔行為〕改壞驗證：拿掉 tgPath 那一句，tian1 又說能用

### test-sheet-swap-lv-1205.js

- ✔ 〔行為〕00-util：sheet() 開頭先問 sheetReNow()，換內容時直接加 show、不跑收起再彈出
- ✔ 〔行為〕sheetRe／sheetReNow 行為：卡片開著＝原位換；沒開、正在收、過 3 秒、開卡片丟錯＝照舊動畫
- ✔ 〔行為〕07z9d-gongpao.js 換難度不收起卡片
- ✔ 〔行為〕07z9f-qima.js 換難度不收起卡片
- ✔ 〔行為〕07z9g-fanggong.js 換難度不收起卡片
- ✔ 〔行為〕07z9h-liepao.js 換難度不收起卡片
- ✔ 〔行為〕07z9i-shunpao.js 換難度不收起卡片
- ✔ 〔行為〕07z9j-feixiang.js 換難度不收起卡片
- ✔ 〔行為〕07z9k-xianren.js 換難度不收起卡片
- ✔ 〔行為〕07z9c 篩法「換一題」不收起卡片
- ✔ 〔行為〕改壞驗證：退回 closeSheet＋setTimeout、sheet() 不問 sheetReNow、sheetReNow 不看 closing，都抓得到
- ✔ 〔行為〕07z9k 仙人指路門：最後一題按「回園子」收起卡片、成績用 toast
- ✔ 〔行為〕改壞驗證：回園子退回只寫成績、jhXrDone 不收卡片，都抓得到

### test-ship-game-once-1217.js

- ✔ 〔行為〕同一盤（id 不變）進頁 4 次只算 1 盤、贏 1 次；換一盤再算
- ✔ 〔行為〕記的 id 最多 40 筆
- ✔ 〔行為〕改壞驗證：拿掉記 id 那段，同一盤進頁 4 次算成 4 盤

### test-ship-map-l1610-1128.js

- ✔ 〔行為〕條目：登記在 07sw SCW、檔名 ship_map_l1610、2560×1600；11/28 已上 CDN＝ready:true，正式玩家也用（退回 false 時只有開發用開關才用）
- ✔ 〔行為〕量好的點寫死（抄錯、改錯就紅）：入口標籤、晚掛的標籤、走路節點和路網
- ✔ 〔混合〕8 個入口都換、名字跟 Voyage 原本的 data-hs 一樣；每個點都在 iPad 13 吋（1366×904）和 11 吋（1194×714）cover 之後看得到的範圍
- ✔ 〔行為〕走路：路網連通、每個入口的停靠點都在路網上；HS 對到 8 個入口
- ✔ 〔行為〕shpLKind 用真的 07sw scwKind：iPad 13、11 吋橫向換橫式圖；直向、分割畫面、手機橫放、沒開開關照舊
- ✔ 〔行為〕載不到退回原圖：等 00-util 改 CDN 也失敗才退、記 SCW_BAD、重畫；開頁時已經失敗也退
- ✔ 〔行為〕8 個入口換到橫式圖的位置；別的模組晚掛的標籤（07w8 爛柯懸棋、07w9 天字客房、回首頁）掛上來時也換
- ✔ 〔原始碼〕Voyage 用橫式圖時：不掛 WebGL 視差、.shp-in 標 data-scw（07w6 物件說明先關）、圖照 scwSrc；shpMapFit 尺寸照圖、跨門檻整頁重畫並叫 07w9 再放出口；07w 走路照 shpWalkCfg
- ✔ 〔行為〕改壞驗證：條目改回 ready:false、點抄錯、判斷門檻放寬、退回不等 CDN，都會被抓到

### test-ship-tasklist-1116.js

- ✔ 〔行為〕〔行為〕解局的進度照舊只算自己解開的題；看答案走完的不算，清單的說明會講有幾題
- ✔ 〔行為〕〔行為〕沒有看答案、看了答案後來自己解開、已經解滿 2 題、這一站第四題以後的題：都不多講
- ✔ 〔行為〕〔行為〕題庫還沒載好（不知道這一站是哪三題）時不講，也不會壞；別站的紀錄不會算到這一站
- ✔ 〔混合〕在別站解的題算在那一站（開發者那兩題是船艙的）；清單標題和解局那一項都寫出是哪一站
- ✔ 〔行為〕〔行為〕清單一列兩行：上面勾、名字、進度、「去」，下面說明；「去」只有自己那麼寬、夠大好按
- ✔ 〔原始碼〕打開清單時題庫還沒載好：載好以後重畫一次（人還在同一站、清單還開著才畫），「去」重新接上

### test-ship-tilt.js

- ✔ 〔行為〕iOS：上次開過「🌀 立體」，再進星槎也不聽 deviceorientation、不問權限、不跳說明卡（原本會被當成要權限）
- ✔ 〔行為〕iOS：換頁那一下的穿透點擊（0.7 秒內）、程式假點（isTrusted false）都不理；真的按了先跳說明卡，按「繼續」才問
- ✔ 〔行為〕iOS：不允許、或 requestPermission 丟錯 → 提示用手指拖動，不留監聽
- ✔ 〔行為〕螢幕報讀模式預設沒有「🌀 立體」；設定開關自己打開就有；減少動態一律沒有
- ✔ 〔行為〕設定開關 shpTiltSw：關掉＝收起按鈕、停掉陀螺儀、記住；打開＝星槎頁補上按鈕（還是要按了才問）
- ✔ 〔行為〕Android（不用授權）照舊：上次開過就先靜靜聽，有傾斜資料才自動開；沒資料就不開
- ✔ 〔原始碼〕07f-ship.js 只有 shpGyroReq 會呼叫 requestPermission；deviceorientation 只在 shpGyroSet／shpGyroTry 掛；渡口照舊用 shpGyroBtn

### test-siege-wheel-bench.js

- ✔ 〔行為〕載入的是 App 原檔：GSV 十二關＋車輪戰三盤、window.XQ_TD 是 07bhg 包過的那一層
- ✔ 〔行為〕亂數與種子：同一個字串同一串亂數，不同字串不同
- ✔ 〔行為〕覆寫數值 --set／--patch：只改這個程序記憶體裡那一份，不寫回 App 的檔；不合法的擋下來
- ✔ 〔行為〕貪心吃子的下法：能吃就吃基礎值最大的；沒子可吃就不白送子
- ✔ 〔行為〕摘要、Wilson 區間、難度倒掛的算法（假資料）
- ✔ 〔行為〕真引擎：同一個種子用命令列跑兩次，每一局的結果完全相同（只有耗時不比）
- ✔ 〔行為〕真引擎：每一局的輸出欄位齊全（關卡、版本、種子、下法、引擎設定、開局、步數、回合、耗時、結局與原因、棋譜）
- ✔ 〔行為〕真引擎：--set 覆寫真的進到對局裡（星樞 HP 改成 5，一吃子就過關），紀錄裡留著覆寫內容
- ✔ 〔行為〕--report：把資料夾裡的結果合併出總表（同一局不重複算）
- ✔ 〔原始碼〕工具沒有另外寫一份星樞：載的是 m/ 底下三支原檔、選步只透過 XQ_TD／WHL.step；每局紀錄的說明與 testkinds 登記

### test-siege2-local.js

- ✔ 〔待分類〕v2 的盤：開局、走子、星樞照新規則出步（不叫引擎）、合法步照新規則、重新載入一樣
- ✔ 〔待分類〕v2：攻擊沒打死停在原地（盤面不動、換手），local.js 不拿 core.js 的走法去改盤面
- ✔ 〔待分類〕不是 v2 的盤：挑戰電腦照舊（合法步＝core.js、電腦叫引擎、XQ_TD.own 回 false）
- ✔ 〔待分類〕不是 v2 的盤：殘局起手、舊版塔防照舊（own 回 false、合法步＝core.js）

### test-siege2.js

- ✔ 〔待分類〕數值：Lv1＝基礎表；Lv100 體力 ×1.8、攻防 ×1.35；難度倍率 0.9／1／1.25（易 11/16 從 0.8 改 0.9）；帥體力是一般子的 3 倍
- ✔ 〔待分類〕攻擊：攻 ≥ 防扣「攻 − 防/2」，沒打死停原地；打死才移進去；打不動降防「攻/2」
- ✔ 〔待分類〕沒打死那一下：傌打俥（22 對 14）扣 15、停原地；同一顆再打一次就倒
- ✔ 〔待分類〕兵過河攻擊 +6；九宮裡、帥旁邊的己子防禦 ×1.2（帥自己不加）
- ✔ 〔待分類〕護帥：帥被攻擊，上下左右防禦最高的己子替它擋一半
- ✔ 〔待分類〕應將：預設 all（開發者 11/16 選單：照一般象棋都要應）；lethal＝一下會打死才要應（模擬對照用）；將帥照面不行
- ✔ 〔待分類〕不判長將：同一局面來回走不會判負，只有回合上限
- ✔ 〔待分類〕對局層：開局照關卡、敵方等級與難度倍率、難多一波；走子記錄停原地；回合結束回靈
- ✔ 〔待分類〕靈力（11/16 開發者：每位角色各自一份）：上限照等級（Lv1 50→Lv100 100）、開局 20；木棋靈沒有；吃子的那位 +6；放招扣放招那位；部署扣後備子所屬那位、木棋靈的後備不能部署
- ✔ 〔待分類〕星門：到回合落子；門格站著己子＝截援、回靈；援軍數值照敵方等級
- ✔ 〔待分類〕勝負：將帥體力歸零＝贏；沒有合法步＝將死／困斃
- ✔ 〔待分類〕35 招：表完整、解鎖等級 1／4／8／12／16、每位 5 招（11/16 拿掉緊急回復，集火、士相護線改成被動規則）
- ✔ 〔待分類〕35 招逐招放得出來，效果對（耗靈、冷卻、每回合一招）
- ✔ 〔待分類〕一劍破甲：防禦降到 0、每局一次；煙火震懾：那顆這回合不能動；煙幕護耳：那顆不能被打
- ✔ 〔待分類〕紅馬跳影（11/16 改）：日字跳得到的敵子全打、攻擊力六折、被蹩腿的方向打不到、傌不移動
- ✔ 〔待分類〕被動集火（雙方都有）：照一般走法也吃得到的己子攻擊力自動相加（最多 3 顆）；打死是走的那顆移進去，沒打死都留原地；招式打的不算
- ✔ 〔待分類〕被動士相護線（雙方都有）：站在自己仕、相走得到的格子防禦 +10，跟護帥 ×1.2 疊；象眼被塞就沒有
- ✔ 〔待分類〕部署後備：花 20 靈、用掉這一步（換黑方）
- ✔ 〔待分類〕電腦出步：易中難都給合法步；重建盤面照 td.s
- ✔ 〔待分類〕一整盤（易）打得完：結果是三種之一、存得成 JSON
- ✔ 〔待分類〕local.js：v2 的盤走子、合法步、電腦出步、重建、狀態、不存棋譜都問 XQ_TD
- ✔ 〔待分類〕m.html：07sg2 在 07bhg、07bhw 之後載入（包 XQ_TD 要在最外層）；圍城畫面看到 v2 交給 sg2*
- ✔ 〔待分類〕第二期：急襲 12 個殘陣併成第 13～24 關（開局合法）；24 關分成易中難三組各 8 關、不重複；序章 9 關另一組
- ✔ 〔待分類〕第二期解鎖：序章 C1 → 易 1 → … → 難 8；打贏過（任何難度、含舊規則紀錄）保持開；改版前打過主線的不鎖回去；開發者全開
- ✔ 〔待分類〕第二期入口：觀星臺渾儀、天頂黑洞、星槎偏航、舊選關都通往星門圍城；練習賽不再強制；舊玩法的盤提示改版
- ✔ 〔待分類〕招式（11/16 開發者）：每位學會的招全部都能用、不限 4 招；那位的棋子在盤上都倒了就不能放（選單），回營復活後又能用
- ✔ 〔待分類〕專屬天賦：七位各 4 個、id 不重複、價錢 600／800（每場最多 6 星塵＝至少 100 場）；每位最多點亮 2 個；五招學會（Lv16）才能點；星塵不夠不能點
- ✔ 〔待分類〕專屬天賦效果：鐵輪俥攻 +4、坐鎮帥體力 +15、鐵衛仕防 +5、快腿兵過河 +10、以身護主仕擋 2/3、雙刃破甲兩次；那位沒加入（木棋靈）不算
- ✔ 〔待分類〕專屬天賦：存檔鍵 sg2Tal 在 JOURNEY_KEYS；卡冊、選關都開 sg2TalSheet；舊天賦第一次打開退星塵
- ✔ 〔待分類〕三星第二顆（11/16 開發者選單）：被吃不超過 2 顆子；回營救回來也照算被吃過
- ✔ 〔待分類〕星樞的 3 招（story/169）：易不放；難：車體力不到一半先回氣、打得死你的子就星落；中最多每 3 回合一招；扣星樞自己的靈力
- ✔ 〔待分類〕偏航（11/16 第一次起航必定偏航）：主線還沒開的新玩家直接打序章第一個沒贏過的關（A1、易）；有主線開著就照舊隨機主線、中

### test-simul-resign-table-1216b.js

- ✔ 〔行為〕開視窗時在第 1 桌、視窗開著時自動換到第 2 桌：按認輸送出的是第 1 桌
- ✔ 〔行為〕沒換桌時照常認目前這桌；已下完的桌不開視窗
- ✔ 〔行為〕改壞驗證：回呼改回按下時才讀 cur，就會被抓到

### test-sitemap-places-1116.js

- ✔ 〔待分類〕觀星臺在雲河渡口、西市在對弈茶樓；網址、搜尋字、開放條件鍵都對
- ✔ 〔待分類〕還沒開放：寫怎麼開；開了＝空字串；模組沒載到當作開著

### test-slot-msg-1117.js

- ✔ 〔待分類〕〔回合〕正要下的那一步在第幾回合：0、1 手＝第 1 回合；紅黑各走一步（2 手）＝第 2 回合；黑先多算一手
- ✔ 〔待分類〕〔重現〕手上是「觀星臺・今日異象」（紅黑各一步）：不寫石桌往事、寫第 2 回合
- ✔ 〔待分類〕〔各類型〕星門圍城、黑洞、幻譜星門、古戰場都不寫石桌往事；石桌往事自己的局（章回棋路、驛站、園子）字樣照舊
- ✔ 〔待分類〕〔接線〕jStart 用 jSlotMsg、按鈕照舊；其他「下到第 N 回合」改成同一套

### test-sound-mix.js

- ✔ 〔行為〕四類音量：背景音樂與鼓聲 80%、棋子音效 100%、提示音 80%、語音報棋 100%；沒存過＝預設
- ✔ 〔行為〕音量：壞資料照預設、超出範圍夾到 0～100、四捨五入
- ✔ 〔行為〕平方曲線：50%＝0.25（約 -12 dB）、80%≈-3.9 dB、0%＝靜音；越拉越大聲
- ✔ 〔行為〕靜音：一類靜音只關那一類、百分比留著；再按恢復原本大小；拉滑桿到大於 0 自動解除靜音
- ✔ 〔行為〕全部靜音：四類都是 0、字寫「全部靜音中」；再按一次恢復，各類原本的設定都還在
- ✔ 〔行為〕匯流排：每類一條 GainNode 接喇叭，增益＝那類的音量；同一個 AudioContext 重用、換新的 AC 重建
- ✔ 〔行為〕提示音那條：增益 → 3800Hz 低通 → 限幅器（-12 dB、12:1、3ms／150ms）→ 喇叭
- ✔ 〔行為〕拉滑桿（sxmApply）：每條匯流排平滑換到新音量（setTargetAtTime 15ms）、背景音樂播放器音量跟著、語音 0 就停念
- ✔ 〔行為〕全部靜音：withAudio 不播、sxmAllOff＝true；恢復後照播
- ✔ 〔行為〕sxmThrottle：同一種 250ms 內只響一次；不同種互不影響；剛好 250ms 可以再響
- ✔ 〔行為〕sxmThrottle：連續走不了 600ms 一次、連續將軍 1500ms 一次；時間倒退當作沒響過
- ✔ 〔行為〕sxmThrottle：所有提示音加起來一秒最多 6 個，過了一秒再放行
- ✔ 〔行為〕axsCue 實際播放：250ms 內同一種第二次不播、紀錄寫「太密，略過」；過了間隔再播；節流不影響別種
- ✔ 〔行為〕axsMove：一步棋的提示音（對方走完＋吃子＋將軍＋輪到你）不會被節流吃掉；提示音靜音就交回一般落子聲
- ✔ 〔行為〕提示音的包絡：從 -80 dB 開始、8ms 線性淡入到峰值、指數淡出回 -80 dB；每個音的峰值 ≤ 0.42
- ✔ 〔行為〕提示音一路接到提示音匯流排（方位 → 增益 → 低通 → 限幅器 → 喇叭），不再直接進喇叭
- ✔ 〔行為〕刺耳高頻：九種提示音的基頻都 ≤ 1100Hz；方波、鋸齒波都過 3800Hz 低通；限幅器門檻 ≤ -6 dB
- ✔ 〔原始碼〕01-board：將軍「鏘」淡入、過低通、接棋子音效匯流排、1.5 秒內只響一次；落子、鼓聲、語音、背景音樂都接到自己那類
- ✔ 〔行為〕音效圖鑑：音源照 axsTone 產生（波形、頻率）、每種都有聽感比喻；聲像九路 -0.8 到一路 +0.8、每路差 0.2
- ✔ 〔混合〕設定列：滑桿 0～100（每格 5）、aria-valuetext、label 對到滑桿、🔊／🔇 靜音鍵 aria-pressed、全部靜音鍵
- ✔ 〔原始碼〕接線：05-settings 畫完聲音頁叫 sxmMount；三張卡片（#snd／#snd2／#snd3）各放自己那類；XQDOC 有 sound、按鈕字 7 字內
- ✔ 〔原始碼〕文件：sound.md 兩邊一樣；分類預設、節流、舒適性數字跟程式一樣；照實寫沒有真人實聽紀錄、iPhone 限制

### test-spotfit.js

- ✔ 〔行為〕開發者截圖那一團（402 寬英文）：Board preview、Font and language、🔒 推開後互不交疊，其他沒碰到的不動
- ✔ 〔行為〕推移量從目前位置扣回原位算：再跑一次不改任何東西（不會抖）；原本就沒疊的一律不寫
- ✔ 〔行為〕左右沒交疊的同一列不推；貼在上下緣的往內收、不推出場景頁
- ✔ 〔行為〕場景頁被兩指縮放（畫面框是 offsetHeight 的 2 倍）時，寫進去的推移量換回未縮放的 px
- ✔ 〔行為〕原始碼：m.html 有引入 07sp（在 07i18n 之後）；只用 translate、不動 transform／margin；聲音提示放在頂欄下、不換行
- ✔ 〔行為〕星槎標籤（.shp-hs）：疊到的用 marginTop 上下推開；保留 07f 原本夾邊的 marginTop；重算不越推越遠；不推進標題列
- ✔ 〔行為〕原始碼：圖示不再被 .shp-map img 撐成一整行；07f shpMapFit／07x zmShipPush 排完之後才推；百科拿掉「再看一次開箱」；清弦圖不用五線譜
- ✔ 〔行為〕書房亮格：經典世界換成 _classic 圖（768×1376）時用經典版自己量的格線，換算回原版座標（hspx 11/13 藍色破圖）

### test-starter.js

- ✔ 〔行為〕六個任務：順序（走格→吃子→將軍→封退路→換擺法→跟電腦四回合）、目標句 ≤20 字、每個局面合法（紅方沒被將軍、雙方都有將帥、紅方有棋可走）
- ✔ 〔行為〕任務 1、2：俥照順序一步走到每一個亮格、吃到每一顆亮著的黑子；走錯格、動帥、吃錯子都不算
- ✔ 〔行為〕任務 3 將軍：每一題都有將軍的走法，判斷跟 XQCore 一致（每一個合法著法都比一次），也有沒將到的錯步
- ✔ 〔行為〕任務 4、5 一步殺：確實一步殺；判斷照規則不是答案格（每一個合法著法都跟 XQCore 將死判斷一致）；有「將軍了但還能逃」的錯步；先標的逃點解開後全被封住；第 5 題兩題落點不同、也跟第 4 題不同；只用俥和帥
- ✔ 〔原始碼〕題目不用本命棋子決定：STQ_T 是固定資料，載入題目（stqLoad）跟判斷都不讀 myChar／WX_CHARS 的棋子
- ✔ 〔混合〕經驗值：六個任務合計＝成長表 Lv1→2 要的量（xpNeed(1)），做完六個（加上當天第一次 +20）升到 Lv 2；跳過只補還沒領的、再按不重複
- ✔ 〔混合〕老玩家判定：選過角、存檔格、舊玩家過渡、秒開局、玩過的鍵、任何進度、主線進度、黑洞序局、剛還原——任何一樣就是老玩家；什麼都沒有＝新玩家
- ✔ 〔混合〕存檔有版本：stqSt0 沒有 v 的當成沒有；stqMig 補欄位、n 夾在 0～6；練習中 stqHold＝true、首頁鈕＝接著練，其他＝更多玩法
- ✔ 〔行為〕第六個任務：規則內建的電腦著法一定合法（引擎沒載好時的退路）；隨便走也走得完四個雙方回合；提示著法合法
- ✔ 〔原始碼〕第六個任務不會卡在「電腦想一下」：引擎沒載好不等下載、用規則內建著法；引擎有載好也有 2.5 秒時限；4 個回合過關後可以接著下
- ✔ 〔原始碼〕接點：m.html 在 07mnq 前面 include；05b titleScreen 先問 stqBoot；07mnq 首頁鈕問 stqHome／stqHomeGo、mnqTick 練習中不自動跳授印禮、mnqIdle 認得 #stqPg；畢業領 a1、選角用 journeyRepick
- ✔ 〔原始碼〕模組規矩：前綴 stq／STQ 只在這支宣告；長行沒有 // 行內註解；沒有反斜線控制字元
- ✔ 〔行為〕〔行為〕11/16 開發者「如果一開始沒選第一章 這邊要顯示第一章讓玩家知道」：首頁那顆在第一章還沒看完時寫「📖 第一章」、看過一部分寫「接著看」、看完回「更多玩法」，按了開第一章

### test-stats-kill.js

- ✔ 〔混合〕數得出棋力測驗裡的殺法、戰術題（含舊紀錄沒有類別的殺棋題）
- ✔ 〔混合〕門檻跟估功力的 tlIRT 一致：少於 3 題估不出來
- ✔ 〔原始碼〕殺法沒分數時寫「未測」（列表與五邊形都是）
- ✔ 〔原始碼〕殺法沒分數時按鈕改「做棋力測驗」，有分數才去主題訓練
- ✔ 〔原始碼〕說明寫出已做幾題、還差幾題

### test-still-here-1125.js

- ✔ 〔行為〕還在原來那一頁：到時照做
- ✔ 〔行為〕換過頁（換頁計數變了）：不做
- ✔ 〔行為〕網址變了（還沒觸發換頁計數）：不做
- ✔ 〔行為〕額外條件 ok() 不成立：不做；成立：做
- ✔ 〔行為〕要做的事出錯：不會往外丟（不讓整頁壞掉），但主控台留警告
- ✔ 〔原始碼〕延遲稽核的中、低各處都有接上檢查
- ✔ 〔行為〕執黑：電腦先走了一步，2.4 秒後開局那句照樣說
- ✔ 〔行為〕執黑：已經走到第 2 步（玩家也走了）就不說；執紅：電腦或玩家走了一步就不說
- ✔ 〔原始碼〕練功房對手招呼：執黑容許電腦先走的那 1 步

### test-stk-emu-web-1203.js

- ✔ 〔行為〕啟動時問機型那一行只有一行，而且在頂層
- ✔ 〔行為〕網頁版正式站：Android 模擬器的 Chrome 不送；真機照舊送
- ✔ 〔行為〕問機型之前（Promise 還沒回）照舊算真玩家：live 包要 3 分鐘後才送，送前會再問一次
- ✔ 〔行為〕沒有 userAgentData、問機型失敗、介面不完整：照舊送，不會整個關掉
- ✔ 〔行為〕原生 App：識別字串沒寫機型、只有 userAgentData 寫模擬器時也擋；真機照舊
- ✔ 〔行為〕非正式站本來就不送，跟機型無關

### test-stk-testenv-1124.js

- ✔ 〔行為〕網頁版：只有正式站送；本機、區網、預覽站、開了測試房都不送
- ✔ 〔行為〕原生 App：真機送；iOS 模擬器（XQSim/1）、Android 模擬器（sdk_gphone…）不送；本機網址不算測試

### test-stq-stalemate-1211.js

- ✔ 〔行為〕〔行為〕任務 4 的例子：3k5/9/9/9/9/9/8R/9/9/4K4 俥一進五（i3i8）是困斃，算答對、標 stale；俥一平六（將死）照舊答對、不標 stale
- ✔ 〔行為〕〔行為〕任務 4、5 每一題每一個合法著法：答對＝走完黑方無棋可走（將死或困斃）；困斃都標 stale；其餘照舊分 escape／noCheck；提示仍是將死
- ✔ 〔混合〕答對時困斃說「困斃也算贏」：STQ_TX.stale 有字、≤20 字，stqMove 用它；英文字典有翻

### test-support-delete-1210.js

- ✔ 〔行為〕支援頁：刪除帳號步驟、手機圖示、刪 App 不等於刪帳號、檢舉編號
- ✔ 〔行為〕支援頁的按鈕字跟 App 一樣（中文在帳號程式，英文在字典）
- ✔ 〔行為〕改壞驗證：每一種改壞都要抓到

### test-support-pages-1117.js

- ✔ 〔待分類〕兩頁存在、是完整的 HTML（doctype、charset、viewport、標題），中英對照
- ✔ 〔待分類〕沒有開發用字：test-*.js、網頁版用的欄位、測試項數、只在 App 裡看得懂的「見第 N 項」
- ✔ 〔待分類〕不載入任何外部資源：沒有 script、外部樣式、圖片、字型、iframe、CSS url()／@import；favicon 用 data:
- ✔ 〔待分類〕有聯絡信箱（可點的 mailto）、互相有連結；支援頁有四個常見問題
- ﹣ 略過 〔待分類〕〔原始碼〕檢舉時限跟 App Store 審查備註同一個數字（appstore/metadata.md）（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕隱私權政策公開版：這次的修正都寫進去（需要時才抓、飛鴿規則、App 版匿名開關預設關、Game Center 和小工具看建置內容）
- ✔ 〔待分類〕三處說法一致：App 內設定的隱私卡片（07x4）、privacy.md、privacy.html 都有同一句修正清單說明（iOS app-privacy.md 拆到下一項）
- ﹣ 略過 〔待分類〕〔原始碼〕iOS 隱私申報 app-privacy.md 也有同一句修正清單說明（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））
- ✔ 〔待分類〕sw.js：這兩頁（含不帶 .html）直接問網路，不會被換成 App 的 index.html；App 本身照舊
- ✔ 〔待分類〕build-site 把 src/ 整個複製進 site/（兩頁跟著進網站根目錄）；iOS 包不放這兩頁
- ✔ 〔待分類〕〔原始碼〕iOS 包不放支援頁、隱私頁（copy-www 的 SKIP）
- ﹣ 略過 〔待分類〕metadata.md：支援網址、隱私權政策網址換成新網頁；聯絡人姓名、信箱；電話留給開發者本人填；賣家名稱（略過原因：沒有 xiangqi-ios/appstore（App Store 上架文案與隱私申報有聯絡人資料，只在開發者電腦））

### test-sw-offline.js

- ✔ 〔原始碼〕3D 模型載入器和它 import 的檔都在安裝時先存（APP_FILES）
- ✔ 〔原始碼〕一般檔案用到就存：.mjs 也要存（之後新增的 .mjs 不會再漏）

### test-td-orbit.js

- ✔ 〔原始碼〕塔防鏡頭仰角不再夾 ±86°、不再到盤底硬翻 up，改用 gntUp
- ✔ 〔原始碼〕一指拖曳照每次移動量累加，轉過頭頂左右跟著反過來
- ✔ 〔原始碼〕意見回饋 1136：頭頂漢字牌（headOf＋07bht-td pnm）、底座光環＋敵方青描邊（tdDeco）
- ✔ 〔行為〕放手回正：一律回正面（11/16 開發者「放開手後，棋盤會轉向到錯的一邊」選單選「一律回正面」；不再停在盤底）

### test-teacard-handicap-1218.js

- ✔ 〔行為〕標準開局的掌門盤照舊有小卡；讓子局面（少一門砲）的盤不出小卡
- ✔ 〔行為〕改壞驗證：拿掉起始局面的檢查，讓子盤照樣出小卡

### test-team-names-1224.js

- ✔ 〔行為〕〔行為〕7 種寫法全部換成地名；像的名字、別隊逐字不變
- ✔ 〔行為〕〔行為〕棋譜庫：原名、地名、棋手都找得到那盤；清單和看棋頁的資料除了搜尋用的 kw 沒有原名
- ✔ 〔混合〕問小帥、繼續研究也走同一支 adName；比對原名也找得到
- ✔ 〔混合〕全庫比對：剛好 189 盤換過、別隊逐字不變、沒有剩下的菸酒企業隊名（要設 XQ_CDN_DATA）

### test-telemetry.js

- ✔ 〔行為〕預設關：沒打開開關，開 App、切到背景、關掉、90 秒計時都不送
- ✔ 〔行為〕開了才送：送 t:"hlt"，欄位只有允許的那幾個；90 秒計時也會觸發
- ✔ 〔行為〕一天最多一次；隔天只送上次之後新增的（差值）
- ✔ 〔行為〕本機紀錄被清掉過：從 0 重新算，不會送負數
- ✔ 〔行為〕錯誤訊息最多 5 筆、每筆 80 字內
- ✔ 〔行為〕兒童模式不送；家長關閉線上大廳不送；開發者模式、自動化測試不送
- ✔ 〔行為〕送出端判斷不准（XQ_ANON_OK 回 false）就不送，也不算今天送過
- ✔ 〔行為〕關掉開關：停送，並丟掉手機裡排隊還沒送出的 hlt；從沒送過就不去動排隊清單
- ✔ 〔行為〕隱私：送的內容不含名字、裝置代號、存檔、棋譜、網址參數、功能使用、日期
- ✔ 〔行為〕沒有 XQNet（大廳程式沒載入）：不送、不算今天送過、不出錯
- ✔ 〔行為〕測試機（xq_netRoot、本機）加 test:1
- ✔ 〔行為〕開發者電腦 collect-anon.js：收 t:"hlt" 存成一行；夾範圍、丟掉多的欄位；保留 90 天
- ✔ 〔原始碼〕m.html 在 05c-health.js 後面引入 05d-telemetry.js；開關讀 store "teleOptIn"（預設 false）
- ✔ 〔原始碼〕兩份隱私說明一樣，寫了匿名健康摘要、預設關、90 天

### test-terms-demo-en-1212.js

- ✔ 〔行為〕① 每個有示範的術語都有英文說明，不夾中文，對照表沒有多出來的術語
- ✔ 〔行為〕② 對照表沒有的術語退回不帶中文的通用句
- ✔ 〔行為〕③ 示範著法、開局著法都轉成遊戲英文記譜
- ✔ 〔行為〕④〔原始碼〕示範文字英文分支不寫中文；中文介面去掉重複的著法前綴

### test-terms-en-1211.js

- ✔ 〔行為〕① 59 個術語在英文介面都有英文名和英文說明，不含中日韓字元、英文名不重複
- ✔ 〔行為〕② 有例局的 14 個：RULES_TERM_EN 原值不改，卡片標題跟例局題意裡的英文名一致
- ✔ 〔行為〕③ 對照表只放 terms.json 有的術語；卡片摘要在空白處斷、結尾加 …
- ✔ 〔行為〕④ 版面：英文名太長先縮字到放得下（最小 12px），12px 還放不下才換行
- ✔ 〔行為〕⑥ 英文介面搜尋提示字：說得出英文、中文都能搜，不再寫「Chinese names」，不夾中文；320 寬放得下（16px 約 7.7px／字，文字區 238px）
- ✔ 〔原始碼〕⑤ 英文分支接線：卡片、搜尋、說明卡、出處走英文；中文寫法不變；版面樣式不截字

### test-textaudit-1220.js

- ✔ 〔行為〕① 大百科每張卡都有 20 字內的短句
- ✔ 〔行為〕① cxCard 實跑：卡片顯示短句、不顯示長說明
- ✔ 〔行為〕② 新句子英文都翻得出、頂部句型
- ✔ 〔行為〕③ 典故、棋理收進折疊；唐站地點只寫地名
- ✔ 〔行為〕③ 開局棋路、初入江湖說明在字數內
- ✔ 〔行為〕④ 改壞驗證：每一種改壞都要被抓到

### test-textaudit2-1221.js

- ✔ 〔行為〕① 珍品冊框色圖例：只剩等級名、標題是新句
- ✔ 〔行為〕② 擂主卡本命挑戰小字：新句、14 字內；已經有了時照樣寫出
- ✔ 〔行為〕③ 新句在英文介面都翻得出（含「（已經有了）」）；珍品冊頂部 20 字內
- ✔ 〔行為〕④ 改壞驗證：每一種改壞都要被抓到

### test-theme-note-1124.js

- ✔ 〔原始碼〕對局頁（主題訓練、古戰場…共用的 boardPage）：說明 #note 後面的空白 div 是 flex-grow .001，不再跟說明平分高度

### test-threat-weaknet.js

- ✔ 〔行為〕① 弱網長測（縮短版 ×0.08）高延遲：每段 0.5 秒＋0～2 秒（端到端約 1～5 秒）：每盤四方一致、沒有誤判超時、戰績一致、沒有可疑事件、計時器和存檔不會越跑越多
- ✔ 〔行為〕① 弱網長測（縮短版 ×0.12）丟包 40%＋重複 15%＋亂序 30%＋0～1.5 秒：每盤四方一致、沒有誤判超時、戰績一致、沒有可疑事件、計時器和存檔不會越跑越多
- ✔ 〔行為〕① 弱網長測（縮短版 ×0.06）反覆斷線重連：每 2～6 分鐘斷網 30 秒＋丟包 10%：每盤四方一致、沒有誤判超時、戰績一致、沒有可疑事件、計時器和存檔不會越跑越多
- ✔ 〔行為〕① 弱網長測（縮短版 ×0.2）單邊長時間離線又回來：乙那支手機斷 5 次、每次 4～9 分鐘：每盤四方一致、沒有誤判超時、戰績一致、沒有可疑事件、計時器和存檔不會越跑越多
- ✔ 〔行為〕① 弱網長測（縮短版 ×0.2）手機時鐘偏差：甲快 7 分 13 秒、乙慢 4 分 40 秒，中途乙被調快 2 小時：每盤四方一致、沒有誤判超時、戰績一致、沒有可疑事件、計時器和存檔不會越跑越多
- ✔ 〔行為〕① 弱網長測（縮短版 ×0.08）全部一起：高延遲＋丟包 25%＋反覆斷線＋長時間離線＋時鐘偏差：每盤四方一致、沒有誤判超時、戰績一致、沒有可疑事件、計時器和存檔不會越跑越多
- ✔ 〔行為〕② 手機時鐘偏差 3 分鐘也開得了局（以前邀請、接受只收對方手機時間 2 分鐘內的，慢的那支送的全被丟掉）；同一則邀請重複送只跳一次
- ✔ 〔行為〕② 再來一局：雙方棋鐘重設成時制（以前沿用上一盤剩下的，連下幾盤就一開局被判時間用完）
- ✔ 〔行為〕② 自己落子時連線其實已經斷了：5 分鐘後連回來，不會一連上就判對方超時（對方一步都沒看到）；對方從真正收到那一刻起算
- ✔ 〔行為〕② 手機時間被往回調 10 分鐘：照樣在 3 分鐘左右判對方超時（以前要多等 10 分鐘），對方也收
- ✔ 〔行為〕② 兩邊都判了超時的分岔（乙斷線中、甲落子後判乙超時；乙一連上、還沒收到就判甲超時）：兩邊收斂到同一份、不會雙方都記勝
- ✔ 〔原始碼〕threat-model.md：兩份逐字相同、LF、沒有控制字元和三個反引號的程式碼框
- ✔ 〔原始碼〕對照表的不公開測試：排除清單沒寫原因、原因太短、空白的都不算存在；有寫原因的才算
- ✔ 〔原始碼〕threat-model.md 的對照表：每一列都有編號、寫到的 net.js 名稱都存在、測試檔都存在
- ✔ 〔原始碼〕threat-model.md 照實寫擋不住的：第一次見面冒充、上線狀態不簽、千秋盃每步不簽、改過的 App 捏造戰績、時鐘往前跳、伺服器營運者看得到全部
- ✔ 〔行為〕② T4 棋鐘竄改：改我的鐘、偷加自己的鐘、改時制或加秒都不收；照常落子、判超時照舊

### test-title-quote-fit-1209.js

- ✔ 〔行為〕① 重疊就藏、分開照常；留 4px 以內也算碰到
- ✔ 〔行為〕② 量不到就不動：沒有大標、高度 0、丟錯
- ✔ 〔行為〕③ ldShow 換完字、加上 on 之後有叫 ldFit；ldFit 只定義一次
- ✔ 〔行為〕④ 改壞驗證：拿掉呼叫、比較寫反，要抓到

### test-tk-pool-1128.js

- ✔ 〔行為〕同時跑：完成順序打亂，結果照清單順序排回；每支只跑一次；計數跟 testkinds.js tally() 的規則算出來一樣
- ✔ 〔行為〕同時跑：同時在跑的數量剛好到上限（jobs=3 時是 3、jobs=1 時是 1）
- ✔ 〔行為〕千秋盃金鑰暫存資料夾：每支檔各一個子資料夾、跑完刪掉；沒給 XQ_CUP_KEY_DIR 就不動；其他環境變數照傳
- ✔ 〔行為〕XQ_TEST_JOBS：只收正整數；沒給照核心數
- ✔ 〔行為〕參數不齊、jobs 不是正整數：直接報錯，不當成跑完
- ✔ 〔行為〕TAP 解析：tapParse 照 testkinds.js runFile 的規則（ok／not ok、SKIP 不算通過、TODO 另計、\# 與 \\ 還原、子測試不算、只報檔名＝0 項、載入就壞＝1 項失敗）
- ✔ 〔行為〕跟舊程式對答案：runFileAsync 跟 testkinds.js runFile 跑同一支真的測試檔（含略過的），結果一模一樣
- ✔ 〔行為〕改壞驗證：照完成順序放回、不限同時數量、全部共用同一個金鑰資料夾、XQ_TEST_JOBS 收 0、SKIP 算成通過、檔名那一項不還原成 0 項，上面的檢查都要抓得到

### test-toast-pass-1117.js

- ✔ 〔待分類〕〔樣式〕.toast 讓點選穿過去（pointer-events:none）
- ✔ 〔待分類〕〔接點〕故鄉說明是 toast（#toast，class toast），起航是星槎圖左下角的入口
- ✔ 〔待分類〕〔安全〕沒有任何 toast 掛點選（穿過去不會讓哪顆按鈕失效）

### test-touch-fixes.js

- ✔ 〔行為〕iPhone SE：掉出畫面的出口標籤往上推，下緣（含 44px 點選範圍）留在視窗高 − 12px 以內
- ✔ 〔行為〕有底部安全區（Home 條 34px）時讓開安全區；本來就在畫面內的不動
- ✔ 〔行為〕油盞被「匯入棋譜／局面還原」那排蓋住時往下挪到卡片下面，紙籤同一欄就往右讓開
- ✔ 〔行為〕沒有被蓋住時油盞、紙籤都不動
- ✔ 〔行為〕同機對下認輸：沒取名字時不再寫「黑方（黑方）」；有名字照舊加括號
- ✔ 〔混合〕設定場景：字體、本命棋子、小鎖匣的 44px 點選範圍互不重疊，也不超出 375px 畫面
- ✔ 〔混合〕棋譜庫：書樓三口箱 44px 互不重疊；經典世界的三冊合成一顆（點了開三冊選單）
- ✔ 〔原始碼〕場景金框標籤的 44px 點選範圍交給 07z R07（::before＋相鄰切開），m.css 不另外蓋掉它的 ::before
- ✔ 〔原始碼〕面板關閉鍵、比賽對局箱、角色按鈕、💬 泡泡
- ✔ 〔原始碼〕大師對局清單：觸控時列高 48、翻頁鍵與紙籤至少 44
- ✔ 〔原始碼〕對局頁：棋規徽章、3D 場景、著法籤 44 高；頂欄圖示有間隔；星槎「立體」讓開底部安全區
- ✔ 〔原始碼〕11/13 開發者截圖：首頁「回報問題」跟快速對局置中對齊（列裡的 .hm-inst 把 left、bottom 歸零）；今日推薦建好立刻推回畫面內、下一幀前再推一次（不再先畫在外面再跳）

### test-tw-rebuild-1219.js

- ✔ 〔行為〕tw113：走完 8 手 judgeState 不判，重新載入後也不能變成待核
- ✔ 〔行為〕千秋休閒規則（沒有 rc）照舊：重新載入後跟 judgeState 一致
- ✔ 〔行為〕改壞驗證：stateRebuild 拿掉 tw113 分支，臺灣棋規重新載入後又變成千秋規則的結果

### test-ui-1113.js

- ✔ 〔行為〕② toast 換行規矩：放得下就一行；放不下先縮字（最小 12px）；還是放不下才換行
- ✔ 〔行為〕① P0 看我的棋力：全域點擊委派（不靠事後綁定）；結果視窗還沒出來時 tick 繼續等
- ✔ 〔行為〕③ 幻影棋客的台詞換掉；④ 經典世界的懸浮畫卷拿掉
- ✔ 〔行為〕⑤ 首頁左右貼邊只歸 hmClamp 管，其他三支看到 data-hmc 就不碰左右
- ✔ 〔行為〕⑥ 空地上走路途中再點同一處不再瞬間到達；往出口走時再點一下＝直接換頁照舊

### test-ui-redundancy.js

- ✔ 〔行為〕練功房主按鈕隨已選模式寫字（CR_GO）
- ✔ 〔行為〕練功房卡只留一行會影響決定的資訊（crInfo）：級數／執棋／算不算分
- ✔ 〔原始碼〕練功房卡不再重複同名標題與三種模式說明；晉級賽保留中途重開判負規則；三模式比較收進「模式差在哪？」
- ✔ 〔原始碼〕說明不被裁、小帥不遮：卡片標 data-bot-avoid；crFit 照看得到的範圍重排；不改 bot3d.js
- ✔ 〔行為〕首次主行動 hot 只剩一個（hbFirstHot）：新手訓練營 hot、象棋規則不 hot
- ✔ 〔原始碼〕fresh 跟首頁 hmNew 同一套（campSeen／record／tsmProgNow）；不動 hbBridge 區塊
- ✔ 〔行為〕出口標籤縮短成單一目的地（EXITS 學習／對戰）
- ✔ 〔原始碼〕初次提示改成讓真的出口外框亮起（shwXHi/.ex-hi），不再放像按鈕的假「出去」提示
- ✔ 〔原始碼〕移除常駐 hb-tag 提示；首次進對戰頁改用短暫提示 hbBtlTip，線上入口名稱＝線上對戰
- ✔ 〔行為〕首頁首次主按鈕＝學走第一手，進新手訓練營（HM_FIRST，執行）
- ✔ 〔原始碼〕首頁三狀態：首次＝學走第一手、有未完棋局＝接著下、回訪＝快速對局（不弄壞續局 hmQuickId／rsGoOnce）
- ✔ 〔混合〕兩處同機入口統一叫「同桌對弈」；螢幕報讀加「兩人共用這台裝置」，畫面不加小字
- ✔ 〔行為〕棋譜庫三入口照第一步命名（LB_SPOTS），進入後保留正式書名
- ✔ 〔原始碼〕返回後保留選人或選冊結果（LB_LAST）、回同一部書面板照原樣打開（LB_PN）
- ✔ 〔行為〕棋盤外觀三入口依控制結果命名（SM_SPOTS）
- ✔ 〔行為〕面板小節標題換成同一套字（SM_SECNM）
- ✔ 〔原始碼〕場景入口與面板小節標題一致（smSecNm 套在 setMap 與各入口面板 EW）
- ✔ 〔原始碼〕改過的檔沒有控制字元或 CR（Bash 反斜線事件、Python CRLF 事件）

### test-undo-free-per-game-1218.js

- ✔ 〔行為〕A 盤用完 3 次，去 B 盤悔 1 次再回 A：A 仍是 0、B 剩 2
- ✔ 〔行為〕舊格式 {id,n} 照讀；最多記最近 12 盤
- ✔ 〔行為〕改壞驗證：換回只存一筆的寫法，回 A 盤又滿 3 次

### test-upd-notitle-1116.js

- ✔ 〔待分類〕〔行為〕更新重載（3 分鐘內）：不出開頭畫面；網址沒帶頁面就回原頁；記號用一次就刪
- ✔ 〔待分類〕〔行為〕沒有記號（真的關掉 App 再開）或記號過期（超過 3 分鐘）：照舊出開頭畫面
- ✔ 〔待分類〕〔原始碼〕套用新版的共同路徑先保留網址，再安全重載

### test-var-perp-avoid-1218.js

- ✔ 〔行為〕〔行為〕備用棋手落後時不再一直將軍到被判長將負；勝負由棋盤決定
- ✔ 〔行為〕〔行為〕varengine bestMove 的 avoid：避開的根著法不會選；全部都避開時照舊回一步合法著法

### test-varengine.js

- ✔ 〔行為〕標準開局：走法數 44，perft 2＝1920、perft 3＝79666
- ✔ 〔行為〕走法跟 App 的 core.js 完全一致（隨機對局 3000 個局面）
- ✔ 〔行為〕蹩馬腿：b0 傌前面 b1 有子，只剩 b0d1
- ✔ 〔行為〕塞象眼：c0 相的 d1 有子，不能去 e2
- ✔ 〔行為〕炮架：隔一子才能吃，沒架或兩個架都不能吃
- ✔ 〔行為〕將帥照面：中間只有一子時那子不能離開直線，帥也不能走到照面的線上
- ✔ 〔行為〕兵：沒過河只能直走，過河後可以橫走，不能後退
- ✔ 〔行為〕FEN、App 格式、ICCS 進出一致；也認 H（馬）E（象）
- ✔ 〔行為〕validateSetup：標準陣合法；16 子、一個帥、半場、仕位、相位、九宮、預算、將軍、照面各條錯誤（中文）
- ✔ 〔行為〕本命子八折：齊轍 5 俥 47 分合法（含第 5 俥加價），沒打折就超預算；七星本命陣在新規則下全部合法、在預算內
- ✔ 〔行為〕11/13 定案點數：俥 10 炮 6 傌 3.5 相 2 仕 1 兵 0.5；同類大子超過 4 顆每顆加 1 分；沈方庭九宮內的仕、相八折
- ✔ 〔行為〕genSetup：各風格 × 30 個種子都合法、在預算內；同一種子結果相同；against 會避開將軍與照面
- ✔ 〔行為〕dailySetup：同一天結果相同、不同天會變、開局合法
- ✔ 〔行為〕非標準陣容：5 傌、5 俥、全炮對全兵能搜出合法著法，也能一路下到終局
- ✔ 〔行為〕將死與困斃：沒有合法著法都算走方輸
- ✔ 〔行為〕一步殺：level 7 一定找到 a0d0 殺棋
- ✔ 〔行為〕三次重複判和、雙方沒攻擊子判和、回合上限判和
- ✔ 〔行為〕level 與 weaken：低級會亂走、高級固定走好棋；weaken 降級並加雜訊；weakenNext 只影響接下來 N 次
- ✔ 〔行為〕評估：線性特徵 × 權重＝evaluate（Texel 調參的前提）；換權重、讀權重檔都有效
- ✔ 〔行為〕Worker 包裝：postMessage 進出（用 vm 模擬 worker 環境）

### test-verify-daily.js

- ✔ 〔行為〕① 名冊檔跟程式重算的每一天一樣、題目內容雜湊跟題庫一致（2026-11-13～2029-12-31）
- ✔ 〔行為〕① 名冊檔就是工具照現在的程式＋題庫產生的：重產一次一字不差（沒有產生時間之類會變的東西）；LF、沒有控制字元
- ✔ 〔行為〕② 竄改名冊檔：改某一天的題號、或只改 days 不改 daysHash，都抓得到
- ✔ 〔行為〕② 竄改題庫：某天那題的局面、答案樹被改了，抓得到是哪一天哪一題
- ✔ 〔行為〕② 偷改程式裡的名冊：從第 1 批刪一題、改第 1 批生效日、改第一天，都對不上
- ✔ 〔行為〕③ 照規矩加新的一批（生效日在未來）：只有那天以後的日子可能變；--diff 列出新的一批、判定合規
- ✔ 〔行為〕③ 照規矩下架（生效日在未來）：那題從生效日起不再出、之前不變；生效日設在已經出過的日子＝抓出來
- ✔ 〔行為〕③ 偷改舊的一批（從第 1 批刪一題）：--diff 抓出「舊的第 1 批被改掉」和過去被換掉的日子
- ✔ 〔行為〕④ 用已發布的 index.html（模組內嵌在網頁裡）也能核對；--date、--changes、--diff、結束代碼
- ✔ 〔原始碼〕daily.md：兩份逐字相同、寫了公開名冊檔、對照工具和它的用法

### test-visit-place-1117.js

- ✔ 〔待分類〕〔重現〕截圖那一頁：泡泡不再蓋到「棋話一頁」，也不蓋任何入口、站名
- ✔ 〔待分類〕〔對照〕拿掉修補（舊 v7Place：5 個角落、寬度固定）就會選到蓋住「棋話一頁」左邊那一角
- ✔ 〔待分類〕〔縮窄〕左右兩邊上下都排滿、只剩左上那一角時：泡泡縮窄讓開右上的入口
- ✔ 〔待分類〕〔穿透〕整頁都是入口、怎樣都會碰到：泡泡本身點擊穿透（只留頭像、✕ 能按），而且挑蓋得最少的位置
- ✔ 〔待分類〕〔重放〕放好以後入口挪了位置（換英文字、推標籤）又蓋到：0.7、2 秒各看一次，蓋到就重放
- ✔ 〔待分類〕〔接線〕來訪泡泡、07t 劇集小卡都用 v7Place

### test-w101-first-move-1124.js

- ✔ 〔行為〕playFirstWait：至少等 0.6 秒；棋盤還看不到就每 0.3 秒再看；看得到就走；最多等 20 秒
- ✔ 〔行為〕#134 Android 預驗：慢的機器封面停 23 秒——封面還在時不受 20 秒上限，另外最多等 90 秒
- ✔ 〔原始碼〕playEngine 一開頭、在棋友棋路與引擎之前，電腦先手（還沒走過任何一步）就照 playFirstWait 延後；就緒＝棋盤顯示、3D 建好、封面收掉
- ✔ 〔原始碼〕依賴的訊號還在：park3d 的根元素是 .park3d；封面掛上時加 pk-veil，封面收掉（reveal）或園子關掉（destroy）時拿掉

### test-w102-master-gate-1124.js

- ✔ 〔行為〕掌門局：封面是那一派的門內圖、走進中炮門、掌門葛青禾等你過招（不寫大廳），不帶朝代名言（沒有 qk）；地點標籤 🏯 中炮門
- ✔ 〔行為〕掌門局英文介面：Enter the Central Cannon School／Master Ge Qinghe is ready for a game
- ✔ 〔行為〕不是掌門局（一般驛站旅人、石桌往事、沒有局）：zmGate／zmPlace 回 null
- ✔ 〔行為〕驛站旅人、秘境棋友：封面改成園子（3D 實際就是園子），不再寫驛站、燈下；標籤 🍃 〇〇的園子名
- ✔ 〔行為〕從十州門派點門下棋友（jRets 返回處是 #/jianghu/hall/<派>）：到園子裡下一盤；其他來源照『走進〇〇』
- ✔ 〔行為〕英文介面：園子封面與標籤都是英文，不帶中文名字
- ✔ 〔原始碼〕08b-cpugame.js：封面先問 zmGate，再來驛站與門下棋友用 cgGardenGate，其餘園子封面也有英文；標籤先問 zmPlace，再來 cgParkLabel

### test-w104-jhgate-1124.js

- ✔ 〔行為〕播不播：從別的朝代（含經典世界）走進十州棋館才播；停靠明朝、從十州棋館自己的頁回來、重新整理或直接開網址、同一次換頁播過了都不播
- ✔ 〔行為〕文字：第一次「星槎泊入晚明江淮」、之後「十州棋局再開」，標題「萬曆江淮・十州棋館」；英文介面全英文
- ✔ 〔行為〕星線棋盤是標準象棋盤：9 條直線、10 條橫線，中間 7 條直線在河界斷開、兩邊不斷，兩個九宮各兩條斜線（共 30 條）
- ✔ 〔原始碼〕包住 Jianghu（不改 07z9b）：頂欄換成萬曆江淮；只在 #/jianghu 本頁播；圖載到才播、換頁就收；m.html 排在 07z9b 之後、迷宮之前；看過的記號跟著旅程存檔

### test-w106-maze-tex-cdn-1124.js

- ✔ 〔行為〕同源載得到：只要一次，不碰 CDN
- ✔ 〔行為〕同源載不到：改向 XQ_CDN＋相對路徑要一次，載到就換上
- ✔ 〔行為〕CDN 也載不到：只重試一次，不會一直重試（照舊用程式畫的磚紋）
- ✔ 〔行為〕不是 data/ 底下的網址（xqCdnRel 回空字串）：不往 CDN 要

### test-w107-cupmap-l1610.js

- ✔ 〔行為〕條目：經典、原圖、漢、唐、魏晉 5 張都登記、共用座標；檔名各自加 _l1610；07y7 的圖網址找得到；夜版沒有登記
- ✔ 〔行為〕疊圖座標：跟原本常數同格式；三扇屏風左中右、中扇最大；大掛板在屏風右邊；英雄帖在中扇下方；都在圖內
- ✔ 〔混合〕燈掛在帳額兩端的掛環正下方（json 的燈鉤），燈寬 2.6%；右燈只蓋到大掛板右上角的留白（不超過 60×50px）
- ✔ 〔行為〕量好的點照 json 寫死：屏風中扇左上、大掛板左上、英雄帖左上、綵球、入口、出口（抄錯就紅）
- ✔ 〔行為〕cp2Geo：橫式圖給條目 fx 和 2560×1600；原圖給原本的常數和 768×1376
- ✔ 〔行為〕走路：邊的兩端、小動作的站點都是節點；從 home 走得到每個節點；入口都在安全區內
- ✔ 〔原始碼〕開頁照 scwPre 選圖；fit、燈、綵球照 cp2Geo；掛 scwMount（apply＝draw，換圖時 onCfg 換走路設定並馬上 draw）

### test-w107-feedback-l1610.js

- ✔ 〔行為〕條目：fb_day 登記在 07sw 的 SCW，檔名加 _l1610、2560×1600；07s3 的圖網址找得到它；夜版沒有登記（照舊直圖）
- ✔ 〔行為〕銅匭：三口的類型、名稱、圖示、順序跟原本 FBP_SLOT 一樣，座標由左到右；送出時照 ty() 的序號投進對的那一口
- ✔ 〔行為〕疊圖座標：信箋三點、印、待送數、附件、回條、類型小籤都在圖內；信箋 o→x 往右、o→y 往下
- ✔ 〔行為〕走路：邊的兩端都是節點、每個節點接得到 home；書桌桌面跳點接到節點
- ✔ 〔混合〕飛鴿：橫式圖（data-scw 有值）不飛、回 false，照舊投進銅匭；原圖照舊往下走（不被這條擋）
- ✔ 〔行為〕座標組 GEO：橫式圖用條目 fx（2560×1600、類型小籤 tyY 760），原圖用原本的常數（768×1376、520）；兩組每一欄都有
- ✔ 〔行為〕走路出口：橫式圖的記憶名 fbpL 登記自己的出口（json 建議的位置），不動直圖的 fbp
- ✔ 〔原始碼〕render 照 scwPre 選圖；換圖用 place() 原地重放（不整頁重畫）；掛 scwMount（記憶名照圖換 fbp／fbpL）；類型小籤橫式時往內收

### test-w107-hall-l1610.js

- ✔ 〔行為〕條目：十派都登記在 SCW（鍵 zmhall/<派>），檔名加 _l1610；量好的點照 json 寫死
- ✔ 〔行為〕jhHallUse：換成橫式時每一套都換對；換回直式全部還原成原值（直式原值存起來，不被弄丟）
- ✔ 〔行為〕迷宮入口（Windows Claude 1 補量）照量好的點寫死、都在圖內、不跟同一派的地點和玩法入口疊在一起（相距超過 80px）
- ✔ 〔原始碼〕JhHall 開頁照 scwPre 決定整套用哪一種；轉向（apply）整頁重畫；JH_HALL_W／H、JH_MATE_W 改成 let
- ✔ 〔混合〕順風小字：直式、橫式都放在這一派大廳標籤正下方、在圖內；八派門內頁實跑 jhHalls8Hall 不再用 768／1376 當除數（審查 #170）
- ✔ 〔混合〕jhHallUse 整個物件比對：十派 JH_HALL 的 seat／w／cut／spots／mates／extra、八派 spots／play.at、兩套走路 N／E／HS／h／look0／W／H 換過去全對，換回直式整個物件等於原值（含 screen）
- ✔ 〔混合〕JhHall 開頁實跑真的 07sw：iPad 橫向開頁用橫式圖、橫式圖載不到退回直圖（不把玩家踢回長卷）；直圖載不到才照舊退回長卷、記 JH_HALL_BAD

### test-w107-libmap-l1610.js

- ✔ 〔行為〕條目：書閣＋11 朝共用一套、石窟另一套，13 張都登記、檔名加 _l1610；10b 的圖網址找得到
- ✔ 〔行為〕量好的點照 json 寫死（抄錯就紅）：書閣六格、三口箱、入口；石窟六片古譜、10 片玉冊、整捆竹簡、入口
- ✔ 〔行為〕石窟玉冊：右 6 片＝六部古譜（cells 就是 slips 的後 6 片）、左 4 片中間是特級大師入口；古譜點選區只蓋右 6 片、不蓋到特級大師
- ✔ 〔行為〕走路：兩套的邊、小動作站點都是節點、從 home 走得到；六格古譜都有小動作；石窟沒有燈檠節點也不用；人物二樓比一樓小
- ✔ 〔行為〕出口：橫式圖的記憶名 libL（書閣往右）、libCL（石窟往左）登記自己的出口，不動直圖的 lib；接的節點都在各自的路網裡
- ✔ 〔行為〕lbGeo：橫式圖給條目 fx；原圖書閣給 LB_CELLS、LB_BOX 和原本的點選區；原圖石窟給 LB_CL
- ✔ 〔原始碼〕開頁照 scwPre 選圖；place 照 lbGeo 重放古譜、木箱、點選區、小棋盤、厚度；掛 scwMount（apply＝place，記憶名照圖換）

### test-w107-night-l1610.js

- ✔ 〔行為〕清單：會用到的檔逐類寫死，合起來 218 張（215＋重畫、重出的 study_night_classic、canju_night_classic、study_night）全部到齊；鍵不重複
- ✔ 〔行為〕日間條目晚登記也接得上：先查不到，日間那條登記後就複製一份（座標、安全區、疊圖、天氣同一份，只換檔名、記 base）
- ✔ 〔行為〕各類對應：夜景 <名>_night<後綴>←<名>_day<後綴>；大廳 lobby<後綴>_night←lobby<後綴>；對戰、學習 <名>[_朝代]_<季>[_night]←<名>[_朝代]，夏季用日間那張、夏夜用夜景那張
- ✔ 〔混合〕scwPre 開頁就選到夜景橫式圖（iPad 橫向）；scwSw7 用夜景橫式圖網址找得到天氣條目；直向照舊原圖
- ✔ 〔行為〕各頁自己寫好的條目不蓋掉；登記完的不再處理（清單變短），沒新增時清單照舊

### test-w107-port-l1610.js

- ✔ 〔行為〕條目：13 朝都登記，鍵是全彩直圖 port_<朝>_f、檔名加 _l1610；船艙有千秋石桌、其他朝有古戰場；夜景、淡彩沒有登記
- ✔ 〔行為〕座標：三扇門 3 個、景點數量跟 PORT_SIGHT 一樣、碼頭盡頭跟 PH4_PIER 同格式；都在圖內
- ✔ 〔行為〕路網：13 朝的邊都接在節點上、從 home 走得到每個節點（含碼頭盡頭）；門、景點、上星槎都有小動作
- ✔ 〔行為〕明朝：home 不直接連 i1（會擦到內湖），改經石堤頂沙路的 m1
- ✔ 〔行為〕走路出口（上星槎）：渡口橫式圖（路網 W＝2560）走出去上橫式圖的船，直圖照舊上 PH4_PIER 的船（審查 #165 第 1 項）
- ✔ 〔行為〕上色過場：轉成橫式圖（圖框 data-scw 有值）時 pcSet 不換圖；直圖照舊換上全彩
- ✔ 〔原始碼〕開頁照 scwPre 選全彩圖；上色過場、風、船艙動態在橫式圖不掛（轉成橫式時藏起來）；走路、渡口主人照條目；景點、碼頭標籤走 scwPut
- ✔ 〔混合〕轉成橫式圖收掉直圖的動態：上色過場停播、疊層和風／WebGL 畫布拿掉、底圖恢復可見（不再 hidden、沒有灰階濾鏡）、按鈕位移清掉、SPX 放手
- ✔ 〔混合〕上色過場：圖框已是橫式圖就不播、拿掉 pc-run；播的時候留 _pcStop 給轉向收掉（停迴圈、拿掉疊層）
- ✔ 〔混合〕風、船艙動態的素材載完時：圖框已換成橫式圖、或畫布已被收掉，就不再把底圖藏起來（直向開頁、素材載到一半轉橫向；審查 #165 第三輪）
- ✔ 〔混合〕ph4Cfg：直圖照 SHW_PORT（身高乘 SHW_PORT_K）、橫式圖照條目路網（W 2560、home 照條目）；主人泡泡 ph4Line、07w5 偶遇的信 oyCfg 都走 ph4Cfg（審查 #165 第四輪）
- ✔ 〔混合〕07w5 偶遇轉向重放：信照當下的路網重找位置；3D 小人收掉舊的、照新路網重掛；07f place 只在直橫換了才叫（審查 #165 第五輪）
- ✔ 〔混合〕4:3 iPad 橫向：07f 照 07fl 推出去的 marginLeft 算 --pcL，標題條往內縮；直圖、16:10 是 0；不改 07fl（審查 #165 第六、七輪）
- ✔ 〔混合〕轉回直向：只重掛風本身（portWindCore，不叫外面包了好幾層的 portWind）和船艙 WebGL；墨粒子補上 fx-map 再掛；只在橫→直那一次（審查 #165 第六、七輪）
- ✔ 〔混合〕旅伴「！」：iPad 轉向時渡口主人重掛、點擊區換一顆，「！」接到新的那顆、不退回看不到的小卡；等 6 秒還沒有才退回（審查 #165 第八輪）
- ✔ 〔混合〕渡口主人載入中被轉向重掛：ph4Load 提早結束時點擊區、泡泡一起收，不留孤兒；07f 重掛時舊的點擊區、泡泡也一起拿掉（審查 #165 第八輪）
- ✔ 〔行為〕天氣：13 朝橫式圖照條目 sw7 下雨雪（m:out，不再被當成室內）、地點照直圖、W／H 2560×1600；落葉樹冠只有唐宋元明清 5 朝、用橫式圖的座標，其他朝不沿用直圖的
- ✔ 〔行為〕木匣：sw7BoxKey 認得橫式圖（回第 3 欄 1）、直圖照舊；橫式圖座標照 json、寬 6%；經典不放
- ✔ 〔混合〕sw7Box：橫式圖放橫式座標、寬 6%、元素鍵加 :l（轉向會換一個）；直圖照舊 10%；存檔的鍵兩邊都是 port:<朝>

### test-w107-setmap-l1610.js

- ✔ 〔行為〕條目：經典版、原圖兩張都登記在 07sw 的 SCW，共用座標、檔名各自加 _l1610
- ✔ 〔行為〕入口：16 個器物都有橫式座標和走路小動作，都在安全區內；出口在圖內
- ✔ 〔行為〕走路：邊的兩端、小動作的站點都是節點；從 home 走得到每個節點
- ✔ 〔行為〕疊圖座標：棋盤四角在圖內、左上左下右下右上；琴囊、3 盞燈在圖內
- ✔ 〔行為〕smScene 用橫式圖：深色不換夜版直圖（換了會把橫式圖蓋掉），疊調暗層＋條目的 3 盞燈；原圖照舊去載夜版
- ✔ 〔行為〕smScene 用橫式圖：琴囊、棋盤框、高對比描金照條目；原圖照 SM_BOARD 的像素
- ✔ 〔原始碼〕開頁照 scwPre 選圖、掛 scwMount（入口＝SM_SPOTS、apply 重畫疊圖）、走路照條目
- ✔ 〔行為〕設定頁夜圖：開頁是原圖、深色先去載夜版；夜版載好時已經轉成橫式圖就不蓋（審查 #158 第 4 項），還是原圖就換上

### test-w107-shippages-l1610.js

- ✔ 〔混合〕條目：起航、書架、棋話、行囊、幻影指導局 5 頁都登記、檔名加 _l1610；入口 id 照原表
- ✔ 〔行為〕量好的點照 json 寫死（抄錯就紅）；說明卡、木牌的位置
- ✔ 〔混合〕shpScw 用真的 07sw：iPad 橫向開頁就換橫式圖、入口和說明卡照條目；轉成直向換回原圖、清掉 style；橫式圖載不到退回原圖
- ✔ 〔混合〕大字模式：橫式木牌以板面中心為準、寬度放大 58/45、top 寫中心、高度交回 CSS；一般字級照條目；m.css 字級照 --fz 放大
- ✔ 〔混合〕石桌棋盤頁 #/ship/pz：iPad 橫向用橫式圖，四角、三團星光照 json；換回直圖全部還原；svg 的 viewBox 跟著換、已擺的棋子重畫；載不到退回
- ✔ 〔混合〕石桌棋盤頁載入 00-util 真的 CDN 補抓監聽：開頁就是橫式圖、同源 404 先等 CDN 那次，CDN 也失敗才退回直圖；退回時清 cdnTry，直圖（只在 CDN）還能再去補抓（審查 #168 第二輪）
- ✔ 〔混合〕石桌棋盤頁重開不累積 resize 監聽
- ✔ 〔原始碼〕5 頁都掛 shpScw；m.css 橫式字級縮小

### test-w107-tablet-board-1125.js

- ✔ 〔行為〕m.css 有 W107 段，裡面一條直向、一條橫向的 @media
- ✔ 〔行為〕手機（直向、橫放）和分割畫面：兩條都套不到，版面跟以前一樣
- ✔ 〔行為〕平板：直向套直向那條、橫向套橫向那條，不會兩條同時套到
- ✔ 〔原始碼〕只套有棋盤的頁、棋盤高度用容器查詢、寬度照 560:620

### test-w107-termsmap-l1610.js

- ✔ 〔行為〕條目：經典版、原圖都登記在 SCW、共用；檔名加 _l1610；07y4 的圖網址找得到；夜版沒有登記
- ✔ 〔行為〕三通碑：跟 TB_STELE 同格式、同順序（棋規、記譜、術語由左到右）；碑面、碑額、標題牌在圖內，標題牌在碑額上方
- ✔ 〔行為〕標題牌、走路小動作照原本的算法從 stele 算；在安全區內；走路路網接得起來
- ✔ 〔行為〕tbGeo：橫式圖給條目的碑和 2560×1600 換算；原圖給 TB_STELE 和 768×1376
- ✔ 〔原始碼〕開頁照 scwPre 選圖；place 照 tbGeo 放青苔和碑面；拓碑動畫照 tbGeo；掛 scwMount（apply＝place）

### test-w107-thememap-l1610.js

- ✔ 〔行為〕條目：經典版、原圖都登記在 SCW、共用座標；檔名各自加 _l1610；07y3 的圖網址找得到
- ✔ 〔行為〕8 塊牌：四角在圖內、左上右上右下左下；順序照 TM_Q（近到遠、左右交錯：偶數在左、奇數在右，越遠越小）
- ✔ 〔行為〕主題小牌、走路小動作：照原本的算法從 tmq 算（小牌離牌緣 53px，閃擊、牽制在下方）；都在安全區內
- ✔ 〔行為〕走路：邊的兩端、小動作的站點都是節點；從 home 走得到每個節點；天氣範圍在圖內
- ✔ 〔原始碼〕開頁照 scwPre 選圖；fit 照當下的圖（條目或 TM_Q）放牌面和流蘇；掛 scwMount（apply＝fit）；小動作照練習狀態

### test-w107b-battle-portrait-1203.js

- ✔ 〔行為〕iPad 直放（820×1180、768×1024 等）不套右側抽屜，抽屜從下面升起、橫向佔滿，戰役圖放大到 36vh
- ✔ 〔行為〕橫放（1180×820、1366×1024、1024×768、橫式手機）照舊右側抽屜；手機直式不變
- ✔ 〔行為〕CSS 跟 btWide 判斷一致：每個尺寸「右側抽屜」⇔ btWide() 為真
- ✔ 〔行為〕改壞驗證：btWide 換回「≥820 或橫式」、拿掉 m.css 直式那段，都要紅；原版對照組要綠

### test-w107e-phone-landscape-1205.js

- ✔ 〔行為〕手機橫放（844×390、667×375、956×440）：場景頁換橫式圖；iPad 橫向照舊換
- ✔ 〔行為〕手機直向、iPad 直向、太矮、接近正方形照舊原圖
- ✔ 〔行為〕scwKindPh 純計算：門檻與開關；scwKind 本身不變（手機橫放照舊回原圖，船上主畫面、書齋牆用它）

### test-w108-sel-glow-1125.js

- ✔ 〔原始碼〕defs 有選中光暈的放射漸層：暖金色（亮起來，不是深色像影子），外圈淡到透明
- ✔ 〔原始碼〕只有選中的棋子畫光暈，畫在棋子底下、跟著抬起 7px，不擋點擊、不加動畫
- ✔ 〔原始碼〕defs 和畫棋子用的是同一個編號（boardBG 收到的就是 uid）

### test-w109-home-cdn.js

- ✔ 〔行為〕原地換成寬版（hmwSet）：同源 404 先等 CDN 補抓，CDN 也失敗才退回原圖；退回後原圖同源再 404 照樣去 CDN 補抓
- ✔ 〔行為〕換網址清掉等待記號：CDN 補抓成功 → 轉回原圖 → 再轉回寬版 → 同源 404，還是先等 CDN，不會直接退回
- ✔ 〔行為〕CDN 補抓成功＝留在寬版；直版 p34 也一樣
- ✔ 〔混合〕開頁就是寬版（07z Home 開頁那條路）：onerror 也走 hmwFail，一樣先等 CDN
- ✔ 〔混合〕用原圖時（hmw 是空的）載不到：hmwFail 不做事，照舊交給 00-util 補抓；原始碼裡退回寬版只剩 hmwFail 一處

### test-w111-cdn-release-1204.js

- ✔ 〔行為〕① plan：只帶符合的改動、其他換回或先不帶；不准刪、切塊大檔不換回、沒東西或太多都停
- ✔ 〔行為〕② 整套跑通：CDN 只多這次帶的檔（含切塊大檔），其他照舊；收據記下每一步
- ✔ 〔行為〕③ --dry-run：列計畫、不上傳、CDN 不變
- ✔ 〔行為〕④ 上傳後 CDN 清單一直沒換：等到逾時就停、結束代碼 1、收據記差異
- ✔ 〔行為〕⑤ CDN 上的檔內容壞掉（清單對、內容錯）：下載核對抓到、結束代碼 1
- ✔ 〔行為〕⑥ wrangler 失敗：結束代碼 1、不往下核對
- ✔ 〔行為〕⑦ 新的切塊大檔先不帶：parts.json 和每一塊都從 stage 拿掉，CDN 上也沒有
- ✔ 〔行為〕⑧ 找不到 cdn-deploy.js（在公開倉庫裡直接跑）：參數錯、結束代碼 2

### test-w115-ld-landscape-1202.js

- ✔ 〔行為〕純判斷 ldKind：iPad 橫向用 l1610；iPad 直向、手機直放、手機橫放（短邊不到 600）、接近正方形都用原圖
- ✔ 〔行為〕直放用原圖、橫放用 _l1610（iPad 直向／橫向、手機直放／橫放開載入卡）
- ✔ 〔行為〕10 張都有對應的橫式檔名（跟 output/w115-loading 的 10 個 _l1610 一一對上），直式檔名照舊
- ✔ 〔行為〕轉向：iPad 橫向看完一張轉直向，下一張就換回直式圖；再轉橫又用橫式
- ✔ 〔行為〕橫式圖載不到：同源 404 先等 CDN，CDN 也失敗才退回這張的直式圖，直式圖照常淡入、字照常換；這次開 App 這張不再試橫式
- ✔ 〔行為〕橫式圖從 CDN 補到：用 CDN 那張，不退回
- ✔ 〔行為〕直式圖也載不到（同源、CDN 都沒有）：照舊 0.4 秒後跳下一張，不卡住
- ✔ 〔行為〕改壞驗證：每一種改壞都讓至少一個情境失敗（對照組：原始碼全部通過）
- ✔ 〔行為〕開關關著（LD_L_CDN=false）：iPad 橫放也照舊用直式圖，一整圈都不去要 _l1610；12/04 圖已上 CDN，原始碼預設改成 true

### test-w121-pk2d-tip-1202.js

- ✔ 〔行為〕提示不壓到「▦ 平面棋盤」和右下 ＋／－ 的點選範圍（直向 280～768、橫向 300～700；2 顆與大棋盤 5 顆）
- ✔ 〔行為〕375 以上的直向手機：提示照舊 260 寬、在按鈕上方 10px 以內（不因為讓位變小）
- ✔ 〔行為〕橫向矮螢幕：提示在「▦ 平面棋盤」正下方、左緣跟按鈕對齊，箭頭朝上
- ✔ 〔行為〕黑洞第一戰滿版（bhx-full）橫向：按鈕還在左下，提示不套橫向規則（不會被上下撐滿）
- ✔ 〔行為〕改壞會紅：拿掉讓位、或橫向提示放回左下，上面的算法抓得到
- ✔ 〔行為〕點偏出提示；接著點到自己的棋子，提示就收、按鈕不再跳動（搖桿出來時不被蓋）；沒選到子時提示照留
- ✔ 〔行為〕提示的字跟按鈕的方向一致：直向「按下面」，橫向矮螢幕「按上面」，黑洞第一戰滿版照舊「按下面」

### test-w121-toast-place-1130.js

- ✔ 〔行為〕有確認框開著時，提示改到上方、離頂端至少避開頂欄（不蓋框裡的主按鈕）
- ✔ 〔行為〕頁面有出口（場景頁）時，提示同樣改到上方，不壓到左下的出口和小帥泡泡
- ✔ 〔行為〕其他頁面照舊：.toast 預設還是在底部

### test-w122-grade-tap-1202.js

- ✔ 〔行為〕根因：375×812 直向，自己跳的說明上下都會蓋到 → 不跳，也沒記看過
- ✔ 〔行為〕對照：同一套假畫面，空間夠（412×915 短說明）時照舊自己跳
- ✔ 〔行為〕第一次點評等字：出現完整說明（白話＋「點一下可以再看說明」），記 tmxSeen
- ✔ 〔行為〕之後照現在：第二次點同一個字、點別的字，只講白話，不再補那一句
- ✔ 〔行為〕自己跳出來過的（大畫面、以前的版本）：點的時候照現在，不再補
- ✔ 〔行為〕第一次講到「約幾個兵」補一句不是棋子數（沿用 tmxPw），只補一次
- ✔ 〔行為〕點過的字，之後畫面放得下也不會再自己跳一次
- ✔ 〔行為〕英文版：完整說明是英文、沒有中文；第二次照現在
- ✔ 〔行為〕位置：三種直向版面，最長的完整說明都在畫面裡，不蓋狀態列、著法條、工具列按鈕
- ✔ 〔行為〕改壞驗證：不補、每次都補、不記 tmxSeen，都會被抓到

### test-w126-ipcompat.js

- ✔ 〔行為〕判斷：只有原生 App 在 iPad 相容視窗（手機寬）才加；iPhone、真 iPad 寬度、Safari 網頁版、Android、沒觸控的 Mac 都不加
- ✔ 〔行為〕轉向、改視窗大小時重算：手機寬→寬→手機寬，class 跟著加、拿掉、再加
- ✔ 〔原始碼〕m.css：xq-ipcompat 時 #topbar 左邊留 76px，寫在檔尾、!important，蓋得過 html body.bh-field #topbar 的內距

### test-w127-hguard-no-1202.js

- ✔ 〔行為〕仕角炮第 4 課 a：回饋改說只有三路的馬護得到，七路的馬腿被自己六路的炮塞住
- ✔ 〔行為〕過宮炮第 4 課 a：炮也在六路，同樣改成精確說法
- ✔ 〔行為〕兩匹馬都護得到（中炮第 4 課 b）：照舊用原本「三路或七路」的說法
- ✔ 〔行為〕別的說法、或少的那一匹不是被自己的子塞住馬腿：不改
- ✔ 〔行為〕執黑鏡像：右炮平到 f7（黑方的六路）塞住 g7 馬往中卒的馬腿，只有三路（馬2進3）護得到
- ✔ 〔原始碼〕上課頁「不是這一課要練的」那一支先問 oscHgNo

### test-w129-wenshi-1202.js

- ✔ 〔行為〕北周載入卡 ld05：名句照《周書》作「帝制象經成」，跟 06-cpu 的名句一致
- ✔ 〔行為〕唐代前院老樹：「擊四方」註明《太平廣記》作「係」；魏晉前院老樹說《象經》跟今天的象棋不一樣

### test-w131b-hub-fill.js

- ✔ 〔原始碼〕xflItems：.shp-spot 和 .cy（朝代殘影）都算可以裁
- ✔ 〔行為〕入口是 .shp-spot 加天上的 .cy：照樣填滿寬度（820×1180 大廳）
- ✔ 〔行為〕大塊點選區（棋譜庫古譜書架，高 ≥100）加推得動的入口：照樣填滿，大塊的中間那段一定看得到；大塊擺不進就照原本少放大

### test-w134-maze-joy.js

- ✔ 〔行為〕中間死區不算推：拇指剛按下、還沒推出去不會走
- ✔ 〔行為〕平面版：上下左右（畫面座標往下為正）
- ✔ 〔行為〕斜俯視：北在右上、東在右下、南在左下、西在左上（跟畫面上的菱形格子同方向）
- ✔ 〔行為〕換方向有黏性：在交界附近抖動不會一直換，推過交界夠多才換
- ✔ 〔行為〕橫的畫面放右下（右手拇指），直的放左下
- ✔ 〔原始碼〕迷宮頁掛上搖桿；原本的方向鈕、鍵盤方向鍵照舊；m.html 在迷宮後面載入
- ✔ 〔行為〕搖桿位置可以自己放（開發者 11/26「左邊或是右邊或是任何地方」）：存比例、換尺寸照比例放、整個圓盤含把手都留在框裡
- ✔ 〔行為〕點一下把手換位置：左下 → 右下 → 預設 → 左下
- ✔ 〔原始碼〕把手：拖＝搬到任何位置並記住（直的、橫的各一份）；點一下換左右；拖的時候不會走

### test-w135-hold-fell-1130.js

- ✔ 〔混合〕四場城破的守城戰：結算照史實說沒守住，不說「城守住了」
- ✔ 〔混合〕其他守城局照舊「城守住了」；不是守城照舊「撐住了」；資料寫 fell:1 也認
- ✔ 〔原始碼〕守城局的 outro 交給 battleHoldOutro，不再寫死「城守住了」

### test-w136-odds-boards-1130.js

- ✔ 〔混合〕24 場都有指定的起始盤；起始盤種數：千秋難度至少 16 種、聽書難度至少 10 種
- ✔ 〔混合〕每個起始盤都合法：拿掉的格上真的有紅子、雙方都有合法步、沒人被將、帥將不照面
- ✔ 〔混合〕換難度照同一套規則：檔次跟資料一致、同一檔永遠是同一盤、電腦等級跟資料一樣、說明文字跟實際拿掉的子對得上
- ✔ 〔混合〕資料換成認不得的讓法、或沒指定的新場次：照資料原樣

### test-w140-relic-text-1129.js

- ✔ 〔行為〕① 隋五銖：寫明 581 年即位就鑄、589 年統一南北，不再說統一後才鑄
- ✔ 〔行為〕② 富春山居圖：火燒在清順治七年（1650），沒有「明末」
- ✔ 〔行為〕③ 趙州橋地名說明：大拱兩肩各開兩個小拱

### test-w149-siege-refit-1130.js

- ✔ 〔行為〕park3d：3D 框的父層尺寸一變，就讓下一格跑版面檢查並喚醒繪製
- ✔ 〔行為〕park3d：roBox 用到的 roomN 在前面宣告、frame 每 60 格的檢查還在、destroy 會斷開
- ✔ 〔行為〕park3d：模擬框變矮——回呼後下一格 roomN 自增就等於 60 的倍數

### test-w151-ph06b-unskip-1203.js

- ✔ 〔行為〕① 略過清單清空；資料是新走序
- ✔ 〔行為〕② 新走序進主線、舊的漏中卒走序不在
- ✔ 〔行為〕③ 改壞驗證：放回略過清單，新走序那條就消失

### test-w158a-report-1128.js

- ✔ 〔行為〕檢舉：在線但到不了收件處（sendBeacon 照收也不算）→ 不說「已送出」，排進佇列、我的檢舉是排隊中，回條說還沒送出
- ✔ 〔行為〕刪除請求：在線但到不了收件處 → 按鈕下面寫排隊中、回條標題不是「已申請刪除」；補送拿到回條才變已送出
- ✔ 〔行為〕收件網址沒設（模擬沒部署）時，W158① 的舊路照舊：sendBeacon 被拒、fetch 也失敗 → 不說已送出、排進佇列
- ✔ 〔行為〕伺服器那一端出錯（表單沒設定、postForm 丟錯）：刪除請求不顯示成功
- ✔ 〔行為〕檢舉在送出前就失敗（讀不到自己的資料、沒排進佇列）→ 回條說「沒送出」請再檢舉一次，也不記 30 分鐘防重複
- ✔ 〔行為〕佇列滿了：排隊中的刪除請求、檢舉不會被後面 40 則意見回饋擠掉；一般回饋照舊最多 30 則
- ✔ 〔行為〕重要請求多到真的被擠掉（超過 60 筆）：最舊的明確標「沒送出」並跳提示，不默默消失、不說已送出
- ✔ 〔行為〕不在佇列裡又沒記送出（例如被別的程式清掉）＝沒送出；舊版紀錄照實說不確定
- ✔ 〔行為〕補送的時候又排進新的一筆：寫回佇列不會把它蓋掉
- ✔ 〔行為〕成功才顯示成功：有網路、收件處回條對得上 → 檢舉回條「已送出」、刪除請求「已申請刪除」
- ✔ 〔行為〕改壞驗證（W226）：拿掉轉向收件網址 → 到不了 Google 時 sendBeacon 照收，檢舉、刪除請求又顯示已送出
- ✔ 〔行為〕改壞驗證（W226）：rcptPost 沒拿到回條也當成功 → 檢舉、刪除請求又顯示已送出
- ✔ 〔行為〕改壞驗證（沒部署時的舊路）：postForm 拿掉 rid 判斷 → 傳輸全部失敗時檢舉、刪除請求又顯示已送出
- ✔ 〔行為〕改壞驗證：佇列換回 slice(-30) → 刪除請求、檢舉被擠掉
- ✔ 〔行為〕改壞驗證：srvDelState 換回「不在佇列就算已送出」＋舊佇列 → 被擠掉的刪除請求顯示已送出
- ✔ 〔行為〕改壞驗證：回條換回只看 ok → 沒送出的檢舉講成「會自動再試」

### test-w158b-xfer-1128.js

- ✔ 〔行為〕取消取代：碼不用掉、分段不清、不寫回條、新手機不記收過，舊手機不顯示搬完；取消後同一組碼還能再輸入
- ✔ 〔行為〕確認取代：資料寫完（XQSave.load）之後才用掉碼、寫回條，舊手機這時才看到「已轉到新手機」
- ✔ 〔行為〕兩支新手機同時下載：先按取代的拿到；另一支再按取代時發現已經轉走，這支手機不改動
- ✔ 〔行為〕資料寫完、回條送不出（斷線）：留待補，下次開機 9 秒補送，舊手機才看到搬完；碼本身不記在新手機
- ✔ 〔行為〕產碼格式＝輸入可收的格式＝書箱認得出：xfSend 顯示 5-5，07s4 認碼、新手機照顯示的字輸入收得到
- ✔ 〔行為〕兒童模式產碼要家長確認：沒答對不連線不上傳；答對才上傳並記 pg；一般模式不用
- ✔ 〔行為〕兒童模式開機 9 秒：沒有家長確認的 xq_xfOut 不連線並清掉；確認過的、一般模式照舊查回條
- ✔ 〔行為〕改壞驗證：做壞的版本要被上面的情境抓到
- ✔ 〔原始碼〕書箱券上、重新打開的轉移碼照 5＋5 切；畫面最後換成 xf4Recv；XFER4 那段不碰畫面；xf4Download 舊介面照舊＝xf4Fetch＋xf4Commit

### test-w158c-kidtext-1128.js

- ✔ 〔原始碼〕舊說法（不連線、資料不送出）在畫面程式與字典都不見了
- ✔ 〔原始碼〕新說法都在畫面程式裡
- ✔ 〔原始碼〕新說法在內建字典都有英文（不靠只放 CDN 的外掛字典）
- ✔ 〔行為〕改壞驗證：把舊說法放回去，檢查要抓得到

### test-w158d-kid-xfer-1202.js

- ✔ 〔行為〕家長確認後上傳成功：只開一條連線、只碰自己的 x/<id>，沒有遺囑、不帶玩家編號、不送在線狀態與排隊資料，傳完就斷
- ✔ 〔行為〕新手機收完：兒童模式的舊手機 45 秒後看到回條、清掉、收回許可，之後不再連線
- ✔ 〔行為〕許可不能被借用：上傳前、中、後送回饋、檢舉、大廳、殘篇閣、千秋盃、觀戰都不連
- ✔ 〔行為〕沒有許可、許可過期、用過一次：都不連，訊息說要家長確認
- ✔ 〔行為〕窄連線本身：別的主題、別的 id 都不准；clean 只准送空的；收回或滿 3 分鐘馬上斷線
- ✔ 〔行為〕傳到一半斷線：說實話、記 x:1，連得上以後自己清掉
- ✔ 〔行為〕過期沒人收、App 關掉過：兒童模式下次打開只開窄連線清掉，不連大廳
- ✔ 〔行為〕沒有 pg 的 xq_xfOut：開 App 照舊不連、清掉紀錄
- ✔ 〔行為〕家長關掉大廳（net:false）同樣走窄連線
- ✔ 〔行為〕連不上伺服器：說連不上（不是斷在一半），停止重試、收回許可
- ✔ 〔行為〕net.js 不給（許可被收回）：說家長確認過期，不說斷線
- ✔ 〔行為〕產碼畫面按作廢：清掉伺服器上的、說已作廢；連不上就照實說還沒作廢
- ✔ 〔行為〕兒童模式的新手機輸入轉移碼：馬上說要家長先關，不連線
- ✔ 〔行為〕一般玩家不受影響：照舊走大廳連線，不開窄連線，K 沒有 wipe
- ✔ 〔行為〕改壞驗證：做壞的版本要被上面的情境抓到
- ✔ 〔行為〕W291 一般模式：存得住才回成功，而且新手機真的收得到
- ✔ 〔行為〕W291 一般模式：伺服器滿了存不住，要回報失敗、不留紀錄
- ✔ 〔行為〕W291 一般模式：讀回逾時、讀回內容不一樣，都算失敗
- ✔ 〔行為〕W291 兒童模式窄連線：伺服器滿了也不會說成功
- ✔ 〔行為〕W291 改壞驗證：拿掉讀回核對，滿了還會說成功

### test-w159-battle-fixed-1203.js

- ✔ 〔行為〕五個難度挑到的殘局題一模一樣（同一場仗不再換題）
- ✔ 〔行為〕固定的題＝修之前「入局」挑到的題（預設難度的玩家看到的題不變），而且在入局的題目範圍內
- ✔ 〔原始碼〕開題、軍師盤面、星槎加練避題都用同一個固定鍵；說明頁寫明題目固定、聽書少讓一檔
- ✔ 〔行為〕改壞驗證：換回照目前難度挑，第一項要紅；原版當對照組要綠
- ✔ 〔行為〕〔#426 預驗〕shipBuild 指定難度：等於那個難度原本挑的題，而且不蓋掉目前難度星槎用的快取
- ✔ 〔原始碼〕battlePicks 排除星槎題、後備題都固定照入局（BTL_PK_DN）
- ✔ 〔行為〕改壞驗證（#426）：shipBuild 不理指定難度，入局那份就跟著目前難度變；原版當對照組要綠

### test-w160-number-copy-1130.js

- ✔ 〔行為〕資料：一盞茶殘局 621 題＝古譜 511＋大師實戰 110；多步題 404＝將死 394＋困斃 10（從題庫實數）
- ✔ 〔混合〕讀懂地圖沒做測驗時的介紹：題數和組成照索引數出來（31,531／621＝古譜 511＋大師實戰 110／484），不寫死
- ✔ 〔行為〕已經親手讀懂只數題庫裡的題：解過 621 題＋星槎、珍品等題庫外的題，也不會變成 622／621
- ✔ 〔混合〕特級大師抽樣盤找不到關鍵手的盤數照實寫（409／1,500，約 27%）
- ✔ 〔行為〕多步題的題目說明：困斃題寫困斃、將死題寫將死，數量跟題庫一致；英文跟著換
- ✔ 〔混合〕挑戰電腦實際 18 級；離線版 README 照實寫，不再寫「八個難度」
- ✔ 〔原始碼〕棋力測驗題數：首頁、測驗頁、小幫手都寫「約 8～20 題」，跟結束條件一致

### test-w161-yunhe-pics-1130.js

- ✔ 〔行為〕重畫的四張放回正文對應的段落，圖說是新的、舊圖說不在了，版本號照 VER（ch04_1 是 1204，其他 1130；手機會重抓）
- ✔ 〔行為〕其他插圖照舊：14 章每章至少一張，共 42 張，每張格式是 [段落, 檔名, 圖說]
- ✔ 〔行為〕yunhePics() 照樣把剩下的圖放進段落（第一章是 ch01_1、ch01_2、ch01_3）

### test-w166-form-2d-1205.js

- ✔ 〔行為〕擺成：中炮鎮中在第 3 手擺成，響古琴一次、報讀「陣法連線：中炮鎮中」、線接在炮—兵、炮—馬
- ✔ 〔行為〕對方吃掉陣型裡的子：斷開、響「啪」、報讀「陣型被打散」，0.46 秒後拿掉並重畫
- ✔ 〔行為〕我方自己走開：淡出、不響、不報讀；再擺回來只畫線不響（同一盤同一個陣型只響第一次）
- ✔ 〔行為〕悔棋：照當下重算，不響、不放動畫；剛進這盤（接續存檔）就已經是陣型也不響
- ✔ 〔行為〕超過第 30 手：已經有的線淡出、不響，之後不再判定
- ✔ 〔行為〕不畫的情況：擂台、練習、盲棋、沒入派、門派沒有陣型表；英文報讀用英文名
- ✔ 〔行為〕聲音跟走子音效同一個開關：全部靜音、吃子和走子音效都關、棋子音量 0 都不響；畫線、報讀照舊
- ✔ 〔行為〕畫出來的線：不擋點選、報讀器不念；擺成整條、斷開從中間裂成兩段；色弱模式加虛線；減少動態不放動畫
- ✔ 〔行為〕合成的古琴聲、斷弦聲真的跑得完（假 AudioContext）；格名換算對得上 core.js 的 90 格
- ✔ 〔行為〕有接上：01-board 在棋子之前畫 o.form（線在棋子底下）、08b-cpugame 每次重畫前呼叫 formTick(st,MODE,draw)；m.html 有載入 07z9n-formation.js
- ✔ 〔行為〕改壞驗證：把關鍵判斷改壞，上面的情境要變結果

### test-w166-form-3d-1205.js

- ✔ 〔行為〕切得出 fm3Sync 那一段；draw() 在翻盤更新之後呼叫 fm3Sync(o.form)
- ✔ 〔行為〕擺成：每條連線兩層帶子（光暈＋實線）、每顆子一圈金環，鋪在棋盤面上方，位置跟棋子同一套 pos()
- ✔ 〔行為〕只在連線、翻盤、格距、色弱改變時才重建；同一個狀態重畫不重建
- ✔ 〔行為〕斷開：帶子從中間裂成兩段、.4 秒淡出後從場景拿掉；自己走開（fade）整條淡出
- ✔ 〔行為〕減少動態：不放動畫，擺成直接出現、斷開直接拿掉；悔棋、接續（at=0）也不放動畫
- ✔ 〔行為〕色弱模式（LOOK.cb）換成黃色；黑洞巨盤（GS=1.6）帶子、金環跟著放大
- ✔ 〔行為〕改壞驗證：把關鍵處改壞，上面的情境要變結果

### test-w167-ghost-1202.js

- ✔ 〔行為〕索引：只收起始盤面是標準開局、主變從第 1 手開始的局；三本的局數跟獨立重算一樣
- ✔ 〔行為〕挑法：同一個前綴對到多局時，取吻合最長的；一樣長照書序《橘中秘》→《梅花譜》→古典開局譜，同一本照局號小的
- ✔ 〔行為〕《梅花譜》第 1 局主變走 8 手、第 9 手走偏：第 9 手才顯靈（第 6 手以後）、只顯靈一次，念「古譜顯靈：《梅花譜》局名」
- ✔ 〔行為〕一路照古譜走滿 12 手就在第 12 手顯靈；第 6 手以前走偏不顯靈；第 12 手以後才第一次看到這盤不顯靈；不到 6 手就下完不顯靈
- ✔ 〔混合〕殘局、古戰場、石桌往事、擂台、讓子盤（自訂起始盤）、線上對戰、練習、玩家執黑都不啟用
- ✔ 〔行為〕收集：顯靈過、這盤贏或和才收進 gpSeen；輸了不收；同一局只收一次；沒顯靈的盤贏了也不收
- ✔ 〔行為〕網友評註（comments）：模組原始碼不准提到那一欄；就算資料裡有評註，畫面、旁白、吐司、收藏清單都不出現
- ✔ 〔行為〕書介紹：三本各一句、中英都有、寫了出處；英文模式旁白是英文
- ✔ 〔原始碼〕接線：m.html 在 10b-libmap.js 後面載入；挑戰電腦頁每次畫面更新用 typeof 叫 rsTouch；只包一次；不改共用檔
- ✔ 〔行為〕改壞驗證：第 1 手就顯靈、一盤顯靈兩次、輸了也收、讀了網友評註、古戰場也啟用、不挑最長，都抓得到

### test-w168-bcst-1202.js

- ✔ 〔行為〕三場都有冠名資料，每個名牌的起始格上真的有子（讓子五個難度拿掉的子都不放名牌）
- ✔ 〔行為〕讓子：名牌跟著子走；吃掉黑車王琬說 cap，紅俥被吃說 lost；重播同一步數不重說
- ✔ 〔行為〕讓子：玩家和電腦同一次 render 到也說得出來；跳很多步（重新整理、接續）不補說；贏了說結局一次
- ✔ 〔行為〕讓子：不是古戰場、沒冠名的戰役都不動作；英文版說英文
- ✔ 〔行為〕守城邯鄲：開打說誰對誰；黑車鄭安平被紅俥吃掉說 cap；選子重畫（同盤面）不重說；名牌跟著走
- ✔ 〔行為〕守城澶淵：紅俥李繼隆被黑車吃掉沒有寫 lost 就不說；接續時從存檔讀回名牌；存檔對不上只留原位的子
- ✔ 〔行為〕守城：不在古戰場頁、或這一場沒冠名，都不動作；過關句接上結局
- ✔ 〔行為〕名牌位置（#403 預驗：3D 遠景名牌蓋住棋子）：3D 遠景不放；拉近後名牌整塊在子的上緣之上、不壓子；2D 照舊
- ✔ 〔行為〕掛點：07-legend.js relay 的 draw 呼叫 bcstRelay；m.html 在 07g-battle 後面載入 07g2-bcst；共用檔沒有別的改動痕跡
- ✔ 〔行為〕改壞驗證：名牌不搬、cap／lost 對調、重播不冪等、接續不讀存檔、不看網址，都要抓得到

### test-w169-night-1203.js

- ✔ 〔行為〕電腦降 2 級：只有這 4 場、只在夜戰版開著時；最低 1 級
- ✔ 〔行為〕迷霧：標準開局，紅方看得到的只有炮隔子吃得到的兩匹黑馬，其他 14 顆黑子藏成黑影；紅子、九宮都看得到
- ✔ 〔行為〕什麼時候有迷霧：讓子＝對局頁而且 jPending 是開著夜戰版的那一場；守城＝停在那一場；其他時候照常畫
- ✔ 〔行為〕讓子強制平面棋盤；原本的判斷照舊
- ✔ 〔行為〕夜戰標記：讓子贏了、守城撐過才記；輸了、沒開夜戰版不記；原本的戰役印照舊呼叫
- ✔ 〔行為〕開關卡：只有這 4 場加在頁面最上面；按了切換、存檔、重畫；英文
- ✔ 〔行為〕文字不露出暗處的棋：夜戰中著法紀錄的電腦著法換成「暗處一步」、黑方應對開局名不秀；紅方的照舊；沒在打夜戰時原樣（#487 預驗）
- ✔ 〔行為〕改壞驗證：拿掉藏子、九宮不算、讓子不鎖平面、降級改成 0、著法不遮、黑方開局名照秀，對應檢查都要紅；原版當對照組要綠

### test-w170-finale-tags-1203.js

- ✔ 〔行為〕有殺法的派：一壺帶那一派的殺法標籤，題型照舊
- ✔ 〔行為〕順炮、列炮照中炮那一組
- ✔ 〔行為〕twPotPool：沒有殺法的派、候選題一題都不剩 → null（07c 照原樣挑）；有的話只留帶標籤的
- ✔ 〔行為〕當天已排好的茶單不重排；07c 沒有 twPotPool 時照原樣挑
- ✔ 〔行為〕改壞驗證：拿掉掛鉤、拿掉順炮列炮對照、篩題改成不篩，對應檢查都要紅；原版當對照組要綠

### test-w170-redraw-1203.js

- ✔ 〔行為〕解完發帖後茶單頁還開著：900、2600 毫秒那兩拍重畫借勢帖小卡；茶單頁不在就不畫
- ✔ 〔行為〕改壞驗證：拿掉重畫那一段，檢查要紅；原版當對照組要綠

### test-w170-teacard-1202.js

- ✔ 〔行為〕跳不跳：那一派有效帖＋那一派掌門盤或踢館那一派，我方第一手前跳一次；同一盤只跳一次；別派、沒帖、過期、用過、一般對局、已經走過、別的卡開著都不跳
- ✔ 〔行為〕小卡內容跟資料一致：十派掌門走主修、走副修兩種日子、十組踢館，開局名＝jhIntelSch（跟引擎 zmLeanOrd 同算法）那一派的 op；兩步＝課本那一課主線上我方的第 1、2 手、從開局走得通；掌門那一方的著法照開局表
- ✔ 〔行為〕不扣提示棋、不改掌門設定：跳卡、按「知道了」前後 hintInfo 一樣、沒呼叫 useHint、掌門強度與帖子存檔都沒動，不給修為
- ✔ 〔行為〕中英文：中文版有標題、開局、兩步、不用提示棋、「知道了」；英文版整張沒有中文、記法換 WXF；按鈕有旁白名稱
- ✔ 〔原始碼〕接線：m.html 排在 07sfz-teawind.js 後面；不改共用檔；包一層只包一次；名稱都是 twc 開頭；不碰修為、提示棋、掌門強度
- ✔ 〔行為〕改壞驗證：別派也跳、跳兩次、兩步跟資料不一致、開局不看今天、跳卡就扣提示棋，都抓得到

### test-w170-teawind-1202.js

- ✔ 〔行為〕今日聽風那一派：同一天一樣（另一台裝置也一樣）、跨日會換、一定是 jhWind 那一天的順風派之一
- ✔ 〔行為〕解開一壺發帖：不看答案解開才發那一派的帖；看答案、跳過、還沒解、不是今天的茶單都不發；同一天解兩次只發一張（用掉了也不再發）
- ✔ 〔行為〕24 小時：23 小時 59 分還有效、剛好 24 小時和 24 小時零 1 分失效；用過就沒
- ✔ 〔行為〕用帖：那一派掌門盤第一次提示免費（不扣提示棋、帖子消掉）、寶物袋多算 1 顆；第二次照常扣
- ✔ 〔行為〕只在那一派掌門盤或踢館那一派免費：別派掌門、踢館別派、驛站棋友、一般電腦對局、不在對局頁、過期都不免費
- ✔ 〔行為〕開局吐司、解完那一刻發帖：吐司寫「借勢帖」「今日聽風」；同一盤只說一次
- ✔ 〔原始碼〕接線：m.html 排在 07sfz-secret2.js 後面；不改共用檔；包一層只包一次；名稱都是 tw 開頭
- ✔ 〔行為〕改壞驗證：挑派不看順風、看答案也發、一天發兩張、48 小時才失效、別派也免費、包兩層多扣，都抓得到

### test-w171-allusions-1205.js

- ✔ 〔行為〕沒資料（null、空陣列）時 yunheALW 原樣交回 W，段落不變
- ✔ 〔行為〕典故句包成 span.al（data-al 是第幾筆），裡外照樣跳脫，跟重點句疊得起來
- ✔ 〔行為〕開關預設關：沒存過、存成 false 都算關，只有存 true 才開
- ✔ 〔原始碼〕ShipRead 接線：載 yunhe-allusions.json、只標原版、該章有資料才出按鈕、關著加 al-off、點了才跳卡片
- ✔ 〔原始碼〕樣式：關著不畫底線；出處卡片借用 rd-pop
- ✔ 〔行為〕資料檔：每一筆的句子都在那一章原版正文裡，出處、白話都有寫

### test-w171-lore-tell-1203.js

- ✔ 〔行為〕沒填講解：卡片照舊只有碑文（逐字相同）
- ✔ 〔行為〕填了講解：中文卡、英文卡各自接上一段，標題分別是「說書人講」「The storyteller says」
- ✔ 〔行為〕講解會跳脫 HTML；別的 sid、別的鍵、格式不對、原型上的鍵都不算
- ✔ 〔行為〕講解的鍵跟收藏紀錄同一個：沒有 id 的件用 jhMzLoreKey 算出的 l0
- ✔ 〔行為〕改壞驗證：不接講解、不跳脫、不比對 sid 都要被抓到

### test-w173-relic-glow-1203.js

- ✔ 〔行為〕ryEraOn：目前朝代解開過珍品才回朝代代號；別朝的不算；ryFx 關掉回空字串；存檔壞掉不丟錯
- ✔ 〔行為〕kaijuFx：這朝解開過珍品＝多一圈 .ryg 光和「🏺 珍品靈韻」小字，元素加 .ry；沒解開、沒有 ryEraOn 都跟原本一樣
- ✔ 〔原始碼〕設定頁有「珍品靈韻」開關（ryFx，預設開）；m.css 有 .ryg、.ryc 樣式，減少動態時縮短；英文字典有新字串；沒有行內 // 註解
- ✔ 〔行為〕真的資料：relics.json 每件珍品的 id 都是「朝代代號＋底線」開頭（ryEraOn 靠這個判斷）

### test-w174-borrow-1203.js

- ✔ 〔行為〕1. 只有強敵關有借將：選關那一列、按鈕、開局都是；非強敵關硬塞記號也不換、不扣
- ✔ 〔行為〕2. 開局成功扣 3 點：從總帳第一層往後扣、累計不變花掉多 3、sgbrLog 留一筆；那一格換成中炮門弟子
- ✔ 〔行為〕3. 貢獻不夠（2 點）不能按、不能借、不扣；剛好 3 點可以；沒拜師、沒有空位也不能借
- ✔ 〔行為〕4. 每局只能借 1 次：借過再按不行，開局用掉記號、只扣一次
- ✔ 〔行為〕5. 只有那一局：下一局回木棋靈、不再扣；沒按出戰或再叫一次 gsvStart 都用不到記號
- ✔ 〔行為〕6. 弟子等級＝修為 −2（至少 1），盤上那顆子照這個等級算數值
- ✔ 〔行為〕7. 英文：選關那一列、不能借的原因、盤上名字都有英文
- ✔ 〔原始碼〕8. m.html 排在 07z9r-rank.js 後面、沒有 CRLF、沒有 // 註解
- ✔ 〔行為〕9. 改壞驗證：每一種改壞都讓對應的檢查失敗；沒改壞的對照組都通過

### test-w174-siege-elite-1202.js

- ✔ 〔行為〕① 只有照解鎖順序第 5、10、15、20 關是強敵關（易 5、中 2、中 7、難 4）；序章、車輪戰不是
- ✔ 〔行為〕① 非強敵關跟沒有這支模組時一字不差：關卡資料、lvOf、開局 FEN、紅方先走、易中難三種 SG2G.boot 開出來的 td
- ✔ 〔行為〕② 同一關算兩次一樣、重新載入一樣，屬性照第幾關輪替：強將、伏兵、急援、鐵壁
- ✔ 〔行為〕② 強敵關跟對照只差那一個屬性：等級、伏兵那一格、援軍回合、敵將體力各自只在自己那一關變；紅方、先手、電腦步數、三星回合不變
- ✔ 〔行為〕③ 伏兵加子後的盤面用 core.js 驗合法：將帥都在、沒疊子、敵方半場、不佔門格、沒被將、紅方有步、子數不超過標準
- ✔ 〔行為〕④ 選關卡片讀螢幕標籤有「強敵關：○○」；開局吐司那句（含 ⚔）英文都翻得出來
- ✔ 〔行為〕④ 開局吐司：強敵關開局 1.6 秒跳「⚔ 強敵關：○○」並交給 axSay 念；已經離開這一盤就不跳；不是強敵關不排計時器
- ✔ 〔原始碼〕接線：m.html 緊接在 07sg2-siege2.js 後面 include；檔案只用 LF、沒有控制字元與 // 註解；名稱都 sgel／SGEL 開頭、別的模組沒有
- ✔ 〔行為〕⑤ 改壞驗證：每 4 關、照關號輪替、伏兵擺到紅方半場、急援套到每一個強敵關、少一句英文，各自被對應的檢查擋下

### test-w175-port-l1610-1128.js

- ✔ 〔行為〕13 朝的三扇門、碼頭盡頭與標籤、小船、景點、船艙石桌、路網節點整組寫死（Windows Claude 1 量的 port_l1610.json＋明朝 m1）；人物身高、safe 也寫死
- ✔ 〔行為〕開頁就換成橫式圖：scwPre 有選到（pre.k）就把 img.src 換掉、標 data-scw、加 scw-l；.ph4-pz 照碼頭盡頭跟著換（直圖照 PH4_PIER）
- ✔ 〔混合〕portEdge（4:3 iPad 橫向）：超出右邊、左邊的景點和門往內推到離邊 6px；在範圍內的不動；主人的畫布、點擊區、泡泡推同樣的距離；直圖一律清掉
- ✔ 〔行為〕portEdge 有掛上：place 完量一次；07fl 推圖（style）、轉向（data-scw）、主人晚掛上時也量（另一個觀察者 _pcEmo，不改 --pcL 那一段）
- ✔ 〔混合〕shwMount 重掛（iPad 轉向）時拿掉上一次的點擊監聽，只留一個；shwBotHook 的 pointerdown 也換掉舊的
- ✔ 〔行為〕渡口主人收掉（end）時，IntersectionObserver、ResizeObserver、document 的點擊監聽一起收
- ✔ 〔混合〕旅伴「！」：點擊區一被拿掉就馬上藏、換新的馬上搬過去（不等下一次 400ms 的 tick）
- ✔ 〔混合〕旅伴「！」：點擊區藏起來（display:none）時「！」也藏；換了新點擊區，藏起來的計數 n 歸零（不會因為舊的那段時間提早退回小卡）

### test-w176-tactic-1205.js

- ✔ 〔行為〕戰術表：十派都有、每派 1～2 個，id 不重複，題字與說明有中英文
- ✔ 〔行為〕central：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕screen：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕palace_horse：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕same_cannon：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕opposite_cannon：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕pawn：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕elephant：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕horse：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕cross_palace：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕advisor_corner：會觸發的局面觸發、差一個條件的不觸發
- ✔ 〔行為〕執黑上下翻轉：同一個戰術黑方也認得（屏風馬、兵臨城下用的就是黑方；這裡再把中炮翻成黑方）
- ✔ 〔行為〕著法格式：uci 字串、[f,t,cap]、{f,t,cap} 都收；字串沒帶被吃的子就當沒吃（吃子戰術不觸發）
- ✔ 〔行為〕效能：十派各判一次 < 1ms（跑 1000 次量平均）
- ✔ 〔行為〕登堂：用 osc-core 實際把入門六課走完才算；五課不算；看指定角色；舊存檔只有六課 p 沒有 g 也算
- ✔ 〔原始碼〕純函式：辨識段不碰 DOM、localStorage、store、時間
- ✔ 〔行為〕改壞驗證：關鍵條件改掉，測試要抓得到；原文對照組全過

### test-w176-ui-1205.js

- ✔ 〔行為〕登堂的中炮門使出炮鎮中宮：題字卡、報讀、存下這盤觸發（今天可加倍）
- ✔ 〔行為〕沒登堂、別的對局、對方走的、錯棋重練、盲棋、已分勝負：都不觸發
- ✔ 〔行為〕接續存檔（第一次看到這盤就已經走過那一步）不回頭判；同一盤只觸發一次、重畫不重出卡
- ✔ 〔行為〕結算：這盤修為再加一份；一派一天一次；同一盤不重複；隔天再給
- ✔ 〔行為〕英文：題字卡、報讀換英文；減少動態不放動畫
- ✔ 〔行為〕08b-cpugame 有接上：每次重畫跑 tacTick；結果視窗算修為前先結算加倍、並標出「絕學加倍」
- ✔ 〔行為〕改壞驗證：把關鍵條件改掉，上面的情境要變結果
- ✔ 〔行為〕實戰的走子紀錄不帶 cap（referee moveOut 的形狀）：從上一次的棋盤推出吃了中卒，照樣觸發炮鎮中宮
- ✔ 〔行為〕隔了不只一步才看到（舊棋盤不準）：不拿舊棋盤推吃子，不亂觸發
- ✔ 〔行為〕改壞驗證：拿掉「從上一次棋盤推吃子」那一句，moveOut 形狀就觸發不了（#566 預驗看到的樣子）

### test-w177-zhenyin-1204.js

- ✔ 〔行為〕有金印的正式關才有鎮印：序章、沒金印、千秋印模組沒載都沒有；不放進夥伴招式池
- ✔ 〔行為〕效果：選的子和周圍 3×3 的己子防禦 +10 兩回合；不花靈力、算這回合的招；每局一次
- ✔ 〔行為〕目標：己子（含帥）都能選，敵子不行
- ✔ 〔行為〕難組 8 關各自第一次打贏送 1 件珍品；同關不送第二次、易組不送、以前贏過不送；跟金印無關
- ✔ 〔原始碼〕接線：招式列「千秋印」一行、sg2End 打贏送珍品、規則說明；沒有 CRLF／控制字元、字都在字集
- ✔ 〔行為〕改壞驗證：每一種改壞，對應的檢查都要抓到

### test-w178-try-1203.js

- ✔ 〔行為〕① xpSpend：本級餘額夠才扣、等級不變；不夠就不扣；不分給夥伴
- ✔ 〔行為〕② CJ_TRY 是 5 修為、每題 2 次、3 步；只有一盞茶和每日同題有按鈕
- ✔ 〔行為〕③ 先檢查次數和修為，扣到才記次數；用過就算用了提示
- ✔ 〔行為〕④ 試走另外問引擎、不讀解答樹、不寫 R.path；試走中點棋盤只走試走的局面
- ✔ 〔行為〕⑤ 每日同題：那一步記了提示就是 🟦
- ✔ 〔行為〕⑥ 新字串翻得出英文（含帶數字的句子）

### test-w179-yinguo-1203.js

- ✔ 〔行為〕每天挑 3 件：不重複、同一天固定（晚一點、另一支手機一樣）、60 天裡五種都輪得到、凌晨 4 點換日
- ✔ 〔行為〕只挑已開放的：模組沒載到、遠端開關關掉、石桌往事沒下一回都不會被挑到；不到 3 件不出；整個功能可遠端關掉；同一天中途換開放也不換
- ✔ 〔行為〕三件都完成才送修為 20（key＝yg:日期）、一天只送一次；沒挑到的玩法做完不算；換頁只檢查看過的那一串；隔天昨天做的不算
- ✔ 〔行為〕完成的定義（保守）：茶單三題都過、每日同題沒看答案且當天解、測驗做完一整回、猜著法猜完一盤且真的猜過、今天讀了一回
- ✔ 〔行為〕英文：說書人那句、小卡、吐司都翻得出來，不混中文；中文那句串起挑到的三件、沒留下 {a}
- ✔ 〔混合〕接線：m.html 排在 07yzl、07y5、03、07c 後面（07dq 在後面也沒關係：每日同題的函式是用到時才查）；包一層 TodayPage 會叫原本的再接小卡；存檔鍵進 JOURNEY_KEYS
- ✔ 〔原始碼〕07yzy-yinguo.js：沒有 CRLF、控制字元、行內 // 註解或字串裡的 //；漢字都在朝代字型 charset.txt；不改 07y5／02-shell（只包 TodayPage）
- ✔ 〔行為〕改壞驗證：挑 2 件、不照日期挑、不看開放、不看遠端開關、同一天不固定、少一件也送、重複送、換頁沒挑也自己挑、看答案也算、補玩也算、測驗中途也算、昨天的茶單也算、英文漏翻，對應的檢查都要抓到

### test-w193-lore-key-1130.js

- ✔ 〔行為〕三十層、34 塊碑：同一派的鍵都不重複、都不是 undefined；34 塊都算第一次發現；第二層讀過第三層照樣第一次；通用碑分層記
- ✔ 〔行為〕第一層照舊：有 id 的用 id；沒寫內容的通用碑還是 "l"＋序號（舊存檔認得）
- ✔ 〔行為〕舊存檔留著的 "undefined"、"l1" 舊鍵：不讓新的碑算讀過，讀檔、寫檔都不壞，舊鍵留著不刪
- ✔ 〔行為〕改壞驗證：換回修之前的寫法（沒 id 用 it.id、通用碑一律 l＋序號），同一組檢查要抓到撞鍵

### test-w197-study-wide-1129.js

- ✔ 〔行為〕① 橫式：12 格中央都開器物（修為、秘境棋友的熱區和標籤不蓋在格子中央），兩個入口都還在
- ✔ 〔行為〕② 橫式夜裡：讀螢幕清單只列 12 件器物、沒有油盞；還沒看的件數也是 12
- ✔ 〔行為〕③ 直向掛上、再轉成橫式（data-scw 變了）會重排清單；轉回直向又回到直向那份

### test-w199-ipcompat-safe-1202.js

- ✔ 〔行為〕原生 iPad 視窗（安全區上緣 75px）頂欄左邊只留 6px；相容視窗（上緣 0～59px）照舊留 76px
- ✔ 〔行為〕改壞驗證：只剩 W126 那條、門檻拿掉，都判得出來
- ✔ 〔行為〕W199 那條寫在最外層，不在 @media 裡；--safeT 就是安全區上緣

### test-w202-plan-edge-1201.js

- ✔ 〔行為〕守城 53 場、讓子 24 場：沒有軍師加成時，五個難度的設定都不同
- ✔ 〔行為〕19 場旗艦 × 五檔 × 第一、二、三次選對：讓子電腦 -1／照舊／+1 級（第 1 級改還一個兵），守城 -2／照舊／+2 步，換難度仍然都不同
- ✔ 〔行為〕舊存檔（沒有 miss、空的、壞的）和不是旗艦的場次：照原樣
- ✔ 〔行為〕實際選：第一次就選對記 0；選錯一次、兩次記 1、2；離開再回來選錯次數不歸零；之後重選不改第一次的結果
- ✔ 〔行為〕讓子場第 1 級還一個兵：選完重畫開局棋盤
- ✔ 〔混合〕殘局題送 1 次提示：不花提示棋、不算用了提示棋；只送一次；沒有優勢就照舊扣

### test-w203-map-same-1128.js

- ✔ 〔行為〕兩點座標完全一樣（邯鄲兩場）會被推開到至少 need
- ✔ 〔行為〕同一卷五個點、其中兩個重疊：每對都分開；本來就遠的點不動
- ✔ 〔行為〕靠很近但沒重疊：照原本算法沿兩點連線推開
- ✔ 〔原始碼〕battleMapHTML 用 btPushApart 推開太近的點
- ✔ 〔行為〕改壞驗證：換回原本的算法（重疊時方向是 0），重疊的兩點推不開

### test-w204-battle-src-1202.js

- ✔ 〔原始碼〕300 張戰役卡都有出處（flag.src 或 histSrc），只有 W204 待查的 3 張例外
- ✔ 〔原始碼〕素材原始資料跟網站那份比：只多了出處，其他欄位一字不差；換行是 LF、沒有控制字元
- ✔ 〔原始碼〕改壞驗證：拿掉一張出處、只寫書名、待查卡填了沒拿掉、待查清單寫錯卡號，都會被抓到
- ✔ 〔行為〕〔行為〕卡片畫面：只有出處的卡多一行「出處：…」；有史實的照舊收在展開段落裡；旗艦戰役不重複；會跳脫 HTML
- ✔ 〔行為〕〔行為〕300 張卡逐張跑 btHistHtml：非旗艦、非待查的卡畫面上都看得到「出處：」，旗艦卡都不印
- ✔ 〔行為〕接線：battleField2 卡片用 btHistHtml，不再自己組史實段落
- ✔ 〔行為〕改壞驗證：只有出處那條拿掉，「300 張都看得到出處」那項要紅

### test-w209-about-sizes-1130.js

- ✔ 〔原始碼〕05-settings.js 的 XQ_SIZES 是佔位（剛好一個），不是寫死的數字
- ✔ 〔混合〕fill-sizes.js 用真的 preload.json 填：pre＝preload.json 的 bytes＝每筆大小加總；填過再填要報錯

### test-w213-guiling-1203.js

- ✔ 〔行為〕桂陵之戰特製局：正解兩手過關、救傌或其他著法不過關且有說明（真的 07c 解題畫面＋07g 挑題）
- ✔ 〔行為〕走錯一次後退回重想、再走正解，照樣打下來（但記走錯、不算完美）
- ✔ 〔行為〕其他場配到的題跟沒有特製局時一模一樣（特製局不擠掉別場的題）
- ✔ 〔行為〕盤面用 core.js 獨立重算：俥九平四是唯一兩步殺、黑方只有車9平6、紅方第二手只有俥四進二殺；解答樹的錯著清單涵蓋全部合法著
- ✔ 〔行為〕改壞驗證：只要第一手對就過關、任何將軍都算、救傌也算、特製局沒接上、走錯不說明，檢查都會抓到

### test-w214-letter-1202.js

- ✔ 〔行為〕5 封信資料完整（秦、漢、三國、唐、宋）：上下半封都有、src 三選一、根據那行有書名、演義和虛構有標、英文摘要沒混中文；宋以前有「信裡的棋是今天的象棋」說明（真的 ERA_PRE_XQ）
- ✔ 〔行為〕附的殘局（真的 canju-set.json、battles.json、tags.json）：題號找得到、紅先、照主變三步殺；那場戰役在那一朝、道理對得上、題目標籤符合 lessons 的那一組
- ✔ 〔行為〕收信：沒到那一朝的驛站收不到；到了收到一封、吐司一次；再去不會重複、收到時間不變
- ✔ 〔混合〕解題：沒收到不能解；看答案不寫解開時間、下半封讀不到、可以再解；不看答案解開才寫、讀得到下半封、回驛站自動打開；不給修為（照 07c finish 的 mark／fin 寫法模擬，並確認 07c 那兩行還在）
- ✔ 〔行為〕讀過才算讀完（#401 預驗：驛站掉寶會把自動打開的信換掉）：解開後信匣寫「點這裡讀」；回驛站自動開信、沒讀過不清待開，下次進驛站再開；按收好才記讀過、改寫「讀完了」
- ✔ 〔行為〕舊存檔（沒有 ylLetter、或內容壞掉）不壞：當作一封都沒收到，照樣收得到信
- ✔ 〔行為〕接線：yzInn、yzMail、cjXMode 包一層會叫原本的；別的殘局前綴照舊交給原本的 cjXMode；存檔鍵 m_ylLetter、m_cjRunYl 補進 JOURNEY_KEYS／JK 各一次；m.html 排在 07m、07e、07q、07sfz 後面
- ✔ 〔行為〕字型：07yzl-letter.js 的漢字（信文、註解都算）都在朝代字型 fonts/charset.txt 裡（build-site.js 查整份 m.html）
- ✔ 〔行為〕英文：信的內文是標「English summary」的摘要、按鈕和根據都是英文，畫面字不混中文
- ✔ 〔行為〕改壞驗證：收信不檢查朝代、重複收信、看答案也算解開、下半封不檢查解開、沒收到也能解、舊存檔不防壞、宋以前少了說明、秦和唐那封少了根據，對應的檢查都要抓到

### test-w215-hufu-1202.js

- ✔ 〔行為〕5. 兩場戰役 id 在 data/canju/battles.json eras.qin 找得到（年代：戰國晚期、秦國參戰）；執行時讀的 battles2.json 也有，名字對得上
- ✔ 〔行為〕1. 攻下左半那場得左半、右半那場得右半；別場、別朝不給（真的 battleMarkId）
- ✔ 〔行為〕1b. 看答案不給：照 07c-canju finish 只在不看答案時叫 XM.mark〔原始碼＋行為〕
- ✔ 〔行為〕2. 兩半都有 → relics.qin 有 qin_hufu，只加一次；跳一張合符小卡
- ✔ 〔行為〕3. 舊存檔已有 qin_hufu：不收回、不跳卡、hfHalf 視為已合
- ✔ 〔行為〕4. 景點掉寶：還沒收的人候選裡沒有 qin_hufu（含烽火台緣分表），跑完換回原本資料
- ✔ 〔行為〕4b. 景點掉寶：已經收的人照舊
- ✔ 〔行為〕6. 補發：照戰役印補半符；兩場都打過直接合符，只加一次、只跳一次；已有杜虎符不跳
- ✔ 〔行為〕7. 07c cjRelic（一盞茶 7 天、古戰場集滿）：還沒收的人拿不到杜虎符，已經收的照舊
- ✔ 〔行為〕8. 07q bdGift（驛站飛書回禮）：還沒收的人拿不到杜虎符，已經收的照舊
- ✔ 〔行為〕合符小卡：繁中、英文都有；只寫「戰國時代的秦國」不寫年份；竊符救趙寫清楚是魏國的兵符；按鈕有字（旁白名稱）
- ✔ 〔行為〕珍品冊：還沒合符時杜虎符那一格下面多一行半符現況，格子旁白也寫上；合了就不加
- ✔ 〔行為〕接線：只包一次、存檔鍵跟旅程走；m.html 載入順序在 07g、07v、07u、07-legend 之後〔原始碼＋行為〕
- ✔ 〔行為〕改壞驗證：每種改壞都要讓對應的檢查失敗；原版當對照組全過

### test-w216-guopu-half-1203.js

- ✔ 〔行為〕第 165 局資料在倉庫裡，遮起來的確實是最後 4 步紅方著法（兵六進一 → 俥四平六 → 俥八進一 → 俥八平七），中間夾黑方 3 步應著（含黑馬吃兵）
- ✔ 〔行為〕古譜解法每一步都判過，黑方照古譜應；最後將死
- ✔ 〔行為〕撕頁處完整窮舉：成立的第一步是兵六進一、俥四平六兩種，App 用的 GPB.FIRST 表跟窮舉結果一致
- ✔ 〔行為〕明顯錯的著法判不過：撕頁處太早雙車錯、不將軍的閒著、不合法的著法、第二步亂走都不過
- ✔ 〔行為〕玩家走出古譜以外（第一步走俥四平六）：黑方挑最頑強的合法應著，紅方照樣能在剩下 3 步內殺
- ✔ 〔行為〕入口晶片只在第 165 局出現；英文模式給英文
- ✔ 〔原始碼〕路由 #/lab/guopu 接到 GpbPage、棋譜庫檢視頁呼叫 gpbChip、m.html 引入新檔；第一步查表、之後即時窮舉；開場說明不再寫送掉兵
- ✔ 〔行為〕改壞驗證：遮錯步數、判定一律放行、窮舉只看一層、應著不照古譜、查表少一種，上面的測試會紅

### test-w224-vault-more-1202.js

- ✔ 〔行為〕開完自己那一派的門之後，再去撞別派的門照樣擋住（12 組有順序的配對；撞 2 次、重建格子、新開一局都擋）
- ✔ 〔行為〕三派都拿到鑰匙時，第四派的門照樣擋住（四派輪流當第四派；只拿鑰匙、三派門都開過兩種）
- ✔ 〔行為〕改壞驗證：開過自己的門後別派也開、拿到三把鑰匙就全開，上面的檢查都要抓得到

### test-w226-receipt-followup-1203.js

- ✔ 〔行為〕原始碼：收件網址還在、逾時設定 RCPT_MS 是 20 秒
- ✔ 〔行為〕c：收件處回 HTTP 500、內容卻是 {ok:true,no:編號} → 不算送出（丟錯、不是連線錯誤，留在佇列重送）
- ✔ 〔行為〕c：收件網址一直不回 → RCPT_MS 到了中斷，丟出帶 net 的「逾時」錯誤；有回應就清掉計時器
- ✔ 〔行為〕b：fetch 本身斷線（TypeError）→ 丟出帶 net 的錯；收件處回錯誤內容 → 不帶 net
- ✔ 〔行為〕b：補送遇到斷線（TypeError） → 這一輪停下，後面的不再送、留在佇列；失敗那筆排到最後（W335）
- ✔ 〔行為〕b：補送遇到逾時（AbortError） → 這一輪停下，後面的不再送、留在佇列；失敗那筆排到最後（W335）
- ✔ 〔行為〕b：補送遇到送到一半離線 → 這一輪停下，後面的不再送、留在佇列；失敗那筆排到最後（W335）
- ✔ 〔行為〕b：收件處回錯誤內容（不是連線錯誤）的那筆留在佇列，接著送下一筆
- ✔ 〔行為〕a：刪除請求送出中按鈕停用、寫「送出中…」，連點只送一筆；送完恢復原字
- ✔ 〔行為〕a：刪除請求送出失敗（丟錯）也恢復按鈕，可以再按
- ✔ 〔行為〕a：檢舉送出中按鈕停用；送到一半出錯時按鈕恢復成「送出檢舉」、可再按，並說送不出去
- ✔ 〔行為〕a：已經送出以後才寫不進手機（記防重複失敗）→ 照樣關表單、不說送出失敗（不讓他再送一筆重複的）
- ✔ 〔行為〕a：英文模式「送出中…」「刪除申請送出中…」「送出檢舉失敗」都有英文
- ✔ 〔行為〕改壞驗證：拿掉停止補送、拿掉 net 標記、不看 HTTP 狀態、拿掉逾時、拿掉送出中鎖、拿掉檢舉恢復，都會被抓到

### test-w226-report-receipt-1202.js

- ✔ 〔行為〕原始碼：收件網址已部署，是 Apps Script 網頁應用程式的 /exec 網址
- ✔ 〔行為〕沒設收件網址（模擬沒部署）：檢舉照舊走 sendBeacon 送表單，不碰收件網址
- ✔ 〔行為〕有收件網址：檢舉送到收件網址、帶編號，回條編號對得上才算送出
- ✔ 〔行為〕收過的編號（dup）也算送出，但 dup 的編號也要對得上
- ✔ 〔行為〕沒拿到回條都要丟錯（交給 sendRecord 放進待送佇列）
- ✔ 〔行為〕一般意見回饋（沒有編號）不走收件網址，照舊送表單
- ✔ 〔行為〕刪除請求（D- 編號）也走收件網址
- ✔ 〔行為〕改壞驗證：拿掉編號比對、改成不看 ok、拿掉轉向那一行、網址被清空，都會被抓到

### test-w226-retention-receipt-1203.js

- ✔ 〔行為〕sheet-retention.gs：回條紀錄超過一年的列進待刪預覽；RET_APPLY＝false 不刪、true 才刪；沒過期的不動
- ✔ 〔行為〕sheet-retention.gs 改壞驗證：期限判斷、天數、開關改掉都會被抓到
- ✔ 〔原始碼〕privacy.html：中英文都寫到回條紀錄存什麼、為什麼、存多久，期限跟檢舉／刪除請求一致，也跟 sheet-retention.gs 一致
- ✔ 〔原始碼〕privacy.html 改壞驗證：回條期限比檢舉長、只改中文、拿掉限流說明都會被抓到
- ✔ 〔原始碼〕政策日期：privacy.html 中英文、privacy.md、family.md 同一天，不早於 2026-12-11、不晚於發布版號的日期
- ✔ 〔原始碼〕政策日期改壞驗證：中英文不一致、只改一份、倒退、未來、格式錯都會紅；換成新日期不用改測試

### test-w227-settings-spots-1130.js

- ✔ 〔混合〕入口表：直式 16 個、橫式每個都有座標，字體、本命棋子都在
- ✔ 〔混合〕iPhone 402×874（直式圖）：字體、本命棋子中心至少 48px，44px 點選範圍不疊
- ✔ 〔混合〕iPad 820×1180 直（直式圖）：字體、本命棋子中心至少 48px，44px 點選範圍不疊
- ✔ 〔混合〕iPad 1180×820 橫（橫式圖）：字體、本命棋子中心至少 48px，44px 點選範圍不疊
- ✔ 〔混合〕iPhone 402×874（直式圖）：所有入口的標籤兩兩不疊，真的 r07Solve 排完沒有相疊、都撐到 44
- ✔ 〔混合〕iPad 820×1180 直（直式圖）：所有入口的標籤兩兩不疊，真的 r07Solve 排完沒有相疊、都撐到 44
- ✔ 〔混合〕iPad 1180×820 橫（橫式圖）：所有入口的標籤兩兩不疊，真的 r07Solve 排完沒有相疊、都撐到 44
- ✔ 〔混合〕橫式圖：字體、本命棋子還在書案那兩樣東西附近（筆筒、刻刀匣的位置從 set_day_classic_l1610 量，寫死）
- ✔ 〔混合〕iPhone 402×874（直式圖）：本命棋子跟「隱私・家長」的 44px 點選範圍不疊（#306 網頁預驗：往右移後疊 52×10px）
- ✔ 〔混合〕iPad 820×1180 直（直式圖）：本命棋子跟「隱私・家長」的 44px 點選範圍不疊（#306 網頁預驗：往右移後疊 52×10px）
- ✔ 〔混合〕iPad 1180×820 橫（橫式圖）：本命棋子跟「隱私・家長」的 44px 點選範圍不疊（#306 網頁預驗：往右移後疊 52×10px）

### test-w228-passmap-landscape-1202.js

- ✔ 〔行為〕選圖門檻：iPad 橫向換橫式；分割畫面 540／375 寬、iPad 直向、手機直式、手機橫放照舊直式
- ✔ 〔行為〕圖網址：日夜各一張、帶版號；經典世界沒有橫式圖照舊直式（HQ_L_CL 打開才用）；載不到過就不再用
- ✔ 〔行為〕橫式座標：都在 1229×768 圖內；文牒在冊子紙面上、書笈鈕蓋到竹箱、香插在香爐口、券在書桌右半空處
- ✔ 〔混合〕橫式走路：節點都在圖內、在地上（書桌下緣以下）、邊和小動作都接得到節點；記憶名 hqL 跟直式分開
- ✔ 〔行為〕直式設定逐值不變（座標、走路表、innerHTML 的擺法）
- ✔ 〔行為〕直式畫面：_fit 照原本公式再加 W313 文牒到券左右各留 8px 的限制排、不切換、不碰圖和座標（手機、iPad 直向、分割畫面 540／375、手機橫放）
- ✔ 〔行為〕iPad 橫向：換橫式圖和座標，圖填滿面板、書桌到書笈都看得到；分割畫面拉窄換回直式，擺法跟開頁時一模一樣
- ✔ 〔行為〕寬螢幕（16:9、超寬）也不裁到書桌和書笈；橫式圖載不到退回直式
- ✔ 〔行為〕改壞驗證：拿掉橫式判斷，iPad 橫向就不會換橫式圖

### test-w232-pano-variant-1128.js

- ✔ 〔行為〕重現：長卷記成空變體＝退回 classic（白天）；冬夜變體才會挑冬夜長卷
- ✔ 〔行為〕hmpWvOf：橫向開頁記成空的，轉直向時當場取冬夜；已記住的變體照舊用
- ✔ 〔原始碼〕hmpSet 用 hmpWvOf(P) 挑長卷
- ✔ 〔行為〕改壞驗證：hmpWvOf 不補值（只回 _hmpWv），轉直向又會挑到白天

### test-w233-actions-fit-1129.js

- ✔ 〔行為〕橫向矮螢幕：主按鈕圓圈＋間距＋兩個字放得進 54px，「新局」不換行
- ✔ 〔行為〕一般按鈕的圖示也放得進（每顆都是圖示＋間距＋兩個字）
- ✔ 〔行為〕直向（媒體查詢外）的大圓圈 42px、上下排照舊，沒被一起改小

### test-w237-tk-add-1204.js

- ✔ 〔行為〕區塊裡有早就沒照順序的行：照樣接在字母順序上的前一支後面，不會被亂序行帶到前面
- ✔ 〔行為〕照字母順序插入：接在比它小的檔名裡最大那支後面；沒有比它小的就插在開頭；只多一行
- ✔ 〔行為〕擋下：重複登記、檔名不合格、說明空白／有換行／有「*/」、CRLF
- ✔ 〔行為〕真的 testkinds.js：插完語法照樣對、CLASSIFIED 多了新的那一支、其他登記一支都沒變
- ✔ 〔行為〕兩支 PR 各登記不同檔名：照字母順序插不衝突；舊做法都加在最後一行後面就衝突
- ✔ 〔行為〕改壞驗證：插入位置改成一律最後，字母順序那項就抓得到

### test-w239-pk2d-lift-1202.js

- ✔ 〔行為〕沒蓋到格點：不用抬（回 0）
- ✔ 〔行為〕60 號格在鈕上（103,829 這種位置）：往上抬到不蓋為止
- ✔ 〔行為〕離底距離不同（bh-full 56px）也照實際位置算
- ✔ 〔行為〕掛點：巨盤另開 400ms 迴圈呼叫 p3PkUp、設在父層的 --pk2d-up；收進 dock 或在上半部不動；關掉場景清掉變數
- ✔ 〔行為〕掛點：鈕和提示泡泡同步 .pk2d-up（要抬才加），關掉場景拿掉
- ✔ 〔行為〕樣式：舊規則不動，另加 .pk2d-up 覆寫規則（四處 bottom 都加 var(--pk2d-up)），選擇器比原規則更具體
- ✔ 〔行為〕改壞驗證：少了 g0 換算，或忘了減 8，結果就錯

### test-w241-doc-platform-1202.js

- ✔ 〔行為〕網頁版：只顯示 web-only；app-only、android-only、ios-only 都不顯示（Android 手機瀏覽器也一樣）
- ✔ 〔行為〕原生 Android：顯示 app-only、android-only；不顯示 web-only、ios-only
- ✔ 〔行為〕原生 iOS：顯示 app-only、ios-only；不顯示 web-only、android-only
- ✔ 〔行為〕直接傳平台字串也照同一套：false／"android"／"ios"
- ✔ 〔行為〕平台判斷照既有寫法：Capacitor.getPlatform() 優先，再看 XQNative，最後看 UA（有 Android 是 Android，其他當 iOS）
- ✔ 〔行為〕巢狀：app-only 裡面再包 android-only／ios-only，各平台只看到自己的那段
- ✔ 〔行為〕標記沒關好：沒關的段落藏到文件結尾；多出來或對不上的結束標記不會提早結束別種段落
- ✔ 〔原始碼〕開文件的地方照舊傳 setNat()，07gc-native 包一層時把 nat 原樣傳下去

### test-w242-kid-bell-1129.js

- ✔ 〔行為〕兒童模式：送意見回饋、檢舉、刪除請求（三次 bell）都不連線，status 是 off、沒開任何連線
- ✔ 〔行為〕兒童模式：putRetained、start() 也不連（所有路都經過 connect）
- ✔ 〔行為〕家長同一次使用中把大廳打開：之後 start() 照常連上
- ✔ 〔行為〕沒有兒童模式（XQ_NETOFF 回 false）：bell 照舊會連上送出
- ✔ 〔原始碼〕07m5 把 fmNetOff 掛成 window.XQ_NETOFF；net.js connect 開頭先問它
- ✔ 〔行為〕改壞驗證：connect 不問 XQ_NETOFF，兒童模式送回饋又會連線

### test-w245-master-goal-1202.js

- ✔ 〔行為〕22 課全過：掌門卡在課程列表下方、有「課修完了：下一步挑戰掌門」、按鈕放大
- ✔ 〔行為〕22 課全過・英文版：句子是英文，沒有中文
- ✔ 〔行為〕還沒修完（0、5、6、16、21 課）照舊：沒有那一句、卡沒放大、卡在「轉修其他派」下面
- ✔ 〔行為〕執黑的門派（屏風馬）修完也一樣
- ✔ 〔行為〕報讀器名稱照舊：按鈕文字跟沒修完時一模一樣，圖照舊 alt 空白
- ✔ 〔行為〕點放大的按鈕真的開掌門局
- ✔ 〔行為〕十派掌門頁（#/school/masters）不放大
- ✔ 〔行為〕375、412、820 寬（iPad 橫向 1180）：按鈕整列寬、字 18px、最長的英文掌門名一行放得下、按鈕跟圖文不在同一列
- ✔ 〔行為〕改壞驗證：不放大、那一句拿掉、卡重複、沒修完也放大、CSS 拿掉，都會被抓到

### test-w25-boss-hit-sound-1130.js

- ✔ 〔原始碼〕三招打到棋盤那一下各叫一次 snd：隕星落地（大招 1、一般 .75）、虛空鎖 .45、星河震 .9
- ✔ 〔混合〕bossfx3d 的 snd：有 api.snd 才叫、參數照傳；api.snd 丟例外也不會讓特效中斷
- ✔ 〔混合〕07bhf 交給 XQBossFx3D.create 的 snd 接到 bhHitSnd，強度照傳；沒有 bhHitSnd 也不出錯

### test-w251-rec-fallback-1129.js

- ✔ 〔行為〕取得原始碼段落：OPEN_KW 與 recommendGames 都在
- ✔ 〔行為〕正常：執黑屏風馬挑得到大師黑勝的對局，說明照原本寫（沒有「找不到」）
- ✔ 〔行為〕挑不到（巡河炮在棋庫叫「中炮巡河炮…」）：退回大師最常下的中炮紅勝 3 盤，說明寫出巡河炮找不到
- ✔ 〔行為〕兩個棋庫都讀不到（沒網路、還沒下載）：照樣放一塊推薦練習的說明，不會靜悄悄沒東西
- ✔ 〔行為〕gmgames 讀回來不是棋庫（例如預覽站回「Not found」文字、沒有丟錯）：不會整個當掉，照樣用許銀川挑、插推薦
- ✔ 〔行為〕推薦那塊（挑到、讀不到兩種）、執紅／執黑／中局的標題都帶 data-kj2k，選 English 翻掉標題也認得出
- ✔ 〔行為〕07z3 認區塊：先看 data-kj2k，翻成英文的「Suggested practice」也認得是推薦；沒有標記的中文標題照舊認；英文又沒標記才認不出
- ✔ 〔行為〕改壞驗證：kj2E 改回只看文字，英文的推薦就認不出
- ✔ 〔行為〕改壞驗證：拿掉退回中炮那段，「挑不到」那一項就抓得到
- ✔ 〔原始碼〕07z3：點了還沒排好的推薦，記在 kj2Wait；#ob 插進那一塊就叫 one() 自動打開；推薦 20 秒沒出現就提示晚點再點

### test-w254-oldwv-en-1203.js

- ✔ 〔行為〕每個情境真的有東西顯示（假環境有觸發到該走的路）
- ✔ 〔行為〕英文模式：iOS、Android、預覽站、網頁版各情境的視窗標題、說明、兩顆按鈕、吐司、引擎錯誤訊息都翻得出英文，不留中日韓文字
- ✔ 〔行為〕中文模式：視窗、吐司、錯誤訊息跟改之前逐字相同（02-shell.js 這段沒動，中文不經字典）
- ✔ 〔行為〕改壞驗證：從字典拿掉 iOS 說明、Android 標題、「這個版本不再跳出」、預覽站那句，對應情境就留中文（測試會紅）
- ✔ 〔原始碼〕W254 新增的詞條在純函式區段裡、沒有彎引號；02-shell.js 這段的中文原句還在（字典靠原句對得上）

### test-w255-spot-jitter-1129.js

- ✔ 〔行為〕〔行為〕叫幾次都一樣：左邊貼邊的標籤推到 6、原位（ttL）一直是原本的 13%，不會一路累加
- ✔ 〔行為〕〔行為〕圖在「比畫面寬」和「一樣寬」之間來回切（ttFill 撐寬又還原）：回到同一個版面時位置一樣，不會越推越多
- ✔ 〔行為〕〔行為〕別支先照舊法推過（left 變成 calc(原位 + 15px)、ttL 還沒記）：只要 ttL 記的是原位，結果跟乾淨的一樣
- ✔ 〔行為〕〔行為〕邊界＝畫面和圖重疊那塊：圖比畫面窄時照圖推（不推出圖外）
- ✔ 〔行為〕〔行為〕出口標籤用 exL（跟 07w9 exIn、07sw scwPut 同一份）；長卷左右兩屏 .hmp-side 不動；放不下（比可用寬度寬）就只還原不推
- ✔ 〔行為〕〔行為〕首頁長卷鏡頭（ox＝P 的 style.left）：量的時候扣掉，推完的位置跟沒移鏡頭時一樣
- ✔ 〔行為〕〔接線〕ttFill、r07Push、07f shpFit 都改叫 ttSpotIn；shpFit 不再照目前的 left 往上加

### test-w256-stat-rack-1129.js

- ✔ 〔行為〕有卷軸架的經典版夜景：段位、分數、「再 N 分升」、朱線、朱印都在架頂上方，跟架子不重疊
- ✔ 〔行為〕沒有架子的三張圖：位置跟原本完全一樣（標題 58、大字 132、分數 166、再 N 分升 212、朱線 224）
- ✔ 〔行為〕判斷用哪張圖：只有原圖 stat_night_classic.webp 算有架子；日間經典、非經典、iPad 橫式 _l1610 都不算
- ✔ 〔行為〕改壞驗證：上移那組座標改回原本的值，「有架子」那一項就抓得到
- ✔ 〔原始碼〕paint 每次照當下的圖判斷（換日夜、換經典版、iPad 換圖時 07sw 叫 apply 也會重算）

### test-w257-wheel-maphint-1129.js

- ✔ 〔行為〕取得原始碼段落：MH_CITY、MH、mhTick 都在
- ✔ 〔行為〕對照組（真的園子，室外）：剛進跳「南京到北京有多遠？」、電腦想棋跳竹簡、拉遠蓋朱印並記下看過——證明這幾條路測試走得到
- ✔ 〔行為〕車輪戰（室內）：剛進、電腦想棋、下完、拉遠，什麼提示都不跳、不蓋朱印、不載地名、不寫 m_mapSeen
- ✔ 〔行為〕改壞驗證：拿掉「室內當成看過」，車輪戰那一項就抓得到南京到北京的紙條

### test-w258-rec-en-1203.js

- ✔ 〔行為〕① 英文模式：每一種說明都沒有中日韓文字（對局按鈕除外），開局名翻成英文
- ✔ 〔行為〕① OPEN_KW 的每一個開局都有英文名，沒有中文、各不相同
- ✔ 〔行為〕② 中文模式：輸出跟改之前逐字相同
- ✔ 〔行為〕③ 改壞：英文分支拿掉、開局名不翻、中文走英文分支，都會被擋下

### test-w26-preov-first-1203.js

- ✔ 〔行為〕① 清單還沒抓回來，下載畫面就已經蓋上（開頭畫面的「繼續」不會先露出來給人點）
- ✔ 〔行為〕② 清單抓不到：下載畫面拿掉、首批放行
- ✔ 〔行為〕② 快取打不開：下載畫面拿掉、首批放行
- ✔ 〔行為〕③ 清單卡住超過 4 秒，按「先進去逛」不出錯、畫面拿掉、首批放行
- ✔ 〔行為〕④ 正常路徑：首批下載完，下載畫面淡出後移除
- ✔ 〔行為〕⑤ 改壞驗證：ovMake() 挪回 await 之後，①要抓得到
- ✔ 〔原始碼〕⑥ 淡出中的下載畫面不吃點擊：#preov.out 有 pointer-events:none

### test-w260-lib-filter-1202.js

- ✔ 〔行為〕年代：年份字串取第一個四位數、取整到十位；沒有年份＝0；一冊的年代去重、由小到大
- ✔ 〔行為〕最近選過的棋手：新的在前、不重複、最多 5 位；壞資料不出錯
- ✔ 〔原始碼〕年代晶片接進篩選、清除篩選一起清、晶片有旁白；棋手面板沒打字時最近 5 位置頂、選了就記
- ✔ 〔行為〕改壞驗證：年代不取整、最近棋手不去重，都抓得到

### test-w261-acct-web-1204.js

- ✔ 〔行為〕a：網址常數空的（功能關著）＝acctOn 是 false、不出現任何登入方式、同步直接略過不呼叫 fetch
- ✔ 〔行為〕a：m.html 把 07m6-acct.js 組在 07m5-family.js 後面、07s2-setmap.js 前面；設定房間 smLock 由 07m6 插 sec:#acSet（07s2 不動）
- ✔ 〔行為〕b：登入方式照平台排順序；原生沒有外掛、網頁沒有用戶端 ID 都不顯示
- ✔ 〔行為〕b：登入時交給平台 SHA-256(nonce)、交給 Worker 原文；記下 session；雲端沒存檔就上傳一次
- ✔ 〔行為〕b：外掛 reject busy／canceled／failed（#517 的三種代碼）各自給提示，不呼叫 /v1/login
- ✔ 〔行為〕改壞驗證：code 不交給 Worker、錯誤代碼不分辨，都要抓得到
- ✔ 〔行為〕b：兒童模式＝acctReady 是 false、登入與同步都不呼叫 /v1/*（帳號保留）
- ✔ 〔原始碼〕c：換手機轉移碼的上傳端（xf4Upload）就拿掉 m_acct，不只靠新手機的 XF_DROP
- ✔ 〔行為〕c：雲端存檔不帶 session（m_acct）；m_acct 也加進 XF_DROP，換手機轉移碼不帶走
- ✔ 〔行為〕c：內容沒變不再上傳；有變才傳，baseVersion 帶這支手機記得的版本
- ✔ 〔行為〕c：409（雲端比較新）出比較卡，三顆鈕；按「用這支手機的」帶雲端版本再 PUT 一次
- ✔ 〔行為〕c：帶 session 的請求收到 401＝安靜變回沒登入，不跳彈窗
- ✔ 〔行為〕c：開 App 讀雲端：雲端版本比較新才出比較卡，一樣就不問；同一次開 App 只問一次
- ✔ 〔行為〕d：套用雲端存檔時保留這支手機的 m_acct（版本換成雲端的），其他鍵照雲端的
- ✔ 〔行為〕d：刪除帳號要按兩次確認，成功就清掉本機 session、本機進度保留
- ✔ 〔行為〕改壞驗證：拿掉保留 m_acct、拿掉 XF_DROP、交給平台改成原文 nonce、拿掉兒童模式檢查，同一套情境都要判失敗

### test-w261-android-auth-1205.js

- ✔ 〔行為〕① 共用 MainActivity 與離線變體都註冊 XQAuthPlugin，變體缺口 0、雜湊一致
- ✔ 〔行為〕② 外掛：介面同 iOS、錯誤碼只有 busy／canceled／failed、state 與 nonce 都有核對、Apple 不要名字 email、Google 只要 openid
- ✔ 〔行為〕③ 建置設定沒加閉源相依（foss.md）
- ✔ 〔行為〕④ AndroidManifest：singleTask 的 MainActivity 收 xqqianqiu://auth
- ✔ 〔行為〕⑤ Worker：android. 的 state 轉回 xqqianqiu://auth#…（Apple、Google 都一樣）
- ✔ 〔行為〕⑥ 改壞驗證：變體拿掉註冊、AUTH_RETURNS 拿掉 android，都抓得到

### test-w261-client-ids-1205.js

- ✔ 〔行為〕網頁版、Android 的 Apple／Google 用戶端 ID 都在 Worker 的 aud 清單裡，Apple Services ID 一致
- ✔ 〔行為〕現在三處都填了（#569 開放登入後）：網頁、Android 的 Google 用戶端 ID 不是空的
- ✔ 〔行為〕改壞驗證：網頁版 Google 用戶端 ID 改錯一個字、Android 的 Apple Services ID 改掉，都要被抓到

### test-w261-ios-origin-1207.js

- ✔ 〔行為〕① iOS 本機伺服器的來源（照 XQLoopbackServer.swift 的埠號組）在 wrangler.toml 的 ALLOW_ORIGINS 裡
- ✔ 〔行為〕② Worker 實跑：iOS 來源的預檢回 204 並帶回同一個來源；不在清單的來源回 403
- ✔ 〔行為〕③ xq-account/.gitignore 擋 .wrangler/
- ✔ 〔行為〕④ 改壞驗證：拿掉 iOS 來源、或埠號改掉，①②都要判失敗

### test-w261-title-card-1207.js

- ✔ 〔行為〕① 登入成功後，開頭畫面的「保存你的進度」卡片被拿掉
- ✔ 〔行為〕② 登入沒成功（伺服器回 500），卡片要留著讓玩家再按
- ✔ 〔行為〕③ 改壞驗證：拿掉修正那一行，①要判卡片還在

### test-w261-wipe-all-dbs-1205.js

- ✔ 〔行為〕① App 開過的每個 IndexedDB 都會被「刪除這支手機的全部資料」清掉
- ✔ 〔行為〕② 改壞驗證：清單拿掉 xqacct 抓得到

### test-w262-study-exit-1130.js

- ✔ 〔行為〕① 珍品熱區不壓到任何一格亮格（一般版、經典版兩張圖都算）
- ✔ 〔行為〕② 直式圖：出口搬到牆外上方一列；橫式圖：放回牆裡；牆外已有時牆裡新冒出來的拿掉
- ✔ 〔行為〕③ 07z4 掛上觀察：出口被加進牆裡、data-scw 改變時都會重排；CSS 讓牆外那顆照一般排版

### test-w266-op-bgm-handoff-1130.js

- ✔ 〔行為〕序章落地 opStop(2,"bh_2.mp3")：淡出期間不起播、淡完只切一次歌（bgmForce 一次、bgmSync 零次）
- ✔ 〔行為〕一般 opStop(2)：淡完叫一次 bgmSync；淡出中又開始播別首（OP.fid 變了）舊計時器不動作
- ✔ 〔行為〕開場配樂根本沒在播時 opStop(2,"bh_2.mp3")：直接指定黑洞曲（不漏）
- ✔ 〔行為〕bgmSync 開頭：OP.fade（淡出中）跟 OP.on 一樣先暫停一般配樂、不起播
- ✔ 〔行為〕序章落地 bhxLandNew 不再另外排 2.3 秒的 bgmForce

### test-w268-simul-busy-1202.js

- ✔ 〔行為〕車輪戰 #/simul 算對局中
- ✔ 〔行為〕原本的判斷沒變：對局頁算、首頁和清單頁不算
- ✔ 〔行為〕改壞驗證：清單拿掉 simul 就會被抓到

### test-w27-siege-jname-1130.js

- ✔ 〔行為〕〔行為〕星門圍城 bh:gs<n> 叫「星門圍城・關名」，關名用 SG2G.nameOf（跟圍城結算同一套）
- ✔ 〔行為〕〔行為〕SG2G 還沒載入時退回「第 n 關」，不會丟錯、也不叫黑洞
- ✔ 〔行為〕〔行為〕其他黑洞棋局照舊叫「黑洞・星樞棋局」，其他種類不受影響

### test-w275-sizes-order-1201.js

- ✔ 〔行為〕〔行為〕computeSizes 的欄位：all 在最後、other 在它前面，other 有算
- ✔ 〔混合〕填完用 check-build.js 的忽略規則換回來＝原始碼的佔位
- ✔ 〔原始碼〕build-site.js 的同一段也是 other 在 all 前面

### test-w276-odds-s7-1202.js

- ✔ 〔混合〕順昌 bk 是 m 或 s：千秋起始盤至少 16 種、聽書至少 10 種
- ✔ 〔混合〕順昌：m 照舊是 h0＋c3g3、s 是新的 e3i3，兩種都合法、不跟別場重複，換難度照資料的檔次和等級
- ✔ 〔混合〕其他 23 場的盤一個不變（m、s 兩種資料、五種難度）
- ✔ 〔混合〕改壞驗證：沒有第 7 種、順昌只寫 5 或只寫 6，上面的規則就不成立

### test-w277-giant-anim-cut-1202.js

- ✔ 〔行為〕換了一盤：進行中的動畫當場收尾，重用的角色留在新一盤的格子
- ✔ 〔行為〕同一盤、第一次畫、非巨盤都照舊，不收動畫
- ✔ 〔行為〕動畫丟例外、收尾一直再接動畫，都不會卡住
- ✔ 〔行為〕改壞驗證：拿掉 animCut 那句，角色又會跑回 13
- ✔ 〔行為〕mateFx 還在等吃子播完就換了一盤：不動新一盤的將，照樣回報 done（結算視窗不會卡住）

### test-w28-upd-btn-1202.js

- ✔ 〔行為〕〔行為〕iOS 原生：不用按，畫出來就是「新版由 App Store 更新」、不能按（只看 UA 或只有 XQ_NATIVE 都認得）
- ✔ 〔行為〕〔行為〕Android 原生寫「應用程式商店」，不提 App Store；兩邊都不提 Google Play（2.3.10）
- ✔ 〔行為〕〔行為〕網頁版照舊「檢查更新」、可以按；非離線版（OFF 為 false）照舊沒有這顆鈕
- ✔ 〔行為〕〔行為〕畫好的字跟 iOS 按下去 updCheck 寫的同一句；文牒朱印（07s4）照抄文字與 disabled；英文有翻
- ✔ 〔行為〕〔行為〕改壞會被抓到：不看 setNat、不加 disabled、不分 Android，畫出來都不對

### test-w280-quiz-ranks-1202.js

- ✔ 〔行為〕級名十五個都在自己那一層，格線和朱印留在原本那層
- ✔ 〔行為〕圖上面被裁掉時，級名層的頂端還在看得到的地方；沒裁就跟榜面上緣對齊
- ✔ 〔行為〕改壞驗證：拿掉那條 CSS、百分比寫錯，13 吋直向都會被抓到

### test-w281-scene-portrait-1202.js

- ✔ 〔行為〕W281：角色起點不碰到出口標籤（中文 110 寬、英文 170 寬都不碰），走到的地方也在圖裡
- ✔ 〔行為〕W281：13 吋 iPad 直向（1032×1376，可用高 1285）圖照 xflPlan 裁過，角色從頭到腳都看得到
- ✔ 〔行為〕W281：改壞驗證：起點放回 [50,97]，標籤會蓋到、13 吋看不到
- ✔ 〔行為〕W281：進出照舊走中間下緣（出口表 ex2），點選區跟原本起點 [50,97] 時一樣
- ✔ 〔行為〕W282：375×1032 視窗（可用高 896）補滿到底，左右各裁 12.5%
- ✔ 〔行為〕W282：再高的視窗放大到 1.38 倍為止（左右各裁不超過 13.8%），不會一直裁下去
- ✔ 〔行為〕W282：iPhone 直向逐像素不變（375～440 寬、高 667～956，頂欄 0～140 都試；直式、3:4、橫式圖都試）
- ✔ 〔行為〕W282：不是直式的圖（3:4、橫式）在窄高視窗照舊不補；意見回饋頁照舊最多裁 3.3%
- ✔ 〔行為〕W282：改壞驗證：門檻改回 1.25 就不補；拿掉 2.2 倍那一關，iPhone 會變

### test-w285-mate-skip-1202.js

- ✔ 〔行為〕序局將死動畫期間：手指點一下（iOS 觸控，不會補發 click）就跳過，結果卡馬上出來，狀態跟動畫播完一樣
- ✔ 〔行為〕滑鼠點一下照舊跳過（click），只出一張
- ✔ 〔行為〕只是按下去（touchstart）還沒放開，不跳過；棋盤照舊點不到（事件被鎖吃掉）
- ✔ 〔行為〕改壞對照：拿掉 touchend 那一行（修之前），手指點一下就跳不過

### test-w288-battle-edge-v2-1202.js

- ✔ 〔行為〕沒帶 v 的舊紀錄（W202 之前寫的）：miss 0／1／2 都不加不減，也不顯示「第一次就選對」
- ✔ 〔行為〕對照組：帶 v:2 的紀錄照 W202 規則（0＝+1、2＝-1）
- ✔ 〔行為〕實際選對寫入的新紀錄帶 v:2；舊紀錄重選只更新 last，不補 v（舊的 miss 照樣不可信）

### test-w288-dqxm-nr-1202.js

- ✔ 〔行為〕前提：這一天第 1 版、第 2 版的題號不同（不然測不出誤判）
- ✔ 〔行為〕① 名冊還沒載、第 2 版正確題號：先等名冊，載到後重畫一次就放行
- ✔ 〔行為〕② 載過名冊以後，被改過的題號照舊擋下，不會再去載
- ✔ 〔行為〕③ 載名冊期間換了頁：不重畫
- ✔ 〔行為〕④ 離線載不到：只試一次就照第 1 版判定，不會一直重畫、一直抓
- ✔ 〔行為〕⑤ 題號本來就對得上：不用等名冊，直接放行

### test-w288-miss-lock-1205.js

- ✔ 〔行為〕帶 v:2 但 miss 不是數字（沒有、字串、null、陣列、布林）：照原樣回 0
- ✔ 〔行為〕對照組：帶 v:2、miss 是數字照 W202 規則（0＝+1、1＝0、2＝-1）
- ✔ 〔行為〕改壞驗證：拿掉 typeof miss 那一關，上面的行為測試要抓得到

### test-w288c-feedback-chunk-1203.js

- ✔ 〔行為〕① 小筆：sendBeacon 收下＝送出，文字開頭帶「［F-編號］」，原文接在後面；只送一次
- ✔ 〔行為〕① 小筆：sendBeacon 被拒時退回 fetch；有網路時 fetch 丟錯不算失敗（跟 main 一樣），沒網路才丟錯進佇列
- ✔ 〔行為〕① 隔離＋在途額度用完：佇列裡多筆截圖小筆後面的 R-、D- 照常送出
- ✔ 〔行為〕② 大筆：額度過一陣子才釋放時，被拒的段等一下再試，3 段以上全部各送到一次、段號齊全
- ✔ 〔行為〕② 跨網域隔離（no-cors fetch 送到了但丟 TypeError）：切段不走 fetch，不會卡在第 1 段
- ✔ 〔行為〕② ! ' ( ) ~ 照實際編碼量：44000 個「!」（和混 ' ( ) ~）不會回 null，每段實際長度都在上限內
- ✔ 〔行為〕② 每段最多 44000 字：ASCII 長文加截圖，一段剛好卡在 44000 字邊界
- ✔ 〔行為〕② 大筆附截圖：截圖自己一段（最後一段），文字段不帶圖
- ✔ 〔行為〕③ 額度一直不釋放：約 8 秒後放棄，整筆丟錯排回佇列、編號不變、記下送到第幾段
- ✔ 〔行為〕③ 補送從上次沒送到的那一段接著送、編號不變（已送到的不重送）
- ✔ 〔行為〕③ flushFeedback：大筆額度一直不釋放時，「sendBeacon 被拒」不算斷線、只等約 0.9 秒，後面的 R-、D- 照送
- ✔ 〔行為〕③ 跟上 main（W335）：補送中途斷線，大筆排到佇列最後、段數照記
- ✔ 〔行為〕③ 等待期間：已經存在手機佇列、畫面說「存在手機裡」；送出失敗時 UI 說「已存在手機裡」
- ✔ 〔行為〕③ 大筆在等待時又跑 flushFeedback：不會同時再送一次，每段只送到一次
- ✔ 〔行為〕③ 佇列裡沒有編號的舊紀錄：補送失敗留回佇列時帶上編號，下次補送編號不變
- ✔ 〔行為〕③ fbqSave：同一個 F- 編號只留最後一份
- ✔ 〔行為〕③ fbqSave：已送完的大筆（FBS.done）不寫回佇列
- ✔ 〔行為〕⑤ 沒有 sendBeacon 的瀏覽器：大筆逐段 fetch；有網路時 fetch 丟錯照小筆舊路吞掉（可能漏段），沒網路才丟錯排回佇列
- ✔ 〔行為〕⑤ 不改呼叫端傳進來的物件（sendRecord、postForm、大筆、小筆、測試環境都一樣）
- ✔ 〔行為〕⑤ 測試環境（W333）：切段時「測試：」在每一段的最前面（在「［F-」前面）
- ✔ 〔行為〕④ 帶 rid 的檢舉不走這條：W226 收件網址照舊（不加 F- 編號、不用 sendBeacon），收不到回條就丟錯
- ✔ 〔行為〕改壞驗證：拿掉等待重試，多段那項要紅
- ✔ 〔行為〕改壞驗證：切段改回逐段 fetch，隔離那項要紅
- ✔ 〔行為〕改壞驗證：等待拉長（不在約 8 秒放棄），一直不釋放那項要紅
- ✔ 〔行為〕改壞驗證：flushFeedback 不縮短等待，R-、D- 那項要紅
- ✔ 〔行為〕改壞驗證：sendRecord 不先存進佇列，等待期間那項要紅
- ✔ 〔行為〕改壞驗證：補送不接著上次的段數，續送那項要紅
- ✔ 〔行為〕改壞驗證：大小量法換回 encodeURIComponent，「!」那項要紅
- ✔ 〔行為〕改壞驗證：拿掉每段 44000 字上限，邊界那項要紅
- ✔ 〔行為〕改壞驗證：小筆 fetch 拿掉 catch，隔離＋在途額度那項（R-、D- 照送）要紅
- ✔ 〔行為〕改壞驗證：fbqSave 同編號改成留第一份，那項要紅
- ✔ 〔行為〕改壞驗證：fbqSave 拿掉 FBS.done 過濾，那項要紅
- ✔ 〔行為〕改壞驗證：斷線時不記段數（stop 前沒套 fbProg），跟上 main 那項要紅

### test-w29-ambient-audio-1129.js

- ✔ 〔行為〕原生 App：模組載入時就把 audioSession 設成 ambient（早於任何播放）
- ✔ 〔行為〕原生 App：Media Session 的資訊和工單點名的每顆按鈕都清成 null
- ✔ 〔行為〕原生 App：之後點選（unlockAudio 再呼叫）被改回 playback 也會拉回 ambient；已是 ambient 不重複設
- ✔ 〔行為〕原生 App：某一顆按鈕不支援（setActionHandler 丟錯）時，其他按鈕照清
- ✔ 〔行為〕原生 App：沒有 audioSession（iOS 16 以前、Android WebView）、也沒有 mediaSession 時不出錯
- ✔ 〔行為〕對照組：網頁版載入時什麼都不設；點選時照舊設 playback，不設 ambient、不碰 Media Session
- ✔ 〔原始碼〕unlockAudio 改呼叫 xqAmbSess，不再自己寫死 playback；全檔只有 xqAmbSess 設 audioSession.type
- ✔ 〔行為〕改壞驗證：拿掉修正（原生也設 playback、不清 Media Session）會被抓到

### test-w291-test-room-1202.js

- ✔ 〔行為〕〔行為〕只有 xqlab-test-<名稱>/v1 算測試房；正式房、空值、格式不對都不算
- ✔ 〔行為〕〔行為〕topicsFor：測試房＋合法玩家 id 才給 h/、u/ 兩個主題；正式房或 id 不對就丟錯（寧可不清）
- ✔ 〔行為〕〔行為〕summarize：分房間、正式房另計；超過 1500 才警示（1500 不警示、1501 警示）
- ✔ 〔行為〕〔行為〕cleanAfterRun：測試房且連著大廳→叫 App forget、停 App、從電腦補清這個人的 h/、u/、數總數
- ✔ 〔行為〕〔行為〕App 沒連上大廳：不叫 forget（清不到），但還是從電腦清這個人的 h/、u/
- ✔ 〔行為〕〔行為〕App 在正式房：什麼都不清、不 forget、不停 App、不連伺服器
- ✔ 〔行為〕〔行為〕整台超過 1500 則：回 notice 要通知；連線出錯只記 error、不丟出去（不改原本測試的結束代碼）
- ✔ 〔行為〕〔行為〕沒有專用伺服器設定（會落到公開伺服器 broker.emqx.io）就停下，不連、不清；cleanAfterRun 只記 error
- ✔ 〔原始碼〕check-scenes、check-flags 跑完都接上清理（預設清、--keep-room 才不清），用 TR. 前綴不跟本檔函式撞名

### test-w293-live-site-1202.js

- ✔ 〔原始碼〕W293：新變體 XQCdnFallback.java 的 SITE 是正式站、LIVE 判斷在 inPackage 之前、LIVE 分支用 SITE 不用 CDN；LF、一行程式後面沒有 // 註解
- ✔ 〔混合〕W293：照 Java 判斷順序組出的路由——5 個 LIVE 檔一律先向正式站抓（包裡有也一樣）、抓不到用快取、再沒有交給安裝包；一般素材與包裡有的檔照舊；LIVE 正則跟 XQOfflineAssets.java 一致
- ✔ 〔混合〕W293：舊變體 mini-26112601 正是這個問題（對照組）——包裡有的 LIVE 名單不上網、包裡沒有時向 CDN 要；舊變體的雜湊沒被動到
- ✔ 〔混合〕W293：新變體設定檔——name、雜湊跟檔案一致；建包當天才知道的欄位標待定；跟 mini-26112601 只差 XQCdnFallback.java，web-overlay 逐位元相同
- ✔ 〔混合〕W293 改壞驗證：LIVE 判斷移到 inPackage 之後、LIVE 改用 CDN、SITE 網址打錯，原始碼檢查與路由都要紅

### test-w297-xfer-old-cold-1202.js

- ✔ 〔行為〕冷開機：第一次讀在連上前逾時，連上後回條在 → 跳「已轉到新手機」（moved），記 xq_xfMoved
- ✔ 〔行為〕一直連不上：不判作廢、紀錄留著（unknown）
- ✔ 〔行為〕連著線、兩次都讀不到＝確定被清空（作廢、過期）：照舊 gone
- ✔ 〔行為〕第一次就讀到回條：只讀一次
- ✔ 〔行為〕改壞驗證：拿掉「連上後再讀一次」，冷開機又會誤判作廢、清掉紀錄

### test-w298-mnt-avoid-1203.js

- ✔ 〔行為〕講解卡建出來就標 data-bot-avoid，小帥照禁區避開；同一頁再叫一次不重複建卡
- ✔ 〔原始碼〕bot3d 的讓位禁區 KO_T 認 [data-bot-avoid]，而且 koScan 每輪重掃（新建的卡也算）
- ✔ 〔行為〕改壞驗證：拿掉 data-bot-avoid 那一句，第一項就會紅

### test-w299-yunhe-picv-1204.js

- ✔ 〔行為〕W299 重畫的 14 張＋W351 的 ch04_1，yunhePics() 產生的網址都帶 ?v=1204（手機會重抓新圖）
- ✔ 〔行為〕其他插圖不受影響：W210 剩下三張照舊 1130、ch05_1 照舊 1110、沒換過的不帶版本；總數 42 張

### test-w300-relic-n-1203.js

- ✔ 〔行為〕景點掉寶（07v relicSightDrop）：還沒收杜虎符時，秦朝珍品開箱卡的 N 不少 1
- ✔ 〔行為〕一盞茶連續 7 天（07c cjRelic）：還沒收杜虎符時，N 不少 1
- ✔ 〔行為〕飛書回禮（07q bdGift）：還沒收杜虎符時，N 不少 1
- ✔ 〔行為〕已經收了杜虎符的人照舊；跑完換回完整資料
- ✔ 〔行為〕改壞驗證：三處各自換回舊分母，對應的檢查都會紅（原版當對照組要全過）

### test-w301-duo-narrow-1203.js

- ✔ 〔混合〕W301／W303 新規則都在，照數字算 Duo 會進、iPad 不會進
- ✔ 〔原始碼〕寬版原本的規則沒動：動作列單列、棋規膠囊和 3D 場景鈕同一行
- ✔ 〔原始碼〕檔案格式：沒有 CRLF、新區塊沒有 // 註解
- ✔ 〔混合〕改壞驗證：修正拿掉或門檻改壞都判得出來，原版當對照組是綠的

### test-w302-xfer-after-splash-1203.js

- ✔ 〔行為〕開頭畫面還開著（body.xqt-on）：讀到回條先不跳；關掉後只跳一次
- ✔ 〔行為〕載入畫面（#preov）還開著：一樣等關掉才跳
- ✔ 〔行為〕沒有開頭畫面：照舊馬上跳
- ✔ 〔行為〕讀不到畫面狀態（沒有 document）：當成沒有開頭畫面，照舊馬上跳、不卡住
- ✔ 〔行為〕改壞驗證：拿掉「等開頭畫面關掉」，提示又疊在開頭畫面上（原版對照組照樣等）

### test-w304-preview-site-1202.js

- ✔ 〔行為〕W304 預覽站：PR 改過的 data/kaiju.json 直接拿預覽站自己的（分支真檔），不先問 CDN
- ✔ 〔行為〕W304 改壞驗證：拿掉預覽網域判斷，同一個請求就變回先問 CDN、拿到正式站的舊內容
- ✔ 〔行為〕W304 預覽站：分支沒有的檔（.gitignore 的大圖、被刪掉的 pikafish.nnue）才改問 CDN
- ✔ 〔行為〕W304 預覽站：頁面每次問網路（no-store），不拿快取裡的 index.html；安裝時不預先存 APP_FILES、直接接管
- ✔ 〔行為〕W304 正式站行為不變：github.io 上 data/ 照舊先問 CDN；根目錄 sw.js 整份等於 src 或整份等於發布前那一份（版號除外）
- ✔ 〔行為〕W304 preview-build：syncSw 把 src 的 sw.js 換上 release.json 版號放到根目錄；佔位字不對就停
- ✔ 〔行為〕W253 nwvKind：看網域和 WebView 主版本——預覽站＝site、localhost 133＝照舊跳、154 以上不說太舊、iOS 照舊
- ✔ 〔行為〕W253 App 的 WebView 開預覽站：不跳「WebView 太舊」視窗；改用備用棋手，引擎失敗說的是「不是 App 內建頁面」
- ✔ 〔行為〕W253 改壞驗證：nwvKind 一律回 modal（＝修正前），同一個預覽站情境就跳出「WebView 版本太舊」
- ✔ 〔行為〕W253 App 內建頁面：WebView 133 照舊跳原本的說明；154 以上沒隔離不說太舊、改說沒有啟動成功
- ✔ 〔原始碼〕改到的 js 是 LF、一行程式裡沒有 // 註解

### test-w307-yz-mail-en-1203.js

- ✔ 〔行為〕英文介面：朝代信箱（漢朝）、青石園信箱，標題和內容都沒有中文字
- ✔ 〔行為〕中文介面照舊（字一個沒變）
- ✔ 〔行為〕改壞驗證：英文判斷拿掉（一律中文），英文檢查要紅；原版當對照組要綠

### test-w308-avd-report-1203.js

- ✔ 〔行為〕P0-3D：實跑到寫 summary.json，頂層有 android、androidRelease、avdName（四種情況）
- ✔ 〔行為〕P0-UPD：不是模擬器時走 fail() → save()，upgrade.json 的 device 有 android、androidRelease、avdName（四種情況）
- ✔ 〔行為〕改壞驗證（P0-3D）：實際改程式後實跑要變紅
- ✔ 〔行為〕改壞驗證（P0-UPD）：實際改程式後實跑要變紅
- ✔ 〔行為〕說明文件：emu-ready 範例指令帶 --expect-android（W296 版本核對）

### test-w310-bcst-fix-1203.js

- ✔ 〔行為〕W311：新名牌第一幀就在定位、不帶 transition；走子、吃子不重建原本的名牌
- ✔ 〔行為〕W311：切英文介面，名牌換英文字（同一個元素）
- ✔ 〔行為〕W310：3D 入園封面（入口圖、擂台、小帥走路）還在就藏名牌；封面淡出、拿掉就出來；pk-veil 照舊有效
- ✔ 〔原始碼〕CSS 的 .pk-veil 規則留著；bcstFrame 不再用 innerHTML 重建名牌；同一行沒有 // 註解
- ✔ 〔行為〕改壞驗證：W311、W310 的修正改回去，測試要紅

### test-w313-passmap-narrow-1203.js

- ✔ 〔行為〕窄面板（375×667、375×1024、分割畫面 375／540 寬）：文牒左緣和新手機券右緣都在畫面內
- ✔ 〔行為〕375×1024：左右各至少留 8px，字不會縮到看不到（k 不小於 0.55）
- ✔ 〔行為〕手機直式、iPad 直向、540 寬、小手機的 k 跟改之前一樣
- ✔ 〔行為〕橫式分支不受影響：iPad 橫向照 hqLFit 擺
- ✔ 〔行為〕改壞驗證：換回原本只照高度放的公式，375×1024 文牒左緣、券右緣就跑出畫面
- ✔ 〔行為〕W343：Android 高瘦機面板高等於視窗（360×800、393×873、412×915）時 8px 限制生效，k 比原公式小 1.4～2.1%，文牒左緣正好留 8px、上下露一點底色

### test-w314-db-load-race-1203.js

- ✔ 〔行為〕對照：只開一冊時，筆數那行與清單照常顯示（測試的假 DOM 走得到 filter）
- ✔ 〔行為〕特級大師晚到（成功）：妙棋精選的資料不被蓋掉，之後搜尋仍是妙棋精選
- ✔ 〔行為〕特級大師晚到（失敗）：不在妙棋精選的畫面蓋上錯誤訊息，搜尋照常
- ✔ 〔行為〕改壞驗證：換回「先指定 data 才檢查換冊」，兩種晚到都抓得到

### test-w315-db-count-en-1203.js

- ✔ 〔原始碼〕10-db.js 筆數行的組法沒變（下面重組的模板以它為準）；local.js 讀得到三句冊子說明
- ✔ 〔行為〕沒篩選：「共 N 局」翻成 N game(s)，1 局用單數
- ✔ 〔行為〕篩選中：「找到 N 局・共 M 局」後面接年代、執紅黑、勝負標籤，整行沒有中文
- ✔ 〔行為〕我的對局三冊：筆數行後面接冊子說明（說明裡有「」也翻得出）
- ✔ 〔行為〕改壞驗證：拿掉筆數句型、尾段不逐段翻、拿掉冊子說明字典，都抓得到

### test-w316-pikafish-credit-1203.js

- ✔ 〔原始碼〕05-settings.js 的 aboutLicSheet：中文引擎介紹緊接著連到 pikafish.org
- ✔ 〔原始碼〕07x4-lobbysafe.js 覆寫版的關於頁：中文、英文引擎介紹都連到 pikafish.org
- ✔ 〔原始碼〕pikafish.org 連結只在關於頁的引擎介紹出現（中文 2、英文 1），網址是 https

### test-w317-test-room-harden-1203.js

- ✔ 〔行為〕〔行為〕① 清理連上就發空的保留訊息、不先訂閱整台；之後數的時候訂閱被拒，也已經清掉（cleanAfterRun 記 error、不記成已清）
- ✔ 〔行為〕〔行為〕② 另開一條連線數，讀回確認兩個主題已經不在才記成已清；伺服器沒刪就記清理失敗、列出還在的主題
- ✔ 〔行為〕〔行為〕④ clear() 第二層防護：混了正式房、v2、名稱太短、別的根的主題，整批不清、連線都不開
- ✔ 〔行為〕〔行為〕⑤ 公開伺服器用主機名稱判斷：host 寫法、大小寫、換連接埠、ws://、結尾的點、子網域都擋；專用伺服器照常
- ✔ 〔行為〕〔行為〕③ check-flags 中途出錯走 catch：結束代碼 2，也清掉這次的 h/、u/（整支子行程照實際流程跑）
- ✔ 〔行為〕〔行為〕④ check-flags 跑完的清理接線：報告有 testRoom.cleared、伺服器上真的清掉、印出摘要
- ✔ 〔行為〕〔行為〕④ check-flags 清理不影響結束代碼：清理成功、伺服器拒絕連線兩次結束代碼一樣；走 catch 時照舊 2
- ✔ 〔行為〕〔行為〕⑥ check-scenes 中途出錯走 catch：結束代碼 2，也清掉這次的 h/、u/；清理失敗不改結束代碼；不是模擬器就不碰（整支子行程照實際流程跑）
- ✔ 〔行為〕〔行為〕改壞驗證①：clear 改回先訂閱整台再刪 → 訂閱被拒時一則都沒清，情境要紅
- ✔ 〔行為〕〔行為〕改壞驗證②：數的時候不確認主題還在不在、或還在也不記失敗 → 情境要紅（兩種）
- ✔ 〔行為〕〔行為〕改壞驗證④：拿掉 clear() 逐主題的第二層防護 → 情境要紅
- ✔ 〔行為〕〔行為〕改壞驗證⑤：公開伺服器改回只比完整網址字串 → 情境要紅
- ✔ 〔行為〕〔行為〕改壞驗證③：check-flags 的 catch 拿掉清理 → 情境要紅
- ✔ 〔行為〕〔行為〕改壞驗證④：接線改成 null && TR.cleanAfterRun、或拿掉跑完的清理 → 情境要紅（兩種；原始碼比對測試對前者照樣會過）
- ✔ 〔行為〕〔行為〕改壞驗證⑥：check-scenes 的 catch 拿掉清理、或裝置檢查前就算動過 App → 情境要紅（兩種）
- ✔ 〔行為〕〔行為〕改壞驗證④：清理失敗改到結束代碼 → 情境要紅

### test-w318-build-offline-1203.js

- ✔ 〔行為〕① 沒給 --offline-stage：gradlew 參數跟原本逐值相同（封測小包不變）
- ✔ 〔行為〕① 給了 --offline-stage：多 -PxqOffline=true（在版號之後、簽章之前），其他不變
- ✔ 〔行為〕② makePacks 實跑：留在基本模組、分四包、切塊接回、缺檔與內容不符都列出、寫 xq-offline.json
- ✔ 〔行為〕③〔原始碼〕build-variant.js：離線步驟的位置、缺檔就停、不記本機路徑
- ✔ 〔行為〕④ 變體蓋掉 Gradle 離線開關要擋：共用建置鏈兩檔都有；拿掉離線段（像小包變體）就缺；只缺一檔也抓得到
- ✔ 〔行為〕⑤ 離線變體：原生差異跟 mini-26120301 逐位元相同、不放兩個 Gradle 檔、manifest 雜湊對得上、證據頁照樣拿掉
- ✔ 〔行為〕⑤ 套完變體後的 Gradle：離線變體兩檔都有 xqOffline；換成 mini-26120301 兩檔都缺（build-variant.js 會停）
- ✔ 〔行為〕改壞驗證：gradleArgs 拿掉離線參數會被①抓到

### test-w318-dumpsys-bounds-1204.js

- ✔ 〔行為〕Android 12 實際輸出：量到 App 的 WebView，座標加上狀態列下移的 51（螢幕上 0,51-720,1498）
- ✔ 〔行為〕只看本 App：桌面程式那段的 WebView 不算；沒有本 App 的段落就回 null
- ✔ 〔行為〕兄弟節點的位移不累加；換行是 CRLF 也照算
- ✔ 〔行為〕看不見的 WebView（G／I 開頭）不算；整段沒有 WebView 回 null
- ✔ 〔行為〕#463 審查：本 App 那段沒有視圖樹就回 null，不往下量到後面別的 App；寬或高是 0 的 WebView 不算
- ✔ 〔行為〕改壞驗證：不累加祖先位移就會量成 0,0（點擊整個往上偏 51 像素），這裡要抓得到

### test-w318-offline-dup-1203.js

- ✔ 〔行為〕① 給 www：www/ 已有的首頁素材留在基本模組，基本模組與素材包沒有重複路徑
- ✔ 〔行為〕② www/ 那份跟 manifest 不同：照樣留基本模組，記進 base.hashMismatch
- ✔ 〔行為〕③ 不給 www（舊呼叫）：首頁素材進 xq_art，跟 www/ 重複（證明①的情境真的會觸發）
- ✔ 〔行為〕④ build-variant.js 把 www 傳給 makePacks；CLI 的 --www 有作用

### test-w318-offline-gprop-1204.js

- ✔ 〔行為〕離線變體自帶 gradle.properties：manifest 雜湊對得上、只差 jvmargs 一行、改成 -Xmx6g
- ✔ 〔行為〕照 build-variant 的順序套變體後，專案裡的 gradle.properties 是 6g

### test-w318-offline-never-1204.js

- ✔ 〔行為〕驗證紀錄、證據頁、AGENTS 說明、releases/ 不進任何素材包，記在留在線上；一般圖照樣進 xq_art

### test-w319-scene-progress-1204.js

- ✔ 〔行為〕進度條會走：4 個檔 4 MB，開始 0%，每下載完一個檔往前走 25%，文字有百分比和 MB；全部好了再進那一頁
- ✔ 〔行為〕preGateUi：小於 512KB 只寫百分比、不寫 MB；超出範圍夾住；分母 0 不會 NaN
- ✔ 〔行為〕改壞驗證（進度條）：拿掉每個檔下載完的更新，進度條就停在 0%，測試抓得到
- ✔ 〔行為〕已在本機的不跳：這頁要的檔都在手機裡（不在待下載），preGate 回 false、不蓋等待畫面、不下載
- ✔ 〔行為〕音樂失敗會提示：下載失敗（斷線、404）跳一句「網路順了會自動再試」，同一次開 App 只跳一次；之後重試成功照常拿到網址
- ✔ 〔行為〕音樂下載很慢會提示：超過 BGM_SLOW 還沒好跳「下載中」一次；不擋操作（只是 toast）
- ✔ 〔行為〕已在本機的不跳：很快就下載好（快取、iOS 全包）不提示；背景音樂關著、App 在背景也不提示
- ✔ 〔行為〕英文字典翻得出新的三句

### test-w32-src-tag-1130.js

- ✔ 〔行為〕aboutRef：正式版號指向 web-<版號> 的 tag
- ✔ 〔行為〕aboutRef：開發中、佔位字、測試版號都退回 main
- ✔ 〔行為〕連結不寫死 main：05-settings、07x4 的原始碼與授權連結都經過 aboutRef
- ✔ 〔行為〕說明文件連結：公開倉庫的 tree／blob main 換成 web-<版號>，別的網址不動
- ✔ 〔行為〕07x4 那層的授權全文連結 R 也用 RF（#346 審查：改成 /blob/HEAD/ 要抓得到）
- ✔ 〔行為〕改壞驗證：aboutRef 改成一律回 main、或不檢查版號格式，上面的判斷要抓得到

### test-w320-last-game-1203.js

- ✔ 〔行為〕下完過：首頁出現「看上一盤的賽後報告」，寫對手和結果，讀的是人機對局
- ✔ 〔行為〕點下去：記 openReport＝play/<最新那盤>，轉到 #/db/play/<編號>（開的是 items[0]，不是別盤）
- ✔ 〔行為〕第二個入口：對電腦的開新局選單填 #nsLast，點了先關選單再開同一盤；首頁那個不關選單
- ✔ 〔原始碼〕08b-cpugame.js newSheet：選單最下面有 #nsLast 空位，畫完呼叫 hmLastFill(b,"nsLast",true)
- ✔ 〔行為〕執黑的那盤：對手寫紅方
- ✔ 〔行為〕沒下過電腦、讀取失敗、沒有編號：都不出現，也不丟錯
- ✔ 〔行為〕英文介面：標題和對手前綴是英文
- ✔ 〔原始碼〕只放在首頁（不是對戰頁、學習頁）；local.js 人機對局讀出來是最新在前
- ✔ 〔行為〕改壞驗證：拿第二筆、或忘了記 openReport，會被抓到
- ✔ 〔行為〕W320 預驗：英文介面副標題的對手、勝負都翻成英文，沒有中文字
- ✔ 〔行為〕W320 預驗：字典翻不出（回 null）、沒有 i18nText、i18nText 丟錯，都退回原文，不會變成空白或 null
- ✔ 〔行為〕W320 預驗 改壞驗證：對手或勝負沒過翻譯，英文副標題又出現中文（測試真的會紅）

### test-w321-opening-tree-1203.js

- ✔ 〔行為〕〔行為〕根節點只呼叫一次 /an/engine（ms 1500、multipv 3），點到才算、算過不重算
- ✔ 〔行為〕〔行為〕每一層列 3 種走法，藍色箭頭跟列表一致，不合法、多出來的濾掉
- ✔ 〔行為〕〔行為〕點分支：新局面＝XQCore.make 的結果、輪走方換邊，麵包屑記著
- ✔ 〔行為〕〔行為〕最多 6 層：第 6 層照樣評分但不能再往下點，顯示提示字
- ✔ 〔行為〕〔行為〕將死、困斃不呼叫引擎，直接寫出來
- ✔ 〔行為〕〔行為〕離開頁面後才回來的引擎結果丟掉；回來重新算
- ✔ 〔行為〕〔行為〕引擎一次只算一個節點，其他排隊
- ✔ 〔行為〕〔行為〕長條：均勢一半、±600 封頂、有殺滿格、黑方好往左縮
- ✔ 〔行為〕〔行為〕評分＝文字＋顏色長條，畫面上沒有分數數字（「詳細」才展開）
- ✔ 〔行為〕〔行為〕不出現負面字眼，列表上方有「電腦算的參考」說明
- ✔ 〔行為〕〔行為〕網址 #/tree?fen=… 與返回鍵
- ✔ 〔原始碼〕入口：局面還原頁「🌳 開局樹・比較走法」、檢討頁分析底單「🌳 展開成樹」、#/tree 路由、m.html 組版；對局中沒有入口
- ✔ 〔行為〕〔行為〕英文模式：樹頁和入口的字都翻成英文
- ✔ 〔行為〕〔行為〕改壞驗證：每一種改壞都要被抓到

### test-w322-cpz-core-1204.js

- ✔ 〔行為〕① 編碼、解碼來回一致；正解在網址裡看不出明碼
- ✔ 〔行為〕② 網址只收 v、f、n、s 四個欄位，各自白名單；不合格一律拒絕
- ✔ 〔行為〕③ 正解每一步要合法、最後一步讓守方無棋可走、攻方步數不超過 n
- ✔ 〔行為〕④ 題目文字只由固定字串和 n 組成；黑先也對
- ✔ 〔行為〕⑤ 電腦結果換成攻方幾步殺：紅方視角的 mate，正＝紅殺
- ✔ 〔行為〕⑥ 判對錯：正解不問電腦、別的殺法問電腦、太慢或殺不到算錯、電腦不能用只比對正解
- ✔ 〔行為〕⑦ 守方應法：在正解上照正解；不在正解上用電腦第 1 條；都不能用就走第一個合法著法
- ✔ 〔行為〕⑧ 出題前驗證：沒殺、殺得比 n 慢不能出；比 n 快提示改步數；第二條也殺提示有別的殺法
- ✔ 〔行為〕⑨ 改壞驗證：真程式改壞一處，上面的檢查要抓得到

### test-w322-cpz-ui-1204.js

- ✔ 〔原始碼〕① m.html 只組進一次 10f-cpz.js
- ✔ 〔原始碼〕② 局面還原頁入口：沒有 cpzMake 就不出按鈕；局面不合法時停用；按下才呼叫 cpzMake
- ✔ 〔原始碼〕③ #/pz 和 #/pz/make 路由有 typeof 防護
- ✔ 〔原始碼〕④ 看過答案：分享文字不說「解開了」，按鈕改成「把這題分享出去」
- ✔ 〔原始碼〕⑤ 網址被改過時只顯示固定字串

### test-w323-canju-cold-1203.js

- ✔ 〔行為〕02-shell.js 的 canju 路由有兩行：先摸 DQ 接住還沒初始化的錯，原本那行不動
- ✔ 〔行為〕冷開 #/canju/dq/<日期>/<題號>：DQ 還沒初始化時不丟錯、不開頁，排一次重跑；整支程式跑完後重跑就開得起來
- ✔ 〔行為〕#/canju 今日茶單、一般題號、DQ 已經好了的每日題：照常直接開，不排重跑
- ✔ 〔行為〕只重排一次：重跑那次 DQ 還是不在，照原本那行走、錯誤照樣丟出，不會每一輪都重排
- ✔ 〔行為〕真的 m/ 檔：07dq-daily.js 的 dqBad 讀 DQ.EPOCH、DQ 用 const 宣告（這個修正要存在的前提）

### test-w324-ios-oldwv-key-1203.js

- ✔ 〔行為〕iOS：第一次失敗跳視窗；按過「這個版本不再跳出」後同版本只出吐司；App 更新、iOS 更新都再跳（iPad 同）
- ✔ 〔行為〕Android：同一個 WebView 版本按過不再跳（App 更新也不跳）、WebView 換版再跳；讀不到 WebView 版號改用 App 版號；連 App 版號都沒有就每次跳
- ✔ 〔行為〕存檔裡記的鍵：iOS 是「ios:系統版本/App 版號」、Android 是 WebView 版號
- ✔ 〔行為〕改壞驗證：把程式實際改壞後照樣跑，對應情境要紅

### test-w326-canju-note-en-1203.js

- ✔ 〔行為〕英文介面：對方的反駁、對方應、後續、直接看局面都換英文，著法轉成英文寫法
- ✔ 〔行為〕英文介面：💬 開頭那行照樣處理；翻不出的段落保留原文，不弄丟字
- ✔ 〔行為〕中文介面：原樣不動
- ✔ 〔原始碼〕07c 的 note 一律經過 cjNoteEn
- ✔ 〔行為〕改壞驗證：cjNoteEn 原樣回傳，英文介面又留中文；原版當對照組要乾淨

### test-w33-native-nodev-1128.js

- ✔ 〔行為〕原生 App：存檔把 devMode、dvtUnlock、dvtTools 都寫成 true，開發者模式和小工具還是打不開（XQ_NATIVE、User-Agent 兩種判定都算）
- ✔ 〔行為〕手機網頁發布版（XQ_OFFLINE=true）：存檔把三個都寫成 true，開發者模式和小工具也打不開
- ✔ 〔行為〕對照組：本機開發伺服器 /m（OFF=false）照舊是開發者模式，測試台兩個開關照存檔（測試真的有跑到那段判斷）
- ✔ 〔行為〕設定頁沒有「開發者模式」開關；意見回饋管理、測試台入口只畫在本機 /m（!OFF 分支），發布版看不到
- ✔ 〔行為〕DEVMODE 鎖死成 ()=>!OFF（不看存檔、網址參數或其他開關）
- ✔ 〔行為〕#/fbadmin（意見回饋管理）原生 App 直接回首頁
- ✔ 〔行為〕整個 m/ 沒有開發者登入（devLogin、DEV_HASH），也沒有地方把 devMode 設成 true

### test-w330-slip-en-1203.js

- ✔ 〔行為〕① 英文介面：紙籤沒資料、有資料都沒有中文字
- ✔ 〔行為〕② 繁中介面：紙籤照舊
- ✔ 〔行為〕③ i18nLang 不存在（載入順序）也不會壞，當繁中
- ✔ 〔行為〕④ 04-stats 沒有評過等的兩句，i18nText 整句翻成英文（取 04-stats 原句，不是寫死）
- ✔ 〔行為〕⑤ 改壞驗證：拿掉語言判斷，英文介面又出現中文（測試真的會紅）

### test-w331-batch-merge-1203.js

- ✔ 〔行為〕① 衝突跳過：#2 衝突就列出衝突檔、清掉衝突，#1、#3 照順序疊；分支名用臺灣時間
- ✔ 〔行為〕① testkinds.js 只新增登記行的衝突自動合（照檔名順序插入）；有刪改或夾帶程式的照樣跳過
- ✔ 〔行為〕① 不收的 PR：fork、release/、目標不是 main、沒改動的都跳過並寫原因
- ✔ 〔行為〕② 預設不推送、不開 PR；只印指令
- ✔ 〔行為〕② 加 --push 才推送並開草稿 PR；照樣不合併
- ✔ 〔行為〕③ 紅燈二分：4 支裡第 3 支讓 CI 變紅 → 探測前 2 支綠、前 3 支紅 → 退出 #3，其餘重跑
- ✔ 〔行為〕③ bisectStep：邊界（只剩相鄰一綠一紅就定案；第 1 支就紅）
- ✔ 〔行為〕③ 綠燈：只印 rebase 合併整批＋逐支關閉的指令，不執行；main 動過就判過期
- ✔ 〔行為〕③ ciResult：舊式 StatusContext、重跑時有紅就紅
- ✔ 〔行為〕⑤ build 不收：抓到的頭跟 PR 頭不同、已關閉、batch/ 分支、自己的必要檢查不綠；計分規則檔照收但標出來
- ✔ 〔行為〕⑤ 綠燈時某支 PR 頭變了或已關閉 → 整批過期，不印合併指令
- ✔ 〔行為〕⑤ ciResult：重跑先紅後綠照樣算紅（兩種順序都要紅）
- ✔ 〔行為〕⑤ testkinds.js：PR 刪掉祖先版的結尾行（就算也新增了登記）不能自動合
- ✔ 〔行為〕⑤ 整批裡沒包含的 PR（衝突被跳過的）綠燈後不能出現在關閉指令裡
- ✔ 〔行為〕⑤ 計分規則清單涵蓋守門清單的檔

### test-w333-test-mark-1204.js

- ✔ 〔行為〕測試房、本機、預覽站：內容前面加「測試：」
- ✔ 〔行為〕正式站、原生 App：不加
- ✔ 〔行為〕已經是「測試：」開頭不重複加；不改到呼叫端傳進來的物件
- ✔ 〔行為〕沒有內容的紀錄也照送，標記只加在內容欄
- ✔ 〔行為〕改壞驗證：postForm 不呼叫 fbTestMark，預覽站送出就沒有標記

### test-w334-widget-cold-1205.js

- ✔ 〔行為〕gcnGoLink 記下要去的頁；gcnLinkTake 拿一次就清
- ✔ 〔行為〕gcnLinkTake：超過 2 分鐘、不在 GCN_LINKS 的頁、壞掉的值都不算
- ✔ 〔行為〕冷啟動：小工具帶來 #/canju，開頭畫面按「繼續」→ 留在今日茶單，不回首頁、也不接著下那一盤
- ✔ 〔行為〕網址還沒換過去就按「繼續」：照樣換到小工具的頁
- ✔ 〔行為〕「之後再選」也一樣留在小工具的頁
- ✔ 〔行為〕對照組：不是從小工具進來，「繼續」照舊（有那一盤就接著下；網址不是首頁就回首頁）
- ✔ 〔行為〕改壞驗證：拿掉 tsmGoOn 開頭的 tsmLink 那一關，冷啟動那條要抓到
- ✔ 〔行為〕已開旅程按「▶ 繼續」（#tGo）：冷啟動從小工具進來 → 留在今日茶單，不 goHome、不 stqXuResume
- ✔ 〔行為〕新旅程開到一半按「▶ 繼續」（#tXm）：冷啟動從小工具進來 → 留在小工具的頁
- ✔ 〔行為〕對照組：沒有小工具紀錄，#tGo 照舊 stqXuResume、#tXm 照舊 stqXuMidGo
- ✔ 〔行為〕改壞驗證：#tGo、#tXm 各自拿掉 tsmLink 那一關都要抓到

### test-w335-fbq-stall-1203.js

- ✔ 〔行為〕① 一筆一直連線錯誤：第一輪排到最後，第二輪其他筆都送出去
- ✔ 〔行為〕② 收件處限流：rcptPost 丟帶 limit 的錯；flushFeedback 停這一輪、那筆留原位
- ✔ 〔行為〕③ 收件處回別的錯誤內容：不帶 limit，照舊接著送下一筆
- ✔ 〔行為〕⑤ 刪除申請送出中再按「申請刪除」：不開確認框、提示送出中（#449 審查建議 3 的測試缺口；改壞驗證：拿掉開頭檢查就會開確認框）
- ✔ 〔行為〕④ 改壞驗證：失敗那筆放回最前面、拿掉 limit 停止、拿掉 limit 標記，都會被抓到

### test-w337-transfer-time-1204.js

- ✔ 〔行為〕前提：行程時區真的不是臺灣（舊寫法會出紐約時間）
- ✔ 〔行為〕中文介面：寫臺灣時間 2026/12/04 00:05（UTC 16:05 加 8 小時、跨到隔天）
- ✔ 〔行為〕英文介面（store lang＝en）：寫 Dec 4, 2026, 00:05，一樣是臺灣時間
- ✔ 〔行為〕store 不是 en（zh、沒設定、亂值）都照中文寫
- ✔ 〔行為〕其他時間點：月初、正午、年底跨年都是 +8 小時
- ✔ 〔行為〕時間戳壞掉（沒有、0、字串亂碼）不丟錯、寫「—」
- ✔ 〔行為〕改壞驗證：視窗換回 new Date(D.at).toLocaleString()，中文、英文都抓得到

### test-w338-rid-year-1204.js

- ✔ 〔行為〕新產的編號帶四位年份：R-／D-年月日-四碼
- ✔ 〔行為〕跨年同月日、同四碼也不會一樣（W338 要修的撞號）
- ✔ 〔行為〕舊格式 R-／D-月日-四碼照認：清單、補送佇列、fixes.json 都接得到
- ✔ 〔行為〕格式不對的照樣不認：位數不對、四碼有 0 O 1 I L、前後多字、R／D 混用

### test-w340-game-retention-1204.js

- ✔ 〔行為〕privacy.html 中英文各兩處：棋譜最多 30 天、空間不夠最短 7 天，中英一致
- ✔ 〔行為〕設定頁隱私那句和英文翻譯：30 天、7 天，中文鍵兩邊一字不差
- ✔ 〔行為〕mqtt-prune.js：期限 30 天、下限 7 天；gDays 超出範圍拒絕，範圍內照算
- ✔ 〔行為〕改壞驗證：天數改掉、中英不一致、設定頁跟翻譯對不上、下限拿掉，都會被抓到

### test-w341-rcpt-slow-1204.js

- ✔ 〔行為〕逾時：照 W226 排進待送佇列、回 false，並記成「收件處回得慢」
- ✔ 〔行為〕斷線、收件處回 500：照舊說「還沒送出」，不算回得慢；之後送成功就從 FBQ_SLOW 拿掉
- ✔ 〔行為〕檢舉回條：slow 說「收件處回得慢」、不說「現在送不出去」；q、sent、lost 照舊
- ✔ 〔行為〕刪除申請回條：逾時排隊（fbqSlow）標題、內文改說還在確認；一般排隊照舊
- ✔ 〔行為〕英文字典翻得出新的四句
- ✔ 〔行為〕改壞驗證：拿掉逾時記號或拿掉記進 FBQ_SLOW，逾時那項就抓得到

### test-w343-review-lang-1204.js

- ✔ 〔行為〕⑦ 評分邀請帶 App 的語言（不照手機語言）
- ✔ 〔原始碼〕⑥ 檔頭照實寫兩平台各自的做法
- ✔ 〔行為〕⑧ xqCanShare 跟 xqShareApp 同一個判斷（原生分享也算）
- ✔ 〔原始碼〕⑧ 分享面板按鈕字樣看 xqCanShare，沒有這個函式才看 navigator.share
- ✔ 〔行為〕改壞驗證：xqCanShare 只看 navigator.share 就抓得到
- ✔ 〔行為〕改壞驗證：呼叫時不帶 lang 就抓得到

### test-w343-roster-share-1204.js

- ✔ 〔行為〕⑩ 客簿那句的 📤 換成文字，不會濾掉後缺字（中、英）
- ✔ 〔行為〕⑩ 走 DOM：📤 已經是 <img alt> 時，客簿照樣顯示「分享鈕」
- ✔ 〔行為〕改壞驗證：mfAlt 不換圖（直接讀 textContent）就抓得到
- ✔ 〔行為〕改壞驗證：拿掉換字就抓得到

### test-w344f-statmap-en-1204.js

- ✔ 〔行為〕① 英文：除了朱印「段」沒有中文，關鍵英文都在
- ✔ 〔行為〕② 繁中：原句不變
- ✔ 〔行為〕③ 英文段位名較長時字級縮小、不超過原本
- ✔ 〔行為〕④ 改壞驗證：jz2T 不翻，①抓得到中文

### test-w344h-xfer-en-1205.js

- ✔ 〔行為〕05b-save.js 換機確認視窗的句子還是這個樣子
- ✔ 〔行為〕英文：有棋譜、沒棋譜、單數都翻得出，時間原樣帶過，結果沒有中文

### test-w344i-gate-oldtag-1204.js

- ✔ 〔行為〕①直接呼叫 gate()：標籤綁到、雜湊一樣不擋；沒有標籤、沒記雜湊、記的跟 --old-aab 不一樣都擋
- ✔ 〔行為〕①沒有閘門重算（沒給 --old-aab）時不查標籤：那時閘門另有「沒有自己重算」那條擋，不重複報
- ✔ 〔行為〕①標籤的問題不能豁免：豁免檔就算寫了 AAB-DIFF 或其他代碼也蓋不掉（code 是 null）
- ✔ 〔行為〕②每個樣本都要抓到、有原因：第二、第三個樣本沒抓到或沒有原因都擋；第一個好、總結 ok 也騙不過
- ✔ 〔行為〕②沒有 samples、samples 是空的、樣本是 null 也擋（閘門重算一定會帶 samples）
- ✔ 〔行為〕②第一個樣本本身沒抓到時照舊報「沒抓到」那一條，不重複報

### test-w344k2-gate-pool-1205.js

- ✔ 〔行為〕① 閘門的上限跟 aab-diff.js 抽樣上限一樣
- ✔ 〔行為〕② 樣本數對的不擋：候選 9 抽 3、候選 2 全抽 2、候選 1 抽 1
- ✔ 〔行為〕③ 少抽、重複、沒寫 pool、pool 0、比 pool 多，都擋，而且說是哪一種

### test-w344k508-gate-1205.js

- ✔ 〔行為〕①沒有 AAB-DIFF 報告、只有閘門重算：標籤正確不擋；沒讀到標籤、雜湊不一樣照樣擋
- ✔ 〔行為〕③有 AAB-DIFF 報告、沒有閘門重算：「閘門沒有自己重算」那條要擋，而且不能過

### test-w344o-prune-cli-1205.js

- ✔ 〔行為〕① parseCli：帶值旗標漏值報錯，正常值照解
- ✔ 〔行為〕② judgeAll：--g-days 真的傳進 judge；--id 時不做轉移碼整組判斷
- ✔ 〔行為〕③ 直接執行：漏值在連線前結束

### test-w344q-batch-tk-addonly-1205.js

- ✔ 〔行為〕① tkAdded：只新增登記行才回傳新增的行
- ✔ 〔行為〕② build：testkinds.js 只新增登記行不標計分規則；有刪改、讀不到舊版照樣標；.github 照樣標

### test-w346-bhx-inv-close-1205.js

- ✔ 〔行為〕jStart 超過 12 秒才回來：進場時把看門機制重開的邀局卡收掉（.keep 的卡留著）
- ✔ 〔行為〕jStart 正常（12 秒內）回來：沒有多的卡，照常進場
- ✔ 〔行為〕改壞驗證：拿掉進場時收卡那一句，主情境要紅；對照組要綠

### test-w346-feedback-flush-lock-1205.js

- ✔ 〔行為〕① 兩個 flushFeedback 同時跑：大筆每一段只送到一次，跑完放開互斥
- ✔ 〔行為〕① 跑的期間又有人叫：第二個呼叫等同一輪，這一輪跑完再補跑一輪（中間新排進來的也送到）
- ✔ 〔行為〕② 沒有編號的舊紀錄：開始送之前就寫回編號，送到一半中斷也沿用同一個 F- 編號
- ✔ 〔行為〕② 兩輪補送重疊（沒有編號的舊紀錄）：送出去的段落都是同一個 F- 編號
- ✔ 〔行為〕③ 補送途中玩家手動送大筆：等待照手動的（約 8 秒），不被全域 FBS.flush 縮成 0.9 秒
- ✔ 〔行為〕③ 對照：補送自己送的大筆照舊只等約 0.9 秒
- ✔ 〔行為〕改壞驗證：拿掉 flushFeedback 互斥，① 那項要紅
- ✔ 〔行為〕改壞驗證：拿掉先寫回編號，② 那項要紅
- ✔ 〔行為〕改壞驗證：fbBeacon 改回看全域 FBS.flush，③ 那項要紅
- ✔ 〔行為〕改壞驗證：手動送的段落不記進 FBS.man，③ 那項要紅

### test-w347-android-review-share-1204.js

- ✔ 〔行為〕〔行為〕NATIVE_BRIDGE_JS 的 XQNative.share：轉給 XQShare 外掛；沒選 App＝AbortError；別的錯照丟；沒有外掛就 reject；has／plug 照舊
- ✔ 〔原始碼〕MainActivity：XQReview、XQShare 都在 super.onCreate 之前註冊
- ✔ 〔原始碼〕XQReviewPlugin：名稱 XQReview、方法 requestReview；自己的小視窗中英兩套、不誘導評分；先開 market:// 再退回網頁版商店；不用 Google 閉源函式庫
- ✔ 〔原始碼〕XQSharePlugin：名稱 XQShare；ACTION_SEND 純文字、系統分享表帶 IntentSender 回報選了哪個 App；只收本 App 的廣播；關掉沒選＝CANCELED
- ✔ 〔原始碼〕三個檔 LF、沒有控制字元

### test-w347-foss-hosts-1204.js

- ✔ 〔行為〕m.html 和 m/*.js 寫死的外部網域都在 foss-audit 的 HOSTS 分類過（不會在 CI 的完整 site/ 才紅）
- ✔ 〔行為〕商店頁兩個網域分類成「玩家按了才開」的外連，不是會自動連線的網路服務
- ✔ 〔行為〕改壞驗證：拿掉商店頁那條分類，第一項要抓得到 07rv-review.js 的兩個網域

### test-w347-review-share-1204.js

- ✔ 〔行為〕時機：贏棋第 2 次才問、等 2.5 秒、中途又走棋就不叫也不算；輸和不算；網頁版不叫
- ✔ 〔行為〕限頻：60 天內不再問、滾動一年最多 3 次
- ✔ 〔行為〕每日同題：當天自己解出來才算；看答案、補玩、重複記都不算
- ✔ 〔行為〕分享：iOS App Store／Android Google Play／網頁公開網址；原生→navigator.share→複製；取消就停
- ✔ 〔原始碼〕接線：m.html 載入順序、shareSheet 照平台、設定頁既有的分享鈕；沒有 CRLF／控制字元、字都在字集
- ✔ 〔行為〕改壞驗證：每一種改壞，對應的檢查都要抓到

### test-w347-variant-native-gap-1204.js

- ✔ 〔行為〕① 現在的封測小包、正式離線包變體，套上去會少評分、分享、帳號登入（W261 Android，12/05 加）三個外掛和 XQNative.share
- ✔ 〔行為〕② 變體照共用版補好就不擋；變體多註冊別的外掛也不擋
- ✔ 〔行為〕③ 共用版跟變體一樣（例如沒有新外掛的舊共用版）就不擋；讀不到檔當成什麼都沒有
- ✔ 〔行為〕④ main() 真的會用它擋：少了就停（結束代碼 2）、--allow-native-gap 才放行並記進 build-record
- ✔ 〔行為〕⑤ 改壞驗證：只比外掛、不比橋，或一律回傳空，上面都抓得到

### test-w349-roster-msg-1204.js

- ✔ 〔行為〕書頁約 130px 寬：列高夠放下整句，不再固定三列
- ✔ 〔行為〕書頁寬時列數少一點，最少兩列；回傳真正需要的列數（一頁的上限交給 paint）
- ✔ 〔行為〕英文介面照英文長度算（英文比中文長，列數不少於中文）
- ✔ 〔行為〕排頁 lay 照每則說明自己的列數換頁；paint 把列數限在一頁內、超過的標 cut
- ✔ 〔行為〕預驗量到的手機書頁（66×60px、73×65px）：放不下就截斷，點一下或按 Enter 看全文
- ✔ 〔行為〕改壞驗證：mfMsgRows 換回第一版（壓到一頁）就抓得到

### test-w350-askbot-1204.js

- ✔ 〔行為〕① 場景提示「這頁還有 N 件東西沒看過」不會變成問小帥的建議問題；小帥一般的話照收
- ✔ 〔行為〕② 截圖那兩句不再答成「李登輝」或不相干的條目；只湊到兩個字的條目（東西）也不採用
- ✔ 〔行為〕② 正常的問題照樣查得到：條目名直接查（李登輝是誰）、搜尋第一筆就是（黑洞是什麼）、問句裡含條目名（珍珠奶茶怎麼做）
- ✔ 〔行為〕改壞驗證：拿掉任一處修正，上面的測試都要抓到

### test-w353-offline-variant-1205.js

- ✔ 〔行為〕① MainActivity 跟共用建置鏈比沒有缺口：評分邀請、分享外掛都註冊、XQNative.share 也在
- ✔ 〔行為〕② 設定檔：名稱、來源、native 雜湊都跟實際一致；不再自帶 gradle.properties
- ✔ 〔行為〕③ index.html.patch：6 段、沒有 CR，第 4 段照 W324 之後的寫法（wvKey），提示照舊只在 iOS 自動跳
- ✔ 〔行為〕④ 改壞驗證：拿掉一行註冊或 XQNative.share，缺口抓得到

### test-w354-preload-sync-1207.js

- ✔ 〔行為〕① 倉庫的檔優先、其次 CDN 清單；第四格不動；對得上的不動
- ✔ 〔行為〕① 原本沒有指紋（空字串）的只補大小，跟守門「沒指紋就只比大小」一致
- ✔ 〔行為〕② 補正後重算 v、bytes、first0（跟 preload-list.js 同一套算法）；沒改就不動
- ✔ 〔行為〕③ --check 只檢查不寫、有落差回 1；兩邊都找不到的不刪不猜、回 1；讀不到清單回 2
- ✔ 〔行為〕④ 補正後用同一套規則逐筆再查，全部對得上（只剩兩邊都找不到的）
- ✔ 〔行為〕改壞驗證：補正只看 CDN、忽略倉庫的檔，④ 要抓得到

### test-w358-pad-grid-1207.js

- ✔ 〔行為〕中文、英文模式都找得到四顆鍵（只看格線位置，不看 aria-label）；落子鍵在 2／2 不會被當成方向鍵
- ✔ 〔行為〕同一格不是剛好一顆就當找不到（不亂猜）：缺鍵、重複都回 null
- ✔ 〔行為〕改壞驗證：照舊寫法用中文 aria-label 找，英文模式四顆都找不到——這正是 W358 要補的缺口
- ✔ 〔行為〕padMissing：四顆都在不丟錯；缺任何一顆就丟錯並列出缺哪幾顆
- ✔ 〔行為〕改壞驗證（真的改壞 check-3d.js 本身）：正本三個判斷都過；三種改壞各自被抓到
- ✔ 〔原始碼〕PAD_GRID 跟 App 實際的十字鍵位置一致（讀 park3d.js padUI 的 B(...) 呼叫；網頁版與 src 兩份都看）
- ✔ 〔原始碼〕check-3d.js 黑洞背面那段真的改用 padKeys、不再用中文 aria-label 找鍵，找不到任何一顆會明確報錯

### test-w361-duo-dodge-1208.js

- ✔ 〔行為〕mnqHit：重疊、貼太近、左右錯開、沒重疊
- ✔ 〔行為〕底部那條在 760ms 之後長高（更多玩法、英文換行），同桌對弈會再讓開
- ✔ 〔行為〕字型載入完再讓一次
- ✔ 〔行為〕沒有 ResizeObserver、沒有 document.fonts 也不會壞
- ✔ 〔行為〕頁面離開後 ResizeObserver 會斷開
- ✔ 〔行為〕改壞驗證：拿掉 ResizeObserver／fonts.ready、mnqHit 不留 6px，測試要抓到

### test-w361-en-place-1208.js

- ✔ 〔行為〕英文 Duo：上面讓不了就往右挪，不撞底部那排、不撞 Today's picks、不出畫面
- ✔ 〔行為〕沒壓到就不動；只往上就夠時照舊只往上（位移最小）
- ✔ 〔行為〕怎麼挪都不行時照舊只往上，不比以前差
- ✔ 〔行為〕mnqDodge 真的把左右位移套到 margin-left，並標 mnq-dg
- ✔ 〔行為〕改壞驗證：不看其他標籤、不看頁面邊界，測試要抓到

### test-w361-en-settle-1209.js

- ✔ 〔行為〕b：標籤本來就出頁面、左右又被擋住時，mnqPlace 退回的那一步也先拉回頁面（左緣 ≥ 2）、不壓底部那排
- ✔ 〔行為〕b：右邊出頁面也一樣拉回來；沒出頁面時 x0＝0，跟以前一樣
- ✔ 〔行為〕a＋b：冷啟 1.9 秒量到中間位置、之後標籤自己停到最後位置，450ms 後補量一次 → 兩個標籤都讓開、都在頁面內、互不重疊
- ✔ 〔行為〕改壞驗證：拿掉 450ms 補量、拿掉 x0，上面的情境要判失敗

### test-w365-cpu-bar-1208.js

- ✔ 〔行為〕字典裡「回棋鎮」的英文在 14 個字以內（字數估算，不是量版面）
- ✔ 〔行為〕字數估算的前提還在：英文窄螢幕 #back 最多 40% 寬、沒有另設字級
- ✔ 〔行為〕改壞驗證：#back 最大寬度改掉、或另設字級，前提檢查要抓到
- ✔ 〔行為〕快速對局從首頁進來，返回鈕仍寫「回棋鎮」（字典才翻得到）
- ✔ 〔行為〕改壞驗證：換回舊的長英文要被抓到
- ✔ 〔行為〕改壞驗證：字典裡出現兩筆「回棋鎮」要被抓到

### test-w365-say-bar-1208.js

- ✔ 〔行為〕泡泡壓在「更多玩法」上要移開（跨過楔子、同桌對弈），不壓任何標籤、不出畫面
- ✔ 〔行為〕原始碼：避開清單有 .hm-go-bar>button，而且只出現在 shwSayFit 一次
- ✔ 〔行為〕改壞驗證：拿掉 .hm-go-bar>button 或拿掉一層層往上跨，泡泡還壓著東西
- ✔ 〔行為〕沒壓到任何東西時，泡泡留在原位

### test-w367-settle-1209.js

- ✔ 〔行為〕慢的工作（真實 3 秒）settle 等得到，不會判成做不完
- ✔ 〔行為〕永遠做不完的工作，時限到了照樣丟「非同步工作一直做不完」
- ✔ 〔行為〕從原始碼組出來的 settle：tick 數超過 100000、時限沒到的工作等得到
- ✔ 〔行為〕改壞驗證：換回只數 tick 的舊版，第 150000 個 tick 才做完的工作會被判成做不完
- ✔ 〔行為〕改壞驗證：拿掉時限、只剩 tick 下限也一樣抓得到（時限那一段不能省）
- ✔ 〔行為〕時限已經到了，也要先等滿 100000 個 tick：第 50000 個 tick 才做完的工作等得到
- ✔ 〔行為〕改壞驗證：拿掉 tick 下限、只看時限，時限一到就放棄，會被抓到（tick 下限那一段不能省）

### test-w367c-base-guard-pipe-1209.js

- ✔ 〔行為〕①〔實跑〕base-guard 輸出接到讀得慢的管線，整份送完才結束，結束代碼照舊是 2
- ✔ 〔行為〕②〔原始碼〕檔尾呼叫 runGuard 之後不再呼叫 process.exit，成功、出錯兩條路都設 process.exitCode
- ✔ 〔行為〕③改壞驗證：結尾換回 process.exit，②的原始碼檢查要抓到

### test-w367c-verify-all-pipe-1209.js

- ✔ 〔行為〕①紀錄接到讀得慢的管線，整份送完才結束（含最後的總結行），結束代碼跟紀錄的結論一致
- ✔ 〔行為〕②〔原始碼〕整份紀錄寫出去之後，不再呼叫 process.exit（改設 process.exitCode）
- ✔ 〔行為〕③改壞驗證：換回 process.exit(r.code)，②的原始碼檢查要抓到

### test-w368-home-rec-bounty-1209.js

- ✔ 〔行為〕①今天的懸賞還有沒贏的：推「十州懸賞還有 N 局」、到 #/jianghu；贏過的不算；全贏完不推
- ✔ 〔行為〕②英文：📜 Bounties today: N
- ✔ 〔行為〕③懸賞程式還沒載入或丟錯：回 null，pick 照原本往下（小實驗）
- ✔ 〔行為〕④順序：下到一半的棋＞茶單＞懸賞＞小實驗；茶單喝完才推懸賞
- ✔ 〔行為〕⑤07sfz-bounty 真的有 btyToday／btyGet／btyL，懸賞每筆有 key（名字或欄位改掉時這裡會紅）
- ✔ 〔行為〕⑥改壞驗證：pick 拿掉 homeRecBty、或不看贏過的，①④要抓到
- ✔ 〔行為〕⑦ #/today 告示板：茶單後面貼「十州懸賞・還有 N 局」、點了去 #/jianghu；全贏、沒載入、出錯都不貼；英文用 btyL
- ✔ 〔行為〕⑧ 改壞驗證：tdHpNodes 不叫 tdHpBty、不看贏過的，⑦要抓到

### test-w504-cdn-gate-1216.js

- ✔ 〔行為〕① 部署前檢查：完整 stage 通過；缺檔、指紋不符、清單外多出、切塊少一塊、檔數太少、清單完整但檔案被清空，都擋下
- ✔ 〔行為〕② run() 整套：stage 被弄壞就停在上傳前（結束代碼 2、不呼叫 wrangler、收據記原因）；完整時照常上傳
- ✔ 〔行為〕③ --min-files 預設 4000、可以改；給的不是數字就停
- ✔ 〔行為〕④ 改壞驗證：缺檔、指紋、清單外、下限、上傳前呼叫各拿掉一處，都要被抓到

### test-w51-qqev-words-1128.js

- ✔ 〔原始碼〕攔路棋客畫面字串沒有「押」「賭」
- ✔ 〔原始碼〕新的「借」說法都在 07h-qqev.js，而且內建字典都有英文
- ✔ 〔行為〕兩個新句型實際跑得出英文（T 翻得出才翻、翻不出回 null）
- ✔ 〔行為〕改壞驗證：把「押走」放回去，檢查要抓得到

### test-w515-levels-1222.js

- ✔ 〔行為〕業4 以上的深度、候選數、失誤幅度寫死；業5 起跟重配前一樣
- ✔ 〔行為〕業1→業2→業3：漏看、貪吃逐級變少但還會犯，一步殺逐級看得更清楚，不會平白送車
- ✔ 〔行為〕改壞驗證：每一種都套得上、都抓得到

### test-w521-cdn-img-retry-1223.js

- ✔ 〔行為〕00-util：網頁版退回 CDN 的 <img> 先帶 crossorigin
- ✔ 〔行為〕00-util：網頁版退回 CDN 的 SVG <image> 也先帶 crossorigin
- ✔ 〔行為〕00-util：CDN 那次也失敗，隔一陣子再要、有上限
- ✔ 〔行為〕00-util：重試前圖已經拿掉、換別張、或已經載好，就不動它；新網址的次數重新算
- ✔ 〔行為〕00-util：原生 App 照舊——不帶 crossorigin、不重試
- ✔ 〔行為〕改壞驗證：各改回去一處，上面的檢查要抓得到

### test-w521-sw-cdndown-1223.js

- ✔ 〔行為〕一張圖 CDN 503一次：那張補得回來、存進快取；別張圖不受影響
- ✔ 〔行為〕一張圖 CDN 斷線一次：那張補得回來、存進快取；別張圖不受影響
- ✔ 〔行為〕一張圖 CDN 10 秒沒回應一次：那張補得回來、存進快取；別張圖不受影響
- ✔ 〔行為〕一張圖 CDN 傳到一半斷掉一次：那張補得回來、存進快取；別張圖不受影響
- ✔ 〔行為〕逾時的那張還在等的時候，別張圖不用跟著等
- ✔ 〔行為〕同一個檔一直逾時、GitHub 有：2 分鐘內直接用 GitHub，過後才再問 CDN
- ✔ 〔行為〕CDN 明確 404：照舊只問一次、改抓 GitHub；不探測、不影響別的檔
- ✔ 〔行為〕CDN 整個掛掉（不回應、斷線、503）：一批圖最多等一次逾時加一次探測，之後不再每張等；GitHub 有的檔立刻拿到
- ✔ 〔行為〕CDN 掛了 20 秒後恢復：下一張圖探測到就恢復，不用等滿 2 分鐘
- ✔ 〔行為〕瞬間斷線不到 1 秒、整頁 12 張圖一起失敗：全部補得回來，探測只有一輪
- ✔ 〔行為〕離線：存過的圖和清單照用快取；沒存過的跟以前一樣拿不到（不會回空白圖、不會卡住）
- ✔ 〔行為〕CDN 剛斷過：預先下載、比賽對局、特級大師對局也不會被擋 2 分鐘
- ✔ 〔行為〕切塊的大檔傳到一半壞掉：再要一次改走 GitHub，別的檔照舊走 CDN
- ✔ 〔行為〕畫面自己取消的請求不算 CDN 失敗
- ✔ 〔行為〕照舊：分段請求、停權名單不碰 CDN；安裝時 CDN 全掛也裝得完，快取名稱不變
- ✔ 〔行為〕探測的小檔有回應、其他檔全部卡住：三個不同的檔逾時就當 CDN 不通，恢復後真的拿得到檔才解除
- ✔ 〔行為〕探測還沒結果的空窗：新請求先走 GitHub，不等滿逾時
- ✔ 〔行為〕幾個檔逾時、別的檔照樣收得完：不當成 CDN 不通
- ✔ 〔行為〕切塊的大檔讀到一半取消：不算 CDN 失敗，這個檔也不被記
- ✔ 〔行為〕改壞驗證：各改壞一處，上面的檢查要抓得到

### test-w54-widget-privacy-1129.js

- ✔ 〔行為〕① 小工具有自己的隱私清單：不追蹤、不收資料
- ✔ 〔行為〕② 小工具用到的 Required Reason API 都有申報
- ✔ 〔行為〕③ add-widget-target.rb 把清單複製過去，並放進小工具 target 的資源

### test-w55-voice-deny-1130.js

- ✔ 〔行為〕① 各種錯誤的提示：說清楚可以直接點棋盤，不丟原始錯誤碼
- ✔ 〔行為〕② 出錯後收起提示、放掉 VC_REC，不重試；再按一次 🎤 可以重新開始
- ✔ 〔行為〕③ 每一句聲控提示在英文字典都有翻譯

### test-w63-duo-safe-1202.js

- ✔ 〔行為〕寬版對局頁左右內距＝12px＋安全區（Duo 內螢幕右邊讓出時間、Wi-Fi；iPad 安全區 0 不變）
- ✔ 〔行為〕改壞驗證：寫死 12px、只加右邊、拿掉 12px，都抓得到

### test-w66-cdn-recheck-1126.js

- ✔ 〔行為〕CDN 偶發連不上：全部問完後低並行再問一輪；重問連上算有、拿到 404 算 ✘、還是連不上照樣 △；CDN 全斷仍是結束代碼 3
- ✔ 〔行為〕改壞驗證：拿掉重問、連不上當成有、連不上當成沒有、重問全開 6 個並行、CDN 全斷也全部重問、部分斷也提早結束（W66b），檢查一定抓得到
- ✔ 〔原始碼〕主流程用 askCdn 問 CDN（同一個金絲雀探測檔排在同一個佇列）、報告寫進 cdnRecheck；LF、沒有控制字元

### test-w66d-cdn-giveup-1202.js

- ✔ 〔行為〕W66d：並行晚到的 200 要等、連續會歸零、全部 5xx 也提早停、拿到過 404 不提早停；manifest 讀得到時提早停也只會是結束代碼 4
- ✔ 〔行為〕改壞驗證：每一處改動拿掉，上面一定抓得到
- ✔ 〔原始碼〕LF、沒有控制字元

### test-w69-fail-detail-1205.js

- ✔ 〔行為〕一般 not ok：取 error（引號還原），沒有 error 用 message
- ✔ 〔行為〕多行 |- 區塊逐行取、空行不算；超過行數只留前 maxLines 行、每行超過 maxChars 加 …
- ✔ 〔行為〕同名兩項照順序各配一段；TODO（預期失敗）不列出
- ✔ 〔行為〕因子測試沒過而失敗：不印「N subtest failed」，子測試名稱不算行數，差異完整露出
- ✔ 〔行為〕控制字元換成 �（Tab 保留）；反引號包住的字串還原
- ✔ 〔行為〕真的 node --test 跑一支故意失敗的檔：名稱、斷言訊息、子測試差異都取得到
- ✔ 〔行為〕改壞驗證：控制字元替換、反引號還原、子測試不印「N subtest failed」各自拿掉，都要被抓到

### test-w69-fail-detail-2c-1205.js

- ✔ 〔行為〕① C1 控制字元（例如 0x9B，終端機當 CSI）換成 �
- ✔ 〔行為〕② 跳脫還原：單引號、雙引號 JSON.parse 失敗、含反斜線的反引號；沒有反斜線的反引號照原樣
- ✔ 〔行為〕③ 30 個子測試沒過：最多 maxLines＋10 行（預設 5＋10＝15）；maxLines 改 3 就是 13
- ✔ 〔行為〕改壞驗證：每一段新程式各自拿掉，對應的例子要對不上；對照組（原檔）全對

### test-w69-runtests-gitignore-1203.js

- ✔ 〔行為〕① git 倉庫裡：被 .gitignore 忽略的檔不複製，追蹤中的和沒被忽略的新檔照常複製
- ✔ 〔行為〕② 不在 git 倉庫裡（公開副本）：照原本全複製
- ✔ 〔行為〕③ 改壞驗證：拿掉 filter 後①要抓得到被忽略的檔被複製

### test-w70-pzoom-lift-1128.js

- ✔ 〔行為〕沒蓋到任何格點：照舊貼底 8px
- ✔ 〔行為〕W70 的情況：右下有一個格點（約 374,687）→ 往上讓到不蓋住
- ✔ 〔行為〕右邊一整排都有格點：挑蓋到最少的，不會跑出畫面上方
- ✔ 〔行為〕畫面太矮放不下：照舊貼底
- ✔ 〔原始碼〕巨盤才接上、每 400ms 重算、場景關掉就停
- ✔ 〔行為〕改壞驗證：p3PzLift 一律回 8（不讓開），W70 的格點又會被蓋住
- ✔ 〔原始碼〕黑洞滿版（07bh bhx-full）的 !important 改讀 --pz-lift，不再寫死 8px（W70 第一版就是被它蓋掉）
- ✔ 〔行為〕黑洞滿版底下多了安全區 ex：用 H−ex 算，實際位置（b＋ex）不蓋格點

### test-w71e-maze-1203.js

- ✔ 〔行為〕② 丟回原箱再開＝同一種；先開別的箱子＝還沒給過的那種；三種各一、總數不變
- ✔ 〔行為〕② 沒被扣過時照開箱順序給（跟原本一樣）；換一輪（jhMzNew）重新記
- ✔ 〔行為〕④ 整合：起點一步一步走到糧袋前 → 跳上踏板 → 跳回來 → 走到石門下 → 碰石門開殘局
- ✔ 〔行為〕⑤ 暗匪暈倒被推開：位置和畫面座標（fx、fy）一起直接放到，下一幀不會滑過中間的格子

### test-w78-ipad-resume-1210.js

- ✔ 〔行為〕W78 iOS App：載入 07x 後 viewport 最大倍數固定在 1，原本的設定都還在，只寫一次；再呼叫不重複加
- ✔ 〔行為〕W78 iOS App：「還原大小」、回首頁那條救援跑完，最大倍數還是鎖著，不會被換掉
- ✔ 〔行為〕W78 網頁版、Android 不動 viewport：網頁的「還原大小」照舊暫時加 maximum-scale 再換回
- ✔ 〔行為〕W78 找不到 viewport、getPlatform 丟錯都不會讓 07x 載入失敗
- ✔ 〔行為〕W78 改壞驗證：拿掉載入時那一行呼叫，iOS App 的 viewport 就不會鎖
- ✔ 〔行為〕W78 vw 卡在 490：切回來就把樣式表（含 @media 裡面）、行內樣式換成 lvw／lvh／lvmin，dvw 不動；讀不到的樣式表跳過；通知版面重排一次
- ✔ 〔行為〕W78 換過之後才加進來的樣式、元件，還有改寫內容的 <style> 也會換
- ✔ 〔行為〕W78 沒卡住、網頁版、Android、iOS 太舊沒有 lvw：樣式一個字都不動；視窗變大小時才卡住也修得到
- ✔ 〔行為〕W78 改壞驗證：拿掉切回來時的檢查，樣式就不會換
- ✔ 〔原始碼〕W78 黑洞全螢幕平面棋盤的「3D 場景」鈕：m.css 墊的深色底（::before）收起來，留原本的亮底深字

### test-w86-bank-build-1202.js

- ✔ 〔行為〕W86c：原題庫 10 題帳差 0.5 分的（含 s15～17、gm16418、gm10529、s57 gm6960@46）都不再合出題條件
- ✔ 〔行為〕W86c：正好 1 分（吃、不吃）照出；0.5 分、0 分不出；其他條件照舊（吃不到、帳裡有將軍、超過 4 步不出）
- ✔ 〔原始碼〕W86c：出題迴圈用 fit 篩，而且在問引擎之前

### test-w86-bank-rounds-1202.js

- ✔ 〔行為〕W86b：一年每天每一級，三題要玩家排的步互不相同、三題前 4 步不會全部一樣、整題不重複
- ✔ 〔行為〕W86b 改壞驗證：拿掉 jhFgFar 那一層，初級就會出現要排的步重複、三題前 4 步全部一樣
- ✔ 〔行為〕W86b：初級 10 種題一年裡每種都出得到（沒有為了不重複把題目餓死）
- ✔ 〔行為〕W86b：候選很少時照樣出得了題，不會卡死或出空
- ✔ 〔行為〕W86c：題庫 60 題的兌換帳淨得失都至少 1 分，而且都有引擎紀錄；原 s57（gm6960@46）不在

### test-w87-mazeprize-1204.js

- ✔ 〔行為〕表：24 張都在、檔名跟開發者清單逐字一致、每張對到存在的派與層，而且進了那一層的寶箱（名稱一致）
- ✔ 〔行為〕寶箱：每一層 rew 沒有重複種類、箱子數 ≥ 獎勵種數；照開箱順序開完全部箱子，每一項都拿得到（三十層全查）
- ✔ 〔行為〕補過箱子的層（飛相第三層、起馬第二三層）：新箱子在原本的空地上、從起點走得到（照驛門單向、水坑的 canMove），全部箱子都走得到
- ✔ 〔行為〕存檔：舊存檔沒有新種類讀成 0、不報錯；拿到後 jhMzSave 存得下、原本的門派貢獻照算，珍藏頁算拿過
- ✔ 〔行為〕圖載不到：同源 404 先等 00-util 改抓 CDN 那一次，CDN 也失敗才拿掉圖、只留文字；開關 JH_MZ_PRIZE_CDN 關掉就不出圖
- ✔ 〔行為〕地底珍藏頁：拿過的顯示圖和名稱、沒拿過的只顯示「？」和在哪一派第幾層；收集數、外觀之後開放換上；英文版也有
- ✔ 〔混合〕掛鉤：開箱訊息帶小圖（jhMzPrizePic）、走完浮層列出這一趟拿到的圖和入口（jhMzPrizeFin）；選層視窗多一顆入口
- ✔ 〔原始碼〕m.html 在 07sfz-bounty.js 後面 include；檔案只用 LF、沒有控制字元、沒有 // 註解；全域名稱都是 JH_MZ_PRIZE／jhMzPrize 開頭
- ✔ 〔行為〕改壞驗證：外觀補不進原位、某層少一個箱子、圖一失敗就拿掉、onerror 直接 replaceWith、沒拿過也出圖，都抓得到（對照組不報錯）

### test-w89-mentor-1124.js

- ✔ 〔行為〕十派掌門都有四組台詞（好、慢、錯、整盤），中英都有、英文沒有中文字
- ✔ 〔行為〕輸棋不嘲諷：錯、慢的台詞不罵人，錯著那句都帶回「看這步」
- ✔ 〔行為〕評等分組：妙著、正著＝好；穩著、緩著＝慢；失著、敗著＝錯；全盤＝整盤；其他不講
- ✔ 〔行為〕主修哪派就是哪派掌門講，帶入那一步的棋譜；沒拜師換隨行夥伴
- ✔ 〔行為〕英文介面：英文台詞、英文名字；整盤稱讚不留 {mv} 空殼
- ✔ 〔原始碼〕接線：m.html 在 07z9-school 之後引入；檢討頁關鍵步放對話卡；沒有明顯錯著的提示改由掌門誇

### test-w89-reader-else-1202.js

- ✔ 〔行為〕一般步寫書評，不留上一步的舊說明；有沒有掌門卡片都一樣
- ✔ 〔行為〕關鍵步：寫關鍵步說明，掌門卡片拿到評等和著法
- ✔ 〔行為〕改壞驗證：把掌門那一行放回 if／else 中間，一般步就不寫書評

### test-w90-bounty-1202.js

- ✔ 〔行為〕照日期決定：同一天算兩次、兩台裝置一樣；連續 60 天每天 1～2 個、兩個時不同派也不同種；跨日會換
- ✔ 〔行為〕跟常遇春當天擺陣的那一派錯開（真的 sfzCySid，400 天）
- ✔ 〔行為〕讓子盤面合法（真的 core.js）：開局擺好只少一子、雙方將帥都在、紅方有棋可走、沒被將；戰書少掌門的子、雲遊棋客少玩家的子
- ✔ 〔行為〕一天一次修為：同一天同一個懸賞贏兩次只給一次（鍵含日期）；隔天的懸賞可以再拿；同一天兩個懸賞各給一次
- ✔ 〔行為〕輸、和、中途離開（接著下原本那一盤）、一般掌門盤、偽造別派的懸賞都不給修為
- ✔ 〔行為〕讓子盤不動掌門強度（zm.adj 還原成開局前）；一般掌門盤照舊調強度；戰績照記
- ✔ 〔行為〕懸賞盤不算第一勝（開發者 12/02 選單）：懸賞盤贏了不給、也不記帳號第一勝 +30；之後一般掌門盤贏照樣拿到 +30
- ✔ 〔行為〕再下一盤：今天的懸賞照樣讓子、zmCur 補回 bty；換了日子就照一般掌門盤
- ✔ 〔行為〕山門小卡：有懸賞的派才有那一段、按鈕有旁白名稱、按了走 jStart；拿過變「再下一盤」；沒隊伍不給按；英文模式整段英文
- ✔ 〔原始碼〕接線：m.html 在 07sfz-secret2 後面 include；存檔鍵補進 JOURNEY_KEYS／JK；07z9b、07z9-school、05b 沒改；名稱都是 bty 開頭、別的模組沒有同名；沒有 // 註解、CRLF、控制字元
- ✔ 〔行為〕改壞驗證：挑選改成固定、不避開常遇春、修為不去重、輸了也給、盤面少了將、強度沒還原，都抓得到

### test-w91c-aab-followup-1203.js

- ✔ 〔行為〕②金絲雀：每種抽頭、中、尾三個樣本（候選不到三個就全抽），樣本逐筆記在 samples；沒放行參數時每個都抓到
- ✔ 〔行為〕②金絲雀：窄的放行參數只蓋到中間或最後那個樣本，也要判失靈（原本只抽排序第一的，會照樣過）；改壞驗證：改回只抽一個就過
- ✔ 〔行為〕①標籤說明解析：CI 的「安裝包 SHA-256：」和手補的「AAB SHA-256 」都認；沒有、兩個不同、大寫、65 碼都讀不到
- ✔ 〔行為〕①readOldTag：只認 origin 上的附註標籤（本機同名標籤改過也不信）；輕量標籤、沒有標籤、標籤沒記雜湊都讀不到；oldTagProblem 對不上就擋
- ✔ 〔行為〕①③端到端：標籤記的雜湊＝--old-aab 才過，收據逐筆列放行的檔、有差異的檔、金絲雀樣本、綁到的標籤；標籤記別的雜湊、沒記、沒有標籤都不能送審
- ✔ 〔行為〕③沒通過時被擋下的檔逐筆印出：四個紅項（閘門訊息只列前三個）每個都有自己一行，沒確認的黃項也逐筆印確認碼
- ✔ 〔行為〕④maze-puzzles：出處帶 src.part（原始資料沒有 part 的不寫）；寫出來的題庫 --check 逐字相同、結束代碼 0；改壞驗證：拿掉 part 就沒有
- ✔ 〔行為〕④maze-puzzles --check：沒被選到的候選題缺引擎紀錄也要報錯、結束代碼 1、列出題號（原本默默跳過、照樣說「一樣」）；改壞驗證：改回跳過就回 0

### test-w92-oldwv-fallback-1124.js

- ✔ 〔行為〕原生 App、沒有跨來源隔離：設 XQ_ENG_FALLBACK；說明視窗寫挑戰電腦先改用備用的簡易棋手（棋力比較弱），完整棋力、擂台、分析與提示要更新後才能用
- ✔ 〔行為〕隔離正常的原生 App、網頁版：不設 XQ_ENG_FALLBACK（照舊用 Pikafish）
- ✔ 〔原始碼〕local.js：輪到電腦時，沒有多執行緒就跟棋子數超過一樣改請 Magellan（varMove）；算不出來時說備用棋手算不出、接平台各自的更新說明（iOS 不提 Play 商店）

### test-w93-oldwv-page-1129.js

- ✔ 〔行為〕Android 原廠 WebView Chrome 53：顯示「更新 Android System WebView」，不放沒用的修復鈕，版面撐滿寬度
- ✔ 〔行為〕Android Chrome 79 也算太舊；Chrome 80、119 照舊顯示「畫面沒有載入成功」和修復鈕
- ✔ 〔行為〕不是 Android（電腦、iPhone）就算版本舊也照舊顯示修復鈕；英文系統的提示是英文
- ✔ 〔原始碼〕安全網那段只用舊瀏覽器看得懂的寫法（沒有箭頭函式、const、let、樣板字串、?.、??）
- ✔ 〔行為〕改壞驗證：拿掉舊 WebView 那個判斷，Chrome 53 會回到沒用的修復鈕（要被上面抓到）

### test-w98-rank-1202.js

- ✔ 〔行為〕總帳：多層加總、只有第一層 jhMaze 的舊存檔照算、走完一趟加進累計（含用提示從身上扣掉的）
- ✔ 〔行為〕舊存檔第一次載入：累計＝現有餘額、一次升到最高那一階、只吐一次；沒拜師不升，拜師後補升
- ✔ 〔行為〕門檻：差 1 點不升、剛好升；升了以後花掉貢獻不降
- ✔ 〔行為〕10 派 × 2 句掌門指點都有中英文；跟有迷宮貢獻的十派一一對上
- ✔ 〔行為〕顯示與接線：小卡那一段（中英文、旁白名稱）、jhKickHTML／jhKickBind／jhMzSave／jhMzUseHint／cxTitles 只包一次、存檔鍵跟旅程走
- ✔ 〔原始碼〕07z9r-rank.js：LF、沒有控制字元、沒有 // 註解；m.html 排在所有 07z9m-*.js 和 07sfz-secret2.js 之後
- ✔ 〔行為〕改壞驗證：每一種改壞都讓對應的檢查失敗；沒改壞的對照組都通過

### test-w98b-vault-1205.js

- ✔ 〔行為〕1. 貢獻不夠不能解鎖或換名帖；夠了扣款正確（跨層扣、總帳 spent 跟著多）；花掉以後升階不降
- ✔ 〔行為〕2. 換上配色後讀得到（boardTheme、外觀頁 BOARD_THEMES、vtUse 一致）；沒解鎖不能換
- ✔ 〔行為〕3. 名帖不能指定自己那派；遞上後印記記一次、名帖消耗；重複拜訪不重複給印記、換一句
- ✔ 〔行為〕4. 10 派 × 2 句客座指點都有中英文、不跟升階指點重複；十派配色都有、色碼合法
- ✔ 〔混合〕5. 現有開放入口沒被鎖：載入前後同一個函式；沒有名帖時掌門小卡原本那一段照樣在；按鈕都有 aria-label
- ✔ 〔混合〕07z9s-vault.js：LF、沒有控制字元、沒有 // 註解、函式都用 vt 字首；m.html 排在 07z9r-rank.js 之後；收藏品櫃照 W87 第三層 10 件
- ✔ 〔行為〕6. 改壞驗證：每一種改壞都讓對應的檢查失敗；沒改壞的對照組都通過

### test-watch-view-newgame-1218.js

- ✔ 〔行為〕往回看第 2 步時換了一盤：回到看最新；同一盤新的一步進來，往回看的位置照留
- ✔ 〔行為〕改壞驗證：拿掉換盤重設那一句，新局還停在第 2 步

### test-watcher-sway-1115.js

- ✔ 〔原始碼〕找得到圍觀者每格動作那一段
- ✔ 〔原始碼〕圍觀的人待機時身體不左右晃（腰帶才不會一直轉），改成頭微微歪
- ✔ 〔原始碼〕其他待機動作照舊：身體上下起伏、頭點頭轉頭、被將軍時舉手前傾

### test-weather-align-1116.js

- ✔ 〔行為〕〔行為〕雲河的地方（船艙渡口、船艙驛站、航線圖、甲板）跟首頁同一個地區
- ✔ 〔行為〕〔行為〕別朝自己的渡口照舊用自己的地區
- ✔ 〔行為〕〔行為〕11/16 開發者「只有星槎沒有歲月都是固定顏色」（選單「只有星槎固定」）：星槎頁、甲板標 fix，不下雨雪；船艙照首頁天氣

### test-web-login-1223.js

- ✔ 〔行為〕a：登入鈕畫出來就先載 Apple 元件；按下的同一個手勢內開視窗，Worker 收到的是 nonce 原文
- ✔ 〔行為〕a：nonce 每次登入換一組，第二次按也在手勢內
- ✔ 〔行為〕b：取消、被擋、關掉、其他失敗各講各的；又按一次時前一個視窗不出聲；都不呼叫 /v1/login
- ✔ 〔行為〕b：元件載不到寫連不上 Apple，下一次會重新載；還沒載好就按＝整頁轉去登入
- ✔ 〔行為〕b／e：沒網路、內建瀏覽器、預覽站：各自說明，不載元件、不轉頁
- ✔ 〔行為〕c：Google 整頁轉到官方登入頁，參數跟 Android 同一條路；原始 nonce 只留在 sessionStorage
- ✔ 〔行為〕c：轉回來 state 對得上才登入，用完就刪；對不上、過期、沒有紀錄都不送
- ✔ 〔行為〕d：00-util.js 最先收走網址裡的憑證，網址換回登入前那一頁；一般網址不動
- ✔ 〔行為〕e：原生 App 照舊走外掛：不載元件、不轉頁，三種失敗代碼的提示不變
- ✔ 〔行為〕e：Google 品牌樣式只加在網頁版，原生的鈕不變
- ✔ 〔行為〕f：提示碰到按鈕就移到最近的空處，沒碰到就不動
- ✔ 〔行為〕英文：這次新增的每一句都有翻譯

### test-web-seo-1210.js

- ✔ 〔混合〕網頁標題、說明、分享預覽：各一份、互相一致、圖真的在而且尺寸對
- ✔ 〔混合〕README：級數、課數、商店連結跟程式與資料一致（查 build-site.js 產生的；根目錄那份兩道發布守門都不收，不在這裡查）
- ✔ 〔行為〕〔行為〕改壞驗證：每一種都要抓到

### test-web-store-first-1210.js

- ✔ 〔行為〕① 07rv：照平台給商店、UTM、App Store 活動連結、原生不出
- ✔ 〔行為〕①b 網頁版分享：手機給自己這種手機的商店頁（app_share），電腦照舊給網頁
- ✔ 〔行為〕② 02-shell installGuide：手機網頁自動問先推商店，加到主畫面退成次要
- ✔ 〔行為〕③ 接線：首頁大卡、重看每日成績、對弈結算、XQ_SHARED、英文字典
- ✔ 〔行為〕④ 改壞驗證：每一種改壞，對應的檢查都要抓到；對照組全過

### test-wheel-3d.js

- ✔ 〔行為〕預設維持平面；選過會記住（存檔鍵 whlView）；跟星門圍城的 gsvView、舊版塔防的 bhtdView 互不影響
- ✔ 〔行為〕「👁」點一下換下一種（全局俯視 → 臨陣斜角 → 純淨平面）、小選單可以直接選；兩種 3D 之間只換鏡頭，回平面把 3D 整個拆掉
- ✔ 〔混合〕整場只有一個 3D 實例：開 3D 時先把對局頁那個收掉；之後重畫、換盤、換視角、再開一場都不再建；3D 開著時 whl3dOn＝true（對局頁的 parkDraw 不建新的）
- ✔ 〔行為〕換盤：park3d 拿到的是新那一盤的局面，ex.bkey 換成那一盤的（同一盤重畫不變）；被吃子、開局照那一盤算；選取不帶過去
- ✔ 〔混合〕park3d 換盤直接擺好：bkey 變了＝不拿上一盤比對（prevB 清掉 → 整盤重擺，不會把碰巧對得上的子當成走過去）、進行中的動畫當場收尾、拖到一半的子放下；第一次給 bkey、同一盤都不動
- ✔ 〔行為〕哪一張完整、哪兩張簡化：目前這盤交給 park3d（完整角色），另外兩盤照盤號一左一右交給簡化棋盤；換盤後跟著換；兩盤的舊存檔只有一張簡化
- ✔ 〔行為〕簡化棋盤的棋子跟那一盤的局面一致：每顆子一塊圓牌，位置照同一套格子、紅黑用不同的圖集格；局面變了才重填
- ✔ 〔行為〕簡化棋盤上的狀態跟縮圖同一份：輪到我／思考中／已走／勝敗和、最嚴重的危險角標、封招；鈕上寫盤號，點了換到那一盤
- ✔ 〔行為〕三張盤的擺位：兩張簡化棋盤各縮成 .47 倍，並排在主盤遠端（星樞那一側）後面，左右對稱、外緣跟主盤同寬、彼此不疊、不壓到主盤；盤面同高
- ✔ 〔行為〕3D 區上面留多少給簡化棋盤：至少 16；高的螢幕整張露出來，矮的螢幕主盤優先（至少 86% 寬或 80% 高），剩下的露一截；只有一盤時不留
- ✔ 〔行為〕點簡化棋盤：點在它的投影四邊形裡＝那一盤；點在主盤（外擴一成）裡不算，免得跟選子搶；都不是＝-1
- ✔ 〔行為〕鏡頭飛到簡化棋盤：起點是原本的鏡頭、終點看著那張盤的中心而且拉近到它的倍數（看起來跟主盤一樣大）；中間平順
- ✔ 〔行為〕換盤（點縮圖、「先救」、自動跳盤、點簡化棋盤都走 whlGo）在 3D：鏡頭先飛、飛到了才換內容；飛的時候不收點擊；park3d 還在播走子動畫就先等；飛太久直接換
- ✔ 〔行為〕直接點旁邊那張簡化棋盤（不是拖曳）＝換到那一盤；拖著轉視角、點在主盤上、平面視角都不會
- ✔ 〔行為〕3D 不能用時退回平面：裝置建不出來、載入失敗、20 秒沒好，都把視角存回平面、講一聲、平面棋盤照樣能下，不卡住
- ✔ 〔行為〕簡化棋盤的資源帳：自己建的只有 6 個（圖集、圓牌材質、框線幾何、框線材質、兩盤各一個圓牌幾何）；拆掉時全部 dispose、場景回到原樣、掛勾解除；借主盤的幾何和材質不能 dispose
- ✔ 〔行為〕離開車輪戰（✕、整場結束按離開）：3D 實例 destroy 一次、簡化棋盤拆乾淨、記號層和選單移除、過場標記拿掉、whl3dOn＝false；底下是對局頁就叫它重畫；星門圍城的視角不受影響
- ✔ 〔行為〕離開的幾種情況：換頁（hashchange）造成的不叫對局頁重畫；底下不是對局頁不叫；這一場沒開過 3D 不叫；在場內回平面不叫（還在車輪戰裡）
- ✔ 〔混合〕3D 盤上記號重用星門圍城那一套：可點的目標補上 tg、星門拆成貼地圈＋直立「門 N」、侵／陣是直立徽章（11/16 取消陣眼子：盤上沒有「眼」記號）；貼地矩陣用車輪戰自己的座標（bhtdGnd 第四個參數）
- ✔ 〔行為〕跳字在 3D 上對位：有格子的放在那一格的螢幕位置，沒格子的（扣血、招名）放在 3D 區上方或下方；平面照舊放在平面棋盤裡
- ✔ 〔原始碼〕版面：3D 開著時平面主棋盤收起來、3D 區填滿中間（park3d 照它的高度排）；三張縮圖縮成一排小膠囊但盤號、狀態、危險角標都留著；黑洞自由鏡頭的鈕收起來；記號層在車輪戰這一層裡
- ✔ 〔原始碼〕park3d 只有新增：draw 的 ex.bkey、setTdPad、busy 都是新的；原本交出去的介面開頭不變；簡化棋盤用的是現成的 fxApi（場景、鏡頭、主盤網格、繪製掛勾），不在 park3d 裡
- ✔ 〔原始碼〕英文字典補了這次的提示；視角名稱、專注模式那句沿用原本的
- ✔ 〔原始碼〕頂欄：三顆鈕不被擠扁（視角鈕的字不會被設定鈕蓋住）；螢幕太窄時視角鈕只留圖示，把位置讓給「第 N 輪」

### test-wheel.js

- ✔ 〔行為〕三盤固定短中局：開局合法（沒人被將、不照面、紅方有步）、援軍門開局能落、子數不超過標準；只有一波；不出現在星門圍城選關；開局三盤都沒有危險
- ✔ 〔行為〕11/16 取消陣眼子：WHL.EYE／WHL.eyeOf 拿掉；七位開局各盤都沒有陣眼子（B.eye 不存在、seal 一直 -1）；move 回傳沒有 eye
- ✔ 〔行為〕共用靈力不疊加：兩盤都走完一輪只回一次（+6），GSV 每盤結算不再各回 4；擒子回靈兩盤合計受同一個收入上限 10
- ✔ 〔行為〕一輪最多一招、招式只作用在目前這盤；冷卻與每局次數全場共用
- ✔ 〔行為〕11/16 取消陣眼子：俥（原本齊轍的陣眼）被吃不封招、不動共用靈力；各盤血量獨立；改版前的舊盤（seal 有值）照樣封一輪就解
- ✔ 〔行為〕總輪與本盤回合：每盤每輪一個主要行動；入侵、波次照本盤回合；沒操作的盤不會自己走、也不排引擎
- ✔ 〔行為〕引擎佇列：每盤最多一個工作、一次只算一盤；結果交給 GSV.pick
- ✔ 〔行為〕引擎佇列：重開、盤面被改過的舊結果丟掉；逾時、出錯、沒有引擎都有合法退路，不會卡在思考中
- ✔ 〔行為〕兩盤皆勝才過關；need 可設定（三盤拿兩勝）；判定後全場停住
- ✔ 〔行為〕整場結算一次：同一場第二次不重算、不重領；試玩不給星塵、修為、定軌力
- ✔ 〔行為〕存檔接續：存成 JSON 再讀回來接著下，跟一直沒存的那份完全一樣；讀回來時輪星樞的盤會重新排進引擎
- ✔ 〔行為〕三盤輪轉：三盤都走過、星樞都回完才換輪；下完的盤跳過不再輪到（不能走、不排引擎、自動跳盤不去）
- ✔ 〔行為〕三盤拿兩勝：任兩盤贏＝馬上過關、任兩盤輸＝馬上未過關（第三盤不用下完）；一勝一敗看第三盤
- ✔ 〔行為〕和局規則（我訂的）：和局那盤不算勝也不算敗；還可能拿到兩勝就繼續，不可能了（一敗一和、兩和）馬上未過關
- ✔ 〔行為〕危險預警・將與危：被將軍；已預告的入侵就會歸零（sure）、加上星樞最痛的一步才歸零（可能）；差 1 點血就不算
- ✔ 〔行為〕危險預警・侵、門：入侵卒預告後才算、盾吸光不算；援軍這回合結束落下才標（11/16 取消陣眼子：「眼」拿掉，星樞吃得到俥也不標）
- ✔ 〔行為〕自動跳盤先去有立即危險的盤；「先救」提示只在別的盤比現在這盤嚴重時出現；門不搶順序
- ✔ 〔行為〕三盤共用靈力：三盤走完一輪只回一次（+6）；三盤同一輪各擒一子合計只回 10；招式一輪一招、冷卻三盤共用
- ✔ 〔行為〕舊的兩盤存檔相容：進行中的兩盤對局照舊能下完（兩盤皆勝）；格式不對的存檔不接
- ✔ 〔行為〕決定性：同樣的走法、同樣的亂數種子，三盤版下出來一模一樣（含危險預警、跳盤順序）
- ✔ 〔行為〕縮圖與提示（字串）：三張縮圖、盤號、狀態、危險角標（字和形狀都不一樣）、封招、「先救」鈕、比數用的 tally
- ✔ 〔原始碼〕三盤版畫面：縮圖三欄（舊兩盤兩欄）、比數、開場一句「三盤拿兩勝」、新對局用 WHL.NEED、減少動態時不閃
- ✔ 〔原始碼〕接線：m.html 在星門圍城後面 include；關卡卡片只在開發者模式出現、只寫名稱；主控台 whlOpen；JOURNEY_KEYS 有 whl；GSV 共用靈力掛勾；testkinds 有登記
- ✔ 〔行為〕關卡卡片：11/15 開發者「可以上線」→ 所有玩家都看得到，卡上只有「車輪戰」
- ✔ 〔行為〕名稱不撞：07bhw-wheel.js 宣告的頂層名字，m/ 和 src/ 其他檔都沒有宣告
- ✔ 〔原始碼〕11/15 開發者決定擋掉星樞長將判負的漏洞：車輪戰三盤（GSV.LV 101～103）也開 arep

### test-winter-scenes-1117.js

- ✔ 〔待分類〕立冬前用原圖、立冬起用冬景（首頁、西市外景、茶坊、觀星臺直幅、寬版同一天一起換）；立春換回原圖
- ✔ 〔待分類〕設定關掉「場景節氣天氣」：首頁用原圖，西市、觀星臺冬天也用原圖
- ✔ 〔待分類〕日夜各選對圖：冬天白天＝_day_winter、夜＝_night_winter／gx_tai_winter；寬版加 _w；網址帶版本
- ✔ 〔待分類〕冬景載不到：只記那一張壞了，退回同一個時辰的原圖；其他張照用冬景
- ✔ 〔待分類〕三處同時入夜：冬天逐分鐘掃日落、日出，首頁 _night、西市夜景、觀星臺夜景同一分鐘換、只換一次
- ✔ 〔待分類〕頁面開著也會換季：西市外景每分鐘交給 xsmSwap（網址一樣就不動）、茶坊比對網址、觀星臺比對 gxtSrc 網址
- ✔ 〔待分類〕茶坊冬天：XSM_RAIN 窗格的雨改成雪（細小、慢）；減少動態時不動；說明文字跟著改
- ﹣ 略過 〔待分類〕7 個檔都在（art 來源、site/data、iOS www 三處內容一樣）、尺寸跟原圖一樣；原圖沒動（略過原因：沒有 xiangqi-db/art 原圖和 xiangqi-ios（公開副本不含；三處比對只在開發者電腦跑））
- ✔ 〔待分類〕版本號有變（1113 → 1117），圖網址都帶 ?v=
- ﹣ 略過 〔待分類〕preload.json：7 張都在、大小和內容指紋對，版本 v 照全部項目重算（手機看到新指紋才會下載）（略過原因：沒有 xiangqi-lab/site/data/ximarket/xm_day_winter.webp（公開副本不含））
- ﹣ 略過 〔待分類〕iOS：scripts/.www-files.json 有 7 張、大小對；www/native-build.json 的資料夾大小算進去（略過原因：沒有 iOS 建置產物 xiangqi-ios/www、ios/App/App/public、capacitor.config.json（cap sync 產生，.gitignore 不進倉庫））
- ✔ 〔待分類〕素材授權紀錄：credits.md 與 ai-assets.md（art 來源、site 兩份一樣）記上 gpt-image-2、以原圖編輯、2026-11-17、7 個檔名

### test-xfer.js

- ✔ 〔行為〕f 往返一致：localStorage、三格存檔、棋譜庫上傳再下載一字不差；分析快取不帶
- ✔ 〔行為〕f 棋譜很多（壓縮後還超過一段）：切成好幾段，照樣一字不差
- ✔ 〔行為〕f 新手機合併棋譜：同一盤 id 不重複，新手機原有的不刪，回傳新增幾盤
- ✔ 〔行為〕e 新手機解開後馬上清掉伺服器上的資料；第二次輸入同一組碼找不到
- ✔ 〔行為〕e 過期的碼：新手機拒收，而且順手把伺服器上的清掉
- ✔ 〔行為〕e 上傳到一半斷線：已經上傳的說明和分段清掉，不留半套
- ✔ 〔行為〕e mqtt-prune judgeX：過期（加 10 分鐘寬限）、沒有期限、只剩分段的整組清；期限內的、其他主題不動
- ✔ 〔行為〕g 新手機用自己的裝置代號，舊的留給舊手機；不帶正在下的那盤和舊代號的刪除請求
- ✔ 〔原始碼〕畫面接線：xfRecv 取代前先換代號、合併棋譜；xfSend 走 xfUpload／xfWipe

### test-xfer2.js

- ✔ 〔行為〕① v3 往返一致：分段先上傳、說明最後才放；說明帶每段雜湊和整份雜湊；舊手機只記碼的雜湊、不記碼本身
- ✔ 〔行為〕④ 新手機收下後：分段清掉、說明換成回條；舊手機查到回條＝「已轉到新手機」，回條清掉；第二次查＝沒有在等的
- ✔ 〔行為〕③ 兩台同時（或事後）輸入同一組碼：第二台說「已經用過了、幾點轉到另一支手機」，拿不到半套
- ✔ 〔行為〕① 伺服器上某一段壞掉：核對檢查碼抓得出來、自動重抓；一直壞就停在「第 2 段對不上」，已收好的留著；修好後再按一次從第 2 段接著下
- ✔ 〔行為〕② 網路抖一下（某段第一次收不到）：同一次下載自動再試，不用重按
- ✔ 〔行為〕② 上傳中斷：某段寫失敗一次會自動再試、照樣成功；一直失敗就把已上傳的清掉、說明根本沒放出去、舊手機也不記在等
- ✔ 〔行為〕③ 過期：新手機拒收、順手清掉；舊手機查＝作廢、安靜收掉等待紀錄（不跳「已轉移」）
- ✔ 〔行為〕③ 舊手機按「作廢這組碼」（原本的 xfWipe）：查回條＝作廢，不跳已轉移；碼還在等時沒連上網＝這次不確定、紀錄留著下次再查
- ✔ 〔行為〕③ 回條偽造（不知道轉移碼，做不出 ah）：舊手機不當成「已轉到新手機」
- ✔ 〔行為〕⑤ 相容（XFER2 區段的函式本身）：舊版 App 的新手機（05-settings 原本的 xfDownload）收得了 v3；xf2Download 解得開 v2（畫面已停收 8 碼，不再走這條）
- ✔ 〔行為〕④ 搬過去的資料不帶舊手機的「等回條」「已轉移」紀錄
- ✔ 〔原始碼〕畫面接線：05b-save 把畫面用的 xfUpload／xfDownload 換成 xf2 版本；m.html 先載 05-settings 再載 05b-save；打開 App 會查回條

### test-xfer4.js

- ✔ 〔行為〕正常轉移：10 碼往返一致；說明裡看不到段雜湊、iv、sid；收完只剩回條、舊手機收到「已轉到新手機」
- ✔ 〔行為〕主題 id、回條不能再用一次 SHA-256 反推：跟 v3 算法不同，而且是 PBKDF2-SHA512 30 萬次以上導出
- ✔ 〔行為〕xf4Code：10 碼、只用避開易混字的字元集、不偏向前幾個字
- ✔ 〔行為〕錯碼：別的 10 碼找不到；長度不對直接拒
- ✔ 〔行為〕過期：新手機拒收、順手清掉；舊手機查＝作廢
- ✔ 〔行為〕竄改說明：改期限（想延長）、改段數、改密文、拿別組碼做的說明整份換掉，都拒收
- ✔ 〔行為〕竄改其中一段：改一個字、兩段對調、拿別次上傳的段，都拒收並說是第幾段；改回來可以從那段接著下
- ✔ 〔行為〕重放：收完以後有人把錄下來的訊息再放回去，同一支手機不收第二次（存檔取代後也記得）；過期後重放誰都不收
- ✔ 〔行為〕舊 v3 的 8 碼已停收：伺服器上真的有舊手機傳的 v3 資料也不收；不讀、不訂閱任何主題，直接提示「已經停用、請重新產生」；這支手機的存檔不動
- ✔ 〔行為〕回條偽造（沒有碼就做不出 ah）：舊手機不當成已轉移
- ✔ 〔原始碼〕畫面接線：xfSend 產生 10 碼（5-5 顯示）、xfRecv 只收 10 碼、8 碼在連線前就顯示停用提示；05b-save 最後把 xfUpload／xfDownload 換成 v4；PBKDF2 用 deriveBits 512

### test-xiaohan-link-1212.js

- ✔ 〔行為〕① xqqianqiu://xiaohan 對到九九消寒圖；壞連結不算
- ✔ 〔行為〕② 熱啟：App 開著時從活動卡打開，直接換到九九消寒圖
- ✔ 〔行為〕③ 冷啟：開頭畫面按「繼續」或「之後再選」都留在九九消寒圖

### test-xiu-scene-1116.js

- ✔ 〔行為〕〔行為〕二十八宿：角宿在左上、逆時針排；四象各在自己那一邊；寬度照古度、太窄的放寬；一圈剛好 360 度
- ✔ 〔行為〕〔行為〕每一宿都有星官示意、點選範圍；點亮的有 on、選取的有 sel；讀屏念宿名
- ✔ 〔原始碼〕觀星臺照舊開 dglXiuSheet；原本的清單頁從「☰ 清單」進；底圖不寫上下南北

### test-xq-account-1204.js

- ✔ 〔行為〕首頁健康檢查；沒設 SESSION_SECRET／UID_PEPPER／R2 時回 503 not_configured，不會用空金鑰簽 token
- ✔ 〔行為〕Apple 登入成功：uid＝SHA-256(apple:sub＋pepper)、30 天工作階段、沒存檔時 hasSave false；R2 不存 sub、email
- ✔ 〔行為〕id_token 任一項不對都回 401 bad_token：nonce、aud、iss、過期、未來簽發、簽章、alg、kid、少 sub；Google 沒設 aud 也一律不收
- ✔ 〔行為〕存檔：沒有 404 → 第一次 baseVersion 0 → 版本遞增；基準舊了回 409 附雲端版本與摘要；再登入時帶存檔摘要、不帶內容
- ✔ 〔行為〕兩支手機同時上傳：讀到同一版後，R2 條件寫入只讓先到的成功，後到的回 409（不會蓋掉）
- ✔ 〔行為〕超過 2 MB 回 413 too_large（看 Content-Length，也看實際長度）
- ✔ 〔行為〕工作階段：沒帶、亂帶、改過內容、別的密鑰簽的、過 30 天都回 401
- ✔ 〔行為〕刪帳號：Apple 用授權碼換到的 refresh token 會被撤銷，存檔與帳號紀錄都刪掉；舊工作階段（含同一毫秒重新登入）失效
- ✔ 〔行為〕Apple client_secret 是 ES256 JWT：kid、iss＝Team ID、sub＝client id、aud＝appleid、5 分鐘效期，用 .p8 的公鑰驗得過
- ✔ 〔行為〕CORS 只回允許的來源；預檢不允許的來源回 403
- ✔ 〔行為〕網頁登入回呼（Apple、Google）：state 的鍵在清單裡才轉回 https 或 xqqianqiu://auth，資料放 # 後面；不在清單、亂寫 state、別的網址回 400
- ✔ 〔行為〕頻率限制：同一個 IP 一分鐘第 11 次登入回 429，過一分鐘恢復
- ✔ 〔原始碼〕倉庫裡沒有金鑰：worker.js、wrangler.toml 不含私鑰、SESSION_SECRET／UID_PEPPER／APPLE_P8 的值

### test-xqs-tb.js

- ✔ 〔混合〕面板已經不在（換成答題棋盤）：收掉 📜
- ✔ 〔混合〕從來沒有面板（XQS_CUR 是空的）：收掉留下的 📜
- ✔ 〔混合〕面板還在：📜 保留
- ✔ 〔混合〕頂欄沒有 📜：什麼都不做、不出錯
- ✔ 〔原始碼〕畫面一換（#view 子元素變動、換頁）就先檢查
- ✔ 〔原始碼〕按 📜 時面板不在就收掉按鈕，不去開不存在的面板

### test-xsm-counter-1116.js

- ✔ 〔待分類〕每天的帖：兩張明牌不重複、至少一張星輝或星塵；蓋牌是剩下三種之一或小木匣；份量照定案；同一天固定
- ✔ 〔待分類〕沒來的日子：第一次只有今天；收過帖以後，今天往前三天內沒收的都還能挑；收過的、太舊的不能
- ✔ 〔待分類〕節禮帖：24 節氣當天多一張（星輝 60 或星塵 10），跟挑的那張一起收；每個節氣都有一句掌櫃的話；不是節氣沒有
- ✔ 〔待分類〕挑帖發東西：星輝進星輝池、星塵進 07sg2、提示棋和悔棋符進庫存、修為帶鍵；節禮一起發；同一天點兩次不給
- ✔ 〔待分類〕積灰的小木匣：將令 1；珍品挑停靠過的朝代裡還沒收的（先挑普通的），一件都沒有就改給將令
- ✔ 〔待分類〕見面禮、每週平安信：齊轍以外每位一份見面禮（星輝 80，只一次）；平安信每週一封（星輝 30），別的夥伴照週輪著寫，只有自己一個人＝掌櫃的平安帖
- ✔ 〔待分類〕開包裹：見面禮、平安信先記再發（星輝進星輝池），同一份不給兩次；上週的信過期不收
- ✔ 〔待分類〕發亮：西市開著時，有帖可挑、有包裹沒開就亮；都收了就不亮；西市沒開照舊只看 07mnq 的禮
- ✔ 〔待分類〕文字規矩：掌櫃不用明清當鋪的詞；畫面不寫「上限」；整支沒有 // 註解；不加新存檔鍵
- ✔ 〔待分類〕07mnq：西市開了，遠征補給不在首頁、星槎自動跳（下一步跳過它），回過家鄉也不再一直帶你回家；西市沒開照舊
- ﹣ 略過 〔待分類〕英文：櫃坊新字串併進外掛字典後都翻得出（掌櫃、七星的信照 {你}／{名} 換過的樣子）（略過原因：沒有 xiangqi-db/i18n-en.json 英文外掛字典（只放 CDN，公開副本沒有））

### test-xsm-dark.js

- ✔ 〔待分類〕發牌：4×8 共 32 格，紅黑各 16 子（帥 1、仕 2、相 2、俥 2、傌 2、炮 2、兵 5），全部蓋著、亂數擺
- ✔ 〔待分類〕先翻定色：第一顆翻出什麼顏色，翻的人就執那一色；翻開以前只能翻
- ✔ 〔待分類〕大小：帥＞仕＞相＞俥＞傌＞炮＞兵；大吃小、同級可吃；兵可吃帥、帥不可吃兵
- ✔ 〔待分類〕走一格：上下左右一格到空格；不能斜走、不能走兩格、不能走到蓋著的子或自己的子上、不能動對方的子
- ✔ 〔待分類〕炮：走一格；隔一子（蓋著的也算）跳吃翻開的敵子，大小不論；不能貼身吃、不能隔兩子、不能吃蓋著的或自己的
- ✔ 〔待分類〕不連吃：吃完一子就換人，就算還能再吃
- ✔ 〔待分類〕50 手沒吃沒翻判和；翻子、吃子歸零
- ✔ 〔待分類〕勝負：吃光對方（蓋著的也算對方的子）就贏；對方輪到時翻不了也走不了就贏
- ✔ 〔待分類〕電腦：一定走合法的一手；白吃的大子會吃；不偷看蓋著的是什麼
- ✔ 〔待分類〕難度：新手會故意犯錯，對隨機走子仍多數會贏，但對「只看一層的電腦」勝率明顯比一般低
- ✔ 〔待分類〕難度存檔：沒選過＝新手；壞值當新手；那一盤記自己的難度
- ✔ 〔待分類〕紀錄與殘局保留：勝和負累計；存檔的那一盤壞掉就不用
- ✔ 〔待分類〕文案：短版、完整版規則、掌櫃台詞照定稿
- ✔ 〔待分類〕接線：茶坊暗棋桌開張、外景暗棋攤照舊進茶坊、其他攤照舊鎖著；路由、include、存檔鍵
- ✔ 〔待分類〕名稱不撞、沒有行內 // 註解

### test-xsm-stalls-1116.js

- ✔ 〔待分類〕七星來訪：只挑已加入的夥伴，不挑陪在身邊的那位；只有自己一個＝沒人來；沒有 07pty＝沒人來
- ✔ 〔待分類〕七星來訪：同一天固定同一位（存檔記下來；當天多一位夥伴加入也不換人），隔天照日期重挑
- ✔ 〔待分類〕七星來訪：見到了記今天見過，也算進 07j visit7（來過次數＋1、今天來過）；同一天不重算
- ✔ 〔待分類〕找棋子：每天一顆；找到給 10 修為；同一天同一顆不重複給；七天湊齊再給 50（只給一次）；下一副重新數
- ✔ 〔待分類〕找棋子藏點：每處都在圖上、避開攤位標籤和出口；每天一處、跟前一天不同、同一天固定；點到 28px 內才算
- ✔ 〔待分類〕聽曲：只收停靠過的朝代（加上青石園），每朝 7 首全收；沒有旅程只有青石園
- ✔ 〔待分類〕配樂：西市背景配樂借三首、白天夜裡各一組；樂棚點了播、再點停（回背景配樂）；背景音樂關著不放；離開西市還給朝代配樂
- ✔ 〔待分類〕領禮物（雲河櫃坊）：列 07mnq 的大禮包，還沒領的排前面；遠征補給是停靠過的每一朝（青石園沒有）
- ✔ 〔待分類〕存檔：新鍵 xsmStall 在 JOURNEY_KEYS（另外 push、不動清單字面），模組只用這一個新鍵
- ✔ 〔待分類〕畫面規矩：五攤標籤只放大字、都開張；模組裡沒有「上限」；接線（點標籤開哪張卡、首頁發亮、07hmp 長卷也發亮）
- ✔ 〔待分類〕找棋子（11/16 開發者選單「照現在＋讀螢幕可直接收」）：只在 ♿ 螢幕報讀與鍵盤模式多一顆「直接收下」，效果跟圖上找到一樣（+10、湊齊 +50、同一天不重複）；一般模式不出現
- ﹣ 略過 〔待分類〕西市借的三首配樂檔都在（mp3 只放 CDN）（略過原因：沒有 data/bgm 的 mp3（只放 CDN，公開副本沒有））

### test-yinguo-dq-dawn-1218.js

- ✔ 〔行為〕凌晨 0:30 解開 12/14 那題：4 點以前、早上 9 點都算今天解了（原本 4 點後整天打不了勾）
- ✔ 〔行為〕12/13 下午解了 12/13 那題：12/14 凌晨 1 點（因果錄還是 12/13）照算，不會一過午夜就取消打勾
- ✔ 〔行為〕不算的照舊不算：昨天解的昨天那題到今天早上、看答案、補玩、什麼都沒解
- ✔ 〔行為〕改壞驗證：拿掉 ygDqEdge 那一句，凌晨解的兩種情形都不算

### test-yinguo-quiz-end-1218.js

- ✔ 〔行為〕昨天開始、今天做完的測驗（end 是今天）：算今天做完；猜著法同樣
- ✔ 〔行為〕舊紀錄沒有 end 照開始時間；昨天做完的不算
- ✔ 〔行為〕03-home-quiz：測驗、猜著法做完那一筆記 end，沒做完的不記
- ✔ 〔行為〕改壞驗證：因果錄改回照開始時間，昨天開始今天做完的測驗不算

### test-yishou-chess-1216.js

- ✔ 〔行為〕① 三關的局面都合法（含鏡像），示範那一步合法，要盯的子在對的格
- ✔ 〔行為〕② 赤壁：每個局面正好兩條三步殺（左翼、右翼），第二、三手唯一、最後將死（窮舉，不靠引擎）
- ✔ 〔行為〕③ 赤壁在真的 relay 跑：兩條解都算對（第二條走 alts），回報哪一翼；示範那一步算走錯
- ✔ 〔行為〕③ 長坂在真的 relay 跑：馬過河、俥被吃都重來；撐滿步數記下俥在哪半盤
- ✔ 〔行為〕③ 定軍山在真的 relay 跑：棄馬引車、俥吃車就過；步數用完重來
- ✔ 〔行為〕④ 跨關接上：長坂左右 → 赤壁甲乙；赤壁左右翼 → 定軍山鏡像／原局面；沒打前一關用預設
- ✔ 〔原始碼〕⑤ 試玩不寫戰役進度、修為、排位、雲端；紀錄只放 sessionStorage
- ✔ 〔行為〕⑥ 改壞驗證：拿掉 alts、鏡像、過河判定、哪一翼的判定，各自要被抓到
- ✔ 〔行為〕⑦ 長坂換子照 #798：你先吃或對方先吃都算、都比分值；只換回小子算丟子；接續帶得過去
- ✔ 〔行為〕⑦ 改壞驗證：拿掉 mp 方向、拿掉 xp 方向、不比分值、存檔不帶 xp，各自要被抓到
- ✔ 〔行為〕⑧ 長坂換過子，重新整理後戰報照樣寫「俥換掉前停在右半盤」
- ✔ 〔行為〕⑧ 反向：沒換子（tr:0）重新整理後戰報寫「俥停在右半盤」，不寫「換掉前」
- ✔ 〔行為〕⑧ 改壞驗證：ysLoad 清單拿掉 ctr，就抓得到
- ✔ 〔行為〕⑨ #803 的文字：赤壁承接、長坂打完那一行照換子改寫；下一步按鈕是「前往赤壁」
- ✔ 〔行為〕⑨ 改壞驗證：承接不分換子、line() 不分換子、按鈕改回舊字，各自要被抓到
- ✔ 〔行為〕⑩ 頂欄：只有一段不寫「第 1／1 步」，多段照舊；hdr 和失誤後更新頂欄都用同一個 stepTx

### test-yishou-hidden-1216.js

- ✔ 〔行為〕三國清單的一手千秋入口看得見（沒有 display:none、aria-hidden），網址不變；其他朝代沒有入口
- ✔ 〔行為〕改壞驗證：入口又被藏起來（加回 display:none、aria-hidden），就抓得到

### test-yishou-trial-1213.js

- ✔ 〔行為〕一手千秋：長坂、定軍山的每步判定（窮舉黑馬落點、俥被吃、俥停哪半盤、車跟著走）
- ✔ 〔行為〕一手千秋：入口接線，試玩不寫戰役進度、修為
- ✔ 〔行為〕改壞驗證：三處規則各拿掉一個要抓得到
- ✔ 〔行為〕一手千秋：主線流程換頁後因果帶得過去（長坂 → 赤壁 → 定軍山）
- ✔ 〔行為〕改壞驗證：長坂打完不記俥停哪半盤（ysDone 不寫 cross）要抓得到

### test-zgx-record-rkdrop-1218.js

- ✔ 〔行為〕PA029：第 18 級點掌櫃真功夫認輸，記在 record.zgx，第 18 級沒有戰績
- ✔ 〔行為〕PA029 對照：一般第 18 級（沒點真功夫）認輸照舊記在第 18 級
- ✔ 〔行為〕PA060：晉級賽業5（600 分）那一盤，undoDrop 用第 9 級算（9%），不是第 0 級
- ✔ 〔行為〕改壞驗證：拿掉兩處修正，真功夫記到第 18 級、晉級賽掉寶退回 level 0

### test-zh-canvas-1124.js

- ✔ 〔行為〕簡體模式：OpenCC 還沒載好時，畫布上的棋子字與「漢」已經是簡體（3D 棋子貼圖只畫一次，不能等 OpenCC）
- ✔ 〔行為〕簡體模式：OpenCC 載好後，畫布上的整段文字照 OpenCC 轉，紅子不變罕見字「㐷」「伡」
- ✔ 〔行為〕簡體模式：平面棋盤（SVG <text>）的棋子字轉成马、车、帅；一般文字照舊轉
- ✔ 〔行為〕繁體模式完全不動：畫布不包、SVG 照舊跳過
- ✔ 〔行為〕用真的 site/opencc-t2cn.js：畫布與 SVG 的紅子都是马、车
- ✔ 〔混合〕簡體模式判斷 zhCnPc：XQ_ZH 是 cn 才是；沒有 XQ_ZH、mode 壞掉都當繁體

### test-zh-cn-full-1212.js

- ✔ 〔行為〕簡體模式：畫布、輸入框的內容不動，但 aria-label、placeholder 要轉（學習週報畫布讀螢幕念的字）
- ✔ 〔行為〕簡體模式：分享、複製、prompt 送出去的字轉簡體；JSON 不轉；網址不動
- ✔ 〔行為〕繁體模式：分享、複製、prompt 都不包，屬性照舊
- ✔ 〔行為〕原生：每日提醒、小工具資料、原生分享在簡體模式給簡體（07gc-native.js、07rv-review.js）

### test-zm-cross-1216c.js

- ✔ 〔行為〕跟甲掌門下到一半，按挑戰乙掌門、視窗選「取消」，回來贏了甲掌門：戰績記在修行角色名下、算進已勝名單
- ✔ 〔行為〕跟甲掌門下到一半，按挑戰乙掌門、視窗選「⏳ 繼續那一盤」，回來贏了甲掌門：戰績記在修行角色名下、算進已勝名單
- ✔ 〔行為〕按的是乙派的踢館戰書（jhKickStart）、視窗選取消：回來贏了甲掌門一樣記戰績
- ✔ 〔行為〕對照：視窗選「放棄，開新的」：開的是乙掌門那一盤，zmCur 換成乙掌門

### test-zm-hall-1121.js

- ✔ 〔行為〕門內設定：只列有圖的派（先只有中炮門）；主位與四個地點都在原圖 768×1376 範圍內
- ✔ 〔行為〕座標換成百分比：jhHallPc
- ✔ 〔行為〕前院：列出這一派的門下棋友與他們在哪裡（驛站、園子、秘境）；11/24 起秘境人物要在秘境找到過才列
- ✔ 〔原始碼〕路由：#/jianghu/hall/<派> 排在長卷之前，不會被長卷吃掉
- ✔ 〔原始碼〕圖讀不到：記下這一派、退回長卷開原本的小卡；小卡在門內或讀圖失敗過就不顯示「走進山門」
- ✔ 〔原始碼〕掌門立繪疊在主位、可以點（＝掌門小卡）；讀不到立繪就拿掉，不留破圖
- ﹣ 略過 〔行為〕門內圖原檔（只在開發者電腦；發布時才放上 CDN）：尺寸 768×1376、大小合理（略過原因：沒有 xiangqi-db/art/zmhall/central.webp（美術原檔只在開發者電腦，公開副本沒有））
- ✔ 〔行為〕前院門人：園子棋友用閒聊與小知識、能下；秘境人物沒遇過不能下並說明原因；立繪路徑分 npc／actors
- ✔ 〔行為〕前院站誰：能下的排前面；同一天固定；最多站設定的人數
- ✔ 〔行為〕前院互動：請教講本派開局要點；打聽掌門——還沒打聽到說要贏一盤，打聽到了照實說
- ✔ 〔行為〕切磋一盤：園子棋友指定由他坐下（只用一次）；驛站旅人走驛站開法；不能下的不開局
- ✔ 〔原始碼〕前院門人：站位在原圖範圍內、立繪大小合理；JhHall 與 parkNpcNew 的包裝只做一次
- ✔ 〔行為〕PR #21 再審（C 路徑）：jStart 先跳選單就 return，玩家之後按「放棄，開新的」才抽人——坐下的仍是指定的門人
- ✔ 〔行為〕PR #21 審查：沒用掉（接續舊盤、取消、API 出錯）時，到期計時器清掉；下一盤不會被指定
- ✔ 〔行為〕PR #21 審查：指定超過 45 秒就不算數（就算計時器還沒跑）
- ✔ 〔行為〕PR #21 審查（反向對照補測）：外部傳進來的指定（例如攔路棋客）優先
- ✔ 〔行為〕PR #21 再審（反向對照補測）：前院能下的優先——就算不能下的那位雜湊排在前面
- ✔ 〔行為〕PR #22 審查：前院站滿時，門人名牌兩兩不重疊（375 寬手機、用本派最長的名字算）
- ✔ 〔行為〕PR #22 審查：門人 3 位以上時前院只畫 2 位；同一天固定，換日期會換到別人
- ✔ 〔行為〕PR #22 審查：只有兩位時左右對稱站（前兩個站位對中軸 384 對稱、同一高度）
- ✔ 〔行為〕門內走路座標表：每個入口都有停靠點；路的兩端都是存在的節點；座標都在圖內；從碼頭起點走得到每個入口
- ✔ 〔原始碼〕門內走路：圖載好才掛 shwMount；地點、門人、掌門都是入口（data-k）；立繪不跟標籤淡掉；名牌在角色上面
- ✔ 〔行為〕PR #23 審查：門內頁有自己的出口設定（不套預設出口）；點碼頭下緣算出口、搭船標籤在那一塊裡
- ✔ 〔行為〕PR #23 審查：第一次進門，出口亮框與「要回去，點這裡」都在「搭船」標籤上，不在頂欄返回鍵
- ✔ 〔行為〕門內頁順風徽章：在掌門大廳標籤正下方、不重疊；中英文都短到一行放得下；樣式比 .jh-windnote 更具體
- ✔ 〔原始碼〕11/22 開發者「怎麼會坐在桌子上」→ 中炮門一起改：掌門立繪裁掉下半截，裁切線對齊桌子後緣（原圖 y≈275）
- ✔ 〔行為〕11/24 開發者實機（劉伯溫）：前院不再寫「要先在秘境遇到他，才能切磋」——沒找到的不站前院，找到的直接能下
- ✔ 〔行為〕11/24 開發者：沒在秘境找到的秘境人物，前院清單、打聽提示、掌門小卡、修行頁的師友都不列；找到之後才列
- ✔ 〔行為〕#107 再審：門派 who 裡的秘境人物（常遇春、施耐庵、王冕…）沒找到就不印；總覽、師友、掌門小卡都照這個規則
- ✔ 〔行為〕#107 再審：oscNpcShown 讀存檔出錯時當作沒找到（不列），不會把秘境人物全放出來

### test-zm-intel-1121.js

- ✔ 〔行為〕案 4：引擎端與 App 端算出的「今天走主修或副修」完全一致（120 天 × 十派）
- ✔ 〔行為〕案 4：同一天固定，換一天會變；打聽到的棋路是主修或副修那一派
- ✔ 〔原始碼〕案 4：引擎端只有十派掌門改成依日期固定，其他棋友照舊 75%／25% 隨機
- ✔ 〔行為〕案 4：贏了門下棋友（至少 10 步）才打聽得到；同一天只打聽一次；原本的結算照跑
- ✔ 〔行為〕案 4（W120）：悄悄話 2.6 秒後才冒；到時換了頁就不冒，但情報已經存好；沒換頁就照常冒
- ✔ 〔行為〕案 4：掌門盤本身、沒有對應門派的對局都不會解鎖
- ✔ 〔行為〕案 4：駐地小卡——打聽到了寫出今天的棋路；還沒有就說要贏哪幾位門人；沒有門人就不寫
- ✔ 〔原始碼〕案 4：小卡接上暗樁那一段；包裝只做一次
- ✔ 〔原始碼〕案 9：掌門盤沒贏、自己下了 3 手以上，主要按鈕是關鍵步重練；中英都有

### test-zm-medallion-1118.js

- ✔ 〔待分類〕門派字＝派名第一個字，十派各一、不重複
- ✔ 〔待分類〕掌門對局的外觀帶 gch，紅黑跟掌門執子方一致（黑方四派黑字）
- ✔ 〔待分類〕bot3d：figure 收 gch／gred，胸前字照指定顏色畫，用完重設
- ✔ 〔待分類〕ring3d.json 有十位掌門的圓牌位置（數值合理）
- ﹣ 略過 〔待分類〕ring3d.json 素材原始資料跟網站那一份一致（略過原因：沒有素材原始資料 tripo_app/ring3d.json（公開副本只有網站那一份，兩份一致只在開發者電腦驗））
- ﹣ 略過 〔待分類〕深度表 glydepth.json 也算過十位掌門（W57：從上一支拆出）（略過原因：沒有 tripo_app/glydepth.json（只放 CDN））

### test-zm-screen-data-1122.js

- ✔ 〔行為〕兩個檔的外框：v、題數、id 依序不重複、檔案小於 100 KB、沒有 CRLF
- ✔ 〔行為〕網站 data/zmhall/ 已經有這兩個檔時：跟素材原始資料一樣；正本先改、還沒發布時，網站那份也要跑下面每一項逐題檢查（逐字相同由發布 PR 守門 C 條把關）
- ✔ 〔行為〕課堂挑錯著：欄位齊全、課程存在、整串 6～14 手每手合法
- ✔ 〔行為〕課堂挑錯著：壞著是黑方第 3 手以後、後面接 2～4 手、ok 含 best 且都合法、壞著不在 ok 裡、drop ≥150
- ✔ 〔行為〕課堂挑錯著：why 是一句繁中說明、不寫引擎分數；同一課同一個壞著不出兩次
- ✔ 〔行為〕算盤算帳：FEN 完整、局面合法（雙方有將帥、不在輪走方吃將的狀態）、src 每盤棋只一題
- ✔ 〔行為〕算盤算帳：答案跟分數門檻一致、三種各約 10 題、子力照規則算、why 照規則寫
- ✔ 〔原始碼〕Pikafish 盤整 P2（11/24）：建置腳本有「最佳跟第二好差超過 100（只有一步能維持）不出」的條件（原 a20；重建後的題庫跟網站 data/zmhall 一起在發布 PR 帶上）

### test-zm-shijiao-1122.js

- ✔ 〔行為〕手算案例 1～3：沒人保護白吃、有保護吃了虧本、大換小賺
- ✔ 〔行為〕手算案例 4：自己停手比較好（再吃回去會被反吃一俥）
- ✔ 〔行為〕手算案例 5：對方停手比較好（吃回來會被吃車）
- ✔ 〔行為〕手算案例 6～7：過河卒算 2 分；被牽制的俥不能吃
- ✔ 〔行為〕題庫：60 題、每級 20 題吃不吃各 10、id 依序、局面不重複、同一級同一種誰吃誰最多 3 題；每題用同一支程式重算，答案、分數、帳都對得上
- ✔ 〔行為〕引擎紀錄（shijiao-engine.json，Pikafish 深度 20）：每題都有；吃＝吃跟最佳差不多、不吃＝吃了明顯較差但不是被殺（11/24 盤整 P2：原 s26 吃了被一步殺，說明卻寫淨賠 2.5 分）
- ✔ 〔行為〕答錯說明指出哪一步沒算到；一輪 3 題同一級不重複
- ✔ 〔行為〕一輪 3 題要打散：1000 輪裡三題連號的不超過純隨機的兩倍（約 16 輪），每題都抽得到
- ✔ 〔行為〕每天修為：一輪全對 +10，同一天再全對不給；沒全對不給；換日再給

### test-zm-wind-resume-1218.js

- ✔ 〔行為〕順風時開局，隔天不順風點回同一盤：結算照開局那一刻（順風）
- ✔ 〔行為〕不順風開局，順風時點回來：照舊不算順風；真的開新的一盤才照新的風向
- ✔ 〔行為〕改壞驗證：包裝那一層改回每次都記，接回同一盤時風向被改成回來那一刻
