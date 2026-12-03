// W341（12/04）：檢舉、刪除請求第一次送收件處碰上冷啟動逾時，回條不再說「現在送不出去」。
//   逾時照 W226 丟連線錯誤、排進待送佇列、之後補送（收件處照編號去重）；這支只改「怎麼說」：
//   rcptPost 的錯誤多記 timeout，sendRecord 把逾時排隊的編號記進 FBQ_SLOW，檢舉、刪除申請的回條看到就改說「收件處回得慢，App 會自動再確認」。
//   斷線、收件處回錯照舊說「還沒送出」；之後送成功就從 FBQ_SLOW 拿掉。用 vm 跑 App 原始碼切出來的真程式，假的 fetch／計時器／store／DOM。
// 用法：node source/run-tests.js test-w341-rcpt-slow-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SET0 = rd("05-settings.js"), SAFE0 = rd("07x4-lobbysafe.js"), I18N = rd("07i18n.js");
function cut(src, a, b, name) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + name); return src.slice(i, j) }
const FORM = (S) => cut(S, "const FEEDBACK_FORM=", "// 截圖", "FEEDBACK_FORM");
const POST = (S) => cut(S, "async function postForm(rec){", "async function flushFeedback(){", "postForm、rcptPost");
const FLUSH = (S) => cut(S, "async function flushFeedback(){", "/* ---------- W158①：以上", "sendRecord、FBQ_SLOW");
const DELGO = (S) => cut(S, "async function srvDelGo(", "\n\n// ================= 意見回饋", "srvDelGo");
const DONE = (S) => cut(S, "function lbsReportDone(", "\nfunction lbsCss(", "lbsReportDone");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const tick = () => new Promise((r) => setImmediate(r));
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const REP = { type: "🚩 檢舉", text: "x", id: "dev1", rid: "R-1204-SLOW" };

/* 一支手機：真的 postForm＋sendRecord，fetch 照 step 回應（hang＝一直不回、被中斷才丟 AbortError；net＝斷線；500；ok） */
function phone(S) {
  const timers = [], mem = {}, steps = [];
  const store = { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } };
  const fetch = (u, o) => {
    const s = steps.shift();
    if (s === "hang") return new Promise((_, no) => { o.signal.addEventListener("abort", () => { const e = new Error("The operation was aborted."); e.name = "AbortError"; no(e) }) });
    if (s === "net") return Promise.reject(new TypeError("Failed to fetch"));
    if (s === 500) return Promise.resolve(res(500, { ok: false }));
    return Promise.resolve(res(200, { ok: true, no: REP.rid }));
  };
  const ctx = vm.createContext({ URLSearchParams, AbortController, console, store, fetch, window: {}, navigator: { onLine: true, sendBeacon: () => true },
    setTimeout: (f, ms) => { timers.push(f); return timers.length }, clearTimeout: () => { }, toast: () => { } });
  vm.runInContext(FORM(S || SET0) + "\n" + POST(S || SET0) + "\n" + FLUSH(S || SET0) + "\n;this.sendRecord=sendRecord;this.fbqSlow=fbqSlow;", ctx);
  /* 送一筆：逾時的話觸發最新那個計時器 */
  const send = async (step) => { steps.push(step); const p = ctx.sendRecord({ ...REP }); for (let i = 0; i < 5; i++)await tick(); if (step === "hang") timers[timers.length - 1](); return p };
  return { ctx, mem, send };
}

test("逾時：照 W226 排進待送佇列、回 false，並記成「收件處回得慢」", async () => {
  const P = phone();
  assert.equal(await P.send("hang"), false);
  assert.equal(P.mem.fbQueue.length, 1, "逾時照舊排進佇列，之後補送");
  assert.equal(P.ctx.fbqSlow(REP.rid), true);
  assert.equal(P.ctx.fbqSlow(""), false); assert.equal(P.ctx.fbqSlow("R-1204-NONE"), false);
});

