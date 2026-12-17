// 12/18 W346（玩法盤查 PA034）：一盞茶 jc036 按 3 次提示（花 2 顆提示棋）亮出藍框，回茶單再進這一題：
//   存檔 cjRun 只有 hl=3、沒有藍框，重進後提示鍵寫「已全部提示」、棋盤沒有框，再按只跳「這一步已經全部提示了」。
//   修法：07c-canju.js 讀存檔重走 path（rebuild）之後，hl≥2 就照這一步的正解把藍框算回來（2＝要動的子、3＝子和落點）。
// 驗法：原文取出 sq、key、rebuild 和還原那一句，用一棵兩步的解答樹跑。
// 用法：node source/run-tests.js test-canju-hint-box-resume-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07c-canju.js"), "utf8").replace(/\r\n/g, "\n");
const grab = (re, what) => { const m = re.exec(SRC); assert.ok(m, "找不到" + what + "（程式改了？）"); return m[0] };
const SQ = grab(/const sq=u=>\[C\.parseSq\(u\.slice\(0,2\)\),C\.parseSq\(u\.slice\(2,4\)\)\]/, "sq");
const KEY = grab(/const key=\(\)=>Object\.keys\(node\.o\)\[0\];/, "key");
const REB = grab(/function rebuild\(\)\{[\s\S]*?return true\}/, "rebuild");
const RESTORE_RE = /if\(!rebuild\(\)\)return finish\(\);([^]*?)save\(\);show\(\)\}\)\.catch\(/;
/* 解答樹：紅 a0a1 → 黑 i9i8 → 紅 b0c2（這一步的正解） → 黑 h9h8 → 結束 */
const TREE = { o: { a0a1: ["i9i8", { o: { b0c2: ["h9h8", null] } }] } };
function run(restore, R) {
  const g = { C: { parseFen: () => [], make: b => b, parseSq: s => (s.charCodeAt(0) - 97) + 9 * (9 - +s[1]) }, P: { fen: "x", tree: TREE }, R, b: null, node: null, step: 0, last: null, hk: null, out: null };
  vm.createContext(g);
  vm.runInContext(`${SQ};${KEY}\n${REB}\nif(rebuild()){${restore}}\nthis.out={hk,step};`, g);
  return g.out;
}
const RESTORE = (RESTORE_RE.exec(SRC) || [])[1] || "";
test("存檔 hl=3（子和落點都亮過）重進：藍框是這一步正解 b0c2 的起點和落點", () => {
  assert.ok(RESTORE.includes("hk="), "還原那一句要把藍框算回來");
  const o = run(RESTORE, { path: ["a0a1"], hl: 3 });
  assert.equal(o.step, 1); assert.deepEqual(Array.from(o.hk), [1 + 9 * 9, 2 + 9 * 7]);
});
test("存檔 hl=2 只亮要動的子；hl=0、1 不亮", () => {
  assert.deepEqual(Array.from(run(RESTORE, { path: ["a0a1"], hl: 2 }).hk), [1 + 9 * 9]);
  assert.equal(run(RESTORE, { path: ["a0a1"], hl: 1 }).hk, null);
  assert.equal(run(RESTORE, { path: [], hl: 0 }).hk, null);
});
test("改壞驗證：還原時不算藍框（原本的寫法），hl=3 重進棋盤沒有框", () => {
  const o = run("", { path: ["a0a1"], hl: 3 });
  console.log("  改壞後 hl=3 重進的藍框＝" + JSON.stringify(o.hk)); assert.equal(o.hk, null);
});
