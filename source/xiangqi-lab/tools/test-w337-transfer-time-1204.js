// W337（12/04，P3）：換手機新手機端「用舊手機的資料取代這支手機？」視窗裡「收到 N 筆資料（…產生）」的時間，
//   原本 new Date(D.at).toLocaleString() 跟著裝置語系和時區；改成照 App 介面語言（07i18n.js 的 i18nLang）、固定臺灣時間。
// 從 05b-save.js 切出 xf4AtStr 和 xf4Recv、從 07i18n.js 切出 i18nLang，放進 vm 跑（假的 store、sheet、modal、xf4Fetch），
//   把行程時區設成紐約（臺灣以外），看視窗裡寫的是不是臺灣時間。不開瀏覽器、不連伺服器。
// 用法：node --test source/xiangqi-lab/tools/test-w337-transfer-time-1204.js
"use strict";
process.env.TZ = "America/New_York";   /* 裝置時區不是臺灣：舊寫法會跟著它跑 */
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M_DIR = path.join(__dirname, "../../xiangqi-db/m");
const rd = f => fs.readFileSync(path.join(M_DIR, f), "utf8").replace(/\r\n/g, "\n");
const SAVE = rd("05b-save.js"), I18N = rd("07i18n.js");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };
const AT = Date.UTC(2026, 11, 3, 16, 5);   /* UTC 2026-12-03 16:05＝臺灣 2026-12-04 00:05＝紐約 12/03 11:05 */

/* src：可換成改壞的版本做對照 */
function boot(lang, src) {
  src = src || SAVE;
  const ui = { modals: [], msgs: [] };
  const els = {}, b = { innerHTML: "", querySelector: q => els[q] || (els[q] = { value: q === "#xfC" ? "ABCDE-FGHJK" : "", textContent: "", onclick: null, addEventListener() { } }) };
  const ctx = { console, OFF: true, window: {}, crypto: { subtle: {} }, XQNet: {}, XQSave: {}, XF4_LEN: 10, XF4_OLD: "舊碼",
    store: { get: (k, d) => k === "lang" ? lang : d }, toast: t => ui.msgs.push(t),
    xfNorm: s => String(s).replace(/[^A-Z0-9]/gi, "").toUpperCase(),
    xf4Fetch: async () => ({ D: { at: AT, data: { a: 1, b: 2, c: 3 }, games: { g: [1, 2] } } }),
    sheet: (t, f) => f(b), modal: (h, btns) => ui.modals.push(h), xf4Apply: () => { } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(cut(I18N, "function i18nLang(){", "\nfunction i18nCur(") + "\n" + cut(src, "function xf4AtStr(", "\nasync function xf4Apply(") + "\nthis.xf4AtStr=typeof xf4AtStr===\"function\"?xf4AtStr:null;this.xf4Recv=xf4Recv;", ctx);
  return { ctx, ui, b, els };
}
async function dialog(lang, src) {
  const B = boot(lang, src); await B.ctx.xf4Recv(); await B.els["#xfGo"].onclick();
  assert.equal(B.ui.modals.length, 1, "要跳出取代確認視窗"); return B.ui.modals[0];
}
const inner = h => /收到 3 筆資料、2 盤棋譜（([^）]*) 產生）/.exec(h);

test("前提：行程時區真的不是臺灣（舊寫法會出紐約時間）", () => {
  assert.equal(new Date(AT).getHours(), 11);
});

test("中文介面：寫臺灣時間 2026/12/04 00:05（UTC 16:05 加 8 小時、跨到隔天）", async () => {
  const m = inner(await dialog(null)); assert.ok(m, "視窗要有「收到 3 筆資料、2 盤棋譜（… 產生）」");
  assert.equal(m[1], "2026/12/04 00:05");
});

test("英文介面（store lang＝en）：寫 Dec 4, 2026, 00:05，一樣是臺灣時間", async () => {
  const m = inner(await dialog("en")); assert.ok(m);
  assert.equal(m[1], "Dec 4, 2026, 00:05");
});

test("store 不是 en（zh、沒設定、亂值）都照中文寫", () => {
  for (const l of ["zh", null, "fr"]) assert.equal(boot(l).ctx.xf4AtStr(AT), "2026/12/04 00:05", String(l));
});

test("其他時間點：月初、正午、年底跨年都是 +8 小時", () => {
  const f = boot(null).ctx.xf4AtStr, e = boot("en").ctx.xf4AtStr;
  assert.equal(f(Date.UTC(2026, 0, 1, 4, 30)), "2026/01/01 12:30");
  assert.equal(f(Date.UTC(2026, 11, 31, 15, 59)), "2026/12/31 23:59");
  assert.equal(f(Date.UTC(2026, 11, 31, 16, 0)), "2027/01/01 00:00");
  assert.equal(e(Date.UTC(2026, 6, 9, 1, 7)), "Jul 9, 2026, 09:07");
});

test("時間戳壞掉（沒有、0、字串亂碼）不丟錯、寫「—」", () => {
  const f = boot(null).ctx.xf4AtStr;
  for (const t of [undefined, 0, "x", NaN]) assert.equal(f(t), "—", String(t));
});

test("改壞驗證：視窗換回 new Date(D.at).toLocaleString()，中文、英文都抓得到", async () => {
  const bad = SAVE.replace("（${xf4AtStr(D.at)} 產生）", "（${new Date(D.at).toLocaleString()} 產生）");
  assert.notEqual(bad, SAVE, "要換得到");
  for (const l of [null, "en"]) {
    const m = inner(await dialog(l, bad)); assert.ok(m);
    assert.notEqual(m[1], l ? "Dec 4, 2026, 00:05" : "2026/12/04 00:05", "舊寫法不該剛好對");
  }
});