test("斷線、收件處回 500：照舊說「還沒送出」，不算回得慢；之後送成功就從 FBQ_SLOW 拿掉", async () => {
  const A = phone(); assert.equal(await A.send("net"), false); assert.equal(A.ctx.fbqSlow(REP.rid), false, "斷線");
  const B = phone(); assert.equal(await B.send(500), false); assert.equal(B.ctx.fbqSlow(REP.rid), false, "回 500");
  const C = phone(); await C.send("hang"); assert.equal(C.ctx.fbqSlow(REP.rid), true);
  assert.equal(await C.send("ok"), true); assert.equal(C.ctx.fbqSlow(REP.rid), false, "送成功要拿掉");
});

test("檢舉回條：slow 說「收件處回得慢」、不說「現在送不出去」；q、sent、lost 照舊", () => {
  const html = []; const ctx = vm.createContext({ lbsCss: () => { }, esc: (s) => String(s), modal: (h) => html.push(String(h)), lbsMineSheet: () => { } });
  vm.runInContext(DONE(SAFE0) + "\n;this.lbsReportDone=lbsReportDone;", ctx);
  ctx.lbsReportDone("R-1", "slow"); assert.match(html[0], /收件處回得慢/); assert.doesNotMatch(html[0], /現在送不出去/); assert.match(html[0], /自動再確認/);
  ctx.lbsReportDone("R-1", "q"); assert.match(html[1], /現在送不出去/);
  ctx.lbsReportDone("R-1", "sent"); assert.match(html[2], /已送出/);
  ctx.lbsReportDone("R-1", "lost"); assert.match(html[3], /沒送出/);
  /* 送出那段把 fbqSlow 接上：st 是 q 且編號在 FBQ_SLOW 才改 slow */
  assert.ok(SAFE0.includes('if(st==="q"&&typeof fbqSlow==="function"&&fbqSlow(rid))st="slow"'), "檢舉送出那段要接 fbqSlow");
});

test("刪除申請回條：逾時排隊（fbqSlow）標題、內文改說還在確認；一般排隊照舊", async () => {
  const run = async (slow) => {
    const modals = []; const ctx = vm.createContext({ console, toast: () => { }, modal: (h) => modals.push(String(h)), esc: (s) => String(s),
      document: { getElementById: () => null }, srvDelLine: () => "", srvDelList: () => [], srvDelState: () => "q", fbqSlow: () => slow,
      srvDelSend: async () => ({ rid: "D-1204-AAAA", ok: false, forgot: false }) });
    vm.runInContext(DELGO(SET0) + "\n;this.srvDelGo=srvDelGo;", ctx); await ctx.srvDelGo(); return modals.join("\n");
  };
  const s = await run(true); assert.match(s, /刪除申請還在確認/); assert.match(s, /收件處回得慢/); assert.doesNotMatch(s, /現在送不出去/);
  const q = await run(false); assert.match(q, /刪除申請還沒送出/); assert.match(q, /現在送不出去/);
});

test("英文字典翻得出新的四句", () => {
  for (const k of ["刪除申請還在確認", "收件處回得慢"]) assert.ok(I18N.includes('"' + k + '":"'), "字典沒有：" + k);
  const q = SAFE0.match(/<b>收件處回得慢<\/b>：([^"]+)"/), d = SET0.match(/k==="slow"\?"(收件處回得慢：[^"]+)"/);
  assert.ok(q && d, "切不到兩段內文");
  assert.ok(I18N.includes('"' + q[1] + '":"'), "字典沒有檢舉那句"); assert.ok(I18N.includes('"' + d[1] + '":"'), "字典沒有刪除申請那句");
});

test("改壞驗證：拿掉逾時記號或拿掉記進 FBQ_SLOW，逾時那項就抓得到", async () => {
  const bad1 = swap(SET0, 'x.timeout=!!(e&&e.name==="AbortError");', "");
  const bad2 = swap(SET0, "try{if(e&&e.timeout&&rec&&rec.rid)FBQ_SLOW.add(rec.rid)}catch(x){}", "");
  for (const S of [bad1, bad2]) { const P = phone(S); assert.equal(await P.send("hang"), false); assert.equal(P.ctx.fbqSlow(REP.rid), false, "改壞後就不會記成回得慢") }
});
