// 12/10 App Store 送審前大盤查（W78，iMac Claude 2，建置 15、iPad Air 11 吋、英文、全新安裝實走）抓到的問題
// 驗：①iOS 外掛是 Proxy，問什麼方法都回 function：照 PluginHeaders 只列 Apple ②Android 兩種都登記就兩種都列；沒有登記資料照舊看方法
//     ③還沒選登入或訪客時，卡片裡有「帳號・刪除帳號」，點了開帳號面板 ④帳號段排在設定面板第一段；設定頁頂欄也有入口 ⑤兒童模式寫明怎麼刪帳號、關掉後當場更新
//     ⑥英文介面的聯絡、隱私、家長、檢舉四份是英文，寫了刪除帳號 ⑦小帥身上的棋子字不翻、泡泡照翻 ⑧改壞驗證
// 用法：node source/run-tests.js test-review-audit-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(DB, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("07m6-acct.js").replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="https://acct.test";'), I18N = rd("07i18n.js"), GC = rd("07gc-native.js"), FAM = rd("07m5-family.js"), SET = rd("05-settings.js"), LBS = rd("07x4-lobbysafe.js");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const proxy = () => new Proxy({}, { get: () => () => {} });   /* 跟 Capacitor 一樣：任何方法名都回 function */
const hdr = (...m) => [{ name: "Other", methods: [{ name: "signInGoogle" }] }, { name: "XQAuth", methods: m.map(name => ({ name })) }];

function app(o, S) {
  o = o || {}; const ls = new Map(), modals = [], timers = [];
  const store = { get(k, d) { const v = ls.get(k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set(k, JSON.stringify(v)) } };
  if (o.kid) store.set("fmCfg", { kid: true });
  const mk = () => { const kids = {}; return { className: "", innerHTML: "", append() {}, querySelectorAll: () => [], querySelector(q) { return q === ".acc-dl" && this.innerHTML.includes('class="acc-dl"') ? (kids[q] = kids[q] || {}) : null } } };
  const ctx = vm.createContext({ console, store, XF_DROP: [], navigator: { onLine: true }, location: { hash: o.hash || "#/" }, SM_EP: { smLock: ["sec:#axmSw", "sec:#fmSet", "title:隱私"] }, MODAL_HOLD: 0,
    window: { Capacitor: { getPlatform: () => o.plat || "ios", Plugins: { XQAuth: o.plugin || proxy() }, PluginHeaders: o.headers } },
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], head: { append() {} }, createElement: mk, addEventListener() {} },
    setTimeout: f => { timers.push(f); return 0 }, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, vibrate() {}, esc: String, toast() {}, modal: (h, b) => { modals.push(h); return null } });
  vm.runInContext(S || SRC, ctx);
  return { run: c => vm.runInContext(c, ctx), ctx, modals, mk };
}
const IOS = { headers: hdr("addListener", "signInApple") };
const chkIos = S => assert.deepEqual([...app(IOS, S).run("acctProviders()")], ["apple"], "iOS 只能列 Apple");
function chkCard(S) {
  const A = app(IOS, S), got = []; A.ctx.B = { querySelector: () => null, append: c => got.push(c) }; A.run("acctTitleCard(B)");
  assert.equal(got.length, 1); assert.ok(!got[0].innerHTML.includes("Google"), "iOS 卡片不可以有 Google"); const d = got[0].querySelector(".acc-dl"); assert.ok(d, "卡片裡要有刪除帳號入口");
  d.onclick(); assert.match(A.modals[0] || "", /☁ 帳號/, "點了要開帳號面板");
}
function chkFirst(S) { const A = app(IOS, S); assert.equal(A.run("acctSmLock()"), true); assert.equal(A.ctx.SM_EP.smLock[0], "sec:#acSet", "帳號段要排第一"); assert.equal(A.run("acctSmLock()"), false, "只插一次") }
function chkDocs(G) {
  const a = G.indexOf("const XQDOC_EN="), b = G.indexOf("\n", G.indexOf("function xqDocEn(k)")); assert.ok(a > 0 && b > a);
  const en = vm.createContext({ i18nLang: () => "en" }), zh = vm.createContext({ i18nLang: () => "zh" }); for (const c of [en, zh]) vm.runInContext(G.slice(a, b) + ";this.f=xqDocEn", c);
  for (const k of ["support", "privacy", "family", "report"]) { const t = en.f(k); assert.ok(t && t.length > 800, k); assert.ok(!/[㐀-鿿]/.test(t), k + " 不可以夾中文"); assert.equal(zh.f(k), null, "中文介面照舊看正本") }
  for (const k of ["support", "privacy"]) assert.match(en.f(k), /"Delete account"/, k + " 要寫刪除帳號");
  assert.equal(en.f("rules"), null); assert.equal(en.f("toString"), null);
}
function glyph(S) {
  const a = S.indexOf("function i18nTextNode("), b = S.indexOf("\nfunction i18nEl(", a), c = vm.createContext({ I18N_CJK: /[㐀-鿿]/, i18nInSkip: () => false, i18nKeyEl: () => false, i18nHalf: () => false, i18nSlash() {}, I18N_ORIG: new Map(), i18nLine: () => "EN" });
  vm.runInContext(S.slice(a, b) + ";this.f=i18nTextNode", c); const go = (v, bot) => { const n = { nodeValue: v, parentNode: { nodeType: 1, hasAttribute: () => false, closest: q => bot && q === ".xqbot" ? {} : null } }; c.f(n, true); return n.nodeValue };
  assert.equal(go("帥", true), "帥", "小帥身上的字不翻"); assert.equal(go("休息一下吧", true), "EN", "泡泡照翻"); assert.equal(go("帥", false), "EN", "別處照舊");
}

