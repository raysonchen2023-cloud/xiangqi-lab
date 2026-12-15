// 12/16 W494（玩法盤查 PA059，P2）晉級賽下完回首頁按「♟ 快速對局（沿用上次難度・不算段位）」，開出來的是第 1 級「新手」。
//   原因：晉級賽那一盤 local.js 的 level 固定存 0；首頁按鈕（07z-homemap.js）送 lx:st.level＝0，local.js 夾成第 1 級。
//   快速對局選單（08b quickSheet）的「再來一盤（同樣難度）」也一樣，說明還寫「第 0 級」。
//   修法：08b 加頂層 cgLastLx(st)：晉級賽照段位名 rkName 找回同強度的級數（跟 mflLx 同一套），其他照 st.level；首頁按鈕、quickSheet 都用它。
// 驗法：真的 local.js 下一盤晉級賽（認輸）取 /play/state，再原文執行首頁按鈕的 fresh 參數式、quickSheet 的 lx 與說明文字，送 /play/new 看開出幾級。
// 用法：node source/run-tests.js test-quick-after-ranked-1216.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js"), S08 = rd("xiangqi-db/m/08b-cpugame.js"), SZ = rd("xiangqi-db/m/07z-homemap.js");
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
function grab(src, re, what) { const m = re.exec(src); assert.ok(m, "找不到" + what + "（程式改了？）"); return m }
const LAST = grab(S08, /function cgLastLx\(s\)\{[^\n]*\}\n/, "08b 的 cgLastLx")[0];
const FRESH = grab(SZ, /if\(st&&st\.kind==="cpu"&&st\.result&&!st\.practice\)set\(\{[^\n]*?fresh:(\{[^}]*\})\}\)/, "首頁快速對局那一行")[1];
const QK_LX = grab(S08, /id="qkAgain"[\s\S]*?api\("\/play\/new",\{human:st\.human,lx:([^,]+),ranked:false/, "quickSheet 再來一盤的 lx")[1];
const QK_TXT = grab(S08, /快速對局用上一盤的難度（\$\{st\.zgx\?esc\(ZG_X\.name\):`第 \$\{([^}]+)\} 級`\}）/, "quickSheet 的說明文字")[1];
function page() { const g = { Math, JSON }; vm.createContext(g); vm.runInContext(LAST + "\nthis.fresh=st=>(" + FRESH + ");this.qkLx=st=>(" + QK_LX + ");this.qkTxt=st=>(" + QK_TXT + ");", g); return g }
const J = x => JSON.parse(JSON.stringify(x));

test("晉級賽下完：首頁快速對局、快速對局選單「再來一盤」都開出剛才那一段的強度，不是第 1 級", async () => {
  for (const pts of [0, 650, 1200]) {
    const srv = server(pts), g = page();
    let s = await srv.api("/play/new", { human: "r", ranked: true });
    assert.equal(s.ranked, true); assert.equal(s.level, 0, "重現條件：晉級賽的 level 存 0");
    const want = s.levels.findIndex(l => l.name === s.rkName) + 1; assert.ok(want >= 1, "段位名找得到級數：" + s.rkName);
    s = await srv.api("/play/resign", {}); assert.ok(s.result); assert.equal(s.kind, "cpu");
    const f = J(g.fresh(s)); assert.equal(f.ranked, false); assert.equal(f.lx, want, `段位分 ${pts}（${s.rkName}）首頁按鈕送 ${JSON.stringify(f)}`);
    const q = await srv.api("/play/new", f); assert.equal(q.level, want, "首頁快速對局開出第 " + q.level + " 級"); assert.equal(q.ranked, false);
    assert.equal(g.qkLx(s), want, "quickSheet 再來一盤的 lx"); assert.equal(String(g.qkTxt(s)), String(want), "quickSheet 說明寫的級數");
  }
});

test("對照：上一盤是練功房第 9 級，照舊沿用第 9 級", async () => {
  const srv = server(0), g = page();
  await srv.api("/play/new", { human: "r", lx: 9, ranked: false }); const s = await srv.api("/play/resign", {});
  const f = J(g.fresh(s)); assert.equal(f.lx, 9); assert.equal((await srv.api("/play/new", f)).level, 9); assert.equal(g.qkLx(s), 9);
});
