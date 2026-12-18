// 12/18 玩法盤查 PA098（P3）：今日異象這類子數超額的盤由備用棋手 Magellan（src/varengine.js）走。它只看眼前盤面、把重複當和棋，
//   落後時一直將軍來回，第三次重複被 local.js 照亞洲棋例判「黑方長將判負」，玩家不用下完就贏。
//   修法：local.js 的 varMove 先照裁判試走一次，這步會讓電腦自己被判長將／長捉負，就請 Magellan 避開這步重算（bestMove 新參數 avoid）。
// 驗法：真的 core.js＋local.js，Worker 換成同步呼叫真的 varengine.js；紅方三俥（超額）的殘局，玩家只在 e0、e1 來回躲將。
// 用法：node source/run-tests.js test-var-perp-avoid-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const XQVar = require(path.join(ROOT, "xiangqi-lab/src/varengine.js"));
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
function server(calls) {
  const m = new Map();
  const ls = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } };
  class W { postMessage(d) { setImmediate(() => { let r; try { r = { id: d.id, ok: true, result: XQVar[d.cmd](...d.args) } } catch (e) { r = { id: d.id, ok: false, error: e.message } } if (d.cmd === "bestMove") calls.push({ opts: d.args[1], move: r.result && r.result.move }); this.onmessage && this.onmessage({ data: r }) }) } terminate() {} }
  const ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON, Worker: W,
    setTimeout: (fn, ms) => { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, 0); if (t.unref) t.unref(); return t }, clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: s => Buffer.from(s, "base64").toString("binary"),
    XQEngine: { ready: true, search: async () => { throw new Error("不該叫到 Pikafish") }, abort() {} } };
  ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(LOCAL, ctx);
  const C = ctx.XQCore, api = async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b)));
  const wait = async () => { for (let k = 0; k < 4000; k++) { const x = await api("/play/state"); if (x.result || x.turn === x.human) return x; await new Promise(r => setTimeout(r, 2)) } return api("/play/state") };
  return { C, api, wait };
}
const START = "3k5/1R7/9/R1R6/7r1/9/9/9/9/4K4";   // 黑將 d9、黑車 h5；紅帥 e0、紅俥 b8、a6、c6（三俥＝超額，Pikafish 不收）；紅方 a6a9 一步殺

async function play() {
  const calls = [], S = server(calls), sq = S.C.parseSq;
  let s = await S.api("/play/new", { human: "r", lx: 9, journey: "gxd:2026-12-21", lv: { fen: START, turn: "r" }, dx: 0 });
  const mv = async u => { await S.api("/play/move", { f: sq(u.slice(0, 2)), t: sq(u.slice(2, 4)) }); return S.wait() };
  s = await mv("c6c5");   // 玩家先閒著一步，留著 a6a9 的殺
  for (let i = 0; i < 30 && !s.result; i++) {
    if (!S.C.inCheck(s.board, "r")) {   /* 電腦沒將軍：有一步殺就殺，沒有就走第一個合法步（電腦避開長將後局面可能變了，a6a9 不一定還在） */
      const kill = s.legal.find(([f, t]) => { const b = S.C.make(s.board, f, t); return S.C.inCheck(b, "b") && !S.C.legal(b, "b").length }) || s.legal[0];
      s = await mv(S.C.iccs(kill[0], kill[1])); continue }
    const k = S.C.kingSq(s.board, "r"), to = sq(k === sq("e0") ? "e1" : "e0"), L = s.legal.find(([f, t]) => f === k && t === to);
    const u = L || s.legal[0];
    s = await mv(S.C.iccs(u[0], u[1]));
  }
  return { s, calls };
}

test("〔行為〕備用棋手落後時不再一直將軍到被判長將負；勝負由棋盤決定", async () => {
  for (let k = 0; k < 3; k++) {
    const { s, calls } = await play();
    assert.ok(s.result || s.moves.length > 10, "這盤要分出結果，或至少下過原本被判長將負的第 10 手");
    assert.ok(!(s.result && /長將|長捉|長打/.test(s.result.why || "")), "電腦被判長將負：" + JSON.stringify(s.result && s.result.why) + "，Magellan 走過 " + calls.map(c => c.move).join(" "));
    assert.ok(calls.some(c => c.opts && Array.isArray(c.opts.avoid) && c.opts.avoid.length), "第三次重複前有請 Magellan 避開會判負的那一步");
  }
});

test("〔行為〕varengine bestMove 的 avoid：避開的根著法不會選；全部都避開時照舊回一步合法著法", () => {
  const f = "3k5/9/9/9/9/9/9/9/9/R3K4 w", L = XQVar.legalMoves(f);
  const a = XQVar.bestMove(f, { level: 7, fresh: true }).move;
  assert.ok(L.includes(a));
  for (const lv of [1, 4, 7]) {
    const b = XQVar.bestMove(f, { level: lv, fresh: true, seed: 2, avoid: [a] }).move;
    assert.ok(L.includes(b) && b !== a, "第 " + lv + " 級避開 " + a + " 卻走 " + b);
  }
  const c = XQVar.bestMove(f, { level: 4, fresh: true, avoid: L.slice() }).move;
  assert.ok(L.includes(c), "全避開時仍回合法著法");
  const d = XQVar.bestMove(f, { level: 7, fresh: true }).move;
  assert.equal(d, a, "沒給 avoid 時跟原本一樣");
});
