// 12/16 W500（PA095）檢討頁的評等／賽後報告：被迫回吃（吃掉對方上一步剛走過來的子）被評成「妙著」，報告多加分、列進重點；同一步在對局中評卻是「正著」。
//   根因：local.js 的 /an/classify 不收「對方上一步落在哪」（lt），classify 永遠拿不到 lt，core.js classifyRaw 的回吃排除條件不成立；
//   10-db.js 檢討頁的四條評等路（評等這條著法、賽後報告、背景補評、自由走棋／推演）也都沒送。
//   修法：local.js /an/classify 收 b.lt（0～89 的整數，其他當沒帶）傳給 classify；10-db.js 四處呼叫都帶上一步的落點。
// 驗法：真的 local.js＋真的 core.js（classifyRaw）放進 vm，引擎用固定回答的替身（回吃是唯一好棋、跟次佳差 300 分）。
// 用法：node source/run-tests.js test-classify-lt-1216b.js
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
const ask = (S, extra) => S.api("/an/classify", { board: B, side: "r", f: F, t: T, ...(extra || {}) });

test("帶對方上一步落點：被迫回吃評「正著」，不是妙著（跟對局中 analyzeList 一樣）", async () => {
  const S = server();
  const g = await ask(S, { lt: T });
  assert.equal(g.q, "正著", JSON.stringify(g));
  assert.ok(S.calls.length >= 1, "真的有問引擎（不是讀快取）");
});

test("對照：不知道上一步（沒帶 lt、或帶的不是 0～89 的整數）照舊；上一步落在別格就不是回吃，唯一好棋照樣是妙著", async () => {
  for (const extra of [{}, { lt: null }, { lt: "x" }, { lt: 120 }, { lt: C.parseSq("a0") }]) {
    const g = await ask(server(), extra);
    assert.equal(g.q, "妙著", JSON.stringify(extra) + " → " + JSON.stringify(g));
  }
});

test("同一台手機先評過沒帶 lt 的（快取是妙著），再帶 lt 評：不會拿到那份妙著的快取", async () => {
  const S = server();
  assert.equal((await ask(S)).q, "妙著");
  assert.equal((await ask(S, { lt: T })).q, "正著");
});

/* 10-db.js 檢討頁四條評等路：每一處 /an/classify 都要帶 lt */
const calls10 = (src) => src.split('api("/an/classify",').slice(1).map((s) => s.slice(0, s.indexOf("})") + 2));
test("〔原始碼〕10-db.js 檢討頁四條評等路（自由走棋／推演、背景補評、評等這條著法、賽後報告）呼叫 /an/classify 都帶上一步落點 lt", () => {
  const cs = calls10(DB);
  assert.equal(cs.length, 4, "10-db.js 的 /an/classify 呼叫處數：" + cs.length);
  for (const c of cs) assert.match(c, /\blt\b/, "沒帶 lt：" + c);
  assert.match(DB, /function ltAt\(ln,p\)\{if\(p<2\)return null;const pm=seq\(ln,p\)\[p-2\]/, "ltAt 取第 p−1 步");
});

test("改壞驗證：local.js 拿掉收 lt（照舊只傳四個參數），回吃又被評成妙著", async () => {
  const a = "classify(b.board,b.side,f,t,Number.isInteger(lt)&&lt>=0&&lt<90?lt:null)";
  assert.equal(LOCAL.split(a).length, 2, "改壞點要剛好出現一次");
  const bad = LOCAL.replace(a, "classify(b.board,b.side,f,t)");
  console.log("改壞：local.js /an/classify 改回 classify(b.board,b.side,f,t)");
  const g = await ask(server(bad), { lt: T });
  assert.equal(g.q, "妙著");
});
