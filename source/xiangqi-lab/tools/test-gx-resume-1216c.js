// 12/16 W493（玩法盤查 PA056，P2）十三星系：下到一半離開，再從星圖點同一顆星回來，接回的是原本那盤，但檔位和連勝進度被這次點選蓋掉。
//   根因：gxStart 在叫 jStart 之前就把 gxRun 改成這次點選的 {k:0, ph:1, m:這次的檔位}；同一顆星有沒下完的盤時 jStart 接回原本那一盤（不開新局），
//   結算 gxSettle／gxJudge 讀到的卻是新的 gxRun：輕鬆開的盤回來點挑戰再贏拿金印、北辰已破的星核（第 2 盤）回到第 1 盤、玉宿已贏的局數歸零。
//   修法（m/07gx-galaxy.js gxStart）：jStart 真的開了新的一盤才寫 gxRun；接回原本那一盤（有這顆星的紀錄）、跳視窗按取消或繼續那一盤都不動 gxRun。
// 驗法：真的 local.js＋畫面端原文（05b、07-legend、07gx-galaxy）放進 vm（照 test-kick-resume-1216c.js），開發者測試台全部星系解鎖，
//   開一盤 → 走一步 → 回星圖點同一顆星（換檔位）→ 接回同一盤 → 贏了，看星印等級、北辰第幾盤。
// 用法：node source/run-tests.js test-gx-resume-1216c.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js", "07gx-galaxy.js"];
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart", "gxStart", "gxGameEnd"];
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
function boot(patch, init) {
  const S = server(), mem = new Map(Object.entries(init || {}).map(([k, v]) => [k, JSON.stringify(v)])), xp = [], modals = [];
  const store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => { mem.set(k, JSON.stringify(v)) } };
  const mkEl = () => ({ textContent: "", innerHTML: "", style: { setProperty() {} }, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: () => [] });
  const base = { console: { log() {}, warn() {}, error() {} }, Math, JSON, Date, Promise, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Symbol, parseInt, parseFloat, isNaN, isFinite, Intl, encodeURIComponent, decodeURIComponent, undefined: undefined, NaN: NaN, Infinity: Infinity,
    setTimeout: (f, ms) => later(f, ms, 3), clearTimeout, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, requestAnimationFrame: (f) => later(f, 1, 1), cancelAnimationFrame() {},
    Event: class { constructor(t) { this.type = t } },
    store, location: { hash: "#/jianghu" }, toast() {}, modal: (h, btns) => { modals.push({ h: String(h), btns }) }, sheet() {}, closeSheet() {}, esc: (s) => String(s == null ? "" : s), vibrate() {}, stillHere() {},
    api: (u, b) => S.api(u, b), XQCore: C, ptyGet: () => ({ look: "x_swordboy" }), PTY: { has: () => true, ORDER: ["x_swordboy"] }, ptyLook: () => "x_swordboy",
    addXP: (n, why, key) => { xp.push([n, String(why), String(key)]) }, oscEn: () => false, cjDay: () => "2026-12-16",
    navKey: () => "/jianghu", DEVMODE: () => true, parkNpcLv: () => 3, bhLevel: () => 8, jPlayOk: () => false, diffDx: () => 0,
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
/* 玩家走一步（這裡挑的都是玩家先走的盤） */
async function myMove(E) {
  const s = await E.S.api("/play/state"); assert.equal(s.turn, s.human, "輪到玩家");
  const [f, t] = C.legal(s.board, s.turn)[0]; await E.S.api("/play/move", { f, t });
  /* 12/21 改：原本只等 20ms，CI 忙時電腦那一步會在之後才到，記下的步數少一步（#851 第二輪 test-bty-resume-1216c 2!==1）。
     改成等到輪回玩家；這一盤電腦不會自己回（例如星圖），就等滿 1 秒讓排著的回應都落地 */
  for (let i = 0; i < 50; i++) { await tick(20); const q = await E.S.api("/play/state"); if (q.turn === q.human && q.moves.length >= s.moves.length + 2) return }
}
async function winNow(E) { const s = await E.S.api("/play/state"); s.result = { w: s.human, why: "將死" }; E.X.gxGameEnd(s); return s }
const INIT = { dvtGxAll: 1, bhCount: 1 };
async function resume(E, id, mode) {
  const s0 = await E.S.api("/play/state");
  await E.X.gxStart(id, false, mode); await tick(60);
  const s1 = await E.S.api("/play/state"); assert.equal(s1.id, s0.id, "接回同一盤"); assert.equal(s1.moves.length, s0.moves.length, "手數沒變");
}

for (const [m0, m1, t] of [["easy", "hard", 0], ["hard", "easy", 2]]) test(`紫淵用「${m0}」開局走一步、回星圖改點「${m1}」接回同一盤，贏了星印照開局那一檔（t=${t}）`, async () => {
  const E = boot(null, INIT); await tick(30);
  await E.X.gxStart("ziyuan", false, m0); await tick(60);
  assert.equal((await E.S.api("/play/state")).journey, "gx:ziyuan"); await myMove(E);
  await resume(E, "ziyuan", m1);
  await winNow(E);
  const S = E.store.get("gxSeal", null) || {}; assert.ok(S.ziyuan, "拿到星印"); assert.equal(S.ziyuan.t, t, "星印等級照開局那一檔，實際 " + JSON.stringify(S.ziyuan));
});

test("北辰第 2 盤（已破星核）下到一半，回星圖再點北辰接回同一盤，贏了就是連贏兩盤、拿星印", async () => {
  const E = boot(null, Object.assign({ gxRun: { id: "beichen", k: 0, ph: 2, m: "std" } }, INIT)); await tick(30);
  await E.X.gxStart("beichen", true); await tick(60);   /* 結果視窗「下一盤」：照 gxRun 開第 2 盤 */
  assert.equal((E.store.get("gxRun", null) || {}).ph, 2, "開的是第 2 盤"); await myMove(E);
  await resume(E, "beichen");
  await winNow(E);
  assert.ok((E.store.get("gxSeal", null) || {}).beichen, "拿到北辰星印");
});

test("對照：沒有沒下完的盤時，點星照這次選的檔位開新局", async () => {
  const E = boot(null, INIT); await tick(30);
  await E.X.gxStart("ziyuan", false, "hard"); await tick(60);
  assert.equal((E.store.get("gxRun", null) || {}).m, "hard");
  await winNow(E); assert.equal((E.store.get("gxSeal", null) || {}).ziyuan.t, 2);
});
