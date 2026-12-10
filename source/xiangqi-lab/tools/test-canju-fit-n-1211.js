"use strict";
/* 12/11 判對錯盤查：一盞茶殘局「n 步之內將死」的正解樹，有一支要多走幾步才殺（sq162〈朱雲折檻〉傌七退五要 5 步），
   玩家照那支走會出現「第 5／4 步」還算完美。題庫檔有每日同題名冊的答案雜湊，不改資料；07c-canju.js 載入時用 cjFitN 把走不完的那支移到 tree.s。 */
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const src = fs.readFileSync(path.resolve(__dirname, "../../xiangqi-db/m/07c-canju.js"), "utf8");
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到：" + a); return src.slice(i, j) };
const ctx = vm.createContext({});
vm.runInContext(cut("function cjFitN(", "function cjData(") + ";this.fit=cjFitN;", ctx);
const depth = t => { let m = 0; if (t && t.o) for (const k in t.o) { const c = t.o[k]; m = Math.max(m, 1 + (c && c[1] ? depth(c[1]) : 0)) } return m };
const leaf = () => ["", null];
const chain = n => n <= 1 ? { o: { m1: leaf() } } : { o: { m: ["r", chain(n - 1)] } };

test("走不完的那支移到 s、記從那一步起要幾步；走得完的留著", () => {
  const t = { o: { a: ["x", chain(3)], b: ["y", chain(4)] } };   // a＝共 4 步、b＝共 5 步
  ctx.fit(t, 4);
  assert.deepEqual(Object.keys(t.o), ["a"]);
  assert.equal(t.s.b, 5);
  assert.equal(depth(t), 4);
});
test("下面幾層也整理：第 2 步才分岔、其中一支走不完", () => {
  const t = { o: { a: ["x", { o: { p: ["y", chain(2)], q: ["z", chain(3)] } }] } };   // a 之後 p＝共 4 步、q＝共 5 步
  ctx.fit(t, 4);
  const n2 = t.o.a[1];
  assert.deepEqual(Object.keys(n2.o), ["p"]); assert.equal(n2.s.q, 4);
  assert.equal(depth(t), 4);
});
test("那一層只剩一支就不動（不能把正解清光）", () => {
  const t = { o: { b: ["y", chain(4)] } };
  ctx.fit(t, 4);
  assert.deepEqual(Object.keys(t.o), ["b"]);
});
test("載入時有呼叫，而且守住題（hold）不整理", () => {
  const d = cut("function cjData(){", "const cjDN=");
  assert.match(d, /if\(x\.tree&&!x\.hold&&\(x\.n\|0\)>0\)cjFitN\(x\.tree,x\.n\|0\)/);
});
test("真的題庫：整理完每題正解都在 n 步內；只有 sq162 被動到", () => {
  const f = path.join(__dirname, "..", "site", "data", "canju", "canju-set.json");
  if (!fs.existsSync(f)) return;   // 公開副本沒有題庫時略過
  const D = JSON.parse(fs.readFileSync(f, "utf8")), moved = [];
  for (const x of D.items) { if (!x.tree || x.hold || !(x.n > 0)) continue;
    const before = JSON.stringify(x.tree); ctx.fit(x.tree, x.n);
    if (JSON.stringify(x.tree) !== before) moved.push(x.id);
    assert.ok(depth(x.tree) <= x.n, x.id + " 正解要在 " + x.n + " 步內，實際 " + depth(x.tree)) }
  assert.deepEqual(moved, ["sq162"]);
  const q = D.items.find(x => x.id === "sq162");
  assert.deepEqual(Object.keys(q.tree.o), ["c6e7"]); assert.equal(q.tree.s.c6e5, 5);
});
