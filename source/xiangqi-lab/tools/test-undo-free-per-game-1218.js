// 12/18 W346（玩法盤查 PA044）：航行難度的免費悔棋只存一筆 {id,n}，換一盤就整筆換掉；
//   A 盤悔 3 次用完 → 去 B 盤悔 1 次 → 回 A 盤又滿 3 次，擂台、石桌往事來回切就能一直免費悔。
//   修法：07f-ship.js 改存 {g:{盤號:次數},o:[最近的盤號]}，每盤各記各的（留最近 12 盤），舊格式照讀。
// 用法：node source/run-tests.js test-undo-free-per-game-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07f-ship.js"), "utf8");
function load(src, init) {
  const s = src || SRC, i = s.indexOf("function undoFreeLeft("), j = s.indexOf("/* ---------- 航行難度", i), mem = Object.assign({}, init || {});
  const c = { store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = v } }, diffOf: () => ({ undo: 3 }) };
  vm.createContext(c); vm.runInContext(s.slice(i, j) + "\nthis.L=undoFreeLeft;this.U=undoFreeUse;", c); return { L: c.L, U: c.U, mem };
}
const A = { id: "jA", kind: "journey" }, B = { id: "aB", kind: "arena" };
test("A 盤用完 3 次，去 B 盤悔 1 次再回 A：A 仍是 0、B 剩 2", () => {
  const { L, U } = load();
  for (let k = 0; k < 3; k++) U(A);
  assert.equal(L(A), 0);
  U(B); assert.equal(L(B), 2);
  assert.equal(L(A), 0, "回到 A 盤不能又滿 3 次");
});
test("舊格式 {id,n} 照讀；最多記最近 12 盤", () => {
  const { L, U, mem } = load(null, { undoFree: { id: "jA", n: 2 } });
  assert.equal(L(A), 1);
  for (let k = 0; k < 14; k++) U({ id: "g" + k, kind: "arena" });
  assert.equal(mem.undoFree.o.length, 12);
  assert.equal(L({ id: "g13", kind: "arena" }), 2);
});
test("改壞驗證：換回只存一筆的寫法，回 A 盤又滿 3 次", () => {
  const i = SRC.indexOf("/* PA044"), j = SRC.indexOf("/* ---------- 航行難度", i);
  assert.ok(i > 0 && j > i, "找得到 PA044 那段");
  const bad = SRC.slice(0, i) + 'function undoFreeN(st){const U=store.get("undoFree",null)||{};return U.id===st.id?U.n|0:0}\nfunction undoFreeUse(st){const U=store.get("undoFree",null)||{};store.set("undoFree",U.id===st.id?{id:st.id,n:(U.n|0)+1}:{id:st.id,n:1})}\n\n' + SRC.slice(j);
  const { L, U } = load(bad);
  for (let k = 0; k < 3; k++) U(A);
  U(B);
  console.log("  改壞後回 A 盤剩 " + L(A) + " 次"); assert.equal(L(A), 3);
});
