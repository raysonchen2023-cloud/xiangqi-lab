// 12/16 W491（玩法盤查 PA043，P2）打過一盤擂台，練功房「選的級數」（store cpuLevel）就被改成擂主的級數：
//   青石園擂主第 16 級 → 茶坊雅間卷軸預設變第 16 級、之後進 #/cpu 自動開的新局也是第 16 級、黑洞星系難度跟著變。
//   原因：08b-cpugame.js render 每畫一次盤面就 if(!st.ranked&&st.level&&!st.practice&&!st.journey)store.set("cpuLevel",st.level)，排除了石桌往事、沒排除擂台。
//   修法：條件加 !st.arena（擂主級數是擂台自己定的，跟石桌往事同一個原則）。
// 驗法：真的 local.js 開擂台那一盤、練功房那一盤取 /play/state，再原文執行 08b 那一行與 07z5 的 crLevel。
// 用法：node source/run-tests.js test-arena-cpulevel-1216.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js"), S08 = rd("xiangqi-db/m/08b-cpugame.js"), S5 = rd("xiangqi-db/m/07z5-cpuroom.js");
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
/* 對局伺服器：真的 local.js；引擎永遠在想（不回著法），10 秒以上的計時器不跑 */
function server(pts) {
  const m = new Map([["xq_lvFine", "1"], ["xq_cpuRate", JSON.stringify({ pts, w: 0, l: 0, d: 0, hist: [] })]]);
  const ls = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } };
  const ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, 1); if (t.unref) t.unref(); return t }, clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: s => Buffer.from(s, "base64").toString("binary"),
    XQEngine: { ready: true, search: () => new Promise(() => {}), abort() {} } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(LOCAL, ctx);
  return { ls, api: async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b))) };
}
function grab(src, re, what) { const m = re.exec(src); assert.ok(m, "找不到" + what + "（程式改了？）"); return m[0] }
const KEEP = grab(S08, /if\(!st\.ranked&&st\.level&&[^;]*store\.set\("cpuLevel",st\.level\);/, "08b render 記 cpuLevel 那一行");
const CR = grab(S5, /const crLevel=\(\)=>[^;]+;/, "07z5 的 crLevel");
/* 畫面端：store 用 Map；st＝/play/state 回來的那一盤，原文跑一次 08b 那一行 */
function page(mem) { const g = { Math, JSON, st: null, store: { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v) } }; vm.createContext(g); vm.runInContext(CR + "\nthis.crLevel=crLevel;this.paint=s=>{st=s;" + KEEP + "};", g); return g }

test("打一盤擂台（青石園第 16 級、唐朝擂主）：練功房選的第 3 級不變，雅間卷軸預設照舊第 3 級", async () => {
  for (const [era, lv] of [["classic", 7], ["tang", 2]]) {
    const srv = server(0), mem = new Map([["cpuLevel", 3]]), g = page(mem);
    const st = await srv.api("/play/new", { human: "r", level: lv, arena: era, dx: 0 });
    assert.equal(st.kind, "arena"); assert.ok(st.level >= 1 && st.level !== 3, "重現條件：擂主級數不是 3（" + st.level + "）");
    g.paint(st); g.paint(await srv.api("/play/resign", {}));
    assert.equal(mem.get("cpuLevel"), 3, era + " 擂台第 " + st.level + " 級把練功房的級數改掉了");
    assert.equal(g.crLevel(), 3);
  }
});

test("對照：練功房自己選第 9 級的一盤照舊記成 cpuLevel 9；晉級賽不記", async () => {
  const srv = server(0), mem = new Map([["cpuLevel", 3]]), g = page(mem);
  const st = await srv.api("/play/new", { human: "r", lx: 9, ranked: false });
  assert.equal(st.kind, "cpu"); g.paint(st); assert.equal(mem.get("cpuLevel"), 9); assert.equal(g.crLevel(), 9);
  const rk = await srv.api("/play/new", { human: "r", ranked: true }); assert.equal(rk.ranked, true); g.paint(rk); assert.equal(mem.get("cpuLevel"), 9);
});
