// 12/17 W346（玩法盤查 PA081）：茶坊雅間的盲棋按「＋ 新局」跳練功房選單，開出來的是一般對局（棋子不蓋、輸贏記進戰績）。
//   修法：08b-cpugame.js newSheet 看到盲棋就跟結果視窗「再來一局」一樣，同一級再開一盤盲棋（/play/new 帶 blind:true）；還沒下完先確認。
// 驗法：抽出 newSheet 放進 vm，外面的 post、confirmBox、練功房選單都用假的記下呼叫。
// 用法：node source/run-tests.js test-blind-new-game-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const CPU = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/08b-cpugame.js"), "utf8").replace(/\r\n/g, "\n");
function run(st, src) {
  const s = src || CPU, i = s.indexOf("  function newSheet(){"), j = s.indexOf("\n  // 上一盤已經下完", i + 5);
  assert.ok(i > 0 && j > i, "找不到 newSheet " + i + " " + j);
  const log = { post: [], confirm: [], sheet: 0 };
  const c = { st, MODE: "cpu", OFF: true, FH: () => false, closeSheet() {}, store: { get: (k, d) => d }, post: (u, b) => log.post.push([u, b]),
    confirmBox: (msg, go) => { log.confirm.push(msg); go() }, sheet: () => { log.sheet++; return {} }, cpuOppPref: () => "", zgXOn: () => false, cgT: (k, d) => d };
  vm.createContext(c); vm.runInContext("let shownResult=1,sel=3;\n" + s.slice(i, j) + "\ntry{newSheet()}catch(e){}", c); return log;
}
const mv = (n) => Array.from({ length: n }, () => ({}));
test("盲棋下完按「＋ 新局」：直接同一級再開一盤盲棋，不跳練功房選單", () => {
  const L = run({ blind: true, human: "b", level: 9, moves: mv(30), result: { w: "r" } });
  assert.equal(L.sheet, 0, "跳了練功房選單"); assert.equal(L.confirm.length, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(L.post)), [["/play/new", { human: "b", lx: 9, ranked: false, blind: true }]]);
});
test("盲棋下到一半按「＋ 新局」：先確認，確認後開的還是盲棋", () => {
  const L = run({ blind: true, human: "r", level: 4, moves: mv(6), result: null });
  assert.equal(L.confirm.length, 1); assert.match(L.confirm[0], /盲棋/);
  assert.equal(L.post[0][1].blind, true);
});
test("不是盲棋照舊走練功房選單", () => {
  const L = run({ blind: false, human: "r", level: 4, moves: mv(6), result: null });
  assert.equal(L.post.length, 0); assert.equal(L.sheet, 1);
});
test("改壞驗證：拿掉盲棋那兩行，盲棋按新局就跳練功房選單、沒開盲棋", () => {
  const i = CPU.indexOf("    if(st.blind){const go="), j = CPU.indexOf("\n", CPU.indexOf("\n", i) + 1);
  assert.ok(i > 0); const bad = CPU.slice(0, i) + CPU.slice(j + 1);
  const L = run({ blind: true, human: "b", level: 9, moves: mv(30), result: { w: "r" } }, bad);
  console.log("  改壞後：選單 " + L.sheet + " 次、開盲棋 " + L.post.filter((p) => p[1] && p[1].blind).length + " 次");
  assert.equal(L.sheet, 1); assert.equal(L.post.length, 0);
});
