// 12/11：封測 P0-3D 真實觸控檢查 xiangqi-android/scripts/check-3d.js 每個情境開局前，用 RV_HOLD 把評分邀請 rvAsk 記成「剛問過」。
//   起因：#668 的評分邀請（m/07rv-review.js）第二次贏棋後跳；Android 是 App 自己的原生小視窗，蓋在 WebView 上，網頁清不掉，
//   九情境兩輪一直贏棋，跑到後面合法落點會被判「被蓋住」（iOS 建置 18 的 P0-3D 撞上同一件事，iOS 的 p03d.js 已經這樣做）。
//   這支用 vm 載入真正的 07rv-review.js（假的 store、假的原生外掛），驗：
//   ① 不記：連贏幾盤，App 自己的 xqReviewAsk 真的會叫原生評分視窗（證明這個測試環境觸發得到）
//   ② 執行 RV_HOLD 後：再連贏 10 盤也不叫；rvHoldOk 通過；過了 60 天又會叫（證明不是把評分功能關掉）
//   ③ 反測：RV_HOLD 改成記空的、或 App 沒有評分程式，rvHoldOk 判失敗
//   ④〔混合〕run() 在 ready() 之後、開局 START 之前執行 RV_HOLD，記不進去就丟錯；summary.json 寫 rvHold；拿掉那一步這項會紅
// 用法：node --test xiangqi-lab/tools/test-check-3d-rvhold-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const F = path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "check-3d.js");
const RVF = path.join(__dirname, "..", "..", "xiangqi-db", "m", "07rv-review.js");
const rd = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SRC = rd(F), RV_SRC = rd(RVF);
const C3 = require(F);
const DAY = 864e5;

/* 一支假手機：載入真的 07rv-review.js；時鐘可以撥；原生評分外掛記下被叫幾次；setTimeout 存起來由 flush 跑 */
function phone() {
  const m = new Map(), timers = [], asked = [], evs = {};
  let t = Date.UTC(2026, 11, 11, 4, 0, 0);
  const D = class extends Date { constructor(...a) { a.length ? super(...a) : super(t) } static now() { return t } };
  const ctx = { console, Math, JSON, Promise, Array, Object, Number, String,
    Date: D,
    store: { get: (k, d) => m.has(k) ? JSON.parse(m.get(k)) : d, set: (k, v) => { m.set(k, JSON.stringify(v === undefined ? null : v)) } },
    setTimeout: (f) => { timers.push(f); return timers.length }, clearTimeout() { },
    addEventListener: (n, f) => { (evs[n] = evs[n] || []).push(f) }, removeEventListener() { },
    i18nLang: () => "zh", navigator: { userAgent: "Mozilla/5.0 (Linux; Android 16)", maxTouchPoints: 5 },
    location: { href: "capacitor://localhost/" }, document: { querySelector: () => null, getElementById: () => null } };
  ctx.window = ctx;
  ctx.Capacitor = { getPlatform: () => "android" };
  ctx.XQNative = { has: (n) => n === "XQReview", plug: () => ({ requestReview: (o) => { asked.push(o); return Promise.resolve({ ok: true, action: "later" }) } }) };
  vm.createContext(ctx);
  vm.runInContext(RV_SRC, ctx, { filename: "07rv-review.js" });
  const run = (code) => vm.runInContext(code, ctx);
  /* 贏一盤：照 App 的事件（xq-result win），再把等待的計時器跑完 */
  const win = async () => { for (const f of evs["xq-result"] || []) f({ detail: "win" }); while (timers.length) timers.shift()(); await new Promise((r) => setImmediate(r)) };
  return { run, win, asked, ahead: (ms) => { t += ms }, store: ctx.store };
}

test("① 不記：連贏三盤，App 自己的 xqReviewAsk 會叫原生評分視窗（這個測試環境真的觸發得到）", async () => {
  const p = phone();
  for (let i = 0; i < 3; i++) await p.win();
  assert.equal(p.asked.length, 1, "第二盤贏應該叫一次；沒叫代表這支測試觸發不到，後面的『不叫』不算數");
});

