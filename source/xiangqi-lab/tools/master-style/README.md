# 幻影棋客大師棋風（十種）

開發者 12/11 選單：「開局庫＋權重＋逐步吻合度」「虛構名號，不寫本名」「照對局數挑、避開笑面掌櫃的取材」「跟現有棋風一樣 10～16 級」。

Pikafish 的權重不重新訓練；「學一位大師」是學他的**選擇**：

1. **extract.js**：從公開比賽棋譜（網站 `data/gmgames.json`，1976 起有特級大師參賽的對局）抽這位大師自己走的前 20 手做開局庫（局面出現 ≥ 2 次才收），再抽 3000 個出庫後的中局局面和他實際走的那步。
2. **annotate.js**：原生 Pikafish（深度 12、MultiPV 8）替每個局面列候選；他走的那步不在候選裡就用 `searchmoves` 單獨算。
3. **fit.js**：條件 logit——在 Pikafish 候選（最佳 250 分以內）裡，他選哪一步 ∝ exp(β·分差/100 + Σ w·棋風特徵)。特徵是 `src/local.js` STYLE2 的同一份 `feats`（將軍、吃子、過河、壓九宮、回防、兌子、棄子、捉無根子、挺兵……）。先十位合起來擬合，再各自擬合；換算成「願意為這個特徵讓幾分」寫進 `KM_MST_W`（ALPHA＝3 放大個人跟十位平均的差）。門檻＝他實際讓分的第 90 百分位（30～80 分）。同時算逐步吻合度（他的著法＝Pikafish 最佳的比例）。
4. **calib.js**＋**worker.js**：自我對局校準，標準跟 `style-train` 一樣——對同級預設驗證 100 盤得分 ≥ 0.44 才收；k 依序試 3、2、1、0.5，先過的收（棋風越明顯越好）。結果寫進 `KM_MST_TUNE`。
5. **books/**：十份開局庫，發布時複製到網站 `data/masters/<id>.json`（App 第一次輪到大師走時才下載，下載不到就直接叫引擎）。

取材對照（id → 棋譜裡的棋手名）只放在跑工具那台機器的 `MASTERS` 檔，倉庫和畫面都不寫本名。

## 跑法

```
GAMES=<gmgames.json> MASTERS=<masters.json> OUT=<x> node extract.js
PIKAFISH=<原生 pikafish> IN=<x> IDS=m01,…,m10 DEPTH=12 NW=9 node annotate.js
ALPHA=3 L2M=0.005 IN=<x> IDS=m01,…,m10 node fit.js
PIKAFISH=<原生 pikafish> BOOKS=<x> OUT=<calib> IDS=m01,…,m10 VAL=100 BASE=40 NW=9 node calib.js 10,11,12,13,14,15,16
OUT=<calib> FIT=<x>/fit.json node report.js      # 印 KM_MST_TUNE 和量化比較表
```
