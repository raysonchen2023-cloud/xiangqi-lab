"use strict";
/* 12/11 開發者回報「傌的將軍點點對卻被判錯」後，盤查所有玩法的點選判斷，找到棋盤本身兩個問題（01-board.js）：
   ① 選了子、點到吃不到的敵子，只要偏 4 單位就被「吸到最近合法落點」，自己的子走到旁邊一格；
   ② 已選了子、手指按在可以吃的敵子上抖一下（8～12px），pointermove 直接 onTap 吃下去，繞過「落子前再確認」。 */
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const src = fs.readFileSync(path.resolve(__dirname, "../../xiangqi-db/m/01-board.js"), "utf8");
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到：" + a); return src.slice(i, j) };
const X0 = 40, Y0 = 40, S = 60;
/* 假的棋盤環境：點擊座標直接用 SVG 座標（clientX/Y＝棋盤座標），不翻面 */
const ctx = vm.createContext({ Math, X0, Y0, S, flip: false, lastO: {}, lastBoard: null,
  sideOf: p => p ? (p === p.toUpperCase() ? "r" : "b") : null,
  X: sq => X0 + (sq % 9) * S, Y: sq => Y0 + Math.floor(sq / 9) * S,
  svgPt: e => ({ x: e.clientX, y: e.clientY }),
  sqAt: e => { const c = Math.round((e.clientX - X0) / S), r = Math.round((e.clientY - Y0) / S); return c >= 0 && c <= 8 && r >= 0 && r <= 9 ? r * 9 + c : -1 } });
vm.runInContext(cut("const tapSq=", "const tapGo=") + ";this.tapSq=tapSq;", ctx);
const at = (c, r, dx = 0, dy = 0) => ({ clientX: X0 + c * S + dx, clientY: Y0 + r * S + dy });
/* 紅炮 b2＝(7,7)，黑馬 b5＝(7,4)，中間沒有炮架：炮吃不到馬；b4＝(7,5) 是合法落點 */
const setup = () => { const b = Array(90).fill(null); b[7 * 9 + 7] = "C"; b[4 * 9 + 7] = "n"; ctx.lastBoard = b;
  ctx.lastO = { sel: 7 * 9 + 7, targets: [5 * 9 + 7, 6 * 9 + 7, 7 * 9 + 8, 7 * 9 + 6] } };

test("點吃不到的敵子（偏 4～20 單位）不會被吸到隔壁的合法落點", () => {
  setup();
  for (const d of [0, 4, 10, 20, 28]) assert.equal(ctx.tapSq(at(7, 4, 0, d)), 4 * 9 + 7, "往下偏 " + d);
});
test("空格點偏一點照樣吸到合法落點；離太遠不吸", () => {
  setup();
  assert.equal(ctx.tapSq(at(6, 5, 25, 0)), 5 * 9 + 7, "空格 (6,5) 往右偏 25 單位，離 b4 35 單位：吸過去");
  assert.equal(ctx.tapSq(at(6, 4, 0, 0)), 4 * 9 + 6, "空格 (6,4) 正中間，離最近落點 60 以上：不吸");
  assert.equal(ctx.tapSq(at(6, 5, 0, 0)), 4 * 9 + 6 + 9, "空格 (6,5) 正中間，離 b4 60：不吸");
  assert.equal(ctx.tapSq(at(6, 5, 10, 25)), 5 * 9 + 6, "空格 (6,5) 偏 (10,25)，離 b4 約 56 單位（超過 0.7 格）：不吸");
});
test("點中合法落點、點自己的子照舊", () => {
  setup();
  assert.equal(ctx.tapSq(at(7, 5)), 5 * 9 + 7);
  ctx.lastBoard[9 * 9 + 4] = "K";
  assert.equal(ctx.tapSq(at(4, 9, 3, 3)), 9 * 9 + 4);
});
test("拖曳起手：已選了子、按在可以吃的格子上，不直接 onTap（留給放開時走 tapGo）", () => {
  const mv = cut('svg.addEventListener("pointermove"', "const endDrag=");
  const i = mv.indexOf("(lastO.targets||[]).includes(p0.sq)"), j = mv.indexOf("if(lastO.sel!==p0.sq)onTap(p0.sq)");
  assert.ok(i >= 0 && j > i, "可以吃的格子要在 onTap(p0.sq) 之前擋下");
  assert.match(mv.slice(mv.lastIndexOf("if(", i), j), /p0\.canDrag=false;return/);
});
