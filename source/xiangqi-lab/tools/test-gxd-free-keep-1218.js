// 12/18 W346（PA074）觀星臺・自由擺陣：下到一半離開，回觀星臺改選別的難度、電腦抽到別的陣，按「確定開戰」後選「⏳ 繼續那一盤」（或「取消」），
//   下完時結算視窗寫的難度和電腦陣名是後來選的那一組，不是實際下的那一盤。
//   根因：07gxd-daily.js gxdFreeStart 在 jStart 問「上一盤還沒下完」之前就把 gxdFree 的 m、opp 改掉；gxdResultModal 讀 gxdFree.m／opp。
//   修法：gxdFreeStart 真的開了新的一盤（jStart 的回呼 fresh＝true）才把這一盤自己的 {m, opp} 記在 gxdFree.g[journey]；
//   gxdResultModal、gxdAgain 改用 gxdFreeOf(journey) 讀這一份（沒有記的舊盤照舊讀 gxdFree 的 m、opp）。
// 驗法：真的 local.js（對局伺服器）＋畫面端原文（05b、07-legend、07gxd）放進 vm（沙盒寫法照 test-gxd-again-level-1216b.js）：
//   第一盤「輕鬆」、電腦擺「兵海」，走一手；再用「挑戰」、電腦「炮陣」（不同局面）按確定開戰 → 跳「還有一盤沒下完」：
//   ① 選「⏳ 繼續那一盤」→ 認輸 → 結算視窗要寫「自由擺陣・輕鬆」「兵海」；② 選「取消」再認輸也一樣；
//   ③ 選「放棄，開新的」→ 新的一盤記成「挑戰」「炮陣」。
//   改壞驗證：把修正拿掉（gxdFreeOf 照 main 版一律讀 gxdFree 的 m、opp），①要變回「挑戰」「炮陣」。
// 用法：node source/run-tests.js test-gxd-free-keep-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js", "07gxd-daily.js"];
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart", "gxdFreeStart", "gxdResultModal", "gxdFreeGet"];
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
  const S = server(), mem = new Map(Object.entries(init || {}).map(([k, v]) => [k, JSON.stringify(v)])), news = [], toasts = [], modals = [];
  const store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => { mem.set(k, JSON.stringify(v)) } };
  const mkEl = () => ({ textContent: "", innerHTML: "", style: { setProperty() {} }, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: () => [] });
  const base = { console: { log() {}, warn() {}, error() {} }, Math, JSON, Date, Promise, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Symbol, parseInt, parseFloat, isNaN, isFinite, Intl, encodeURIComponent, decodeURIComponent, undefined: undefined, NaN: NaN, Infinity: Infinity,
    setTimeout: (f, ms) => later(f, ms, 3), clearTimeout, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, requestAnimationFrame: (f) => later(f, 1, 1), cancelAnimationFrame() {},
    Event: class { constructor(t) { this.type = t } },
    store, location: { hash: "#/journey/play" }, toast: (t) => { toasts.push(String(t)) }, modal: (html, btns) => { modals.push({ html: String(html), btns: btns || [] }) }, sheet() {}, closeSheet() {}, esc: (s) => String(s == null ? "" : s), vibrate() {}, stillHere: (ms, fn, ok) => { try { if (!ok || ok()) fn() } catch (e) {} },
    api: (u, b) => { if (u === "/play/new") news.push(JSON.parse(JSON.stringify(b || {}))); return S.api(u, b) }, XQCore: C,
    navKey: () => "/journey/play", DEVMODE: () => false, parkNpcLv: () => 3, bhLevel: () => 8, shipDocked: () => new Array(9).fill(1), jhL: (a) => a, addXP() {}, jPlayOk: () => false, opPlay() {}, opVol() {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => mkEl(), head: mkEl(), body: mkEl(), documentElement: mkEl(), addEventListener() {}, hidden: false } };
  base.window = base; base.globalThis = base;
  const G = new Proxy(base, { has: () => true, get: (t, k) => { if (k === Symbol.unscopables) return undefined; if (k in t) return t[k]; if (typeof k === "symbol") return undefined; return stub(String(k)) }, set: (t, k, v) => { t[k] = v; return true } });
  const code = "with(G){" + FILES.map((f) => (patch && patch[f] ? patch[f](SRC[f]) : SRC[f])).join("\n;\n") + "\n;OUT({" + EXP.map((n) => `get ${n}(){return typeof ${n}==="undefined"?undefined:${n}}`).join(",") + "})}";
  let X = null; base.OUT = (o) => { X = o }; const c = { G }; vm.createContext(c); vm.runInContext(code, c);
  /* 黑洞塔防：local.js 開局帶 td 時用 window.XQ_TD（07bht-td.js 定的那一份，07sg2／07bhg 會再包一層） */
  Object.defineProperty(S.ctx, "XQ_TD", { get: () => base.XQ_TD, configurable: true });
  return { X, S, store, news, toasts, modals };
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 30));