test("①iOS：外掛物件問什麼都回 function，照登記的方法只列 Apple", () => chkIos());
test("②Android 兩種都登記就都列；沒有登記資料照舊看方法", () => {
  assert.deepEqual([...app({ plat: "android", headers: hdr("signInGoogle", "signInApple") }).run("acctProviders()")], ["google", "apple"]);
  assert.deepEqual([...app({ plugin: { signInApple() {} } }).run("acctProviders()")], ["apple"]);
});
test("③標題卡片：沒有 Google，有刪除帳號入口", () => chkCard());
test("④帳號段排設定面板第一段；設定頁頂欄也有入口，別頁沒有", () => {
  chkFirst(); for (const [h, w] of [["#/settings", true], ["#/", true], ["#/lobby", false], ["#/settingsx", false]]) assert.equal(app({ hash: h }).run("acctHomeNow()"), w, h);
});
test("⑤兒童模式：寫明刪除帳號要先關掉；存檔時重畫帳號段", () => {
  const A = app(Object.assign({ kid: true }, IOS)); A.ctx.C = A.mk(); A.run("acctSetFill(C)"); const z = "兒童模式開著：帳號同步暫停。要登入、同步或刪除帳號，請家長先關掉兒童模式。";
  assert.ok(A.ctx.C.innerHTML.includes(z)); assert.ok(I18N.includes(JSON.stringify(z) + ':"Kids mode is on:'));
  const i = FAM.indexOf('{kid:on,ses:N.ses'), j = FAM.indexOf("acctRepaint()", i); assert.ok(i > 0 && j > i && j - i < 400, "存好兒童模式要重畫帳號段");
});
test("⑥英文說明文件四份、兩句漏翻", () => {
  chkDocs(GC); assert.ok(SET.includes('t=xqDocEn(k)||t'));
  for (const [S, k] of [[FAM, "到了以後只能看週報和設定，不能開新局；明天自動重新算。"], [LBS, "想跟家人朋友下棋，可以用同桌對弈（同一支手機兩個人輪流下）；挑戰電腦、石桌往事、殘局、棋譜都照常可以玩。"]]) { assert.ok(S.includes(k)); assert.ok(I18N.includes(JSON.stringify(k) + ':"'), "沒有英文：" + k) }
});
test("⑦小帥身上的棋子字不翻，泡泡照翻", () => glyph(I18N));
test("⑧改壞驗證", () => {
  assert.throws(() => chkIos(swap(SRC, ".filter(p=>acctHas(P,ACCT_FN[p]))", '.filter(p=>typeof P[ACCT_FN[p]]==="function")')), /只能列 Apple/);
  assert.throws(() => chkIos(swap(SRC, 'x.name==="XQAuth"', "x.name")), /只能列 Apple/);
  assert.throws(() => chkCard(swap(SRC, '<button type="button" class="acc-dl">☁ 帳號・刪除帳號</button>', "")), /要有刪除帳號入口/);
  assert.throws(() => chkFirst(swap(SRC, 'L.unshift("sec:#acSet")', 'L.push("sec:#acSet")')), /要排第一/);
  assert.throws(() => glyph(swap(I18N, 'if(v.trim().length===1&&pe&&pe.closest&&pe.closest(".xqbot"))return;', "")), /不翻/);
  assert.throws(() => chkDocs(swap(GC, "Tap \\\"Delete account\\\" → \\\"Continue\\\" → \\\"Delete account\\\".", "刪除")), /夾中文/);
});
