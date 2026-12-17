// 12/17 W346（PA096）：古譜、大師棋譜評等過（或看過賽後報告）之後離開再打開，評等全部不見，要再按一次 📊 才回來。
//   根因：local.js 的 classify 從 11/6 起把評等存在新鍵 g2:<局面>|<著法>（吃子步另加「|上一手落點」），
//   檢討頁打開時讀回評等的 /an/lookup 卻只查舊鍵 g:，新評的永遠查不到；10-db.js loadGrades 組的鍵也沒帶吃子步的上一手落點。
//   修法：/an/lookup 新鍵 g2: 優先、舊鍵 g: 補；loadGrades 吃子步照 classify 加「|上一手落點」（ltAt）。
// 驗法：照 test-classify-lt-1216b.js 的做法，真的 local.js＋core.js 放進 vm、假的 IndexedDB、固定回答的替身引擎：
//   先用 /an/classify 評一步吃子（帶 lt）、一步不吃子，再用 /an/lookup 照檢討頁的鍵讀回來。
// 用法：node source/run-tests.js test-grade-lookup-g2-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js"), DB = rd("xiangqi-db/m/10-db.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
/* 沙盒的計時器：縮短等待；10 秒以上的（引擎逾時重試等）不跑；unref＝測完不會被一直在想的電腦、重畫迴圈拖住不結束 */
function later(fn, ms, cap) { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, Math.min(+ms || 0, cap)); if (t && t.unref) t.unref(); return t }
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
/* 局面：黑車剛吃到 e5（對方上一步落點＝e5），紅俥 e1 吃回；替身引擎說「回吃」是唯一好棋（300 對 0） */
const FEN = "4k4/9/9/9/4r4/9/9/9/4R4/3K5";
const B = C.parseFen(FEN), F = C.parseSq("e1"), T = C.parseSq("e5"), MV = C.iccs(F, T);
function server(src) {
  const m = new Map(), calls = [], ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => later(fn, ms, 2), clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: (s) => Buffer.from(s, "base64").toString("binary"),
    XQEngine: { ready: true, abort() {}, search: async (pos) => { calls.push(pos.fen); return / w$/.test(pos.fen) ? { best: MV, lines: [{ mv: MV, v: 300, mate: null, pv: [MV] }, { mv: "e1e2", v: 0, mate: null, pv: ["e1e2"] }] } : { best: "e9e8", lines: [{ mv: "e9e8", v: -300, mate: null, pv: ["e9e8"] }] } } } };
  ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(src || LOCAL, ctx);
  return { ctx, calls, api: async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b))) };
}
const KEYC = C.fen(B, "r") + "|" + MV + "|" + T;          /* 吃子步：檢討頁要帶上一手落點（e5） */
const MV2 = "e1e2", KEYN = C.fen(B, "r") + "|" + MV2;       /* 不吃子 */
async function gradedThenLookup(src) {
  const S = server(src);
  const g1 = await S.api("/an/classify", { board: B, side: "r", f: F, t: T, lt: T });
  const g2 = await S.api("/an/classify", { board: B, side: "r", f: F, t: C.parseSq("e2") });
  assert.ok(g1.q && g2.q, "兩步都評出來了");
  const r = await S.api("/an/lookup", { grade: [KEYC, KEYN] });
  return { g1, g2, r };
}
test("評過的步存在手機裡：換頁回來 /an/lookup 照檢討頁的鍵讀得回來（吃子步帶上一手落點、不吃子步不帶）", async () => {
  const { g1, g2, r } = await gradedThenLookup();
  assert.ok(r.grade[KEYC], "吃子步讀不回來：" + JSON.stringify(r)); assert.equal(r.grade[KEYC].q, g1.q);
  assert.ok(r.grade[KEYN], "不吃子步讀不回來"); assert.equal(r.grade[KEYN].q, g2.q);
});
test("〔原始碼〕10-db.js loadGrades 組的鍵：吃子步照 classify 加「|上一手落點」（ltAt）", () => {
  const i = DB.indexOf("async function loadGrades()"), body = DB.slice(i, DB.indexOf("\n", DB.indexOf("\n", i) + 1));
  assert.match(body, /lt=b\[m\.t\]\?ltAt\(l\.id,p\):null/);
  assert.match(body, /\+\(lt!=null\?"\|"\+lt:""\)/);
});
test("改壞驗證：/an/lookup 改回只查舊鍵 g:，評過的步就讀不回來", async () => {
  const a = '.map(k=>"g2:"+k),G.map(k=>"g:"+k)'; assert.equal(LOCAL.split(a).length, 2, "改前的寫法要剛好出現一次");
  const bad = LOCAL.replace(a, '.map(k=>"g:"+k)');
  const { r } = await gradedThenLookup(bad);
  console.log("  改回只查 g:：讀回 " + Object.keys(r.grade).length + " 步");
  assert.equal(Object.keys(r.grade).length, 0, "改壞卻沒抓到");
});
