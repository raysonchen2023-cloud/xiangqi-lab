// 12/16 W496（PA071）今日異象／自由擺陣：航行難度不是「入局」時，結果視窗按「再挑戰一次」（或「同一陣再下」），電腦每按一次就再加（減）一次航行難度
//   （破陣 10→12→14→16→17、聽書 5→2→1）。根因：gxdAgain 把已經含航行難度的 st.level 當基準傳給 jStart，jStart 開局時又加一次 diffDx。
//   修法（m/07gxd-daily.js gxdAgain）：改傳加難度之前的基準級數（這一盤的開法紀錄 jRedoRec 的 b.lx；沒有紀錄就照第一次開局的算法重算）。
// 驗法：真的 local.js（對局伺服器，lvAdj 照 dx 加減）＋畫面端原文（05b、07-legend、07gxd）放進 vm（沙盒寫法照 test-redo-keep-level-1213.js），
//   照原入口開今日異象／自由擺陣 → 認輸 → 連按 4 次「再挑戰一次」，每一盤的級數都要跟第一盤一樣。
// 用法：node source/run-tests.js test-gxd-again-level-1216b.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js", "07gxd-daily.js"];
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart", "journeyGameEnd", "gxdOmenGo", "gxdFreeStart", "gxdAgain", "gxdDate"];
/* 沙盒的計時器：縮短等待；10 秒以上的（引擎逾時重試等）不跑；unref＝測完不會被一直在想的電腦、重畫迴圈拖住不結束 */
function later(fn, ms, cap) { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, Math.min(+ms || 0, cap)); if (t && t.unref) t.unref(); return t }
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
/* 對局伺服器：真的 local.js；引擎永遠在想（不回著法），所以開局後的局面就是起始局面 */
function server() {
  const m = new Map(), ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => later(fn, ms, 2), clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: (s) => Buffer.from(s, "base64").toString("binary"),
    XQEngine: { ready: true, search: () => new Promise(() => {}), abort() {} } };
  ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(LOCAL, ctx);
  return { ctx, api: async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b))) };
}
/* 畫面端：m/*.js 原文接在一起放進 with(G)；沒載到的全域給「什麼都吞」的假物件 */
function stub(name) { const f = function () { return undefined }; return new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : k === "length" ? 0 : k === "name" ? name : stub(name + "." + String(k)), apply: () => undefined, construct: () => ({}) }) }
function boot(patch, init) {
  const S = server(), mem = new Map(Object.entries(init || {}).map(([k, v]) => [k, JSON.stringify(v)])), news = [], toasts = [];
  const store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => { mem.set(k, JSON.stringify(v)) } };
  const mkEl = () => ({ textContent: "", innerHTML: "", style: { setProperty() {} }, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: () => [] });
  const base = { console: { log() {}, warn() {}, error() {} }, Math, JSON, Date, Promise, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Symbol, parseInt, parseFloat, isNaN, isFinite, Intl, encodeURIComponent, decodeURIComponent, undefined: undefined, NaN: NaN, Infinity: Infinity,
    setTimeout: (f, ms) => later(f, ms, 3), clearTimeout, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, requestAnimationFrame: (f) => later(f, 1, 1), cancelAnimationFrame() {},
    Event: class { constructor(t) { this.type = t } },
    store, location: { hash: "#/journey/play" }, toast: (t) => { toasts.push(String(t)) }, modal() {}, sheet() {}, closeSheet() {}, esc: (s) => String(s == null ? "" : s), vibrate() {}, stillHere: (ms, fn, ok) => { try { if (!ok || ok()) fn() } catch (e) {} },
    api: (u, b) => { if (u === "/play/new") news.push(JSON.parse(JSON.stringify(b || {}))); return S.api(u, b) }, XQCore: C,
    navKey: () => "/journey/play", DEVMODE: () => false, parkNpcLv: () => 3, bhLevel: () => 8, shipDocked: () => new Array(9).fill(1), jhL: (a) => a, addXP() {}, jPlayOk: () => false, opPlay() {}, opVol() {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => mkEl(), head: mkEl(), body: mkEl(), documentElement: mkEl(), addEventListener() {}, hidden: false } };
  base.window = base; base.globalThis = base;
  const G = new Proxy(base, { has: () => true, get: (t, k) => { if (k === Symbol.unscopables) return undefined; if (k in t) return t[k]; if (typeof k === "symbol") return undefined; return stub(String(k)) }, set: (t, k, v) => { t[k] = v; return true } });
  const code = "with(G){" + FILES.map((f) => (patch && patch[f] ? patch[f](SRC[f]) : SRC[f])).join("\n;\n") + "\n;OUT({" + EXP.map((n) => `get ${n}(){return typeof ${n}==="undefined"?undefined:${n}}`).join(",") + "})}";
  let X = null; base.OUT = (o) => { X = o }; const c = { G }; vm.createContext(c); vm.runInContext(code, c);
  /* 黑洞塔防：local.js 開局帶 td 時用 window.XQ_TD（07bht-td.js 定的那一份，07sg2／07bhg 會再包一層） */
  Object.defineProperty(S.ctx, "XQ_TD", { get: () => base.XQ_TD, configurable: true });
  return { X, S, store, news, toasts };
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 30));

