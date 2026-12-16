// 12/16 W484（玩法盤查 PA027，P2）晉級賽下到一半，去打擂台或石桌往事再回茶坊雅間開新局：不會跳「上一盤還沒下完」的確認，收著的那盤晉級賽直接被判負扣分。
//   根因：雅間的 crLive 只看棋桌上那一盤（/play/state 的 kind==="cpu"），晉級賽被別的盤換下來收進收納格（others）就認不得：卡片沒有「繼續上一盤」、
//   按開始不問，/play/new 時 local.js playNew 把收著的晉級賽 forfeit（算輸扣分）。同型入口：主線「贏第一盤」（07mnq mnqGo）直接 /play/new。
//   修法：m/07z5-cpuroom.js crLiveG（收納格裡沒下完的人機盤也算）、crResume（繼續上一盤先 /play/switch 換回棋桌）；m/07mnq-mainquest.js mnqCpu（照首頁快速對局，有沒下完的人機盤先接著下）。
// 驗法：真的 local.js（替身引擎走第一步合法著）＋畫面端原文（07z5-cpuroom、07mnq-mainquest）放進 vm（沙盒寫法照 test-gxd-again-level-1216b.js），
//   晉級賽走兩手 → 開石桌往事（驛站）的盤把晉級賽換下來 → 回雅間：要認得那盤、按開始先問；選繼續上一盤接回晉級賽；積分不扣。主線「贏第一盤」也接回不扣分。
// 用法：node source/run-tests.js test-cr-stash-live-1216c.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["07z5-cpuroom.js", "07mnq-mainquest.js"];   /* 照 m.html 的載入順序 */
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["crState", "crLive", "crStart", "mnqGo"];
function later(fn, ms, cap) { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, Math.min(+ms || 0, cap)); if (t && t.unref) t.unref(); return t }
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
/* 替身引擎：照局面走第一步合法著（只為了讓電腦那一方會回一步） */
function engSearch(q) {
  let b, turn;
  if (q.fen) { const a = q.fen.split(" "); b = C.parseFen(a[0]); turn = a[1] === "b" ? "b" : "r" } else { b = C.parseFen(C.START.split(" ")[0]); turn = "r" }
  for (const u of q.moves || []) { b = C.make(b, C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2, 4))); turn = turn === "r" ? "b" : "r" }
  const [f, t] = C.legal(b, turn)[0]; return Promise.resolve({ best: C.iccs(f, t), lines: [] });
}
function server() {
  const m = new Map(), ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => later(fn, ms, 2), clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: (s) => Buffer.from(s, "base64").toString("binary"),
    XQEngine: { ready: true, search: engSearch, abort() {} } };
  ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(LOCAL, ctx);
  return { ctx, api: async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b))) };
}
function stub(name) { const f = function () { return undefined }; return new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : k === "length" ? 0 : k === "name" ? name : stub(name + "." + String(k)), apply: () => undefined, construct: () => ({}) }) }
function boot(patch) {
  const S = server(), mem = new Map(), xp = [], modals = [];
  const store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => { mem.set(k, JSON.stringify(v)) } };
  const mkEl = () => ({ textContent: "", innerHTML: "", style: { setProperty() {} }, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: () => [] });
  const base = { console: { log() {}, warn() {}, error() {} }, Math, JSON, Date, Promise, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Symbol, parseInt, parseFloat, isNaN, isFinite, Intl, encodeURIComponent, decodeURIComponent, undefined: undefined, NaN: NaN, Infinity: Infinity,
    setTimeout: (f, ms) => later(f, ms, 3), clearTimeout, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, requestAnimationFrame: (f) => later(f, 1, 1), cancelAnimationFrame() {},
    Event: class { constructor(t) { this.type = t } },
    store, location: { hash: "#/cpuroom" }, toast() {}, modal: (h, btns) => { modals.push({ h: String(h), btns }) }, sheet() {}, closeSheet() {}, esc: (s) => String(s == null ? "" : s), vibrate() {}, stillHere() {},
    api: (u, b) => S.api(u, b), XQCore: C, ptyGet: () => ({ look: "x_swordboy" }), PTY: { has: () => true, ORDER: ["x_swordboy"] }, ptyLook: () => "x_swordboy",
    addXP: (n, why, key) => { xp.push([n, String(why), String(key)]) }, oscEn: () => false, cjDay: () => "2026-12-16",
    navKey: () => "/cpu", MNV_CH: undefined,   /* 主線視覺小說（07mnv）沒載入 */
    DEVMODE: () => false, parkNpcLv: () => 3, bhLevel: () => 8, jPlayOk: () => false, diffDx: () => 0,
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => mkEl(), head: mkEl(), body: mkEl(), documentElement: mkEl(), addEventListener() {}, removeEventListener() {}, hidden: false } };
  base.window = base; base.globalThis = base;
  const G = new Proxy(base, { has: () => true, get: (t, k) => { if (k === Symbol.unscopables) return undefined; if (k in t) return t[k]; if (typeof k === "symbol") return undefined; return stub(String(k)) }, set: (t, k, v) => { t[k] = v; return true } });
  /* 07-legend 的 addXP 改名，修為改記到 base.addXP（看給了哪些修為） */
  const pre = (f, s) => (f === "07-legend.js" ? s.replace("function addXP(", "function addXP0(") : s);
  const code = "with(G){" + FILES.map((f) => (patch && patch[f] ? patch[f](pre(f, SRC[f])) : pre(f, SRC[f]))).join("\n;\n") + "\n;OUT({" + EXP.map((n) => `get ${n}(){return typeof ${n}==="undefined"?undefined:${n}}`).join(",") + "})}";
  let X = null; base.OUT = (o) => { X = o }; const c = { G }; vm.createContext(c); vm.runInContext(code, c);
  return { X, S, store, xp, modals, base };
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 30));
/* 晉級賽走兩手（玩家一手、電腦回一手），再開石桌往事（驛站旅人）的盤，晉級賽收進收納格。
   局號是開局那一秒的時間，同一秒開的新盤局號會一樣，所以「接回那一盤」另外比種類、手數；積分從 0 起算扣不下去，只當輔助 */
