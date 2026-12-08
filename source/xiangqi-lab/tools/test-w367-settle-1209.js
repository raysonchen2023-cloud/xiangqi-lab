// 12/09 W367：net-harness.js 的 settle（等非同步工作做完）以前只數 tick（100000 次 setImmediate，看機器約 0.1～1.2 秒）。
// 轉移碼 v4 的 PBKDF2 在執行緒池用真實時間算，電腦一忙就超過，CI 的 guard-base 偶發「非同步工作一直做不完」（test-w158d 18/20、19/20）。
// 修法：至少等 100000 個 tick，而且真實時間超過時限（預設 30 秒，XQ_SETTLE_MS 可調）才算做不完。
// 這裡驗：①慢的工作（真實 3 秒）等得到 ②永遠做不完的照樣丟錯 ③改壞驗證：換回只數 tick 的舊版、或拿掉時限，都要抓到
// 改壞驗證用假的 tick 和 Date：工作照 tick 數完成（第 150000 個 tick 才做完）、時鐘不動，結果跟機器快慢無關（#621 審查意見）。
// 注意：第 1、2 項用真實時間，電腦很忙時換回舊版也可能過。分得出新舊版的是第 4、5 項（換回只數 tick、拿掉時限），
//   以及第 7 項（拿掉 tick 下限）；第 3、6 項確認新版等得到。第 3～7 項用假 tick、假時鐘，跟機器快慢無關。
// 12/09 W367②（#621 複審不擋的 4 點）：每項加 120 秒逾時，改壞成「永遠不丟錯」時不會卡到 CI 工作逾時；
//   補第 6、7 項：時限已經到了，也要先等滿 100000 個 tick（拿掉 tick 下限的改壞要抓到）。
//   逾時只會把那一項判失敗，停不掉 settle 的 setImmediate 迴圈（#623 審查）：build() 收 t.signal，中止後下一個 tick 就丟錯，程序才會結束。
// 用法：node source/run-tests.js test-w367-settle-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const T = { timeout: 120000 };
const H = require("./net-harness.js");
const SRC = fs.readFileSync(path.join(__dirname, "net-harness.js"), "utf8");

/* 追蹤一件真實時間 ms 後才做完的工作（跟 WebCrypto 一樣算在 PEND 裡） */
function slow(PEND, ms) { PEND.n++; setTimeout(() => { PEND.n-- }, ms) }

/* 從原始碼取出 settle（含它用到的常數）組成獨立函式，給改壞驗證換版用。
   opt.tick、opt.Date 可換成假的；沒給就用真的 setImmediate 和 Date。
   opt.signal（node:test 的 t.signal）中止後，下一個 tick 就丟錯，改壞成永遠等下去時迴圈也會停 */
function build(src, PEND, opt) {
  opt = opt || {};
  const a = src.indexOf("const SETTLE_TICKS"), b = src.indexOf("async function settle()");
  const e = src.indexOf("\n", b);
  if (b < 0) throw Error("net-harness.js 找不到 settle");
  const body = (a >= 0 && a < b ? src.slice(a, b) : "") + src.slice(b, e < 0 ? undefined : e);
  const base = opt.tick || (() => new Promise(r => setImmediate(r)));
  const tick = () => opt.signal && opt.signal.aborted ? Promise.reject(Error("逾時中止 settle")) : base();
  return new Function("PEND", "tick", "Date", body + "\nreturn settle;")(PEND, tick, opt.Date || Date);
}
/* 假情境：一件工作在第 done 個 tick 才做完，時鐘永遠停在 0（所以時限永遠不會到） */
function tickWork(PEND, done) {
  let n = 0; PEND.n++;
  return { tick: () => { if (++n === done) PEND.n--; return new Promise(r => setImmediate(r)) }, Date: { now: () => 0 }, count: () => n };
}
const OLD = "async function settle() { for (let i = 0; i < 100000; i++) { await tick(); if (!PEND.n) { await tick(); if (!PEND.n) return } } throw new Error(\"非同步工作一直做不完\") }";

