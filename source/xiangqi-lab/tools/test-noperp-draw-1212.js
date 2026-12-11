// 12/12 玩法盤查 PA018：石桌往事第四回「當場拆穿」、第三十回「碼頭老規矩」是 noPerpetual 的關（goal:"draw"，說明寫「一方將個不停、另一方躲個不停，就算和」）。
// 原本 src/local.js playApply 碰到長將／長捉判決就整個丟掉（r=null），之後每手都是重複局面，60 回合限著也輪不到，棋局永遠不結束、玩家過不了關。
// 改成：noPerp 的關碰到長將／長捉／長打的判決，改判和。
// 驗：①從 local.js 切出 playApply 判終局那一行，用 core.js 實際把第四回的長將循環走到第三次，判和 ②一般關照舊判長將負 ③不是循環的終局（將死）不受影響 ④改壞驗證
// 用法：node source/run-tests.js test-noperp-draw-1212.js
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "src", "local.js"), "utf8").replace(/\r\n/g, "\n");
const C = require("../site/core.js");
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的目標要剛好出現一次：" + a.slice(0, 50)); return s.replace(a, () => b) };

/* 切出「let r=judgeState(P);if(r&&P.noPerp…」到「if(!r&&tdE」之前，接上 core 的 judgeState 實跑 */
function verdict(src, P) {
  const a = src.indexOf("let r=judgeState(P);if(r&&P.noPerp"), b = src.indexOf("if(!r&&tdE&&tdE.end)", a);
  assert.ok(a > 0 && b > a, "找不到 playApply 判終局那一行");
  return vm.runInNewContext(src.slice(a, b) + "\nr", { P, judgeState: C.judgeState });
}
/* 第四回的局面：紅傌 b8、c6 來回將軍，黑將 d7、d8 來回躲 */
function perpetual(noPerp) {
  const P = { start: "8R/4a4/3kba3/N8/9/9/9/r8/3p1p3/4K4", startTurn: "r", moves: [] };
  if (noPerp) P.noPerp = true;
  C.stateRebuild(P);
  const seq = ["a6b8", "d7d8", "b8c6", "d8d7", "c6b8", "d7d8", "b8c6", "d8d7", "c6b8"];   /* 紅傌每步都將軍，黑將 d7、d8 來回躲 */
  for (let i = 0; i < seq.length; i++) {
    const m = seq[i], f = C.parseSq(m.slice(0, 2)), t = C.parseSq(m.slice(2));
    assert.ok(C.legal(P.board, P.turn).some(([x, y]) => x === f && y === t), "第 " + (i + 1) + " 手 " + m + " 要合法");
    C.stateApply(P, f, t);
    const r = C.judgeState(P); if (r) return { P, n: i + 1 };
  }
  return { P, n: 0 };
}
function chk(src) {
  const A = perpetual(true), r = verdict(src, A.P);
  assert.ok(A.n > 0, "core 要在循環第三次判出長將");
  assert.ok(r, "noPerp 的關：循環第三次要結束，不能丟掉裁決");
  assert.equal(r.w, null, "noPerp 的關：長將循環判和");
  assert.match(r.why, /和/);
  const B = perpetual(false), r2 = verdict(src, B.P);
  assert.equal(r2.w, "b", "一般關：照舊判紅方長將負");
  assert.match(r2.why, /長將/);
  /* 將死不是循環：noPerp 照舊判勝負 */
  const M = { start: "3k5/4R4/3R5/9/9/9/9/9/9/4K4", startTurn: "r", moves: [], noPerp: true }; C.stateRebuild(M);
  C.stateApply(M, C.parseSq("d7"), C.parseSq("d8"));
  const r3 = verdict(src, M);
  assert.ok(r3 && r3.w === "r", "noPerp 的關被將死照舊判負：" + JSON.stringify(r3));
}
test("〔行為〕石桌往事 noPerp 的關：長將循環第三次判和；一般關照舊判負；將死不受影響", () => chk(SRC));
test("〔行為〕改壞驗證：換回丟掉裁決（r=null）要被抓到", () => {
  const bad = SRC.replace(/r=\{w:null,why:"同一局面出現三次，照這關的老規矩算和"\};/, "r=null;");
  assert.notEqual(bad, SRC, "改壞要真的套上");
  assert.throws(() => chk(bad), /不能丟掉裁決/);
});
