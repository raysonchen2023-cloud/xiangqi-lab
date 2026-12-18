// 12/18 W346（玩法盤查 PA041 的 B 半）說書人因果錄「做完一回棋力測驗」「猜完一盤大師著法」：
//   quizLog／guessLog 的 at 是開始那一刻（也當這一回的代號），昨天開始、今天按「繼續上次的測驗」做完，因果錄當成不是今天做的；跨凌晨 4 點做完同樣不算。
//   修法：03-home-quiz.js 做完時另記 end；07yzy-yinguo.js 照 end 判斷（舊紀錄沒有 end 照 at）。
//   A 半（每日同題凌晨 0～4 點解開跨因果錄換日）既有測試 test-w179-yinguo-1203 釘住那一行原文，另開計分規則 PR 處理。
// 驗法：原文取出 07yzy 的 ygDay、ygIsToday、YG_TASKS；03-home-quiz 的 saveLog／saveG 原文接上做完時記 end 的檢查。
// 用法：node source/run-tests.js test-yinguo-quiz-end-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const YG = rd("xiangqi-db/m/07yzy-yinguo.js"), QZ = rd("xiangqi-db/m/03-home-quiz.js");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };
const NOW = new Date(2026, 11, 18, 10, 0, 0).getTime();   // 照執行環境的當地時間：今天 10:00（CI 是 UTC，不能寫死臺灣時間）
const YEST = new Date(2026, 11, 17, 14, 0, 0).getTime();  // 昨天 14:00
function done(src, mem) {
  const g = { store: { get: (k, d) => (k in mem ? mem[k] : d) }, Date: class extends Date { static now() { return NOW } constructor(...a) { super(...(a.length ? a : [NOW])) } }, Quiz() {}, Guess() {} };
  vm.createContext(g);
  vm.runInContext(cut(src, "const ygPad=", "\n") + "\n" + cut(src, "function ygDay(", "\n") + "\n" + cut(src, "const ygIsToday=", "\n") + "\n" + cut(src, "const YG_TASKS=[", "\n/* ") + "\nthis.D=id=>YG_TASKS.find(x=>x.id===id).done();", g);
  return g.D;
}
test("昨天開始、今天做完的測驗（end 是今天）：算今天做完；猜著法同樣", () => {
  const D = done(YG, { quizLog: [{ at: YEST, end: NOW - 60000, part: 0, a: [[1, 1]] }], guessLog: [{ at: YEST, end: NOW - 60000, part: 0, tr: 5 }] });
  assert.equal(D("quiz"), true); assert.equal(D("guess"), true);
});
test("舊紀錄沒有 end 照開始時間；昨天做完的不算", () => {
  const D = done(YG, { quizLog: [{ at: YEST, part: 0, a: [[1, 1]] }, { at: YEST - 1000, end: YEST, part: 0, a: [[1, 1]] }], guessLog: [{ at: NOW - 1000, part: 0, tr: 2 }] });
  assert.equal(D("quiz"), false); assert.equal(D("guess"), true);
});
test("03-home-quiz：測驗、猜著法做完那一筆記 end，沒做完的不記", () => {
  assert.equal(QZ.split("e={at:sid,...(final?{end:Date.now()}:{}),").length, 2, "測驗 saveLog 做完記 end");
  assert.equal(QZ.split("part:final?0:1,...(final?{end:Date.now()}:{}),gid:it.id,").length, 2, "猜著法 saveG 做完記 end");
  const e = f => vm.runInNewContext("({at:1,...(final?{end:Date.now()}:{}),part:final?0:1})", { final: f, Date: { now: () => 9 } });
  assert.equal(e(true).end, 9); assert.equal("end" in e(false), false);
});
test("改壞驗證：因果錄改回照開始時間，昨天開始今天做完的測驗不算", () => {
  const NEWQ = "ygIsToday(e.end||e.at))},   /* PA041";
  assert.equal(YG.split(NEWQ).length, 2, "改後的寫法要找得到");
  const D = done(YG.replace(NEWQ, "ygIsToday(e.at))},   /* PA041"), { quizLog: [{ at: YEST, end: NOW - 60000, part: 0, a: [[1, 1]] }] });
  console.log("  改壞後昨天開始今天做完的測驗＝" + D("quiz")); assert.equal(D("quiz"), false);
});
