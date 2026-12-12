// 12/12 玩法盤查 PA020、PA021（挑戰電腦的悔棋）：local.js 整支在沙盒裡跑（假 localStorage、假引擎；假環境照 test-siege2-local.js）。
//   PA020：電腦還在想時悔棋、馬上改走別步，舊局面算出的回應不能下在新局面上，要針對新局面重算。
//   PA021：被將死或認輸後不能再悔棋接著下（不然翻盤贏了，對局紀錄還是輸的那一版、石桌往事也不算過關）。
// 改壞驗證：把 local.js 的修正拿掉（見最後一項），兩項行為測試都會紅。
// 用法：node --test xiangqi-lab/tools/test-pa020-021-1212.js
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
const ucis = s => s.moves.map(x => x.u || x.iccs || (x.f != null ? C.iccs(x.f, x.t) : ""));

async function pa020(src) {
  const T = tab(src);
  let release;
  const held = new Promise(r => { release = r });
  /* 第一次（玩家走 h2e2 之後）：卡住，等測試放行才回 h9g7；之後任何局面：回 a9b9（b2b9 之後黑車吃回炮） */
  T.reply = key => key === "h2e2" ? held.then(() => "h9g7") : Promise.resolve(key === "b2b9" ? "a9b9" : null);
  await T.api("/play/new", { human: "r", level: 3, arena: "x" });
  await T.api("/play/move", { f: sq("h2"), t: sq("e2") });
  await T.pump(20);
  assert.ok(T.asked.length && T.asked.every(k => k === "h2e2"), "電腦開始想（引擎只被問過 h2e2 的局面，還沒回）：" + JSON.stringify(T.asked));
  let s = await T.api("/play/undo");
  assert.equal(s.moves.length, 0, "悔棋退回起點");
  s = await T.api("/play/move", { f: sq("b2"), t: sq("b9") });
  release();
  for (let i = 0; i < 6; i++) await T.pump();
  s = await T.api("/play/state");
  return { T, s };
}

test("PA020：電腦還在想時悔棋、改走別步，舊局面的回應不下在新局面，電腦針對新局面重算", async () => {
  const { T, s } = await pa020();
  assert.ok(T.asked.includes("b2b9"), "引擎被問過新局面 b2b9：" + JSON.stringify(T.asked));
  assert.equal(s.moves.length, 2);
  assert.equal(C.iccs(s.moves[1].f, s.moves[1].t), "a9b9", "電腦走的是新局面算出的 a9b9，不是舊回應 h9g7");
});

test("PA021：認輸後不能悔棋；盤面、結果、悔棋次數都不變", async () => {
  const T = tab();
  T.reply = () => Promise.resolve(null);
  T.reply = key => { const S0 = { start: C.START, startTurn: "r", moves: key ? key.split(" ").map(u => ({ f: sq(u.slice(0, 2)), t: sq(u.slice(2, 4)) })) : [] }; C.stateRebuild(S0); const L = C.legal(S0.board, S0.turn).map(([f, t]) => C.iccs(f, t)); return Promise.resolve(L[0]) };
  await T.api("/play/new", { human: "r", level: 3, arena: "x" });
  await T.api("/play/move", { f: sq("h2"), t: sq("e2") });
  for (let i = 0; i < 4; i++) await T.pump();
  let s = await T.api("/play/state");
  assert.equal(s.moves.length, 2, "電腦回了一步");
  s = await T.api("/play/resign");
  assert.ok(s.result, "認輸後有結果");
  const before = JSON.parse(T.m.get("xq_play"));
  await assert.rejects(T.api("/play/undo"), /這局已經結束，不能悔棋/);
  const after = JSON.parse(T.m.get("xq_play"));
  assert.deepEqual(after.result, before.result, "結果沒被清掉");
  assert.equal(after.moves.length, before.moves.length, "沒有退步");
  assert.equal(after.undoN | 0, before.undoN | 0, "悔棋次數沒加");
});

test("〔原始碼〕PA021 畫面：終局後按悔棋先說明，不跳「用悔棋符？」；英文有對照", () => {
  const G = rd("xiangqi-db/m/08b-cpugame.js"), I = rd("xiangqi-db/m/07i18n.js");
  assert.ok(G.includes('function undoAsk(){if(!st)return;if(st.result){vibrate(5);return toast(cgT("undo.over","這局已經結束，不能悔棋"))}'), "undoAsk 一開頭就擋終局");
  assert.ok(I.includes('"undo.over":"This game is over, so you can\'t undo."'));
});

test("改壞驗證：拿掉 local.js 的兩處修正，PA020、PA021 都會重現", async () => {
  let bad = LOC.split("(P.undoN|0)!==un||").join("").split("&&(P.undoN|0)===un&&").join("&&").split("&&(P.undoN|0)===sun&&").join("&&");
  bad = bad.replace('if(P.result)throw new Error("這局已經結束，不能悔棋");', "");
  assert.notEqual(bad, LOC, "改壞有套上");
  const cnt = (x, k) => x.split(k).length - 1;   /* 「這局已經結束，不能悔棋」同桌對弈（/pvp/undo）也有兩處，只看挑戰電腦這處少了一個 */
  assert.ok(!/undoN\|0\)[!=]==s?un/.test(bad) && cnt(bad, "這局已經結束，不能悔棋") === cnt(LOC, "這局已經結束，不能悔棋") - 1, "兩處修正都拿掉了");
  const { s } = await pa020(bad);
  assert.equal(C.iccs(s.moves[1].f, s.moves[1].t), "h9g7", "拿掉 PA020 修正：電腦照舊回應 h9g7（問題重現）");
  const T = tab(bad);
  T.reply = key => { const S0 = { start: C.START, startTurn: "r", moves: key ? key.split(" ").map(u => ({ f: sq(u.slice(0, 2)), t: sq(u.slice(2, 4)) })) : [] }; C.stateRebuild(S0); return Promise.resolve(C.legal(S0.board, S0.turn).map(([f, t]) => C.iccs(f, t))[0]) };
  await T.api("/play/new", { human: "r", level: 3, arena: "x" });
  await T.api("/play/move", { f: sq("h2"), t: sq("e2") });
  for (let i = 0; i < 4; i++) await T.pump();
  await T.api("/play/resign");
  const u = await T.api("/play/undo");
  assert.equal(u.result, null, "拿掉 PA021 修正：認輸後悔棋把結果清掉（問題重現）");
});