async function rankedThenAway(E) {
  await E.S.api("/play/new", { human: "r", lx: 6, ranked: true });
  let s = await E.S.api("/play/state"); const [f, t] = C.legal(s.board, s.turn)[0]; await E.S.api("/play/move", { f, t });
  for (let i = 0; i < 100 && (await E.S.api("/play/state")).moves.length < 2; i++) await tick(10);
  s = await E.S.api("/play/state"); assert.equal(s.kind, "cpu"); assert.ok(s.ranked, "晉級賽"); assert.equal(s.moves.length, 2, "下了兩手");
  const rk = s.id, pts = (s.cpuRate || {}).pts;
  await E.S.api("/play/new", { human: "r", level: 2, journey: "inn:lao" });
  s = await E.S.api("/play/state"); assert.equal(s.journey, "inn:lao"); assert.ok((s.others || []).some((z) => z.kind === "cpu" && z.ranked && z.n === 2), "晉級賽收在收納格");
  return { rk, pts };
}
const lastRec = async (E) => ((await E.S.api("/play/state")).cpuRate || {}).pts;

test("晉級賽下到一半去下石桌往事，回雅間：認得收著的晉級賽，按開始先跳「上一盤還沒下完」、寫明會算輸；選繼續上一盤接回晉級賽，積分不扣", async () => {
  const E = boot(); await tick(30); const { rk, pts } = await rankedThenAway(E);
  await E.X.crState(); assert.equal(E.X.crLive(), true, "雅間認得那盤晉級賽");
  await E.X.crStart(); await tick(30);
  assert.equal(E.modals.length, 1, "跳出確認"); assert.match(E.modals[0].h, /上一盤還沒下完/); assert.match(E.modals[0].h, /晉級賽下到一半開新局會算輸/);
  let s = await E.S.api("/play/state"); assert.equal(s.journey, "inn:lao", "還沒開新局");
  await E.modals[0].btns.find((x) => x[0] === "繼續上一盤")[1](); await tick(30);
  s = await E.S.api("/play/state"); assert.equal(s.id, rk, "接回那盤晉級賽"); assert.equal(s.moves.length, 2); assert.ok(!s.result);
  assert.equal(await lastRec(E), pts, "積分不扣");
});

test("主線「贏第一盤」：收著沒下完的晉級賽時先接回那一盤，不開新局、不判負", async () => {
  const E = boot(); await tick(30); const { rk, pts } = await rankedThenAway(E);
  await E.X.mnqGo({ k: "cpu" }); await tick(60);
  const s = await E.S.api("/play/state"); assert.equal(s.id, rk, "接回那盤晉級賽"); assert.ok(!s.result);
  assert.ok(s.ranked, "棋桌上是晉級賽（不是新開的練習盤）"); assert.equal(s.moves.length, 2, "原本那兩手還在");
  assert.equal(await lastRec(E), pts, "積分不扣");
});

test("對照：沒有沒下完的人機盤，雅間按開始直接開新局；主線「贏第一盤」開第 1 級練習盤", async () => {
  const E = boot(); await tick(30);
  await E.X.crState(); assert.equal(E.X.crLive(), false);
  await E.X.crStart(); await tick(30); assert.equal(E.modals.length, 0);
  assert.equal((await E.S.api("/play/state")).kind, "cpu", "開了人機盤");
  const F = boot(); await tick(30); await F.X.mnqGo({ k: "cpu" }); await tick(60);
  const s = await F.S.api("/play/state"); assert.equal(s.kind, "cpu"); assert.ok(!s.ranked); assert.equal(s.level, 1);
});
