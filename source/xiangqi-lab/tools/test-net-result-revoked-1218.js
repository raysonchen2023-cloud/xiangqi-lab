// 12/18 W346（玩法盤查 PA106）線上對局：紅機判黑方超時的當下就把「紅方勝（黑方超時）」存進「真人對局」；
//   黑方那步送到、判決撤銷（net.js flagRace）後同一盤繼續下到紅方認輸，但 pushGame 同一個 id 不再存，真人對局永遠是錯的結果和步數。
//   修法：local.js netBuild 看到「已存過、現在又沒有結果」的同一盤，拿掉先前那一筆和「已存」記號，真的下完再存一次。
// 驗法：真的 core.js＋local.js，XQNet 用假的（game 事件照順序丟：超時判勝 → 撤銷 → 認輸），看 IndexedDB 的 games:pvp。
// 用法：node source/run-tests.js test-net-result-revoked-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
function fakeIDB(data) { return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
const tick = () => new Promise(r => setTimeout(r, 30));
async function boot(local) {
  const m = new Map([["xq_lvFine", "1"]]), data = new Map(), H = {}, net = { g: null };
  const ls = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } };
  const ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, 1); if (t.unref) t.unref(); return t }, clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(data), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: s => Buffer.from(s, "base64").toString("binary"), fetch: () => new Promise(() => {}),
    XQEngine: { ready: true, search: () => new Promise(() => {}), abort() {} },
    XQNet: { game: () => net.g, side: () => "r", on: (k, f) => { H[k] = f }, me: () => ({ id: "me" }) } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(local || LOCAL, ctx);
  await tick();
  assert.equal(typeof H.game, "function", "local.js 要掛上 XQNet 的 game 事件");
  const send = async g => { net.g = g; H.game(); await tick() };
  const saved = () => (data.get("games:pvp") || []).filter(x => x.id === "2026-12-18T10:00-x");
  return { send, saved };
}
const G = (rev, result) => ({ id: "2026-12-18T10:00-x", gid: "x", rev, moves: [], red: { name: "我" }, black: { name: "對手" }, result });
test("超時判勝 → 判決撤銷 → 紅方認輸：真人對局只留最後的「黑方勝」一筆", async () => {
  const { send, saved } = await boot();
  await send(G(1, "紅方勝（黑方超過 3 分鐘沒走，超時判負）"));
  assert.equal(saved().length, 1); assert.match(saved()[0].result, /^紅方勝/);
  await send(G(2, null));
  assert.equal(saved().length, 0, "判決撤銷後先前那一筆要拿掉");
  await send(G(3, "黑方勝（紅方認輸）"));
  assert.equal(saved().length, 1); assert.match(saved()[0].result, /^黑方勝/);
});
test("改壞驗證：拿掉撤銷那一段，真人對局還是「紅方勝」", async () => {
  const i = LOCAL.indexOf("    if(!g.result&&g.id&&netSaved.has(g.id)){"), j = LOCAL.indexOf("\n", i);
  assert.ok(i > 0, "改後的寫法要找得到");
  const { send, saved } = await boot(LOCAL.slice(0, i) + LOCAL.slice(j + 1));
  await send(G(1, "紅方勝（黑方超過 3 分鐘沒走，超時判負）")); await send(G(2, null)); await send(G(3, "黑方勝（紅方認輸）"));
  console.log("  改壞後真人對局存的：" + saved().map(x => x.result).join("、")); assert.match(saved()[0].result, /^紅方勝/);
});
