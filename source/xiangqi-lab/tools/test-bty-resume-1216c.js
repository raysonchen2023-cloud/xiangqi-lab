// 12/16 W489（玩法盤查 PA040，P2）十州踢館／門派懸賞：下到一半離開，再點同一張戰書（或懸賞）回來接著下，贏了卻不算破陣、不給懸賞。
//   踢館那一半跟 W486 同一件（test-kick-resume-1216c.js）；這支驗懸賞那一半。
//   根因：zmCur 只有一格（多一個 bty＝這一盤是懸賞）。btyStart 一按就先重寫 zmCur，jStart 接回原本那一盤（fresh=false）時回呼一律拿掉 bty，
//   贏了只照一般掌門盤結算：不給懸賞修為，反而給了「帳號第一次贏這位掌門」的修為；反過來，沒下完的懸賞盤從「🏯 挑戰掌門」接回，zmStart 重寫的 zmCur 也不帶 bty。
//   修法（m/07sfz-bounty.js btyStart、m/07z9-school.js zmStart＋zmCurOpen）：jStart 真的開了新的一盤才寫這次的 zmCur；接回原本那一盤時，留著那盤開局時寫的紀錄。
// 驗法：真的 local.js＋畫面端原文（05b、07-legend、07z9-school、07z9b-jianghu、07sfz-bounty）放進 vm（照 test-kick-resume-1216c.js），
//   接下懸賞 → 走一步 → 離開 → 再按一次接下懸賞／挑戰掌門 → 接回同一盤 → 贏了，要給懸賞修為、記領過；一般掌門盤從懸賞鈕接回照舊不給。
//   挑的懸賞都是玩家執紅先走（日期照順序往後找）。
// 用法：node source/run-tests.js test-bty-resume-1216c.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js", "07z9-school.js", "07z9b-jianghu.js", "07sfz-bounty.js"];   /* 照 m.html 的載入順序 */
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart", "zmStart", "zmGameEnd", "btyStart", "btyToday", "OSC"];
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
function boot(patch, day) {
  const S = server(), mem = new Map(), xp = [], modals = [];
  const store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => { mem.set(k, JSON.stringify(v)) } };
  const mkEl = () => ({ textContent: "", innerHTML: "", style: { setProperty() {} }, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: () => [] });
  const base = { console: { log() {}, warn() {}, error() {} }, Math, JSON, Date, Promise, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Symbol, parseInt, parseFloat, isNaN, isFinite, Intl, encodeURIComponent, decodeURIComponent, undefined: undefined, NaN: NaN, Infinity: Infinity,
    setTimeout: (f, ms) => later(f, ms, 3), clearTimeout, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, requestAnimationFrame: (f) => later(f, 1, 1), cancelAnimationFrame() {},
    Event: class { constructor(t) { this.type = t } },
    store, location: { hash: "#/jianghu" }, toast() {}, modal: (h, btns) => { modals.push({ h: String(h), btns }) }, sheet() {}, closeSheet() {}, esc: (s) => String(s == null ? "" : s), vibrate() {}, stillHere() {},
    api: (u, b) => S.api(u, b), XQCore: C, ptyGet: () => ({ look: "x_swordboy" }), PTY: { has: () => true, ORDER: ["x_swordboy"] }, ptyLook: () => "x_swordboy",
    addXP: (n, why, key) => { xp.push([n, String(why), String(key)]) }, oscEn: () => false, cjDay: () => day || "2026-12-16",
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
/* 找一天：懸賞的那一派掌門執黑（玩家執紅先走） */
function pickDay(kind) {
  const E = boot();
  for (let d = 1; d <= 60; d++) {
    const day = new Date(Date.UTC(2026, 11, d)).toISOString().slice(0, 10);
    const b = E.X.btyToday(day).find((x) => (!kind || x.kind === kind) && E.X.OSC.mside(E.X.OSC.MST.find((m) => m.sid === x.sid)) === "b");
    if (b) return { day, b };
  }
  throw new Error("找不到玩家執紅的懸賞日");
}
const bxp = (E) => E.xp.filter(([, , key]) => /^bty:/.test(key));

for (const kind of ["zs", "yy"]) test(`${kind === "zs" ? "十州戰書（掌門讓一子）" : "雲遊棋客懸賞（玩家讓一子）"}：下到一半離開，再按一次接下懸賞接著下同一盤，贏了照樣給懸賞、記領過`, async () => {
  const { day, b } = pickDay(kind), E = boot(null, day); await tick(30);
  assert.ok(E.X.btyStart(b.sid, b.kind, "x_swordboy"), "開得了懸賞"); await tick(60);
  const s0 = await E.S.api("/play/state"); assert.equal(s0.journey, "inn:zm_" + b.sid);
  await myMove(E); const n1 = (await E.S.api("/play/state")).moves.length;
  E.X.btyStart(b.sid, b.kind, "x_swordboy"); await tick(60);
  const s1 = await E.S.api("/play/state"); assert.equal(s1.id, s0.id, "接回同一盤"); assert.equal(s1.moves.length, n1);
  assert.equal(await winNow(E), true);
  assert.equal(bxp(E).length, 1, "給了懸賞修為，實際 " + JSON.stringify(E.xp));
  assert.ok(((E.store.get("sfzBty", null) || {}).w || {})[b.key], "記下今天這個懸賞領過");
  assert.ok(!E.xp.some(([, , key]) => /^zm:/.test(key)), "懸賞盤不算帳號第一次贏掌門");
});

test("沒下完的懸賞盤從掌門小卡按「🏯 挑戰掌門」接回：照樣是懸賞盤（給懸賞、不給第一勝）", async () => {
  const { day, b } = pickDay(), E = boot(null, day); await tick(30);
  E.X.btyStart(b.sid, b.kind, "x_swordboy"); await tick(60); const s0 = await E.S.api("/play/state");
  await myMove(E);
  E.X.zmStart(E.X.OSC.MST.find((m) => m.sid === b.sid), "x_swordboy"); await tick(60);
  assert.equal((await E.S.api("/play/state")).id, s0.id, "接回同一盤");
  assert.equal(await winNow(E), true);
  assert.equal(bxp(E).length, 1, "給了懸賞修為，實際 " + JSON.stringify(E.xp));
  assert.ok(!E.xp.some(([, , key]) => /^zm:/.test(key)), "不給第一勝修為");
});

test("對照：手上是同一位掌門的一般盤，按接下懸賞接著下那一盤，贏了不給懸賞（照舊）", async () => {
  const { day, b } = pickDay(), E = boot(null, day); await tick(30);
  E.X.zmStart(E.X.OSC.MST.find((m) => m.sid === b.sid), "x_swordboy"); await tick(60); const s0 = await E.S.api("/play/state");
  await myMove(E);
  E.X.btyStart(b.sid, b.kind, "x_swordboy"); await tick(60);
  assert.equal((await E.S.api("/play/state")).id, s0.id, "接回原本那一盤");
  assert.equal(await winNow(E), true);
  assert.equal(bxp(E).length, 0, "一般掌門盤不給懸賞");
});
