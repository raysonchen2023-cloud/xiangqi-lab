// 12/18 W346（玩法盤查 PA029、PA060）兩條都在 local.js 的 /play 端：
//   PA029：雅間選第 18 級、點「掌櫃真功夫」（強度固定 553 節點、不跟級數走）贏了，record[18] 記一勝，第 18 級就顯示「✔ 通關」。
//     修法：真功夫的戰績另記 record.zgx；08b 結算那一行跟著讀 zgx。
//   PA060：07-legend.js undoDrop 讀 st.rk 算晉級賽掉寶機率（業5＝9%），但 /play/state 沒有 rk 這一欄，一律退回 level 0＝1%。
//     修法：playState 回傳 rk（晉級賽那一盤的段位序號）。
// 驗法：真的 core.js＋local.js 開局、認輸取 /play/state；undoDrop 那一行原文執行。
// 用法：node source/run-tests.js test-zgx-record-rkdrop-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js"), LEGEND = rd("xiangqi-db/m/07-legend.js");
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
function server(pts, local) {
  const m = new Map([["xq_lvFine", "1"], ["xq_cpuRate", JSON.stringify({ pts, w: 0, l: 0, d: 0, hist: [] })]]);
  const ls = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } };
  const ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, 1); if (t.unref) t.unref(); return t }, clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: s => Buffer.from(s, "base64").toString("binary"),
    fetch: () => new Promise(() => {}),   /* 掌櫃開局庫不用載，永遠不回 */
    XQEngine: { ready: true, search: () => new Promise(() => {}), abort() {} } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(local || LOCAL, ctx);
  return { api: async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b))) };
}
/* 07-legend.js undoDrop 原文：只把 itemDrop 換成記下收到的級數 */
const UD = (() => { const i = LEGEND.indexOf("function undoDrop("), j = LEGEND.indexOf("\n", i); assert.ok(i > 0, "找不到 undoDrop"); return LEGEND.slice(i, j) })();
function dropLv(st) { const g = { got: null }; vm.createContext(g); vm.runInContext("function itemDrop(id,mine,lv,won){got=lv;return''}\n" + UD + "\nthis.f=undoDrop;", g); g.f(st); return g.got }
const RK_ADD = "rk:P.ranked&&P.rk!=null?P.rk:null,";
const ZG_ADD = 'const rk=zgOn(P)&&P.zgx?"zgx":P.level,rec=ls.get("record",{}),L=rec[rk]||(rec[rk]={w:0,l:0,d:0});';

test("PA029：第 18 級點掌櫃真功夫認輸，記在 record.zgx，第 18 級沒有戰績", async () => {
  const srv = server(0);
  const st = await srv.api("/play/new", { human: "r", lx: 18, opp: "zhanggui", zgx: true, ranked: false });
  assert.equal(st.zgx, true, "重現條件：這盤是真功夫"); assert.equal(st.level, 18);
  const end = await srv.api("/play/resign", {});
  assert.equal((end.record.zgx || {}).l, 1);
  assert.ok(!end.record[18] || !(end.record[18].w || end.record[18].l), "第 18 級不該被記到");
});
test("PA029 對照：一般第 18 級（沒點真功夫）認輸照舊記在第 18 級", async () => {
  const srv = server(0);
  await srv.api("/play/new", { human: "r", lx: 18, ranked: false });
  const end = await srv.api("/play/resign", {});
  assert.equal(end.record[18].l, 1); assert.ok(!end.record.zgx);
});
test("PA060：晉級賽業5（600 分）那一盤，undoDrop 用第 9 級算（9%），不是第 0 級", async () => {
  const srv = server(600);
  const st = await srv.api("/play/new", { human: "r", ranked: true });
  assert.equal(st.ranked, true); assert.equal(st.rkName, "業5"); assert.equal(st.rk, 8);
  assert.equal(dropLv(st), 9);
});
test("改壞驗證：拿掉兩處修正，真功夫記到第 18 級、晉級賽掉寶退回 level 0", async () => {
  assert.equal(LOCAL.split(RK_ADD).length, 2, "rk 那一欄要剛好一處"); assert.equal(LOCAL.split(ZG_ADD).length, 2, "zgx 那一段要剛好一處");
  const bad = LOCAL.replace(RK_ADD, "").replace(ZG_ADD, 'const rec=ls.get("record",{}),L=rec[P.level]||(rec[P.level]={w:0,l:0,d:0});');
  const a = server(0, bad);
  await a.api("/play/new", { human: "r", lx: 18, opp: "zhanggui", zgx: true, ranked: false });
  const e = await a.api("/play/resign", {});
  console.log("  改壞後第 18 級記到：" + JSON.stringify(e.record[18])); assert.equal(e.record[18].l, 1);
  const b = server(600, bad), st = await b.api("/play/new", { human: "r", ranked: true });
  console.log("  改壞後 rk＝" + st.rk + "、undoDrop 級數＝" + dropLv(st)); assert.equal(dropLv(st), 0);
});
