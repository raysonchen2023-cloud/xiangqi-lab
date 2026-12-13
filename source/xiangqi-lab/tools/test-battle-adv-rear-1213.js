/* 古戰場改版第 2 期（12/13 規格「古戰場改版規格_4組_20261213」4.2、4.3；開發者選單：+600 連兩次、先寫程式資料等發布）：優勢判勝（adv）、殿後防守戰（rear）的判定純函式。
   用真的 07g-battle.js 切出「第 2 期判定」那一段在 vm 跑，評分序列用假的（不跑引擎）：
   ① 優勢判勝：+590／+610 交錯不算、連兩次 +610 算；評不出來（null）跳過不打斷；用的步數 ≤N/2 完勝、否則小勝；mate>0 完勝；走滿 N 步最後 +199 沒拿下、+200 慘勝；被將死沒拿下；
   ② 殿後：護送子跟著著法走、被吃即敗；走到目標格突圍成功；+300 連兩次反擊成功；撐滿照最後評分給勝級（−200、−600 邊界）；
   ③ 分數換玩家視角；照航行難度取步數；④ 改壞驗證：「連兩次」改成一次就算，①那一項要抓到。
   用法 node source/run-tests.js test-battle-adv-rear-1213.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07g-battle.js"), "utf8").replace(/\r\n/g, "\n");
const A = "/* ---------- 古戰場改版第 2 期", Z = "/* ---------- 第 2 期判定到這裡";
const cut = (s) => { const i = s.indexOf(A), j = s.indexOf(Z, i); assert.ok(i >= 0 && j > i, "找不到第 2 期判定那一段"); return s.slice(i, j) };
const load = (src) => { const x = vm.createContext({}); vm.runInContext(cut(src) + ";this.F={BTG2_CFG,btg2Pick,btg2New,btg2Track,btg2RearGrade,btg2Feed,btg2Due,btg2Pov}", x); return x.F };
const F = load(SRC);
/* 照對局的順序跑：玩家走一步 → 電腦走一步 → 評一次分 */
function play(F, S, cps) { for (const v of cps) { if (S.end) break; F.btg2Feed(S, { t: "move", mine: true, f: 100, to: 101 }); F.btg2Feed(S, { t: "move", mine: false, f: 102, to: 103 }); F.btg2Feed(S, { t: "eval", ...(v && typeof v === "object" ? v : { cp: v }) }) } return S }
const advRout = (F) => { const S = play(F, F.btg2New("adv", 1), [590, 610, 590, 610, 610]); return [S.end, S.g, S.why, S.n] };

