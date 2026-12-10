// 12/10 App Store 1.2（建置 13）第三次 5.1.1(v)（W78，iMac Claude 2）：刪除區只在登入後才畫，訪客整個 App 看不到「刪除帳號」。
// 驗：①訪客、登入過期都看得到刪除區 ②點了先開說明視窗，給這個平台能用的登入鈕，不呼叫刪除 API ③登入後仍是原本那顆，不重複出現
//     ④沒有登入方式、兒童模式不出現 ⑤英文字典 ⑥改壞驗證
// 用法：node source/run-tests.js test-acct-guest-delete-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("07m6-acct.js").replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="https://acct.test";'), I18N = rd("07i18n.js");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 假頁面：login＝"live" 已登入、"old" 登入過期、沒給＝訪客。帳號卡用 innerHTML 裡的 id 找按鈕，點得到才算接上 */
function page(opt, S) {
  opt = opt || {};
  const ls = new Map(), modals = [], calls = [], logins = [];
  const store = { get(k, d) { const v = ls.get(k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set(k, JSON.stringify(v)) } };
  if (opt.login) store.set("acct", { provider: "apple", uid: "u1", session: "S", expiresAt: Date.now() + (opt.login === "live" ? 864e5 : -1000), lastSync: 0, version: 1, hash: "" });
  if (opt.kid) store.set("fmCfg", { kid: true });
  const ctx = vm.createContext({
    console, TextEncoder, TextDecoder, store, XF_DROP: [], navigator: { onLine: true }, location: { hash: "#/settings" }, window: {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], head: { append() {} }, createElement: () => ({}), addEventListener() {} },
    setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, modal: (h, b) => modals.push({ h, b }), toast() {}, esc: s => String(s), vibrate() {},
    fetch: async (u, o) => { calls.push(o.method + " " + u); return { status: 200, json: async () => ({}) } }, LOGINS: logins,
  });
  vm.runInContext(S || SRC, ctx);
  vm.runInContext("acctProviders=()=>" + JSON.stringify(opt.prov || ["apple", "google"]) + ";acctLogin=p=>{LOGINS.push(p)}", ctx);
  const btn = {}, card = { innerHTML: "", querySelectorAll: () => [], querySelector(s) { const id = s.slice(1); return this.innerHTML.includes(`id="${id}"`) ? (btn[id] = btn[id] || {}) : null } };
  ctx.CARD = card; vm.runInContext("acctSetFill(CARD)", ctx);
  return { html: card.innerHTML, btn, modals, calls, logins };
}
const zones = h => h.split('class="acc-dz"').length - 1;

function chkGuest(S) {
  for (const login of [undefined, "old"]) {
    const P = page({ login }, S);
    assert.equal(zones(P.html), 1, "訪客要有一個刪除區"); assert.match(P.html, /🗑 刪除帳號/); assert.match(P.html, /id="accDelG">刪除帳號</);
    assert.equal(typeof P.btn.accDelG.onclick, "function", "按鈕要接上"); P.btn.accDelG.onclick();
    assert.equal(P.modals.length, 1); assert.match(P.modals[0].h, /先登入，再刪除帳號/);
    assert.deepEqual(Array.from(P.modals[0].b, b => b[0]), ["以 Apple 登入", "以 Google 登入", "取消"]);
    assert.deepEqual(Array.from(P.modals[0].b, b => b[2]), ["accm-apple", "accm-google", true], "登入鈕要有自己的樣式，不套主題紅色");
    P.modals[0].b[0][1](); assert.deepEqual(P.logins, ["apple"]);
    assert.deepEqual(P.calls, [], "訪客這顆不可以呼叫帳號伺服器");
  }
}
function chkOthers(S) {
  const L = page({ login: "live" }, S);
  assert.equal(zones(L.html), 1); assert.match(L.html, /id="accDel"/); assert.ok(!L.html.includes("accDelG"), "登入後不出訪客那顆");
  L.btn.accDel.onclick(); assert.match(L.modals[0].h, /刪除帳號？/);
  const A = page({ prov: ["apple"] }, S); A.btn.accDelG.onclick(); assert.deepEqual(Array.from(A.modals[0].b, b => b[0]), ["以 Apple 登入", "取消"]);
  const N = page({ kid: true }, S); assert.equal(zones(N.html), 0, "兒童模式不出現");
  assert.equal(zones(page({ prov: [] }, S).html), 0, "沒有登入方式不出現");
}
test("①②訪客、登入過期：看得到刪除帳號，點了帶去登入，不呼叫刪除", () => chkGuest());
test("③④登入後維持原本那顆；只有 Apple 就只給 Apple；兒童模式、沒有登入方式不出現", () => chkOthers());
test("⑤英文字典有新字串，英文不是空的", () => {
  for (const k of ["訪客沒有雲端帳號。之前登入過的話，先登入同一個帳號，再刪除。", "先登入，再刪除帳號", "你現在是訪客。請用之前的帳號登入，登入後在同一個地方按「刪除帳號」。"]) {
    assert.ok(SRC.includes(k), "畫面上沒有這句：" + k);
    const i = I18N.indexOf(JSON.stringify(k) + ':"'); assert.ok(i >= 0, "07i18n 少了：" + k);
    assert.match(I18N.slice(i + JSON.stringify(k).length + 1), /^"[A-Z][^"]{8,}"/, "英文是空的：" + k);
  }
});
test("⑤b Apple 登入鈕照 Apple 規範：黑底白字", () => assert.match(SRC, /\.modal \.mb \.btn\.accm-apple\{background:#000;color:#fff;/));
test("⑥改壞驗證：訪客不畫、按鈕沒接、直接走刪除、沒有登入方式也畫，都要抓到", () => {
  const dz = '${acctProviders().length?ACCT_DZ_GUEST:""}', on = ';on("#accDelG",acctDeleteGuest)';
  assert.throws(() => chkGuest(swap(SRC, dz, "")));
  assert.throws(() => chkGuest(swap(SRC, on, "")));
  assert.throws(() => chkGuest(swap(SRC, on, ';on("#accDelG",acctDelete)')));
  assert.throws(() => chkOthers(swap(SRC, dz, "${ACCT_DZ_GUEST}")));
  assert.throws(() => chkGuest(swap(SRC, ',"accm-"+p]', "]")));
});
