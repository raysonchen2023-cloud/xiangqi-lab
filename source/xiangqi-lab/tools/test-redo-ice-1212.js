// 12/12 開發者手機截圖圈出「錯棋重練」冬天池面四道灰白折線（原本畫的冰裂紋，看起來像亂畫的線）。
// 改成：冬天只畫淡霜色和兩片柔和反光（漸層橢圓），不畫任何線條；春夏秋不變。
// 驗：①從 07y8 切出 rd2Season，把月份分別設成 1、12、4、7、10 實跑 ②冬天沒有 <path>、沒有 stroke ③其他季節照舊有東西 ④改壞驗證
// 用法：node source/run-tests.js test-redo-ice-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const RD = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07y8-redomap.js"), "utf8").replace(/\r\n/g, "\n");
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的目標要剛好出現一次：" + a.slice(0, 50)); return s.replace(a, () => b) };
function season(src, month) {
  const a = src.indexOf("function rd2Season(){"), b = src.indexOf("\n/* 離下次複習", a); assert.ok(a >= 0 && b > a, "找不到 rd2Season");
  class D extends Date { constructor(...x) { super(...(x.length ? x : [2026, month - 1, 15])) } }
  const ctx = vm.createContext({ Date: D }); vm.runInContext(src.slice(a, b), ctx); return ctx.rd2Season();
}
function chk(src) {
  for (const m of [12, 1, 2]) {
    const s = season(src, m);
    assert.ok(s.includes("rgba(235,242,248,.35)"), m + " 月要有淡霜色");
    assert.ok(!/<path/.test(s), m + " 月冬天池面不能畫線條（<path>）");
    assert.ok(!/stroke=/.test(s), m + " 月冬天池面不能有描邊");
  }
  for (const [m, k] of [[4, "#7da35a"], [7, "#5f8f4e"], [10, "#7a5a32"]]) assert.ok(season(src, m).includes(k), m + " 月的季節圖要照舊");
}
test("冬天池面不畫冰裂折線，其他季節照舊", () => chk(RD));
test("改壞驗證：把折線放回去要被抓到", () => {
  const bad = swap(RD, '<ellipse cx="34" cy="33"', '<path d="M14 30l9 3 6-2 8 5" fill="none" stroke="rgba(255,255,255,.75)" stroke-width=".25"/><ellipse cx="34" cy="33"');
  assert.throws(() => chk(bad), /不能畫線條/);
});
