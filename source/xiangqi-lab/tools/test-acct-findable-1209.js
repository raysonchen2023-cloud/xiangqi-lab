// 12/09 App Store 1.1（建置 9）5.1.1(v) 第二次退件：評審在 iPad 上找不到刪除帳號（iMac Claude 1，P1）。
// 驗：①刪除帳號獨立一區（標題＋說明＋按鈕），按鈕在區塊裡、排在登出後面 ②CSS：區塊、紅底、高對比例外、首頁小牌
//     ③首頁小牌：只在首頁、有登入方式或已登入時出現；兒童模式不出現；字樣登入前後不同 ④點小牌進設定、記下要重開小鎖匣
//     ⑤英文字典 ⑥改壞驗證
// 用法：node source/run-tests.js test-acct-findable-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("07m6-acct.js").replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="https://acct.test";'), I18N = rd("07i18n.js");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 假頁面：只做小牌需要的 DOM（#topRight、#acctChip） */
function page(opt, S) {
  opt = opt || {};
  const ls = new Map(), ss = new Map(), styles = [], els = {};
  const store = { get(k, d) { const v = ls.get("m_" + k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set("m_" + k, JSON.stringify(v)) } };
  if (opt.login) store.set("acct", { provider: "apple", uid: "u1", session: "S", expiresAt: Date.now() + 864e5, lastSync: 0, version: 1, hash: "" });
  if (opt.kid) store.set("kidMode", true);
  const mk = id => { const e = { id, attrs: {}, textContent: "", style: {}, setAttribute(k, v) { this.attrs[k] = v }, remove() { delete els[this.id] }, before(x) { els[x.id] = x } }; return e };
  els.topRight = mk("topRight");
  const loc = { hash: opt.hash == null ? "#/" : opt.hash, origin: "https://x.test", pathname: "/" };
  const ctx = vm.createContext({
    console, TextEncoder, TextDecoder, store, XQSave: { dump: () => ({}) }, XF_DROP: [], navigator: { onLine: true }, location: loc,
    window: opt.native ? { Capacitor: { getPlatform: () => "ios", Plugins: { XQAuth: { signInApple() {}, signInGoogle() {} } } } } : {},
    sessionStorage: { setItem: (k, v) => ss.set(k, v), getItem: k => ss.get(k) ?? null, removeItem: k => ss.delete(k) },
    document: { getElementById: id => els[id] || null, querySelector: () => null, querySelectorAll: () => [], head: { append: s => styles.push(s) }, createElement: () => mk(""), addEventListener() {} },
    setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, addEventListener() {},
    modal() {}, toast() {}, esc: s => String(s), vibrate() {}, indexedDB: undefined,
  });
  vm.runInContext(S || SRC, ctx);
  if (opt.prov != null) vm.runInContext("acctProviders=()=>" + JSON.stringify(opt.prov), ctx);
  if (opt.kid) vm.runInContext("acctKid=()=>true", ctx);
  return { ctx, els, ss, loc, styles, run: e => vm.runInContext(e, ctx) };
}

test("①刪除帳號獨立一區：標題、說明、按鈕都在 .acc-dz 裡，排在登出後面", () => {
  const P = page({ login: true }), h = P.run("acctSetBody()");
  const dz = h.match(/<div class="acc-dz"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(dz, "要有 .acc-dz 區塊");
  assert.match(dz[1], /🗑 刪除帳號/); assert.match(dz[1], /無法復原/); assert.match(dz[1], /id="accDel"/);
  assert.ok(h.indexOf('id="accOut"') < h.indexOf('class="acc-dz"'), "刪除區要在登出後面");
  assert.ok(!/id="accDel"/.test(P.run("(()=>{store.set('acct',null);return acctSetBody()})()")), "訪客不出刪除鈕");
});

test("②CSS：紅底刪除鈕、高對比例外、首頁小牌", () => {
  const P = page({ login: true }); P.run("acctCss()");
  const css = P.styles.map(s => s.textContent).join("");
  assert.match(css, /#acSet \.acc-dz \.acc-ab\.del\{background:var\(--red\);color:#fff/);
  assert.match(css, /html\[data-hct\] #acSet \.acc-dz \.acc-ab\.del\{[^}]*!important/);
  assert.match(css, /#acctChip\{/);
});

test("③首頁小牌：登入前「☁ 登入」、登入後「☁ 帳號」，掛在 #topRight 前面", () => {
  const G = page({ prov: ["apple"] }); G.run("acctChip()");
  assert.equal(G.els.acctChip && G.els.acctChip.textContent, "☁ 登入");
  const L = page({ login: true, prov: ["apple"] }); L.run("acctChip()");
  assert.equal(L.els.acctChip.textContent, "☁ 帳號");
  assert.match(L.els.acctChip.attrs["aria-label"], /刪除帳號/);
});

test("③不該出現：不在首頁、兒童模式、沒有登入方式又沒登入", () => {
  for (const [why, o] of [["設定頁", { hash: "#/settings", prov: ["apple"] }], ["兒童模式", { kid: true, prov: ["apple"] }], ["沒有登入方式", { prov: [] }]]) {
    const P = page(o); P.run("acctChip()"); assert.ok(!P.els.acctChip, why + "不該有小牌");
  }
  const P = page({ login: true, prov: ["apple"] }); P.run("acctChip()"); assert.ok(P.els.acctChip);
  P.loc.hash = "#/lobby"; P.run("acctChip()"); assert.ok(!P.els.acctChip, "離開首頁要拿掉");
});

test("④點小牌：進設定、記下 smReopen=smLock（設定頁重畫完會打開小鎖匣）", () => {
  const P = page({ login: true, prov: ["apple"] }); P.run("acctChip()"); P.els.acctChip.onclick();
  assert.equal(P.loc.hash, "#/settings"); assert.equal(P.ss.get("smReopen"), "smLock");
});

test("⑤英文字典有新字串", () => {
  for (const k of ["🗑 刪除帳號", "刪除雲端的帳號和存檔，無法復原。這支手機的進度會保留，之後變回訪客。", "☁ 帳號", "☁ 登入", "帳號：同步、登出、刪除帳號", "登入：保存進度到雲端"])
    assert.ok(I18N.includes(JSON.stringify(k) + ":"), "07i18n 少了：" + k);
});

test("⑥改壞驗證：拿掉刪除區、小牌不管首頁、點了不記 smReopen，都要抓到", () => {
  const B1 = swap(SRC, '<div class="acc-dz" role="group" aria-label="刪除帳號"><p class="acc-dz-t">🗑 刪除帳號</p>', "<div><p>");
  assert.ok(!/<div class="acc-dz"/.test(page({ login: true }, B1).run("acctSetBody()")));
  const B2 = swap(SRC, "if(!acctHomeNow()||!acctChipOn())", "if(!acctChipOn())");
  const P2 = page({ hash: "#/settings", login: true, prov: ["apple"] }, B2); P2.run("acctChip()"); assert.ok(P2.els.acctChip, "改壞版在設定頁也會出現");
  const B3 = swap(SRC, 'try{sessionStorage.setItem("smReopen","smLock")}catch(e){}', "");
  const P3 = page({ login: true, prov: ["apple"] }, B3); P3.run("acctChip()"); P3.els.acctChip.onclick(); assert.equal(P3.ss.get("smReopen"), undefined);
});

test("⑦窄螢幕（440 以下）小牌只剩 ☁ 圖示，不擠大標（#641 預驗：393 英文疊到時辰、375 中文大標斷行）", () => {
  const P = page({ login: true }); P.run("acctCss()");
  const css = P.styles.map(s => s.textContent).join("");
  assert.match(css, /@media \(max-width:440px\)\{#acctChip\{font-size:0;[^}]*width:36px/);
  assert.match(css, /#acctChip::before\{content:"☁"/);
});