test("慢的工作（真實 3 秒）settle 等得到，不會判成做不完", T, async () => {
  assert.equal(H.PEND.n, 0, "開始前還有沒做完的工作");
  slow(H.PEND, 3000);
  const t0 = Date.now();
  await H.settle();
  assert.equal(H.PEND.n, 0);
  assert.ok(Date.now() - t0 >= 2900, "沒等到工作做完就回來了");
});

test("永遠做不完的工作，時限到了照樣丟「非同步工作一直做不完」", T, async (t) => {
  const PEND = { n: 1 }, old = process.env.XQ_SETTLE_MS;
  process.env.XQ_SETTLE_MS = "500";
  try {
    const settle = build(SRC, PEND, { signal: t.signal }), t0 = Date.now();
    await assert.rejects(settle(), /非同步工作一直做不完/);
    assert.ok(Date.now() - t0 >= 500, "時限還沒到就丟錯");
  } finally { if (old === undefined) delete process.env.XQ_SETTLE_MS; else process.env.XQ_SETTLE_MS = old }
});

test("從原始碼組出來的 settle：tick 數超過 100000、時限沒到的工作等得到", T, async (t) => {
  const PEND = { n: 0 }, w = tickWork(PEND, 150000); w.signal = t.signal;
  await build(SRC, PEND, w)();
  assert.equal(PEND.n, 0);
  assert.ok(w.count() >= 150000, "沒等到第 150000 個 tick 就回來了");
});

test("改壞驗證：換回只數 tick 的舊版，第 150000 個 tick 才做完的工作會被判成做不完", T, async (t) => {
  assert.equal(SRC.split(OLD).length, 1, "net-harness.js 還是舊版 settle");
  const bad = SRC.replace(/const SETTLE_TICKS[^\n]*\n/, "").replace(/async function settle\(\)[^\n]*/, OLD);
  assert.notEqual(bad, SRC, "改壞沒改到");
  const PEND = { n: 0 }, w = tickWork(PEND, 150000); w.signal = t.signal;
  await assert.rejects(build(bad, PEND, w)(), /非同步工作一直做不完/);
  assert.equal(PEND.n, 1, "工作不該已經做完");
});

test("改壞驗證：拿掉時限、只剩 tick 下限也一樣抓得到（時限那一段不能省）", T, async (t) => {
  const bad = SRC.replace("if (i >= SETTLE_TICKS && Date.now() - t0 > lim) break", "if (i >= SETTLE_TICKS) break");
  assert.notEqual(bad, SRC, "改壞沒改到");
  const PEND = { n: 0 }, w = tickWork(PEND, 150000); w.signal = t.signal;
  await assert.rejects(build(bad, PEND, w)(), /非同步工作一直做不完/);
  assert.equal(PEND.n, 1, "工作不該已經做完");
});

/* 時鐘每讀一次就走 1 毫秒、時限設 1 毫秒（時限一開始就算到了），工作在第 50000 個 tick 才做完 */
async function earlyLimit(src, signal) {
  const PEND = { n: 0 }, w = tickWork(PEND, 50000), old = process.env.XQ_SETTLE_MS;
  let ms = 0; w.Date = { now: () => ++ms }; w.signal = signal;
  process.env.XQ_SETTLE_MS = "1";
  try { await build(src, PEND, w)(); return { PEND, w } } finally { if (old === undefined) delete process.env.XQ_SETTLE_MS; else process.env.XQ_SETTLE_MS = old }
}

test("時限已經到了，也要先等滿 100000 個 tick：第 50000 個 tick 才做完的工作等得到", T, async (t) => {
  const { PEND, w } = await earlyLimit(SRC, t.signal);
  assert.equal(PEND.n, 0);
  assert.ok(w.count() >= 50000, "沒等到第 50000 個 tick 就回來了");
});

test("改壞驗證：拿掉 tick 下限、只看時限，時限一到就放棄，會被抓到（tick 下限那一段不能省）", T, async (t) => {
  const bad = SRC.replace("if (i >= SETTLE_TICKS && Date.now() - t0 > lim) break", "if (Date.now() - t0 > lim) break");
  assert.notEqual(bad, SRC, "改壞沒改到");
  await assert.rejects(earlyLimit(bad, t.signal), /非同步工作一直做不完/);
});