const FIX = 'function gxdFreeOf(j){const F=gxdFreeGet(),g=F.g&&typeof F.g==="object"?F.g[String(j||"")]:null;return g&&typeof g==="object"?{m:g.m,opp:g.opp||""}:{m:F.m,opp:F.opp||""}}';
/* main 版讀法：結算視窗、再一盤一律讀 gxdFree 的 m、opp（不看這一盤自己記的那一份） */
const unfix = (s) => { assert.equal(s.split(FIX).length, 2, "改壞點要剛好出現一次"); return s.replace(FIX, () => 'function gxdFreeOf(j){const F=gxdFreeGet();return{m:F.m,opp:F.opp||""}}') };
const G1 = { fen: "2bakab2/9/ccc1cc1c1/p1p1p1p1p/9/9/P1PR1RP1P/B7B/4A4/R1BAKABN1 w", black: { name: "兵海" } };
const G2 = { fen: "2bakab2/9/1c1c1c1c1/p1p1p1p1p/9/9/P1PR1RP1P/B7B/4A4/R1BAKABN1 w", black: { name: "炮陣" } };
/* 第一盤輕鬆／兵海走一手，再開第二盤挑戰／炮陣，在「還有一盤沒下完」選 pick；回 E、選完的對局狀態 */
async function scene(pick, patch) {
  const E = boot(patch, { diff: 2, xp: 0 });
  assert.equal(E.X.gxdFreeStart({ e0: "K" }, "easy", G1, null), true); await tick(60);
  let g = await E.S.api("/play/state"); const j1 = g.journey;
  assert.equal(g.turn, g.human); await E.S.api("/play/move", { f: g.legal[0][0], t: g.legal[0][1] }); await tick(20);
  g = await E.S.api("/play/state"); assert.equal(g.moves.length, 1, "第一盤下到一半");
  const F1 = E.X.gxdFreeGet(); assert.deepEqual(JSON.parse(JSON.stringify(F1.g[j1])), { m: "easy", opp: "兵海" });
  E.modals.length = 0; const n0 = E.news.length;
  E.X.gxdFreeStart({ e0: "K" }, "hard", G2, null); await tick(60);
  const M = E.modals.find((x) => /還有一盤沒下完|沒下完/.test(x.html)) || E.modals[0];
  assert.ok(M, "第二盤開戰要先問上一盤"); const btn = M.btns.find((b) => String(b[0]).includes(pick));
  assert.ok(btn, "找不到按鈕：" + pick + "｜" + M.btns.map((b) => b[0]).join("、"));
  if (typeof btn[1] === "function") await btn[1](); await tick(60);
  return { E, j1, g: await E.S.api("/play/state"), fresh: E.news.length > n0 };
}
async function resignModal(E) {
  const st = await E.S.api("/play/resign", {}); E.modals.length = 0;
  E.X.gxdResultModal(st, false, false, ""); const M = E.modals[E.modals.length - 1]; assert.ok(M, "要有結算視窗"); return M.html;
}

test("選「⏳ 繼續那一盤」：接回第一盤，結算視窗寫輕鬆、兵海", async () => {
  const { E, j1, g, fresh } = await scene("繼續那一盤");
  assert.equal(fresh, false, "沒有開新的一盤"); assert.equal(g.journey, j1, "接回的是第一盤");
  const html = await resignModal(E); console.log("結算視窗：", html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  assert.match(html, /自由擺陣・輕鬆/); assert.match(html, /「兵海」/); assert.doesNotMatch(html, /炮陣|挑戰/);
});

test("選「取消」：手上還是第一盤，結算視窗照樣寫輕鬆、兵海", async () => {
  const { E, j1, g, fresh } = await scene("取消");
  assert.equal(fresh, false); assert.equal(g.journey, j1);
  const html = await resignModal(E); assert.match(html, /自由擺陣・輕鬆/); assert.match(html, /「兵海」/);
});

test("選「放棄，開新的」：新的一盤記成挑戰、炮陣", async () => {
  const { E, j1, g, fresh } = await scene("放棄");
  assert.equal(fresh, true, "開了新的一盤"); assert.notEqual(g.journey, j1);
  const F = E.X.gxdFreeGet(); assert.deepEqual(JSON.parse(JSON.stringify(F.g[g.journey])), { m: "hard", opp: "炮陣" }, "新的一盤自己記一份");
  const html = await resignModal(E); assert.match(html, /自由擺陣・挑戰/); assert.match(html, /「炮陣」/);
});

test("改壞驗證：拿掉修正（結算視窗照 main 版讀 gxdFree 的 m、opp），繼續那一盤的結算視窗變成挑戰、炮陣", async () => {
  const bad = unfix(SRC["07gxd-daily.js"]); assert.notEqual(bad, SRC["07gxd-daily.js"]);
  console.log("改壞：gxdFreeOf 改回 main 版讀法（一律讀 gxdFree 的 m、opp，不看這一盤自己記的）");
  const { E } = await scene("繼續那一盤", { "07gxd-daily.js": unfix });
  const html = await resignModal(E); console.log("  改壞後結算視窗：", html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  assert.match(html, /自由擺陣・挑戰/); assert.match(html, /「炮陣」/);
});