test("優勢判勝：+600 要連兩次；+590／+610 交錯不算；null 跳過不打斷", () => {
  assert.deepEqual(advRout(F), ["win", 3, "rout", 5]);
  const S = play(F, F.btg2New("adv", 1), [610, null, 620]); assert.equal(S.end, "win", "中間評不出來不打斷連兩次"); assert.equal(S.n, 3);
  const T = play(F, F.btg2New("adv", 1), [610, 100, 610]); assert.equal(T.end, null, "中間掉下來就重算");
});
test("優勢判勝：步數 ≤N/2 完勝，超過小勝；mate>0 直接完勝；對方被將死完勝", () => {
  const S = F.btg2New("adv", 5); assert.equal(S.N, 16);
  play(F, S, [0, 0, 0, 0, 0, 0, 0, 600, 600]); assert.deepEqual([S.end, S.g, S.n], ["win", 2, 9], "第 9 步才潰退＞16/2＝8 → 小勝");
  const T = play(F, F.btg2New("adv", 5), [0, 0, 0, 0, 0, 0, 600, 600]); assert.deepEqual([T.end, T.g], ["win", 3], "第 8 步潰退＝N/2 → 完勝");
  const U = play(F, F.btg2New("adv", 1), [100, { mate: 3 }]); assert.deepEqual([U.end, U.g, U.why], ["win", 3, "mate"]);
  const V = play(F, F.btg2New("adv", 1), [{ mate: -2 }]); assert.equal(V.end, null, "對方有殺不算玩家贏");
  const W = F.btg2Feed(F.btg2New("adv", 1), { t: "oppMated" }); assert.deepEqual([W.end, W.g], ["win", 3]);
});
test("優勢判勝：走滿 N 步，最後 +200 慘勝、+199 沒拿下；被將死沒拿下", () => {
  const N = F.btg2New("adv", 1).N; assert.equal(N, 24);
  const a = play(F, F.btg2New("adv", 1), Array(N).fill(0).map((_, i) => i === N - 1 ? 200 : 50)); assert.deepEqual([a.end, a.g, a.why], ["win", 1, "hold"]);
  const b = play(F, F.btg2New("adv", 1), Array(N).fill(0).map((_, i) => i === N - 1 ? 199 : 50)); assert.deepEqual([b.end, b.g, b.why], ["lose", 0, "stalemate"]);
  const c = play(F, F.btg2New("adv", 1), Array(N).fill(0).map((_, i) => i === N - 1 ? null : 300)); assert.deepEqual([c.end, c.g], ["win", 1], "最後一次評不出來用前一次");
  const d = F.btg2Feed(F.btg2New("adv", 1), { t: "mated" }); assert.deepEqual([d.end, d.g], ["lose", 0]);
});
test("殿後：護送子跟著走、被吃即敗；走到目標格突圍", () => {
  assert.equal(F.btg2Track(40, 40, 49), 49); assert.equal(F.btg2Track(40, 30, 40), -1); assert.equal(F.btg2Track(40, 1, 2), 40); assert.equal(F.btg2Track(-1, -1, 5), -1);
  const S = F.btg2New("rear", 1, { guard: 40, goal: 58 });
  F.btg2Feed(S, { t: "move", mine: true, f: 40, to: 49 }); assert.equal(S.guard, 49); F.btg2Feed(S, { t: "move", mine: false, f: 80, to: 49 }); assert.deepEqual([S.end, S.why], ["lose", "guard"]);
  const T = F.btg2New("rear", 1, { guard: 40, goal: 58 }); F.btg2Feed(T, { t: "eval", cp: -300 });
  F.btg2Feed(T, { t: "move", mine: true, f: 40, to: 58 }); assert.deepEqual([T.end, T.g, T.why], ["win", 2, "breakout"], "突圍時照最後評分 −300 → 小勝");
  const U = F.btg2New("rear", 1, { guard: 40 }); F.btg2Feed(U, { t: "move", mine: true, f: 3, to: 4 }); F.btg2Feed(U, { t: "move", mine: false, f: 9, to: 4 }); assert.equal(U.end, null, "殿後可以丟其他子");
});
test("殿後：+300 連兩次反擊成功；撐滿照最後評分給勝級（−200／−600 邊界）", () => {
  const S = play(F, F.btg2New("rear", 3), [-500, 300, 310]); assert.deepEqual([S.end, S.g, S.why], ["win", 3, "counter"]);
  const R = (cp) => { const N = F.btg2New("rear", 1).N; return play(F, F.btg2New("rear", 1), Array(N).fill(-400).map((v, i) => i === N - 1 ? cp : v)) };
  assert.equal(F.btg2New("rear", 1).N, 8); assert.equal(F.btg2New("rear", 5).N, 16);
  assert.deepEqual([R(-200).end, R(-200).g, R(-200).why], ["win", 3, "held"]); assert.equal(R(-201).g, 2); assert.equal(R(-600).g, 2); assert.equal(R(-601).g, 1);
  const T = F.btg2Feed(F.btg2New("rear", 1), { t: "mated" }); assert.deepEqual([T.end, T.why], ["lose", "mated"]);
});
test("分數換玩家視角；照難度取步數；太短的陣列取最後一個", () => {
  assert.equal(F.btg2Pov(120, "r", "r"), 120); assert.equal(F.btg2Pov(120, "r", "b"), -120); assert.equal(F.btg2Pov(null, "r", "r"), null);
  assert.deepEqual(JSON.parse(JSON.stringify(F.btg2Pov({ cp: 50, mate: 3 }, "b", "r"))), { cp: -50, mate: -3 });
  assert.equal(F.btg2Pick([1, 2, 3], 9), 3); assert.equal(F.btg2Pick([1, 2, 3], 0), 1); assert.equal(F.btg2Pick(7, 3), 7);
  const S = F.btg2New("adv", 2, { n: 30 }); assert.equal(S.N, 30, "卡片自己給步數就照卡片");
});
test("改壞驗證：「連兩次」改成一次就算，+590／+610 交錯那一項要抓到", () => {
  const bad = SRC.replace("S.streak>=C.streak)return fin(\"win\",S.n<=S.N/2?3:2,\"rout\")", "S.streak>=1)return fin(\"win\",S.n<=S.N/2?3:2,\"rout\")");
  assert.notEqual(bad, SRC, "改壞要真的套上");
  const G = load(bad); assert.notDeepEqual(advRout(G), advRout(F), "改壞後判定要不同"); assert.equal(advRout(G)[3], 2, "改壞版第 2 步就判贏");
});
