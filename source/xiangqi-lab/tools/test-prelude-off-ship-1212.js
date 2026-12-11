// 12/12 iMac Claude 2 審 #732 的 P3①（m/07mnq-mainquest.js mnqNextOf）：楔子拿掉（MNQ_C1_ON＝false）後，
//   主線做完、楔子沒看完（例如 07stq 關掉、沒走首頁那條路）時，下一步不能再寫「開往…・第一章」帶去楔子；開關打開照舊帶去
// 用法：node source/run-tests.js test-prelude-off-ship-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const MNQ = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07mnq-mainquest.js"), "utf8");
function load(on) {
  const ctx = { store: { get: (k, d) => d, set() {} }, esc: String, localStorage: { getItem: () => null }, location: { hostname: "example.org", hash: "#/" },
    document: { getElementById: () => null, createElement: () => ({}), head: { append() {} } }, CODEX: [], console };
  vm.createContext(ctx);
  assert.ok(MNQ.includes("const MNQ_C1_ON=false;"), "找得到楔子開關");
  vm.runInContext(on ? MNQ.replace("const MNQ_C1_ON=false;", "const MNQ_C1_ON=true;") : MNQ, ctx);
  return ctx;
}
const S = { seg: {}, gift: { a1: 1, a2: 1, a6: {} }, lamp: {} }, E = { hasChar: true, firstWin: true, home: "", at: "" };
test("楔子拿掉：主線做完、楔子沒看完，下一步不帶去開往第一章", () => {
  const n = JSON.parse(JSON.stringify(load(false).mnqNextOf(S, E)));
  assert.ok(!(n.k === "ship" && n.era === "classic"), JSON.stringify(n));
  assert.ok(!/第一章|楔子/.test(n.t || ""), "字也不提：" + n.t);
});
test("對照：開關打開，照舊帶去（流程程式還在）", () => {
  const n = JSON.parse(JSON.stringify(load(true).mnqNextOf(S, E)));
  assert.equal(n.k, "film", JSON.stringify(n));
});
