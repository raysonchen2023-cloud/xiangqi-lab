// 12/16 W495（玩法盤查 PA066，P2）石桌往事章回走到「對局」那一步按「開始對局」：手上沒下完的驛站、園子、掌門或踢館那一盤直接被蓋掉，不會先問。
//   根因：章回對局步驟的「開始對局」叫 jStart(s.id,…,!same)——不是接回這一步的那盤就一律 force，jStart 的 force 直接開新盤，
//   本來是為了「重下這一回自己的那一盤」（同代號、上一步的盤），連帶把別的對手的盤也悄悄蓋掉。
//   修法（m/07-legend.js）：jStart 多一種 force＝"own"：手上那盤是同一個代號才直接重開，別的對手的盤照樣跳「還有一盤沒下完」；開始對局改傳 same?false:"own"。
// 驗法：真的 local.js＋畫面端原文（05b、07-legend）放進 vm（照 test-kick-resume-1216c.js）。「開始對局」鈕裡那一句 jStart(s.id,…) 從 07-legend.js 原文切出來，
//   在帶 s／st／R／same 的閉包裡執行：手上是驛站旅人下了一步的盤 → 要跳詢問視窗、棋桌上還是那一盤；選「放棄，開新的」才開章回那一盤。
//   對照：手上是這一回上一步的盤 → 照舊直接重開不問；這一步自己的盤（same）→ 接著下。
// 用法：node source/run-tests.js test-lv-play-ask-1216c.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js"];
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart"];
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
/* 「開始對局」鈕裡那一句 jStart（07-legend.js 章回 play 步驟） */
const LEG = SRC["07-legend.js"];
const CALL = (() => { const a = LEG.indexOf("jStart(s.id,{human:st.human"); assert.ok(a > 0, "切得到開始對局的 jStart");
  const tail = LEG.slice(a), m = tail.match(/\},(?:!same|same\?false:"own")\)/); assert.ok(m, "切得到 jStart 呼叫的結尾"); return tail.slice(0, m.index + m[0].length) })();
async function pressStart(E, s, st, R, same) {
  const f = vm.runInContext("(function(jStart,store,location,s,st,R,same){return " + CALL + "})", vm.createContext({}));
  await f(E.X.jStart, E.store, E.base.location, s, st, R, same); await tick(60);
}
const ST = { human: "r", ai: 3, goal: "win" };

test("手上是驛站旅人下了一步的盤，章回對局步驟按「開始對局」：先跳「還有一盤沒下完」，棋桌上還是驛站那一盤", async () => {
  const E = boot(); await tick(30);
  await E.X.jStart("inn:lao", { human: "r", level: 2, journey: "inn:lao" }, () => {}); await tick(60);
  await myMove(E); const s0 = await E.S.api("/play/state"); assert.equal(s0.journey, "inn:lao");
  await pressStart(E, { id: "h01" }, ST, { k: 0 }, false);
  assert.equal(E.modals.length, 1, "跳出詢問視窗"); assert.match(E.modals[0].h, /還有一盤沒下完/);
  const s1 = await E.S.api("/play/state"); assert.equal(s1.journey, "inn:lao", "棋桌上還是驛站那一盤"); assert.equal(s1.moves.length, s0.moves.length);
  /* 選「放棄，開新的」才開章回那一盤 */
  await E.modals[0].btns.find((x) => x[0] === "放棄，開新的")[1](); await tick(60);
  const s2 = await E.S.api("/play/state"); assert.equal(s2.journey, "h01"); assert.equal(E.store.get("jPending", null).lvp.step, 0);
});

test("對照：手上是這一回上一步的盤（同代號），按「開始對局」照舊直接重開這一步，不問", async () => {
  const E = boot(); await tick(30);
  await pressStart(E, { id: "h01" }, ST, { k: 0 }, false); await myMove(E);
  assert.equal(E.modals.length, 0);
  await pressStart(E, { id: "h01" }, ST, { k: 1 }, false);
  assert.equal(E.modals.length, 0, "不跳視窗");
  const s1 = await E.S.api("/play/state"); assert.equal(s1.journey, "h01"); assert.equal(s1.moves.length, 0, "重開的新盤");
  assert.equal(E.store.get("jPending", null).lvp.step, 1, "記成這一步");
});

test("對照：這一步自己的那一盤（same）按「⏳ 繼續那一盤」接著下", async () => {
  const E = boot(); await tick(30);
  await pressStart(E, { id: "h01" }, ST, { k: 0 }, false); await myMove(E); const s0 = await E.S.api("/play/state");
  await pressStart(E, { id: "h01" }, ST, { k: 0 }, true);
  const s1 = await E.S.api("/play/state"); assert.equal(s1.id, s0.id); assert.equal(s1.moves.length, s0.moves.length, "接著下");
});
