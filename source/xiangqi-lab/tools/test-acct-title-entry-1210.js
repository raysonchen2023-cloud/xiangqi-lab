// 12/10 建置 14 驗收（W78，iMac Claude 2，iPad 11 吋、英文、全新安裝）：在開頭畫面登入或選訪客後，帳號卡就拿掉；到首頁前要先過開場殘局，中間找不到帳號、也找不到「刪除帳號」。
// 驗：①第一次打開只有帳號卡 ②選訪客、登入成功後，開頭畫面當場換成「☁ 帳號・刪除帳號」，重畫也還在、不重複 ③點開是同一份帳號內容，訪客登入後面板當場出現刪除鈕，刪除鈕走原本的刪除流程
//     ④兒童模式、沒有登入方式、選角等其他畫面不出現 ⑤英文字典 ⑥改壞驗證
// 用法：node source/run-tests.js test-acct-title-entry-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("07m6-acct.js").replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="https://acct.test";'), I18N = rd("07i18n.js");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 假頁面：只做這裡用到的 DOM。box＝開頭畫面的 .xqt-b；panels＝開著的帳號面板 */
function page(opt, S) {
  opt = opt || {};
  const ls = new Map(), modals = [], calls = [], panels = [], box = { kids: [] };
  const store = { get(k, d) { const v = ls.get(k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set(k, JSON.stringify(v)) } };
  if (opt.kid) store.set("fmCfg", { kid: true });
  if (opt.pick) store.set("acctPick", opt.pick);
  const el = () => { const e = { _b: {}, innerHTML: "", className: "", id: "", textContent: "", remove() { box.kids = box.kids.filter(x => x !== e) }, closest: () => null,
    querySelector(s) { const id = s.slice(1); return e.innerHTML.includes(`id="${id}"`) ? (e._b[id] = e._b[id] || {}) : null },
    querySelectorAll(s) { if (s !== "[data-acc]") return [];
      return [...e.innerHTML.matchAll(/data-acc="(\w+)"/g)].map(m => e._b["acc-" + m[1]] = e._b["acc-" + m[1]] || { dataset: { acc: m[1] }, closest: () => (e.className === "acc-card" ? e : null) }) } }; return e };
  box.append = e => box.kids.push(e);
  box.querySelector = s => box.kids.find(x => (s[0] === "." ? x.className === s.slice(1) : "#" + x.id === s)) || null;
  const TITLE = { dataset: {}, querySelector: s => (s === ".xqt-b" ? box : null) };
  const ctx = vm.createContext({
    console, TextEncoder, TextDecoder, store, XF_DROP: [], navigator: { onLine: true }, location: { hash: "#/" }, window: {}, TITLE,
    titlePaint: v => { TITLE.dataset.v = v; box.kids = [] },
    document: { getElementById: () => null, querySelector: () => null, head: { append() {} }, createElement: el, addEventListener() {},
      querySelectorAll: s => (s === ".acc-card" ? box.kids.filter(x => x.className === "acc-card") : s === "#acSet.acc-tp" ? panels.slice() : []) },
    setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, toast() {}, esc: s => String(s), vibrate() {},
    MODAL_HOLD: Date.now() + 15000,   /* 殺棋動畫剛播完：真的 modal 這時延後開、回傳 null */
    modal: (h, b) => { if (Date.now() < ctx.MODAL_HOLD) return null; modals.push({ h, b }); if (!h.includes('id="acSet" class="acc-tp"')) return null; const p = el(); panels.push(p); return { querySelector: s => (s === "#acSet" ? p : null) } },
    fetch: async (u, o) => { calls.push(o.method + " " + u); return { status: 200, json: async () => ({}) } },
  });
  vm.runInContext(S || SRC, ctx);
  vm.runInContext("acctProviders=()=>" + JSON.stringify(opt.prov || ["apple", "google"]) + `;acctLogin=p=>{store.set("acct",{provider:p,uid:"u1",session:"S",expiresAt:Date.now()+864e5,lastSync:0,version:0,hash:""});store.set("acctPick","login");acctRepaint()}`, ctx);
  const P = { box, modals, calls, panels, paint: v => vm.runInContext(`titlePaint(${JSON.stringify(v)})`, ctx), run: c => vm.runInContext(c, ctx),
    card: () => box.querySelector(".acc-card"), entry: () => box.kids.filter(x => x.id === "accTitle") };
  return P;
}

function chkPaths(S) {
  for (const way of ["guest", "apple"]) {
    const P = page({}, S); P.paint("xu");
    assert.ok(P.card(), "第一次打開有帳號卡"); assert.equal(P.entry().length, 0, "卡片在時不放第二個入口");
    P.card()._b["acc-" + way].onclick();
    assert.equal(P.card(), null, way + "：卡片要拿掉"); assert.equal(P.entry().length, 1, way + "：開頭畫面要當場留帳號入口");
    assert.equal(P.entry()[0].textContent, "☁ 帳號・刪除帳號");
    for (const v of ["menu", "xu"]) { P.paint(v); assert.equal(P.entry().length, 1, way + "：重畫 " + v + " 入口還在") }
    P.run("acctRepaint()"); assert.equal(P.entry().length, 1, "重畫不重複");
    P.entry()[0].onclick(); assert.equal(P.panels.length, 1, "點了要開帳號面板");
    const h = P.panels[0];
    if (way === "guest") { assert.match(h.innerHTML, /id="accDelG">刪除帳號</); h._b["acc-apple"].onclick() }
    assert.match(h.innerHTML, /id="accDel">刪除帳號</, way + "：登入後面板當場有刪除鈕");
    h._b.accDel.onclick(); assert.match(P.modals.at(-1).h, /刪除帳號？/); assert.deepEqual(P.calls, [], "還沒確認不可以呼叫刪除");
  }
}
function chkHide(S) {
  for (const o of [{ kid: true, pick: "guest" }, { prov: [], pick: "guest" }]) { const P = page(o, S); P.paint("menu"); assert.equal(P.entry().length, 0, "不該出現：" + JSON.stringify(o)) }
  const P = page({ pick: "guest" }, S); for (const v of ["pick", "slots", "confirm"]) { P.paint(v); P.run("acctRepaint()"); assert.equal(P.entry().length, 0, "其他畫面不出現：" + v) }
}
test("①②③登入、選訪客後，開頭畫面都留著帳號入口，點開就能刪除帳號", () => chkPaths());
test("④兒童模式、沒有登入方式、選角等畫面不出現", () => chkHide());
test("⑤英文字典：入口、剛登入還沒同步那一行（12/10 預覽站英文畫面露出中文）", () => {
  const P = page({}); P.paint("xu"); P.card()._b["acc-apple"].onclick(); P.entry()[0].onclick();
  assert.match(P.panels[0].innerHTML, />上次同步：還沒同步</);
  assert.ok(I18N.includes('"上次同步：還沒同步":"Last sync: not yet"'));
  assert.ok(I18N.includes('"☁ 帳號・刪除帳號":"☁ Account · Delete account"'));
});
test("⑥改壞驗證：選訪客後不放、登入後不放、重畫不放、面板不更新、動畫剛播完開成空面板、不看畫面、不看兒童模式，都要抓到", () => {
  assert.throws(() => chkPaths(swap(SRC, "if(c)c.remove();acctTitleEntry();return}", "if(c)c.remove();return}")), /當場留帳號入口/);
  assert.throws(() => chkPaths(swap(SRC, ".forEach(acctSetFill);acctTitleEntry()}", ".forEach(acctSetFill)}")), /當場留帳號入口/);
  assert.throws(() => chkPaths(swap(SRC, '.querySelector(".xqt-b"));acctTitleEntry()}', '.querySelector(".xqt-b"))}')), /入口還在/);
  assert.throws(() => chkPaths(swap(SRC, 'document.querySelectorAll("#acSet.acc-tp").forEach(acctSetFill);', "")), /當場有刪除鈕/);
  assert.throws(() => chkPaths(swap(SRC, "try{MODAL_HOLD=0}catch(e){}", "")), /要開帳號面板/);
  assert.throws(() => chkHide(swap(SRC, '!/^(xu|menu)$/.test(TITLE.dataset.v||"")||', "")), /其他畫面不出現/);
  assert.throws(() => chkHide(swap(SRC, '||!acctChipOn()||b.querySelector(".acc-card")', '||b.querySelector(".acc-card")')), /不該出現/);
});
