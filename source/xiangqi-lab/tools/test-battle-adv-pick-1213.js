/* 古戰場改版第 2 期「優勢判勝」中局候選篩選工具 tools/battle-adv-pick.js（規格「古戰場改版規格_4組_20261213」4.2、4.7）：
   不跑引擎，用假的評分函式測工具本身的判斷：
   ① 回合切片：第 20～30 回合輪紅＝走完 38～58 手、輪黑＝39～59 手，棋譜不夠長的切掉；試的順序從中間回合往外；
   ② 子力差：俥 9、炮 4.5、傌 4、仕相 2、兵 1，開局盤面 0，少一俥 −9；子力差超過上限不評分；
   ③ 評分換視角：輪黑時分數取負號、殺棋換算成 ±(30000−k)、沒有結果回 null；
   ④ 去重：同一盤只收一個、同 FEN 只收一次、同一對局（紅黑日期一樣）跨書只算一次；
   ⑤ 範圍過濾：−150～+150 含邊界，±151 篩掉，原因分紅優、黑優統計；
   ⑥ 改壞驗證：把換視角的負號拿掉，③ 的判斷要抓到。
   用法 node source/run-tests.js test-battle-adv-pick-1213.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const TOOL = path.join(__dirname, "battle-adv-pick.js");
const P = require(TOOL);
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "core.js"))) || path.join(__dirname, "..", "site");
const C = require(path.join(SITE, "core.js"));

/* 造一盤合法的棋：每手挑「不吃子、不將軍」的合法著法（照 seed 決定挑第幾個），走 n 手 */
function fakeGame(n, seed) {
  let b = C.parseFen(C.START), s = "r";
  const moves = [];
  for (let i = 0; i < n; i++) {
    const L = C.legal(b, s).filter(([f, t]) => !b[t] && !C.inCheck(C.make(b, f, t), s === "r" ? "b" : "r"));
    const [f, t] = L[(seed * 7 + i * 13) % L.length];
    moves.push([f, t]); b = C.make(b, f, t); s = s === "r" ? "b" : "r";
  }
  return moves;
}
const OPT = (o) => Object.assign({ from: 20, to: 30, side: "r", lo: -150, hi: 150, maxdiff: 3, tries: 4, bookNames: {} }, o || {});
const item = (id, moves, extra) => Object.assign({ id, board: null, lines: [{ id: 0, parent: null, start: 1, moves }] }, extra || {});

test("① 回合切片：輪紅取走完 2(r−1) 手、輪黑取 2r−1 手，棋譜不夠長的切掉；試的順序從第 25 回合往外", () => {
  assert.deepEqual(P.roundSlice(100, { from: 20, to: 30, side: "r" }).map((x) => x.ply), [38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58]);
  assert.deepEqual(P.roundSlice(100, { from: 20, to: 22, side: "b" }).map((x) => [x.round, x.ply, x.turn]), [[20, 39, "b"], [21, 41, "b"], [22, 43, "b"]]);
  assert.equal(P.roundSlice(100, { from: 20, to: 30, side: "both" }).length, 22);
  assert.deepEqual(P.roundSlice(45, { from: 20, to: 30, side: "r" }).map((x) => x.ply), [38, 40, 42, 44], "走完 45 手的棋，第 24 回合（44 手）之後就沒有了");
  assert.deepEqual(P.roundSlice(38, { from: 20, to: 30 }), [], "剛好 38 手：第 20 回合那個局面後面沒有棋了，不收");
  assert.deepEqual(P.tryOrder(P.roundSlice(100, {}), 20, 30).map((x) => x.round).slice(0, 5), [25, 24, 26, 23, 27]);
});

test("② 子力差：俥9 炮4.5 傌4 仕相2 兵1；子力差超過上限的局面不送評分", async () => {
  const st = C.parseFen(C.START);
  assert.deepEqual(P.material(st), { r: 2 * 9 + 2 * 4.5 + 2 * 4 + 4 * 2 + 5, b: 2 * 9 + 2 * 4.5 + 2 * 4 + 4 * 2 + 5 });
  assert.equal(P.matDiff(st), 0);
  const noR = st.slice(); noR[81] = null;   /* 紅左俥 */
  assert.equal(P.matDiff(noR), -9);
  const noC = st.slice(); noC[19] = null;   /* 黑砲 */
  assert.equal(P.matDiff(noC), 4.5);
  /* 工具實際判斷：上限設 −1（子力差 0 也超過）時，一盤棋每個局面都被擋、評分函式一次都沒被叫 */
  let calls = 0; const R = {};
  const c = await P.pickGame(item("g1", fakeGame(60, 1)), "bk", async () => { calls++; return { cp: 0 } }, OPT({ maxdiff: -1 }), R, new Set());
  assert.equal(c, null); assert.equal(calls, 0); assert.ok(R["子力差超過 -1"] >= 1, JSON.stringify(R));
});

