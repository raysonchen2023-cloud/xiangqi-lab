// W71e ②④⑤（#97 審查低-1、低-3、低-4，12/03 iMac Claude 1）：中炮門地底迷宮（m/07z9m-maze.js）
//   ② 每個箱子記住給過哪一種：被暗匪丟回原箱後再開，拿到的一定是同一種；先去開別的箱子，拿到的是還沒給過的那種；三種總數不變
//   ④ 整合：起點用 jhMzStep 一步一步走到糧袋前（8,8）→ 跳上踏板 → 跳回來 → 走到石門下 → 碰石門＝door（開殘局）
//   ⑤ 暗匪暈倒被推開＝直接放到新位置（fx、fy 跟著改），不會用 2 格的等速滑過中間的格子
// 用法：node source/run-tests.js test-w71e-maze-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07z9m-maze.js"), "utf8");
function load() {
  const mem = {};
  const c = {
    store: { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } },
    jhL: (zh) => zh, esc: (s) => String(s), addXP: () => {}, xqFlag: () => true,
    Math, JSON, Set, Map, Number, String, Array, Object, Float32Array,
  };
  Object.defineProperty(c, "location", { get: () => ({ hash: "#/jianghu/maze" }) });
  vm.createContext(c); vm.runInContext(SRC + ";this.JH_MZ_MAP=JH_MZ_MAP;this.JH_MZ_SPD=JH_MZ_SPD;", c);
  return c;
}
const at = (S, x, y) => { S.player.x = x; S.player.y = y; S.player.fx = x; S.player.fy = y };
const calm = (S) => { for (const G of S.guards) G.stun = 999 };
const chestsOf = (c) => { const o = []; c.JH_MZ_MAP.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === "C") o.push([x, y]) })); return o };
/* 從箱子旁邊一格走進去開箱：找一個不是牆的鄰格站上去，往箱子走一步 */
const openChest = (c, S, [x, y]) => {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy; if (c.JH_MZ_MAP[ny] && ".@".includes(c.JH_MZ_MAP[ny][nx])) { at(S, nx, ny); return c.jhMzStep(S, -dx, -dy) }
  }
  throw new Error("箱子旁邊沒有空地 " + x + "," + y);
};

test("② 丟回原箱再開＝同一種；先開別的箱子＝還沒給過的那種；三種各一、總數不變", () => {
  const c = load(), CH = chestsOf(c); assert.equal(CH.length, 3);
  const S = c.jhMzNew(); calm(S);
  const r1 = openChest(c, S, CH[0]).chest, r2 = openChest(c, S, CH[1]).chest;
  assert.notEqual(r1, r2);
  assert.equal(c.jhMzCaughtBack(S), r2, "最後撿到的被丟回去");
  const r3 = openChest(c, S, CH[2]).chest;
  assert.ok(r3 !== r1 && r3 !== r2, "先開別的箱子，拿到的是還沒給過的那一種（不是被扣的 " + r2 + "）");
  const again = openChest(c, S, CH[1]).chest;
  assert.equal(again, r2, "回原箱拿到的還是同一種");
  for (const k of Object.keys(S.bag)) assert.equal(S.bag[k], 1, k + " 剛好一個");
});

test("② 沒被扣過時照開箱順序給（跟原本一樣）；換一輪（jhMzNew）重新記", () => {
  const c = load(), CH = chestsOf(c), RW = JSON.parse(JSON.stringify(vm.runInContext("JH_MZ_REW", c).map((r) => r.k)));   /* vm 裡的陣列是另一個 realm，轉成本地陣列再比 */
  for (const order of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) {
    const S = c.jhMzNew(); calm(S);
    assert.deepEqual(order.map((i) => openChest(c, S, CH[i]).chest), RW, "第幾個開就給第幾種：" + order.join(""));
  }
});

test("④ 整合：起點一步一步走到糧袋前 → 跳上踏板 → 跳回來 → 走到石門下 → 碰石門開殘局", () => {
  const c = load(), S = c.jhMzNew(); calm(S);
  for (let i = 0; i < S.W * S.H; i++) S.seen.add(i);
  const walk = (tx, ty) => {
    const p = c.jhMzPath(S, tx, ty); assert.ok(p, "走得到 " + tx + "," + ty);
    for (const [x, y] of p) { const r = c.jhMzStep(S, x - S.player.x, y - S.player.y); assert.equal(r.ev, "move", "一路照常走：" + JSON.stringify(r)) }
    assert.deepEqual([S.player.x, S.player.y], [tx, ty]);
  };
  walk(8, 8);
  const j = c.jhMzStep(S, 0, 1); assert.equal(j.ev, "jump"); assert.ok(S.plate, "踩到踏板");
  assert.equal(c.jhMzStep(S, 0, -1).ev, "jump"); assert.deepEqual([S.player.x, S.player.y], [8, 8]);
  walk(6, 5);
  assert.equal(c.jhMzStep(S, 0, -1).ev, "door", "踩過踏板，碰石門＝開殘局");
});

test("⑤ 暗匪暈倒被推開：位置和畫面座標（fx、fy）一起直接放到，下一幀不會滑過中間的格子", () => {
  const c = load(), S = c.jhMzNew(), G = S.guard;
  for (const [gx, gy, dx, dy] of [[G.x, G.y, G.dx, G.dy], [2, S.H - 3, 0, 1], [S.W - 3, 5, 1, 0]]) {
    Object.assign(G, { x: gx, y: gy, dx, dy, fx: gx, fy: gy, stun: 0 }); at(S, gx, gy); S.caughtBy = G;
    c.jhMzSolved(S, "trap"); assert.equal(G.stun, 4, "解開陷阱暗匪暈倒");
    assert.ok(G.x !== gx || G.y !== gy, "有被推開");
    assert.deepEqual([G.fx, G.fy], [G.x, G.y], "畫面座標直接放到新位置（" + gx + "," + gy + "→" + G.x + "," + G.y + "）");
    assert.equal(c.jhMzGlide(G, G.x, G.y, 0.016), false, "下一幀不用再滑");
  }
});
