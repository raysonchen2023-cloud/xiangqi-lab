# 授權全文

《象棋千秋》用到的第三方程式庫與字型，授權全文都放在這個資料夾（從各專案上游原檔下載，2026-11-12）。每一項的來源、用途、能不能散布與目前狀態，請看 [素材與授權](../data/docs/credits.md)。

| 項目 | App 裡的檔案 | 授權 | 全文 |
|---|---|---|---|
| three.js r149 | `three.min.js`、`GLTFLoader.mjs`、`BufferGeometryUtils.mjs` | MIT | [three.js-MIT.txt](three.js-MIT.txt) |
| jsQR 1.4.0 | `jsQR.min.js` | Apache-2.0 | [jsQR-Apache-2.0.txt](jsQR-Apache-2.0.txt) |
| QRCode.js（davidshimjs） | `qrcode.min.js` | MIT | [qrcodejs-MIT.txt](qrcodejs-MIT.txt) |
| opencc-js | `opencc-cn2t.js`、`opencc-t2cn.js` | MIT | [../LICENSE-opencc-js.txt](../LICENSE-opencc-js.txt) |
| OpenCC 轉換字典（opencc-js 內含，Copyright Carbo Kuo (BYVoid) and contributors） | 同上 | Apache-2.0 | [OpenCC-dictionary-Apache-2.0.txt](OpenCC-dictionary-Apache-2.0.txt) |
| meshoptimizer 解碼器 0.24 | `meshopt_decoder.mjs`（赤壁 3D 軍議解壓縮模型用） | MIT | [../LICENSE-meshoptimizer.txt](../LICENSE-meshoptimizer.txt) |
| Pikafish 引擎 | `engine/pikafish.wasm`、`pikafish.js` | GPL-3.0 | [../LICENSE-Pikafish-GPL3.txt](../LICENSE-Pikafish-GPL3.txt) |
| Pikafish 神經網路權重 | `engine/pikafish.nnue` | Pikafish NNUE 授權 | [../NNUE-License.md](../NNUE-License.md) |
| 芫荽 Iansui | `xq-*.woff2`（子集） | SIL OFL 1.1 | [font-Iansui-OFL.txt](font-Iansui-OFL.txt) |
| 全字庫正楷體（國家發展委員會） | 同上 | SIL OFL 1.1（擇一採用） | [font-TWKai-OFL.txt](font-TWKai-OFL.txt) |
| 霞鶩文楷 TC | 同上 | SIL OFL 1.1 | [font-LXGWWenKaiTC-OFL.txt](font-LXGWWenKaiTC-OFL.txt) |
| 源流明體 GenRyuMin | 同上 | SIL OFL 1.1 | [font-GenRyuMin-OFL.txt](font-GenRyuMin-OFL.txt) |
| 朱雀仿宋 | 同上 | SIL OFL 1.1 | [font-Zhuque-OFL.txt](font-Zhuque-OFL.txt) |
| 仙人掌明體 Cactus Serif | 同上 | SIL OFL 1.1 | [font-CactusSerif-license.md](font-CactusSerif-license.md) |
| 源雲明體 GenWanMin | 同上 | SIL OFL 1.1 | [font-GenWanMin-OFL.txt](font-GenWanMin-OFL.txt) |

字型都只取 App 用到的字做成子集，並照 OFL 規定改了字型內部名稱，不沿用原本的保留字型名。

本 App 自己的程式碼是 GNU GPL 第 3 版或（由你選擇）任何更新的版本（`GPL-3.0-or-later`，[../LICENSE](../LICENSE)），寫在程式檔裡的介面文字、場景小故事和對白也算程式；開發者自製的素材（`data/` 底下的圖片、3D 模型、音樂、長篇劇情等，含 AI 協助生成的）是 CC BY-NC-SA 4.0（[../LICENSE-ASSETS.md](../LICENSE-ASSETS.md)）。特級大師小傳 `data/gmbios.json` 和語音 12 檔 `data/voice/` 不在這兩種授權裡，照原來源的條件。各 AI 服務的條款見 [AI 素材與授權條款](../data/docs/ai-assets.md)。
