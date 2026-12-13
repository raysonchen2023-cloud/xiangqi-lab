// 12/13 玩法盤查 PA069（P1）：今日異象、自由擺陣的起始局面有 Pikafish 不收的子數（例如黑方三門炮）時，下到子數回到正常那一手，
//   local.js 改叫 Pikafish，以前送的是「超額的起始局面＋走過的步」，Pikafish 報 Unsupported position、沒有 bestmove，電腦永遠不走。
//   現在要從「子數第一次回到正常」的局面起送。local.js 整支在沙盒裡跑（假環境照 test-pa020-021-1212.js），假引擎記下被送的局面。
// 改壞驗證：把 engPos 換回修正前那一行（見最後一項），第一項會紅。
// 用法：node source/run-tests.js test-omen-engpos-1213.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const LOC = rd("xiangqi-lab/src/local.js");
const sq = C.parseSq;
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, store = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, v); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => store; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
/* 假計時器：10 秒以上的不跑（engRace 的 60 秒逾時），不然「還在想」會被當成逾時重試，模擬不到電腦還在想。
   假引擎：每次被問就記下局面（著法串），回覆由測試排的 T.reply(局面) 決定，可以回一個還沒兌現的 Promise＝「還在想」 */
function tab(src) {
  const m = new Map(), Q = [], T = { asked: [], Q, m };
  const ls = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } };
  const ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON, setTimeout: (fn, ms) => { if ((+ms || 0) < 10000) Q.push(fn); return Q.length + 1 }, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "#/play", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, document: { hidden: false, addEventListener() {} }, atob: s => Buffer.from(s, "base64").toString("binary"),
    XQEngine: { ready: true, search: async (q) => { const key = (q.moves || []).join(" "); T.asked.push(key); const best = await T.reply(key); return { best, lines: [{ k: 1, v: 0, mv: best, pv: [best] }] } } } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(rd("xiangqi-lab/site/core.js"), ctx); vm.runInContext(src || LOC, ctx); T.ctx = ctx;
  T.api = async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b)));
  T.pump = async (k = 120) => { for (let i = 0; i < k && Q.length; i++) { const f = Q.shift(); try { const r = f(); if (r && r.catch) r.catch(() => {}) } catch (e) {} for (let j = 0; j < 6; j++) await new Promise(r => setImmediate(r)) } };
  return T;
}
/* 標準開局，黑方在 c2 多放一門炮（黑炮 3 門＝超額）；紅方第一手 b0c2 用傌吃掉它，子數回到正常，輪到電腦（黑方）就會叫 Pikafish */
const OVER = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1Cc4C1/9/RNBAKABNR";
const MAX = { k: 1, a: 2, b: 2, n: 2, r: 2, c: 2, p: 5 };
const over = f => { const n = {}; for (const ch of String(f).split(" ")[0]) if (/[a-zA-Z]/.test(ch)) n[ch] = (n[ch] || 0) + 1; return Object.keys(n).filter(k => n[k] > MAX[k.toLowerCase()]) };
async function run(src) {
  const T = tab(src), seen = [];
  T.reply = () => Promise.resolve("h9g7");
  const s0 = T.ctx.XQEngine.search; T.ctx.XQEngine.search = async (q, ...a) => { seen.push(JSON.parse(JSON.stringify(q))); return s0(q, ...a) };
  let s = await T.api("/play/new", { human: "r", lx: 6, journey: "gxd:2026-12-14", lv: { fen: OVER, turn: "r" }, dx: 0 });
  assert.equal(s.moves.length, 0, "開局沒有走子");
  s = await T.api("/play/move", { f: sq("b0"), t: sq("c2") });
  for (let i = 0; i < 8; i++) await T.pump();
  s = await T.api("/play/state");
  return { T, s, seen };
}
test("PA069：起始局面子數超額、吃回正常後，送給 Pikafish 的局面不能有超額子數，而且電腦有走", async () => {
  const { s, seen } = await run();
  assert.ok(seen.length, "子數回到正常後有叫 Pikafish");
  for (const q of seen) assert.deepEqual(over(q.fen || ""), [], "送出的局面沒有超額子數：" + JSON.stringify(q));
  const q = seen[0];
  assert.ok(q.fen && q.fen.endsWith(" b"), "從吃子之後、輪黑走的局面起送：" + q.fen);
  assert.deepEqual(q.moves || [], [], "那個局面之後還沒有別的步");
  assert.equal(s.moves.length, 2, "電腦走了一步（h9g7）：" + s.moves.length);
});
test("PA069：一般開局（沒有起始局面）照舊送走過的步", async () => {
  const T = tab(), seen = [];
  T.reply = () => Promise.resolve("h9g7");
  const s0 = T.ctx.XQEngine.search; T.ctx.XQEngine.search = async (q, ...a) => { seen.push(JSON.parse(JSON.stringify(q))); return s0(q, ...a) };
  await T.api("/play/new", { human: "r", level: 3, arena: "x" });
  await T.api("/play/move", { f: sq("h2"), t: sq("e2") });
  for (let i = 0; i < 8; i++) await T.pump();
  assert.ok(seen.length && !seen[0].fen && JSON.stringify(seen[0].moves) === '["h2e2"]', "照舊只送著法：" + JSON.stringify(seen[0]));
});
test("改壞驗證：engPos 換回修正前那一行，送出的局面帶超額子數", async () => {
  const old = '  const engPos=()=>P.ed&&P.ed.length?{fen:fen(P.board,P.turn)}:P.start?{fen:P.start+" "+(P.startTurn==="b"?"b":"w"),moves:ucis()}:{moves:ucis()};';
  const i = LOC.indexOf("  const engStart=()=>"), j = LOC.indexOf("\n", LOC.indexOf("  const engPos=()=>"));
  assert.ok(i > 0 && j > i, "找得到修正的那幾行");
  const bad = LOC.slice(0, i) + old + LOC.slice(j);
  const { seen } = await run(bad);
  assert.ok(seen.length && over(seen[0].fen || "").length > 0, "舊寫法送出超額的起始局面：" + JSON.stringify(seen[0]));
});
