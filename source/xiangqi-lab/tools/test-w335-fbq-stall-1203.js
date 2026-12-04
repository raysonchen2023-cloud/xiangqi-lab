/* W335（12/03 Windows Claude 1；#449 審查建議，iMac Claude 1 另開審查代理人找到）：補送佇列不再被一筆卡住，收件處限流也停這一輪。
   用 vm 跑 05-settings.js 切出來的真程式（flushFeedback、fbq*、postForm、rcptPost），假的 store／fetch／postForm。
   ① 某一筆每次都連線錯誤：第一輪停下時那筆排到最後，第二輪其他筆都送得出去（原本那筆留在最前面，後面全部永遠送不出）。
   ② 收件處回「太多了，晚點再送」：rcptPost 丟出帶 limit 的錯；flushFeedback 停這一輪、那筆留在原位，後面的不再一筆筆白撞。
   ③ 收件處回別的錯誤內容不帶 limit，照舊接著送下一筆。
   ④ 改壞驗證：失敗那筆放回最前面、拿掉 limit 停止、拿掉 limit 標記，都會被抓到。
   用法 node source/run-tests.js test-w335-fbq-stall-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const SET0 = fs.readFileSync(path.join(M, "05-settings.js"), "utf8").replace(/\r\n/g, "\n");
function cut(src, a, b, name) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + name); return src.slice(i, j) }
const FORM = S => cut(S, "const FEEDBACK_FORM=", "// 截圖", "FEEDBACK_FORM");
const POST = S => cut(S, "async function postForm(rec){", "async function flushFeedback(){", "postForm、rcptPost");
const FLUSH = S => cut(S, "async function flushFeedback(){", "/* ---------- W158①：以上", "flushFeedback、sendRecord、fbq*");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const Q4 = ["R-1203-AAAA", "R-1203-BBBB", "R-1203-CCCC", "R-1203-DDDD"].map(rid => ({ type: "🚩 檢舉", text: "x", rid }));

function flushPhone(outcome, S) {
  const ls = new Map(), sent = [], tried = [];
  const store = { get(k, d) { const v = ls.get(k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set(k, JSON.stringify(v)) } };
  const ctx = vm.createContext({ store, navigator: { onLine: true }, console, Set, JSON, FEEDBACK_FORM: { action: "x" }, toast() { }, window: {},
    postForm: async r => { tried.push(r.rid); const o = outcome(r); if (o === "ok") return true;
      if (o === "net") throw new TypeError("Failed to fetch");
      if (o === "limit") throw Object.assign(new Error("太多了，晚點再送"), { limit: true });
      throw new Error("表單沒收下（500）") } });
  ctx.lbsMineSet = (rid, st) => sent.push(rid);
  vm.runInContext(FLUSH(S || SET0) + "\n;this.flushFeedback=flushFeedback;", ctx);
  return { ctx, store, sent, tried, queue: () => (store.get("fbQueue", []) || []).map(r => r.rid) };
}
async function twoRounds(S) {
  const X = flushPhone(r => r.rid === "R-1203-BBBB" ? "net" : "ok", S); X.store.set("fbQueue", Q4);
  await X.ctx.flushFeedback(); const q1 = X.queue(); await X.ctx.flushFeedback();
  return { q1, q2: X.queue(), sent: X.sent.slice().sort() };
}
function rcptPhone(body, S) {
  const ctx = vm.createContext({ URLSearchParams, AbortController, console, navigator: { onLine: true, sendBeacon: () => true },
    setTimeout: () => 1, clearTimeout() { }, fetch: async () => ({ ok: true, status: 200, json: async () => body }) });
  vm.runInContext(FORM(S || SET0) + "\n" + POST(S || SET0) + "\n;this.postForm=postForm;", ctx);
  return ctx;
}
async function errOf(p) { try { await p } catch (e) { return e } return null }
const REP = { type: "🚩 檢舉", text: "x", id: "dev1", rid: "R-1203-ABCD" };

test("① 一筆一直連線錯誤：第一輪排到最後，第二輪其他筆都送出去", async () => {
  const r = await twoRounds();
  assert.deepEqual(r.q1, ["R-1203-CCCC", "R-1203-DDDD", "R-1203-BBBB"], "第一輪停下：失敗那筆排到最後");
  assert.deepEqual(r.sent, ["R-1203-AAAA", "R-1203-CCCC", "R-1203-DDDD"], "第二輪 C、D 送得出去");
  assert.deepEqual(r.q2, ["R-1203-BBBB"], "只剩一直連線錯誤的那筆");
});

test("② 收件處限流：rcptPost 丟帶 limit 的錯；flushFeedback 停這一輪、那筆留原位", async () => {
  const e = await errOf(rcptPhone({ ok: false, err: "太多了，晚點再送" }).postForm(REP));
  assert.ok(e, "限流要丟錯"); assert.equal(e.limit, true, "錯誤要帶 limit"); assert.notEqual(e.net, true, "限流不是連線錯誤");
  const X = flushPhone(r => r.rid === "R-1203-BBBB" ? "limit" : "ok"); X.store.set("fbQueue", Q4); await X.ctx.flushFeedback();
  assert.deepEqual(X.tried, ["R-1203-AAAA", "R-1203-BBBB"], "限流後不再一筆筆白撞");
  assert.deepEqual(X.queue(), ["R-1203-BBBB", "R-1203-CCCC", "R-1203-DDDD"], "那筆留在原位，後面照原順序");
});

test("③ 收件處回別的錯誤內容：不帶 limit，照舊接著送下一筆", async () => {
  const e = await errOf(rcptPhone({ ok: false, err: "表單沒收下（500）" }).postForm(REP));
  assert.ok(e); assert.notEqual(e.limit, true);
  const X = flushPhone(r => r.rid === "R-1203-BBBB" ? "bad" : "ok"); X.store.set("fbQueue", Q4); await X.ctx.flushFeedback();
  assert.equal(X.tried.length, 4); assert.deepEqual(X.queue(), ["R-1203-BBBB"]);
});

test("⑤ 刪除申請送出中再按「申請刪除」：不開確認框、提示送出中（#449 審查建議 3 的測試缺口；改壞驗證：拿掉開頭檢查就會開確認框）", () => {
  const ASK = S => cut(S, "function srvDelAsk(){", "async function srvDelGo(", "srvDelAsk");
  const run = (S, busy) => {
    const log = { modal: 0, toast: [] };
    const ctx = vm.createContext({ console, modal: () => { log.modal++ }, toast: t => { log.toast.push(String(t)) } });
    let err = null;
    try { vm.runInContext("let SRV_DEL_BUSY=" + busy + ";" + ASK(S) + ";srvDelAsk();", ctx) } catch (e) { err = e }
    return { ...log, err };
  };
  const a = run(SET0, true);
  assert.equal(a.err, null); assert.equal(a.modal, 0, "送出中不再開確認框"); assert.ok(a.toast.some(t => /送出中/.test(t)), "提示送出中");
  const bad = swap(SET0, "function srvDelAsk(){if(SRV_DEL_BUSY)return toast(\"🗑 刪除申請送出中…\");", "function srvDelAsk(){");
  const b = run(bad, true);
  assert.ok(b.modal > 0 || b.err, "拿掉開頭檢查後，送出中照樣往下開確認框（這一項要抓得到）");
});

test("④ 改壞驗證：失敗那筆放回最前面、拿掉 limit 停止、拿掉 limit 標記，都會被抓到", async () => {
  const front = swap(SET0, "stop.last?left.concat(rest,[stop.r])", "stop.last?left.concat([stop.r],rest)");
  const r = await twoRounds(front);
  assert.deepEqual(r.q2, ["R-1203-BBBB", "R-1203-CCCC", "R-1203-DDDD"], "放回最前面時 C、D 兩輪都送不出去（①要抓得到）");
  const noStop = swap(SET0, "if(e&&e.limit){stop={r,last:false};i++;break}", "");
  const X = flushPhone(r => r.rid === "R-1203-BBBB" ? "limit" : "ok", noStop); X.store.set("fbQueue", Q4); await X.ctx.flushFeedback();
  assert.equal(X.tried.length, 4, "拿掉 limit 停止後會一筆筆白撞（②要抓得到）");
  const noMark = swap(SET0, "if(j&&typeof j.err===\"string\"&&/^太多了/.test(j.err))x.limit=true;", "");
  const e = await errOf(rcptPhone({ ok: false, err: "太多了，晚點再送" }, noMark).postForm(REP));
  assert.notEqual(e.limit, true, "拿掉標記後限流錯誤不帶 limit（②要抓得到）");
});