test("③ 評分換成紅方視角：輪黑取負號、殺棋換算、沒有結果回 null", () => {
  assert.equal(P.toRed({ cp: 50 }, "r"), 50);
  assert.equal(P.toRed({ cp: 50 }, "b"), -50);
  assert.equal(P.toRed({ cp: -120 }, "b"), 120);
  assert.equal(P.toRed({ mate: 3 }, "r"), 29997);
  assert.equal(P.toRed({ mate: 3 }, "b"), -29997);
  assert.equal(P.toRed({ mate: -2 }, "r"), -29998);
  assert.equal(P.toRed(null, "r"), null);
  assert.equal(P.toRed({}, "r"), null);
});

test("④ 去重：同一盤只收一個、同 FEN 只收一次、同一對局跨書只算一次", async () => {
  const mv = fakeGame(60, 2), mv2 = fakeGame(60, 3);
  const o = OPT({ from: 25, to: 25 });   /* 只看第 25 回合一個局面，FEN 去重才看得清楚 */
  const books = [
    { book: "a", items: [item("a1", mv, { red: "甲", black: "乙", date: "1990-01-01" }), item("a2", mv), item("a3", mv2)] },
    { book: "b", items: [item("b1", mv2, { red: "甲", black: "乙", date: "1990.01.01" })] },   /* 跟 a1 同一對局（日期寫法不同） */
  ];
  const res = await P.run(books, async () => ({ cp: 10 }), o);
  assert.deepEqual(res.out.map((c) => c.src.id), ["a1", "a3"], "a2 跟 a1 局面一樣被擋、b1 跟 a1 同一對局被擋");
  assert.equal(res.R["同一個 FEN 已收"], 1);
  assert.equal(res.G.同一對局已收, 1);
  /* 同一盤只收一個：第 20～30 回合都合格，一盤還是只出一個，而且是中間的第 25 回合 */
  const one = await P.run([{ book: "a", items: [item("c1", fakeGame(70, 4))] }], async () => ({ cp: 0 }), OPT());
  assert.equal(one.out.length, 1); assert.equal(one.out[0].src.round, 25); assert.equal(one.out[0].src.ply, 48);
  const c = one.out[0], bd = C.parseFen(c.fen);
  assert.equal(c.turn, "r"); assert.equal(bd.length, 90); assert.equal(c.diff, P.matDiff(bd));
  assert.ok(Array.isArray(c.tags) && c.big && c.big.r && c.big.b);
});

test("⑤ 範圍過濾：−150～+150 含邊界；超出的照紅優、黑優分開統計，換下一個回合再試", async () => {
  assert.ok(P.inRange(150) && P.inRange(-150) && P.inRange(0));
  assert.ok(!P.inRange(151) && !P.inRange(-151) && !P.inRange(null));
  const seq = [{ cp: 151 }, { cp: -151 }, { mate: 5 }, { cp: -150 }];
  let i = 0; const R = {};
  const c = await P.pickGame(item("g5", fakeGame(70, 5)), "bk", async () => seq[i++], OPT(), R, new Set());
  assert.ok(c, "第 4 個局面 −150 在範圍內，要收"); assert.equal(c.cp, -150); assert.equal(i, 4);
  assert.equal(R["評分高於 +150（紅優）"], 1); assert.equal(R["評分低於 -150（黑優）"], 1); assert.equal(R["評出殺棋"], 1);
  /* 輪黑的局面：引擎說輪走方 +200（黑好）→ 紅方視角 −200，要算黑優篩掉 */
  const R2 = {}; let j = 0;
  const c2 = await P.pickGame(item("g6", fakeGame(70, 6)), "bk", async () => (j++ === 0 ? { cp: 200 } : { cp: 100 }), OPT({ side: "b" }), R2, new Set());
  assert.equal(R2["評分低於 -150（黑優）"], 1); assert.equal(c2.turn, "b"); assert.equal(c2.cp, -100);
  /* 試滿次數：每次都超出範圍，最多評 tries 次 */
  let k = 0; const R3 = {};
  const c3 = await P.pickGame(item("g7", fakeGame(70, 7)), "bk", async () => { k++; return { cp: 999 } }, OPT({ tries: 3 }), R3, new Set());
  assert.equal(c3, null); assert.equal(k, 3); assert.equal(R3["這盤試滿次數"], 1);
});

test("⑥ 改壞驗證：把換視角的負號拿掉（輪黑不取負），③ 的判斷要抓到", () => {
  const src = fs.readFileSync(TOOL, "utf8");
  const A = 'return turn === "b" ? -v : v;', B = "return v;";
  assert.ok(src.includes(A), "找不到要改壞的那一行");
  const bad = src.replace(A, B);
  console.log("改壞：" + A + " → " + B);
  const mod = { exports: {} };
  vm.runInNewContext(bad.replace(/^#!.*\n/, ""), { module: mod, exports: mod.exports, require, __dirname, process: { argv: [], exit() {} }, console });
  const X = mod.exports;
  assert.equal(P.toRed({ cp: 50 }, "b"), -50, "對照組：原版要對");
  assert.notEqual(X.toRed({ cp: 50 }, "b"), -50, "改壞版：輪黑沒取負號，③ 的斷言會失敗");
  assert.equal(X.toRed({ cp: 50 }, "r"), 50, "改壞只動到輪黑那一支");
});
