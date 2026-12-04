// W226 後續（12/03）：檢舉、刪除請求送收件網址的小修。用 vm 跑 App 原始碼切出來的真程式，假的 fetch／計時器／DOM／store。
//   a 送出中：刪除請求送出期間按鈕停用、顯示「送出中…」、連點只送一筆，送完或失敗都恢復；檢舉送到一半出錯時按鈕恢復；英文有翻。
//   b 補送遇到連線錯誤（TypeError、逾時、離線）就停止這一輪，後面的照原順序留著；收件處回錯誤內容的那筆留在佇列、接著送下一筆。
//   c 收件處回 HTTP 500 但內容是 {ok:true,no:編號}：不算送出（非 2xx 內容不能信，進佇列重送、收件處照編號去重）；
//     收件網址一直不回：RCPT_MS（20 秒）後用 AbortController 中斷，當連線錯誤。用假計時器，不真的等。
// 最後一項是改壞驗證：把修正換回原寫法，同一套情境要判失敗。
// 用法：node source/run-tests.js test-w226-receipt-followup-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SET0 = rd("05-settings.js"), SAFE0 = rd("07x4-lobbysafe.js"), I18N = rd("07i18n.js");
function cut(src, a, b, name) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + name); return src.slice(i, j) }
const FORM = S => cut(S, "const FEEDBACK_FORM=", "// 截圖", "FEEDBACK_FORM");
const POST = S => cut(S, "async function postForm(rec){", "async function flushFeedback(){", "postForm、rcptPost");
const FLUSH = S => cut(S, "async function flushFeedback(){", "/* ---------- W158①：以上", "flushFeedback、sendRecord、fbq*");
const DELGO = S => cut(S, "async function srvDelGo(", "\n\n// ================= 意見回饋", "srvDelGo、srvDelBtn");
const RCPT = (SET0.match(/const RCPT_URL="([^"]*)",RCPT_MS=(\d+);/) || []);
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const tick = () => new Promise(r => setImmediate(r));

/* ---------- c：rcptPost 的 HTTP 狀態與逾時 ---------- */
function rcptPhone(fetchImpl, S) {
  const timers = [], cleared = [];
  const ctx = vm.createContext({ URLSearchParams, AbortController, console, navigator: { onLine: true, sendBeacon: () => true },
    setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length }, clearTimeout: id => cleared.push(id), fetch: fetchImpl });
  vm.runInContext(FORM(S || SET0) + "\n" + POST(S || SET0) + "\n;this.postForm=postForm;this.RCPT_MS=RCPT_MS;", ctx);
  return { ctx, timers, cleared };
}
const REP = { type: "🚩 檢舉", text: "x", id: "dev1", rid: "R-1203-ABCD" };
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
/* 一直不回、被中斷才丟 AbortError 的 fetch（照瀏覽器的行為） */
const hang = () => (u, o) => new Promise((_, no) => { o.signal.addEventListener("abort", () => { const e = new Error("The operation was aborted."); e.name = "AbortError"; no(e) }) });
async function settle(p) { let st = "pending", v; p.then(x => { st = "ok"; v = x }, e => { st = "err"; v = e }); for (let i = 0; i < 5; i++)await tick(); return { st, v } }

test("原始碼：收件網址還在、逾時設定 RCPT_MS 是 20 秒", () => {
  assert.ok(RCPT[1], "找不到 RCPT_URL"); assert.equal(+RCPT[2], 20000);
});

test("c：收件處回 HTTP 500、內容卻是 {ok:true,no:編號} → 不算送出（丟錯、不是連線錯誤，留在佇列重送）", async () => {
  const P = rcptPhone(async () => res(500, { ok: true, no: REP.rid }));
  const r = await settle(P.ctx.postForm(REP)); assert.equal(r.st, "err"); assert.match(r.v.message, /收件網址回 500/); assert.notEqual(r.v.net, true, "收件處有回應，不算連線錯誤");
  const ok = await settle(rcptPhone(async () => res(200, { ok: true, no: REP.rid })).ctx.postForm(REP)); assert.equal(ok.st, "ok", "同樣內容 200 才算送出");
});

