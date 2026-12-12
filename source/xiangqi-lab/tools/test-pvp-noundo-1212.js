// 12/12 PA016-b（P3 雜項）：線上對戰不能悔棋。畫面鈕已藏（09b-preload），對方 net.js 自 PA016 起也不收步數變少的狀態；
//   local.js 線上分支的 /pvp/undo 不再呼叫 XQNet.update 送出悔棋，直接回「線上對戰不能悔棋」（終局照舊回「這局已經結束，不能悔棋」）。
// 改壞驗證：把線上分支改回舊寫法（moves.pop 送出），第 1 項會紅（見第 3 項，實際把舊寫法套回去檢查）。
// 用法：node --test xiangqi-lab/tools/test-pvp-noundo-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const LOC = rd("xiangqi-lab/src/local.js"), I18N = rd("xiangqi-db/m/07i18n.js");
/* 線上分支＝netBuild() 之後那一段的 /pvp/undo（同桌對弈那一段在前面，用 V） */
function onlineUndo(src) { const i = src.indexOf("const nb=netBuild()"); assert.ok(i > 0, "找得到線上分支"); const j = src.indexOf('p==="/pvp/undo"', i); assert.ok(j > i, "線上分支有 /pvp/undo"); return src.slice(j, src.indexOf("else if(p===", j + 10)) }
const ok = seg => /throw new Error\("線上對戰不能悔棋"\)/.test(seg) && !/XQNet\.update/.test(seg) && !/moves\.pop/.test(seg);
test("線上分支的 /pvp/undo 不送悔棋，回「線上對戰不能悔棋」；終局照舊先回「這局已經結束，不能悔棋」", () => {
  const seg = onlineUndo(LOC);
  assert.ok(ok(seg), seg.slice(0, 300));
  assert.ok(seg.indexOf("這局已經結束，不能悔棋") >= 0 && seg.indexOf("這局已經結束，不能悔棋") < seg.indexOf("線上對戰不能悔棋"), "終局訊息在前");
});
test("同桌對弈（V）的 /pvp/undo 沒被動到：照舊能悔棋", () => {
  const i = LOC.indexOf("const nb=netBuild()"), j = LOC.lastIndexOf('p==="/pvp/undo"', i);
  assert.ok(j > 0 && j < i); assert.match(LOC.slice(j, j + 400), /V\.moves\.length/);
});
test("英文有翻譯；改壞驗證：套回舊寫法就判錯", () => {
  assert.match(I18N, /"線上對戰不能悔棋":"Undo isn't allowed in online games\."/);
  const OLD = 'p==="/pvp/undo"){if(g.result)throw new Error("這局已經結束，不能悔棋");if(g.cup)throw new Error("擂台比賽落子無悔，不能悔棋");const last=S.moves[S.moves.length-1];\n      if(!last||last.by!==sd)throw new Error("對方已經走了，不能悔棋");XQNet.update(n=>{n.moves.pop();n.draw=null})}';
  const cur = onlineUndo(LOC), bad = LOC.replace(cur, OLD + "\n    ");
  assert.notEqual(bad, LOC, "改壞有套上");
  assert.equal(ok(onlineUndo(bad)), false, "舊寫法要被判錯");
});
