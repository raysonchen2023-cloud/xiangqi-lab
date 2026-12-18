// 12/18 W346（玩法盤查 PA080）石桌往事 goal＝draw 的對局（第一集第 34 回第 2 步「下滿 80 步算和」、第二集第 29 回第 1 步「下滿 100 步」）：
//   lvWatch 只對 survive 下滿步數就讓你過關；draw 要一直下到真的分出勝負，結束時再照步數算，過關還多記一次失誤。
//   修法：07-legend.js lvWatch——draw 跟 survive 一樣，下滿就記這一步過關（R.k＋1、ret）、清掉 jPending，吐司寫「算和棋過關」；07i18n 補英文。
// 驗法：vm 跑 07-legend.js 原文的 lvPlayOf、lvWatch，store、jRunGet／jRunSet、吐司用假的記下。
// 用法：node source/run-tests.js test-lv-draw-limit-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const LEG = rd("xiangqi-db/m/07-legend.js"), I18 = rd("xiangqi-db/m/07i18n.js");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };
function run(src, goal, n) {
  const mem = { jPending: { id: "L1", game: "G1", lvp: { goal, limit: 80, timer: 0 } } }, runs = { L1: { k: 1 } }, toasts = [];
  const c = { store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v } }, jRunGet: id => runs[id], jRunSet: R => { runs.L1 = R }, toast: t => toasts.push(t), setTimeout() {}, location: { hash: "#/journey/play" }, navKey: h => h.slice(1), goUp() {} };
  vm.createContext(c);
  vm.runInContext(cut(src, "function lvPlayOf(", "\n") + "\nlet LV_INC=null,LV_KEY=null;\n" + cut(src, "function lvWatch(", "\n  if(!L.timer)return;") + "}", c);
  const moves = Array.from({ length: n * 2 }, (_, i) => ({ by: i % 2 ? "b" : "r" }));
  c.lvWatch({ id: "G1", human: "r", moves, result: null, turn: "r" }, {});
  return { k: runs.L1.k, ret: !!runs.L1.ret, pend: mem.jPending, toasts };
}
test("goal＝draw 下滿 80 步：記這一步過關、清掉 jPending、吐司寫算和棋過關", () => {
  const r = run(LEG, "draw", 80);
  assert.equal(r.k, 2); assert.equal(r.ret, true); assert.equal(r.pend, null);
  assert.deepEqual(r.toasts, ["🤝 下滿 80 步，算和棋過關！回到關卡繼續"]);
});
test("還沒下滿不動；survive 照舊", () => {
  const a = run(LEG, "draw", 79); assert.equal(a.k, 1); assert.ok(a.pend);
  const b = run(LEG, "survive", 80); assert.equal(b.k, 2); assert.deepEqual(b.toasts, ["🎉 撐過 80 步了！回到關卡繼續"]);
});
test("英文：兩句吐司都有句型", () => {
  const c = { I18N_PAT: [] }; vm.createContext(c);
  vm.runInContext(cut(I18, "/* 12/18 W346（PA080）", "/* #I18N-PURE-END */"), c);
  const tr = s => { for (const [re, f] of c.I18N_PAT) { const m = re.exec(s); if (m) return f(m) } return null };
  assert.match(tr("🤝 下滿 80 步，算和棋過關！回到關卡繼續"), /80 moves played/);
  assert.match(tr("🎉 撐過 25 步了！回到關卡繼續"), /held out for 25 moves/);
});
test("改壞驗證：lvWatch 改回只認 survive，draw 下滿 80 步也不過關", () => {
  const NEW = '  if((L.goal==="survive"||L.goal==="draw")&&L.limit&&n>=L.limit){';
  assert.equal(LEG.split(NEW).length, 2, "改後的寫法要剛好一處");
  const r = run(LEG.replace(NEW, '  if(L.goal==="survive"&&L.limit&&n>=L.limit){'), "draw", 80);
  console.log("  改壞後 draw 下滿 80 步：過關次數 " + r.k + "、jPending " + (r.pend ? "還在" : "清掉")); assert.equal(r.k, 1);
});