test("c：收件網址一直不回 → RCPT_MS 到了中斷，丟出帶 net 的「逾時」錯誤；有回應就清掉計時器", async () => {
  const P = rcptPhone(hang()), p = settle(P.ctx.postForm(REP)); await tick();
  assert.equal(P.timers.length, 1, "送出時要排一個逾時計時器"); assert.equal(P.timers[0].ms, P.ctx.RCPT_MS);
  await tick(); P.timers[0].f(); const r = await p;
  assert.equal(r.st, "err"); assert.equal(r.v.net, true); assert.match(r.v.message, /收件網址逾時/);
  const Q = rcptPhone(async () => res(200, { ok: true, no: REP.rid })); assert.equal((await settle(Q.ctx.postForm(REP))).st, "ok"); assert.deepEqual(Q.cleared, [1], "送完要清掉逾時計時器");
});

test("b：fetch 本身斷線（TypeError）→ 丟出帶 net 的錯；收件處回錯誤內容 → 不帶 net", async () => {
  const a = await settle(rcptPhone(async () => { throw new TypeError("Failed to fetch") }).ctx.postForm(REP)); assert.equal(a.st, "err"); assert.equal(a.v.net, true); assert.match(a.v.message, /連不上收件網址/);
  const b = await settle(rcptPhone(async () => res(200, { ok: false, err: "表單沒收下" })).ctx.postForm(REP)); assert.equal(b.st, "err"); assert.notEqual(b.v.net, true);
});

