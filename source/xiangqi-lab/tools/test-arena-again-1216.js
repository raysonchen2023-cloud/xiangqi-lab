// 12/16 W490（玩法盤查 PA042，P2）擂台輸了（或和棋）按結算視窗「再挑戰一次 ›」，擂主一次比一次強（入門3 → 業5 → 專3・全力）。
//   原因：08b-cpugame.js 的按鈕是 arenaStart(st.arena,st.level)，st.level 已經是 local.js 換算過的 1～18 級（含航行難度 dx），
//   又被 /play/new 當成舊 1～8 級（lvOld）再換一次、dx 再加一次。
//   修法：按鈕改成跟擂主卡「挑戰擂主」一樣傳 arenaLevel(st.arena)（舊 1～8 級，照段位、青石園固定第 7 級）。
// 驗法：真的 local.js（對局伺服器，引擎不回著法）＋08b 的 arenaStart 與「再挑戰一次」按鈕原文、06-cpu.js 的 arenaLevel 原文放進 vm，
//   照擂主卡開第一盤 → 認輸 → 連按兩次再挑戰一次，每一盤擂主的級數都要跟第一盤一樣。
// 用法：node source/run-tests.js test-arena-again-1216.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js"), S08 = rd("xiangqi-db/m/08b-cpugame.js"), S06 = rd("xiangqi-db/m/06-cpu.js");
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
/* 畫面端原文：06-cpu.js arenaLevel、08b arenaStart、結算視窗「再挑戰一次 ›」那顆按鈕的動作 */
function grab(src, re, what) { const m = re.exec(src); assert.ok(m, "找不到" + what + "（程式改了？）"); return m }
const LV_SRC = grab(S06, /function arenaLevel\(era\)\{[\s\S]*?return era==="classic"\?7:base\}/, "06-cpu.js 的 arenaLevel")[0];
const START_SRC = grab(S08, /const arenaStart=\(era,lv\)=>\{[^\n]*\n[^\n]*\}\)\};/, "08b 的 arenaStart")[0];
const AGAIN_SRC = grab(S08, /\["再挑戰一次 ›",(\(\)=>arenaStart\([^\]]*\))\]/, "08b 的「再挑戰一次 ›」按鈕")[1];
function page(srv, dx, src) {
  const sent = [], ui = { st: null };
  const g = { localStorage: srv.ls, JSON, Math, Promise, console, PARK: null, shownResult: null, sel: -1, toast() {},
    ARENA: new Proxy({}, { get: () => ({ name: "擂台", hi: "" }) }), store: { get: (k, d) => d, set() {} }, diffDx: () => dx,
    post: (u, b) => { sent.push(JSON.parse(JSON.stringify(b))); return srv.api(u, b).then(s => { ui.st = s; return s }) } };
  vm.createContext(g);
  vm.runInContext(LV_SRC + "\n" + (src || START_SRC) + "\nthis.arenaStart=arenaStart;this.arenaLevel=arenaLevel;this.again=st=>(" + AGAIN_SRC + ");", g);
  return { g, sent, ui };
}
const tick = () => new Promise(r => setTimeout(r, 5));
async function run(pts, era, dx, src) {
  const srv = server(pts), P = page(srv, dx, src), lv = [];
  /* 擂主卡「挑戰擂主」＝start(era, arenaLevel(era)) */
  P.g.arenaStart(era, P.g.arenaLevel(era)); await tick(); lv.push(P.ui.st.level);
  assert.equal(P.ui.st.kind, "arena"); assert.equal(P.ui.st.arena, era);
  for (let i = 0; i < 2; i++) {
    const st = await srv.api("/play/resign", {}); assert.ok(st.result, "認輸要結束");
    P.g.again(st)(); await tick(); lv.push(P.ui.st.level); assert.equal(P.ui.st.arena, era);
  }
  return { lv, sent: P.sent, name: P.ui.st.levels[lv[0] - 1].name };
}

test("輸了按「再挑戰一次」：各段位、青石園、有航行難度，擂主的級數都維持第一盤那一級", async () => {
  for (const [pts, era, dx] of [[0, "tang", 0], [100, "tang", 0], [300, "han", 0], [600, "song", 0], [0, "classic", 0], [0, "tang", 2], [300, "qin", -3]]) {
    const r = await run(pts, era, dx);
    assert.deepEqual(r.lv, [r.lv[0], r.lv[0], r.lv[0]], `段位分 ${pts}、${era}、dx ${dx}：第一盤第 ${r.lv[0]} 級「${r.name}」，再挑戰兩次是 ${r.lv.join(" → ")}；送出 ${JSON.stringify(r.sent)}`);
  }
});

test("對照：舊 1～8 級照原本換算（段位分 0＝舊級 2＝第 4 級；青石園＝舊級 7＝第 16 級）", async () => {
  assert.equal((await run(0, "tang", 0)).lv[0], 4);
  assert.equal((await run(0, "classic", 0)).lv[0], 16);
});
