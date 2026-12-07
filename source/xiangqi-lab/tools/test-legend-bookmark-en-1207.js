// 12/07 W63 Duo 英文商店截圖（iMac Claude 1 P3 雜項）：石桌往事的書籤卡「🔖 讀到第一回」切英文還是中文。
// 原因：07-legend.js 用 CNUM(回數) 組「讀到第X回」，英文外掛字典只有「石桌往事讀到第一回」整句。
// 修法：m/07i18n.js 的 I18N_PAT 加一條「讀到第X回」→「Bookmark: Chapter N」。回目標題是故事正文，照舊不翻。
// 檢查：① 07-legend.js 書籤卡的樣板還是這個樣子；② 用 07i18n 純函式區實跑 i18nText，CNUM 組出的 1～36 回都翻得出、沒有中文；③ 改壞驗證：拿掉這條句型就翻不出來。
// 不開瀏覽器。用法 node source/run-tests.js test-legend-bookmark-en-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const LEG = M("07-legend.js"), I = M("07i18n.js");
const PAT = '  [/^讀到第([一二三四五六七八九十]{1,3})回$/,m=>{const n=i18nCnNum(m[1]);return n?"Bookmark: Chapter "+n:null}],\n';
function tr(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx); return ctx.R.i18nText;
}
/* 07-legend.js 的 CNUM 照原始碼取出來跑，回數寫法改了這裡會跟著變 */
function cnum() {
  const m = LEG.match(/^const CNUM=(n=>\{.*\});?$/m); assert.ok(m, "找不到 07-legend.js 的 CNUM");
  return vm.runInNewContext("(" + m[1] + ")");
}

test("① 07-legend.js 書籤卡還是用「讀到第」＋CNUM＋「回」組字", () => {
  assert.ok(LEG.includes('"讀到第"+CNUM(cur)+"回"'), "書籤卡樣板改了，07i18n 的句型要跟著改");
});

test("② 英文：第 1～36 回的書籤都翻得出，沒有中文；圖示 🔖 帶著也行", () => {
  const T = tr(I), C = cnum();
  assert.equal(T("讀到第一回"), "Bookmark: Chapter 1");
  assert.equal(T("讀到第十二回"), "Bookmark: Chapter 12");
  assert.equal(T("讀到第三十六回"), "Bookmark: Chapter 36");
  for (let n = 1; n <= 36; n++) { const s = "讀到第" + C(n) + "回", r = T(s); assert.equal(r, "Bookmark: Chapter " + n, "翻不對：" + s) }
  assert.doesNotMatch(T("🔖 讀到第二回") || "中", /[一-鿿]/, "帶圖示的整段也要翻得出");
});

test("③ 改壞驗證：拿掉這條句型，「讀到第一回」就翻不出來", () => {
  assert.equal(I.split(PAT).length - 1, 1, "改壞驗證換不到那條句型");
  const T = tr(I.replace(PAT, () => ""));
  const r = T("讀到第一回");
  assert.ok(r == null || /[一-鿿]/.test(r), "沒有這條句型時應該翻不出來（對照組），實際：" + r);
});
