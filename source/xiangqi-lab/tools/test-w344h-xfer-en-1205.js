// W344(h)（12/05 iMac Claude 2，hsimac 期間代 Windows Claude 2 的 P3 雜項）：
// 換機收資料的確認視窗（m/05b-save.js xf4Recv）「收到 N 筆資料、M 盤棋譜（時間 產生）。」切英文時整句還是中文。
// 修法：m/07i18n.js 的 I18N_PAT 加一條句型。時間 xf4AtStr 已經依語言排好（英文是「Dec 5, 2026, 00:40」），原樣帶過。
// 檢查：05b-save.js 的視窗真的長這個樣子（照原始碼組出那段字），再用 07i18n 純函式區實跑 i18nText：有棋譜、沒棋譜、單數都翻得出、沒有中文。
// 不開瀏覽器。用法 node source/run-tests.js test-w344h-xfer-en-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const SAVE = M("05b-save.js"), I = M("07i18n.js");
function tr() {
  const i = I.indexOf("#I18N-PURE-BEGIN"), j = I.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(I.slice(I.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx); return ctx.R.i18nText;
}
/* 照 05b-save.js 的樣板組出畫面上的那段字（樣板改了這裡會先紅，提醒句型要跟著改） */
const TPL = "收到 ${n} 筆資料${ng?`、${ng} 盤棋譜`:\"\"}（${xf4AtStr(D.at)} 產生）。";
const make = (n, ng, at) => `收到 ${n} 筆資料${ng ? `、${ng} 盤棋譜` : ""}（${at} 產生）。`;

test("05b-save.js 換機確認視窗的句子還是這個樣子", () => {
  const k = SAVE.indexOf("async function xf4Recv"); assert.ok(k >= 0, "找不到 xf4Recv");
  assert.ok(SAVE.indexOf(TPL, k) > k, "xf4Recv 的「收到 N 筆資料」樣板改了，07i18n 的句型要跟著改");
});

test("英文：有棋譜、沒棋譜、單數都翻得出，時間原樣帶過，結果沒有中文", () => {
  const T = tr(), at = "Dec 5, 2026, 00:40";
  assert.equal(T(make(37, 12, at)), "Received 37 items and 12 game records (created Dec 5, 2026, 00:40).");
  assert.equal(T(make(37, 0, at)), "Received 37 items (created Dec 5, 2026, 00:40).");
  assert.equal(T(make(1, 1, at)), "Received 1 item and 1 game record (created Dec 5, 2026, 00:40).");
  for (const s of [make(37, 12, at), make(2, 0, at)]) assert.doesNotMatch(T(s) || "中", /[一-鿿]/, "翻不出來：" + s);
});
