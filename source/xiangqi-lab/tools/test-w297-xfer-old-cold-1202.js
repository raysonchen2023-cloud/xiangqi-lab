// W297（12/2）：換手機時舊機 App 關著、新機收下；舊機之後冷開機，第一次讀回條常在連上伺服器之前就逾時（getRetained 逾時也回空），
// 原本就當成「轉移碼已作廢」清掉紀錄，不跳「進度已經轉到新手機」。用 vm 跑 05b-save.js 真的 xf2Check，假的 XQNet。
// 用法：node source/run-tests.js test-w297-xfer-old-cold-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const S = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "05b-save.js"), "utf8").replace(/\r\n/g, "\n");
const i = S.indexOf("async function xf2Check(){"), j = S.indexOf("/* XFER2:END */", i);
assert.ok(i > 0 && j > i, "切不到 xf2Check");
const SRC = S.slice(i, j);
const ID = "cb702089d20e3ff141e2", AH = "129e8b9d", ROOT = "xqlab-test-xq_test/v1", T = `${ROOT}/x/${ID}/m`;

/* reads：每次 getRetained 回什麼（依序）；upAfter：第幾次讀之後連線算「已連上」 */
async function run(src, { reads, upAfter = 1, rec = { id: ID, ah: AH, exp: Date.now() + 600e3 } }) {
  const store = new Map([["xq_xfOut", JSON.stringify(rec)]]); let n = 0; const puts = [];
  const c = vm.createContext({ JSON, Date, Promise, setTimeout, clearTimeout,
    localStorage: { getItem: (k) => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    XQNet: { root: () => ROOT, status: () => (n >= upAfter ? "up" : "down"), getRetained: async (t) => { assert.equal(t, T); const v = reads[n]; n++; return v === undefined ? null : v }, putRetained: async (t, v) => { puts.push([t, v]); return true } },
    xf2Wait: async () => {} });
  vm.runInContext("var XF2_ACK_TTL=864e5;" + src + "\n;this.xf2Check=xf2Check;", c);
  const r = await c.xf2Check(); return { r, store, reads: n, puts };
}
const ACK = JSON.stringify({ v: 3, done: 1764658000000, ah: AH, exp: Date.now() + 864e5 });

test("冷開機：第一次讀在連上前逾時，連上後回條在 → 跳「已轉到新手機」（moved），記 xq_xfMoved", async () => {
  const x = await run(SRC, { reads: [null, ACK], upAfter: 1 });
  assert.equal(x.r.st, "moved"); assert.equal(x.reads, 2, "連上後再讀一次");
  assert.ok(x.store.has("xq_xfMoved")); assert.equal(x.store.has("xq_xfOut"), false);
});

test("一直連不上：不判作廢、紀錄留著（unknown）", async () => {
  const x = await run(SRC, { reads: [null, null], upAfter: 99 });
  assert.equal(x.r.st, "unknown"); assert.ok(x.store.has("xq_xfOut")); assert.equal(x.reads, 1, "沒連上就不重讀");
});

test("連著線、兩次都讀不到＝確定被清空（作廢、過期）：照舊 gone", async () => {
  const x = await run(SRC, { reads: [null, null], upAfter: 0 });
  assert.equal(x.r.st, "gone"); assert.equal(x.store.has("xq_xfOut"), false); assert.equal(x.store.has("xq_xfMoved"), false);
});

test("第一次就讀到回條：只讀一次", async () => {
  const x = await run(SRC, { reads: [ACK], upAfter: 0 }); assert.equal(x.r.st, "moved"); assert.equal(x.reads, 1);
});

test("改壞驗證：拿掉「連上後再讀一次」，冷開機又會誤判作廢、清掉紀錄", async () => {
  const bad = SRC.replace(/\n  if\(!m&&isUp\(\)\)m=await\([^\n]*/, "");
  assert.notEqual(bad, SRC, "要真的拿掉那一行");
  const x = await run(bad, { reads: [null, ACK], upAfter: 1 });
  assert.equal(x.r.st, "gone"); assert.equal(x.store.has("xq_xfOut"), false, "這就是 W297 的樣子");
});