test("② 執行 RV_HOLD：記成剛問過、rvHoldOk 通過；再贏 10 盤不叫；過了 60 天又會叫", async () => {
  const p = phone();
  await p.win();   /* 玩家狀態：已經贏過一盤，下一盤贏就會問 */
  const R = JSON.parse(JSON.stringify(p.run(C3.RV_HOLD)));
  assert.equal(R.present, true); assert.equal(R.key, "rvAsk");
  assert.equal(R.can, false); assert.equal(R.canLater, true);
  assert.equal(C3.rvHoldOk(R), true, JSON.stringify(R));
  for (let i = 0; i < 10; i++) { p.ahead(60e3); await p.win() }
  assert.equal(p.asked.length, 0, "記成剛問過以後，九情境期間怎麼贏都不該叫評分視窗");
  p.ahead(61 * DAY); await p.win();
  assert.equal(p.asked.length, 1, "過了 60 天又會叫：RV_HOLD 沒有把評分功能關掉");
});

test("③ 反測：記空的、App 沒有評分程式、讀回來的時間不是剛剛，rvHoldOk 都判失敗", async () => {
  const p = phone();
  const bad = C3.RV_HOLD.replace("store.set(RV.KEY,{n:0,at:[now]})", "store.set(RV.KEY,{n:0,at:[]})");
  assert.notEqual(bad, C3.RV_HOLD, "改壞要真的改到");
  const R = JSON.parse(JSON.stringify(p.run(bad)));
  assert.equal(C3.rvHoldOk(R), false, "記空的：rvCan 會放行，要判失敗");
  for (let i = 0; i < 3; i++) await p.win();
  assert.equal(p.asked.length, 1, "對照：記空的照樣會跳評分視窗");
  assert.equal(C3.rvHoldOk({ present: false }), false);
  assert.equal(C3.rvHoldOk(null), false);
  const ok = JSON.parse(JSON.stringify(phone().run(C3.RV_HOLD)));
  assert.equal(C3.rvHoldOk(Object.assign({}, ok, { last: ok.now - 3600e3 })), false, "記的不是剛剛");
  assert.equal(C3.rvHoldOk(Object.assign({}, ok, { canLater: false })), false, "過 60 天還不能問＝rvCan 沒在看時間，不算數");
  assert.equal(C3.rvHoldOk(Object.assign({}, ok, { key: "x" })), false);
  assert.equal(C3.rvHoldOk(Object.assign({}, ok, { can: true })), false, "現在還能問＝沒記成剛問過（#720 審查）");
  assert.equal(C3.rvHoldAll([{ rvHold: ok }, { rvHold: ok }]), true);
  assert.equal(C3.rvHoldAll([{ rvHold: ok }, {}]), false, "有一個情境沒記到就不是全部");
  assert.equal(C3.rvHoldAll([]), false);
  /* 不是用略過或已知問題處理 */
  assert.doesNotMatch(C3.RV_HOLD, /known|pass|skip/i);
});

function runOrderOk(src) {
  const i = src.indexOf("async function run("), j = src.indexOf("\n}\n", i);
  if (i < 0 || j < 0) return false;
  const body = src.slice(i, j);
  const a = body.indexOf("await ready()"), b = body.indexOf("R.rvHold = await c.ev(RV_HOLD)"), c = body.indexOf("if (!rvHoldOk(R.rvHold)) throw"), d = body.indexOf("await c.ev(START[");
  return a >= 0 && b > a && c > b && d > c;
}
test("〔混合〕④ run() 在 ready() 之後、開局 START 之前執行 RV_HOLD，記不進去就丟錯；summary.json 寫 rvHold；拿掉那一步這項會紅", () => {
  assert.equal(runOrderOk(SRC), true);
  assert.equal(runOrderOk(SRC.replace("    R.rvHold = await c.ev(RV_HOLD);\n", "")), false, "拿掉那一步，順序檢查要抓得到");
  assert.equal(runOrderOk(SRC.replace(/    if \(!rvHoldOk\(R\.rvHold\)\) throw[^\n]*\n/, "")), false, "拿掉失敗就丟錯，要抓得到");
  assert.match(SRC, /S\.rvHold = \{ how: [^\n]*all: rvHoldAll\(S\.results\) \};\n/);
});
