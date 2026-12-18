// 12/19 W346（PA019，玩法盤查 G1-core）：臺灣棋規（tw113）的盤重新載入或悔棋後，stateRebuild 一律用千秋休閒規則算循環，
//   第 3 次重複就變「循環待核」，晉級賽可以直接選和局；judgeState 走完當下卻是照 tw113 不判（第 4 次才處理）。
// 修法：裁判正本 source/xiangqi-referee.js 的 stateRebuild（根目錄 core.js 由 build-site.js 從它產生，下次發布帶上） 最後照 S.rc 分：tw113 用 twRepetitionVerdict，其餘照舊 rulesetVerdict(repetitionVerdict)。
// 驗法：照 build-site.js 從裁判正本產生的 core；標準開局兩圈不同路線讓同一局面第 3 次出現，比 judgeState 跟重新載入後的 repetition。
// 用法：node source/run-tests.js test-tw-rebuild-1219.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
/* core.js 是 build-site.js 從 xiangqi-referee.js 抄出來的產物：照 build-site 同一段程式在記憶體產生，測的是裁判正本 */
const BS = fs.readFileSync(path.join(ROOT, "xiangqi-lab/tools/build-site.js"), "utf8");
const genCore = () => { const o = {}; new Function("fs", "path", "ROOT", "o", BS.slice(BS.indexOf("// ---------- 1. core.js"), BS.indexOf("// ChatGPT：裁判回歸測試只更新 core")) + ";o.core=core")(fs, path, ROOT, o); return o.core };
const CORE = genCore().replace(/\r\n/g, "\n");
const load = src => { const c = { module: { exports: {} } }; vm.createContext(c); vm.runInContext(src, c); return c.module.exports };
const C = load(CORE);
const MV = "h2h3 h7h6 h3h2 h6h7 b2b3 b7b6 b3b2 b6b7".split(" ");
function play(X, id) {
  const S = { start: X.START, startTurn: "r", moves: [], rc: id ? X.ruleConfig(id, "ranked") : undefined };
  X.stateRebuild(S);
  for (const m of MV) { const f = X.parseSq(m.slice(0, 2)), t = X.parseSq(m.slice(2)); X.stateApply(S, f, t); X.judgeState(S) }
  return S;
}
const keyOf = r => r ? JSON.stringify({ p: !!r.pending, w: r.w || null }) : "null";
test("tw113：走完 8 手 judgeState 不判，重新載入後也不能變成待核", () => {
  const S = play(C, "tw113"); const live = keyOf(S.repetition);
  assert.equal(S.repetition, null, "走完當下照 tw113 不判（第 4 次才處理）");
  C.stateRebuild(S); assert.equal(keyOf(S.repetition), live, "重新載入後跟走完當下一樣");
  S.moves.pop(); C.stateRebuild(S); assert.ok(!(S.repetition && S.repetition.pending), "悔一步後也不待核");
});
test("千秋休閒規則（沒有 rc）照舊：重新載入後跟 judgeState 一致", () => {
  const S = play(C, null); const live = keyOf(S.repetition);
  C.stateRebuild(S); assert.equal(keyOf(S.repetition), live);
});
test("改壞驗證：stateRebuild 拿掉 tw113 分支，臺灣棋規重新載入後又變成千秋規則的結果", () => {
  const A = 'S.repetition=S.rc&&S.rc.rulesetId==="tw113"?twRepetitionVerdict(S):rulesetVerdict(repetitionVerdict(S),S)}';
  assert.equal(CORE.split(A).length, 2, "改後的寫法要找得到");
  const X = load(CORE.replace(A, "S.repetition=rulesetVerdict(repetitionVerdict(S),S)}"));
  const S = play(X, "tw113"); X.stateRebuild(S);
  const casual = play(X, null);
  console.log("  改壞：拿掉分支 → 臺灣棋規重新載入後 repetition＝" + keyOf(S.repetition) + "（千秋規則＝" + keyOf(casual.repetition) + "）");
  assert.notEqual(S.repetition, null);
});