/* ---------- b：flushFeedback 遇到連線錯誤就停止這一輪 ---------- */
function flushPhone(outcome, S) {
  const ls = new Map(), sent = [], tried = [], nav = { onLine: true };
  const store = { get(k, d) { const v = ls.get(k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set(k, JSON.stringify(v)) } };
  const ctx = vm.createContext({ store, navigator: nav, console, Set, JSON, FEEDBACK_FORM: { action: "x" }, toast() { }, window: {},
    postForm: async r => { tried.push(r.rid); const o = outcome(r); if (o === "ok") return true; if (o === "net") throw new TypeError("Failed to fetch"); if (o === "abort") { const e = new Error("aborted"); e.name = "AbortError"; throw e }
      if (o === "offline") { nav.onLine = false; throw Object.assign(new Error("沒有網路"), { net: true }) } throw new Error("收件網址沒有回條") } });
  ctx.lbsMineSet = (rid, st) => sent.push(rid + ":" + st);
  vm.runInContext(FLUSH(S || SET0) + "\n;this.flushFeedback=flushFeedback;", ctx);
  return { ctx, store, sent, tried, nav };
}
const Q4 = ["R-1203-AAAA", "R-1203-BBBB", "R-1203-CCCC", "R-1203-DDDD"].map(rid => ({ type: "🚩 檢舉", text: "x", rid }));
const queue = X => (X.store.get("fbQueue", []) || []).map(r => r.rid);

for (const [kind, name] of [["net", "斷線（TypeError）"], ["abort", "逾時（AbortError）"], ["offline", "送到一半離線"]])
  test("b：補送遇到" + name + " → 這一輪停下，後面的不再送、留在佇列；失敗那筆排到最後（W335）", async () => {
    const X = flushPhone(r => r.rid === "R-1203-BBBB" ? kind : "ok"); X.store.set("fbQueue", Q4); await X.ctx.flushFeedback();
    assert.deepEqual(X.tried, ["R-1203-AAAA", "R-1203-BBBB"], "撞到連線錯誤後不再一筆筆送");
    assert.deepEqual(queue(X), ["R-1203-CCCC", "R-1203-DDDD", "R-1203-BBBB"], "W335（12/03 #449 審查建議）：失敗那筆排到最後，不會一直擋在最前面"); assert.deepEqual(X.sent, ["R-1203-AAAA:sent"]);
  });

test("b：收件處回錯誤內容（不是連線錯誤）的那筆留在佇列，接著送下一筆", async () => {
  const X = flushPhone(r => r.rid === "R-1203-BBBB" ? "bad" : "ok"); X.store.set("fbQueue", Q4); await X.ctx.flushFeedback();
  assert.deepEqual(X.tried, Q4.map(r => r.rid)); assert.deepEqual(queue(X), ["R-1203-BBBB"]); assert.equal(X.sent.length, 3);
});

/* ---------- a：刪除請求送出中 ---------- */
function delPhone(S) {
  const toasts = [], modals = [], btn = { disabled: false, textContent: "🗑 申請刪除我在伺服器上的資料", dataset: {} }; let calls = 0, done;
  const ctx = vm.createContext({ console, toast: t => toasts.push(String(t)), modal: h => modals.push(String(h)), esc: s => String(s),
    document: { getElementById: id => id === "srvDelB" ? btn : null }, srvDelLine: () => "", srvDelList: () => [], srvDelState: () => "q",
    srvDelSend: () => { calls++; return new Promise((ok, no) => { done = { ok, no } }) } });
  vm.runInContext(DELGO(S || SET0) + "\n;this.srvDelGo=srvDelGo;", ctx);
  return { ctx, toasts, modals, btn, calls: () => calls, done: () => done };
}
test("a：刪除請求送出中按鈕停用、寫「送出中…」，連點只送一筆；送完恢復原字", async () => {
  const X = delPhone(), p1 = X.ctx.srvDelGo(); await tick();
  assert.equal(X.btn.disabled, true); assert.match(X.btn.textContent, /送出中…/); assert.ok(X.toasts.some(t => /刪除申請送出中/.test(t)));
  await X.ctx.srvDelGo(); assert.equal(X.calls(), 1, "送出中再按不能再送一筆");
  X.done().ok({ rid: "D-1203-AAAA", ok: true, forgot: true }); await p1;
  assert.equal(X.btn.disabled, false); assert.equal(X.btn.textContent, "🗑 申請刪除我在伺服器上的資料"); assert.match(X.modals.slice(-1)[0], /已申請刪除/);
  const p2 = X.ctx.srvDelGo(); await tick(); assert.equal(X.calls(), 2, "送完可以再申請"); X.done().ok({ rid: "D-1203-BBBB", ok: false }); await p2;
});
test("a：刪除請求送出失敗（丟錯）也恢復按鈕，可以再按", async () => {
  const X = delPhone(), p = X.ctx.srvDelGo(); await tick(); X.done().no(new Error("壞了")); await p;
  assert.equal(X.btn.disabled, false); assert.equal(X.btn.textContent, "🗑 申請刪除我在伺服器上的資料"); assert.ok(X.toasts.some(t => /送不出去/.test(t)));
  const p2 = X.ctx.srvDelGo(); await tick(); assert.equal(X.calls(), 2); X.done().ok({ rid: "D-1203-CCCC", ok: true }); await p2;
});

/* ---------- a：檢舉送到一半出錯時按鈕恢復（情境：還沒送出、「我的檢舉」寫不進手機（空間滿）就出錯） ---------- */
function repPhone(S, late) {   /* late：「我的檢舉」寫得進去，送出以後記 30 分鐘防重複（lbRep）才寫不進去 */
  const toasts = [], go = { disabled: true, textContent: "送出檢舉", onclick: null };
  const why = [{ dataset: { why: "name" }, classList: { toggle() { } }, querySelector: () => ({ textContent: "" }), onclick: null }];
  const el = { "#lbsGo": go, "#lbsTx": { value: "" }, "#lbsAlso": { checked: false } }, body = { innerHTML: "", querySelector: s => el[s] || null, querySelectorAll: s => s === "[data-why]" ? why : [] };
  const ls = new Map(), store = { get(k, d) { const v = ls.get(k); return v == null ? d : JSON.parse(v) }, set(k, v) { if (late && k === "lbRep") throw new Error("QuotaExceededError"); ls.set(k, JSON.stringify(v)) } };
  let seen = null, closed = 0, sends = 0;
  const ctx = vm.createContext({ console: { warn() { } }, store, Date, Math, JSON, Object, toast: t => toasts.push(String(t)), esc: s => String(s), vibrate() { }, closeSheet() { closed++ }, lbsCss() { }, lbsBlock() { }, modal() { },
    lbnShow: p => (p && p.name) || "", setTimeout: f => f(), location: { hash: "#/lobby" }, XQNet: {}, sheet: (t, fn) => fn(body),
    lbsMineRid: () => "R-1203-ZZZZ", lbsMineAdd: () => { seen = [go.disabled, go.textContent]; if (!late) throw new Error("QuotaExceededError：手機空間滿了") }, lbsMineSet() { }, lbsMine: () => [], lbsMineState: () => "q", feedbackInfo: async () => ({}), sendRecord: async () => { sends++; return true } });
  ctx.window = ctx; ctx.XQ_BLOCKED = () => false;
  vm.runInContext(cut(S || SAFE0, "const LBS_REASONS=", "const LBS_PLACE=", "LBS_REASONS") + "\n" +cut(S || SAFE0, "/* ---------- 回饋 841：檢舉 ----------", "/* ---------- 回饋 841：資料卡加按鈕", "檢舉流程") + "\n;this.lbsReport=lbsReport;", ctx);
  return { ctx, go, why, toasts, seen: () => seen, sends: () => sends, closed: () => closed };
}
test("a：檢舉送出中按鈕停用；送到一半出錯時按鈕恢復成「送出檢舉」、可再按，並說送不出去", async () => {
  const X = repPhone(); X.ctx.lbsReport({ id: "u1", name: "壞名字" }); X.why[0].onclick();
  await X.go.onclick({ target: X.go });
  assert.deepEqual(X.seen(), [true, "送出中…"], "送出過程中按鈕停用、顯示送出中"); assert.equal(X.sends(), 0, "出錯在送出之前，沒有送");
  assert.equal(X.go.disabled, false); assert.equal(X.go.textContent, "送出檢舉"); assert.ok(X.toasts.some(t => /送出檢舉失敗/.test(t)));
});

test("a：已經送出以後才寫不進手機（記防重複失敗）→ 照樣關表單、不說送出失敗（不讓他再送一筆重複的）", async () => {
  const X = repPhone(null, true); X.ctx.lbsReport({ id: "u1", name: "壞名字" }); X.why[0].onclick(); await X.go.onclick({ target: X.go });
  assert.equal(X.sends(), 1); assert.equal(X.closed(), 1, "要關表單"); assert.ok(!X.toasts.some(t => /送出檢舉失敗/.test(t)), "不能說失敗");
});

/* ---------- a：英文 ---------- */
function i18n() {
  const i = I18N.indexOf("#I18N-PURE-BEGIN"), j = I18N.indexOf("/* #I18N-PURE-END */"); assert.ok(i > 0 && j > i);
  const ctx = vm.createContext({}); vm.runInContext(I18N.slice(I18N.indexOf("\n", i) + 1, j) + ";this.T=i18nText;", ctx); return ctx.T;
}
test("a：英文模式「送出中…」「刪除申請送出中…」「送出檢舉失敗」都有英文", () => {
  const T = i18n();
  assert.equal(T("送出中…"), "Sending…"); assert.equal(T("🗑 送出中…"), "🗑 Sending…");
  assert.match(T("🗑 刪除申請送出中…") || "", /^🗑 Sending your deletion request…$/); assert.equal(T("送出檢舉失敗，請再試一次"), "Couldn't send the report, please try again");
});

/* ---------- 改壞驗證 ---------- */
test("改壞驗證：拿掉停止補送、拿掉 net 標記、不看 HTTP 狀態、拿掉逾時、拿掉送出中鎖、拿掉檢舉恢復，都會被抓到", async () => {
  /* 拿掉 break：斷線後照樣一筆筆送 */
  const noBreak = swap(SET0, "if(fbqNetErr(e)){stop={r,last:true};i++;break}", "");   /* W335 起停下時記 stop */
  const X = flushPhone(r => r.rid === "R-1203-BBBB" ? "net" : "ok", noBreak); X.store.set("fbQueue", Q4); await X.ctx.flushFeedback(); assert.equal(X.tried.length, 4, "沒停下來");
  /* 拿掉 net 標記、fbqNetErr 只看 net：逾時就不會停 */
  const noNet = swap(swap(SET0, "x.net=true;throw x", "throw x"), "if(e&&(e.net===true||e.name===\"TypeError\"||e.name===\"AbortError\"))return true;", "");
  const a = await settle(rcptPhone(async () => { throw new TypeError("Failed to fetch") }, noNet).ctx.postForm(REP)); assert.notEqual(a.v.net, true, "拿掉後沒有 net 標記");
  const Y = flushPhone(r => r.rid === "R-1203-BBBB" ? "abort" : "ok", noNet); Y.store.set("fbQueue", Q4); await Y.ctx.flushFeedback(); assert.equal(Y.tried.length, 4, "拿掉後逾時不會停");
  /* 不看 HTTP 狀態：500 也算送出 */
  const noOk = swap(SET0, "if(!r.ok)throw new Error(\"收件網址回 \"+r.status);", "");
  assert.equal((await settle(rcptPhone(async () => res(500, { ok: true, no: REP.rid }), noOk).ctx.postForm(REP))).st, "ok", "拿掉後 500 被當成送出");
  /* 拿掉逾時：一直不回就一直卡著 */
  const noTimer = swap(SET0, "t=ac?setTimeout(()=>ac.abort(),RCPT_MS):0", "t=0");
  const P = rcptPhone(hang(), noTimer), p = settle(P.ctx.postForm(REP)); await tick(); assert.equal(P.timers.length, 0); assert.equal((await p).st, "pending", "沒有逾時就永遠卡著");
  /* 拿掉送出中鎖：連點送兩筆 */
  const noBusy = swap(SET0, "async function srvDelGo(){if(SRV_DEL_BUSY)return toast(\"🗑 刪除申請送出中…\");", "async function srvDelGo(){");
  const D = delPhone(noBusy); D.ctx.srvDelGo(); await tick(); D.ctx.srvDelGo(); await tick(); assert.equal(D.calls(), 2, "拿掉後連點送兩筆");
  /* 拿掉 finally 恢復：失敗後按鈕一直停用 */
  const noBack = swap(SET0, "finally{SRV_DEL_BUSY=false;srvDelBtn(false)}", "");
  const E = delPhone(noBack), pe = E.ctx.srvDelGo(); await tick(); E.done().no(new Error("壞了")); await pe; assert.equal(E.btn.disabled, true, "拿掉後失敗不恢復");
  /* 拿掉檢舉的恢復：出錯後按鈕卡在送出中（錯誤往外丟） */
  const noRep = swap(SAFE0, "catch(err){lbsGoBack(e.target,err)}", "finally{}");
  const F = repPhone(noRep); F.ctx.lbsReport({ id: "u1", name: "壞名字" }); F.why[0].onclick(); await F.go.onclick({ target: F.go }).catch(() => { });
  assert.equal(F.go.disabled, true, "拿掉後按鈕卡在停用"); assert.equal(F.go.textContent, "送出中…");
  /* 拿掉送出後防重複那段的 try：寫不進手機就變成「送出檢舉失敗」 */
  const noTry = swap(SAFE0, 'if(st!=="lost")try{', 'if(st!=="lost"){'), noTry2 = swap(noTry, 'store.set("lbRep",R3)}catch(e){}   /* W226 後續', 'store.set("lbRep",R3)}   /* W226 後續');
  const G = repPhone(noTry2, true); G.ctx.lbsReport({ id: "u1", name: "壞名字" }); G.why[0].onclick(); await G.go.onclick({ target: G.go });
  assert.ok(G.toasts.some(t => /送出檢舉失敗/.test(t)), "拿掉後已送出的檢舉被說成失敗");
});
