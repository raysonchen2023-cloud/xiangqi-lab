// 12/16 W492（玩法盤查 PA053，P2）十派掌門：跟甲掌門下到一半離開，去按「挑戰乙掌門」（跳出還有一盤沒下完，按取消或繼續那一盤），回來贏了甲掌門，
//   這場勝利不算：「已勝 X／10」不加、戰績沒記、踢館戰書不出現，但首勝 +30 修為已領、掌門照樣升一段。
//   根因：zmCur 只有一格。zmStart（接下戰書 jhKickStart 也一樣）在 jStart 確認要開新局之前就把 zmCur 改成乙掌門；跳視窗按取消、繼續那一盤都不會還原，
//   甲掌門那一盤結算時 zmCur.id 對不上 → 角色是空的 → zmEnd 不記戰績。
//   修法（m/07z9-school.js zmStart＋zmCurOpen、m/07z9b-jianghu.js jhKickStart、m/07sfz-bounty.js btyStart）：jStart 真的開了新的一盤才寫 zmCur；跳視窗按取消或繼續那一盤時 zmCur 不動。
// 驗法：真的 local.js＋畫面端原文（05b、07-legend、07z9-school、07z9b-jianghu、07sfz-bounty）放進 vm（照 test-kick-resume-1216c.js），
//   挑戰甲掌門 → 走一步 → 按挑戰乙掌門（或乙派的戰書）→ 視窗按取消／繼續那一盤 → 贏了甲掌門：戰績記在修行角色名下、已勝名單有甲。對照：按「放棄，開新的」就換成乙掌門那一盤。
// 用法：node source/run-tests.js test-zm-cross-1216c.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js", "07z9-school.js", "07z9b-jianghu.js", "07sfz-bounty.js"];   /* 照 m.html 的載入順序 */
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart", "zmStart", "zmGameEnd", "jhKickStart", "OSC"];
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
    store, location: { hash: "#/jianghu" }, toast() {}, modal: (h, btns) => { modals.push({ h: String(h), btns }) }, sheet() {}, closeSheet() {}, esc: (s) => String(s == null ? "" : s), vibrate() {}, stillHere() {},
    api: (u, b) => S.api(u, b), XQCore: C, ptyGet: () => ({ look: "x_swordboy" }), PTY: { has: () => true, ORDER: ["x_swordboy"] }, ptyLook: () => "x_swordboy",
    addXP: (n, why, key) => { xp.push([n, String(why), String(key)]) }, oscEn: () => false, cjDay: () => "2026-12-16",
    navKey: () => "/jianghu", DEVMODE: () => false, parkNpcLv: () => 3, bhLevel: () => 8, jPlayOk: () => false, diffDx: () => 0,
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
/* 這一盤贏了：照對局頁的結算呼叫 zmGameEnd（結果改成玩家贏） */
async function winNow(E) { const s = await E.S.api("/play/state"); s.result = { w: s.human, why: "將死" }; return E.X.zmGameEnd(s, E.store.get("jPending", null)) }
/* 甲＝屏風馬門（掌門執黑，玩家執紅先走）、乙＝中炮門 */
const A = "screen", B = "central";
const mOf = (E, sid) => E.X.OSC.MST.find((m) => m.sid === sid);
async function crossThen(pick, press) {
  const E = boot(); await tick(30);
  E.X.zmStart(mOf(E, A), "x_swordboy"); await tick(60); const s0 = await E.S.api("/play/state");
  assert.equal(s0.journey, "inn:" + mOf(E, A).id); await myMove(E);
  (press || ((E) => E.X.zmStart(mOf(E, B), "x_swordboy")))(E); await tick(60);
  assert.equal(E.modals.length, 1, "跳出「還有一盤沒下完」"); assert.match(E.modals[0].h, /還有一盤沒下完/);
  const btn = E.modals[0].btns.find((x) => x[0] === pick); assert.ok(btn, "有「" + pick + "」");
  if (typeof btn[1] === "function") await btn[1](); await tick(60);
  return { E, s0 };
}
const recOf = (E, sid) => ((((E.store.get("zm", null) || {}).r || {}).x_swordboy || {})[mOf(E, sid).id]) || null;

for (const pick of ["取消", "⏳ 繼續那一盤"]) test(`跟甲掌門下到一半，按挑戰乙掌門、視窗選「${pick}」，回來贏了甲掌門：戰績記在修行角色名下、算進已勝名單`, async () => {
  const { E, s0 } = await crossThen(pick);
  assert.equal((await E.S.api("/play/state")).id, s0.id, "棋桌上還是甲掌門那一盤");
  assert.equal(await winNow(E), true);
  const R = recOf(E, A); assert.ok(R && R.w === 1, "甲掌門戰績 w=1，實際 " + JSON.stringify(R));
  assert.ok(E.X.OSC.zmBeaten(E.X.OSC.zmNorm(E.store.get("zm", null), ["x_swordboy"])).includes(mOf(E, A).id), "已勝名單有甲掌門");
});

test("按的是乙派的踢館戰書（jhKickStart）、視窗選取消：回來贏了甲掌門一樣記戰績", async () => {
  const { E } = await crossThen("取消", (E) => E.X.jhKickStart("screen>central", "x_swordboy"));
  assert.equal(await winNow(E), true);
  const R = recOf(E, A); assert.ok(R && R.w === 1, "甲掌門戰績 w=1，實際 " + JSON.stringify(R));
});

test("對照：視窗選「放棄，開新的」：開的是乙掌門那一盤，zmCur 換成乙掌門", async () => {
  const { E, s0 } = await crossThen("放棄，開新的");
  const s1 = await E.S.api("/play/state");
  assert.equal(s1.journey, "inn:" + mOf(E, B).id, "棋桌上換成乙掌門那一盤"); assert.equal(s1.moves.length, 0); void s0;
  assert.equal(E.store.get("zmCur", null).id, mOf(E, B).id);
});
