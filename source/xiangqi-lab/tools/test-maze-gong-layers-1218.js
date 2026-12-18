// 12/18 W346（玩法盤查 PA054、PA100）地底迷宮的掌門提示花門派貢獻：
//   PA054：只讀「這一層」存檔裡的貢獻；第一層存了 5 點、到第二層第二次提示就被擋，寫「你有 0 點」。
//     修法：07z9m-maze.js jhMzMerit／jhMzUseHint 照這一派各層加總（跟門內頁 rkBal 同一筆帳），先扣這一層、再扣別層、最後扣這一趟撿到的。
//   PA100：被暗匪拖回入口時，最後撿到的那件一律丟回箱子；那一點已經換了提示也照丟，再撿又能換一次，累計貢獻每輪虛增 1。
//     修法：jhMzCaughtBack 只把袋裡還有的丟回箱子。
// 驗法：原文取出 07z9m-maze.js 的帳務函式，用兩層的假設定跑。
// 用法：node source/run-tests.js test-maze-gong-layers-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07z9m-maze.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };
const PART = src => [
  cut(src, "const jhMzLv=", "\n"),
  cut(src, "function jhMzCaughtBack(", "\n"),
  cut(src, "function jhMzGet(", "\nfunction jhMzSave(")
].join("\n");
const L1 = { sid: "central", key: "jhMaze", rew: [{ k: "gong" }] }, L2 = { sid: "central", key: "jhMaze2", rew: [{ k: "gong" }] };
function load(src, mem) {
  const g = { store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    JH_MZ_LV: { central: L1 }, rkLayers: () => [L1, L2], jhMzReset() {} };
  vm.createContext(g); vm.runInContext(PART(src || SRC) + "\nthis.M=jhMzMerit;this.U=jhMzUseHint;this.B=jhMzCaughtBack;", g); return g;
}
const trip = lv => ({ lv, bag: {}, got: [], chests: new Set(), fails: {}, hintUsed: true });
test("PA054：第一層存了 5 點，在第二層：提示看得到 5 點、扣的是第一層", () => {
  const mem = { jhMaze: { gong: 5 } }, g = load(null, mem), S = trip(L2);
  assert.equal(g.M(S), 5);
  const r = g.U(S); assert.equal(r.ok, true); assert.equal(r.cost, 1);
  assert.equal(mem.jhMaze.gong, 4); assert.equal(g.M(S), 4);
});
test("PA054：先扣這一層的、這一層沒有再扣別層；都沒有才扣這一趟撿到的；全部 0 點就擋", () => {
  const mem = { jhMaze: { gong: 1 }, jhMaze2: { gong: 1 } }, g = load(null, mem), S = trip(L2);
  g.U(S); assert.equal(mem.jhMaze2.gong, 0); assert.equal(mem.jhMaze.gong, 1);
  g.U(S); assert.equal(mem.jhMaze.gong, 0);
  S.bag.gong = 1; g.U(S); assert.equal(S.bag.gong, 0);
  const r = g.U(S); assert.equal(r.ok, false); assert.equal(r.have, 0);
});
test("PA100：撿到 1 點、換了提示、被拖回入口：不丟回箱子，之後沒有貢獻就不能再換", () => {
  const mem = {}, g = load(null, mem), S = trip(L1);
  S.got.push({ r: "gong", k: "c1" }); S.bag.gong = 1;
  assert.equal(g.U(S).ok, true); assert.equal(S.bag.gong, 0);
  assert.equal(g.B(S), ""); assert.equal(S.chests.has("c1"), false);
  assert.equal(g.U(S).ok, false);
});
test("PA100 對照：袋裡還有的那件照舊丟回箱子", () => {
  const g = load(null, {}), S = trip(L1);
  S.got.push({ r: "gong", k: "c1" }); S.bag.gong = 1;
  assert.equal(g.B(S), "gong"); assert.equal(S.bag.gong, 0); assert.equal(S.chests.has("c1"), true);
});
test("改壞驗證：換回原本的寫法，第二層看不到第一層的 5 點；換過提示的那點又回到箱子", () => {
  const OLD_M = 'function jhMzMerit(S){const has=S.lv.rew.some(r=>r.k==="gong");return has?jhMzGet(S.lv).gong+(S.bag.gong||0):0}';
  const OLD_B = 'let lost="";const g=S.got&&S.got.pop();if(g){S.bag[g.r]=Math.max(0,(S.bag[g.r]||0)-1);S.chests.add(g.k);lost=g.r}jhMzReset(S,false);return lost}';
  const NEW_B = /let lost="";const g=S\.got&&S\.got\.pop\(\);if\(g&&\(S\.bag\[g\.r\]\|\|0\)>0\)\{[^}]*\}jhMzReset\(S,false\);return lost\}/;
  const NEW_M = /function jhMzMerit\(S\)\{[^\n]*\n/;
  assert.ok(NEW_B.test(SRC) && NEW_M.test(SRC), "改後的寫法要找得到");
  const bad = SRC.replace(NEW_M, OLD_M + "\n").replace(NEW_B, OLD_B);
  const g = load(bad, { jhMaze: { gong: 5 } }), S = trip(L2);
  console.log("  改壞後第二層看到的貢獻＝" + g.M(S)); assert.equal(g.M(S), 0);
  const S2 = trip(L1); S2.got.push({ r: "gong", k: "c1" }); S2.bag.gong = 1; S2.hintUsed = true;
  const h = load(bad, {}); h.U(S2); h.B(S2);
  console.log("  改壞後換過提示的那點回到箱子＝" + S2.chests.has("c1")); assert.equal(S2.chests.has("c1"), true);
});
