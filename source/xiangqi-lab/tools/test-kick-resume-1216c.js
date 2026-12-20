// 12/16 W486（玩法盤查 PA032，P2）十州踢館：接下戰書下到一半離開，回山門再按一次「接下戰書」（或掌門小卡「🏯 挑戰掌門」）接著下同一盤，贏了不記破陣、拿不到 30 修為。
//   根因：zmCur 只有一格（這一盤是哪位掌門、哪位角色、是不是踢館 kick）。jhKickStart／zmStart 一按就先重寫 zmCur，jStart 發現同一位掌門有沒下完的盤就接回（fresh=false），
//   jhKickStart 的回呼再一律拿掉 kick；zmStart 重寫的 zmCur 本來就不帶 kick。贏了 jhKickEnd 讀不到 kick → 不記破陣、不給修為。
//   修法（m/07z9b-jianghu.js jhKickStart、m/07z9-school.js zmStart＋zmCurOpen）：jStart 真的開了新的一盤才寫這次的 zmCur；接回原本那一盤時，留著那盤開局時寫的紀錄。
// 驗法：真的 local.js（對局伺服器；替身引擎永遠走第一步合法著）＋畫面端原文（05b、07-legend、07z9-school、07z9b-jianghu、07sfz-bounty）放進 vm（沙盒寫法照 test-gxd-again-level-1216b.js），
//   接下戰書 → 走一步 → 離開（棋桌上留著）→ 再按一次接下戰書／挑戰掌門 → 接回同一盤 → 贏了，要記破陣、給「十州踢館」30 修為。
//   挑的戰書、掌門都是玩家執紅先走（替身引擎只在電腦先走時才用得到）。
// 用法：node source/run-tests.js test-kick-resume-1216c.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js", "07z9-school.js", "07z9b-jianghu.js", "07sfz-bounty.js"];   /* 照 m.html 的載入順序 */
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart", "zmStart", "zmGameEnd", "jhKickStart", "jhKickOf", "OSC"];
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
const KEY = "central>screen";   /* 玩家執紅、先走（中炮破屏風馬：對手是屏風馬門掌門） */

async function kickThenResume(again) {
  const E = boot(); await tick(30);
  E.X.jhKickStart(KEY, "x_swordboy"); await tick(60);
  const s0 = await E.S.api("/play/state"), k = E.X.jhKickOf(KEY);
  assert.equal(s0.journey, "inn:zm_screen", "開的是屏風馬門掌門盤"); assert.equal(s0.start.split(" ")[0], k.fen, "從戰書的定式局面開");
  await myMove(E); const n1 = (await E.S.api("/play/state")).moves.length; assert.ok(n1 >= 1, "下了幾步");
  /* 離開（棋桌上那盤留著），回山門再按一次 */
  await again(E); await tick(60);
  const s1 = await E.S.api("/play/state");
  assert.equal(s1.id, s0.id, "接回同一盤，不開新局"); assert.equal(s1.moves.length, n1, "手數沒變");
  assert.equal(await winNow(E), true, "照掌門盤結算");
  return E;
}

test("接下戰書下到一半離開，再按一次「接下戰書」接著下同一盤：贏了照樣記破陣、給「十州踢館」30 修為", async () => {
  const E = await kickThenResume((E) => E.X.jhKickStart(KEY, "x_swordboy"));
  const W = (E.store.get("jhKick", null) || {}).w || {};
  assert.ok(W[KEY], "破陣紀錄有 " + KEY + "，實際 " + JSON.stringify(W));
  assert.ok(E.xp.some(([n, why]) => n === 30 && /十州踢館/.test(why)), "修為有「十州踢館 30」，實際 " + JSON.stringify(E.xp));
});

test("同一盤踢館從掌門小卡按「🏯 挑戰掌門」接回：一樣算踢館", async () => {
  const E = await kickThenResume((E) => { const m = E.X.OSC.MST.find((x) => x.sid === "screen"); E.X.zmStart(m, "x_swordboy") });
  const W = (E.store.get("jhKick", null) || {}).w || {};
  assert.ok(W[KEY], "破陣紀錄有 " + KEY + "，實際 " + JSON.stringify(W));
});

test("對照：手上是同一位掌門的一般盤（不是戰書局面），按「接下戰書」接著下那一盤，贏了不算破陣（照舊）", async () => {
  const E = boot(); await tick(30);
  const m = E.X.OSC.MST.find((x) => x.sid === "screen");
  E.X.zmStart(m, "x_swordboy"); await tick(60); const s0 = await E.S.api("/play/state");
  await myMove(E);
  E.X.jhKickStart(KEY, "x_swordboy"); await tick(60);
  assert.equal((await E.S.api("/play/state")).id, s0.id, "接回原本那一盤");
  assert.equal(await winNow(E), true);
  assert.ok(!((E.store.get("jhKick", null) || {}).w || {})[KEY], "一般掌門盤不算破陣");
  assert.ok(!E.xp.some(([, why]) => /十州踢館/.test(why)), "沒有踢館修為");
});
