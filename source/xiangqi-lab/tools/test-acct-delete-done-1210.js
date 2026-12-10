// 12/10 建置 15 驗收（W78，iMac Claude 2，iPad 11 吋）：在開頭畫面的帳號面板刪除帳號，完成和失敗的提示都被蓋住，看不到結果。
// 驗：①刪除成功：清掉登入、開「帳號已刪除」視窗 ②伺服器沒回 deleted、401、連不上：不寫成功、登入還在、有提示 ③開頭畫面開著視窗時，提示在標題和視窗上面 ④英文 ⑤改壞驗證
// 用法：node source/run-tests.js test-acct-delete-done-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db");
const rd = f => fs.readFileSync(path.join(DB, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("m/07m6-acct.js").replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="https://acct.test";'), I18N = rd("m/07i18n.js"), CSS = rd("m.css");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 走真的 acctDelete：第一個視窗按「繼續」→ 第二個視窗按「刪除帳號」→ 伺服器回 res（null＝連不上） */
async function del(res, S) {
  const ls = new Map(), modals = [], toasts = [], calls = [];
  const store = { get(k, d) { const v = ls.get(k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set(k, JSON.stringify(v)) } };
  store.set("acct", { provider: "apple", uid: "u1", session: "S", expiresAt: Date.now() + 864e5, lastSync: 0, version: 1, hash: "" });
  const ctx = vm.createContext({ console, TextEncoder, TextDecoder, store, XF_DROP: [], navigator: { onLine: true }, location: { hash: "#/" }, window: {}, AbortSignal,
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], head: { append() {} }, createElement: () => ({}), addEventListener() {} },
    setTimeout: (f, ms) => { if (ms === 60) f(); return 0 }, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, vibrate() {}, esc: String,
    modal: (h, b) => { modals.push({ h, b }) }, toast: t => toasts.push(t),
    fetch: async (u, o) => { calls.push(o.method + " " + u); if (!res) throw new Error("offline"); return { status: res[0], json: async () => res[1] } } });
  vm.runInContext(S || SRC, ctx); vm.runInContext("acctDelete()", ctx);
  modals[0].b[0][1](); assert.equal(modals.length, 2, "要有第二次確認"); assert.deepEqual(calls, [], "確認前不可以送出刪除");
  await modals[1].b[0][1]();
  assert.deepEqual(calls, ["DELETE https://acct.test/v1/account"]);
  return { done: modals.slice(2), toasts, acct: store.get("acct", null) };
}
async function chkOk(S) {
  const r = await del([200, { deleted: true }], S);
  assert.equal(r.acct, null, "登入要清掉"); assert.equal(r.done.length, 1, "要開完成視窗"); assert.match(r.done[0].h, /<h2>帳號已刪除<\/h2>/); assert.equal(r.done[0].b[0][0], "好");
}
async function chkFail(S) {
  for (const [res, acct] of [[[500, {}], true], [[200, {}], true], [[401, {}], null], [null, true]]) {
    const r = await del(res, S), n = JSON.stringify(res);
    assert.equal(r.done.length, 0, "沒刪成不可以說已刪除：" + n); assert.equal(r.toasts.length, 1, "失敗要有提示：" + n);
    if (acct) assert.ok(r.acct, "沒刪成要留著登入：" + n);
  }
}
/* 開頭畫面＋視窗開著時，同時符合的規則照「權重、再看先後」算出提示最後的層級 */
function chkCss(C) {
  const all = [["body.xqt-on .toast", 21], ["html .toast", 11], ["body:has(> .modal) > .toast", 21], ["body.xqt-on:has(> .modal) > .toast", 31]], hit = [];
  for (const [sel, w] of all) { let i = -1; while ((i = C.indexOf(sel + "{z-index:", i + 1)) >= 0) { if (/[\w.)-]\s*$/.test(C.slice(Math.max(0, i - 1), i))) continue; hit.push([w, i, +C.slice(i + sel.length + 9).match(/^\d+/)[0]]) } }
  hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const m = +C.match(/body\.xqt-on \.modal\{z-index:(\d+)/)[1]; assert.equal(m, 10000);
  assert.ok(hit.at(-1)[2] > m, "提示 " + hit.at(-1)[2] + " 被視窗 " + m + " 蓋住");
}
test("①刪除成功：清掉登入，開「帳號已刪除」視窗", () => chkOk());
test("②刪除失敗、過期、連不上：不說成功，有提示", () => chkFail());
test("③開頭畫面開著視窗時，提示在最上面", () => chkCss(CSS));
test("④英文", () => { for (const k of ["帳號已刪除", "雲端的帳號和存檔已經刪掉。這支手機的進度還在，現在是訪客。"]) { assert.ok(SRC.includes(k)); assert.match(I18N.slice(I18N.indexOf(JSON.stringify(k) + ':"') + JSON.stringify(k).length), /^:"[A-Z][^"]+"/) } });
test("⑤改壞驗證：拿掉完成視窗、不看 deleted、拿掉提示層級，都要抓到", async () => {
  await assert.rejects(() => chkOk(swap(SRC, "modal(`<div class=\"em\">✔</div><h2>帳號已刪除</h2>", "(()=>{})(`<div class=\"em\">✔</div><h2>帳號已刪除</h2>")), /要開完成視窗/);
  await assert.rejects(() => chkFail(swap(SRC, "if(r.st===200&&r.j.deleted)", "if(r.st===200)")), /不可以說已刪除/);
  assert.throws(() => chkCss(swap(CSS, "body.xqt-on:has(> .modal) > .toast{z-index:10001}", "")), /9995 被視窗/);
});
