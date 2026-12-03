// W86b 反宮馬「活字排局陣」同一輪三題要有差別、W86c 仕角炮「當鋪算兌子」題庫不再有帳差不到 1 分的題。
//   vm 跑真的 07z9g、07z9e 與倉庫的課程資料；引擎紀錄由 shijiao-build.js --engine 產生，CI 不跑引擎。
// 用法：node --test xiangqi-lab/tools/test-w86-bank-rounds-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const rd = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const D = JSON.parse(rd("xiangqi-lab/site/data/opening-school/palace_horse.json"));
const run = (src, names) => { const c = { window: { XQCore: C }, document: undefined, store: { get: () => null, set() {} } }; vm.createContext(c); vm.runInContext(src + ";this.R={" + names + "}", c); return c.R };
const FG = rd("xiangqi-db/m/07z9g-fanggong.js"), J = (x) => JSON.parse(JSON.stringify(x));
const DAYS = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 11, 1) + i * 864e5).toISOString().slice(0, 10));
/* 一年裡各難度有幾天：要玩家排的步有重複、三題前 4 步全部一樣、整題有重複 */
function count(src) {
  const R = run(src, "JH_FG_LV,jhFgLines,jhFgRound"), L = J(R.jhFgLines(D)), o = {};
  for (const lv of R.JH_FG_LV) {
    const c = { ans: 0, head: 0, seq: 0 };
    for (const d of DAYS) {
      const Q = J(R.jhFgRound(L, lv, d)), n = (f) => new Set(Q.map(f)).size;
      assert.equal(Q.length, 3, lv.k + " " + d);
      if (n((q) => q.slots.map((i) => q.seq[i]).join(" ")) < 3) c.ans++;
      if (n((q) => q.seq.slice(0, 4).join(" ")) < 2) c.head++;
      if (n((q) => q.seq.join(" ")) < 3) c.seq++;
    }
    o[lv.k] = c;
  }
  return o;
}
test("W86b：一年每天每一級，三題要玩家排的步互不相同、三題前 4 步不會全部一樣、整題不重複", () => {
  assert.deepEqual(count(FG), { easy: { ans: 0, head: 0, seq: 0 }, mid: { ans: 0, head: 0, seq: 0 }, hard: { ans: 0, head: 0, seq: 0 } });
});
test("W86b 改壞驗證：拿掉 jhFgFar 那一層，初級就會出現要排的步重複、三題前 4 步全部一樣", () => {
  const bad = FG.replace("jhFgFar(jhFgPool(lines,L.n,avoid),L,avoid)", "jhFgPool(lines,L.n,avoid)");
  assert.notEqual(bad, FG);
  const c = count(bad);
  assert.ok(c.easy.ans > 0 && c.easy.head > 0, JSON.stringify(c.easy));
});
test("W86b：初級 10 種題一年裡每種都出得到（沒有為了不重複把題目餓死）", () => {
  const R = run(FG, "JH_FG_LV,jhFgLines,jhFgRound"), L = J(R.jhFgLines(D)), seen = new Set();
  for (const d of DAYS) for (const q of J(R.jhFgRound(L, R.JH_FG_LV[0], d))) seen.add(q.seq.join(" "));
  assert.equal(seen.size, new Set(L.filter((l) => l.length >= 6).map((l) => l.slice(0, 6).join(" "))).size);
});
test("W86b：候選很少時照樣出得了題，不會卡死或出空", () => {
  const R = run(FG, "JH_FG_LV,jhFgRound"), one = ["h2e2", "b9c7", "h0g2", "h7f7", "i0h0", "h9g7"], two = [...one.slice(0, 5), "g6g5"];
  assert.equal(R.jhFgRound([one], R.JH_FG_LV[0], "2026-12-02").length, 3);
  const Q = J(R.jhFgRound([one, two], R.JH_FG_LV[0], "2026-12-02"));
  assert.equal(Q.length, 3);
  assert.equal(new Set(Q.map((q) => q.seq.join(" "))).size, 2);
});
test("W86c：題庫 60 題的兌換帳淨得失都至少 1 分，而且都有引擎紀錄；原 s57（gm6960@46）不在", () => {
  const { JH_SJ_Q } = run(rd("xiangqi-db/m/07z9e-shijiao.js"), "JH_SJ_Q"), E = JSON.parse(rd("xiangqi-lab/tools/shijiao-engine.json"));
  assert.equal(JH_SJ_Q.length, 60);
  for (const q of JH_SJ_Q) {
    assert.ok(Math.abs(q.v) >= 1, q.id + " 只差 " + q.v + " 分");
    assert.ok(E[q.fen.replace(/ - - 0 1$/, "") + "|" + q.t], q.id + " 沒有引擎紀錄");
    assert.notEqual(q.src, "gm6960@46");
  }
});
