// 12/09 W367：net-harness.js 的 settle（等非同步工作做完）以前只數 tick（100000 次 setImmediate，約 0.1 秒）。
// 轉移碼 v4 的 PBKDF2 在執行緒池用真實時間算，電腦一忙就超過，CI 的 guard-base 偶發「非同步工作一直做不完」（test-w158d 18/20、19/20）。
// 修法：至少等 100000 個 tick，而且真實時間超過時限（預設 30 秒，XQ_SETTLE_MS 可調）才算做不完。
// 這裡驗：①慢的工作（真實 3 秒）等得到 ②永遠做不完的照樣丟錯 ③改壞驗證：換回只數 tick 的舊版，①要失敗
// 用法：node --test xiangqi-lab/tools/test-w367-settle-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const H = require("./net-harness.js");
const SRC = fs.readFileSync(path.join(__dirname, "net-harness.js"), "utf8");

/* 追蹤一件真實時間 ms 後才做完的工作（跟 WebCrypto 一樣算在 PEND 裡） */
function slow(PEND, ms) { PEND.n++; setTimeout(() => { PEND.n-- }, ms) }

/* 從原始碼取出 settle（含它用到的常數）組成獨立函式，給改壞驗證換版用 */
function build(src, PEND) {
  const a = src.indexOf("const SETTLE_TICKS"), b = src.indexOf("async function settle()");
  const e = src.indexOf("\n", b);
  if (b < 0) throw Error("net-harness.js 找不到 settle");
  const body = (a >= 0 && a < b ? src.slice(a, b) : "") + src.slice(b, e < 0 ? undefined : e);
  return new Function("PEND", "tick", body + "\nreturn settle;")(PEND, () => new Promise(r => setImmediate(r)));
}
const OLD = "async function settle() { for (let i = 0; i < 100000; i++) { await tick(); if (!PEND.n) { await tick(); if (!PEND.n) return } } throw new Error(\"非同步工作一直做不完\") }";

test("慢的工作（真實 3 秒）settle 等得到，不會判成做不完", async () => {
  assert.equal(H.PEND.n, 0, "開始前還有沒做完的工作");
  slow(H.PEND, 3000);
  const t0 = Date.now();
  await H.settle();
  assert.equal(H.PEND.n, 0);
  assert.ok(Date.now() - t0 >= 2900, "沒等到工作做完就回來了");
});

test("永遠做不完的工作，時限到了照樣丟「非同步工作一直做不完」", async () => {
  const PEND = { n: 1 }, old = process.env.XQ_SETTLE_MS;
  process.env.XQ_SETTLE_MS = "500";
  try {
    const settle = build(SRC, PEND), t0 = Date.now();
    await assert.rejects(settle(), /非同步工作一直做不完/);
    assert.ok(Date.now() - t0 >= 500, "時限還沒到就丟錯");
  } finally { if (old === undefined) delete process.env.XQ_SETTLE_MS; else process.env.XQ_SETTLE_MS = old }
});

test("從原始碼組出來的 settle 跟匯出的是同一套規則：慢的工作等得到", async () => {
  const PEND = { n: 0 }, settle = build(SRC, PEND);
  slow(PEND, 1500);
  await settle();
  assert.equal(PEND.n, 0);
});

test("改壞驗證：換回只數 tick 的舊版，慢的工作（1.5 秒）會被判成做不完", async () => {
  assert.equal(SRC.split(OLD).length, 1, "net-harness.js 還是舊版 settle");
  const bad = SRC.replace(/const SETTLE_TICKS[^\n]*\n/, "").replace(/async function settle\(\)[^\n]*/, OLD);
  assert.notEqual(bad, SRC, "改壞沒改到");
  const PEND = { n: 0 }, settle = build(bad, PEND);
  slow(PEND, 1500);
  await assert.rejects(settle(), /非同步工作一直做不完/);
  await new Promise(r => setTimeout(r, 1600));
});

test("改壞驗證：拿掉時限、只剩 tick 下限也一樣抓得到（時限那一段不能省）", async () => {
  const bad = SRC.replace("if (i >= SETTLE_TICKS && Date.now() - t0 > lim) break", "if (i >= SETTLE_TICKS) break");
  assert.notEqual(bad, SRC, "改壞沒改到");
  const PEND = { n: 0 }, settle = build(bad, PEND);
  slow(PEND, 1500);
  await assert.rejects(settle(), /非同步工作一直做不完/);
  await new Promise(r => setTimeout(r, 1600));
});