const OMEN = (X) => ({ date: X.gxdDate(), fen: "2bakab2/9/ccc1cc1c1/p1p1p1p1p/9/9/P1PR1RP1P/B7B/4A4/R1BAKABN1 w", title: "今日異象：測試" });
const FREE = { fen: "2bakab2/9/ccc1cc1c1/p1p1p1p1p/9/9/P1PR1RP1P/B7B/4A4/R1BAKABN1 w", black: { name: "炮陣" } };
/* 照原入口開局 → 認輸 → 連按 n 次「再挑戰一次」（gxdAgain(st)，跟結果視窗那顆鈕同一個呼叫）；回每一盤的級數 */
async function levels(diff, start, opt) {
  opt = opt || {};
  const E = boot(null, { diff, xp: 0 }); E.X.__store = E.store;
  await start(E.X); await tick(60);
  let st = await E.S.api("/play/state"); const out = [st.level], j = st.journey;
  for (let k = 0; k < (opt.n || 4); k++) {
    st = await E.S.api("/play/resign", {});
    if (opt.forget) E.store.set("jRedo", null);   /* 模擬重新整理：開法紀錄不在 */
    const n0 = E.news.length;
    await E.X.gxdAgain(st); await tick(60);
    const s1 = await E.S.api("/play/state");
    assert.equal(s1.journey, j, "還是同一關"); assert.equal(E.news.length, n0 + 1, "開了新的一盤"); assert.ok(!s1.result, "新的一盤還沒分出勝負");
    assert.equal(s1.start, st.start, "同一個起始局面");
    out.push(s1.level); st = s1;
  }
  return out;
}

test("今日異象：航行難度「破陣」（+2）、「聽書」（−3）、「千秋」，連按 4 次再挑戰一次，級數都跟第一盤一樣", async () => {
  for (const diff of [1, 3, 5]) {
    const L = await levels(diff, (X) => X.gxdOmenGo(OMEN(X)));
    assert.ok(L.every((x) => x === L[0]), `diff=${diff}：每一盤要同一級，實際 ${L.join("→")}`);
  }
});

test("自由擺陣「同一陣再下」：破陣、聽書都不會一盤比一盤強／弱", async () => {
  for (const diff of [1, 3]) {
    const L = await levels(diff, (X) => X.gxdFreeStart({ e0: "K" }, "hard", FREE, null));
    assert.ok(L.every((x) => x === L[0]), `diff=${diff}：每一盤要同一級，實際 ${L.join("→")}`);
  }
});

test("開法紀錄不在（重新整理過）也照第一次開局的算法：今日異象一律標準、自由擺陣照上次選的難度，級數不往上疊", async () => {
  const A = await levels(3, (X) => X.gxdOmenGo(OMEN(X)), { forget: true });
  assert.ok(A.every((x) => x === A[0]), "今日異象：" + A.join("→"));
  const B = await levels(1, (X) => X.gxdFreeStart({ e0: "K" }, "hard", FREE, null), { forget: true });
  assert.ok(B.every((x) => x === B[0]), "自由擺陣：" + B.join("→"));
});

test("航行難度「入局」（dx 0）照舊：每一盤同一級", async () => {
  const L = await levels(2, (X) => X.gxdOmenGo(OMEN(X)));
  assert.ok(L.every((x) => x === L[0]), L.join("→"));
});
