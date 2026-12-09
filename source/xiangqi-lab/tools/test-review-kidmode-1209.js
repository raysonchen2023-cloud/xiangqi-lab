// 12/09 ASO 查證（開發者選單「登記 P2，由我修」）：兒童模式不叫 App 內評分視窗（m/07rv-review.js rvKid）。
//   兒童模式＝家長設定 store "fmCfg".kid===true（跟 07m6-acct.js acctKid 同一個判斷）。
//   檢查：①兒童模式下贏棋、每日同題都不叫，也不累計好結果次數；②關掉兒童模式照常叫（沒有把評分整個關掉）。
// 不開瀏覽器：vm 跑整支 07rv-review.js，計時器、事件、存檔、XQNative 都用假的。
// 改壞驗證：把 rvKid 換成永遠回 false，同一套檢查要失敗；印出改到什麼和對照組結果。
// 用法：node --test xiangqi-lab/tools/test-review-kidmode-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07rv-review.js"), "utf8");

function load(mem0, src) {
  const mem = Object.assign({}, mem0), calls = { review: 0 }, ev = {}, timers = [], clk = { now: Date.UTC(2026, 11, 9, 4) };
  const dq = { d: {} };
  const ctx = {
    console, Math, JSON, Promise, Array, Object, Number, String, Error,
    Date: { now: () => clk.now },
    setTimeout: (f, ms) => { timers.push({ f, at: clk.now + ms, id: timers.length + 1 }); return timers.length },
    clearTimeout: (id) => { const t = timers.find((x) => x.id === id); if (t) t.dead = 1 },
    addEventListener: (k, f) => { (ev[k] = ev[k] || []).push(f) },
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: () => {}, prompt: () => {},
    location: { origin: "https://xq.example", pathname: "/m.html", href: "https://xq.example/m.html" },
    APP_HOME: "https://xq.example/m.html", OFF: false,
    navigator: {},
    dqAll: () => dq, dqRecord: (k, r) => { if (dq.d[k]) return dq.d[k]; dq.d[k] = r; return r },
  };
  ctx.window = ctx;
  ctx.XQNative = { has: (n) => n === "XQReview", plug: (n) => (n === "XQReview" ? { requestReview: () => { calls.review++; return Promise.resolve({ ok: true }) } } : null) };
  ctx.Capacitor = { getPlatform: () => "ios" };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const fire = (k, detail) => (ev[k] || []).forEach((f) => f({ detail }));
  const tick = async (ms) => { clk.now += ms; for (const t of timers) if (!t.dead && !t.done && t.at <= clk.now) { t.done = 1; t.f() } await new Promise((r) => setImmediate(r)) };
  return { ctx, mem, calls, fire, tick };
}

async function chk(src) {
  /* ① 兒童模式：贏棋不叫、不累計 */
  let E = load({ fmCfg: { kid: true }, rvAsk: { n: 5, at: [] } }, src);
  E.fire("xq-result", "win"); await E.tick(3000);
  assert.equal(E.calls.review, 0, "兒童模式贏棋不叫評分");
  assert.equal(E.mem.rvAsk.n, 5, "兒童模式不累計好結果次數");
  /* ① 兒童模式：每日同題自己解出來也不叫 */
  E = load({ fmCfg: { kid: true }, rvAsk: { n: 5, at: [] } }, src);
  E.ctx.dqRecord("2026-12-09", { w: 1, l: 0 }); await E.tick(3000);
  assert.equal(E.calls.review, 0, "兒童模式每日同題不叫評分");
  /* ② 對照組：沒開兒童模式照常叫（kid:false 也算沒開） */
  E = load({ fmCfg: { kid: false }, rvAsk: { n: 5, at: [] } }, src);
  E.fire("xq-result", "win"); await E.tick(3000);
  assert.equal(E.calls.review, 1, "沒開兒童模式照常叫評分");
}

test("兒童模式不叫 App 內評分視窗", async () => { await chk(SRC) });

test("改壞驗證：rvKid 永遠回 false 時檢查要失敗", async () => {
  const a = 'function rvKid(){try{return(store.get("fmCfg",null)||{}).kid===true}catch(e){return false}}';
  assert.equal(SRC.split(a).length, 2, "找不到 rvKid 原文，改壞沒套上");
  const bad = SRC.replace(a, "function rvKid(){return false}");
  assert.notEqual(bad, SRC, "改壞沒套上");
  console.log("改壞：rvKid 換成 function rvKid(){return false}");
  await assert.rejects(chk(bad), /兒童模式/, "改壞後檢查應該失敗");
  console.log("對照組：原程式通過、改壞版失敗");
});
