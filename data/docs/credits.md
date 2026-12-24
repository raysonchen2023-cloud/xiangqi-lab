# 素材與授權

最後核對：2026 年 12 月 24 日（版本 20261224-0918：棋譜資料一條補企業冠名怎麼顯示；其他各節沒動）。上一次：2026 年 12 月 23 日（服務供應商一條補棋社用的 Cloudflare D1；其他各節沒動）。上一次：2026 年 12 月 21 日（一、程式庫補 meshoptimizer 解碼器：赤壁 3D 軍議載入壓縮模型用）；前一次：2026 年 12 月 16 日（第九項棋譜資料補「今局新篇」64 局的來源：解說影片轉錄、各局附影片連結，對照 `data/jinju.json` 的書目說明與各局出處）；前一次：2026 年 12 月 11 日（語音報棋補上另一種手機的文字轉語音（網頁版才顯示）；網站與服務補帳號登入與雲端存檔用的 Cloudflare Workers、R2 和 Apple、Google 登入）；前一次：2026 年 12 月 3 日（Pikafish 團隊回信同意，引擎權重一段改成已回覆，W316）；前一次：2026 年 12 月 2 日（棋譜資料：三本古譜的評註拿掉，W290）；前一次：2026 年 12 月 1 日（補崇寧通寶真品照片的標示；一盞茶殘局 621 題寫明來源，W160）；前一次：2026 年 11 月 26 日（背景音樂一段改寫：來源分 API 與 Gemini App、散布改成待確認）；前一次：2026 年 11 月 18 日；授權段 11 月 13 日定稿（程式 GPL-3.0-or-later、素材 CC BY-NC-SA 4.0）。

《象棋千秋》是推廣中國象棋的免費、非商業學習計畫：不收費、沒有內購、沒有廣告。

## 本 App 自己的授權（2026 年 11 月 13 日起）

© 2026 陳泓昇（Chen Hung-Sheng）。

