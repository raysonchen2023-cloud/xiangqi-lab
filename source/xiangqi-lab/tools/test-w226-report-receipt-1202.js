// W226（12/2）：檢舉、刪除請求改走收件網址，收到回條才算送出。用 vm 跑 05-settings.js 真的 postForm、rcptPost，假的 fetch／sendBeacon。
// 12/03 開發者部署了收件網址，原始碼裡的 RCPT_URL 已經是真的網址；這裡就用原始碼那個網址跑，假的 fetch 只認它。
// 「沒設收件網址照舊」那項用把網址換成空字串的方式模擬沒部署。
// 用法：node source/run-tests.js test-w226-report-receipt-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const S = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "05-settings.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (a, b) => { const i = S.indexOf(a), j = S.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return S.slice(i, j) };
const FORM = cut("const FEEDBACK_FORM=", "// 截圖");
const SRC = cut("async function postForm(rec){", "async function flushFeedback(){");
const URL_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/;
const URL0 = (SRC.match(/const RCPT_URL="([^"]*)",RCPT_MS=20000;/) || [])[1];

/* 跑一次 postForm：fetchImpl(url, opt) 回 {ok,status,json}；回傳 {threw, calls, beacons} */
async function run(rec, fetchImpl, src) {
  const calls = [], beacons = [];
  const c = vm.createContext({ URLSearchParams, AbortController, setTimeout, clearTimeout, console,
    navigator: { onLine: true, sendBeacon: (u, b) => { beacons.push([u, String(b)]); return true } },
    fetch: async (u, o) => { calls.push([u, o && o.body ? String(o.body) : "", o && o.mode]); const r = await fetchImpl(u, o); return { ok: r.ok !== false, status: r.status || 200, json: async () => r.json } } });
  vm.runInContext((FORM + "\n" + (src || SRC) + "\n;this.postForm=postForm;"), c);
  let threw = null; try { await c.postForm(rec) } catch (e) { threw = e.message } return { threw, calls, beacons };
}
const REP = { type: "🚩 檢舉", text: "x", id: "dev12345", rid: "R-1202-ABCD" };
const NOURL = () => { const s = SRC.replace('const RCPT_URL="' + URL0 + '"', 'const RCPT_URL=""'); assert.notEqual(s, SRC, "換不掉收件網址"); return s };

test("原始碼：收件網址已部署，是 Apps Script 網頁應用程式的 /exec 網址", () => {
  assert.ok(URL0, "找不到 RCPT_URL");
  assert.match(URL0, URL_RE);
});

test("沒設收件網址（模擬沒部署）：檢舉照舊走 sendBeacon 送表單，不碰收件網址", async () => {
  const r = await run(REP, async () => ({ json: {} }), NOURL());
  assert.equal(r.threw, null); assert.equal(r.beacons.length, 1); assert.match(r.beacons[0][0], /formResponse$/); assert.equal(r.calls.length, 0);
});

test("有收件網址：檢舉送到收件網址、帶編號，回條編號對得上才算送出", async () => {
  const r = await run(REP, async () => ({ json: { ok: true, no: "R-1202-ABCD" } }));
  assert.equal(r.threw, null); assert.equal(r.beacons.length, 0, "不再走 sendBeacon");
  assert.equal(r.calls.length, 1); assert.equal(r.calls[0][0], URL0); assert.match(r.calls[0][1], /rid=R-1202-ABCD/); assert.match(r.calls[0][1], /entry\.878459997=/);
  assert.notEqual(r.calls[0][2], "no-cors", "要讀得到回應，不能用 no-cors");
});

test("收過的編號（dup）也算送出，但 dup 的編號也要對得上", async () => {
  assert.equal((await run(REP, async () => ({ json: { ok: true, dup: true, no: "R-1202-ABCD" } }))).threw, null);
  assert.ok((await run(REP, async () => ({ json: { ok: true, dup: true, no: "R-0000-ZZZZ" } }))).threw, "dup 但編號對不上要丟錯");
  assert.ok((await run(REP, async () => ({ json: { ok: true, dup: true } }))).threw, "dup 沒帶編號要丟錯");
});

test("沒拿到回條都要丟錯（交給 sendRecord 放進待送佇列）", async () => {
  for (const [n, f] of Object.entries({
    回ok假: async () => ({ json: { ok: false, err: "表單沒收下（400）" } }),
    編號對不上: async () => ({ json: { ok: true, no: "R-0000-ZZZZ" } }),
    沒有編號: async () => ({ json: { ok: true } }),
    HTTP錯: async () => ({ ok: false, status: 500, json: {} }),
    斷線: async () => { throw new Error("Failed to fetch") },
    回應不是物件: async () => ({ json: null }),
  })) { const r = await run(REP, f); assert.ok(r.threw, n + " 應該丟錯"); assert.equal(r.beacons.length, 0, n + " 不能退回 sendBeacon 假裝送出") }
});

test("一般意見回饋（沒有編號）不走收件網址，照舊送表單", async () => {
  const r = await run({ type: "💡 建議", text: "y" }, async () => ({ json: { ok: true } }));
  assert.equal(r.threw, null); assert.equal(r.calls.length, 0); assert.equal(r.beacons.length, 1);
});

test("刪除請求（D- 編號）也走收件網址", async () => {
  const r = await run({ type: "🗑 刪除請求", text: "z", rid: "D-1202-WXYZ" }, async () => ({ json: { ok: true, no: "D-1202-WXYZ" } }));
  assert.equal(r.threw, null); assert.equal(r.calls.length, 1); assert.equal(r.calls[0][0], URL0); assert.match(r.calls[0][1], /rid=D-1202-WXYZ/);
});

test("改壞驗證：拿掉編號比對、改成不看 ok、拿掉轉向那一行、網址被清空，都會被抓到", async () => {
  const noCheck = SRC.replace("j.no!==rec.rid", "false"); assert.notEqual(noCheck, SRC);
  assert.equal((await run(REP, async () => ({ json: { ok: true, no: "R-0000-ZZZZ" } }), noCheck)).threw, null, "拿掉編號比對後會放行對不上的回條");
  const noOk = SRC.replace("j.ok!==true||", ""); assert.notEqual(noOk, SRC);
  assert.equal((await run(REP, async () => ({ json: { ok: false, no: "R-1202-ABCD" } }), noOk)).threw, null, "不看 ok 會放行失敗的回條");
  const noRoute = SRC.replace("return rcptPost(rec,body);", ";"); assert.notEqual(noRoute, SRC);
  const r = await run(REP, async () => ({ json: { ok: false } }), noRoute); assert.equal(r.threw, null); assert.equal(r.beacons.length, 1, "沒轉向就又回到 sendBeacon 假裝送出");
  /* 網址被清空：斷線也會因為 sendBeacon 照收而「送出」，所以第一項要求網址一定要填 */
  const n = await run(REP, async () => { throw new Error("Failed to fetch") }, NOURL()); assert.equal(n.threw, null); assert.equal(n.beacons.length, 1, "網址空的就退回 sendBeacon、讀不到回條");
  assert.doesNotMatch((NOURL().match(/const RCPT_URL="([^"]*)",RCPT_MS=20000;/) || [])[1], URL_RE, "空網址過不了第一項的檢查");
});
