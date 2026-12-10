"use strict";
/* 12/11 開發者 iPhone 回報：星夜茶話會「傌的將軍點」點對卻被判錯。
   答案改成只看「這一隻傌本身踩不踩得到黑將」（馬腳要空），黑子的格子也算，盤上已有紅傌的題不出。 */
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const src = fs.readFileSync(path.resolve(__dirname, "../../xiangqi-db/m/07t-episodes.js"), "utf8");
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到：" + a); return src.slice(i, j) };
const code = cut("const ep4NHit=", "async function ep4Game");
const sideOf = p => p ? (p === p.toUpperCase() ? "r" : "b") : null;
/* 假的 XQCore：題目直接給 90 格陣列；inCheck 一律回「沒被將軍」，讓題目照樣入選（真正判斷靠 ep4NHit） */
const C = { parseFen: b => b.slice(), inCheck: () => false, sideOf, legal: () => [] };
const ctx = vm.createContext({ window: { XQCore: C }, Math });
vm.runInContext(code + ";this.hit=ep4NHit;this.pos=ep4Pos;", ctx);
const board = put => { const b = Array(90).fill(null); for (const [c, r, p] of put) b[r * 9 + c] = p; return b };
const answers = b => { const k = b.indexOf("k"), A = []; for (let i = 0; i < 90; i++) { if (b[i] && sideOf(b[i]) !== "b" || i === k) continue; if (ctx.hit(b, i, k)) A.push(i) } return A };

test("開發者截圖那一題：六個將軍點；被自己的傌擋住馬腳、被黑車佔又擋腳的不算", () => {
  const b = board([[0, 2, "R"], [3, 2, "a"], [4, 2, "k"], [6, 2, "P"], [2, 3, "r"], [3, 3, "N"], [1, 6, "C"], [4, 7, "r"], [5, 7, "n"], [3, 8, "K"]]);
  assert.deepEqual(answers(b), [3, 5, 11, 15, 33, 41]);
  assert.equal(ctx.hit(b, 3 * 9 + 4 + 6, 22), false);   // (3,4)：馬腳 (3,3) 是紅傌
});
const posA = b => { const p = ctx.pos({ items: [{ side: "r", fen: b }] }, "nk"); assert.ok(p, "要出得了題"); return [...p.A].sort((x, y) => x - y) };
test("傌可以吃上去的黑子格子也算答案（照 ep4Pos 出的題）", () => {
  const b = board([[4, 0, "k"], [3, 2, "a"], [4, 9, "K"]]);
  assert.ok(posA(b).includes(2 * 9 + 3), "黑士那格 (3,2) 傌踩得到黑將");
  assert.ok(!posA(b).includes(4), "黑將自己那格不算");
});
test("傌只是當炮架、炮隔山將軍的格子不算", () => {
  const b = board([[4, 0, "k"], [4, 9, "C"], [3, 9, "K"]]);
  const A = posA(b);
  for (const r of [1, 2, 3, 4, 5, 6, 7, 8]) if (![1, 2].includes(r)) assert.ok(!A.includes(r * 9 + 4), "炮架格子 (4," + r + ") 不該算");
  assert.deepEqual(A, [11, 15, 21, 23]);
});
test("盤上已經有紅傌的題不出；出的題答案是 2～8 格", () => {
  const withN = board([[4, 0, "k"], [3, 4, "N"], [4, 9, "K"]]);
  const noN = board([[4, 1, "k"], [4, 9, "K"]]);
  const D = { items: [{ side: "r", fen: withN }, { side: "r", fen: noN }] };
  for (let i = 0; i < 30; i++) {
    const p = ctx.pos(D, "nk");
    assert.ok(p, "要出得了題");
    assert.ok(!p.b.includes("N"), "出到有紅傌的題");
    assert.ok(p.A.size >= 2 && p.A.size <= 8);
  }
});