- **程式碼**（App 的 HTML、CSS、JavaScript，core.js、local.js、net.js 等，以及建置與測試工具）：依 **GNU 通用公共授權第 3 版，或（由你選擇）任何更新的版本**（SPDX：`GPL-3.0-or-later`）授權。可以自由使用、研究、修改、再散布（包括商業用途），條件是散布時同樣用 GPL、附上原始碼和授權全文。全文在倉庫根目錄 [LICENSE](https://github.com/raysonchen2023-cloud/xiangqi-lab/blob/main/LICENSE)，可讀的原始碼在 [source/](https://github.com/raysonchen2023-cloud/xiangqi-lab/tree/main/source)。
- **開發者自製的素材**（放在 `data/` 底下的美術、AI 協助生成的圖片、Tripo 3D 模型、背景音樂、程式合成的音效，以及長篇劇情、角色對白、題目講解、棋史說明等資料檔裡的文字）：依 **創用 CC 姓名標示─非商業性─相同方式分享 4.0 國際（CC BY-NC-SA 4.0）** 授權。可以分享和改作，但要標示「《象棋千秋》陳泓昇」、不得作商業用途、改作要用同樣的授權。條文：[creativecommons.org/licenses/by-nc-sa/4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)；哪些檔案算素材見倉庫根目錄 [LICENSE-ASSETS.md](https://github.com/raysonchen2023-cloud/xiangqi-lab/blob/main/LICENSE-ASSETS.md)。
- **分界（看檔案放在哪裡）**：寫在程式檔（.js、.css、.html）裡的文字，包括介面文字、場景小故事和角色對白，跟著程式，是 GPL-3.0-or-later；放在 `data/` 底下的圖片、音訊、3D 模型和長篇劇情、題目等資料檔，是 CC BY-NC-SA 4.0。同一段對白寫在程式裡就是 GPL，放在劇情資料檔裡就是 CC BY-NC-SA。
- **兩種都不是的**：特級大師小傳 `data/gmbios.json`（改寫自維基百科等，見第十一項）照原來源的條件，不以上面兩種授權。
- **第三方的東西**：下面列出的別人做的元件和資料，照它們各自的授權使用，不適用上面兩種授權。總表見倉庫根目錄 [NOTICE.md](https://github.com/raysonchen2023-cloud/xiangqi-lab/blob/main/NOTICE.md)。

## 怎麼讀這一頁

每一項都寫五件事：**來源**、**授權**、**怎麼用**、**能不能隨 App 散布**、**狀態**。

- **已確認**：授權條文找得到（檔案裡或上游公開網頁），我們做得到它的條件。
- **詢問中**：已向權利人說明本 App 的用法並詢問，還在等回覆。

這一頁是整理，不是法律意見。

AI 生成素材（Gemini、OpenAI 圖片，Lyria 音樂，Tripo 3D 模型，AI 協助的文字）各家條款的重點與本 App 的遵守方式，見〈AI 素材的使用條款〉（[ai-assets.md](ai-assets.md)）。

## 一、程式庫

### three.js（3D 園子、立體棋子）

- 來源：three.js r149（three.min.js、GLTFLoader.mjs、BufferGeometryUtils.mjs）
- 授權：MIT（檔頭寫著「Copyright 2010-2023 Three.js Authors / SPDX-License-Identifier: MIT」）
- 怎麼用：原檔照用，沒有修改
- 能不能散布：可以，要保留版權聲明和 MIT 全文
- 狀態：**已確認**；MIT 全文：[three.js-MIT.txt](https://raysonchen2023-cloud.github.io/xiangqi-lab/licenses/three.js-MIT.txt)

### meshoptimizer 解碼器（赤壁 3D 軍議的壓縮模型）

- 來源：[zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) 0.24 官方 js/meshopt_decoder.module.js（App 裡的檔名是 meshopt_decoder.mjs）
- 授權：MIT（檔頭寫著「Copyright (C) 2016-2025, by Arseny Kapoulkine」）
- 怎麼用：原檔照用，只改檔名；周瑜、魯肅 3D 角色棋用 EXT_meshopt_compression 壓縮，載入時由它解開
- 能不能散布：可以，要保留版權聲明和 MIT 全文
- 狀態：**已確認**；MIT 全文：[LICENSE-meshoptimizer.txt](https://raysonchen2023-cloud.github.io/xiangqi-lab/LICENSE-meshoptimizer.txt)

### opencc-js（繁簡轉換）

- 來源：[nk2028/opencc-js](https://github.com/nk2028/opencc-js)（opencc-cn2t.js、opencc-t2cn.js）
- 授權：程式是 MIT（全文在 `LICENSE-opencc-js.txt`）。裡面的轉換字典是從 OpenCC 的資料產生的，[OpenCC](https://github.com/BYVoid/OpenCC) 是 Apache-2.0
- 怎麼用：原檔照用
- 能不能散布：可以，附 MIT 全文和 OpenCC 字典的 Apache-2.0 聲明
- 狀態：**已確認**；字典的 Apache-2.0 全文（從 OpenCC 上游下載）：[OpenCC-dictionary-Apache-2.0.txt](https://raysonchen2023-cloud.github.io/xiangqi-lab/licenses/OpenCC-dictionary-Apache-2.0.txt)

### jsQR（換手機時掃 QR 碼）

- 來源：jsQR 1.4.0（jsDelivr 壓縮版，檔頭寫「Original file: /npm/jsqr@1.4.0/dist/jsQR.js」），上游 [cozmo/jsQR](https://github.com/cozmo/jsQR)
- 授權：Apache-2.0（上游 GitHub 頁標示）
- 怎麼用：原檔照用
- 能不能散布：可以，要附 Apache-2.0 全文和版權聲明
- 狀態：**已確認**；Apache-2.0 全文：[jsQR-Apache-2.0.txt](https://raysonchen2023-cloud.github.io/xiangqi-lab/licenses/jsQR-Apache-2.0.txt)

### QRCode.js（產生 QR 碼）

- 來源：[davidshimjs/qrcodejs](https://github.com/davidshimjs/qrcodejs) 的 qrcode.min.js（跟上游原檔比對，SHA-1 完全相同 2d06c1f823f3…）
- 授權：MIT
- 怎麼用：原檔照用
- 能不能散布：可以，要附 MIT 聲明
- 狀態：**已確認**；MIT 全文（上游原檔，Copyright (c) 2012 davidshimjs）：[qrcodejs-MIT.txt](https://raysonchen2023-cloud.github.io/xiangqi-lab/licenses/qrcodejs-MIT.txt)

### 自己寫的程式

- three-shim.mjs、core.js（規則核心）、local.js、net.js 等：© 陳泓昇，AI（Claude、ChatGPT Codex）協助撰寫
- 授權：GPL-3.0-or-later（第 3 版或更新版），原始碼在倉庫的 `source/`
- 狀態：**已確認**為自有

## 二、象棋引擎與神經網路權重

### Pikafish 引擎（engine/pikafish.wasm、pikafish.js）

- 來源：[official-pikafish/Pikafish](https://github.com/official-pikafish/Pikafish)，版本標籤 Pikafish-2026-09-06
- 授權：GNU GPL 第 3 版（全文 [LICENSE-Pikafish-GPL3.txt](https://raysonchen2023-cloud.github.io/xiangqi-lab/LICENSE-Pikafish-GPL3.txt)）
- 怎麼用：編成 WebAssembly 在手機裡跑，負責電腦下棋和複盤分析。只改了 `uci.cpp`（讓網頁能送指令），改過的檔案和建置腳本公開在 [pikafish-src](https://github.com/raysonchen2023-cloud/xiangqi-lab/tree/main/pikafish-src)
- 能不能散布：可以，但要提供對應原始碼
- 狀態：授權 **已確認**。完整對應原始碼＝上游標籤 Pikafish-2026-09-06（commit `4c17cee1`）的完整原始碼，加上唯一改過的 `uci.cpp`、釘版本建置腳本和建置紀錄；照建置紀錄重編，兩個產物都跟發布的逐位元相同。已向 Pikafish 團隊說明本 App 的用法

### 神經網路權重 `pikafish.nnue`

- 來源：Pikafish 官方
- 授權：Pikafish 的 NNUE 授權（全文 [NNUE-License.md](https://raysonchen2023-cloud.github.io/xiangqi-lab/NNUE-License.md)，和官方 [Networks README](https://github.com/official-pikafish/Networks/blob/master/README.md) 一致）：只能合法使用；**未經許可不得商用**；官網名單上的單位可以商用
- 怎麼用：引擎啟動時載入，評估局面
- 能不能散布：《象棋千秋》不收費、不做商業用途，在這個條件下隨 App 一起提供。要商用必須先取得 Pikafish 團隊許可，或換成其他權重
- 狀態：權重的作者條款**禁止商用**。本 App 免費、不收費、沒有廣告、沒有內購，屬於非商業使用，照條款使用。2026-11-17 寄信向 Pikafish 團隊說明這個用法，2026-12-03 團隊回信同意：免費 iPhone 版內建引擎並在 App Store 發布、官方權重照現有非商業條款免費用、署名照我們提議的方式（Pikafish (GPL-3.0) — https://pikafish.org）。回信存在開發者的授權紀錄。<!--web-only-->Android 版同樣免費、沒有廣告，照同一份非商業條款使用。<!--/web-only--><!--android-only-->Android 版同樣免費、沒有廣告，照同一份非商業條款使用。<!--/android-only-->要收費或商用之前，必須先取得許可或換權重。（官方 README 說 Fairy-Stockfish 象棋版權重是 CC0，但那**不是**我們用的檔案）

## 三、字型

七個朝代字型都只取 App 用到的字，並照規定改了字型內部名稱。授權都是 SIL Open Font License 1.1：可以嵌入、修改、再散布，但不得單獨販售字型本身；改過的版本不能沿用原來的保留字型名。

- 芫荽（ButTaiwan，改自 Fontworks Klee One）：[來源](https://github.com/ButTaiwan/iansui)
- 全字庫正楷體（國家發展委員會；資料集可在 OFL 1.1 和政府資料開放授權條款之間擇一，本 App 採 OFL 1.1）：[來源](https://data.gov.tw/dataset/5961)
- 霞鶩文楷 TC（LXGW）：[來源](https://github.com/lxgw/LxgwWenkaiTC)
- 源流明體（ButTaiwan，改自思源宋體）：[來源](https://github.com/ButTaiwan/genryu-font)
- 朱雀仿宋（TrionesType）：[來源](https://github.com/TrionesType/zhuque)
- 仙人掌明體（MoonlitOwen）：[來源](https://github.com/MoonlitOwen/CactusSerif)
- 源雲明體（ButTaiwan，改自思源宋體）：[來源](https://github.com/ButTaiwan/genwan-font)

- 怎麼用：子集化後做成 `xq-*.woff2`，隨 App 下載
- 能不能散布：可以，要附各字型的版權聲明和 [OFL 全文](https://openfontlicense.org/open-font-license-official-text/)
- 狀態：**已確認**（依各字型上游標示）；七個字型的授權全文（含各自原本的版權行）都從上游下載附上，總表在 [licenses/](https://raysonchen2023-cloud.github.io/xiangqi-lab/licenses/README.md)
- 「跟著手機」字型模式用的是手機系統字型，不隨 App 散布

## 四、圖片（AI 輔助）

- 來源：人物、場景、地圖、圖示、棋子、封面、古戰場插圖等，用 Google Gemini 的圖像模型生成（例如 gemini-3-pro-image、gemini-3.1-flash-image、gemini-2.5-flash-image），部分用 OpenAI 的圖像模型（ChatGPT、gpt-image-2）生成，開發者挑選、修圖、裁切後使用
- 授權：Gemini API 條款（2026 年 3 月 23 日生效版）寫「Google 不主張生成內容的所有權」，使用責任在使用者。[Gemini API 條款](https://aistudio.google.com/docs/terms)。開發者對這些圖（含挑選、修圖、裁切）能主張的權利，以 CC BY-NC-SA 4.0 授權
- 怎麼用：轉成 webp 放進 App
- 能不能散布：條款沒有禁止；但 AI 生成圖能不能主張著作權，各國法律不同
- 狀態：**已確認**。圖片由 Gemini、ChatGPT、gpt-image-2 等 AI 工具協助生成，再經人工挑選修改；各家條款都不主張生成內容的所有權
- 史實場景的圖片經過開發者的考究檢查，但仍是想像繪製，不是歷史照片或文物
- 2026-11-17 西市、觀星臺冬景 7 張：`data/ximarket/xm_day_winter.webp`、`xm_night_winter.webp`、`xm_tea_winter.webp`，`data/guanxing/gx_tai_day_winter.webp`、`gx_tai_winter.webp`、`gx_tai_day_winter_w.webp`、`gx_tai_winter_w.webp`。用 OpenAI **gpt-image-2**（API 的圖片編輯 images/edits）以原圖（同名不帶 `_winter` 的那張）編輯換季生成，構圖照原圖；開發者看過才上線。出圖後用程式對齊回原圖座標，觀星臺白天寬版的地面另外用程式調回原圖色調
- 錢幣珍品圖用到的真品照片：「崇寧通寶」`data/relics/song__song_chongning.webp`＝維基共享資源 [Chong Ning Tong Bao (崇寧通寶) - Iron 3 Cash (Slender Gold script) - Scott Semans 01.jpg](https://commons.wikimedia.org/wiki/File:Chong_Ning_Tong_Bao_%28%E5%B4%87%E5%AF%A7%E9%80%9A%E5%AF%B6%29_-_Iron_3_Cash_%28Slender_Gold_script%29_-_Scott_Semans_01.jpg)，作者 Scott Semans，授權 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)；改了什麼：去背、調亮、縮尺寸、轉成 webp，沒有用 AI 重畫。**這張不適用 CC BY-NC-SA 4.0**，照 CC BY 3.0。「隋五銖」`data/relics/sui__sui_wuzhu.webp`＝維基共享資源 096 S-253 Sui Wuzhu（CC0，不用標示），去背。11 月 30 日上線時漏了這段標示，12 月 1 日補上

## 五、3D 模型

- 來源：用 Tripo 的 API 把立繪轉成 3D（`tripo_app`、`tripo_anim`），再瘦身放進 App
- 授權：**付費使用者的產出，權利歸開發者。** 依 [Tripo 使用者協議](https://www.tripo3d.ai/terms)（2025 年 7 月 11 日版）第 5.2.2 條，付費使用者擁有輸入和輸出的全部權利（包括使用、修改、散布、授權、營利）
- 權利依據：開發者的 Tripo API 帳戶從 2026 年 11 月 4 日起付費儲值，App 裡的模型都是付費之後生成的；付款紀錄與發票由開發者保存
- 怎麼用：放進園子、星槎甲板、黑洞棋盤等 3D 場景
- 能不能散布：可以。條款限制：不能拿輸出去做和 Tripo 競爭的 3D 生成服務；Tripo 可以為了提供服務而使用、展示這些內容。署名「3D 模型由 Tripo AI 生成」。開發者以 CC BY-NC-SA 4.0 授權給大家
- 狀態：**已確認**。輸入圖是 AI 生成的，第四項的說明也適用

## 六、背景音樂

- 來源：13 個朝代共 91 首，另有黑洞篇、開場、電影、觀星臺、西市茶坊、地底漕倉等配樂，合計約 110 首，都是 Google 的音樂模型 Lyria 生成，曲名是開發者取的。是 AI 製作的音樂，不是真人演奏。
  - 除了宋朝古琴第 1 首〈茶煙〉（`bgm/song/qin_1.mp3`），全部由付費的 Gemini API（`lyria-3.5`）生成。
  - 〈茶煙〉是開發者 2026 年 11 月 5 日在 Gemini App（消費者版、付費方案）做的試聽曲；11 月 26 日已用同一份提示詞改走 API 重做，開發者試聽後替換。
- 授權：Google 不主張生成內容的所有權（[Gemini API 附加條款](https://ai.google.dev/gemini-api/terms)、[Google 服務條款](https://policies.google.com/terms)）。開發者能主張的部分以 CC BY-NC-SA 4.0 授權
- 怎麼用：只在 App 裡依朝代、場景播放，免費；不單獨販售、不上串流平台、不拿去訓練模型
- 能不能散布：**條款沒有明文允許，也沒有明文禁止**。[Google APIs 服務條款](https://developers.google.com/terms)第 5.e 條限制把「從 API 回傳的內容」散布、販售或公開展示給第三方，除非內容擁有者或法律明確允許；這一條適不適用於模型生成的音樂，條款沒有寫清楚。Google 官方論壇有人問過同樣的問題，截至核對日沒有官方答覆
- 狀態：**待確認**。開發者 11 月 26 日決定向 Google 詢問，收到回覆後存進授權紀錄並更新這一段；詳細見〈AI 素材的使用條款〉（[ai-assets.md](ai-assets.md)）
- 樂器名稱（例如元朝的「馬頭琴」）只是配樂的風格，不代表那個朝代真的有這個樂器，見〈文史考據〉

## 七、走棋音效

- 來源：`data/sfx/` 共 60 檔（20 種音色 × 走子、吃子、變化），全部是程式合成（濾波器、衰減正弦波加雜訊的數學合成），沒有錄音，也沒有下載別人的素材。App 另有程式即時合成的走棋聲
- 授權：自有，CC BY-NC-SA 4.0
- 怎麼用：選了才下載
- 能不能散布：可以
- 狀態：**已確認**

## 八、語音報棋

- 「吃！」「將軍！」用手機系統內建的語音即時朗讀（iPhone 是 iOS 系統語音<!--web-only-->，Android 是手機的文字轉語音<!--/web-only-->，網頁版是瀏覽器提供的語音），App 不附任何語音檔
- 授權：系統語音由手機或瀏覽器提供，不隨 App 散布
- 狀態：**已確認**

## 九、棋譜資料

- 來源：明清古譜（《適情雅趣》《橘中秘》《梅花譜》、古典開局譜、古典殘局排局譜）、許銀川對局、1976 年起特級大師對局、1956～2019 年比賽對局，數位資料都來自 GitHub 社群資料庫 [chasoft/community-xiangqi-games-database](https://github.com/chasoft/community-xiangqi-games-database)（2026 年 10 月 29 日下載）。顯示時拿掉或改寫部分比賽、隊伍名稱裡的企業冠名，原始資料不改
- 授權：該倉庫沒有 LICENSE 檔，README 寫歡迎大家貢獻、fork；2026 年 7 月已被擁有者封存（唯讀）。明清古書本身早已不受著作權保護；棋局著法是事實；數位整理和資料庫的選編方式沒有標示授權
- 怎麼用：收著法和對局資訊；局名有「評」字的現代講評都排除，不收。《橘中秘》《梅花譜》古典開局譜原本帶的評註（有些是現代網友加的註，來源與授權查不到），2026 年 12 月 2 日起全部拿掉，等逐條查出是古書原注還是現代加注、授權清楚後，才決定要不要加回；《適情雅趣》保留每局後面的勝負短註（例如「紅棄雙車、兵，馬炮勝」），許銀川對局保留賽事名稱、日期這類對局資訊
- 狀態：**詢問中**。2026-11-17 已向資料庫作者說明本 App 的用法並詢問授權，收到回覆後更新這一項

### 今局新篇（64 局，2026 年 12 月 16 日起）

- 來源：當代賽事與直播對局的解說影片。63 局出自「老張聊象棋」的解說影片，1 局出自「許銀川象棋直播精選」；其中 5 局是從 Facebook 社團「象棋春秋」看到的分享。每一局的開局說明都寫明影片作者，並附影片連結（YouTube 或 Facebook）
- 授權：棋局著法是事實；影片和解說是影片作者的作品
- 怎麼用：只收著法和對局資訊（誰對誰、哪個比賽）。著法是從影片畫面一步一步轉錄的，每一步都檢查過合法，並用 Pikafish 逐步校驗；註解是本 App 自己寫的，不是影片解說的原話
- 能不能隨 App 散布：App 裡只有著法、對局資訊和本 App 寫的註解，不含影片、影片畫面或解說原話

## 十、題庫

- 一盞茶殘局 621 題（古譜 511、特級大師實戰 110）、測驗題：古譜題取自上面的古譜，答案由 Pikafish 計算；新手題是程式擺出的基本題；悶宮專題、大師對局題是程式從終局倒推或從大師對局挑出，都經過 Pikafish 驗證
- 「妙棋精選」：程式從大師對局裡挑出、再用引擎驗證
- 測驗講解、故事題：開發者構思，AI（Claude、Gemini、ChatGPT）協助撰寫，開發者審過
- 授權：自有（© 陳泓昇），講解和故事題文字以 CC BY-NC-SA 4.0 授權；底下用到的棋局資料見第九項（不在這個授權範圍內）
- 狀態：自有部分 **已確認**；所依據的棋譜資料見第九項

## 十一、文字資料

### 殺法、術語

- 來源：殺法名稱參考 [Wikibooks「中國象棋／基本殺法列表」](https://zh.wikibooks.org/wiki/中国象棋/基本杀法列表)
- 授權：CC BY-SA 4.0（該頁頁尾標示）
- 怎麼用：只參考名稱；說明文字是自己寫的，例局是程式照說明擺出、再用規則程式驗證，不是棋書的棋譜。`terms.json` 有寫明來源
- 狀態：**已確認**

### 特級大師小傳（`gmbios.json`，72 位）

- 來源：每位都附了來源網址：中文維基百科（78 筆）、廣東象棋網 gdchess.com（21 筆）、互動百科（18 筆）、新華網、澎湃新聞等
- 授權：維基百科是 CC BY-SA；其他網站各有著作權。小傳是根據這些資料改寫的，不是原文照抄。這份檔**不以**本 App 的 GPL 或 CC BY-NC-SA 授權，照原來源的條件
- 狀態：**已確認**。改寫自上列來源，不是原文照抄；每篇小傳在畫面上的生平卡最下面標「資料來源：」，照資料檔的來源欄位逐一列出並附連結（72 篇都有來源）

### 故事、角色、對白、棋史說明

- 來源：開發者構思，AI（Claude、Gemini、ChatGPT）協助撰寫，開發者審過。故事裡有歷史人物和朝代背景，但情節是虛構創作。哪些是史實、哪些是傳說或創作，見〈文史考據〉
- 授權：© 陳泓昇，資料檔裡的以 CC BY-NC-SA 4.0 授權（寫在程式檔裡的介面文字、場景小故事和對白是 GPL-3.0-or-later，見本頁開頭〈分界〉）
- 狀態：自有 **已確認**；AI 協助的部分，各 AI 平臺條款都不主張生成內容的所有權（見第四項）

### 問小帥用到的外部資料

- 百科摘要：中文維基百科（CC BY-SA 4.0），畫面會標「資料來源：維基百科」並附原文連結。**已確認**
- 天氣：Open-Meteo。資料是 CC BY 4.0，要標出處；免費的 API 只限非商業使用。畫面會標「資料來源：Open-Meteo」。[Open-Meteo 條款](https://open-meteo.com/en/terms)。在 App 維持非商業的前提下 **已確認**

## 十二、網站與服務（不是素材）

- 網站：GitHub Pages。圖片和大檔：Cloudflare Pages。線上大廳：EMQX 雲端服務。帳號登入與雲端存檔：Cloudflare Workers、R2，登入用 Apple、Google 提供的登入。棋社（由伺服器開關控制，還沒開放時看不到）：Cloudflare Workers、D1。意見回饋：Google 表單。這些是服務供應商，不是 App 的素材，資料處理見〈隱私與資料使用〉。

## 授權全文與參與方式

- 本 App 程式碼：GPL-3.0-or-later，全文 [LICENSE](https://github.com/raysonchen2023-cloud/xiangqi-lab/blob/main/LICENSE)；原始碼與組裝、測試方法 [source/](https://github.com/raysonchen2023-cloud/xiangqi-lab/tree/main/source)
- 本 App 自製素材：CC BY-NC-SA 4.0，說明 [LICENSE-ASSETS.md](https://github.com/raysonchen2023-cloud/xiangqi-lab/blob/main/LICENSE-ASSETS.md)
- 第三方清單：[NOTICE.md](https://github.com/raysonchen2023-cloud/xiangqi-lab/blob/main/NOTICE.md)
- 第三方程式庫、引擎、字型的授權全文：[licenses/](https://raysonchen2023-cloud.github.io/xiangqi-lab/licenses/README.md)
- 想回報錯誤或勘誤：[參與《象棋千秋》](https://github.com/raysonchen2023-cloud/xiangqi-lab/blob/main/CONTRIBUTING.md)（公開倉庫只收問題回報 Issue，不收 Pull Request；程式可以依 GPL 自己 fork 修改）

## 詢問中的事項

1. chasoft 棋譜資料庫：已向資料庫作者說明本 App 的用法並詢問授權，等回覆。
